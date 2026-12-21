import { LanguagesEnum } from '@prisma/client';
import { TranslationRow } from '../utilities/translation-merge';
import ar from './email/ar.json';
import bn from './email/bn.json';
import es from './email/es.json';
import fa from './email/fa.json';
import general from './email/general.json';
import hy from './email/hy.json';
import ko from './email/ko.json';
import tl from './email/tl.json';
import vi from './email/vi.json';
import zh from './email/zh.json';

// The base email strings, one JSON file per language in ./email. Read at runtime as the layer
// beneath any database override, and used by the seed.
export const translations = (
  jurisdiction?: {
    id: string;
    name: string;
  },
  language?: LanguagesEnum,
) => {
  switch (language) {
    case LanguagesEnum.es:
      return es;
    case LanguagesEnum.vi:
      return vi;
    case LanguagesEnum.zh:
      return zh;
    case LanguagesEnum.tl:
      return tl;
    case LanguagesEnum.bn:
      return bn;
    case LanguagesEnum.ar:
      return ar;
    case LanguagesEnum.ko:
      return ko;
    case LanguagesEnum.hy:
      return hy;
    case LanguagesEnum.fa:
      return fa;
    case LanguagesEnum.en:
    default:
      if (jurisdiction) {
        return {
          footer: {
            line1: jurisdiction.name,
            line2: '',
            thankYou: 'Thank you',
            footer: jurisdiction.name,
          },
        };
      }
      return general;
  }
};

const flatten = (
  tree: Record<string, unknown>,
  prefix = '',
): TranslationRow[] =>
  Object.entries(tree ?? {}).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return value && typeof value === 'object'
      ? flatten(value as Record<string, unknown>, path)
      : [{ key: path, value: String(value) }];
  });

const baseRows = new Map<LanguagesEnum, TranslationRow[]>();

// Only English is complete; every other language fills in the subset it has translated.
// Cached because every email sent rebuilds this.
export const baseTranslationRows = (
  language: LanguagesEnum,
): TranslationRow[] => {
  const cached = baseRows.get(language);
  if (cached) {
    return cached;
  }
  const rows = flatten(
    translations(undefined, language) as Record<string, unknown>,
  );
  baseRows.set(language, rows);
  return rows;
};

// Only the footer differs per jurisdiction, and it is not translated.
export const jurisdictionTranslationRows = (jurisdiction: {
  id: string;
  name: string;
}): TranslationRow[] =>
  flatten(translations(jurisdiction) as Record<string, unknown>);
