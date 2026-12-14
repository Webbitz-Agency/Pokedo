// Tipi condivisi della vetrina (estratti da App.tsx, Task 3 riordino).

export type MenuOption = { id: number; name: string; price: number; is_out_of_stock: boolean };

export type MenuGroup = {
  id: number;
  name: string;
  kind: string;
  required: boolean;
  force_min: number;
  force_max: number;
  allow_quantity: boolean;
  options: MenuOption[];
};

export type MenuItem = {
  id: number;
  name: string;
  description?: string;
  image_url?: string;
  price: number;
  active: boolean;
  allergen_codes?: number[];
  tag_ids?: string[];
  variants?: {
    id: number;
    name: string;
    choices: {
      id: number;
      name: string;
      included: boolean;
      extra_price: number;
      allergen_codes?: number[];
      tag_ids?: string[];
      is_out_of_stock?: boolean;
      inactive_until?: string | null;
    }[];
    force_min?: number;
    force_max?: number;
    linked_poke_builder_id?: number;
    linked_poke_group_id?: number;
  }[];
  groups: MenuGroup[];
};

export type MenuCategory = { id: number; name: string; description?: string; image_url?: string; active?: boolean; is_beverage?: boolean; items: MenuItem[] };

export type CartItem = {
  id: number;
  source_item_id?: number;
  variant_signature?: string;
  /** Mappa variantId → { choiceId: quantity }. Per varianti force_max=1 contiene una sola chiave con qty=1. */
  variant_selected_by_variant_id?: Record<number, Record<number, number>>;
  variant_note?: string;
  poke_builder_id?: number;
  poke_selected_by_group?: Record<number, Record<number, number>>;
  poke_note?: string;
  name: string;
  price: number;
  quantity: number;
  details?: string[];
  course?: 1 | 2 | 3;
};

export type PokeSummaryLinePart = {
  text: string;
  hasSurcharge: boolean;
  surchargeTotal: number;
};

export type PokeSummaryRowModel = {
  label: string;
  normalParts: PokeSummaryLinePart[];
  extraParts: PokeSummaryLinePart[];
};

export type BuilderItem = {
  id: number;
  name: string;
  description: string;
  image_url?: string;
  price: number;
  included_proteins: number;
  max_extra_proteins: number;
  /** Se false, la variante non compare nel flusso pubblico /crea-la-tua-poke */
  active?: boolean;
  groups: {
    id: number;
    name: string;
    description?: string;
    required: boolean;
    force_min: number;
    force_max: number;
    options: {
      id: number;
      name: string;
      price: number;
      is_out_of_stock: boolean;
      allergen_codes?: number[];
      tag_ids?: string[];
    }[];
  }[];
};

export type Order = {
  id: number;
  source: string;
  service_type: string;
  status: string;
  customer_name?: string;
  table_number?: string;
  note?: string;
  total_price: number;
  payload: Record<string, unknown>;
  created_at: string;
};

export type AdminTable = {
  id: number;
  table_number: string;
  access_code: string;
  route: string;
  created_at: string;
  occupied?: boolean;
  active_session_id?: number | null;
};

export type Route = "/" | "/menu" | "/crea-la-tua-poke" | "/completa-ordine" | "/amministrazione" | "/totem" | "/totem/crea-la-tua-poke" | "/totem/completa-ordine";

export type AdminTab = "panoramica" | "ordini" | "menu" | "poke" | "tavoli" | "impostazioni";

export type ProviderAdminTab = "panoramica" | "clienti" | "fatturazione" | "messaggi";

export type ProviderClientListItem = {
  tenant_id: number;
  tenant_slug: string;
  tenant_name: string;
  public_token?: string | null;
  active: boolean;
  company_name?: string;
  vat_number?: string;
  legal_address?: string;
  email?: string;
  contact_name?: string;
  phone?: string;
  next_billing_date?: string;
  website_domain?: string;
};

export type ProviderClientDetail = ProviderClientListItem & {
  admin_secondary_username: string;
  admin_secondary_password: string;
  payments: { id: number; payment_date: string; amount: number; status: string }[];
};

export type PokePhaseKey = "base" | "proteine" | "green" | "salsa" | "crunchy";

export type AppSettings = {
  activity: {
    logo_url: string;
    business_name: string;
    vat_number: string;
    business_phone: string;
    personal_name: string;
    personal_phone: string;
    address: string;
  };
  site: {
    poke_phase_labels: Record<PokePhaseKey, string>;
    home_hero_url: string;
    menu_hero_url: string;
    poke_hero_url: string;
    about_image_url: string;
    gallery_images: string[];
    table_cover_rules: {
      id: number;
      name: string;
      start_time: string;
      end_time: string;
      cost_pp: number;
      active: boolean;
    }[];
    tag_rules: {
      id: number;
      name: string;
      color: string;
      additional_filter: boolean;
    }[];
    pickup_asap_enabled: boolean;
    pickup_time_rule: {
      day: number;
      enabled: boolean;
      slots: {
        start_time: string;
        end_time: string;
        interval_minutes: number;
      }[];
    }[];
    orders_blocked: {
      enabled: boolean;
      reason: string;
    };
  };
};

export type PublicAllergenFiltersStorage = {
  excludedAllergens: number[];
  activeFilterTags: string[];
};

export type MenuVariantChoice = NonNullable<MenuItem["variants"]>[number]["choices"][number];

export type PokeBuilderOption = BuilderItem["groups"][number]["options"][number];

export type BeverageOption = PokeBuilderOption & { category_id?: number; category_name?: string };

export type OptionDisplayGroup = {
  key: string;
  name: string | null;
  color: string;
  options: PokeBuilderOption[];
};

export type AdditionalFilterTagOption = { id: string; name: string; color: string };
