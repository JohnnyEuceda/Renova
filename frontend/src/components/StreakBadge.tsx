import { Flame } from 'lucide-react';

interface StreakBadgeProps {
  current: number;
  best: number;
}

export default function StreakBadge({ current, best }: StreakBadgeProps) {
  return (
    <div className="card">
      <div className="flex items-center gap-3">
        <div
          className={`p-3 rounded-xl ${
            current > 0 ? 'bg-orange-500/20' : 'bg-dark-800'
          }`}
        >
          <Flame
            className={`w-6 h-6 ${
              current > 0 ? 'text-orange-400' : 'text-dark-600'
            }`}
          />
        </div>
        <div>
          <div className="text-dark-400 text-sm">Racha Actual</div>
          <div className="text-2xl font-bold text-orange-400">{current} días</div>
        </div>
      </div>
      <div className="mt-3 pt-3 border-t border-dark-800">
        <span className="text-xs text-dark-500">Mejor racha: {best} días</span>
      </div>
    </div>
  );
}
