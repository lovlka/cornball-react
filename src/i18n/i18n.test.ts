import { describe, expect, it } from 'vitest';
import en from './en';
import { getMessages, resolveLanguage } from './index';
import sv from './sv';

describe('i18n', () => {
  it('picks Swedish for any Swedish locale, and English for the rest', () => {
    expect(resolveLanguage(['sv-SE', 'en'])).toBe('sv');
    expect(resolveLanguage(['de-DE', 'sv'])).toBe('sv');
    expect(resolveLanguage(['de-DE'])).toBe('en');
    expect(getMessages('sv')['main.title']).toBe('Lantisen');
  });

  it('has the same placeholders in every language', () => {
    // Arguments are "{name}" or "{name, type ...}"; the branches of a select are texts, not arguments.
    const placeholders = (text: string) => {
      const pattern = text.includes(', select,') ? /\{(\w+),/g : /\{(\w+)[,}]/g;
      return [...new Set([...text.matchAll(pattern)].map((match) => match[1]))].sort();
    };
    for (const id of Object.keys(en) as (keyof typeof en)[]) {
      expect(placeholders(sv[id]), id).toEqual(placeholders(en[id]));
    }
  });
});
