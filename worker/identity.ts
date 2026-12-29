export const lifetime = 86400
export const now = () => Math.floor(Date.now() / 1000)
const hex = (b: Uint8Array) => Array.from(b, n => n.toString(16).padStart(2, '0')).join('')
export const random = () => hex(crypto.getRandomValues(new Uint8Array(32)))

export async function hash(value: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return hex(new Uint8Array(digest))
}
