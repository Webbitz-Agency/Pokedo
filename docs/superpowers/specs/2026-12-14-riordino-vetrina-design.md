# Riordino del codice della vetrina Pokedo — design

Data: 2026-12-14 · Repo: Webbitz-Agency/Pokedo (vetrina, deploy Vercel → pokedo.it)

## Intento e perché

La vetrina è il sito di produzione del primo cliente pagante (Pokedo / Equadro SRL).
Il codice oggi è un monolite: `src/App.tsx` da 12.569 righe (un solo componente
React con 149 `useState` da riga 3065 in poi) e `src/styles.css` da 15.165 righe.
Funziona, ma ogni modifica è rischiosa e lenta.

Decisione di Francesco (14/12/2026): **niente template dinamico / white-label**.
Ogni futuro cliente avrà un sito su misura, fatto da capo (alcuni useranno solo
le API della piattaforma). Pokedo deve rimanere **esattamente com'è**. Serve solo
che il codice sia ben diviso, affidabile, fatto bene — sia per mantenere Pokedo
sia come base di partenza pulita da cui derivare i siti futuri.

## Obiettivi

1. Spezzare il monolite in moduli sensati (~20-30 file) senza cambiare nulla di
   visibile o di funzionale.
2. Build TypeScript verde a ogni passo; commit piccoli e reversibili.
3. A seguire (fase separata, approvata a vista da Francesco): migliorare la resa
   responsive su mobile.

## Non-obiettivi

- Nessun template dinamico, theming o white-label.
- Nessuna nuova funzionalità; nessun cambiamento a backend o frontend manager.
- Nessun restyling (fino alla fase responsive, che è separata e opt-in).
- Nessuna riscrittura "profonda" dell'interno delle sezioni (scartata: più tempo
  e più rischio a parità di risultato visivo).

## Anti-obiettivi (fallimento anche se "tecnicamente funziona")

- Qualunque differenza visibile su pokedo.it: layout, testi (7 lingue!),
  animazioni hero, flussi ordine/asporto/tavolo/totem/amministrazione.
- Ordini persi o flusso di acquisto rotto in produzione, anche per poco.
- Rompere la pipeline Vercel (push su main = deploy in produzione).

## Vincoli

- **Tutto il lavoro su branch `riordino-codice`**: Vercel genera un'anteprima per
  i branch; **nessun merge su main senza ok esplicito di Francesco** dopo verifica
  sull'anteprima. (Verificare prima di iniziare che le env `VITE_*` siano attive
  anche per i deploy Preview.)
- **CSS**: spezzare `styles.css` preservando l'ordine di concatenazione originale
  (la cascata dipende dall'ordine; import nello stesso ordine del file di oggi).
  Nessuna regola modificata, solo spostata.
- I dizionari 7 lingue (`UI_TEXT` righe 326-1813, `POKEMANAGER_TEXT` 1814-1946,
  `ALLERGEN_TITLES_I18N` 2345-2443) vanno spostati **byte-per-byte**.
- Chiavi `localStorage` (`pokedo_*`), rotte e API invariate.
- `index.html`, `public/`, SEO: non si toccano.

## Stato attuale (inventario)

- `src/App.tsx` 12.569 righe: tipi (29-250), costanti, dizionari i18n (~1.700
  righe), helper puri, `SmartNumberInput`, icone allergeni via `import.meta.glob`,
  poi `App()` (3065-fine) che gestisce TUTTE le rotte: `/`, `/menu`,
  `/crea-la-tua-poke`, `/completa-ordine`, `/amministrazione` (admin completo con
  tab + provider), `/totem`, `/totem/*`, più flusso tavolo/QR.
- `src/api.ts` (494) già separato. Già estratti: `CategoryScrollCarouselSection`
  (438), `Poke3DHoverButton` (272), `AboutFishLanes` (83), `ModalPortal`.
- `src/styles.css` 15.165 righe, 53 media query, commenti di sezione parziali;
  importato una volta da `main.tsx`. `fonts.css` 560.
- Deps: react, three/@react-three/fiber, gsap, webawesome, lucide, qrcode.

## Approcci considerati

1. **Riordino essenziale** (scelto da Francesco): estrarre moduli e spacchettare
   per rotte, senza riscrivere l'interno delle sezioni.
2. Riordino profondo (componenti piccoli ovunque, test estesi): scartato —
   tempi molto più lunghi e più rischio di regressioni a parità di risultato.
3. Template dinamico/white-label: scartato da Francesco — i siti futuri saranno
   su misura.

## Come si costruisce (deciso)

Fasi incrementali, ognuna con build verde + verifica visiva prima della successiva:

- **Fase A — estrazioni fuori dal componente** (rischio quasi nullo, puri
  spostamenti): `src/types.ts`, `src/constants.ts`, `src/i18n/` (ui-text,
  pokemanager-text, allergens, `translateText`), `src/lib/` (helper puri:
  orari, formattazioni, clamp), `src/components/` (SmartNumberInput,
  OptionSurchargeCrownIcon; i componenti già estratti si spostano qui).
  App.tsx scende a ~9.500 righe.
- **Fase B — spacchettare `App()` per rotte**: `src/pages/` (Home, Menu,
  PokeBuilder, Checkout, Admin, Totem, TableFlow…). Una rotta per volta,
  commit per commit.
  **Regola sullo stato (vincolante, dal check del costruttore):** oggi `App()`
  non si smonta mai, quindi TUTTO lo stato sopravvive ai cambi pagina — incluso
  un poke costruito a metà o il form checkout compilato (non sono in
  localStorage). Il riordino deve preservare questo comportamento: ogni stato
  che oggi sopravvive alla navigazione resta sollevato nella shell/contesto e
  viene passato alle pagine; nelle pagine scende solo ciò che oggi si resetta
  comunque. Regola pratica: **nessun reset che oggi non avviene** — il diff
  screenshot non può accorgersene, quindi va garantito per costruzione.
- **Fase C — CSS**: spezzare `styles.css` in file per area (hero, menu, poke,
  checkout, admin, totem, tavoli, mobile…) importati nello stesso ordine.
- **Fase D — responsive mobile** (separata): solo dopo ok di Francesco sul
  riordino; proposte di miglioramento su anteprima, approvazione a vista.

## Verifica (il cuore del "non deve cambiare niente")

- **Tutto il collaudo pesante gira in LOCALE** (scelta del redattore, dal check
  del costruttore): l'anteprima Vercel riscrive `/api/*` verso il backend di
  PRODUZIONE (`vercel.json`), quindi ordini di prova dall'anteprima finirebbero
  nel gestionale vero del ristorante. Perciò: Playwright + `vite preview` con
  backend locale e **copia del DB di produzione ripristinata dai backup
  notturni** (dati reali, zero rischio). Lì si esercitano anche checkout,
  tavoli, totem e admin end-to-end.
- **Confronto screenshot automatico**: tutte le rotte × viewport desktop +
  mobile × almeno 2 lingue, diff pixel prima/dopo ogni fase.
- **Anteprima Vercel** del branch per il controllo umano di Francesco prima del
  merge: solo navigazione (nessun ordine di prova); al collaudo finale, al più
  un ordine reale subito annullato, come da prassi già usata.
- Ogni fase è un commit separato e reversibile; `tsc -b` verde sempre.

## Decisioni finali (Francesco, 14/12/2026)

- **Vetrina e frontend manager vivono vite separate**: nessun porting di fix
  via diff tra i due codici; ognuno si mantiene per conto suo. Il riordino
  riguarda solo la vetrina.
- **Design approvato il 14/12/2026** ("Approvo, si parte"), con le due scelte
  del redattore sopra (regola sullo stato; collaudo locale su copia del DB).

## Lasciato al costruttore

- Confini esatti dei file e nomi delle cartelle; contesto React vs passaggio di
  prop per lo stato condiviso; ordine preciso di estrazione delle rotte;
  dettagli del setup Playwright (dipendenza solo dev, non committata nel bundle).
