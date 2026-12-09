'use client'
// Défilement d'une discussion : descend tout seul seulement si la personne est déjà en bas.
// Ainsi, quand on remonte lire d'anciens messages, la liste ne la ramène plus en bas toute seule.
import { useCallback, useEffect, useRef } from 'react'

const MARGE = 150 // px : « presque en bas » compte comme en bas

export function useBasAuto(nbMessages: number, cle?: string) {
  const ref = useRef<HTMLDivElement>(null)
  const enBas = useRef(true)

  const descendre = useCallback(() => {
    const el = ref.current
    if (el) el.scrollTop = el.scrollHeight
  }, [])

  const surDefilement = useCallback(() => {
    const el = ref.current
    if (el) enBas.current = el.scrollHeight - el.scrollTop - el.clientHeight < MARGE
  }, [])

  // Nouvelle discussion : on repart du bas
  useEffect(() => {
    enBas.current = true
  }, [cle])

  // Nouveau message : on descend seulement si on était en bas
  useEffect(() => {
    if (enBas.current) descendre()
  }, [nbMessages, descendre])

  // Une image ou une photo finit de charger : même règle
  const surChargement = useCallback(() => {
    if (enBas.current) descendre()
  }, [descendre])

  // Quand on envoie soi-même un message, on descend toujours
  const forcerBas = useCallback(() => {
    enBas.current = true
    descendre()
  }, [descendre])

  return { ref, surDefilement, surChargement, forcerBas }
}
