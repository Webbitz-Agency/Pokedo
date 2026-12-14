import type { CartItem, PublicAllergenFiltersStorage } from "../types";
import { PUBLIC_FILTERS_STORAGE_KEY, TABLE_GUEST_SESSION_PREFIX, TABLE_GUEST_NAME_PREFIX, TABLE_GUEST_COUNT_PREFIX } from "../constants";

export function clampCourse(value: unknown): 1 | 2 | 3 {
  const num = Number(value);
  if (num === 2 || num === 3) return num;
  return 1;
}

export function readPublicFiltersFromStorage(): PublicAllergenFiltersStorage {
  try {
    const raw = window.localStorage.getItem(PUBLIC_FILTERS_STORAGE_KEY);
    if (!raw) return { excludedAllergens: [], activeFilterTags: [] };
    const parsed = JSON.parse(raw) as Partial<PublicAllergenFiltersStorage>;
    const excludedAllergens = Array.isArray(parsed.excludedAllergens)
      ? parsed.excludedAllergens
          .map((value) => Number(value))
          .filter((value) => Number.isFinite(value) && value >= 1 && value <= 14)
          .sort((a, b) => a - b)
      : [];
    const activeFilterTags = Array.isArray(parsed.activeFilterTags)
      ? parsed.activeFilterTags.filter((value): value is string => typeof value === "string" && value.trim().length > 0)
      : [];
    return { excludedAllergens, activeFilterTags };
  } catch {
    return { excludedAllergens: [], activeFilterTags: [] };
  }
}

export function readOrderItemsFromStorage(storageKey: string): Record<number, CartItem> {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, CartItem>;
    const normalized: Record<number, CartItem> = {};
    for (const [key, value] of Object.entries(parsed)) {
      const id = Number(key);
      if (
        Number.isFinite(id) &&
        value &&
        typeof value.name === "string" &&
        typeof value.price === "number" &&
        typeof value.quantity === "number"
      ) {
        normalized[id] = {
          id,
          source_item_id: Number((value as CartItem).source_item_id || 0) || undefined,
          variant_signature: String((value as CartItem).variant_signature || "").trim() || undefined,
          variant_selected_by_variant_id:
            (value as CartItem).variant_selected_by_variant_id &&
            typeof (value as CartItem).variant_selected_by_variant_id === "object"
              ? Object.entries((value as CartItem).variant_selected_by_variant_id || {}).reduce((acc, [variantIdRaw, rawSelection]) => {
                  const variantId = Number(variantIdRaw);
                  if (!Number.isFinite(variantId)) return acc;
                  // Nuovo formato: { choiceId: qty }
                  if (rawSelection && typeof rawSelection === "object") {
                    const choiceMap: Record<number, number> = {};
                    for (const [cIdRaw, qtyRaw] of Object.entries(rawSelection as Record<string, unknown>)) {
                      const cId = Number(cIdRaw);
                      const qty = Number(qtyRaw);
                      if (Number.isFinite(cId) && cId > 0 && Number.isFinite(qty) && qty > 0) {
                        choiceMap[cId] = qty;
                      }
                    }
                    if (Object.keys(choiceMap).length > 0) {
                      acc[variantId] = choiceMap;
                    }
                  } else {
                    // Retrocompatibilità: vecchio formato `variantId -> choiceId`
                    const choiceId = Number(rawSelection);
                    if (Number.isFinite(choiceId) && choiceId > 0) {
                      acc[variantId] = { [choiceId]: 1 };
                    }
                  }
                  return acc;
                }, {} as Record<number, Record<number, number>>)
              : undefined,
          variant_note: String((value as CartItem).variant_note || "").trim() || undefined,
          poke_builder_id: Number((value as CartItem).poke_builder_id || 0) || undefined,
          poke_selected_by_group:
            (value as CartItem).poke_selected_by_group &&
            typeof (value as CartItem).poke_selected_by_group === "object"
              ? Object.entries((value as CartItem).poke_selected_by_group || {}).reduce((acc, [groupIdRaw, rawSelection]) => {
                  const groupId = Number(groupIdRaw);
                  if (!Number.isFinite(groupId) || !rawSelection || typeof rawSelection !== "object") return acc;
                  const normalizedSelection = Object.entries(rawSelection as Record<string, unknown>).reduce((selAcc, [optionIdRaw, qtyRaw]) => {
                    const optionId = Number(optionIdRaw);
                    const qty = Math.max(0, Number(qtyRaw || 0));
                    if (Number.isFinite(optionId) && qty > 0) {
                      selAcc[optionId] = qty;
                    }
                    return selAcc;
                  }, {} as Record<number, number>);
                  acc[groupId] = normalizedSelection;
                  return acc;
                }, {} as Record<number, Record<number, number>>)
              : undefined,
          poke_note: String((value as CartItem).poke_note || "").trim() || undefined,
          name: value.name,
          price: value.price,
          quantity: value.quantity,
          details: Array.isArray(value.details) ? value.details : [],
          course: clampCourse((value as CartItem).course)
        };
      }
    }
    return normalized;
  } catch {
    return {};
  }
}

export function getTableOrderStorageKey(tableNumber: string) {
  return `pokedo_order_items_table_${tableNumber}`;
}

export function getTableGuestStorageScope(tableNumber: string, accessCode: string) {
  return `${tableNumber}_${accessCode}`;
}

export function getTableGuestSessionStorageKey(scope: string) {
  return `${TABLE_GUEST_SESSION_PREFIX}${scope}`;
}

export function getTableGuestNameStorageKey(scope: string) {
  return `${TABLE_GUEST_NAME_PREFIX}${scope}`;
}

export function getTableGuestCountStorageKey(scope: string) {
  return `${TABLE_GUEST_COUNT_PREFIX}${scope}`;
}
