// Costanti condivise della vetrina (estratte da App.tsx, Task 3 riordino).
// ATTENZIONE: le chiavi pokedo_* sono contratti con i browser dei clienti.

import type { PokePhaseKey, AppSettings } from "./types";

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

export const PICKUP_PREP_BUFFER_MINUTES = 10;

export const PICKUP_HOUR_ASAP_VALUE = "__asap__";

export const PRIVACY_POLICY_URL = "/privacy.html";

export const COOKIE_POLICY_URL = "/cookie-policy.html";

export const ADMIN_POKE_PHASES: { key: PokePhaseKey }[] = [
  { key: "base" },
  { key: "proteine" },
  { key: "green" },
  { key: "salsa" },
  { key: "crunchy" }
];

export const DEFAULT_APP_SETTINGS: AppSettings = {
  activity: {
    logo_url: "",
    business_name: "Pokedo",
    vat_number: "",
    // Telefono e indirizzo arrivano SEMPRE dalle API (/api/public/settings):
    // nessun dato reale nei fallback, così il codice è riusabile per altri tenant.
    business_phone: "",
    personal_name: "",
    personal_phone: "",
    address: ""
  },
  site: {
    poke_phase_labels: {
      base: "Base",
      proteine: "Proteine",
      green: "Green",
      salsa: "Salsa",
      crunchy: "Crunchy"
    },
    home_hero_url: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1600&q=80",
    menu_hero_url: "https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?auto=format&fit=crop&w=1800&q=80",
    poke_hero_url: "https://images.unsplash.com/photo-1555126634-323283e090fa?auto=format&fit=crop&w=1800&q=80",
    about_image_url: "https://images.unsplash.com/photo-1515003197210-e0cd71810b5f?auto=format&fit=crop&w=1400&q=80",
    gallery_images: [
      "https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1515003197210-e0cd71810b5f?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?auto=format&fit=crop&w=900&q=80"
    ],
    table_cover_rules: [],
    tag_rules: [],
    pickup_asap_enabled: false,
    pickup_time_rule: Array.from({ length: 7 }, (_, d) => ({
      day: d,
      enabled: true,
      slots: [{ start_time: "12:00", end_time: "14:00", interval_minutes: 5 }]
    })),
    orders_blocked: {
      enabled: false,
      reason: ""
    }
  }
};

export const BEVERAGE_CATEGORY_SEPARATOR_COLORS = ["#2563eb", "#059669", "#d97706", "#7c3aed", "#dc2626", "#0891b2"];
