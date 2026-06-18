import { useNavigate } from 'react-router-dom';
import { Star, Lock, Trophy, RotateCcw, Sparkles } from 'lucide-react';
import { LEVELS } from '@/data/levels';
import { useGameStore } from '@/store/gameStore';
import {
  DIFFICULTY_LABELS,
  DIFFICULTY_COLORS,
} from '@/types';
import { useState } from 'react';

function StarsDisplay({ count, size = 16 }: { count: number; size?: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[0, 1, 2].map((i) => (
        <Star
          key={i}
          size={size}
          className={
            i < count
              ? 'text-amber-400 fill-amber-400 drop-shadow-[0_0_4px_rgba(245,158,11,0.5)]'
              : 'text-slate-600'
          }
        />
      ))}
    </div>
  );
}

export default function LevelSelect() {
  const navigate = useNavigate();
  const { progress, totalStars, isLevelUnlocked, resetProgress } = useGameStore();
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const completedCount = Object.values(progress).filter((p) => p.completed).length;
  const maxStars = LEVELS.length * 3;

  const handleReset = () => {
    resetProgress();
    setShowResetConfirm(false);
  };

  return (
    <div className="min-h-screen p-4 md:p-8 animate-fade-in">
      <div className="max-w-6xl mx-auto">
        <header className="mb-8 md:mb-12 animate-slide-up">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center shadow-lg glow-amber">
                  <Sparkles size={26} className="text-white" />
                </div>
                <h1 className="font-display text-3xl md:text-4xl font-bold bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
                  日程拼图
                </h1>
              </div>
              <p className="text-slate-400 text-sm md:text-base max-w-xl leading-relaxed">
                把24小时玩成拼图——严丝合缝塞进任务块，挑战最高时间利用率
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div className="glass rounded-2xl px-5 py-3 flex items-center gap-4">
                <div className="flex flex-col items-center">
                  <div className="flex items-center gap-1">
                    <Trophy size={16} className="text-amber-400" />
                    <span className="font-display text-xl font-bold text-amber-400">{totalStars}</span>
                    <span className="text-slate-500 text-sm">/ {maxStars}</span>
                  </div>
                  <span className="text-[10px] uppercase tracking-wider text-slate-500">总星数</span>
                </div>
                <div className="w-px h-8 bg-slate-700" />
                <div className="flex flex-col items-center">
                  <span className="font-display text-xl font-bold text-white">{completedCount}</span>
                  <span className="text-[10px] uppercase tracking-wider text-slate-500">已通关</span>
                </div>
              </div>

              <button
                onClick={() => setShowResetConfirm(true)}
                className="glass rounded-2xl p-3 text-slate-400 hover:text-rose-400 hover:border-rose-500/30 transition-all group"
                title="重置进度"
              >
                <RotateCcw size={18} className="group-hover:rotate-[-30deg] transition-transform" />
              </button>
            </div>
          </div>

          <div className="mt-6 h-1 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-violet-500 via-amber-400 to-orange-500 transition-all duration-700"
              style={{ width: `${(completedCount / LEVELS.length) * 100}%` }}
            />
          </div>
        </header>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {LEVELS.map((level, index) => {
            const p = progress[level.id];
            const unlocked = isLevelUnlocked(level.id);

            return (
              <button
                key={level.id}
                onClick={() => unlocked && navigate(`/game/${level.id}`)}
                disabled={!unlocked}
                style={{ animationDelay: `${index * 60}ms` }}
                className={`group relative text-left rounded-3xl p-6 transition-all duration-300 animate-slide-up ${
                  unlocked
                    ? 'glass hover:border-amber-400/30 hover:-translate-y-1 hover:shadow-2xl cursor-pointer'
                    : 'glass opacity-60 cursor-not-allowed'
                }`}
              >
                <div className="absolute top-4 right-4">
                  {unlocked ? (
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-slate-700 to-slate-800 flex items-center justify-center font-display text-sm font-bold text-slate-300 group-hover:from-amber-400/20 group-hover:to-orange-500/20 group-hover:text-amber-400 transition-all">
                      {String(level.id).padStart(2, '0')}
                    </div>
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-slate-800/80 flex items-center justify-center">
                      <Lock size={16} className="text-slate-500" />
                    </div>
                  )}
                </div>

                <div className="mb-4">
                  <span
                    className={`inline-block text-[11px] uppercase tracking-wider px-3 py-1 rounded-full border ${DIFFICULTY_COLORS[level.difficulty]}`}
                  >
                    {DIFFICULTY_LABELS[level.difficulty]}
                  </span>
                </div>

                <h3 className="font-display text-xl font-bold text-white mb-2 group-hover:text-amber-300 transition-colors">
                  {level.name}
                </h3>
                <p className="text-slate-400 text-sm leading-relaxed mb-5 line-clamp-2">
                  {level.description}
                </p>

                <div className="flex items-end justify-between">
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-slate-500 mb-1">
                      任务数
                    </div>
                    <div className="font-display text-2xl font-bold text-slate-200">
                      {level.tasks.length}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-[11px] uppercase tracking-wider text-slate-500 mb-1">
                      {p?.completed ? '最佳成绩' : '未通关'}
                    </div>
                    {p?.completed ? (
                      <div className="flex flex-col items-end gap-1">
                        <StarsDisplay count={p.stars} />
                        <span className="text-xs text-amber-300/80">
                          {p.bestUtilization}% 利用率
                        </span>
                      </div>
                    ) : (
                      <StarsDisplay count={0} size={14} />
                    )}
                  </div>
                </div>

                {unlocked && (
                  <div className="absolute bottom-0 left-6 right-6 h-px bg-gradient-to-r from-transparent via-amber-400/0 to-transparent group-hover:via-amber-400/40 transition-all duration-500" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="glass-strong rounded-3xl p-8 max-w-md mx-4 animate-bounce-in">
            <h3 className="font-display text-2xl font-bold text-white mb-3">确认重置？</h3>
            <p className="text-slate-400 mb-6">
              所有关卡进度和星级将被清空，此操作无法撤销。
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowResetConfirm(false)}
                className="px-5 py-2.5 rounded-xl text-slate-300 hover:bg-slate-700/50 transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleReset}
                className="px-5 py-2.5 rounded-xl bg-rose-500/80 hover:bg-rose-500 text-white font-medium transition-colors"
              >
                确认重置
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
