import { useEffect, useRef, useState } from 'react';
import { Copy, Download, Film, GitFork, Network, Pause, Play, RotateCcw, X, Check } from 'lucide-react';
import { WorldState } from '../types/world';
import { renderReplayFrame, TILE_SIZE } from '../engine/renderer';

interface ChronicleSuiteModalProps {
  state: WorldState;
  onClose: () => void;
}

export function ChronicleSuiteModal({ state, onClose }: ChronicleSuiteModalProps) {
  const [tab, setTab] = useState<'replay' | 'web' | 'family'>('replay');
  const frames = state.replayFrames;
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<1 | 2 | 5>(2);
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const currentFrame = frames[Math.min(index, frames.length - 1)];

  useEffect(() => {
    if (tab !== 'replay' || !playing || frames.length <= 1) return;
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
  }, [tab, playing, speed, frames.length]);

  useEffect(() => {
    if (tab !== 'replay') return;
    const canvas = canvasRef.current;
    if (!canvas || !currentFrame) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderReplayFrame(ctx, currentFrame, state.width, state.height, index * 7);
  }, [tab, currentFrame, index, state.width, state.height]);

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
      `📜 Chronicle of ${state.villageName} (Seed: ${state.seed} · ${state.realmTier.toUpperCase()})`,
      ...state.chronicle
        .slice(0, 10)
        .reverse()
        .map((c) => `• Day ${c.day}: ${c.title} — ${c.text}`),
    ].join('\n');
    await navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Relationship Web positions
  const active = state.villagers.slice(0, 14);
  const radius = 155;
  const cx = 220;
  const cy = 190;
  const nodes = active.map((v, i) => {
    const ang = (i / Math.max(1, active.length)) * Math.PI * 2 - Math.PI / 2;
    return { v, x: cx + Math.cos(ang) * radius, y: cy + Math.sin(ang) * radius };
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-stone-900 border border-stone-700 rounded-xl shadow-2xl max-w-5xl w-full flex flex-col overflow-hidden max-h-[90vh]">
        {/* Header */}
        <div className="px-4 py-3 border-b border-stone-800 flex items-center justify-between bg-stone-950/60">
          <div className="flex items-center gap-3">
            <h2 className="font-bold text-stone-100 text-sm">Chronicle Suite — {state.villageName}</h2>
            <div className="flex bg-stone-800 rounded p-0.5 text-xs">
              <button
                onClick={() => setTab('replay')}
                className={`px-2.5 py-1 rounded flex items-center gap-1 ${tab === 'replay' ? 'bg-amber-600 text-white' : 'text-stone-400'}`}
              >
                <Film className="w-3.5 h-3.5" /> Replay
              </button>
              <button
                onClick={() => setTab('web')}
                className={`px-2.5 py-1 rounded flex items-center gap-1 ${tab === 'web' ? 'bg-amber-600 text-white' : 'text-stone-400'}`}
              >
                <Network className="w-3.5 h-3.5" /> Relationship Web
              </button>
              <button
                onClick={() => setTab('family')}
                className={`px-2.5 py-1 rounded flex items-center gap-1 ${tab === 'family' ? 'bg-amber-600 text-white' : 'text-stone-400'}`}
              >
                <GitFork className="w-3.5 h-3.5" /> Lineage
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyStory}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied!' : 'Copy Story'}
            </button>
            {tab === 'replay' && (
              <button
                onClick={handleExportPng}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" /> Export PNG
              </button>
            )}
            <button onClick={onClose} className="p-1.5 text-stone-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        {tab === 'replay' && currentFrame && (
          <div className="p-4 bg-stone-950 flex flex-col items-center gap-3 overflow-y-auto">
            <div className="border border-stone-800 rounded overflow-hidden shadow-lg max-w-full">
              <canvas
                ref={canvasRef}
                width={state.width * TILE_SIZE}
                height={state.height * TILE_SIZE}
                className="max-w-full max-h-[52vh] w-auto h-auto block"
                style={{ imageRendering: 'pixelated' }}
              />
            </div>

            <div className="w-full bg-stone-900 border border-stone-800 rounded-lg px-4 py-2 flex items-center justify-between gap-4">
              <div>
                <div className="text-[10px] uppercase font-bold text-amber-400">
                  Frame {index + 1}/{frames.length} · {currentFrame.season} Day {currentFrame.day} · {currentFrame.realmTier.toUpperCase()}
                </div>
                <div className="text-xs text-stone-100 mt-0.5">{currentFrame.caption}</div>
              </div>
              <div className="text-[11px] text-stone-400 font-mono text-right shrink-0">
                <div>Vassals: {currentFrame.vassalCount}</div>
                <div>Elder: {currentFrame.elderName ?? 'None'}</div>
              </div>
            </div>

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
                    className={`px-2 py-1 rounded font-mono ${speed === s ? 'bg-amber-600 text-white' : 'text-stone-400'}`}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'web' && (
          <div className="p-4 bg-stone-950 flex flex-col md:flex-row items-center gap-4 overflow-y-auto">
            <svg width="440" height="380" className="bg-stone-900/60 border border-stone-800 rounded-lg shrink-0">
              {nodes.map((a, i) =>
                nodes.slice(i + 1).map((b) => {
                  const rel = a.v.relationships[b.v.id];
                  if (!rel || Math.abs(rel.trust) < 18) return null;
                  const stroke =
                    rel.bondType === 'spouse'
                      ? '#f472b6'
                      : rel.trust > 0
                        ? '#34d399'
                        : '#f87171';
                  return (
                    <line
                      key={`${a.v.id}-${b.v.id}`}
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke={stroke}
                      strokeWidth={rel.bondType === 'spouse' ? 3 : 1.5}
                      strokeOpacity={0.65}
                    />
                  );
                })
              )}
              {nodes.map(({ v, x, y }) => (
                <g key={v.id}>
                  <circle cx={x} cy={y} r={14} fill={v.appearance.tunicColor} stroke="#fafaf9" strokeWidth={1.5} />
                  <text x={x} y={y + 24} textAnchor="middle" fill="#e7e5e4" fontSize="10" fontWeight="bold">
                    {v.name}
                  </text>
                </g>
              ))}
            </svg>
            <div className="text-xs text-stone-300 space-y-2">
              <div className="font-bold text-stone-100">Legend</div>
              <div className="flex items-center gap-2"><span className="w-3 h-1 bg-pink-400 inline-block" /> Spouses / Partners</div>
              <div className="flex items-center gap-2"><span className="w-3 h-1 bg-emerald-400 inline-block" /> Friends & Blood Oaths</div>
              <div className="flex items-center gap-2"><span className="w-3 h-1 bg-rose-400 inline-block" /> Rivals & Blood Feuds</div>
            </div>
          </div>
        )}

        {tab === 'family' && (
          <div className="p-4 bg-stone-950 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
            {state.villagers.map((v) => {
              const spouse = state.villagers.find((x) => x.id === v.spouseId);
              const parents = v.parentIds.map((pid) => state.villagers.find((x) => x.id === pid)?.name).filter(Boolean);
              return (
                <div key={v.id} className="p-3 rounded border border-stone-800 bg-stone-900/70 space-y-1">
                  <div className="flex justify-between font-bold text-stone-100">
                    <span>{v.name} ({v.age}y)</span>
                    <span className={v.alive ? 'text-emerald-400' : 'text-rose-400'}>
                      {v.alive ? v.ageStage : 'Deceased'}
                    </span>
                  </div>
                  <div className="text-stone-400">Parents: {parents.length > 0 ? parents.join(' & ') : 'Founder'}</div>
                  <div className="text-pink-300">Partner: {spouse ? spouse.name : 'Single'}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
