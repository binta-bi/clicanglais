export type CoursMois = { id: string; title: string; niveau: string; mois: number }

export const ORDRE: Record<string, number> = { debutant: 0, intermediaire: 1, avance: 2 }
export const NIVEAUX = [
  { slug: 'debutant', nom: 'Débutant' },
  { slug: 'intermediaire', nom: 'Intermédiaire' },
  { slug: 'avance', nom: 'Avancé' },
]
export const NOM_NIVEAU: Record<string, string> = { debutant: 'Débutant', intermediaire: 'Intermédiaire', avance: 'Avancé' }

const sans = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export type Classe = { niveau: string | null; mois: number | null; libelle: string }

// Déduit le niveau et le mois d'un achat à partir de son nom ("Niveau Débutant complet" ou titre d'un cours)
export function classer(achat: string, cours: CoursMois[]): Classe {
  const a = sans(achat)
  const complet = a.match(/niveau\s+(debutant|intermediaire|avance)\s+complet/)
  if (complet) return { niveau: complet[1], mois: null, libelle: `${NOM_NIVEAU[complet[1]]} · Niveau complet` }
  const c = cours.find((x) => x.title === achat)
  if (c) return { niveau: c.niveau, mois: c.mois, libelle: `${NOM_NIVEAU[c.niveau] ?? c.niveau} · Mois ${c.mois}` }
  const niv = a.match(/debutant|intermediaire|avance/)?.[0] ?? null
  const m = a.match(/mois\s*(\d+)/)
  return { niveau: niv, mois: m ? Number(m[1]) : null, libelle: achat }
}

// Ordre : Débutant, Intermédiaire, Avancé ; dans un niveau Mois 1, 2, 3 puis Niveau complet
export const comparer = (x: Classe, y: Classe) =>
  (ORDRE[x.niveau ?? ''] ?? 9) - (ORDRE[y.niveau ?? ''] ?? 9) || (x.mois ?? 99) - (y.mois ?? 99)

export function correspond(c: Classe, fNiveau: string, fMois: string) {
  if (fNiveau && c.niveau !== fNiveau) return false
  if (fMois === 'complet') return c.mois === null
  if (fMois && c.mois !== Number(fMois)) return false
  return true
}
