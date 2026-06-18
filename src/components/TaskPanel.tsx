import type { TaskBlock, LevelConfig, TaskPlacementInfo } from '@/types';
import { formatDuration, getTaskPlacementInfo } from '@/utils/gameLogic';
import { Star, Scissors } from 'lucide-react';

interface TaskPanelProps {
  tasks: TaskBlock[];
  level: LevelConfig;
  placedTasks: { taskId: string; segmentId: string; startTime: number; endTime: number }[];
  onDragStart: (task: TaskBlock) => void;
  onDragEnd: () => void;
  bestRecord: { stars: 0 | 1 | 2 | 3; utilization: number } | null;
}

export default function TaskPanel({
  tasks,
  level,
  placedTasks,
  onDragStart,
  onDragEnd,
  bestRecord,
}: TaskPanelProps) {
  const taskInfos = tasks.map((task) => getTaskPlacementInfo(placedTasks, task));
  const fullyPlacedCount = taskInfos.filter((i) => i.isFullyPlaced).length;

  const canDrag = (task: TaskBlock, info: TaskPlacementInfo): boolean => {
    if (!task.splittable) return !info.isFullyPlaced;
    const minSize = task.minSplit || task.duration;
    return info.remainingDuration >= minSize;
  };

  return (
    <div className="glass rounded-3xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-[11px] uppercase tracking-[0.2em] text-slate-500 mb-1">
            任务清单
          </div>
          <div className="font-display text-lg font-bold text-white">
            {fullyPlacedCount}/{tasks.length} 完成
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
        {taskInfos.map((info) => {
          const task = tasks.find((t) => t.id === info.taskId);
          if (!task) return null;
          const draggable = canDrag(task, info);
          const progress = (info.totalPlacedDuration / task.duration) * 100;

          return (
            <div
              key={task.id}
              draggable={draggable}
              onDragStart={(e) => {
                if (!draggable) return;
                e.dataTransfer.effectAllowed = 'copyMove';
                e.dataTransfer.setData('text/plain', task.id);
                e.dataTransfer.setData('task-id', task.id);
                e.dataTransfer.setData('source', 'panel');
                onDragStart(task);
              }}
              onDragEnd={onDragEnd}
              className={`group rounded-xl p-3 border transition-all ${
                info.isFullyPlaced
                  ? 'bg-slate-800/40 border-slate-700/40 opacity-60'
                  : `cursor-grab active:cursor-grabbing hover:-translate-y-0.5 hover:shadow-xl bg-gradient-to-r ${task.gradient} border-white/10`
              } ${draggable ? '' : 'cursor-default'}`}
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
                    {task.splittable ? (
                      <span
                        className="shrink-0 text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-0.5"
                        title="可拆分"
                      >
                        <Scissors size={9} />
                        可拆
                      </span>
                    ) : (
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
                    {info.segmentCount > 0 && (
                      <span className="opacity-70">
                        · {info.segmentCount}段
                      </span>
                    )}
                  </div>
                  {task.splittable && info.segmentCount > 0 && (
                    <div className="mt-1.5 h-1.5 rounded-full bg-black/30 overflow-hidden">
                      <div
                        className="h-full bg-white/50 rounded-full transition-all"
                        style={{ width: `${Math.min(100, progress)}%` }}
                      />
                    </div>
                  )}
                </div>
                {!info.isFullyPlaced && (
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
                )}
                {info.isFullyPlaced && (
                  <span className="text-emerald-400 text-lg">✓</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-5 pt-4 border-t border-slate-700/50">
        <div className="text-[11px] text-slate-500 space-y-1.5">
          <div className="flex items-start gap-2">
            <span className="text-amber-400 shrink-0">💡</span>
            <span>拖拽任务到右侧时间轴放置</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-emerald-400 shrink-0">✂️</span>
            <span>可拆分任务可拖入多次，凑齐总时长即完成</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-amber-400 shrink-0">💡</span>
            <span>双击已放置段可移除，悬停可见拆分/合并按钮</span>
          </div>
        </div>
      </div>
    </div>
  );
}
