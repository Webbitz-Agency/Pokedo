// Costanti condivise della vetrina (estratte da App.tsx, Task 3 riordino).
// ATTENZIONE: le chiavi pokedo_* sono contratti con i browser dei clienti.

export const QR_TABLE_PRINT_PER_PAGE = 12;

export const ORDER_STATUSES = ["received", "in_preparazione", "servito"];
export const ORDER_STORAGE_PUBLIC_KEY = "pokedo_order_items_public_v1";
export const PUBLIC_FILTERS_STORAGE_KEY = "pokedo_public_allergen_filters_v1";
export const OPENED_ORDERS_STORAGE_KEY = "pokedo_admin_opened_orders_v1";
export const UI_LANGUAGE_STORAGE_KEY = "pokedo_ui_language_v1";
export const POKE_PHASE_DESCRIPTION_SEED_KEY = "pokedo_poke_phase_description_seed_v1";
export const TABLE_GUEST_SESSION_PREFIX = "pokedo_table_guest_session_";
export const TABLE_GUEST_NAME_PREFIX = "pokedo_table_guest_name_";
export const TABLE_GUEST_COUNT_PREFIX = "pokedo_table_guest_count_";
export const ADMIN_STATUS_COLORS: Record<string, string> = {
  pending_confirmation: "status-preparing",
  received: "status-received",
  in_preparazione: "status-preparing",
  servito: "status-served"
};
export const ORDER_STATUS_LABELS: Record<string, string> = {
  pending_confirmation: "Da confermare",
  received: "Ricevuto",
  in_preparazione: "In preparazione",
  servito: "Servito"
};
export const TABLE_COURSES = [1, 2, 3] as const;

/* Lunghezza dell'arco di linea che collega i 5 pallini delle label di
   fase nella hero. Calcolata analiticamente: arco di raggio 53.75
   user-units (viewBox 100x100) che copre 106.26° (≈ 1.855 rad), quindi
   length = 53.75 × 1.855 ≈ 99.71. La definiamo come costante per evitare
   di dipendere da `SVGPathElement.getTotalLength()` (fragile in alcuni
   browser su path con comando `A`, e richiederebbe re-render dopo mount
   con flicker della linea). */
export const HERO_TRAIL_LENGTH = 99.71;

/* Soglie di "progress" dell'animazione (0..1) a cui ciascuna label
   delle fasi del poke deve apparire: corrispondono al frazione di arco
   tracciato quando la testa della linea attraversa la y del pallino di
   quella label.

   Geometria: arco di raggio 53.75 attorno a centro (57.25, 50). I 5
   pallini formano angoli (math) rispetto al centro:
     base     (25, 7) → 233.13°
     proteine (9, 27) → 205.51°
     green    (3.5,50) → 180.00°
     salse    (9, 73) → 154.49°
     crunchy  (25,93) → 126.87°
   Lo span totale dell'arco è 106.26°. La progress di un pallino è la
   sua distanza angolare dal punto di partenza (base) divisa per lo
   span. */
export const HERO_PHASE_PROGRESS_THRESHOLDS = [0, 0.26, 0.5, 0.74, 1] as const;

/* Durate in ms dell'animazione di tracciamento della linea. La
   draw-phase è circa il 30% più veloce della prima versione (4500 ms →
   3450 ms): la sync linea/label si conserva automaticamente perché le
   soglie in HERO_PHASE_PROGRESS_THRESHOLDS sono espresse come frazioni
   di `progress` (= cyclePos / HERO_TRAIL_DRAW_MS), quindi indipendenti
   dal valore assoluto della durata. */
export const HERO_TRAIL_DRAW_MS = 3450;
export const HERO_TRAIL_HOLD_MS = 4500;
export const HERO_TRAIL_CYCLE_MS = HERO_TRAIL_DRAW_MS + HERO_TRAIL_HOLD_MS;
