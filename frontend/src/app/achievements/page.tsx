'use client';

import { useAuthStore } from '@/hooks/useAuthStore';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { statsApi, Gamification } from '@/services/stats';
import { Lock, Check } from 'lucide-react';

const categoryMap: Record<string, string> = {
  first_habit: 'Inicios',
  streak_3: 'Rachas',
  streak_7: 'Rachas',
  streak_14: 'Rachas',
  streak_30: 'Rachas',
  streak_60: 'Rachas',
  streak_90: 'Rachas',
  streak_180: 'Rachas',
  streak_365: 'Rachas',
  best_streak_7: 'Mejor Racha',
  best_streak_30: 'Mejor Racha',
  best_streak_100: 'Mejor Racha',
  level_5: 'Nivel',
  level_10: 'Nivel',
  level_25: 'Nivel',
  level_50: 'Nivel',
  level_100: 'Nivel',
  xp_500: 'XP',
  xp_1000: 'XP',
  xp_5000: 'XP',
  completed_50: 'Completados',
  completed_100: 'Completados',
  completed_500: 'Completados',
  completed_1000: 'Completados',
  completed_5000: 'Completados',
  habits_5: 'Creación',
  habits_10: 'Creación',
  habits_25: 'Creación',
};

const categoryOrder = ['Inicios', 'Rachas', 'Mejor Racha', 'Nivel', 'XP', 'Completados', 'Creación'];

export default function AchievementsPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuthStore();

  const { data: gamification, isLoading } = useQuery<Gamification>({
    queryKey: ['gamification'],
    queryFn: () => statsApi.getGamification(),
    enabled: isAuthenticated,
  });

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, authLoading, router]);

  const groupedAchievements = useMemo(() => {
    if (!gamification) return {};
    const groups: Record<string, typeof gamification.achievements> = {};
    gamification.achievements.forEach((a) => {
      const category = categoryMap[a.id] || 'Otros';
      if (!groups[category]) groups[category] = [];
      groups[category].push(a);
    });
    return groups;
  }, [gamification]);

  if (authLoading || isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-pulse text-dark-400">Cargando...</div>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  const unlockedCount = gamification?.achievements.filter((a) => a.unlocked).length || 0;
  const totalCount = gamification?.achievements.length || 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-dark-100">Logros</h1>
        <p className="text-dark-400 mt-1">
          {unlockedCount} de {totalCount} desbloqueados
        </p>
        <div className="w-full bg-dark-800 rounded-full h-2 mt-3 overflow-hidden">
          <div
            className="bg-gradient-to-r from-primary-600 to-accent-400 h-full rounded-full transition-all duration-500"
            style={{ width: `${(unlockedCount / totalCount) * 100}%` }}
          />
        </div>
      </div>

      {categoryOrder.map((category) => {
        const achievements = groupedAchievements[category];
        if (!achievements) return null;

        const categoryUnlocked = achievements.filter((a) => a.unlocked).length;
        const categoryTotal = achievements.length;

        return (
          <div key={category}>
            <h2 className="text-lg font-semibold text-dark-200 mb-3 flex items-center gap-2">
              {category}
              <span className="text-sm text-dark-500 font-normal">
                ({categoryUnlocked}/{categoryTotal})
              </span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {achievements.map((achievement) => (
                <div
                  key={achievement.id}
                  className={`card transition-all ${
                    achievement.unlocked
                      ? 'border-primary-500/20 hover:border-primary-500/40'
                      : 'opacity-40 hover:opacity-60'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`text-2xl p-2 rounded-lg shrink-0 ${
                        achievement.unlocked ? 'bg-primary-500/10' : 'bg-dark-800'
                      }`}
                    >
                      {achievement.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-dark-100 text-sm truncate">{achievement.name}</h3>
                        {achievement.unlocked ? (
                          <Check className="w-3.5 h-3.5 text-primary-400 shrink-0" />
                        ) : (
                          <Lock className="w-3.5 h-3.5 text-dark-600 shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-dark-400 mt-0.5">{achievement.description}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}

      {unlockedCount === 0 && (
        <div className="card text-center py-12">
          <div className="text-5xl mb-4">🔒</div>
          <h3 className="text-lg font-semibold text-dark-200 mb-2">
            Aún no tienes logros desbloqueados
          </h3>
          <p className="text-dark-400">
            Completa hábitos y mantén rachas para desbloquear logros
          </p>
        </div>
      )}
    </div>
  );
}
