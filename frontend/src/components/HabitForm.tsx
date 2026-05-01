import { useState } from 'react';
import { HabitCreate } from '@/services/habits';

interface HabitFormProps {
  onSuccess: (data: HabitCreate) => void;
  onCancel: () => void;
  isLoading: boolean;
}

export default function HabitForm({ onSuccess, onCancel, isLoading }: HabitFormProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSuccess({ title: title.trim(), description: description.trim() || undefined });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h3 className="text-lg font-semibold text-dark-100">Crear Nuevo Hábito</h3>

      <div>
        <label className="label" htmlFor="title">
          Título
        </label>
        <input
          id="title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="input-field"
          placeholder="Ej: Meditar 10 minutos"
          required
        />
      </div>

      <div>
        <label className="label" htmlFor="description">
          Descripción (opcional)
        </label>
        <textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="input-field resize-none"
          placeholder="Detalles sobre tu hábito..."
          rows={3}
        />
      </div>

      <div className="flex gap-3">
        <button type="submit" className="btn-primary" disabled={isLoading}>
          {isLoading ? 'Creando...' : 'Crear Hábito'}
        </button>
        <button type="button" onClick={onCancel} className="btn-secondary">
          Cancelar
        </button>
      </div>
    </form>
  );
}
