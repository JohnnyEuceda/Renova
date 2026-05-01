import { format, subDays, startOfWeek, isSameDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { HabitLog } from '@/services/habits';
import { clsx } from 'clsx';

interface HeatmapProps {
  logs: HabitLog[];
}

export default function Heatmap({ logs }: HeatmapProps) {
  const days = Array.from({ length: 90 }, (_, i) => subDays(new Date(), 90 - i));

  const logMap = new Map<string, boolean>();
  logs.forEach((log) => {
    logMap.set(log.date, log.completed);
  });

  const startDate = startOfWeek(days[0], { locale: es, weekStartsOn: 1 });
  const weeks: Date[][] = [];
  let currentWeek: Date[] = [];

  days.forEach((day) => {
    if (currentWeek.length === 0 || format(day, 'i') === '1') {
      if (currentWeek.length > 0) weeks.push(currentWeek);
      currentWeek = [];
    }
    currentWeek.push(day);
  });
  if (currentWeek.length > 0) weeks.push(currentWeek);

  const getIntensity = (date: Date): number => {
    const key = format(date, 'yyyy-MM-dd');
    if (!logMap.has(key)) return 0;
    return logMap.get(key) ? 3 : 1;
  };

  const intensityClasses: Record<number, string> = {
    0: 'bg-dark-800',
    1: 'bg-primary-900',
    2: 'bg-primary-700',
    3: 'bg-primary-500',
  };

  const dayLabels = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

  return (
    <div className="card">
      <h3 className="text-lg font-semibold text-dark-100 mb-4">Actividad (últimos 90 días)</h3>
      <div className="overflow-x-auto">
        <div className="inline-flex gap-1">
          {weeks.map((week, wi) => (
            <div key={wi} className="flex flex-col gap-1">
              {Array.from({ length: 7 }).map((_, di) => {
                const day = week[di];
                if (!day) return <div key={di} className="w-3 h-3" />;
                const intensity = getIntensity(day);
                const isToday = isSameDay(day, new Date());
                return (
                  <div
                    key={day.toISOString()}
                    className={clsx(
                      'w-3 h-3 rounded-sm',
                      intensityClasses[intensity],
                      isToday && 'ring-1 ring-primary-400'
                    )}
                    title={`${format(day, 'd MMM yyyy')}: ${intensity > 0 ? 'Completado' : 'Sin registro'}`}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-1 mt-4 justify-end">
        <span className="text-xs text-dark-500 mr-2">Menos</span>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={clsx('w-3 h-3 rounded-sm', intensityClasses[i])} />
        ))}
        <span className="text-xs text-dark-500 ml-2">Más</span>
      </div>
    </div>
  );
}
