'use client'
// Menu de l'espace professeur : un bouton « Menu » qui ouvre la liste de toutes les pages, rangées par thème.
import { Suspense, useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import LienMenu from '@/components/LienMenu'
import LienMessages from '@/components/LienMessages'
import LienPaiements from '@/components/LienPaiements'

const GROUPES: { titre: string; liens: { href: string; nom: string }[] }[] = [
  {
    titre: 'Vue d’ensemble',
    liens: [
      { href: '/admin', nom: 'Accueil' },
      { href: '/admin/statistiques', nom: 'Statistiques' },
      { href: '/admin/visites', nom: 'Visites' },
    ],
  },
  {
    titre: 'Élèves',
    liens: [
      { href: '/admin/eleves', nom: 'Élèves' },
      { href: '/admin/paiements', nom: 'Paiements' },
      { href: '/admin/suivi', nom: 'Suivi des leçons' },
    ],
  },
  {
    titre: 'Contenu',
    liens: [
      { href: '/admin/cours', nom: 'Cours' },
      { href: '/admin/direct', nom: 'Direct' },
    ],
  },
  {
    titre: 'Évaluations',
    liens: [
      { href: '/admin/tests', nom: 'Tests' },
      { href: '/admin/evaluations', nom: 'Évaluations' },
      { href: '/admin/resultats', nom: 'Résultats' },
    ],
  },
  {
    titre: 'Échanges',
    liens: [
      { href: '/admin/messages', nom: 'Messages' },
      { href: '/club', nom: 'Club' },
      { href: '/admin/avis', nom: 'Avis' },
    ],
  },
]

const TOUS = GROUPES.flatMap((g) => g.liens)

// Nom de la page affichée (le lien le plus précis qui correspond)
function PageActuelle() {
  const chemin = usePathname() || ''
  const trouve = [...TOUS]
    .sort((a, b) => b.href.length - a.href.length)
    .find((l) => (l.href === '/admin' ? chemin === '/admin' : chemin === l.href || chemin.startsWith(l.href + '/')))
  return <span className="truncate font-semibold text-ardoise-texte">{trouve?.nom ?? 'Espace professeur'}</span>
}

const LIEN =
  'flex items-center rounded-xl px-3 py-2 text-[0.95rem] font-semibold text-ink transition-colors hover:bg-mist aria-[current=page]:bg-navy aria-[current=page]:text-white'

export default function MenuProf() {
  const [ouvert, setOuvert] = useState(false)
  const racine = useRef<HTMLDivElement>(null)
  const bouton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!ouvert) return
    const echap = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOuvert(false)
        bouton.current?.focus()
      }
    }
    const dehors = (e: MouseEvent) => {
      if (racine.current && !racine.current.contains(e.target as Node)) setOuvert(false)
    }
    document.addEventListener('keydown', echap)
    document.addEventListener('mousedown', dehors)
    return () => {
      document.removeEventListener('keydown', echap)
      document.removeEventListener('mousedown', dehors)
    }
  }, [ouvert])

  return (
    <div ref={racine} className="relative mb-8">
      <div className="flex items-center gap-3 rounded-2xl border border-line bg-white p-2 shadow-[0_10px_30px_-22px_rgb(20_36_58/0.5)]">
        <button
          ref={bouton}
          type="button"
          aria-expanded={ouvert}
          aria-controls="menu-prof"
          onClick={() => setOuvert((o) => !o)}
          className="inline-flex shrink-0 items-center gap-2.5 rounded-xl bg-navy px-4 py-2.5 font-bold text-white transition-colors hover:bg-nuit"
        >
          <span aria-hidden="true" className="flex w-5 flex-col gap-[5px]">
            <span className={`h-0.5 rounded-full bg-white transition-transform ${ouvert ? 'translate-y-[7px] rotate-45' : ''}`} />
            <span className={`h-0.5 rounded-full bg-white transition-opacity ${ouvert ? 'opacity-0' : ''}`} />
            <span className={`h-0.5 rounded-full bg-white transition-transform ${ouvert ? '-translate-y-[7px] -rotate-45' : ''}`} />
          </span>
          Menu
        </button>
        <Suspense fallback={<span className="font-semibold text-ardoise-texte">Espace professeur</span>}>
          <PageActuelle />
        </Suspense>
        {/* Raccourcis toujours visibles : ce qui demande souvent une action */}
        <div className="ml-auto hidden shrink-0 items-center gap-1 sm:flex">
          <LienPaiements href="/admin/paiements" className="rounded-xl px-3 py-2 text-sm font-semibold text-ink hover:bg-mist aria-[current=page]:bg-navy aria-[current=page]:text-white" />
          <LienMessages href="/admin/messages" className="rounded-xl px-3 py-2 text-sm font-semibold text-ink hover:bg-mist aria-[current=page]:bg-navy aria-[current=page]:text-white" />
        </div>
      </div>

      {ouvert && (
        <nav
          id="menu-prof"
          aria-label="Espace professeur"
          onClick={(e) => {
            if ((e.target as HTMLElement).closest('a')) setOuvert(false)
          }}
          className="absolute inset-x-0 top-full z-30 mt-2 grid max-h-[75dvh] gap-x-6 gap-y-5 overflow-y-auto rounded-2xl border border-line bg-white p-5 shadow-[0_24px_50px_-20px_rgb(20_36_58/0.45)] sm:grid-cols-2 lg:grid-cols-3"
        >
          {GROUPES.map((g) => (
            <div key={g.titre}>
              <p className="mb-1.5 px-3 text-xs font-bold uppercase tracking-wider text-ardoise-texte">{g.titre}</p>
              <ul className="flex flex-col gap-0.5">
                {g.liens.map((l) => (
                  <li key={l.href}>
                    {l.href === '/admin/paiements' ? (
                      <LienPaiements href={l.href} className={LIEN} />
                    ) : l.href === '/admin/messages' ? (
                      <LienMessages href={l.href} className={LIEN} />
                    ) : (
                      <LienMenu href={l.href} className={LIEN}>
                        {l.nom}
                      </LienMenu>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      )}
    </div>
  )
}
