import type { LevelConfig } from '@/types';
import { formatMinutes } from '@/utils/gameLogic';
import { Clock } from 'lucide-react';

const TYPE_INFO: Record<string, { color: string; label: string; icon: string }> = {
  sleep: {
    color: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/25',
    label: '睡眠',
    icon: '🌙',
  },
  'fixed-event': {
    color: 'bg-rose-500/15 text-rose-300 border-rose-500/25',
    label: '固定事件',
    icon: '📌',
  },
  forbidden: {
    color: 'bg-slate-500/15 text-slate-300 border-slate-500/25',
    label: '禁区',
    icon: '🚫',
  },
  'meal-window': {
    color: 'bg-orange-500/15 text-orange-300 border-orange-500/25',
    label: '用餐窗口',
    icon: '🍽️',
  },
};

export default function ConstraintList({ level }: { level: LevelConfig }) {
  const grouped = level.constraints.reduce((acc, c) => {
    if (!acc[c.type]) acc[c.type] = [];
    acc[c.type].push(c);
    return acc;
  }, {} as Record<string, typeof level.constraints>);

  return (
    <div className="glass rounded-3xl p-5">
      <div className="flex items-center gap-2 mb-4">
        <Clock size={18} className="text-amber-400" />
        <div>
          <div className="text-[11px] uppercase tracking-[0.2em] text-slate-500 mb-0.5">
            硬性约束
          </div>
          <div className="font-display text-lg font-bold text-white">
            {level.constraints.length} 条规则
          </div>
        </div>
      </div>

      <div className="space-y-4 max-h-[260px] overflow-y-auto pr-1">
        {Object.entries(grouped).map(([type, items]) => {
          const info = TYPE_INFO[type] || TYPE_INFO.forbidden;
          return (
            <div key={type}>
              <div
                className={`inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-full border mb-2 ${info.color}`}
              >
                <span>{info.icon}</span>
                <span className="font-semibold">{info.label}</span>
              </div>
              <div className="space-y-1.5 pl-1">
                {items.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-lg px-3 py-2 bg-slate-800/40 border border-slate-700/40 hover:border-slate-600/50 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="text-sm text-slate-200 truncate">
                        {c.label}
                      </div>
                      {c.type === 'meal-window' && (
                        <div className="text-[10px] text-orange-300/70">
                          用餐必须在此时段内
                        </div>
                      )}
                    </div>
                    <div className="shrink-0 font-mono text-xs text-slate-400 ml-3 bg-slate-900/60 px-2 py-1 rounded border border-slate-700/50">
                      {formatMinutes(c.startTime)}-{formatMinutes(c.endTime)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
