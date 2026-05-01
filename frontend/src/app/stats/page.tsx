'use client';

import { useAuthStore } from '@/hooks/useAuthStore';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { statsApi, Stats } from '@/services/stats';
import { habitsApi, HabitLog } from '@/services/habits';
import Heatmap from '@/components/Heatmap';
import { TrendingUp, Target, Award, Calendar } from 'lucide-react';

export default function StatsPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuthStore();

  const { data: stats, isLoading: statsLoading } = useQuery<Stats>({
    queryKey: ['stats'],
    queryFn: () => statsApi.getStats(),
    enabled: isAuthenticated,
  });

  const { data: allLogs, isLoading: logsLoading } = useQuery<HabitLog[]>({
    queryKey: ['all-logs'],
    queryFn: async () => {
      const habits = await habitsApi.getAll(true);
      const logs: HabitLog[] = [];
      for (const habit of habits) {
        const habitLogs = await habitsApi.getLogs(habit.id);
        logs.push(...habitLogs);
      }
      return logs;
    },
    enabled: isAuthenticated,
  });

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, authLoading, router]);

  if (authLoading || statsLoading || logsLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-pulse text-dark-400">Cargando...</div>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-dark-100">Estadísticas</h1>
        <p className="text-dark-400 mt-1">Tu progreso y rendimiento</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<Target className="w-5 h-5" />}
          label="Completados"
          value={stats?.total_completed || 0}
          color="text-primary-400"
        />
        <StatCard
          icon={<TrendingUp className="w-5 h-5" />}
          label="Tasa de Cumplimiento"
          value={`${stats?.completion_rate || 0}%`}
          color="text-accent-400"
        />
        <StatCard
          icon={<Award className="w-5 h-5" />}
          label="Mejor Racha"
          value={`${stats?.best_streak || 0} días`}
          color="text-orange-400"
        />
        <StatCard
          icon={<Calendar className="w-5 h-5" />}
          label="Nivel"
          value={`Nivel ${stats?.level || 1}`}
          color="text-purple-400"
        />
      </div>

      <div>
        <h2 className="text-xl font-semibold text-dark-100 mb-4">Progreso de Cumplimiento</h2>
        <div className="card">
          <div className="flex items-end gap-4">
            <div className="flex-1">
              <div className="w-full bg-dark-800 rounded-full h-6 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-primary-600 to-primary-400 h-full rounded-full flex items-center justify-end pr-3 transition-all duration-500"
                  style={{ width: `${Math.max(stats?.completion_rate || 0, 5)}%` }}
                >
                  <span className="text-xs font-bold text-white">{stats?.completion_rate || 0}%</span>
                </div>
              </div>
            </div>
          </div>
          <p className="text-sm text-dark-500 mt-3">
            Última tasa de cumplimiento de los últimos 30 días
          </p>
        </div>
      </div>

      {allLogs && allLogs.length > 0 && (
        <Heatmap logs={allLogs} />
      )}
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  color: string;
}) {
  return (
    <div className="card">
      <div className="flex items-center gap-3 mb-3">
        <div className={`p-2 rounded-lg bg-dark-800 ${color}`}>{icon}</div>
        <span className="text-sm text-dark-400">{label}</span>
      </div>
      <div className={`text-2xl font-bold ${color}`}>{value}</div>
    </div>
  );
}
