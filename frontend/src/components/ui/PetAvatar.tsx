import { PawPrint } from 'lucide-react'
import { cn } from '@/utils'

const speciesStyle: Record<string, string> = {
  Perro: 'from-sky-500 to-cyan-600',
  Gato: 'from-amber-400 to-orange-600',
  Ave: 'from-rose-500 to-fuchsia-600',
  Conejo: 'from-violet-500 to-purple-600',
  Reptil: 'from-emerald-500 to-teal-700',
  Otro: 'from-slate-500 to-slate-700',
}

export function PetAvatar({
  especie,
  fotoUrl,
  nombre,
  className,
}: {
  especie: string
  fotoUrl?: string
  nombre: string
  className?: string
}) {
  if (fotoUrl) {
    return <img src={`http://localhost:5000${fotoUrl}`} alt={nombre} className={cn('object-cover', className)} />
  }

  const initials = especie.slice(0, 2).toUpperCase()

  return (
    <div className={cn('flex items-center justify-center bg-gradient-to-br text-white shadow-md', speciesStyle[especie] ?? speciesStyle.Otro, className)}>
      <div className="flex flex-col items-center leading-none">
        <PawPrint className="mb-0.5 h-4 w-4 opacity-90" />
        <span className="text-[10px] font-black tracking-wide">{initials}</span>
      </div>
    </div>
  )
}
