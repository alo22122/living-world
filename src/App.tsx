import { useEffect, useRef, useState } from 'react';
import { generateWorld } from './engine/worldGen';
import {
  applyTileTool,
  assignVillagerJob,
  tickWorld,
  toggleVillageLaw,
  triggerSandboxEvent,
} from './engine/simulation';
import { renderWorld, TILE_SIZE } from './engine/renderer';
import { JobType, LawType, WorldState } from './types/world';
import { TopBar } from './components/TopBar';
import { ActiveTool, LeftToolbar } from './components/LeftToolbar';
import { VillagerInspector } from './components/VillagerInspector';
import { SocietyPanel } from './components/SocietyPanel';
import { ReplayModal } from './components/ReplayModal';

export default function App() {
  const stateRef = useRef<WorldState>(generateWorld());
  const [, setUiTick] = useState(0);
  const [speed, setSpeed] = useState<0 | 1 | 2 | 4>(1);
  const [sandboxMode, setSandboxMode] = useState(false);
  const [activeTool, setActiveTool] = useState<ActiveTool>('select');
  const [selectedVillagerId, setSelectedVillagerId] = useState<string | null>(
    stateRef.current.villagers[0]?.id ?? null
  );
  const [hoverTile, setHoverTile] = useState<{ x: number; y: number } | null>(null);
  const [showReplay, setShowReplay] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderTickRef = useRef(0);

  // Simulation loop
  useEffect(() => {
    if (speed === 0 || showReplay) return;
    const ms = speed === 4 ? 50 : speed === 2 ? 100 : 200;
    const id = setInterval(() => {
      tickWorld(stateRef.current);
      setUiTick((t) => t + 1);
    }, ms);
    return () => clearInterval(id);
  }, [speed, showReplay]);

  // Animation / Render loop
  useEffect(() => {
    let rafId = 0;
    const draw = () => {
      renderTickRef.current += 1;
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          renderWorld(ctx, stateRef.current, selectedVillagerId, hoverTile, renderTickRef.current);
        }
      }
      rafId = requestAnimationFrame(draw);
    };
    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [selectedVillagerId, hoverTile]);

  const getTileCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const px = (e.clientX - rect.left) * scaleX;
    const py = (e.clientY - rect.top) * scaleY;
    return {
      x: Math.floor(px / TILE_SIZE),
      y: Math.floor(py / TILE_SIZE),
      exactX: px / TILE_SIZE,
      exactY: py / TILE_SIZE,
    };
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const coords = getTileCoords(e);
    if (!coords) return;

    if (activeTool === 'select') {
      const clicked = stateRef.current.villagers.find(
        (v) => v.alive && Math.hypot(v.x + 0.5 - coords.exactX, v.y + 0.5 - coords.exactY) < 0.95
      );
      if (clicked) {
        setSelectedVillagerId(clicked.id);
      }
      return;
    }

    applyTileTool(stateRef.current, coords.x, coords.y, activeTool);
    setUiTick((t) => t + 1);
  };

  const handleAssignJob = (id: string, job: JobType) => {
    assignVillagerJob(stateRef.current, id, job);
    setUiTick((t) => t + 1);
  };

  const handleToggleLaw = (law: LawType) => {
    toggleVillageLaw(stateRef.current, law);
    setUiTick((t) => t + 1);
  };

  const handleSandboxEvent = (ev: 'wolf_pack' | 'cold_snap' | 'harvest_blessing' | 'rumor_storm') => {
    triggerSandboxEvent(stateRef.current, ev);
    setUiTick((t) => t + 1);
  };

  const handleNewWorld = () => {
    stateRef.current = generateWorld();
    setSelectedVillagerId(stateRef.current.villagers[0]?.id ?? null);
    setUiTick((t) => t + 1);
  };

  const state = stateRef.current;
  const selectedVillager = state.villagers.find((v) => v.id === selectedVillagerId) ?? null;

  return (
    <div className="h-screen w-screen flex flex-col bg-stone-950 text-stone-100 overflow-hidden">
      <TopBar
        state={state}
        speed={speed}
        setSpeed={setSpeed}
        sandboxMode={sandboxMode}
        setSandboxMode={setSandboxMode}
        onOpenReplay={() => setShowReplay(true)}
        onNewWorld={handleNewWorld}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <LeftToolbar
          activeTool={activeTool}
          setActiveTool={setActiveTool}
          sandboxMode={sandboxMode}
          onSandboxEvent={handleSandboxEvent}
        />

        {/* Center Canvas Viewport */}
        <main className="flex-1 bg-stone-950 flex items-center justify-center p-3 overflow-auto relative">
          <div className="border border-stone-800 rounded-lg overflow-hidden shadow-2xl bg-black">
            <canvas
              ref={canvasRef}
              width={state.width * TILE_SIZE}
              height={state.height * TILE_SIZE}
              onClick={handleCanvasClick}
              onMouseMove={(e) => {
                const c = getTileCoords(e);
                setHoverTile(c ? { x: c.x, y: c.y } : null);
              }}
              onMouseLeave={() => setHoverTile(null)}
              className="max-w-full max-h-[calc(100vh-5rem)] w-auto h-auto block cursor-crosshair"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>

          <div className="absolute bottom-4 left-4 bg-stone-900/90 border border-stone-800 rounded px-2.5 py-1 text-[11px] text-stone-400 pointer-events-none">
            Tool: <strong className="text-amber-300 capitalize">{activeTool}</strong> · Click a villager to inspect Worldview, Keepsake & Rumors
          </div>
        </main>

        {selectedVillager && (
          <VillagerInspector
            villager={selectedVillager}
            state={state}
            onAssignJob={handleAssignJob}
            onSelectVillager={setSelectedVillagerId}
            onClose={() => setSelectedVillagerId(null)}
          />
        )}

        <SocietyPanel
          state={state}
          selectedVillagerId={selectedVillagerId}
          onSelectVillager={setSelectedVillagerId}
          onAssignJob={handleAssignJob}
          onToggleLaw={handleToggleLaw}
        />
      </div>

      {showReplay && <ReplayModal state={state} onClose={() => setShowReplay(false)} />}
    </div>
  );
}
