import type { TaskBlock, LevelConfig } from '@/types';
import { formatDuration } from '@/utils/gameLogic';
import { Star } from 'lucide-react';

interface TaskPanelProps {
  tasks: TaskBlock[];
  level: LevelConfig;
  onDragStart: (task: TaskBlock) => void;
  onDragEnd: () => void;
  bestRecord: { stars: 0 | 1 | 2 | 3; utilization: number } | null;
}

export default function TaskPanel({
  tasks,
  level,
  onDragStart,
  onDragEnd,
  bestRecord,
}: TaskPanelProps) {
  return (
    <div className="glass rounded-3xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-[11px] uppercase tracking-[0.2em] text-slate-500 mb-1">
            待放置任务
          </div>
          <div className="font-display text-lg font-bold text-white">
            还剩 {tasks.length} 块
          </div>
        </div>
        {bestRecord && (
          <div className="text-right">
            <div className="flex items-center justify-end gap-0.5 mb-0.5">
              {[0, 1, 2].map((i) => (
                <Star
                  key={i}
                  size={12}
                  className={
                    i < bestRecord.stars
                      ? 'text-amber-400 fill-amber-400'
                      : 'text-slate-700'
                  }
                />
              ))}
            </div>
            <div className="text-[10px] text-slate-500">
              最佳 {bestRecord.utilization}%
            </div>
          </div>
        )}
      </div>

      <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
        {tasks.length === 0 ? (
          <div className="text-center py-10">
            <div className="text-4xl mb-3">🎉</div>
            <div className="text-emerald-400 font-medium mb-1">任务全部放置完成</div>
            <div className="text-sm text-slate-500">
              点击右上角「检查过关」验证
            </div>
          </div>
        ) : (
          tasks.map((task) => (
            <div
              key={task.id}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.effectAllowed = 'copyMove';
                e.dataTransfer.setData('text/plain', task.id);
                onDragStart(task);
              }}
              onDragEnd={onDragEnd}
              className={`group rounded-xl p-3 cursor-grab active:cursor-grabbing transition-all hover:-translate-y-0.5 hover:shadow-xl task-gradient animate-fade-in bg-gradient-to-r ${task.gradient} border border-white/10`}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 shrink-0 rounded-lg bg-black/20 flex items-center justify-center text-2xl">
                  {task.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="font-semibold text-white text-sm truncate drop-shadow-sm">
                      {task.name}
                    </span>
                    {!task.splittable && (
                      <span
                        className="shrink-0 text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-black/30 text-white/80 border border-white/10"
                        title="不可拆分"
                      >
                        整块
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-white/75">
                    <span className="font-mono">
                      ⏱ {formatDuration(task.duration)}
                    </span>
                    {task.splittable && task.minSplit && (
                      <span className="opacity-60">· 最小{task.minSplit}m</span>
                    )}
                  </div>
                </div>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="opacity-30 group-hover:opacity-70 transition-opacity text-white"
                >
                  <circle cx="9" cy="5" r="1.5" />
                  <circle cx="9" cy="12" r="1.5" />
                  <circle cx="9" cy="19" r="1.5" />
                  <circle cx="15" cy="5" r="1.5" />
                  <circle cx="15" cy="12" r="1.5" />
                  <circle cx="15" cy="19" r="1.5" />
                </svg>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="mt-5 pt-4 border-t border-slate-700/50">
        <div className="text-[11px] text-slate-500 space-y-1.5">
          <div className="flex items-start gap-2">
            <span className="text-amber-400 shrink-0">💡</span>
            <span>拖拽任务块到右侧时间轴放置</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-amber-400 shrink-0">💡</span>
            <span>双击已放置任务可从时间轴移除</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-amber-400 shrink-0">💡</span>
            <span>灰色/斜线区域为约束，不可放置任务</span>
          </div>
        </div>
      </div>
    </div>
  );
}
