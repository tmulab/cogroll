// Módulo leve de i18n do CogRoll (pt-BR / en): persistência em localStorage,
// suporte a ?lang=en|pt-BR, interpolação {chave} e assinatura reativa de troca de idioma.
import type { LevelDocument } from '../domain/scene.ts';
import { en } from './en.ts';
import { ptBR, type MessageKey, type Messages } from './pt-BR.ts';

export type Locale = 'pt-BR' | 'en';
export const LOCALE_KEY = 'cogroll:locale:v1';

const DICTS: Record<Locale, Messages> = {
  'pt-BR': ptBR,
  en,
};

type Listener = (locale: Locale) => void;
const listeners = new Set<Listener>();
let currentLocale: Locale = 'pt-BR';

function normalizeLocale(raw: string | null | undefined): Locale | null {
  if (!raw) return null;
  const low = raw.toLowerCase();
  if (low === 'en' || low.startsWith('en-')) return 'en';
  if (low === 'pt' || low === 'pt-br' || low.startsWith('pt-')) return 'pt-BR';
  return null;
}

function applyDocumentLang(locale: Locale) {
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.lang = locale;
  }
}

export function initLocale(): Locale {
  let picked: Locale | null = null;
  if (typeof window !== 'undefined' && window.location) {
    const param = new URLSearchParams(window.location.search).get('lang');
    picked = normalizeLocale(param);
  }
  if (!picked) {
    try {
      picked = normalizeLocale(localStorage.getItem(LOCALE_KEY));
    } catch {
      picked = null;
    }
  }
  currentLocale = picked ?? 'pt-BR';
  applyDocumentLang(currentLocale);
  return currentLocale;
}

export function getLocale(): Locale {
  return currentLocale;
}

export function setLocale(next: Locale): void {
  currentLocale = next;
  try {
    localStorage.setItem(LOCALE_KEY, next);
  } catch { /* ignora storage bloqueado */ }
  applyDocumentLang(next);
  for (const fn of listeners) fn(next);
}

export function onLocaleChange(listener: Listener): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function t(key: MessageKey, vars?: Record<string, string | number>): string {
  const dict = DICTS[currentLocale];
  let out = dict[key] ?? ptBR[key];
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      out = out.replaceAll(`{${k}}`, String(v));
    }
  }
  return out;
}

export function numberLocale(): string {
  return currentLocale === 'en' ? 'en-US' : 'pt-BR';
}

export function assetLabel(assetId: string): string {
  const key = `asset.${assetId}` as MessageKey;
  return key in ptBR ? t(key) : assetId;
}

export function paramLabel(paramKey: string): string {
  const key = `param.${paramKey}` as MessageKey;
  return key in ptBR ? t(key) : paramKey;
}

export function pieceFact(assetId: string): string {
  const key = `pieceFact.${assetId}` as MessageKey;
  return key in ptBR ? t(key) : '';
}

export function levelTitle(level: Pick<LevelDocument, 'id' | 'title'>): string {
  const key = `level.${level.id}.title` as MessageKey;
  return key in ptBR ? t(key) : level.title;
}

export function levelObjective(level: Pick<LevelDocument, 'id' | 'objective'>): string {
  const key = `level.${level.id}.objective` as MessageKey;
  return key in ptBR ? t(key) : level.objective;
}

export { en, ptBR, type MessageKey, type Messages };
