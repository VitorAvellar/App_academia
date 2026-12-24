import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ExerciseBrowser } from '../components/ExerciseBrowser'
import { NewExerciseForm, Sheet } from '../components/ExercisePicker'

export function Catalog() {
  const navigate = useNavigate()
  const [creating, setCreating] = useState<{ name: string; muscleGroup?: string } | null>(null)

  return (
    <div className="p-4">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Catálogo</h1>
        <button
          onClick={() => setCreating({ name: '' })}
          className="min-h-11 rounded-lg bg-green-600 px-4 text-sm font-medium"
        >
          + Meu exercício
        </button>
      </div>

      <ExerciseBrowser
        onSelect={(ex) => navigate(`/catalogo/${ex.id}`)}
        onCreateRequest={(prefill) => setCreating(prefill)}
      />

      <p className="mt-6 text-center text-xs text-slate-300">
        Exercícios da <a className="inline-block py-3 underline" href="https://wger.de" target="_blank" rel="noreferrer">wger</a> ·{' '}
        <button className="min-h-11 px-2 underline" onClick={() => navigate('/creditos')}>
          créditos
        </button>
      </p>

      {creating && (
        <Sheet title="Novo exercício" onClose={() => setCreating(null)}>
          <NewExerciseForm
            initialName={creating.name}
            initialGroup={creating.muscleGroup}
            onDone={(ex) => {
              setCreating(null)
              navigate(`/catalogo/${ex.id}`)
            }}
          />
        </Sheet>
      )}
    </div>
  )
}
