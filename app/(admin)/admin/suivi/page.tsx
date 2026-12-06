'use client'
import { useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'

type Ligne = {
  student_id: string
  nom: string
  email: string
  course_id: string
  cours: string
  niveau: string
  mois: number | null
  lesson_id: string
  lecon: string
  ordre: number
  termine: boolean
  vu_le: string | null
  termine_le: string | null
  nb_lecons: number
}

const NIVEAUX: Record<string, string> = { debutant: 'Débutant', intermediaire: 'Intermédiaire', avance: 'Avancé' }
const th = 'px-3 py-2.5 font-semibold'

const quand = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }) : '—'

function telecharger(nom: string, lignes: (string | number)[][]) {
  const champ = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`
  const contenu = '﻿' + lignes.map((l) => l.map(champ).join(';')).join('\r\n')
  const url = URL.createObjectURL(new Blob([contenu], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${nom}-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export default function Suivi() {
  const [lignes, setLignes] = useState<Ligne[]>([])
  const [pret, setPret] = useState(false)
  const [erreur, setErreur] = useState('')
  const [vue, setVue] = useState<'detail' | 'eleve'>('detail')
  const [cours, setCours] = useState('')
  const [etat, setEtat] = useState<'tout' | 'termine' | 'ouvert'>('tout')
  const [recherche, setRecherche] = useState('')

  useEffect(() => {
    let annule = false
    supabase.rpc('prof_suivi_lecons').then(({ data, error }) => {
      if (annule) return
      if (error) setErreur(error.message)
      setLignes((data as Ligne[]) || [])
      setPret(true)
    })
    return () => {
      annule = true
    }
  }, [])

  const listeCours = useMemo(() => {
    const m = new Map<string, string>()
    lignes.forEach((l) => m.set(l.course_id, l.cours))
    return Array.from(m, ([id, titre]) => ({ id, titre })).sort((a, b) => a.titre.localeCompare(b.titre, 'fr'))
  }, [lignes])

  const filtres = useMemo(() => {
    const q = recherche.trim().toLowerCase()
    return lignes.filter(
      (l) =>
        (!cours || l.course_id === cours) &&
        (etat === 'tout' || (etat === 'termine' ? l.termine : !l.termine)) &&
        (!q || l.nom.toLowerCase().includes(q) || l.email.toLowerCase().includes(q))
    )
  }, [lignes, cours, etat, recherche])

  // Vue par élève : pour chaque élève et chaque cours, nombre de leçons ouvertes et terminées
  const parEleve = useMemo(() => {
    const m = new Map<string, { nom: string; email: string; cours: string; nb: number; ouvertes: number; terminees: number; derniere: string | null }>()
    filtres.forEach((l) => {
      const cle = `${l.student_id}:${l.course_id}`
      const e = m.get(cle) || { nom: l.nom, email: l.email, cours: l.cours, nb: l.nb_lecons, ouvertes: 0, terminees: 0, derniere: null }
      e.ouvertes += 1
      if (l.termine) e.terminees += 1
      const d = l.termine_le || l.vu_le
      if (d && (!e.derniere || d > e.derniere)) e.derniere = d
      m.set(cle, e)
    })
    return Array.from(m.values()).sort((a, b) => a.nom.localeCompare(b.nom, 'fr') || a.cours.localeCompare(b.cours, 'fr'))
  }, [filtres])

  function exporter() {
    if (vue === 'detail') {
      telecharger('suivi-lecons', [
        ['Élève', 'Email', 'Cours', 'Leçon', 'État', 'Ouverte le', 'Terminée le'],
        ...filtres.map((l) => [l.nom, l.email, l.cours, l.lecon, l.termine ? 'Terminée' : 'Ouverte', quand(l.vu_le), quand(l.termine_le)]),
      ])
    } else {
      telecharger('suivi-par-eleve', [
        ['Élève', 'Email', 'Cours', 'Leçons ouvertes', 'Leçons terminées', 'Leçons du cours', 'Dernière activité'],
        ...parEleve.map((e) => [e.nom, e.email, e.cours, e.ouvertes, e.terminees, e.nb, quand(e.derniere)]),
      ])
    }
  }

  const champ = 'champ-auth'
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-extrabold tracking-tight text-nuit">Suivi des leçons</h1>
      <p className="text-sm text-ardoise-texte">
        Quels élèves ont ouvert ou terminé les leçons vidéo. Une leçon est « terminée » quand la vidéo est regardée jusqu’à la fin. Le suivi
        compte à partir de la mise en ligne de cette page.
      </p>
      {erreur && (
        <p role="alert" className="rounded-xl bg-red-50 p-3 font-medium text-red-800">
          {erreur}
        </p>
      )}

      {!pret ? (
        <p role="status">Chargement...</p>
      ) : (
        <>
          <div className="flex flex-wrap items-end gap-3">
            <div role="tablist" aria-label="Affichage" className="flex gap-2">
              {([['detail', 'Détail'], ['eleve', 'Par élève']] as const).map(([v, nom]) => (
                <button
                  key={v}
                  type="button"
                  role="tab"
                  aria-selected={vue === v}
                  onClick={() => setVue(v)}
                  className={`rounded-full px-4 py-1.5 text-sm font-semibold ring-1 ring-line ${vue === v ? 'bg-navy text-white' : 'bg-white text-navy hover:bg-mist'}`}
                >
                  {nom}
                </button>
              ))}
            </div>
            <label className="flex flex-col gap-1 text-sm font-semibold text-nuit">
              Cours
              <select value={cours} onChange={(e) => setCours(e.target.value)} className={`${champ} !w-auto min-w-52`}>
                <option value="">Tous les cours</option>
                {listeCours.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.titre}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm font-semibold text-nuit">
              État
              <select value={etat} onChange={(e) => setEtat(e.target.value as typeof etat)} className={`${champ} !w-auto`}>
                <option value="tout">Toutes</option>
                <option value="termine">Terminées</option>
                <option value="ouvert">Ouvertes, non terminées</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm font-semibold text-nuit">
              Élève
              <input value={recherche} onChange={(e) => setRecherche(e.target.value)} placeholder="Nom ou email" className={`${champ} !w-auto min-w-52`} />
            </label>
            <button type="button" onClick={exporter} disabled={filtres.length === 0} className="btn-hero ml-auto disabled:opacity-50">
              Exporter (Excel)
            </button>
          </div>

          <p className="text-sm text-ardoise-texte">
            {vue === 'detail' ? `${filtres.length} ligne${filtres.length > 1 ? 's' : ''}` : `${parEleve.length} élève${parEleve.length > 1 ? 's' : ''} par cours`}
          </p>

          {filtres.length === 0 ? (
            <p className="text-ardoise-texte">Aucune activité enregistrée pour l’instant.</p>
          ) : vue === 'detail' ? (
            <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-line">
              <table className="w-full min-w-[52rem] text-left text-sm">
                <thead className="bg-mist text-ardoise-texte">
                  <tr>
                    <th scope="col" className={th}>Élève</th>
                    <th scope="col" className={th}>Cours</th>
                    <th scope="col" className={th}>Leçon</th>
                    <th scope="col" className={th}>État</th>
                    <th scope="col" className={th}>Ouverte le</th>
                    <th scope="col" className={th}>Terminée le</th>
                  </tr>
                </thead>
                <tbody>
                  {filtres.map((l) => (
                    <tr key={`${l.student_id}-${l.lesson_id}`} className="border-t border-line">
                      <th scope="row" className="px-3 py-2 font-medium">
                        {l.nom}
                        <span className="block break-all text-xs font-normal text-ardoise-texte">{l.email}</span>
                      </th>
                      <td className="px-3 py-2">
                        {l.cours}
                        <span className="block text-xs text-ardoise-texte">{NIVEAUX[l.niveau] || l.niveau}{l.mois ? `, mois ${l.mois}` : ''}</span>
                      </td>
                      <td className="px-3 py-2">{l.lecon}</td>
                      <td className="px-3 py-2">
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${l.termine ? 'bg-green-100 text-green-900' : 'bg-mist text-ardoise-texte'}`}>
                          {l.termine ? 'Terminée' : 'Ouverte'}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2">{quand(l.vu_le)}</td>
                      <td className="whitespace-nowrap px-3 py-2">{quand(l.termine_le)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-line">
              <table className="w-full min-w-[48rem] text-left text-sm">
                <thead className="bg-mist text-ardoise-texte">
                  <tr>
                    <th scope="col" className={th}>Élève</th>
                    <th scope="col" className={th}>Cours</th>
                    <th scope="col" className={th}>Ouvertes</th>
                    <th scope="col" className={th}>Terminées</th>
                    <th scope="col" className={th}>Avancement</th>
                    <th scope="col" className={th}>Dernière activité</th>
                  </tr>
                </thead>
                <tbody>
                  {parEleve.map((e, i) => {
                    const p = e.nb ? Math.round((e.terminees / e.nb) * 100) : 0
                    return (
                      <tr key={i} className="border-t border-line">
                        <th scope="row" className="px-3 py-2 font-medium">
                          {e.nom}
                          <span className="block break-all text-xs font-normal text-ardoise-texte">{e.email}</span>
                        </th>
                        <td className="px-3 py-2">{e.cours}</td>
                        <td className="px-3 py-2 tabular-nums">{e.ouvertes} / {e.nb}</td>
                        <td className="px-3 py-2 tabular-nums">{e.terminees} / {e.nb}</td>
                        <td className="px-3 py-2">
                          <span className="flex items-center gap-2">
                            <span aria-hidden="true" className="h-2 w-20 overflow-hidden rounded-full bg-mist">
                              <span className="block h-full rounded-full bg-cuivre" style={{ width: `${p}%` }} />
                            </span>
                            <span className="tabular-nums">{p} %</span>
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-2">{quand(e.derniere)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  )
}
