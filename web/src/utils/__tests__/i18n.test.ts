import { describe, it, expect } from 'vitest';
import ruLocale from '../../locales/ru.json';
import enLocale from '../../locales/en.json';

describe('i18n locale parity', () => {
  it('has identical key sets in ru.json and en.json without empty values', () => {
    const ruKeys = Object.keys(ruLocale).sort();
    const enKeys = Object.keys(enLocale).sort();

    const missingInEn = ruKeys.filter((k) => !(k in enLocale));
    const missingInRu = enKeys.filter((k) => !(k in ruLocale));

    expect(missingInEn).toEqual([]);
    expect(missingInRu).toEqual([]);

    for (const k of ruKeys) {
      expect((ruLocale as Record<string, string>)[k].trim().length).toBeGreaterThan(0);
      expect((enLocale as Record<string, string>)[k].trim().length).toBeGreaterThan(0);
    }
  });
});
