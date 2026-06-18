import { useRef, useMemo } from 'react';
import type {
  LevelConfig,
  PlacedTask,
  DropPreview,
  Minutes,
} from '@/types';
import { formatMinutes } from '@/utils/gameLogic';

interface TimelineProps {
  level: LevelConfig;
  placedTasks: PlacedTask[];
  dropPreview: DropPreview | null;
  onDragOver: (e: React.DragEvent, timelineTop: number, pxPerMinute: number) => void;
  onDrop: (e: React.DragEvent) => void;
  onRemoveTask: (taskId: string) => void;
  draggingTaskId: string | null;
}

const ROW_HEIGHT_MIN = 24;
const PX_PER_MINUTE_SCALE = ROW_HEIGHT_MIN / 30;

export default function Timeline({
  level,
  placedTasks,
  dropPreview,
  onDragOver,
  onDrop,
  onRemoveTask,
  draggingTaskId,
}: TimelineProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pxPerMinute = PX_PER_MINUTE_SCALE;
  const totalHeight = 24 * 60 * pxPerMinute;

  const timeMarks = useMemo(() => {
    const marks: Array<{ min: Minutes; label: string }> = [];
    for (let h = 0; h <= 24; h++) {
      marks.push({ min: h * 60, label: formatMinutes(h * 60) });
    }
    return marks;
  }, []);

  const halfMarks = useMemo(() => {
    const marks: Minutes[] = [];
    for (let h = 0; h < 24; h++) {
      marks.push(h * 60 + 30);
    }
    return marks;
  }, []);

  const getTaskById = (id: string) => level.tasks.find((t) => t.id === id);

  const handleDragOver = (e: React.DragEvent) => {
    onDragOver(e, 0, pxPerMinute);
  };

  return (
    <div
      ref={containerRef}
      className="relative rounded-2xl overflow-hidden bg-midnight-950/50 border border-slate-700/40"
    >
      <div className="flex overflow-y-auto max-h-[calc(100vh-220px)] min-h-[600px]">
        <div className="w-16 shrink-0 sticky left-0 z-20 bg-midnight-900/95 backdrop-blur-sm border-r border-slate-700/40">
          {timeMarks.map((m) => (
            <div
              key={m.min}
              className="flex items-center justify-end pr-2 text-[11px] font-mono text-slate-400 select-none"
              style={{
                height: `${level.gridSize * pxPerMinute}px`,
                marginTop: m.min === 0 ? 0 : 0,
                transform: `translateY(-${level.gridSize * pxPerMinute / 2}px)`,
                position: 'absolute',
                top: `${m.min * pxPerMinute}px`,
                width: '100%',
              }}
            >
              {m.label}
            </div>
          ))}
        </div>

        <div
          className="relative flex-1 bg-grid-dots"
          style={{
            backgroundSize: `${level.gridSize * pxPerMinute}px ${level.gridSize * pxPerMinute}px`,
            height: `${totalHeight}px`,
            minWidth: '400px',
          }}
          onDragOver={handleDragOver}
          onDrop={onDrop}
        >
          <div className="absolute left-0 right-0 pointer-events-none">
            {timeMarks.map((m) => (
              <div
                key={`line-${m.min}`}
                className="absolute left-0 right-0 border-t border-slate-700/60"
                style={{ top: `${m.min * pxPerMinute}px` }}
              />
            ))}
            {halfMarks.map((m) => (
              <div
                key={`half-${m}`}
                className="absolute left-0 right-0 border-t border-slate-700/20 border-dashed"
                style={{ top: `${m * pxPerMinute}px` }}
              />
            ))}
          </div>

          {level.constraints.map((c) => {
            const top = c.startTime * pxPerMinute;
            const height = (c.endTime - c.startTime) * pxPerMinute;
            const colorMap: Record<string, string> = {
              sleep: 'bg-indigo-900/40 border-indigo-500/30',
              'fixed-event': 'bg-rose-900/40 border-rose-500/40',
              forbidden: 'bg-slate-800/60 border-slate-500/40',
              'meal-window': 'bg-orange-900/25 border-orange-500/30',
            };
            const iconMap: Record<string, string> = {
              sleep: '🌙',
              'fixed-event': '📌',
              forbidden: '🚫',
              'meal-window': '🍽️',
            };
            return (
              <div
                key={c.id}
                className={`absolute left-2 right-2 rounded-lg border bg-diagonal-stripe ${colorMap[c.type] || ''} flex items-center px-3 overflow-hidden`}
                style={{
                  top: `${top}px`,
                  height: `${height}px`,
                  zIndex: 2,
                }}
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-base shrink-0">{iconMap[c.type] || '📌'}</span>
                  <span className="text-xs font-medium text-white/80">
                    {c.label}
                  </span>
                  <span className="text-[10px] text-white/50 font-mono">
                    {formatMinutes(c.startTime)} - {formatMinutes(c.endTime)}
                  </span>
                </div>
              </div>
            );
          })}

          {placedTasks.map((p) => {
            const task = getTaskById(p.taskId);
            if (!task) return null;
            const top = p.startTime * pxPerMinute;
            const height = (p.endTime - p.startTime) * pxPerMinute;
            const isDragging = draggingTaskId === p.taskId;

            return (
              <div
                key={p.taskId}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', p.taskId);
                }}
                onDoubleClick={() => onRemoveTask(p.taskId)}
                className={`absolute left-3 right-3 rounded-xl task-gradient shadow-lg transition-all cursor-grab hover:shadow-xl animate-bounce-in group ${
                  isDragging ? 'dragging opacity-40' : ''
                } bg-gradient-to-r ${task.gradient}`}
                style={{
                  top: `${top}px`,
                  height: `${Math.max(height, 36)}px`,
                  zIndex: isDragging ? 1 : 10,
                }}
                title="双击从时间轴移除"
              >
                <div className="absolute inset-0 p-2 flex items-center gap-2 overflow-hidden">
                  <span className="text-xl shrink-0 drop-shadow-md">{task.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-white text-sm truncate drop-shadow-sm">
                      {task.name}
                    </div>
                    <div className="text-[10px] text-white/80 font-mono flex items-center gap-1.5">
                      <span>{formatMinutes(p.startTime)}</span>
                      <span>→</span>
                      <span>{formatMinutes(p.endTime)}</span>
                      <span className="opacity-60">·</span>
                      <span className="opacity-80">
                        {p.endTime - p.startTime}m
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveTask(p.taskId);
                    }}
                    className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity bg-black/30 hover:bg-black/50 text-white rounded-full p-1"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M18 6L6 18M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            );
          })}

          {dropPreview && (() => {
            const task = getTaskById(dropPreview.taskId);
            if (!task) return null;
            const top = dropPreview.startTime * pxPerMinute;
            const height = (dropPreview.endTime - dropPreview.startTime) * pxPerMinute;
            return (
              <div
                className={`absolute left-3 right-3 rounded-xl border-2 border-dashed backdrop-blur-sm ${
                  dropPreview.isValid
                    ? 'drop-preview-valid border-emerald-400/80 bg-emerald-400/15'
                    : 'drop-preview-invalid border-rose-400/80 bg-rose-400/15 animate-shake'
                }`}
                style={{
                  top: `${top}px`,
                  height: `${Math.max(height, 36)}px`,
                  zIndex: 20,
                  pointerEvents: 'none',
                }}
              >
                <div className="p-2 flex items-center gap-2 h-full">
                  <span className="text-xl shrink-0 opacity-60">{task.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm truncate opacity-70 text-white">
                      {task.name}
                    </div>
                    <div className="text-[10px] font-mono opacity-60 text-white">
                      {formatMinutes(dropPreview.startTime)} - {formatMinutes(dropPreview.endTime)} · {task.duration}m
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
