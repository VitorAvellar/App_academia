import type { Exercise } from '../db/types'

interface Props {
  exercise: Pick<Exercise, 'name' | 'imagePath'>
  className?: string
  /** Mostra a imagem inteira (object-contain) em vez de recortar — usado no detalhe. */
  contain?: boolean
}

/**
 * Imagem do exercício (arquivo local em public/exercise-images, funciona offline).
 * Sem imagem, mostra um quadrado slate com borda e a inicial do nome centralizada.
 */
export function ExerciseImage({ exercise, className = 'h-14 w-14', contain = false }: Props) {
  if (!exercise.imagePath) {
    return (
      <div
        className={`${className} flex shrink-0 items-center justify-center rounded-xl border border-slate-600 bg-slate-700 text-xl font-bold text-slate-200`}
        aria-hidden
      >
        {exercise.name.charAt(0).toUpperCase()}
      </div>
    )
  }
  return (
    <img
      src={`${import.meta.env.BASE_URL}${exercise.imagePath}`}
      alt={exercise.name}
      loading="lazy"
      className={`${className} shrink-0 rounded-xl bg-white ${contain ? 'object-contain' : 'object-cover'}`}
    />
  )
}
