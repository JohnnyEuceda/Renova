interface XPBarProps {
  xp: number;
  level: number;
  progress: number;
}

export default function XPBar({ xp, level, progress }: XPBarProps) {
  return (
    <div className="card">
      <div className="flex items-center justify-between mb-2">
        <span className="text-dark-400 text-sm">Experiencia</span>
        <span className="text-accent-400 font-semibold text-sm">{xp} XP</span>
      </div>
      <div className="w-full bg-dark-800 rounded-full h-3 overflow-hidden">
        <div
          className="bg-gradient-to-r from-accent-500 to-accent-400 h-full rounded-full transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="flex justify-between mt-2">
        <span className="text-xs text-dark-500">Nivel {level}</span>
        <span className="text-xs text-dark-500">{Math.round(progress)}%</span>
      </div>
    </div>
  );
}
