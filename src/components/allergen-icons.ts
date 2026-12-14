export const DEFAULT_ALLERGEN_TITLES: Record<number, string> = {
  1: "Cereali con glutine",
  2: "Crostacei",
  3: "Pesce",
  4: "Arachidi",
  5: "Soia",
  6: "Latte e derivati",
  7: "Frutta a guscio",
  8: "Molluschi",
  9: "Sesamo",
  10: "Lupini",
  11: "Senape",
  12: "Sedano",
  13: "Anidride solforosa e solfati",
  14: "Uova e derivati"
};

export const ALLERGEN_ICON_MODULES = import.meta.glob("../../IconeAllergeni/*.png", {
  eager: true,
  import: "default"
}) as Record<string, string>;

export const ALLERGEN_OPTIONS = Array.from({ length: 14 }, (_, idx) => idx + 1).map((id) => {
  const matchEntry = Object.entries(ALLERGEN_ICON_MODULES).find(([path]) =>
    new RegExp(`/0*${id}[^/]*\\.png$`, "i").test(path)
  );
  const fileName = matchEntry?.[0]?.split("/").pop() ?? "";
  const extractedTitle = fileName
    ? fileName
        .replace(/^\d+-/, "")
        .replace(/\.png$/i, "")
        .replace(/-/g, " ")
        .trim()
    : "";
  return {
    id,
    title: extractedTitle || DEFAULT_ALLERGEN_TITLES[id],
    icon_url: matchEntry?.[1] ?? ""
  };
});

export function getAllergenTitleByCode(code: number): string {
  const option = ALLERGEN_OPTIONS.find((entry) => entry.id === code);
  return option?.title ?? DEFAULT_ALLERGEN_TITLES[code] ?? String(code);
}
