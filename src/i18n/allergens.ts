import type { UiLanguage } from "./index";
import { getAllergenTitleByCode } from "../components/allergen-icons";

export const ALLERGEN_TITLES_I18N: Partial<Record<UiLanguage, Record<number, string>>> = {
  en: {
    1: "Gluten-containing cereals",
    2: "Crustaceans",
    3: "Fish",
    4: "Peanuts",
    5: "Soybeans",
    6: "Milk and dairy",
    7: "Tree nuts",
    8: "Molluscs",
    9: "Sesame",
    10: "Lupin",
    11: "Mustard",
    12: "Celery",
    13: "Sulphur dioxide and sulphites",
    14: "Eggs and egg products"
  },
  de: {
    1: "Glutenhaltiges Getreide",
    2: "Krebstiere",
    3: "Fisch",
    4: "Erdnüsse",
    5: "Soja",
    6: "Milch und Milchprodukte",
    7: "Schalenfrüchte",
    8: "Weichtiere",
    9: "Sesam",
    10: "Lupinen",
    11: "Senf",
    12: "Sellerie",
    13: "Schwefeldioxid und Sulfite",
    14: "Eier und Eiprodukte"
  },
  es: {
    1: "Cereales con gluten",
    2: "Crustáceos",
    3: "Pescado",
    4: "Cacahuetes",
    5: "Soja",
    6: "Leche y derivados",
    7: "Frutos de cáscara",
    8: "Moluscos",
    9: "Sésamo",
    10: "Altramuces",
    11: "Mostaza",
    12: "Apio",
    13: "Dióxido de azufre y sulfitos",
    14: "Huevos y derivados"
  },
  fr: {
    1: "Céréales contenant du gluten",
    2: "Crustacés",
    3: "Poisson",
    4: "Arachides",
    5: "Soja",
    6: "Lait et produits laitiers",
    7: "Fruits à coque",
    8: "Mollusques",
    9: "Sésame",
    10: "Lupin",
    11: "Moutarde",
    12: "Céleri",
    13: "Dioxyde de soufre et sulfites",
    14: "Œufs et ovoproduits"
  },
  zh: {
    1: "含麸质谷物",
    2: "甲壳类",
    3: "鱼类",
    4: "花生",
    5: "大豆",
    6: "牛奶及乳制品",
    7: "坚果",
    8: "软体动物",
    9: "芝麻",
    10: "羽扇豆",
    11: "芥末",
    12: "芹菜",
    13: "二氧化硫和亚硫酸盐",
    14: "鸡蛋及蛋制品"
  },
  ja: {
    1: "グルテン含有穀物",
    2: "甲殻類",
    3: "魚類",
    4: "落花生",
    5: "大豆",
    6: "牛乳・乳製品",
    7: "ナッツ類",
    8: "軟体動物",
    9: "ごま",
    10: "ルピナス",
    11: "マスタード",
    12: "セロリ",
    13: "二酸化硫黄・亜硫酸塩",
    14: "卵・卵製品"
  }
};

export function getAllergenDisplayTitle(code: number, language: UiLanguage): string {
  if (language !== "it") {
    const langTitles = ALLERGEN_TITLES_I18N[language];
    if (langTitles?.[code]) return langTitles[code];
  }
  return getAllergenTitleByCode(code);
}
