import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { habitsApi, Habit, HabitUpdate } from '@/services/habits';

interface HabitEditFormProps {
  habit: Habit;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function HabitEditForm({ habit, onSuccess, onCancel }: HabitEditFormProps) {
  const [title, setTitle] = useState(habit.title);
  const [description, setDescription] = useState(habit.description || '');

  const mutation = useMutation({
    mutationFn: (data: HabitUpdate) => habitsApi.update(habit.id, data),
    onSuccess: () => {
      onSuccess();
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    mutation.mutate({ title: title.trim(), description: description.trim() || undefined });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="label" htmlFor="edit-title">
          Título
        </label>
        <input
          id="edit-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="input-field"
          required
        />
      </div>

      <div>
        <label className="label" htmlFor="edit-description">
          Descripción (opcional)
        </label>
        <textarea
          id="edit-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="input-field resize-none"
          rows={3}
        />
      </div>

      <div className="flex gap-3">
        <button type="submit" className="btn-primary" disabled={mutation.isPending}>
          {mutation.isPending ? 'Guardando...' : 'Guardar'}
        </button>
        <button type="button" onClick={onCancel} className="btn-secondary">
          Cancelar
        </button>
      </div>
    </form>
  );
}
