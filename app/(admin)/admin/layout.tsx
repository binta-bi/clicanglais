'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import MenuProf from '@/components/MenuProf'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [ok, setOk] = useState(false)
  const router = useRouter()

  useEffect(() => {
    async function verifier() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/connexion')
        return
      }
      const { data } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single()

      if (data?.role !== 'professeur') {
        router.push('/')
        return
      }
      setOk(true)
    }
    verifier()
  }, [router])

  if (!ok) return <p className="text-center mt-10">Vérification...</p>
  return (
    <div className="hero-ivoire min-h-[calc(100dvh-4.2rem)]">
    <div className="mx-auto max-w-6xl px-4 py-6">
      <MenuProf />
      {children}
    </div>
    </div>
  )
}
