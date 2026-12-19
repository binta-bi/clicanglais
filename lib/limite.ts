// Limite simple d'appels par clé (mémoire du serveur) : au plus `max` appels par fenêtre.
const fenetres = new Map<string, { debut: number; n: number }>()

export function tropDAppels(cle: string, max = 20, dureeMs = 60_000, maintenant = Date.now()): boolean {
  if (fenetres.size > 5000) {
    for (const [k, f] of fenetres) if (maintenant - f.debut > dureeMs) fenetres.delete(k)
  }
  const f = fenetres.get(cle)
  if (!f || maintenant - f.debut > dureeMs) {
    fenetres.set(cle, { debut: maintenant, n: 1 })
    return false
  }
  f.n += 1
  return f.n > max
}
