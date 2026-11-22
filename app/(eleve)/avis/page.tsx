'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

const MAX = 1000

export default function MonAvis() {
  const router = useRouter()
  const [userId, setUserId] = useState('')
  const [avisId, setAvisId] = useState<string | null>(null)
  const [note, setNote] = useState(0)
  const [texte, setTexte] = useState('')
  const [pret, setPret] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const [info, setInfo] = useState('')
  const [erreur, setErreur] = useState('')

  useEffect(() => {
    async function init() {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) {
        router.replace('/connexion')
        return
      }
      const { data } = await supabase
        .from('reviews')
        .select('id, rating, content')
        .eq('student_id', user.id)
        .is('course_id', null)
        .maybeSingle()
      setUserId(user.id)
      if (data) {
        setAvisId(data.id)
        setNote(data.rating ?? 0)
        setTexte(data.content)
      }
      setPret(true)
    }
    init()
  }, [router])

  async function publier(e: React.FormEvent) {
    e.preventDefault()
    setErreur('')
    setInfo('')
    if (!note) {
      setErreur('Choisis une note de 1 à 5 étoiles.')
      return
    }
    setEnvoi(true)
    const champs = { rating: note, content: texte.trim() }
    const { data, error } = avisId
      ? await supabase
          .from('reviews')
          .update({ ...champs, created_at: new Date().toISOString() })
          .eq('id', avisId)
          .select('id')
          .single()
      : await supabase.from('reviews').insert({ ...champs, student_id: userId, course_id: null }).select('id').single()
    setEnvoi(false)
    if (error) {
      setErreur("Ton avis n'a pas pu être enregistré. Réessaie dans un instant.")
      return
    }
    setAvisId(data.id)
    setInfo('Merci ! Ton avis est publié sur la page d’accueil.')
  }

  async function supprimer() {
    if (!avisId || !window.confirm('Supprimer ton avis ?')) return
    const { error } = await supabase.from('reviews').delete().eq('id', avisId)
    if (error) {
      setErreur("La suppression a échoué. Réessaie dans un instant.")
      return
    }
    setAvisId(null)
    setNote(0)
    setTexte('')
    setInfo('Ton avis est supprimé.')
  }

  return (
    <div className="hero-ivoire min-h-[calc(100dvh-4.2rem)]">
      <div className="mx-auto max-w-2xl px-5 py-12">
        <h1 className="text-3xl font-extrabold tracking-tight text-nuit sm:text-4xl">Ton avis sur ClicAnglais</h1>
        <p className="mt-3 text-lg text-ardoise-texte">
          Dis-nous ce que tu penses du cours en général. Ton avis est publié sur la page d&apos;accueil avec ton prénom.
        </p>

        {!pret ? (
          <p role="status" className="mt-8">
            Chargement...
          </p>
        ) : (
          <form onSubmit={publier} className="mt-8 flex flex-col gap-5 rounded-3xl bg-white p-6 ring-1 ring-nuit/10">
            <fieldset>
              <legend className="font-bold text-nuit">Ta note</legend>
              <div className="mt-2 flex gap-1" role="radiogroup" aria-label="Note sur 5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={note === n}
                    aria-label={`${n} sur 5`}
                    onClick={() => setNote(n)}
                    className={`text-4xl leading-none transition-colors ${n <= note ? 'text-brand-dark' : 'text-line hover:text-brand'}`}
                  >
                    ★
                  </button>
                ))}
              </div>
            </fieldset>
            <label className="flex flex-col gap-2 font-bold text-nuit">
              Ton avis
              <textarea
                value={texte}
                onChange={(e) => setTexte(e.target.value)}
                maxLength={MAX}
                rows={6}
                required
                className="champ-auth font-normal"
              />
              <span className="text-sm font-normal text-ardoise-texte">
                {texte.length} / {MAX}
              </span>
            </label>
            {erreur && (
              <p role="alert" className="rounded-xl bg-red-50 p-3 font-medium text-red-800">
                {erreur}
              </p>
            )}
            {info && (
              <p role="status" className="rounded-xl bg-green-50 p-3 font-medium text-green-900">
                {info}{' '}
                {avisId && (
                  <Link href="/" className="underline">
                    Voir l’accueil
                  </Link>
                )}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" disabled={envoi || !texte.trim()} className="btn-hero disabled:opacity-50">
                {envoi ? 'Enregistrement...' : avisId ? 'Modifier mon avis' : 'Publier mon avis'}
              </button>
              {avisId && (
                <button type="button" onClick={supprimer} className="px-3 py-2 text-sm font-semibold text-red-700 underline">
                  Supprimer mon avis
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
