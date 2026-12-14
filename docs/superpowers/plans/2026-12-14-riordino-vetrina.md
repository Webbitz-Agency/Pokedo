# Riordino codice vetrina — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Spezzare `src/App.tsx` (12.569 righe) e `src/styles.css` (15.165 righe) in moduli ordinati senza alcuna differenza visibile o funzionale su pokedo.it.

**Architecture:** Estrazioni pure (i18n, tipi, costanti, helper, componenti) → un contesto-shell che espone TUTTO lo stato esistente (nessuno stato scende: oggi `App()` non si smonta mai e tutto sopravvive alla navigazione) → una pagina per rotta che consuma lo shell → CSS spezzato preservando l'ordine di concatenazione. Ogni task chiude con build verde + confronto screenshot/DOM contro la baseline.

**Tech Stack:** React 18 + TypeScript + Vite (esistenti); Playwright + pixelmatch (solo devDependencies, per il collaudo).

**Spec:** `docs/superpowers/specs/2026-12-14-riordino-vetrina-design.md`

## Global Constraints

- Branch `riordino-codice`; MAI push su `main` (deploya pokedo.it in produzione).
- Nessuna richiesta verso `pokemanager.it` dai test: backend LOCALE con copia del DB (il rewrite `/api/*` di `vercel.json` punta alla produzione).
- Zero modifiche a: `index.html`, `public/`, `vercel.json`, chiavi `localStorage` (`pokedo_*`), rotte, testi (7 lingue, spostati byte-per-byte), regole CSS (solo spostate).
- Nessuna nuova dependency di runtime; niente `React.lazy`/code-splitting (il comportamento del bundle resta identico).
- Dopo ogni task: `npm run build` verde + `node scripts/verifica.mjs` → 0 differenze.
- Regola sullo stato: **nessun reset che oggi non avviene** — tutti gli `useState` restano nella shell.

## Review Focus

1. Poke costruito a metà → vai al menù → torna al builder: le scelte restano (nessun localStorage a salvarle). Test nel Task 7.
2. Carrello salvato da un browser PRE-riordino (formato `pokedo_order_items_public_v1` di produzione) si ricarica intatto POST-riordino. Test nel Task 6.
3. Lingue CJK (ja): layout identico — la matrice screenshot include `ja` dal Task 1 in poi.
4. Flusso tavolo via QR con sessione valida dal backend: pagina ordine al tavolo funzionante. Test nel Task 10.
5. Admin con print-agent NON connesso (caso locale e caso reale a cucina spenta): nessun crash aprendo Ordini e cambiando stato. Test nel Task 9.

---

### Task 1: Harness di collaudo + baseline

**Files:**
- Create: `scripts/verifica.mjs` (snapshot + confronto), `scripts/verifica-rotte.json` (matrice), `verifica/` (gitignored: `db/`, `media/`, `baseline/`, `current/`)
- Modify: `package.json` (devDeps: `playwright`, `pixelmatch`, `pngjs`; script `"verifica"`), `.gitignore` (+`verifica/`)

**Interfaces:**
- Produces: `npm run verifica -- --baseline` (cattura baseline) e `npm run verifica` (cattura current + confronta, exit 1 se differenze). Tutti i task successivi chiudono con `npm run verifica` → `0 differenze`.

- [ ] **Step 1: Dati locali.** Scarica l'ultimo backup DB dal VPS (`/var/backups/pokemanager/app-*.db.gz`, host `ubuntu@pokemanager.it`, chiave `~/.ssh/id_ed25519`), scompattalo in `verifica/db/app.db`; `rsync` di `/var/lib/pokemanager/media/1/` in `verifica/media/1/`. Nel DB locale imposta credenziali di test note: `UPDATE tenants SET admin_primary_password_hash = <sha256 di "collaudo">, totem_enabled = 1 WHERE id = 1` (gli hash reali di produzione non si conoscono né servono).
- [ ] **Step 2: Backend locale.** Avvia `PokeManager/backend` (repo gemello, `../../..//PokeManager/backend`) su `127.0.0.1:8000` con env: `POKEDO_DB_PATH=<assoluto>/verifica/db/app.db`, `POKEDO_MEDIA_ROOT=<assoluto>/verifica/media`, `POKEDO_STRICT_PUBLIC_TOKEN_REQUIRED=false`. Verifica: `curl :8000/health` → `{"status":"ok"}` e `/api/public/menu` restituisce i piatti.
- [ ] **Step 3: Scrivi `scripts/verifica.mjs`.** Per ogni voce di `verifica-rotte.json` — rotte `/`, `/menu`, `/crea-la-tua-poke`, `/completa-ordine` × viewport `1440×900` e `390×844` × lingue `it`,`ja` (seed `localStorage.pokedo_ui_language_v1`) — contro `vite preview` (porta 4173): congela l'orologio (`page.clock.install` a `2026-12-14T12:00:00`), disabilita animazioni CSS (stylesheet iniettato `*{animation:none!important;transition:none!important}`), attendi network idle, salva PNG + dump DOM normalizzato (`page.content()` senza attributi `style` e contenuto `<canvas>`). Confronto: pixelmatch con maschere per le regioni hero/three.js elencate nel JSON; DOM dump: diff testuale puro. Output: elenco differenze, exit code.
- [ ] **Step 4: Baseline dal codice attuale (nessuna modifica ancora!).** `npm run build && npm run verifica -- --baseline`.
- [ ] **Step 5: Auto-consistenza.** Riesegui cattura senza toccare nulla: `npm run verifica` → atteso `0 differenze` (se flakea, allarga maschere/attese finché due run consecutivi sono identici — requisito di uscita del task).
- [ ] **Step 6: Commit** (`scripts/`, `package.json`, `.gitignore`; non `verifica/`).

### Task 2: Estrazione i18n

**Files:**
- Create: `src/i18n/ui-text.ts` (`UI_TEXT`), `src/i18n/pokemanager-text.ts` (`POKEMANAGER_TEXT`), `src/i18n/allergens.ts` (`ALLERGEN_TITLES_I18N`, `getAllergenDisplayTitle`), `src/i18n/index.ts` (`UiLanguage`, `translateText`, re-export di tutto)
- Modify: `src/App.tsx` (rimuovi i blocchi, importa da `./i18n`)

**Interfaces:**
- Produces: `import { UiLanguage, translateText, UI_TEXT, POKEMANAGER_TEXT, getAllergenDisplayTitle } from "./i18n"` — firme invariate.

- [ ] **Step 1:** Prima dell'estrazione salva i blocchi originali: copia le righe di `UI_TEXT`, `POKEMANAGER_TEXT`, `ALLERGEN_TITLES_I18N` in file temporanei in `verifica/`.
- [ ] **Step 2:** Sposta i blocchi nei nuovi file (taglia-incolla, zero riformattazioni; `export` davanti alle dichiarazioni è l'unica aggiunta ammessa).
- [ ] **Step 3: Identità byte-per-byte.** `diff` tra ciascun blocco nei nuovi file e la copia salvata → identici a parte la riga `export`.
- [ ] **Step 4:** `npm run build` verde, `npm run verifica` → 0 differenze.
- [ ] **Step 5: Commit.**

### Task 3: Tipi e costanti

**Files:**
- Create: `src/types.ts` (tutti i `type` top-level: MenuItem, MenuCategory, CartItem, Order, AppSettings, Route, AdminTab, ProviderClient*, PokePhaseKey, …), `src/constants.ts` (chiavi storage `pokedo_*`, `ORDER_STATUSES`, `ORDER_STATUS_LABELS`, `ADMIN_STATUS_COLORS`, `TABLE_COURSES`, costanti HERO_*, `QR_TABLE_PRINT_PER_PAGE`)
- Modify: `src/App.tsx`

- [ ] **Step 1:** Sposta dichiarazioni (valori letterali INVARIATI, in particolare le chiavi `pokedo_*`).
- [ ] **Step 2:** `npm run build` + `npm run verifica` → 0 differenze. **Commit.**

### Task 4: Helper puri e componenti piccoli

**Files:**
- Create: `src/lib/helpers.ts` (funzioni pure top-level: `hhmmToMinutes`, `clampCourse`, `extractAllergenCodesFromName`, formattatori, …; se superano ~400 righe, dividi per tema in `src/lib/*.ts`), `src/components/SmartNumberInput.tsx`, `src/components/OptionSurchargeCrownIcon.tsx`, `src/components/allergen-icons.ts` (`ALLERGEN_ICON_MODULES`, `ALLERGEN_OPTIONS`)
- Modify: `src/App.tsx`; sposta in `src/components/` anche i già estratti (`CategoryScrollCarouselSection`, `Poke3DHoverButton`, `AboutFishLanes`, `ModalPortal`) aggiornando solo gli import.

- [ ] **Step 1:** Sposta; attenzione a `import.meta.glob("../IconeAllergeni/*.png")`: da `src/components/` diventa `"../../IconeAllergeni/*.png"`. Verifica che le icone allergeni compaiano nello screenshot del menù.
- [ ] **Step 2:** `npm run build` + `npm run verifica` → 0 differenze. **Commit.**

### Task 5: Contesto shell

**Files:**
- Create: `src/shell/ShellContext.tsx`
- Modify: `src/App.tsx`

**Interfaces:**
- Produces: `type ShellState` (l'intero bundle: ogni valore di stato, setter e handler oggi dentro `App()`, raggruppati per area in oggetti nominati: `nav`, `settings`, `publicStore`, `cart`, `pokeBuilder`, `checkout`, `table`, `totem`, `admin`), `const ShellProvider`, `function useShell(): ShellState`. I Task 6-11 consumano SOLO `useShell()`.

- [ ] **Step 1:** Definisci `ShellState` e costruisci l'oggetto dentro `App()` (gli `useState`/`useEffect`/handler NON si spostano e NON cambiano ordine; si raggruppano solo i riferimenti nell'oggetto). Avvolgi il render attuale in `<ShellProvider value={shell}>`.
- [ ] **Step 2:** `npm run build` + `npm run verifica` → 0 differenze. **Commit.**

### Task 6: Pagina Checkout (`/completa-ordine`)

**Files:**
- Create: `src/pages/CheckoutPage.tsx`
- Modify: `src/App.tsx` (il blocco JSX della rotta diventa `<CheckoutPage />`)
- Test: aggiungi a `scripts/verifica.mjs` un flusso `--flussi` (Playwright): i flussi comportamentali dei Task 6-10.

**Interfaces:**
- Consumes: `useShell()`.
- Produces: pattern di estrazione pagina (identico per i task 7-11): il JSX della rotta + gli handler usati SOLO da quel JSX si spostano nel file pagina; stato e effetti restano nella shell.

- [ ] **Step 1: Flusso di collaudo (fallisce = regressione).** In `--flussi`: seeda `localStorage.pokedo_order_items_public_v1` con un carrello catturato dal formato di PRODUZIONE attuale (annotalo in `verifica-rotte.json` al Task 1), apri `/completa-ordine`, asserisci che le righe del carrello compaiano; compila i campi cliente, naviga a `/menu` e torna: i campi sono ancora compilati.
- [ ] **Step 2:** Esegui il flusso sul codice PRE-estrazione: deve passare (pin del comportamento).
- [ ] **Step 3:** Estrai `CheckoutPage`.
- [ ] **Step 4:** Build + `npm run verifica` (0 differenze) + flusso di Step 1 verde. **Commit.**

### Task 7: Pagina Poke Builder (`/crea-la-tua-poke`)

Come Task 6. Flusso: costruisci un poke a metà (scegli base + 1 proteina), naviga a `/menu`, torna: le scelte e lo step raggiunto sono intatti. Pin pre-estrazione, poi estrai `src/pages/PokeBuilderPage.tsx`, 0 differenze, flusso verde. **Commit.**

### Task 8: Pagine Menu e Home (`/menu`, `/`)

Come Task 6, senza flusso dedicato (coperte dalla matrice screenshot: hero, carosello, bento, marquee). Estrai `src/pages/MenuPage.tsx` poi `src/pages/HomePage.tsx`, due commit separati, 0 differenze ciascuno.

### Task 9: Pagina Amministrazione (`/amministrazione`)

**Files:**
- Create: `src/pages/admin/AdminPage.tsx` + un file per tab (`PanoramicaTab.tsx`, `OrdiniTab.tsx`, `MenuTab.tsx`, `PokeTab.tsx`, `TavoliTab.tsx`, `ImpostazioniTab.tsx`) e, se presente nel JSX, `provider/` per i tab provider
- Flusso: login con password di test "collaudo" (dal Task 1), apri Ordini (print-agent non connesso: nessun crash), cambia stato a un ordine del DB locale, asserisci l'aggiornamento a video. Pin pre-estrazione → estrai → 0 differenze (aggiungi `/amministrazione` post-login alla matrice screenshot da qui in poi) → flusso verde. **Commit** (uno per il guscio + uno per i tab va bene).

### Task 10: Flusso tavolo + pagina Totem (`/totem*`)

- Seed sessione tavolo nel DB locale (INSERT in `dining_table_sessions` + `table_guest_sessions` per il tavolo 1) e flusso: apri il link tavolo come da QR, asserisci accesso al menù tavolo; totem: login, costruisci poke, arrivo a riepilogo (NESSUN invio ordine). Pin → estrai `src/pages/TotemPage.tsx` (+ eventuali sotto-file) e le parti tavolo rimaste → 0 differenze → flussi verdi. **Commit.**

### Task 11: App.tsx finale

- [ ] **Step 1:** Verifica che `App.tsx` residuo contenga solo: import, stato/effetti/handler della shell, routing e composizione pagine. Target ≤ ~3.500 righe. Niente JSX di pagina rimasto.
- [ ] **Step 2:** Build + verifica completa (matrice + tutti i flussi). **Commit.**

### Task 12: Spezzare il CSS

**Files:**
- Create: `src/styles/NN-<area>.css` (ordine = ordine del file originale; aree indicative: base/reset, hero, home, menu, poke, checkout, tavoli, admin, totem, mobile/media-query finali), `src/styles/index.css` (soli `@import` in sequenza)
- Modify: `src/main.tsx` (`import "./styles/index.css"`), Delete: `src/styles.css`

- [ ] **Step 1:** Taglia il file in blocchi contigui (nessuna regola riordinata). Check di identità: `cat src/styles/[0-9]*.css | diff - <copia di styles.css>` → vuoto.
- [ ] **Step 2:** Build + `npm run verifica` → 0 differenze (gli screenshot sono il vero collaudo della cascata). **Commit.**

### Task 13: Chiusura e anteprima

- [ ] **Step 1:** Run completo: matrice screenshot + DOM + tutti i flussi → tutto verde.
- [ ] **Step 2:** Push del branch; verifica su Vercel che il deploy Preview esista e che le env `VITE_*` valgano anche per Preview (dashboard). Apri l'URL preview: solo navigazione a vista (parla con la PRODUZIONE: nessun ordine).
- [ ] **Step 3:** Consegna a Francesco: URL anteprima + checklist di controllo (home/menu/poke/lingue/mobile) + nota che il merge su main avverrà SOLO al suo ok esplicito.
