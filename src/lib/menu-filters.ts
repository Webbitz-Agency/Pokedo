import type { MenuItem, MenuVariantChoice, PokeBuilderOption, BeverageOption, OptionDisplayGroup, AdditionalFilterTagOption } from "../types";
import { BEVERAGE_CATEGORY_SEPARATOR_COLORS } from "../constants";
import { getAllergenTitleByCode } from "../components/allergen-icons";

export function isBeverageGroupName(name: string): boolean {
  const normalized = String(name || "").toLowerCase();
  return ["bevand", "bibit", "drink", "beverage"].some((keyword) => normalized.includes(keyword));
}

export function normalizeIngredientKey(name: string) {
  return name.trim().toLowerCase();
}

export function sanitizeAllergenCodes(value: unknown): number[] {
  const rawValues = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(",")
      : [];
  const clean = rawValues
    .map((entry) => Number(String(entry).trim()))
    .filter((entry) => Number.isInteger(entry) && entry >= 1 && entry <= 14);
  return Array.from(new Set(clean)).sort((a, b) => a - b);
}

export function choiceHasExcludedAllergen(
  choice: { allergen_codes?: number[] },
  excludedAllergens: number[]
): boolean {
  if (excludedAllergens.length === 0) return false;
  return sanitizeAllergenCodes(choice.allergen_codes).some((code) => excludedAllergens.includes(code));
}

export function isVariantChoiceActive(choice: { is_out_of_stock?: boolean; inactive_until?: string | null }): boolean {
  if (!choice.is_out_of_stock) return true;
  const untilRaw = choice.inactive_until;
  if (!untilRaw) return false;
  const today = new Date();
  const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  return untilRaw < todayIso;
}

export function filterVariantChoices(choices: MenuVariantChoice[] | undefined, excludedAllergens: number[]) {
  return (Array.isArray(choices) ? choices : []).filter((choice) => {
    if (!isVariantChoiceActive(choice)) return false;
    if (excludedAllergens.length === 0) return true;
    return !choiceHasExcludedAllergen(choice, excludedAllergens);
  });
}

export function filterMenuItemVariantsForAllergens(item: MenuItem, excludedAllergens: number[]) {
  const variants = Array.isArray(item.variants) ? item.variants : [];
  return variants
    .map((variant) => ({
      ...variant,
      choices: filterVariantChoices(variant.choices, excludedAllergens)
    }))
    .filter((variant) => variant.choices.length > 0);
}

export function filterVariantChoicesForTags(
  choices: MenuVariantChoice[] | undefined,
  activeTagIds: string[]
): MenuVariantChoice[] {
  if (activeTagIds.length === 0) {
    return (Array.isArray(choices) ? choices : []).filter(isVariantChoiceActive);
  }
  return (Array.isArray(choices) ? choices : []).filter((choice) => {
    if (!isVariantChoiceActive(choice)) return false;
    return matchesAdditionalFilterTags(choice.tag_ids, activeTagIds);
  });
}

export function filterMenuItemVariantsForAllFilters(
  item: MenuItem,
  excludedAllergens: number[],
  activeTagIds: string[]
) {
  const variants = Array.isArray(item.variants) ? item.variants : [];
  return variants
    .map((variant) => {
      const allergenFiltered = filterVariantChoices(variant.choices, excludedAllergens);
      const tagFiltered = filterVariantChoicesForTags(allergenFiltered, activeTagIds);
      return { ...variant, choices: tagFiltered };
    })
    .filter((variant) => variant.choices.length > 0);
}

export function buildOptionDisplayGroups(
  options: PokeBuilderOption[],
  isBeverageGroup: boolean,
  tagRules: { name: string; color: string }[]
): OptionDisplayGroup[] {
  if (isBeverageGroup) {
    const groups: OptionDisplayGroup[] = [];
    let colorIdx = 0;
    for (const option of options) {
      const beverage = option as BeverageOption;
      const categoryName = String(beverage.category_name ?? "").trim() || "Altro";
      const groupKey = `cat-${categoryName}`;
      let existing = groups.find((group) => group.key === groupKey);
      if (!existing) {
        const color = BEVERAGE_CATEGORY_SEPARATOR_COLORS[colorIdx % BEVERAGE_CATEGORY_SEPARATOR_COLORS.length];
        colorIdx += 1;
        existing = { key: groupKey, name: categoryName, color, options: [] };
        groups.push(existing);
      }
      existing.options.push(option);
    }
    return groups;
  }

  const tagMap = new Map<string, { name: string; color: string }>();
  tagRules.forEach((rule) => {
    const key = normalizeIngredientKey(rule.name);
    if (key) tagMap.set(key, { name: rule.name, color: rule.color });
  });
  const groups: OptionDisplayGroup[] = [];
  const untagged: OptionDisplayGroup = { key: "untagged", name: null, color: "#cbd5e1", options: [] };
  for (const option of options) {
    const optionTagIds = Array.isArray(option.tag_ids) ? option.tag_ids : [];
    const firstMatching = optionTagIds.find((tagId) => tagMap.has(tagId));
    if (firstMatching && tagMap.has(firstMatching)) {
      const meta = tagMap.get(firstMatching)!;
      let existing = groups.find((group) => group.key === firstMatching);
      if (!existing) {
        existing = { key: firstMatching, name: meta.name, color: meta.color, options: [] };
        groups.push(existing);
      }
      existing.options.push(option);
    } else {
      untagged.options.push(option);
    }
  }
  if (untagged.options.length > 0) groups.push(untagged);
  return groups;
}

export function menuItemVisibleInAllergenFilter(item: MenuItem, excludedAllergens: number[]): boolean {
  if (excludedAllergens.length === 0) return true;
  const baseAllergens = sanitizeAllergenCodes(item.allergen_codes);
  if (baseAllergens.some((code) => excludedAllergens.includes(code))) return false;
  const hasConfiguredVariants = (Array.isArray(item.variants) ? item.variants : []).some(
    (variant) => Array.isArray(variant.choices) && variant.choices.length > 0
  );
  if (!hasConfiguredVariants) return true;
  return filterMenuItemVariantsForAllergens(item, excludedAllergens).length > 0;
}

export function menuItemVisibleInPublicFilters(
  item: MenuItem,
  excludedAllergens: number[],
  activeFilterTagIds: string[]
): boolean {
  if ((item as MenuItem & { active?: boolean }).active === false) return false;
  if (!menuItemVisibleInAllergenFilter(item, excludedAllergens)) return false;
  if (activeFilterTagIds.length === 0) return true;
  // La decisione spetta SOLO al tag BASE del prodotto.
  // Se non è selezionato, il prodotto non può essere vegano/vegetariano
  // indipendentemente da cosa hanno le sue varianti.
  return itemMatchesAdditionalFilterTags(item, activeFilterTagIds);
}

export function sanitizeTagIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const unique: string[] = [];
  value.forEach((entry) => {
    const normalized = String(entry ?? "").trim().toLowerCase();
    if (!normalized) return;
    if (!unique.includes(normalized)) unique.push(normalized);
  });
  return unique;
}

export function getTagRuleKey(name: string): string {
  return normalizeIngredientKey(name);
}

export function matchesAdditionalFilterTags(tagIds: string[] | undefined, activeFilterTagIds: string[]): boolean {
  if (activeFilterTagIds.length === 0) return true;
  const normalized = sanitizeTagIds(tagIds);
  return activeFilterTagIds.some((tagId) => normalized.includes(tagId));
}

export function buildAdditionalFilterTagRulesMap(
  tagRules: { name: string; color: string; additional_filter?: boolean }[]
): Map<string, AdditionalFilterTagOption> {
  const rulesByKey = new Map<string, AdditionalFilterTagOption>();
  tagRules.forEach((rule) => {
    if (!rule.additional_filter) return;
    const id = getTagRuleKey(rule.name);
    if (!id) return;
    rulesByKey.set(id, {
      id,
      name: rule.name.trim() || "Tag",
      color: rule.color
    });
  });
  return rulesByKey;
}

export function getItemAdditionalFilterTags(
  tagIds: string[] | undefined,
  tagRules: { name: string; color: string; additional_filter?: boolean }[]
): AdditionalFilterTagOption[] {
  const rulesByKey = buildAdditionalFilterTagRulesMap(tagRules);
  return sanitizeTagIds(tagIds)
    .map((id) => rulesByKey.get(id) ?? null)
    .filter((entry): entry is AdditionalFilterTagOption => entry != null);
}

export function variantForceMin(variant: { force_min?: number; force_max?: number }): number {
  const max = Math.max(1, Number(variant.force_max ?? 1));
  return Math.max(0, Math.min(Number(variant.force_min ?? 1), max));
}

export function getItemChoiceAdditionalFilterTags(
  _item: MenuItem,
  _tagRules: { name: string; color: string; additional_filter?: boolean }[]
): AdditionalFilterTagOption[] {
  return [];
}

export function itemMatchesAdditionalFilterTags(item: MenuItem, activeFilterTagIds: string[]): boolean {
  if (activeFilterTagIds.length === 0) return true;
  return matchesAdditionalFilterTags(item.tag_ids, activeFilterTagIds);
}

export function extractAllergenCodesFromName(name: string) {
  const match = name.match(/\s*\((\s*\d+\s*(?:,\s*\d+\s*)*)\)\s*$/);
  if (!match) {
    return { cleanName: name, allergens: null as string | null };
  }
  const cleanName = name.replace(match[0], "").trim();
  const allergens = match[1].split(",").map((value) => value.trim()).filter(Boolean).join(", ");
  return { cleanName, allergens: allergens || null };
}

export function formatAllergenNames(codes: number[]): string {
  return codes
    .slice()
    .sort((a, b) => a - b)
    .map((code) => getAllergenTitleByCode(code))
    .join(" ");
}

export function formatAllergenCodesForNote(codes: number[]): string {
  return formatAllergenNames(codes);
}
