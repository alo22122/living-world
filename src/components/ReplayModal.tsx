import { useEffect, useRef, useState } from 'react';
import { Copy, Download, Pause, Play, RotateCcw, X, Check } from 'lucide-react';
import { WorldState } from '../types/world';
import { renderReplayFrame, TILE_SIZE } from '../engine/renderer';

interface ReplayModalProps {
  state: WorldState;
  onClose: () => void;
}

export function ReplayModal({ state, onClose }: ReplayModalProps) {
  const frames = state.replayFrames;
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<1 | 2 | 5>(2);
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const currentFrame = frames[Math.min(index, frames.length - 1)];

  useEffect(() => {
    if (!playing || frames.length <= 1) return;
    const intervalMs = speed === 5 ? 250 : speed === 2 ? 600 : 1200;
    const id = setInterval(() => {
      setIndex((prev) => {
        if (prev + 1 >= frames.length) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, intervalMs);
    return () => clearInterval(id);
  }, [playing, speed, frames.length]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !currentFrame) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderReplayFrame(ctx, currentFrame, state.width, state.height, index * 7);
  }, [currentFrame, index, state.width, state.height]);

  const handleExportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas || !currentFrame) return;
    const link = document.createElement('a');
    link.download = `${state.villageName.toLowerCase()}-day-${currentFrame.day}-replay.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const handleCopyStory = async () => {
    const summary = [
      `📜 Chronicle of ${state.villageName} (Day 1 → Day ${state.day})`,
      ...state.chronicle
        .slice(0, 8)
        .reverse()
        .map((c) => `• Day ${c.day}: ${c.title} — ${c.text}`),
    ].join('\n');
    await navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!currentFrame) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-stone-900 border border-stone-700 rounded-xl shadow-2xl max-w-5xl w-full flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-stone-800 flex items-center justify-between bg-stone-950/60">
          <div>
            <h2 className="font-bold text-stone-100 text-sm">
              Village History Replay — {state.villageName}
            </h2>
            <p className="text-[11px] text-stone-400">
              Watch how {state.villageName} expanded, formed cliques, passed laws, and lived through {state.day} days
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyStory}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied!' : 'Copy Story'}
            </button>
            <button
              onClick={handleExportPng}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              Export PNG
            </button>
            <button onClick={onClose} className="p-1.5 text-stone-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Canvas */}
        <div className="p-4 bg-stone-950 flex flex-col items-center gap-3">
          <div className="border border-stone-800 rounded overflow-hidden shadow-lg max-w-full">
            <canvas
              ref={canvasRef}
              width={state.width * TILE_SIZE}
              height={state.height * TILE_SIZE}
              className="max-w-full max-h-[55vh] w-auto h-auto block"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>

          {/* Caption Banner */}
          <div className="w-full bg-stone-900 border border-stone-800 rounded-lg px-4 py-2.5 flex items-center justify-between gap-4">
            <div>
              <div className="text-[10px] uppercase font-bold text-amber-400">
                Frame {index + 1} / {frames.length} · Day {currentFrame.day} ({currentFrame.timeOfDay}) ·{' '}
                {currentFrame.weather.replace('_', ' ')}
              </div>
              <div className="text-xs text-stone-100 mt-0.5">{currentFrame.caption}</div>
            </div>
            <div className="text-[11px] text-stone-400 font-mono shrink-0 text-right">
              <div>Structures: {currentFrame.structures.filter((s) => s.built).length}</div>
              <div>
                Elder: {currentFrame.elderName ?? 'None'} · Laws: {currentFrame.activeLawCount}
              </div>
            </div>
          </div>

          {/* Controls & Scrubber */}
          <div className="w-full flex items-center gap-3">
            <button
              onClick={() => {
                if (index >= frames.length - 1) setIndex(0);
                setPlaying(!playing);
              }}
              className="p-2 rounded bg-amber-600 hover:bg-amber-500 text-white"
            >
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
            <button
              onClick={() => {
                setIndex(0);
                setPlaying(true);
              }}
              className="p-2 rounded bg-stone-800 hover:bg-stone-700 text-stone-300"
              title="Restart Replay"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <input
              type="range"
              min={0}
              max={Math.max(0, frames.length - 1)}
              value={index}
              onChange={(e) => {
                setPlaying(false);
                setIndex(Number(e.target.value));
              }}
              className="flex-1 accent-amber-500"
            />

            <div className="flex items-center bg-stone-800 rounded p-0.5 text-xs">
              {([1, 2, 5] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setSpeed(s)}
                  className={`px-2 py-1 rounded font-mono ${
                    speed === s ? 'bg-amber-600 text-white' : 'text-stone-400 hover:text-white'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
