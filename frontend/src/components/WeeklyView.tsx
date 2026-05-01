import { useState, useEffect } from 'react';
import { format, startOfWeek, addDays, subDays, isSameDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { habitsApi, Habit, HabitLog } from '@/services/habits';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { Gamification } from '@/services/stats';

interface WeeklyViewProps {
  habits: Habit[];
}

function calculateStreakFromMap(
  map: Record<string, HabitLog>,
  habitIds: string[],
  today: Date
): number {
  let streak = 0;
  let current = new Date(today);

  while (true) {
    const dateStr = format(current, 'yyyy-MM-dd');
    const hasCompletion = habitIds.some(
      (habitId) => map[`${habitId}-${dateStr}`]?.completed
    );
    if (hasCompletion) {
      streak++;
      current = subDays(current, 1);
    } else {
      break;
    }
  }
  return streak;
}

export default function WeeklyView({ habits }: WeeklyViewProps) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [logsMap, setLogsMap] = useState<Record<string, HabitLog>>({});
  const queryClient = useQueryClient();

  const today = new Date();
  const start = startOfWeek(addDays(today, weekOffset * 7), { locale: es, weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(start, i));

  const startDate = format(weekDays[0], 'yyyy-MM-dd');
  const endDate = format(weekDays[6], 'yyyy-MM-dd');

  const habitIds = habits.map((h) => h.id);
  const habitIdsKey = [...habitIds].sort().join(',');

  useEffect(() => {
    const fetchAllLogs = async () => {
      const map: Record<string, HabitLog> = {};
      for (const habit of habits) {
        const logs = await habitsApi.getLogs(habit.id, startDate, endDate);
        logs.forEach((log) => {
          map[`${habit.id}-${log.date}`] = log;
        });
      }
      setLogsMap(map);
    };
    fetchAllLogs();
  }, [habitIdsKey, weekOffset, startDate, endDate]);

  const mutation = useMutation({
    mutationFn: ({ habitId, date, completed }: { habitId: string; date: string; completed: boolean }) =>
      habitsApi.createLog(habitId, { date, completed }),
    onSuccess: (_, variables) => {
      setLogsMap((prev) => {
        const newMap = {
          ...prev,
          [`${variables.habitId}-${variables.date}`]: {
            id: '',
            habit_id: variables.habitId,
            date: variables.date,
            completed: variables.completed,
            comment: null,
            created_at: null,
          },
        };

        const newStreak = calculateStreakFromMap(newMap, habitIds, today);

        queryClient.setQueryData(['gamification'], (old: Gamification | undefined) => {
          if (!old) return old;
          const xpChange = variables.completed ? 10 : -10;
          const newXP = Math.max(0, old.xp + xpChange);
          const newLevel = Math.floor(newXP / 100) + 1;
          const xpInLevel = newXP % 100;
          return {
            ...old,
            xp: newXP,
            level: newLevel,
            xp_to_next_level: 100 - xpInLevel,
            progress_percent: (xpInLevel / 100) * 100,
            current_streak: newStreak,
            best_streak: Math.max(old.best_streak, newStreak),
          };
        });

        queryClient.setQueryData(['stats'], (old: { xp: number; level: number; current_streak: number; best_streak: number; total_completed: number; completion_rate: number } | undefined) => {
          if (!old) return old;
          const xpChange = variables.completed ? 10 : -10;
          const newXP = Math.max(0, old.xp + xpChange);
          return {
            ...old,
            xp: newXP,
            level: Math.floor(newXP / 100) + 1,
            current_streak: newStreak,
            best_streak: Math.max(old.best_streak, newStreak),
            total_completed: Math.max(0, old.total_completed + (variables.completed ? 1 : -1)),
          };
        });

        return newMap;
      });

      queryClient.invalidateQueries({ queryKey: ['gamification'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
    },
  });

  const dayLabels = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

  return (
    <div className="card overflow-x-auto">
      <div className="flex items-center justify-between mb-4 min-w-[600px]">
        <button
          onClick={() => setWeekOffset((o) => o - 1)}
          className="p-2 hover:bg-dark-800 rounded-lg transition-colors"
        >
          <ChevronLeft className="w-5 h-5 text-dark-400" />
        </button>
        <span className="text-sm font-medium text-dark-300">
          {format(weekDays[0], 'd MMM', { locale: es })} - {format(weekDays[6], 'd MMM yyyy', { locale: es })}
        </span>
        <button
          onClick={() => setWeekOffset((o) => o + 1)}
          className="p-2 hover:bg-dark-800 rounded-lg transition-colors"
        >
          <ChevronRight className="w-5 h-5 text-dark-400" />
        </button>
      </div>

      <table className="w-full min-w-[600px]">
        <thead>
          <tr className="border-b border-dark-800">
            <th className="text-left py-3 px-4 text-sm font-medium text-dark-400">Hábito</th>
            {weekDays.map((day, i) => {
              const isToday = isSameDay(day, today);
              return (
                <th key={day.toISOString()} className="py-3 px-2 text-center min-w-[60px]">
                  <div className="text-xs text-dark-500">{dayLabels[i]}</div>
                  <div
                    className={`text-sm font-semibold mt-1 w-8 h-8 rounded-lg flex items-center justify-center mx-auto ${
                      isToday
                        ? 'bg-primary-600 text-white'
                        : 'text-dark-300'
                    }`}
                  >
                    {format(day, 'd')}
                  </div>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {habits.map((habit) => (
            <tr key={habit.id} className="border-b border-dark-800/50 hover:bg-dark-800/30 transition-colors">
              <td className="py-3 px-4">
                <span className="text-sm font-medium text-dark-200">{habit.title}</span>
              </td>
              {weekDays.map((day) => {
                const dateStr = format(day, 'yyyy-MM-dd');
                const key = `${habit.id}-${dateStr}`;
                const isFuture = day > today;
                const existingLog = logsMap[key];
                const isCompleted = existingLog?.completed;

                if (isFuture) {
                  return (
                    <td key={key} className="py-3 px-2 text-center">
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center mx-auto opacity-30">
                        <div className="w-5 h-5 rounded border-2 border-dark-700" />
                      </div>
                    </td>
                  );
                }

                return (
                  <td key={key} className="py-3 px-2 text-center">
                    <button
                      onClick={() =>
                        mutation.mutate({
                          habitId: habit.id,
                          date: dateStr,
                          completed: !isCompleted,
                        })
                      }
                      disabled={mutation.isPending}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center mx-auto transition-all ${
                        isCompleted
                          ? 'bg-primary-600/20 hover:bg-primary-600/30'
                          : 'hover:bg-dark-700'
                      }`}
                    >
                      {isCompleted ? (
                        <Check className="w-4 h-4 text-primary-400" />
                      ) : (
                        <div className="w-5 h-5 rounded border-2 border-dark-600 hover:border-primary-500 transition-colors" />
                      )}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
