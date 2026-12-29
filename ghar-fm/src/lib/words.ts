/**
 * The app's own words in the language of the person who holds the phone. The screens are written in English, and every
 * text passes through `tr` on its way to the glass. scripts/make-words.mts writes the translations with Sarvam 105B.
 */
import { useSyncExternalStore } from "react";
import type { Lang } from "./languages";

export type Words = Record<string, string>;
const BOOKS: Partial<Record<Lang, () => Promise<{ default: Words }>>> = {
  "hi-IN": () => import("../words/hi-IN.json"), "ta-IN": () => import("../words/ta-IN.json"), "bn-IN": () => import("../words/bn-IN.json"),
  "te-IN": () => import("../words/te-IN.json"), "mr-IN": () => import("../words/mr-IN.json"), "gu-IN": () => import("../words/gu-IN.json"),
  "kn-IN": () => import("../words/kn-IN.json"), "ml-IN": () => import("../words/ml-IN.json"), "pa-IN": () => import("../words/pa-IN.json"),
  "od-IN": () => import("../words/od-IN.json"),
};
type Form = { shape: RegExp; slots: number[]; to: string };
type Book = { lang: Lang; words: Words; forms: Form[]; known: Map<string, string> };
const ENGLISH: Book = { lang: "en-IN", words: {}, forms: [], known: new Map() };
let book = ENGLISH, wanted: Lang = "en-IN", version = 0;
const watchers = new Set<() => void>();
const redraw = () => { version++; watchers.forEach((tell) => tell()); };
/** What the family wrote or said itself, put in each language while the app runs. It is not stored. */
const learned = new Map<Lang, Words>();

/** "Make show {0}" finds "Make show 13". The most particular text is tried first. */
function formsOf(words: Words): Form[] {
  const plain = (key: string) => key.replace(/\{\d\}/g, "").length;
  return Object.keys(words).filter((key) => key.includes("{0}")).sort((a, b) => plain(b) - plain(a)).map((key) => {
    // With hardly any words around it, only a number fits. Otherwise it would catch what people say.
    const slot = plain(key) < 5 ? "(\\d+)" : "([\\s\\S]+?)";
    const parts = key.split(/\{(\d)\}/), slots = parts.filter((_, i) => i % 2).map(Number);
    return { shape: new RegExp(`^${parts.map((part, i) => (i % 2 ? slot : part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))).join("")}$`), slots, to: words[key]! };
  });
}
/** Gets a language ready, then shows it everywhere at once. */
export async function speakTo(lang: Lang): Promise<void> {
  wanted = lang;
  if (lang === book.lang) return;
  let next = ENGLISH;
  try { const words = (await BOOKS[lang]?.())?.default; if (words) next = { lang, words, forms: formsOf(words), known: new Map() }; } catch { /* English is better than nothing */ }
  if (wanted !== lang) return;
  book = next;
  if (typeof document !== "undefined") document.documentElement.lang = lang.slice(0, 2);
  redraw();
}
/** Every text of the app in one language, whatever the screen shows. English has no book. */
export async function bookOf(lang: Lang): Promise<Words> {
  try { return (await BOOKS[lang]?.())?.default ?? {}; } catch { return {}; }
}
/** One text in a language that is not on the screen, such as a message for somebody else. */
export async function textIn(lang: Lang, text: string): Promise<string> {
  return (await bookOf(lang))[text] ?? text;
}
/** Adds texts that no book can have, such as the title of a family's own show. */
export function learn(lang: Lang, words: Words) {
  learned.set(lang, { ...learned.get(lang), ...words });
  if (book.lang === lang) { book.known.clear(); redraw(); }
}
export const knows = (lang: Lang, text: string) => learned.get(lang)?.[text] !== undefined || (book.lang === lang && book.words[text] !== undefined);
export function tr(text: string): string {
  if (book === ENGLISH || !text) return text;
  const right = book.words[text] ?? learned.get(book.lang)?.[text] ?? book.known.get(text);
  if (right !== undefined) return right;
  let out = text;
  for (const { shape, slots, to } of book.forms) {
    const found = shape.exec(text);
    if (!found) continue;
    out = to.replace(/\{(\d)\}/g, (_, n: string) => tr(found[slots.indexOf(Number(n)) + 1] ?? ""));
    break;
  }
  if (book.known.size > 500) book.known.clear();
  book.known.set(text, out);
  return out;
}
const current = () => version;
/** Goes up whenever a text may read differently. For what is remembered between two drawings. */
export const useWordsVersion = (): number => useSyncExternalStore((tell) => (watchers.add(tell), () => watchers.delete(tell)), current, current);
/** The language the words are in now. Whoever uses it is drawn again when that changes. */
export const useWords = (): Lang => (useWordsVersion(), book.lang);
/** The language to start in: the one this device speaks, if the app speaks it too. */
export function deviceLang(): Lang {
  try {
    const short = (typeof navigator !== "undefined" && navigator.language ? navigator.language : Intl.DateTimeFormat().resolvedOptions().locale).slice(0, 2).toLowerCase();
    return (Object.keys(BOOKS) as Lang[]).find((lang) => lang.startsWith(short === "or" ? "od" : short)) ?? "en-IN";
  } catch { return "en-IN"; }
}
