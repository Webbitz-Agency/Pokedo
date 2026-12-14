import { isPokeManagerMarketingPortal } from "../portal";
import { UI_TEXT } from "./ui-text";
import { POKEMANAGER_TEXT } from "./pokemanager-text";

export type UiLanguage = "it" | "en" | "de" | "es" | "fr" | "zh" | "ja";

export { UI_TEXT, POKEMANAGER_TEXT };
export { ALLERGEN_TITLES_I18N, getAllergenDisplayTitle } from "./allergens";

export function translateText(language: UiLanguage, key: string, vars?: Record<string, string | number>) {
  if (isPokeManagerMarketingPortal) {
    const pm = POKEMANAGER_TEXT[language]?.[key] ?? POKEMANAGER_TEXT.it[key];
    if (pm !== undefined) {
      let value = pm;
      if (vars) {
        Object.entries(vars).forEach(([k, v]) => {
          value = value.split(`{${k}}`).join(String(v));
        });
      }
      return value;
    }
  }
  let value = UI_TEXT[language]?.[key] ?? UI_TEXT.it[key] ?? key;
  if (!vars) return value;
  Object.entries(vars).forEach(([k, v]) => {
    value = value.split(`{${k}}`).join(String(v));
  });
  return value;
}
