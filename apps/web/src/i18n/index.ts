import hu from './hu.json';

/** UI language. Add another JSON file (e.g. en.json) and switch here to translate the app. */
export const locale = 'hu' as const;
const messages: Record<string, string> = hu;

export type MessageKey = keyof typeof hu;

/** Translate a UI string; {name} placeholders are filled from params. */
export function t(key: MessageKey, params: Record<string, string | number> = {}): string {
  const template = messages[key] ?? key;
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(params[k] ?? `{${k}}`));
}

/** Pick the current language from a pack's localized text. */
export const tx = (text: { hu: string } & Record<string, string>): string => text[locale] ?? text.hu;
