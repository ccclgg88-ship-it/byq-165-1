import { useParams, useNavigate } from 'react-router-dom';
import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  ArrowLeft,
  RotateCcw,
  Undo2,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { getLevelById } from '@/data/levels';
import type {
  PlacedTask,
  DropPreview,
  Minutes,
  TaskBlock,
} from '@/types';
import {
  formatMinutes,
  snapToGrid,
  validatePlacement,
  validateAll,
  calculateUtilization,
  calculateStars,
} from '@/utils/gameLogic';
import { useGameStore } from '@/store/gameStore';
import Timeline from '@/components/Timeline';
import TaskPanel from '@/components/TaskPanel';
import ResultModal from '@/components/ResultModal';
import ConstraintList from '@/components/ConstraintList';

export default function GameBoard() {
  const { levelId } = useParams<{ levelId: string }>();
  const navigate = useNavigate();
  const level = useMemo(
    () => getLevelById(Number(levelId || '1')),
    [levelId]
  );

  const { completeLevel, getLevelProgress, isLevelUnlocked } = useGameStore();

  const [placedTasks, setPlacedTasks] = useState<PlacedTask[]>([]);
  const [history, setHistory] = useState<PlacedTask[][]>([]);
  const [dragTask, setDragTask] = useState<TaskBlock | null>(null);
  const [dropPreview, setDropPreview] = useState<DropPreview | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [resultData, setResultData] = useState<{
    utilization: number;
    stars: 0 | 1 | 2 | 3;
    valid: boolean;
  } | null>(null);
  const [validationIssues, setValidationIssues] = useState<string[]>([]);
  const [successFlash, setSuccessFlash] = useState(false);

  const timelineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (level && !isLevelUnlocked(level.id)) {
      navigate('/');
    }
  }, [level, isLevelUnlocked, navigate]);

  const placedTaskIds = useMemo(
    () => new Set(placedTasks.map((p) => p.taskId)),
    [placedTasks]
  );

  const unplacedTasks = useMemo(() => {
    if (!level) return [];
    return level.tasks.filter((t) => !placedTaskIds.has(t.id));
  }, [level, placedTaskIds]);

  const allPlaced = useMemo(
    () => level && level.tasks.length === placedTasks.length,
    [level, placedTasks]
  );

  const currentUtilization = useMemo(
    () => calculateUtilization(placedTasks),
    [placedTasks]
  );

  const handleDragStart = useCallback((task: TaskBlock) => {
    setDragTask(task);
  }, []);

  const handleDragEnd = useCallback(() => {
    setDragTask(null);
    setDropPreview(null);
  }, []);

  const handleDragOverTimeline = useCallback(
    (e: React.DragEvent, timelineTop: number, pxPerMinute: number) => {
      if (!dragTask || !level || !timelineRef.current) return;
      e.preventDefault();

      const rect = timelineRef.current.getBoundingClientRect();
      const relativeY = e.clientY - rect.top - timelineTop;
      let rawMinutes = Math.round(relativeY / pxPerMinute);
      let startTime = snapToGrid(rawMinutes, level.gridSize);
      startTime = Math.max(0, Math.min(24 * 60 - dragTask.duration, startTime));
      const endTime = startTime + dragTask.duration;

      const others = placedTasks.filter((p) => p.taskId !== dragTask.id);
      const testPlacement: PlacedTask = {
        taskId: dragTask.id,
        startTime,
        endTime,
      };

      const { valid } = validatePlacement(
        testPlacement,
        others,
        level.constraints,
        level.tasks
      );

      setDropPreview({
        taskId: dragTask.id,
        startTime,
        endTime,
        isValid: valid,
      });
    },
    [dragTask, level, placedTasks]
  );

  const handleDropTimeline = useCallback(
    (e: React.DragEvent) => {
      if (!dragTask || !dropPreview || !level) return;
      e.preventDefault();

      if (dropPreview.isValid) {
        setHistory((h) => [...h, placedTasks]);
        const others = placedTasks.filter((p) => p.taskId !== dragTask.id);
        const newPlaced: PlacedTask = {
          taskId: dragTask.id,
          startTime: dropPreview.startTime,
          endTime: dropPreview.endTime,
        };
        setPlacedTasks([...others, newPlaced]);
        setValidationIssues([]);
      }
      setDragTask(null);
      setDropPreview(null);
    },
    [dragTask, dropPreview, level, placedTasks]
  );

  const handleRemoveTask = useCallback(
    (taskId: string) => {
      setHistory((h) => [...h, placedTasks]);
      setPlacedTasks((prev) => prev.filter((p) => p.taskId !== taskId));
      setValidationIssues([]);
    },
    [placedTasks]
  );

  const handleUndo = useCallback(() => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setPlacedTasks(prev);
    setHistory((h) => h.slice(0, -1));
    setValidationIssues([]);
  }, [history]);

  const handleReset = useCallback(() => {
    if (placedTasks.length === 0) return;
    setHistory((h) => [...h, placedTasks]);
    setPlacedTasks([]);
    setValidationIssues([]);
  }, [placedTasks]);

  const handleCheck = useCallback(() => {
    if (!level) return;
    const result = validateAll(level, placedTasks);

    if (result.valid) {
      const utilization = calculateUtilization(placedTasks);
      const stars = calculateStars(utilization, level.targetUtilization, true);

      setSuccessFlash(true);
      setTimeout(() => setSuccessFlash(false), 800);
      setTimeout(() => {
        completeLevel(level.id, stars, utilization, placedTasks);
        setResultData({ utilization, stars, valid: true });
        setShowResult(true);
      }, 400);
    } else {
      const issues: string[] = [];
      if (result.unplacedTasks.length > 0) {
        const names = result.unplacedTasks
          .map(
            (id) => level.tasks.find((t) => t.id === id)?.name || id
          )
          .join('、');
        issues.push(`未放置任务：${names}`);
      }
      if (result.overlaps.length > 0) {
        issues.push(`存在 ${result.overlaps.length} 处任务重叠`);
      }
      if (result.constraintViolations.length > 0) {
        const cids = [...new Set(result.constraintViolations.map((v) => v.split(':')[1]))];
        const labels = cids
          .map((id) => level.constraints.find((c) => c.id === id)?.label || id)
          .join('、');
        issues.push(`违反约束：${labels}`);
      }
      setValidationIssues(issues);
    }
  }, [level, placedTasks, completeLevel]);

  const goNextLevel = useCallback(() => {
    if (!level) return;
    const nextId = level.id + 1;
    const next = getLevelById(nextId);
    if (next && isLevelUnlocked(nextId)) {
      setShowResult(false);
      setResultData(null);
      navigate(`/game/${nextId}`);
    } else {
      navigate('/');
    }
  }, [level, isLevelUnlocked, navigate]);

  const replayLevel = useCallback(() => {
    setShowResult(false);
    setResultData(null);
    setPlacedTasks([]);
    setHistory([]);
    setValidationIssues([]);
  }, []);

  const backToHome = useCallback(() => {
    navigate('/');
  }, [navigate]);

  if (!level) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-slate-400">关卡不存在</div>
      </div>
    );
  }

  const progress = getLevelProgress(level.id);

  return (
    <div className="min-h-screen p-3 md:p-6 animate-fade-in">
      <div className="max-w-[1400px] mx-auto">
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={backToHome}
            className="glass rounded-xl px-4 py-2.5 flex items-center gap-2 text-slate-300 hover:text-white hover:bg-slate-700/50 transition-all group"
          >
            <ArrowLeft
              size={16}
              className="group-hover:-translate-x-1 transition-transform"
            />
            <span className="text-sm font-medium">返回关卡</span>
          </button>

          <div className="text-center hidden md:block">
            <div className="text-[11px] uppercase tracking-[0.2em] text-amber-400/80 mb-1">
              关卡 {level.id}
            </div>
            <h2 className="font-display text-xl font-bold text-white">
              {level.name}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleUndo}
              disabled={history.length === 0}
              className="glass rounded-xl px-3 py-2.5 flex items-center gap-1.5 text-slate-300 hover:text-white hover:bg-slate-700/50 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              title="撤销"
            >
              <Undo2 size={16} />
              <span className="text-sm hidden sm:inline">撤销</span>
            </button>
            <button
              onClick={handleReset}
              disabled={placedTasks.length === 0}
              className="glass rounded-xl px-3 py-2.5 flex items-center gap-1.5 text-slate-300 hover:text-rose-400 hover:bg-rose-500/10 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              title="重置"
            >
              <RotateCcw size={16} />
              <span className="text-sm hidden sm:inline">重置</span>
            </button>
            <button
              onClick={handleCheck}
              disabled={!allPlaced}
              className={`rounded-xl px-4 py-2.5 flex items-center gap-2 font-medium transition-all ${
                allPlaced
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg hover:shadow-emerald-500/30 hover:-translate-y-0.5'
                  : 'glass text-slate-500 cursor-not-allowed'
              }`}
            >
              <CheckCircle2 size={16} />
              <span className="text-sm">检查过关</span>
            </button>
          </div>
        </div>

        <div className="md:hidden text-center mb-4">
          <div className="text-[11px] uppercase tracking-[0.2em] text-amber-400/80 mb-1">
            关卡 {level.id}
          </div>
          <h2 className="font-display text-xl font-bold text-white">{level.name}</h2>
        </div>

        {successFlash && (
          <div className="fixed inset-0 pointer-events-none z-40 animate-fade-in">
            <div className="absolute inset-0 bg-emerald-500/10 animate-pulse-glow" />
          </div>
        )}

        {validationIssues.length > 0 && (
          <div className="mb-4 glass rounded-2xl p-4 border border-rose-500/30 animate-shake">
            <div className="flex items-start gap-3">
              <AlertTriangle
                size={20}
                className="text-rose-400 shrink-0 mt-0.5"
              />
              <div>
                <div className="font-medium text-rose-300 mb-1">
                  存在以下问题：
                </div>
                <ul className="text-sm text-rose-200/80 space-y-0.5 list-disc list-inside">
                  {validationIssues.map((issue, i) => (
                    <li key={i}>{issue}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-4 md:gap-6">
          <div
            className={`glass rounded-3xl p-4 md:p-6 transition-shadow duration-500 ${
              successFlash ? 'glow-green' : ''
            }`}
          >
            <div className="flex items-center justify-between mb-4 px-2">
              <div className="flex items-center gap-4">
                <div className="text-xs text-slate-500 uppercase tracking-wider">
                  时间轴 · {level.gridSize}分钟一格
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500">
                    已放置
                  </div>
                  <div className="font-display text-sm font-bold text-slate-200">
                    {placedTasks.length}/{level.tasks.length}
                  </div>
                </div>
                <div className="w-px h-8 bg-slate-700" />
                <div className="text-right">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500">
                    利用率
                  </div>
                  <div className="font-display text-sm font-bold text-amber-400">
                    {currentUtilization}%
                    <span className="text-slate-600 text-[10px] ml-1 font-normal">
                      / 目标{level.targetUtilization}%
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div ref={timelineRef} className="relative">
              <Timeline
                level={level}
                placedTasks={placedTasks}
                dropPreview={dropPreview}
                onDragOver={handleDragOverTimeline}
                onDrop={handleDropTimeline}
                onRemoveTask={handleRemoveTask}
                draggingTaskId={dragTask?.id || null}
              />
            </div>
          </div>

          <div className="flex flex-col gap-4 md:gap-6">
            <ConstraintList level={level} />
            <TaskPanel
              tasks={unplacedTasks}
              level={level}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              bestRecord={
                progress?.completed
                  ? { stars: progress.stars, utilization: progress.bestUtilization }
                  : null
              }
            />
          </div>
        </div>
      </div>

      {showResult && resultData && (
        <ResultModal
          level={level}
          data={resultData}
          onReplay={replayLevel}
          onNext={goNextLevel}
          onBack={backToHome}
          hasNext={!!getLevelById(level.id + 1)}
        />
      )}
    </div>
  );
}
