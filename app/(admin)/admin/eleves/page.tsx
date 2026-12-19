'use client'
import { useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { champCsv } from '@/lib/csv'
import { type CoursMois, NIVEAUX as LISTE_NIVEAUX, ORDRE, NOM_NIVEAU } from '@/lib/classement'

type Eleve = {
  id: string
  nom: string
  email: string
  telephone: string | null
  niveau: string | null
  inscrit_le: string
  derniere_connexion: string | null
  nb_achats: number
  acces?: string[]
}

const nomNiveau = (n: string | null) => (n ? NOM_NIVEAU[n] || n : 'Pas encore')

type Acces = { student_id: string; course_id: string }
// Accès d'un élève rangés : Débutant · Mois 1, Mois 2 ; Intermédiaire · Mois 1 ...
function resumeAcces(ids: string[], cours: Map<string, CoursMois>) {
  const parNiveau = new Map<string, number[]>()
  for (const id of ids) {
    const c = cours.get(id)
    if (!c) continue
    parNiveau.set(c.niveau, [...(parNiveau.get(c.niveau) || []), c.mois])
  }
  return [...parNiveau.entries()]
    .sort((a, b) => (ORDRE[a[0]] ?? 9) - (ORDRE[b[0]] ?? 9))
    .map(([n, m]) => `${nomNiveau(n)} · ${m.sort((x, y) => x - y).map((x) => `Mois ${x}`).join(', ')}`)
}
const date = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Jamais'

// Le numéro est écrit sous forme ="+225..." pour qu'Excel le garde tel quel (sans le transformer en nombre).
// Seulement si c'est bien un numéro : sinon le texte est neutralisé comme les autres cellules.
const telCsv = (t: string | null) => (t && /^\+?[0-9]{6,20}$/.test(t) ? `"=""${t}"""` : champCsv(t ?? ''))

function csv(eleves: Eleve[]) {
  const lignes = [
    ['Nom', 'Email', 'Téléphone WhatsApp', 'Niveau', 'Inscrit le', 'Dernière connexion', 'Accès (niveau · mois)', 'Cours achetés', 'Statut'].map(champCsv).join(';'),
    ...eleves.map((e) =>
      [
        champCsv(e.nom),
        champCsv(e.email),
        telCsv(e.telephone),
        champCsv(nomNiveau(e.niveau)),
        champCsv(date(e.inscrit_le)),
        champCsv(date(e.derniere_connexion)),
        champCsv((e.acces || []).join(' | ')),
        champCsv(e.nb_achats),
        champCsv(e.nb_achats > 0 ? 'Élève' : 'Inscrit'),
      ].join(';')
    ),
  ]
  // BOM + point-virgule : Excel en français ouvre le fichier correctement
  return '\ufeff' + lignes.join('\r\n')
}

function Tableau({ lignes, vide }: { lignes: Eleve[]; vide: string }) {
  if (lignes.length === 0) return <p className="text-ardoise-texte">{vide}</p>
  return (
    <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-line">
      <table className="w-full min-w-[56rem] text-left text-sm">
        <thead className="bg-mist text-ardoise-texte">
          <tr>
            <th scope="col" className="px-3 py-2 font-medium">Nom</th>
            <th scope="col" className="px-3 py-2 font-medium">Email</th>
            <th scope="col" className="px-3 py-2 font-medium">WhatsApp</th>
            <th scope="col" className="px-3 py-2 font-medium">Niveau</th>
            <th scope="col" className="px-3 py-2 font-medium">Inscrit le</th>
            <th scope="col" className="px-3 py-2 font-medium">Dernière connexion</th>
            <th scope="col" className="px-3 py-2 font-medium">Accès (niveau · mois)</th>
            <th scope="col" className="px-3 py-2 font-medium">Cours achetés</th>
          </tr>
        </thead>
        <tbody>
          {lignes.map((e) => (
            <tr key={e.id} className="border-t border-line">
              <th scope="row" className="px-3 py-2 font-medium">{e.nom}</th>
              <td className="break-all px-3 py-2">{e.email}</td>
              <td className="px-3 py-2 whitespace-nowrap">
                {e.telephone ? (
                  <a
                    href={`https://wa.me/${e.telephone.slice(1)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                    aria-label={`Écrire à ${e.nom} sur WhatsApp (${e.telephone})`}
                  >
                    {e.telephone}
                  </a>
                ) : (
                  '—'
                )}
              </td>
              <td className="px-3 py-2">{nomNiveau(e.niveau)}</td>
              <td className="px-3 py-2">{date(e.inscrit_le)}</td>
              <td className="px-3 py-2">{date(e.derniere_connexion)}</td>
              <td className="px-3 py-2">
                {e.acces && e.acces.length > 0 ? e.acces.map((a) => <span key={a} className="block">{a}</span>) : '—'}
              </td>
              <td className="px-3 py-2 tabular-nums">{e.nb_achats}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function Eleves() {
  const [eleves, setEleves] = useState<Eleve[]>([])
  const [recherche, setRecherche] = useState('')
  const [fNiveau, setFNiveau] = useState('')
  const [fMois, setFMois] = useState('')
  const [cours, setCours] = useState<CoursMois[]>([])
  const [erreur, setErreur] = useState('')
  const [pret, setPret] = useState(false)

  useEffect(() => {
    let annule = false
    async function charger() {
      const { data, error } = await supabase.rpc('prof_eleves')
      const { data: ac } = await supabase.rpc('prof_eleves_acces')
      const { data: c } = await supabase.from('courses').select('id, title, niveau, mois').not('mois', 'is', null)
      if (annule) return
      if (error) setErreur(error.message)
      const liste = (c as CoursMois[]) || []
      const index = new Map(liste.map((x) => [x.id, x]))
      const parEleve = new Map<string, string[]>()
      for (const a of (ac as Acces[]) || []) parEleve.set(a.student_id, [...(parEleve.get(a.student_id) || []), a.course_id])
      setCours(liste)
      setEleves(
        ((data as Eleve[]) || []).map((e) => ({ ...e, acces: resumeAcces(parEleve.get(e.id) || [], index), _ids: parEleve.get(e.id) || [] }) as Eleve),
      )
      setPret(true)
    }
    charger()
    return () => {
      annule = true
    }
  }, [])

  const filtres = useMemo(() => {
    const q = recherche.trim().toLowerCase()
    const index = new Map(cours.map((x) => [x.id, x]))
    return eleves
      .filter(
        (e) => !q || e.nom.toLowerCase().includes(q) || e.email.toLowerCase().includes(q) || (e.telephone || '').includes(q.replace(/[\s().-]/g, ''))
      )
      .filter((e) => {
        if (!fNiveau && !fMois) return true
        const ids = ((e as Eleve & { _ids?: string[] })._ids) || []
        return ids.some((id) => {
          const c = index.get(id)
          return !!c && (!fNiveau || c.niveau === fNiveau) && (!fMois || c.mois === Number(fMois))
        })
      })
      .sort((a, b) => (ORDRE[a.niveau ?? ''] ?? 9) - (ORDRE[b.niveau ?? ''] ?? 9) || a.nom.localeCompare(b.nom, 'fr'))
  }, [eleves, recherche, fNiveau, fMois, cours])
  const moisDispo = Array.from(new Set(cours.map((c) => c.mois))).sort((a, b) => a - b)

  const avecAcces = filtres.filter((e) => e.nb_achats > 0)
  const sansAcces = filtres.filter((e) => e.nb_achats === 0)

  function exporter() {
    const blob = new Blob([csv(filtres)], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `eleves-clicanglais-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-extrabold tracking-tight text-nuit">Élèves inscrits</h1>
      {erreur && (
        <p role="alert" className="rounded-xl bg-red-50 p-3 font-medium text-red-800">
          {erreur}
        </p>
      )}
      {!pret ? (
        <p role="status">Chargement...</p>
      ) : (
        <>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <label className="flex flex-col gap-1 text-sm">
              Rechercher (nom, email ou numéro)
              <input
                type="search"
                value={recherche}
                onChange={(e) => setRecherche(e.target.value)}
                className="champ-auth !py-2 w-72 max-w-full"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Niveau
              <select value={fNiveau} onChange={(e) => setFNiveau(e.target.value)} className="champ-auth !w-auto !py-2">
                <option value="">Tous</option>
                {LISTE_NIVEAUX.map((n) => (
                  <option key={n.slug} value={n.slug}>{n.nom}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Mois
              <select value={fMois} onChange={(e) => setFMois(e.target.value)} className="champ-auth !w-auto !py-2">
                <option value="">Tous</option>
                {moisDispo.map((m) => (
                  <option key={m} value={m}>Mois {m}</option>
                ))}
              </select>
            </label>
            <div className="flex items-center gap-3">
              <p className="text-sm text-ardoise-texte" aria-live="polite">
                {filtres.length} élève{filtres.length > 1 ? 's' : ''}
                {recherche.trim() || fNiveau || fMois ? ` sur ${eleves.length}` : ''}
              </p>
              <button
                type="button"
                onClick={exporter}
                disabled={filtres.length === 0}
                className="rounded-full border-2 border-line bg-white px-4 py-2 text-sm font-semibold text-nuit hover:border-royal disabled:opacity-50"
              >
                Exporter en Excel (CSV)
              </button>
            </div>
          </div>

          {filtres.length === 0 ? (
            <p className="text-ardoise-texte">{eleves.length === 0 ? 'Aucun élève inscrit pour l’instant.' : 'Aucun résultat.'}</p>
          ) : (
            <div className="flex flex-col gap-8">
              <section aria-labelledby="t-eleves" className="flex flex-col gap-2">
                <h2 id="t-eleves" className="text-lg font-extrabold text-nuit">Élèves ({avecAcces.length})</h2>
                <p className="text-sm text-ardoise-texte">Inscrits qui ont accès à au moins un cours.</p>
                <Tableau lignes={avecAcces} vide="Aucun élève avec accès pour l’instant." />
              </section>
              <section aria-labelledby="t-inscrits" className="flex flex-col gap-2">
                <h2 id="t-inscrits" className="text-lg font-extrabold text-nuit">Inscrits ({sansAcces.length})</h2>
                <p className="text-sm text-ardoise-texte">Inscrits sans accès à un cours pour l’instant.</p>
                <Tableau lignes={sansAcces} vide="Aucun inscrit sans accès." />
              </section>
            </div>
          )}
        </>
      )}
    </div>
  )
}
