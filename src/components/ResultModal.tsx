import type { LevelConfig } from '@/types';
import { formatMinutes } from '@/utils/gameLogic';
import { Star, Home, RotateCcw, ChevronRight } from 'lucide-react';

interface ResultModalProps {
  level: LevelConfig;
  data: {
    utilization: number;
    stars: 0 | 1 | 2 | 3;
    valid: boolean;
  };
  onReplay: () => void;
  onNext: () => void;
  onBack: () => void;
  hasNext: boolean;
}

export default function ResultModal({
  level,
  data,
  onReplay,
  onNext,
  onBack,
  hasNext,
}: ResultModalProps) {
  const { utilization, stars, valid } = data;

  const percent = Math.min(100, Math.max(0, utilization));
  const circumference = 2 * Math.PI * 70;
  const offset = circumference - (percent / 100) * circumference;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-fade-in">
      <div className="glass-strong rounded-[32px] w-full max-w-md p-8 animate-bounce-in relative overflow-hidden">
        <div
          className="absolute -top-20 -right-20 w-60 h-60 rounded-full opacity-30 blur-3xl"
          style={{
            background:
              stars === 3
                ? 'radial-gradient(circle, #F59E0B 0%, transparent 70%)'
                : stars === 2
                ? 'radial-gradient(circle, #8B5CF6 0%, transparent 70%)'
                : 'radial-gradient(circle, #10B981 0%, transparent 70%)',
          }}
        />

        <div className="relative z-10">
          <div className="text-center mb-6">
            <div className="text-[11px] uppercase tracking-[0.3em] text-amber-400/80 mb-2">
              关卡 {level.id} · 通关完成
            </div>
            <h2 className="font-display text-3xl font-bold bg-gradient-to-r from-white via-amber-200 to-amber-400 bg-clip-text text-transparent mb-1">
              {stars === 3 ? '完美！' : stars === 2 ? '做得不错！' : '通关成功'}
            </h2>
            <p className="text-slate-400 text-sm">{level.name}</p>
          </div>

          <div className="flex items-center justify-center mb-6">
            <div className="relative">
              <svg width="180" height="180" className="-rotate-90">
                <circle
                  cx="90"
                  cy="90"
                  r="70"
                  stroke="currentColor"
                  strokeWidth="10"
                  fill="none"
                  className="text-slate-700/60"
                />
                <circle
                  cx="90"
                  cy="90"
                  r="70"
                  stroke="url(#grad)"
                  strokeWidth="10"
                  fill="none"
                  strokeLinecap="round"
                  style={{
                    strokeDasharray: circumference,
                    strokeDashoffset: offset,
                    transition: 'stroke-dashoffset 1.2s cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                />
                <defs>
                  <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#F59E0B" />
                    <stop offset="50%" stopColor="#F97316" />
                    <stop offset="100%" stopColor="#EF4444" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className="font-display text-5xl font-bold text-white leading-none">
                  {utilization}
                </div>
                <div className="text-slate-400 text-sm mt-1">时间利用率</div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  目标 {level.targetUtilization}%
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center gap-3 mb-8">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className={`animate-star-pop ${
                  i < stars ? 'star-delay-' + i : ''
                }`}
                style={{
                  opacity: i < stars ? 1 : 0.3,
                  transform: i >= stars ? 'scale(0.8)' : undefined,
                }}
              >
                <Star
                  size={36}
                  className={
                    i < stars
                      ? 'text-amber-400 fill-amber-400 drop-shadow-[0_0_12px_rgba(245,158,11,0.6)]'
                      : 'text-slate-700'
                  }
                  strokeWidth={i < stars ? 0 : 2}
                />
              </div>
            ))}
          </div>

          <div className="glass rounded-2xl p-4 mb-6 text-sm">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">
                  总任务数
                </div>
                <div className="font-display text-xl font-bold text-white">
                  {level.tasks.length} 块
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">
                  约束数量
                </div>
                <div className="font-display text-xl font-bold text-white">
                  {level.constraints.length} 条
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={onReplay}
              className="col-span-2 sm:col-span-1 rounded-xl px-4 py-3 glass text-slate-200 hover:text-white hover:bg-slate-700/50 transition-all flex items-center justify-center gap-2 font-medium"
            >
              <RotateCcw size={16} />
              再玩一次
            </button>
            {hasNext ? (
              <button
                onClick={onNext}
                className="col-span-2 sm:col-span-1 rounded-xl px-4 py-3 bg-gradient-to-r from-amber-400 to-orange-500 text-slate-900 font-bold shadow-lg hover:shadow-amber-500/30 hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2"
              >
                下一关
                <ChevronRight size={18} />
              </button>
            ) : (
              <button
                onClick={onBack}
                className="col-span-2 sm:col-span-1 rounded-xl px-4 py-3 bg-gradient-to-r from-violet-500 to-purple-600 text-white font-bold shadow-lg hover:shadow-violet-500/30 hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2"
              >
                <Home size={16} />
                返回关卡
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
