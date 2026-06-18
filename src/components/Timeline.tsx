import { useRef, useMemo, useState } from 'react';
import type {
  LevelConfig,
  PlacedTask,
  DropPreview,
  Minutes,
  TaskBlock,
} from '@/types';
import {
  formatMinutes,
  splitSegment,
  canMergeAdjacentSegments,
} from '@/utils/gameLogic';
import { Scissors, Merge, X } from 'lucide-react';

interface TimelineProps {
  level: LevelConfig;
  placedTasks: PlacedTask[];
  dropPreview: DropPreview | null;
  draggingSegmentId: string | null;
  onDragOver: (e: React.DragEvent, pxPerMinute: number) => void;
  onDrop: (e: React.DragEvent) => void;
  onSegmentDragStart: (segment: PlacedTask, e: React.DragEvent) => void;
  onSegmentDragEnd: () => void;
  onSplitSegment: (segmentId: string, splitAt: Minutes) => void;
  onRemoveSegment: (segmentId: string) => void;
  onMergeAdjacent: (taskId: string) => void;
}

const ROW_HEIGHT_MIN = 24;
const PX_PER_MINUTE_SCALE = ROW_HEIGHT_MIN / 30;

export default function Timeline({
  level,
  placedTasks,
  dropPreview,
  draggingSegmentId,
  onDragOver,
  onDrop,
  onSegmentDragStart,
  onSegmentDragEnd,
  onSplitSegment,
  onRemoveSegment,
  onMergeAdjacent,
}: TimelineProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pxPerMinute = PX_PER_MINUTE_SCALE;
  const totalHeight = 24 * 60 * pxPerMinute;

  const [hoveredSegment, setHoveredSegment] = useState<string | null>(null);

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

  const getTaskById = (id: string): TaskBlock | undefined =>
    level.tasks.find((t) => t.id === id);

  const handleDragOver = (e: React.DragEvent) => {
    onDragOver(e, pxPerMinute);
  };

  const segmentsByTask = useMemo(() => {
    const groups: Record<string, PlacedTask[]> = {};
    for (const p of placedTasks) {
      if (!groups[p.taskId]) groups[p.taskId] = [];
      groups[p.taskId].push(p);
    }
    for (const k of Object.keys(groups)) {
      groups[k].sort((a, b) => a.startTime - b.startTime);
    }
    return groups;
  }, [placedTasks]);

  const handleSplitClick = (segment: PlacedTask, task: TaskBlock) => {
    const mid = segment.startTime + Math.floor((segment.endTime - segment.startTime) / 2);
    const snapped = Math.round(mid / level.gridSize) * level.gridSize;
    onSplitSegment(segment.segmentId, snapped);
  };

  const handleMergeClick = (taskId: string) => {
    onMergeAdjacent(taskId);
  };

  return (
    <div
      ref={containerRef}
      className="relative rounded-2xl overflow-hidden bg-midnight-950/50 border border-slate-700/40"
    >
      <div className="flex overflow-y-auto max-h-[calc(100vh-220px)] min-h-[600px]">
        <div className="w-16 shrink-0 sticky left-0 z-20 bg-midnight-900/95 backdrop-blur-sm border-r border-slate-700/40 relative" style={{ height: `${totalHeight}px` }}>
          {timeMarks.map((m) => (
            <div
              key={m.min}
              className="flex items-center justify-end pr-2 text-[11px] font-mono text-slate-400 select-none absolute w-full"
              style={{
                top: `${m.min * pxPerMinute}px`,
                transform: `translateY(-${level.gridSize * pxPerMinute / 2}px)`,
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

          {Object.entries(segmentsByTask).map(([taskId, segments]) => {
            const task = getTaskById(taskId);
            if (!task) return null;
            const isMultiSegment = segments.length > 1;
            const canMerge = isMultiSegment && canMergeAdjacentSegments(segments, task);

            return (
              <div key={taskId} className="contents">
                {isMultiSegment && (
                  <div
                    className="absolute rounded-full z-[5]"
                    style={{
                      left: '6px',
                      top: `${segments[0].startTime * pxPerMinute}px`,
                      height: `${segments[segments.length - 1].endTime * pxPerMinute - segments[0].startTime * pxPerMinute}px`,
                      width: '4px',
                      background: `linear-gradient(to bottom, transparent, rgba(255,255,255,0.35), transparent)`,
                      opacity: 0.5,
                    }}
                  />
                )}

                {segments.map((seg, idx) => {
                  const top = seg.startTime * pxPerMinute;
                  const height = (seg.endTime - seg.startTime) * pxPerMinute;
                  const isDragging = draggingSegmentId === seg.segmentId;
                  const isHovered = hoveredSegment === seg.segmentId;
                  const showControls = isHovered && task.splittable;
                  const duration = seg.endTime - seg.startTime;
                  const minSplit = task.minSplit || task.duration;
                  const canSplit = task.splittable && duration >= minSplit * 2;

                  return (
                    <div
                      key={seg.segmentId}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', seg.segmentId);
                        e.dataTransfer.setData('segment-id', seg.segmentId);
                        e.dataTransfer.setData('task-id', seg.taskId);
                        onSegmentDragStart(seg, e);
                      }}
                      onDragEnd={onSegmentDragEnd}
                      onMouseEnter={() => setHoveredSegment(seg.segmentId)}
                      onMouseLeave={() => setHoveredSegment(null)}
                      onDoubleClick={() => onRemoveSegment(seg.segmentId)}
                      className={`absolute left-3 right-3 rounded-xl shadow-lg transition-all cursor-grab hover:shadow-xl animate-bounce-in group bg-gradient-to-r ${task.gradient} ${
                        isDragging ? 'opacity-40' : ''
                      }`}
                      style={{
                        top: `${top}px`,
                        height: `${Math.max(height, 40)}px`,
                        zIndex: isDragging ? 1 : 10,
                      }}
                      title="拖拽移动 · 双击移除该段"
                    >
                      <div className="absolute inset-0 p-2 flex items-center gap-2 overflow-hidden">
                        <span className="text-lg shrink-0 drop-shadow-md">{task.icon}</span>
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-white text-sm truncate drop-shadow-sm flex items-center gap-1.5">
                            {task.name}
                            {isMultiSegment && (
                              <span className="shrink-0 text-[9px] px-1.5 py-0.5 rounded-full bg-black/30 text-white/90 border border-white/10">
                                {idx + 1}/{segments.length}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-white/80 font-mono flex items-center gap-1.5">
                            <span>{formatMinutes(seg.startTime)}</span>
                            <span>→</span>
                            <span>{formatMinutes(seg.endTime)}</span>
                            <span className="opacity-60">·</span>
                            <span className="opacity-80">{duration}m</span>
                          </div>
                        </div>

                        <div
                          className={`shrink-0 flex items-center gap-1 transition-opacity ${
                            showControls ? 'opacity-100' : 'opacity-0'
                          }`}
                        >
                          {canSplit && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSplitClick(seg, task);
                              }}
                              className="bg-black/30 hover:bg-black/50 text-white rounded-lg p-1.5 transition-colors"
                              title="拆分此段"
                            >
                              <Scissors size={13} />
                            </button>
                          )}
                          {canMerge && idx < segments.length - 1 && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMergeClick(taskId);
                              }}
                              className="bg-black/30 hover:bg-black/50 text-white rounded-lg p-1.5 transition-colors"
                              title="合并下一段"
                            >
                              <Merge size={13} />
                            </button>
                          )}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onRemoveSegment(seg.segmentId);
                            }}
                            className="bg-black/30 hover:bg-rose-500/70 text-white rounded-lg p-1.5 transition-colors"
                            title="移除该段"
                          >
                            <X size={13} />
                          </button>
                        </div>
                      </div>

                      {isMultiSegment && (
                        <>
                          <div className="absolute -left-1 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-white/40 border-2 border-white/60" />
                          <div className="absolute -right-1 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-white/40 border-2 border-white/60" />
                        </>
                      )}
                    </div>
                  );
                })}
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
                    ? 'border-emerald-400/80 bg-emerald-400/15'
                    : 'border-rose-400/80 bg-rose-400/15 animate-shake'
                }`}
                style={{
                  top: `${top}px`,
                  height: `${Math.max(height, 40)}px`,
                  zIndex: 20,
                  pointerEvents: 'none',
                }}
              >
                <div className="p-2 flex items-center gap-2 h-full">
                  <span className="text-lg shrink-0 opacity-60">{task.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm truncate opacity-70 text-white">
                      {task.name}
                    </div>
                    <div className="text-[10px] font-mono opacity-60 text-white">
                      {formatMinutes(dropPreview.startTime)} - {formatMinutes(dropPreview.endTime)} ·{' '}
                      {dropPreview.endTime - dropPreview.startTime}m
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
