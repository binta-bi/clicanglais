'use client'
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

type Avis = {
  id: string
  student_id: string
  auteur: string
  rating: number | null
  content: string
  created_at: string
}

function Etoiles({ note }: { note: number }) {
  return (
    <span role="img" aria-label={`Note : ${note} sur 5`} className="text-brand-dark">
      {'★'.repeat(note)}
      <span className="text-line">{'★'.repeat(5 - note)}</span>
    </span>
  )
}

export default function AvisCours({ courseId }: { courseId: string }) {
  const [avis, setAvis] = useState<Avis[]>([])
  const [userId, setUserId] = useState<string | null>(null)
  const [pret, setPret] = useState(false)

  const charger = useCallback(async () => {
    const { data } = await supabase
      .from('reviews_public')
      .select('id, student_id, auteur, rating, content, created_at')
      .eq('course_id', courseId)
      .order('created_at', { ascending: false })
    setAvis((data as Avis[]) || [])
  }, [courseId])

  useEffect(() => {
    let annule = false
    async function init() {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      const { data } = await supabase
        .from('reviews_public')
        .select('id, student_id, auteur, rating, content, created_at')
        .eq('course_id', courseId)
        .order('created_at', { ascending: false })
      if (annule) return
      setUserId(user?.id ?? null)
      setAvis((data as Avis[]) || [])
      setPret(true)
    }
    init()
    return () => {
      annule = true
    }
  }, [courseId])

  async function supprimer(id: string) {
    if (!window.confirm('Supprimer ton avis ?')) return
    await supabase.from('reviews').delete().eq('id', id)
    charger()
  }

  const moyenne = avis.filter((a) => a.rating).length
    ? avis.reduce((t, a) => t + (a.rating ?? 0), 0) / avis.filter((a) => a.rating).length
    : null

  // Plus de formulaire ici : l'avis se donne depuis « Mon avis ». On n'affiche que les anciens avis.
  if (!pret || avis.length === 0) return null

  return (
    <section aria-labelledby="titre-avis" className="flex flex-col gap-5">
      <div>
        <h2 id="titre-avis" className="text-xl font-bold">
          Avis des élèves
        </h2>
        {moyenne !== null && (
          <p className="mt-1 text-ink/80">
            Note moyenne : <strong>{moyenne.toFixed(1).replace('.', ',')} / 5</strong> ({avis.length} avis)
          </p>
        )}
      </div>

      <ul className="flex flex-col gap-3">
        {avis.map((a) => (
          <li key={a.id} className="rounded-2xl p-4 ring-1 ring-line">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-bold">
                {a.auteur}
                {a.rating ? (
                  <>
                    {' '}
                    <Etoiles note={a.rating} />
                  </>
                ) : null}
              </p>
              <p className="text-sm text-ink/70">{new Date(a.created_at).toLocaleDateString('fr-FR')}</p>
            </div>
            <p className="mt-2 whitespace-pre-line break-words">{a.content}</p>
            {userId === a.student_id && (
              <button onClick={() => supprimer(a.id)} className="mt-2 text-sm font-medium text-red-700 underline">
                Supprimer mon avis
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
