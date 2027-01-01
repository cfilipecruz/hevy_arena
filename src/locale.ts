export const languages=['en','pt-PT','pt-BR','es','fr','de'] as const
export type Language=typeof languages[number]
export function isLanguage(value:unknown):value is Language{
  return languages.some(lang=>lang===value)
}
