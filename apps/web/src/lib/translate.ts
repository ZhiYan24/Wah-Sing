import type { Preparation } from "@/lib/cart";
import {
  categoryNoteTranslations,
  categoryTranslations,
  itemTranslations,
} from "@/lib/menuTranslations";
import type { Language } from "@/lib/uiText";

const priceTokens: Array<[string, { hant: string; hans: string }]> = [
  ["Normal (4 Wings)", { hant: "普通（4隻雞翅）", hans: "普通（4只鸡翅）" }],
  ["Normal (w. White Rice)", { hant: "普通（附贈白飯）", hans: "普通（附赠白饭）" }],
  ["House Special Fried Rice", { hant: "本樓炒飯", hans: "本楼炒饭" }],
  ["House Special Lo Mein", { hant: "本樓撈麵", hans: "本楼捞面" }],
  ["Vegetable Fried Rice", { hant: "素菜炒飯", hans: "素菜炒饭" }],
  ["Chicken Fried Rice", { hant: "雞炒飯", hans: "鸡炒饭" }],
  ["Pork Fried Rice", { hant: "叉燒炒飯", hans: "叉烧炒饭" }],
  ["Beef Fried Rice", { hant: "牛肉炒飯", hans: "牛肉炒饭" }],
  ["Shrimp Fried Rice", { hant: "蝦炒飯", hans: "虾炒饭" }],
  ["Vegetable Lo Mein", { hant: "素菜撈麵", hans: "素菜捞面" }],
  ["Chicken Lo Mein", { hant: "雞撈麵", hans: "鸡捞面" }],
  ["Pork Lo Mein", { hant: "肉撈麵", hans: "肉捞面" }],
  ["Beef Lo Mein", { hant: "牛撈麵", hans: "牛捞面" }],
  ["Shrimp Lo Mein", { hant: "蝦撈麵", hans: "虾捞面" }],
  ["Seasonal Price", { hant: "時價", hans: "时价" }],
  ["French Fries", { hant: "薯條", hans: "薯条" }],
  ["White Rice", { hant: "白飯", hans: "白饭" }],
  ["Fried Rice", { hant: "炒飯", hans: "炒饭" }],
  ["Lo Mein", { hant: "撈麵", hans: "捞面" }],
  ["(No Side)", { hant: "無配菜", hans: "无配菜" }],
  ["12 pieces", { hant: "12件", hans: "12件" }],
  ["6 pieces", { hant: "6件", hans: "6件" }],
  ["2 Wings", { hant: "2隻雞翅", hans: "2只鸡翅" }],
  ["3 Wings", { hant: "3隻雞翅", hans: "3只鸡翅" }],
  ["5 Wings", { hant: "5隻雞翅", hans: "5只鸡翅" }],
  ["6 Wings", { hant: "6隻雞翅", hans: "6只鸡翅" }],
  ["Pint", { hant: "品脫", hans: "品脱" }],
  ["Quart", { hant: "夸脫", hans: "夸脱" }],
  ["Small", { hant: "小", hans: "小" }],
  ["Large", { hant: "大", hans: "大" }],
  [" w. ", { hant: "附贈", hans: "附赠" }],
  ["w. ", { hant: "附贈", hans: "附赠" }],
];

function pick(
  pair: { hant: string; hans: string } | undefined,
  language: Language,
  fallback: string,
) {
  if (!pair || language === "en") {
    return fallback;
  }
  return language === "zh-Hant" ? pair.hant : pair.hans;
}

export function translateCategoryName(name: string, language: Language) {
  return pick(categoryTranslations[name], language, name);
}

export function translateCategoryNote(note: string, language: Language) {
  return pick(categoryNoteTranslations[note], language, note);
}

export function translateItemName(name: string, language: Language) {
  return pick(itemTranslations[name], language, name);
}

export function translatePriceLabel(label: string | null, language: Language) {
  if (label == null || language === "en") {
    return label;
  }
  let translated = label;
  for (const [english, pair] of priceTokens) {
    translated = translated.replaceAll(english, language === "zh-Hant" ? pair.hant : pair.hans);
  }
  return translated;
}

export function translatePreparation(preparation: Preparation, language: Language) {
  if (language === "en") {
    return preparation;
  }
  if (preparation === "Soft") {
    return language === "zh-Hant" ? "軟" : "软";
  }
  if (preparation === "Well done") {
    return "熟透";
  }
  return "正常";
}

export function isSpicySearch(keyword: string, language: Language) {
  if (language === "en") {
    return keyword === "spicy" || keyword === "hot and spicy" || keyword === "hot & spicy";
  }
  return keyword === "辣" || keyword === "辣的";
}
