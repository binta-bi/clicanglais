// N'accepte que les liens https:// (refuse javascript:, data:, etc.)
export function lienSur(url: string | null | undefined): string | null {
  const t = (url ?? '').trim()
  if (!t) return null
  try {
    return new URL(t).protocol === 'https:' ? t : null
  } catch {
    return null
  }
}
