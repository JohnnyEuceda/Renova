import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { habitsApi, HabitCreate } from '@/services/habits';
import { statsApi, Gamification } from '@/services/stats';
import WeeklyView from '@/components/WeeklyView';
import HabitList from '@/components/HabitList';
import HabitForm from '@/components/HabitForm';
import XPBar from '@/components/XPBar';
import StreakBadge from '@/components/StreakBadge';
import { useState, useCallback } from 'react';
import { Plus } from 'lucide-react';

export default function DashboardContent() {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const queryClient = useQueryClient();

  const { data: fetchedHabits, isLoading: habitsLoading } = useQuery({
    queryKey: ['habits'],
    queryFn: () => habitsApi.getAll(true),
  });

  const [localHabits, setLocalHabits] = useState<Habit[] | null>(null);

  const habits = localHabits ?? fetchedHabits;

  const createMutation = useMutation({
    mutationFn: (data: HabitCreate) => habitsApi.create(data),
    onSuccess: (newHabit) => {
      setLocalHabits((prev) => {
        if (prev) return [newHabit, ...prev];
        return undefined;
      });
      setShowCreateForm(false);
      queryClient.invalidateQueries({ queryKey: ['gamification'] });
    },
  });

  const { data: gamification, isLoading: statsLoading } = useQuery({
    queryKey: ['gamification'],
    queryFn: () => statsApi.getGamification(),
  });

  const handleCreated = useCallback((data: HabitCreate) => {
    createMutation.mutate(data);
  }, []);

  const handleRefresh = useCallback(async () => {
    const fresh = await queryClient.fetchQuery({
      queryKey: ['habits'],
      queryFn: () => habitsApi.getAll(true),
    });
    setLocalHabits(fresh);
  }, []);

  const handleReorder = useCallback((reordered: Habit[]) => {
    setLocalHabits(reordered);
  }, []);

  if (habitsLoading || statsLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-pulse text-dark-400">Cargando...</div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-dark-100">Dashboard</h1>
          <p className="text-dark-400 mt-1">Gestiona tus hábitos y sigue tu progreso</p>
        </div>
        <button onClick={() => setShowCreateForm(true)} className="btn-primary flex items-center gap-2">
          <Plus className="w-5 h-5" />
          Nuevo Hábito
        </button>
      </div>

      {gamification && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <XPBar xp={gamification.xp} level={gamification.level} progress={gamification.progress_percent} />
          <StreakBadge current={gamification.current_streak} best={gamification.best_streak} />
          <div className="card">
            <div className="text-dark-400 text-sm mb-1">Nivel Actual</div>
            <div className="text-3xl font-bold text-accent-400">Nivel {gamification.level}</div>
            <div className="text-dark-500 text-sm mt-1">{gamification.xp} XP totales</div>
          </div>
        </div>
      )}

      {showCreateForm && (
        <div key="create-form" className="card border-primary-500/20 animate-slide-up">
          <HabitForm
            onSuccess={handleCreated}
            onCancel={() => setShowCreateForm(false)}
            isLoading={createMutation.isPending}
          />
        </div>
      )}

      <div>
        <h2 className="text-xl font-semibold text-dark-100 mb-4">Vista Semanal</h2>
        {habits && habits.length > 0 ? (
          <WeeklyView habits={habits} />
        ) : (
          <div className="card text-center py-12">
            <p className="text-dark-400 mb-4">No tienes hábitos activos aún</p>
            <button onClick={() => setShowCreateForm(true)} className="btn-primary">
              Crea tu primer hábito
            </button>
          </div>
        )}
      </div>

      <div>
        <h2 className="text-xl font-semibold text-dark-100 mb-4">Mis Hábitos</h2>
        {habits && habits.length > 0 ? (
          <HabitList
            habits={habits}
            onRefresh={handleRefresh}
            onReorder={handleReorder}
          />
        ) : null}
      </div>
    </div>
  );
}
