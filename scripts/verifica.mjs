#!/usr/bin/env node
/**
 * Collaudo visivo/DOM della vetrina (riordino-codice).
 *
 * Prerequisiti:
 *  - backend LOCALE su 127.0.0.1:8000 col DB di verifica (mai produzione)
 *  - build fresca in dist/ (`npm run build`) — lo script avvia e ferma
 *    `vite preview` da solo sulla porta di verifica-rotte.json
 *
 * Uso:
 *  node scripts/verifica.mjs --baseline   cattura la baseline
 *  node scripts/verifica.mjs              cattura e confronta con la baseline
 *  ... --flussi                            esegue anche i flussi comportamentali
 *
 * Determinismo: orologio congelato (page.clock) e poi avanzato di advanceMs
 * identici a ogni run; animazioni CSS disattivate; canvas mascherati e
 * svuotati nel dump DOM; attributi style rimossi dal dump (GSAP scrive
 * inline style dipendenti dal timing di mount).
 */
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { PNG } from "pngjs";
import pixelmatch from "pixelmatch";

const BASELINE = process.argv.includes("--baseline");
const SOLO_FLUSSI = process.argv.includes("--solo-flussi");
const RUN_FLOWS = process.argv.includes("--flussi") || SOLO_FLUSSI;
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const CFG = JSON.parse(fs.readFileSync(path.join(ROOT, "scripts/verifica-rotte.json"), "utf8"));
const OUT = path.join(ROOT, "verifica", BASELINE ? "baseline" : "current");
const BASE_DIR = path.join(ROOT, "verifica", "baseline");
const DIFF_DIR = path.join(ROOT, "verifica", "diff");
const URL_BASE = `http://127.0.0.1:${CFG.port}`;

fs.mkdirSync(OUT, { recursive: true });
fs.rmSync(DIFF_DIR, { recursive: true, force: true });
fs.mkdirSync(DIFF_DIR, { recursive: true });

let preview = null;
function fail(msg) {
  console.error(`ERRORE: ${msg}`);
  if (preview) preview.kill();
  process.exit(2);
}

const health = await fetch("http://127.0.0.1:8000/health").then((r) => r.json()).catch(() => null);
if (!health || health.status !== "ok") fail("backend locale non raggiungibile su 127.0.0.1:8000");

preview = spawn(path.join(ROOT, "node_modules/.bin/vite"), ["preview", "--host", "127.0.0.1", "--port", String(CFG.port), "--strictPort"], {
  cwd: ROOT,
  stdio: "pipe",
});
preview.stderr.on("data", (d) => {
  if (String(d).includes("already in use")) fail(`porta ${CFG.port} occupata: chiudi il vecchio vite preview (pkill -f 'vite preview')`);
});
async function waitForServer(url, tries = 60) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  fail(`server non pronto: ${url}`);
}
await waitForServer(URL_BASE + "/");

const browser = await chromium.launch();
const problemi = [];
// Le traduzioni le serve il banco stesso, dalla cache congelata su file
// (dump della translation_cache del DB di verifica): zero rete, zero rate
// limit del backend, risposte istantanee e identiche a ogni run. Registra
// anche i testi richiesti, così si vede se il refactor cambia le chiamate.
const CACHE_TRADUZIONI = JSON.parse(fs.readFileSync(path.join(ROOT, "verifica", "cache-traduzioni.json"), "utf8"));
const testiRichiesti = {};
async function stubTraduzioni(context) {
  await context.route("**/api/public/translate-batch", async (route) => {
    let body = {};
    try {
      body = JSON.parse(route.request().postData() || "{}");
    } catch {}
    const lang = String(body.target_language || "");
    const texts = Array.isArray(body.texts) ? body.texts : [];
    testiRichiesti[lang] = testiRichiesti[lang] || new Set();
    const translations = {};
    for (const raw of texts) {
      const t = String(raw || "").trim();
      if (!t) continue;
      testiRichiesti[lang].add(t);
      translations[t] = (CACHE_TRADUZIONI[lang] || {})[t] ?? t;
    }
    await route.fulfill({ contentType: "application/json", body: JSON.stringify({ translations }) });
  });
}

function normalizzaDom(html) {
  return html
    .replace(/ style="[^"]*"/g, "")
    .replace(/<canvas[^>]*>[\s\S]*?<\/canvas>/g, "<canvas></canvas>")
    // Gli hash dei bundle cambiano a ogni build: non sono una differenza.
    .replace(/\/assets\/([A-Za-z0-9_.]+)-[A-Za-z0-9_-]{8}\.(js|css)/g, "/assets/$1-HASH.$2")
    // Puro stato di animazione (reveal on scroll, slide attiva dei caroselli):
    // non è struttura, flappa col timing.
    .replace(/ ?\bis-revealed\b/g, "")
    .replace(/ aria-hidden="(?:true|false)"/g, "")
    .replace(/\r\n/g, "\n");
}

async function forzaCaricamentoImmagini(page) {
  // Scroll pilotato da fuori (i timer DENTRO la pagina sono congelati dal clock):
  // sveglia i lazy-load, poi attendi che ogni <img> sia completa.
  const altezza = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y <= altezza; y += 500) {
    await page.evaluate((v) => window.scrollTo(0, v), y);
    await page.waitForTimeout(40);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  for (let i = 0; i < 60; i++) {
    const complete = await page.evaluate(() =>
      Array.from(document.images).every((img) => img.complete)
    );
    if (complete) break;
    await page.waitForTimeout(250);
  }
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(200);
}

async function cattura(page, key, masks) {
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.evaluate(() => document.fonts.ready).catch(() => {});
  await forzaCaricamentoImmagini(page);
  // I timer in pagina sono congelati: le richieste differite (es. traduzioni
  // debounced) partono solo avanzando l'orologio. Numero FISSO di avanzamenti:
  // il tempo virtuale alla cattura deve essere identico a ogni run (un'uscita
  // anticipata variabile congelerebbe le animazioni in stati diversi).
  for (let i = 0; i < 4; i++) {
    await page.clock.runFor(3000);
    await page.waitForLoadState("networkidle").catch(() => {});
    await page.waitForTimeout(250);
  }
  await forzaCaricamentoImmagini(page);
  await page.addStyleTag({
    content: "*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}",
  });
  await page.waitForTimeout(400);
  const maskLocators = (masks || []).map((sel) => page.locator(sel));
  await page.screenshot({
    path: path.join(OUT, `${key}.png`),
    fullPage: true,
    mask: maskLocators,
    maskColor: "#FF00FF",
    animations: "disabled",
  });
  fs.writeFileSync(path.join(OUT, `${key}.html`), normalizzaDom(await page.content()));
}

async function nuovaPagina(context) {
  const page = await context.newPage();
  await page.clock.install({ time: new Date(CFG.frozenTime) });
  return page;
}

for (const vp of SOLO_FLUSSI ? [] : CFG.viewports) {
  for (const lang of CFG.languages) {
    const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1 });
    await stubTraduzioni(context);
    await context.addInitScript((l) => {
      try {
        window.localStorage.setItem("pokedo_ui_language_v1", l);
      } catch {}
    }, lang);
    for (const route of CFG.routes) {
      const key = `${route.name}_${vp.name}_${lang}`;
      const page = await nuovaPagina(context);
      try {
        await page.goto(URL_BASE + route.path, { waitUntil: "networkidle", timeout: 60000 });
        await page.clock.runFor(CFG.advanceMs);
        await cattura(page, key, route.masks);
      } catch (err) {
        problemi.push(`${key}: cattura fallita — ${err.message.split("\n")[0]}`);
      } finally {
        await page.close();
      }
    }
    await context.close();
  }
}

// ── Flussi comportamentali (aggiunti dai task 6-10) ─────────────────────────
async function navigaInApp(page, path) {
  // Navigazione interna (pushState + popstate): la stessa meccanica di goTo()
  // dell'app. NIENTE page.goto: ricaricherebbe la pagina azzerando lo stato.
  await page.evaluate((p) => {
    window.history.pushState({}, "", p);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, path);
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(300);
}

const FLUSSI = {
  // Task 6: carrello in formato produzione caricato, righe visibili; i campi
  // cliente sopravvivono alla navigazione interna (nessun reset che oggi non avviene).
  async checkout(context) {
    const page = await context.newPage();
    await flussoCheckout(page);
  },

  // Task 7: poke costruito a metà (taglia + base + 1 proteina), navigazione
  // interna a /menu e ritorno: step raggiunto e scelte intatti.
  async pokeAMeta(context, browser) {
    const ctxMobile = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await stubTraduzioni(ctxMobile);
    try {
      const page = await ctxMobile.newPage();
      await page.goto(URL_BASE + "/crea-la-tua-poke", { waitUntil: "networkidle" });
      await page.waitForTimeout(600);
      await page.locator(".size-card-wrap--interactive").first().click();
      await page.waitForTimeout(400);
      const chip = page.locator(".option-chip:not(.disabled)").first();
      const etichettaBase = (await chip.locator(".option-chip-label").innerText()).trim();
      await chip.click();
      await page.waitForTimeout(300);
      if (!(await chip.evaluate((el) => el.classList.contains("selected")))) {
        throw new Error("opzione base non risulta selezionata dopo il click");
      }
      // avanti alla fase proteine (freccia next mobile)
      await page.locator(".poke-step-mobile-arrow").nth(1).click();
      await page.waitForTimeout(400);
      const chipProteina = page.locator(".option-chip:not(.disabled)").first();
      const etichettaProteina = (await chipProteina.locator(".option-chip-label").innerText()).trim();
      await chipProteina.click();
      await page.waitForTimeout(300);
      const frazionePrima = (await page.locator(".poke-step-mobile-fraction").innerText()).trim();
      // navigazione interna e ritorno
      await navigaInApp(page, "/menu");
      await navigaInApp(page, "/crea-la-tua-poke");
      const frazioneDopo = (await page.locator(".poke-step-mobile-fraction").innerText()).trim();
      if (frazioneDopo !== frazionePrima) {
        throw new Error(`step perso dopo navigazione: "${frazioneDopo}" ≠ "${frazionePrima}"`);
      }
      const chipDopo = page.locator(".option-chip.selected .option-chip-label", { hasText: etichettaProteina });
      if (!(await chipDopo.first().isVisible().catch(() => false))) {
        throw new Error(`selezione proteina "${etichettaProteina}" persa dopo navigazione`);
      }
      if (!etichettaBase) throw new Error("etichetta base vuota");
      await page.close();
    } finally {
      await ctxMobile.close();
    }
  },
  // Task 9: nella vetrina /amministrazione NON ha UI: deve solo reindirizzare
  // al gestionale (VITE_POKEMANAGER_ORIGIN/login). Il gestionale è stubbato.
  async adminRedirect(context) {
    const page = await context.newPage();
    await page.route("**://127.0.0.1:5174/**", (route) =>
      route.fulfill({ contentType: "text/html", body: "<html><body>login gestionale (stub)</body></html>" })
    );
    await page.goto(URL_BASE + "/amministrazione", { waitUntil: "load", timeout: 30000 }).catch(() => {});
    await page.waitForURL("**://127.0.0.1:5174/login**", { timeout: 15000 });
    await page.close();
  },

  // Task 10a: accesso tavolo come da QR (tavolo 1 del DB locale), nome ospite,
  // menù in modalità tavolo. La sessione la crea l'API locale (nessun ordine).
  async tavolo(context) {
    const page = await context.newPage();
    await page.goto(URL_BASE + "/tavolo/1?code=61152", { waitUntil: "networkidle" });
    await page.waitForTimeout(800);
    const modale = page.locator(".table-guest-modal");
    if (!(await modale.isVisible().catch(() => false))) throw new Error("modale ospiti tavolo non apparsa");
    await modale.locator('input[placeholder="Il tuo nome"]').fill("Collaudo");
    await modale.locator('button[type="submit"]').click();
    await page.waitForTimeout(1000);
    const badge = page.locator(".table-guest-badge, [class*='table-topbar']");
    const menuVisibile = await page.locator(".menu-dishes-grid").first().isVisible().catch(() => false);
    if (!menuVisibile && !(await badge.first().isVisible().catch(() => false))) {
      throw new Error("menù in modalità tavolo non raggiunto dopo il nome ospite");
    }
    await page.close();
  },

  // Task 10b: totem — login con password di collaudo, poke costruito fino al
  // riepilogo. NESSUN invio ordine.
  async totem(context) {
    const page = await context.newPage();
    await page.goto(URL_BASE + "/totem", { waitUntil: "networkidle" });
    await page.locator(".totem-login-input").fill("collaudo");
    await page.locator(".totem-login-btn").click();
    await page.waitForTimeout(1200);
    if (!(await page.locator(".totem-category-sidebar").isVisible().catch(() => false))) {
      throw new Error("login totem fallito (sidebar categorie non visibile)");
    }
    await navigaInApp(page, "/totem/crea-la-tua-poke");
    await page.locator(".size-card-wrap--interactive").first().click();
    await page.waitForTimeout(400);
    const chip = page.locator(".option-chip:not(.disabled)").first();
    await chip.click();
    await page.waitForTimeout(300);
    if (!(await chip.evaluate((el) => el.classList.contains("selected")))) {
      throw new Error("opzione non selezionata nel builder totem");
    }
    // riepilogo pre-ordine del totem = barra notch con CTA "aggiungi all'ordine"
    if (!(await page.locator(".poke-notch-bar").first().isVisible().catch(() => false))) {
      throw new Error("barra riepilogo (notch) non visibile nel builder totem");
    }
    await page.close();
  },
};

async function flussoCheckout(page) {
  {
    await page.addInitScript(
      (cart) => window.localStorage.setItem("pokedo_order_items_public_v1", cart),
      JSON.stringify(CFG.carrelloProduzioneSeed)
    );
    await page.goto(URL_BASE + "/completa-ordine", { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    for (const item of Object.values(CFG.carrelloProduzioneSeed)) {
      const visibile = await page.getByText(item.name.trim()).first().isVisible().catch(() => false);
      if (!visibile) throw new Error(`riga carrello non visibile: ${item.name.trim()}`);
    }
    // step 1 → 2
    const avanti = page.locator(".checkout-step-actions button", { hasText: "Avanti" });
    await avanti.click();
    // step 2: scegli un orario (ASAP se disponibile, altrimenti prima ora+minuti)
    const selOra = page.locator(".checkout-time-selects select").first();
    const valori = await selOra.locator("option").evaluateAll((os) => os.map((o) => o.value).filter(Boolean));
    if (valori.length === 0) throw new Error("nessun orario di ritiro disponibile nel flusso");
    await selOra.selectOption(valori[0]);
    if (valori[0] !== "__asap__") {
      const selMin = page.locator(".checkout-time-selects select").nth(1);
      const minuti = await selMin.locator("option").evaluateAll((os) => os.map((o) => o.value).filter(Boolean));
      if (minuti.length) await selMin.selectOption(minuti[0]);
    }
    await avanti.click();
    // step 3: campi cliente
    await page.locator('input[placeholder="Nome"]').fill("Mario");
    await page.locator('input[placeholder="Cognome"]').fill("Rossi");
    await page.locator('input[placeholder="Telefono"]').fill("3331234567");
    await page.locator('input[placeholder="Email"]').fill("mario.rossi@example.com");
    // navigazione interna a /menu e ritorno
    await page.locator("nav.main-nav button", { hasText: "Menu" }).first().click();
    await page.waitForTimeout(500);
    if (!(await page.locator(".menu-dishes-grid, .menu-cat-strip").first().isVisible().catch(() => false))) {
      throw new Error("navigazione a /menu non avvenuta");
    }
    await navigaInApp(page, "/completa-ordine");
    for (const [sel, atteso] of [
      ['input[placeholder="Nome"]', "Mario"],
      ['input[placeholder="Cognome"]', "Rossi"],
      ['input[placeholder="Telefono"]', "3331234567"],
      ['input[placeholder="Email"]', "mario.rossi@example.com"],
    ]) {
      const valore = await page.locator(sel).inputValue();
      if (valore !== atteso) throw new Error(`campo ${sel} perso dopo navigazione: "${valore}" ≠ "${atteso}"`);
    }
    await page.close();
  }
}

if (RUN_FLOWS) {
  const nomi = Object.keys(FLUSSI);
  if (nomi.length === 0) console.log("flussi: nessun flusso definito (ok nei primi task)");
  for (const nome of nomi) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await stubTraduzioni(context);
    try {
      await FLUSSI[nome](context, browser);
      console.log(`flusso ${nome}: OK`);
    } catch (err) {
      problemi.push(`flusso ${nome}: FALLITO — ${err.message.split("\n")[0]}`);
    } finally {
      await context.close();
    }
  }
}

await browser.close();
preview.kill();

fs.writeFileSync(
  path.join(ROOT, "verifica", "testi-richiesti.json"),
  JSON.stringify(Object.fromEntries(Object.entries(testiRichiesti).map(([l, s]) => [l, [...s].sort()])), null, 1)
);

if (BASELINE) {
  const n = fs.readdirSync(OUT).filter((f) => f.endsWith(".png")).length;
  console.log(`baseline salvata: ${n} screenshot in verifica/baseline/`);
  if (problemi.length) {
    for (const p of problemi) console.error(" -", p);
    process.exit(1);
  }
  process.exit(0);
}

// ── Confronto con la baseline ────────────────────────────────────────────────
let differenze = 0;
for (const file of fs.readdirSync(BASE_DIR).sort()) {
  const basePath = path.join(BASE_DIR, file);
  const curPath = path.join(OUT, file);
  if (!fs.existsSync(curPath)) {
    problemi.push(`${file}: manca nella cattura corrente`);
    differenze++;
    continue;
  }
  if (file.endsWith(".html")) {
    // normalizza entrambi i lati: vale anche per baseline salvate prima di
    // un'aggiunta alle regole di normalizzazione (idempotente).
    if (normalizzaDom(fs.readFileSync(basePath, "utf8")) !== normalizzaDom(fs.readFileSync(curPath, "utf8"))) {
      problemi.push(`${file}: struttura DOM diversa`);
      differenze++;
    }
  } else if (file.endsWith(".png")) {
    const a = PNG.sync.read(fs.readFileSync(basePath));
    const b = PNG.sync.read(fs.readFileSync(curPath));
    if (a.width !== b.width || a.height !== b.height) {
      problemi.push(`${file}: dimensioni diverse (${a.width}x${a.height} vs ${b.width}x${b.height})`);
      differenze++;
      continue;
    }
    const diff = new PNG({ width: a.width, height: a.height });
    const px = pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: 0.1 });
    if (px > 0) {
      fs.writeFileSync(path.join(DIFF_DIR, file), PNG.sync.write(diff));
      problemi.push(`${file}: ${px} pixel diversi (diff in verifica/diff/)`);
      differenze++;
    }
  }
}

if (problemi.length) {
  console.error(`\n${differenze || problemi.length} PROBLEMI:`);
  for (const p of problemi) console.error(" -", p);
  process.exit(1);
}
console.log("0 differenze");
