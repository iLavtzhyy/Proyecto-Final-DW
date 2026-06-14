import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Pencil, Trash2, Eye } from 'lucide-react'
import { loadAnime } from '@/utils/anime'
import { cn } from '@/utils'
import { PetAvatar } from '@/components/ui/PetAvatar'
import type { MascotaList } from '@/types'

interface AnimeMascotCardProps {
  mascota: MascotaList
  index: number
  onEdit: (id: number) => void
  onDelete: (id: number) => void
  canDelete: boolean
}

export function AnimeMascotCard({ mascota, index, onEdit, onDelete, canDelete }: AnimeMascotCardProps) {
  const cardRef     = useRef<HTMLDivElement>(null)
  const imgRef      = useRef<HTMLDivElement>(null)
  const actionsRef  = useRef<HTMLDivElement>(null)
  const navigate    = useNavigate()
  const [hovered, setHovered] = useState(false)

  // ── Entrada con stagger ─────────────────────────────────────────────────
  useEffect(() => {
    loadAnime().then(anime => {
      if (!anime || !cardRef.current) return
      anime({
        targets:    cardRef.current,
        opacity:    [0, 1],
        translateY: [28, 0],
        scale:      [0.93, 1],
        duration:   500,
        delay:      index * 55,
        easing:     'easeOutExpo',
      })
    })
  }, [index])

  // ── Hover: levitar card + rotar emoji ──────────────────────────────────
  const handleMouseEnter = async () => {
    setHovered(true)
    const anime = await loadAnime()
    if (!anime) return
    if (cardRef.current) {
      anime({ targets: cardRef.current, translateY: -6, boxShadow: '0 12px 28px rgba(14,165,233,0.18)', duration: 220, easing: 'easeOutQuad' })
    }
    if (imgRef.current) {
      anime({ targets: imgRef.current, scale: 1.12, rotate: [0, 8, -4, 0], duration: 500, easing: 'easeOutElastic(1,.6)' })
    }
    if (actionsRef.current) {
      anime({ targets: actionsRef.current, opacity: [0, 1], translateY: [6, 0], duration: 200, easing: 'easeOutQuad' })
    }
  }

  const handleMouseLeave = async () => {
    setHovered(false)
    const anime = await loadAnime()
    if (!anime) return
    if (cardRef.current) {
      anime({ targets: cardRef.current, translateY: 0, boxShadow: '0 1px 3px rgba(0,0,0,0.06)', duration: 300, easing: 'easeOutElastic(1,.8)' })
    }
    if (imgRef.current) {
      anime({ targets: imgRef.current, scale: 1, rotate: 0, duration: 300, easing: 'easeOutQuad' })
    }
    if (actionsRef.current) {
      anime({ targets: actionsRef.current, opacity: 0, translateY: 6, duration: 150, easing: 'easeInQuad' })
    }
  }

  // ── Click: pulse antes de navegar ───────────────────────────────────────
  const handleView = async () => {
    const anime = await loadAnime()
    if (anime && cardRef.current) {
      await anime({ targets: cardRef.current, scale: [1, 0.97, 1], duration: 200, easing: 'easeInOutSine' }).finished
    }
    navigate(`/mascotas/${mascota.id}`)
  }

  return (
    <div
      ref={cardRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{ opacity: 0 }}
      className="bg-white dark:bg-slate-800 rounded-xl border border-slate-100
                 dark:border-slate-700 p-4 relative overflow-hidden"
    >
      {/* Imagen / emoji */}
      <div className="flex justify-center mb-3">
        <div ref={imgRef} className="relative">
          <PetAvatar
            especie={mascota.especie}
            fotoUrl={mascota.fotoUrl}
            nombre={mascota.nombre}
            className="h-16 w-16 rounded-2xl"
          />
          {/* Status dot */}
          <div className={cn(
            'absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white dark:border-slate-800',
            mascota.isActive ? 'bg-green-500' : 'bg-slate-400'
          )}/>
        </div>
      </div>

      {/* Info */}
      <div className="text-center">
        <h3 className="font-semibold text-slate-900 dark:text-white text-sm">{mascota.nombre}</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          {mascota.especie}{mascota.raza ? ` · ${mascota.raza}` : ''}
        </p>
        <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
          {mascota.sexo}
          {mascota.edadAnios != null ? ` · ${mascota.edadAnios}a` : ''}
          {mascota.pesoActualKg ? ` · ${mascota.pesoActualKg}kg` : ''}
        </p>
        <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 truncate">
          Propietario: {mascota.nombreCliente}
        </p>
      </div>

      {/* Acciones — aparecen en hover */}
      <div
        ref={actionsRef}
        style={{ opacity: 0 }}
        className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1
                   bg-white/95 dark:bg-slate-800/95 py-2 border-t border-slate-100
                   dark:border-slate-700 backdrop-blur-sm"
      >
        <button onClick={handleView}
          className="p-1.5 rounded-lg hover:bg-primary-50 dark:hover:bg-primary-900/20
                     text-slate-500 hover:text-primary-600 transition-colors" title="Ver detalle">
          <Eye className="w-3.5 h-3.5"/>
        </button>
        <button onClick={() => onEdit(mascota.id)}
          className="p-1.5 rounded-lg hover:bg-primary-50 dark:hover:bg-primary-900/20
                     text-slate-500 hover:text-primary-600 transition-colors" title="Editar">
          <Pencil className="w-3.5 h-3.5"/>
        </button>
        {canDelete && (
          <button onClick={() => onDelete(mascota.id)}
            className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20
                       text-slate-500 hover:text-red-600 transition-colors" title="Eliminar">
            <Trash2 className="w-3.5 h-3.5"/>
          </button>
        )}
      </div>
    </div>
  )
}
