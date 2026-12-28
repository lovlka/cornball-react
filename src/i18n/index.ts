import en, { type MessageId, type Messages } from './en';
import sv from './sv';

const messages: Record<string, Messages> = { en, sv };

/** The first of the browser's languages we have texts for; English otherwise. */
export function resolveLanguage(languages: readonly string[]): string {
  return languages.map((tag) => tag.toLowerCase().split('-')[0]!).find((language) => language in messages) ?? 'en';
}

export function getMessages(language: string): Messages {
  return messages[language] ?? en;
}

declare global {
  // Makes every react-intl message id checked against the English catalogue.
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace FormatjsIntl {
    interface Message {
      ids: MessageId;
    }
  }
}
