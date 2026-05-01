import { useState, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { habitsApi, Habit, HabitLog } from '@/services/habits';
import { format } from 'date-fns';
import HabitEditForm from '@/components/HabitEditForm';
import { Pencil, Trash2, Pause, Play, MessageSquare, GripVertical } from 'lucide-react';

interface HabitListProps {
  habits: Habit[];
  onRefresh: () => Promise<void>;
  onReorder: (reordered: Habit[]) => void;
}

export default function HabitList({ habits, onRefresh, onReorder }: HabitListProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [commentingId, setCommentingId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const toggleMutation = useMutation({
    mutationFn: (id: string) => habitsApi.toggle(id),
    onSuccess: async () => {
      await onRefresh();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => habitsApi.delete(id),
    onSuccess: async () => {
      await onRefresh();
    },
  });

  const logMutation = useMutation({
    mutationFn: ({ habitId, date, comment }: { habitId: string; date: string; comment: string }) =>
      habitsApi.createLog(habitId, { date, completed: true, comment }),
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ['gamification'] });
      setCommentingId(null);
      setCommentText('');
    },
  });

  const handleComment = async (habitId: string) => {
    const today = format(new Date(), 'yyyy-MM-dd');
    logMutation.mutate({ habitId, date: today, comment: commentText });
  };

  const handleToggle = (id: string) => toggleMutation.mutate(id);
  const handleDelete = (id: string) => {
    if (confirm('¿Estás seguro de eliminar este hábito?')) {
      deleteMutation.mutate(id);
    }
  };

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setDragImage(new Image(), 0, 0);
  };

  const handleDragOver = (e: React.DragEvent, id: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (draggedId && draggedId !== id) {
      setOverId(id);
    }
  };

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (!draggedId || draggedId === targetId) return;

    const reordered = [...habits];
    const dragIdx = reordered.findIndex((h) => h.id === draggedId);
    const targetIdx = reordered.findIndex((h) => h.id === targetId);
    const [dragged] = reordered.splice(dragIdx, 1);
    reordered.splice(targetIdx, 0, dragged);
    onReorder(reordered);

    setDraggedId(null);
    setOverId(null);
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setOverId(null);
  };

  return (
    <div className="space-y-3">
      {habits.map((habit) => (
        <div
          key={habit.id}
          draggable
          onDragStart={(e) => handleDragStart(e, habit.id)}
          onDragOver={(e) => handleDragOver(e, habit.id)}
          onDrop={(e) => handleDrop(e, habit.id)}
          onDragEnd={handleDragEnd}
          className={`card transition-all select-none ${
            !habit.is_active ? 'opacity-60' : ''
          } ${
            draggedId === habit.id
              ? 'opacity-40 border-2 border-dashed border-primary-500/50'
              : overId === habit.id
                ? 'border-2 border-primary-500/60 bg-primary-500/5'
                : ''
          }`}
        >
          {editingId === habit.id ? (
            <HabitEditForm
              habit={habit}
              onSuccess={async () => {
                setEditingId(null);
                await onRefresh();
              }}
              onCancel={() => setEditingId(null)}
            />
          ) : (
            <div className="flex items-center gap-3">
              <div
                className="flex-shrink-0 text-dark-500 hover:text-dark-300 transition-colors cursor-grab active:cursor-grabbing p-1 rounded"
                onPointerDown={(e) => {
                  e.currentTarget.style.cursor = 'grabbing';
                }}
              >
                <GripVertical className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-3 h-3 rounded-full ${
                      habit.is_active ? 'bg-primary-500' : 'bg-dark-600'
                    }`}
                  />
                  <h3 className="font-semibold text-dark-100 truncate">{habit.title}</h3>
                  {!habit.is_active && (
                    <span className="text-xs bg-dark-700 text-dark-400 px-2 py-0.5 rounded-full">
                      Pausado
                    </span>
                  )}
                </div>
                {habit.description && (
                  <p className="text-sm text-dark-400 mt-1 ml-6 truncate">{habit.description}</p>
                )}
              </div>

              <div className="flex items-center gap-1 flex-shrink-0">
                {commentingId === habit.id ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      className="input-field text-sm py-2 px-3 w-40"
                      placeholder="Comentario..."
                      onKeyDown={(e) => e.key === 'Enter' && handleComment(habit.id)}
                    />
                    <button
                      onClick={() => handleComment(habit.id)}
                      disabled={logMutation.isPending}
                      className="p-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
                    >
                      <MessageSquare className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setCommentingId(null)}
                      className="p-1 text-dark-400 hover:text-dark-200"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      onClick={() => setCommentingId(habit.id)}
                      className="p-2 text-dark-400 hover:text-primary-400 hover:bg-dark-800 rounded-lg transition-colors"
                      title="Agregar comentario"
                    >
                      <MessageSquare className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => setEditingId(habit.id)}
                      className="p-2 text-dark-400 hover:text-accent-400 hover:bg-dark-800 rounded-lg transition-colors"
                      title="Editar"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => handleToggle(habit.id)}
                      className="p-2 text-dark-400 hover:text-dark-200 hover:bg-dark-800 rounded-lg transition-colors"
                      title={habit.is_active ? 'Pausar' : 'Activar'}
                    >
                      {habit.is_active ? (
                        <Pause className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4" />
                      )}
                    </button>

                    <button
                      onClick={() => handleDelete(habit.id)}
                      className="p-2 text-dark-400 hover:text-red-400 hover:bg-dark-800 rounded-lg transition-colors"
                      title="Eliminar"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
