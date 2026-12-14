import type { PokePhaseKey, AppSettings } from "../types";
import { DEFAULT_APP_SETTINGS } from "../constants";

export function hhmmToMinutes(value: string): number | null {
  const text = String(value ?? "").trim();
  if (!/^\d{2}:\d{2}$/.test(text)) return null;
  const hours = Number(text.slice(0, 2));
  const minutes = Number(text.slice(3, 5));
  if (!Number.isInteger(hours) || !Number.isInteger(minutes)) return null;
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return hours * 60 + minutes;
}

export function getTodayIsoDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getTomorrowIsoDate() {
  const now = new Date();
  now.setDate(now.getDate() + 1);
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getMinutesOfDayFromDate(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

export function pokeOptionGridWidthCh(options: readonly { name: string; price?: number }[]): string {
  if (options.length === 0) return "26";
  const crownPad = options.some((o) => (o.price ?? 0) > 0) ? 3 : 0;
  const maxLen = options.reduce((m, o) => Math.max(m, o.name.trim().length), 0);
  const withPad = Math.max(maxLen + 14 + crownPad, 22);
  return String(Math.min(52, withPad));
}

export function escapeHtml(raw: string) {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function providerBillingStatusLabel(status: string) {
  const s = String(status || "")
    .trim()
    .toLowerCase();
  if (s === "saldato" || s === "paid" || s === "ok") return "Saldato";
  if (s === "non_saldato" || s === "non saldato" || s === "unpaid" || s === "pending") {
    return "Non saldato";
  }
  return status.trim() || "—";
}

export function formatDateDdMmYyyy(value?: string | null) {
  if (!value) return "";
  const trimmed = value.trim();
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  }
  const slashMatch = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (slashMatch) return trimmed;
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    const dd = String(parsed.getDate()).padStart(2, "0");
    const mm = String(parsed.getMonth() + 1).padStart(2, "0");
    const yyyy = String(parsed.getFullYear());
    return `${dd}/${mm}/${yyyy}`;
  }
  return trimmed;
}

export function normalizePokeDetailLabel(label: string) {
  const cleanedLabel = label.trim().replace(/\.+$/g, "");
  const normalized = cleanedLabel.toLowerCase();
  if (normalized.includes("base")) return "Base";
  if (normalized.includes("prote")) return "Proteine";
  if (normalized.includes("green")) return "Green";
  if (normalized.includes("sals")) return "Salse";
  if (normalized.includes("crunch")) return "Crunchy";
  if (normalized.includes("bevand")) return "Bevande";
  return cleanedLabel;
}

export function cleanPhaseDisplayName(value: string) {
  return value.trim().replace(/\.+$/g, "");
}

export function getDefaultPhaseDescriptionForGroupName(groupName: string) {
  const normalized = cleanPhaseDisplayName(groupName).toLowerCase();
  if (normalized.includes("base")) return "Scegli la tua base";
  if (normalized.includes("prote")) return "Scegli le tue proteine";
  if (normalized.includes("green")) return "Scegli i tuoi green";
  if (normalized.includes("sals")) return "Scegli le tue salse";
  if (normalized.includes("crunch")) return "Scegli i tuoi crunchy";
  if (normalized.includes("bevand")) return "Scegli la tua bevanda";
  return "";
}

export function fileToDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Impossibile leggere il file"));
    reader.readAsDataURL(file);
  });
}

export function normalizeAppSettings(value: unknown): AppSettings {
  const input = (value ?? {}) as Partial<AppSettings>;
  const activity = (input.activity ?? {}) as Partial<AppSettings["activity"]>;
  const site = (input.site ?? {}) as Partial<AppSettings["site"]>;
  const phaseLabels = (site.poke_phase_labels ?? {}) as Partial<Record<PokePhaseKey, string>>;
  const galleryImagesRaw = Array.isArray(site.gallery_images) ? site.gallery_images : [];
  const gallery_images = galleryImagesRaw
    .map((entry) => String(entry ?? "").trim())
    .filter(Boolean);
  const coverRulesRaw = Array.isArray(site.table_cover_rules) ? site.table_cover_rules : [];
  const tagRulesRaw = Array.isArray(site.tag_rules) ? site.tag_rules : [];
  const pickupRuleRawSource = (site as { pickup_time_rule?: unknown }).pickup_time_rule;
  const pickupRuleRawList: unknown[] = Array.isArray(pickupRuleRawSource)
    ? pickupRuleRawSource
    : pickupRuleRawSource && typeof pickupRuleRawSource === "object"
    ? [pickupRuleRawSource]
    : [];
  const pickup_asap_enabled = Boolean((site as { pickup_asap_enabled?: unknown }).pickup_asap_enabled);
  const _defSlot = { start_time: "12:00", end_time: "14:00", interval_minutes: 5 };
  const _allowedIv = new Set([5, 10, 15, 20, 30]);
  const _normPickupSlot = (source: Record<string, unknown>) => {
    const st = String(source.start_time ?? "").trim();
    const et = String(source.end_time ?? "").trim();
    const ivRaw = Number(source.interval_minutes ?? _defSlot.interval_minutes);
    return {
      start_time: /^\d{2}:\d{2}$/.test(st) ? st : _defSlot.start_time,
      end_time: /^\d{2}:\d{2}$/.test(et) ? et : _defSlot.end_time,
      interval_minutes: _allowedIv.has(ivRaw) ? ivRaw : _defSlot.interval_minutes
    };
  };
  const pickup_time_rule_normalized = (() => {
    const isOldFmt =
      pickupRuleRawList.length > 0 &&
      typeof (pickupRuleRawList[0] as Record<string, unknown>).start_time === "string" &&
      typeof (pickupRuleRawList[0] as Record<string, unknown>).day === "undefined";
    if (isOldFmt) {
      const oldSlots = pickupRuleRawList
        .slice(0, 6)
        .map((e) => _normPickupSlot((e ?? {}) as Record<string, unknown>));
      const slots = oldSlots.length > 0 ? oldSlots : [{ ..._defSlot }];
      return Array.from({ length: 7 }, (_, d) => ({ day: d, enabled: true, slots }));
    }
    const seenDays = new Set<number>();
    const days = pickupRuleRawList
      .map((e) => {
        const src = (e ?? {}) as Record<string, unknown>;
        const day = Number(src.day);
        if (!Number.isInteger(day) || day < 0 || day > 6 || seenDays.has(day)) return null;
        seenDays.add(day);
        const rawSlots = Array.isArray(src.slots) ? (src.slots as unknown[]) : [];
        return {
          day,
          enabled: Boolean(src.enabled ?? true),
          slots: rawSlots.slice(0, 6).map((s) => _normPickupSlot((s ?? {}) as Record<string, unknown>))
        };
      })
      .filter(Boolean) as { day: number; enabled: boolean; slots: typeof _defSlot[] }[];
    for (let d = 0; d < 7; d++) {
      if (!seenDays.has(d)) days.push({ day: d, enabled: false, slots: [] });
    }
    days.sort((a, b) => a.day - b.day);
    return days.length > 0 ? days : Array.from({ length: 7 }, (_, d) => ({ day: d, enabled: true, slots: [{ ..._defSlot }] }));
  })();
  const ordersBlockedRaw = ((site as { orders_blocked?: unknown }).orders_blocked ?? {}) as Partial<
    AppSettings["site"]["orders_blocked"]
  >;
  const table_cover_rules = coverRulesRaw.map((entry, idx) => {
    const source = (entry ?? {}) as Record<string, unknown>;
    const start_time = String(source.start_time ?? "00:00").trim();
    const end_time = String(source.end_time ?? "23:59").trim();
    const costRaw = Number(source.cost_pp ?? 0);
    return {
      id: Number(source.id ?? idx + 1),
      name: String(source.name ?? `Coperto ${idx + 1}`).trim() || `Coperto ${idx + 1}`,
      start_time: /^\d{2}:\d{2}$/.test(start_time) ? start_time : "00:00",
      end_time: /^\d{2}:\d{2}$/.test(end_time) ? end_time : "23:59",
      cost_pp: Number.isFinite(costRaw) && costRaw > 0 ? Math.round(costRaw * 100) / 100 : 0,
      active: Boolean(source.active)
    };
  });
  const tag_rules = tagRulesRaw
    .map((entry, idx) => {
      const source = (entry ?? {}) as Record<string, unknown>;
      const name = String(source.name ?? `Tag ${idx + 1}`).trim() || `Tag ${idx + 1}`;
      const rawColor = String(source.color ?? "#22c55e").trim().toLowerCase();
      return {
        id: Number(source.id ?? idx + 1),
        name,
        color: /^#[0-9a-f]{6}$/.test(rawColor) ? rawColor : "#22c55e",
        additional_filter: Boolean(source.additional_filter)
      };
    })
    .filter((entry, idx, all) => all.findIndex((other) => other.name.toLowerCase() === entry.name.toLowerCase()) === idx);
  return {
    activity: {
      logo_url: String(activity.logo_url ?? DEFAULT_APP_SETTINGS.activity.logo_url).trim(),
      business_name: String(activity.business_name ?? DEFAULT_APP_SETTINGS.activity.business_name).trim(),
      vat_number: String(activity.vat_number ?? "").trim(),
      business_phone: String(activity.business_phone ?? DEFAULT_APP_SETTINGS.activity.business_phone).trim(),
      personal_name: String(activity.personal_name ?? DEFAULT_APP_SETTINGS.activity.personal_name).trim(),
      personal_phone: String(activity.personal_phone ?? "").trim(),
      address: String(activity.address ?? DEFAULT_APP_SETTINGS.activity.address).trim()
    },
    site: {
      poke_phase_labels: {
        base: String(phaseLabels.base ?? DEFAULT_APP_SETTINGS.site.poke_phase_labels.base).trim(),
        proteine: String(phaseLabels.proteine ?? DEFAULT_APP_SETTINGS.site.poke_phase_labels.proteine).trim(),
        green: String(phaseLabels.green ?? DEFAULT_APP_SETTINGS.site.poke_phase_labels.green).trim(),
        salsa: String(phaseLabels.salsa ?? DEFAULT_APP_SETTINGS.site.poke_phase_labels.salsa).trim(),
        crunchy: String(phaseLabels.crunchy ?? DEFAULT_APP_SETTINGS.site.poke_phase_labels.crunchy).trim()
      },
      home_hero_url: String(site.home_hero_url ?? DEFAULT_APP_SETTINGS.site.home_hero_url).trim(),
      menu_hero_url: String(site.menu_hero_url ?? DEFAULT_APP_SETTINGS.site.menu_hero_url).trim(),
      poke_hero_url: String(site.poke_hero_url ?? DEFAULT_APP_SETTINGS.site.poke_hero_url).trim(),
      about_image_url: String(site.about_image_url ?? DEFAULT_APP_SETTINGS.site.about_image_url).trim(),
      gallery_images: gallery_images.length > 0 ? gallery_images : [...DEFAULT_APP_SETTINGS.site.gallery_images],
      table_cover_rules,
      tag_rules,
      pickup_asap_enabled,
      pickup_time_rule: pickup_time_rule_normalized,
      orders_blocked: {
        enabled: Boolean(ordersBlockedRaw.enabled),
        reason: String(ordersBlockedRaw.reason ?? "").trim().slice(0, 300)
      }
    }
  };
}

export function parseTimeToMinutes(value: string) {
  const text = String(value || "").trim();
  if (!/^\d{2}:\d{2}$/.test(text)) return null;
  const [hh, mm] = text.split(":").map((part) => Number(part));
  if (!Number.isInteger(hh) || !Number.isInteger(mm) || hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
  return hh * 60 + mm;
}
