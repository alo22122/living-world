import { useEffect, useRef, useState } from 'react';
import { ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';
import { generateWorld } from './engine/worldGen';
import {
  applyToolRect,
  applyVictoryChoice,
  assignVillagerJob,
  foundVassalTown,
  marchArmy,
  raiseArmySquad,
  resolveSiege,
  startPlot,
  tickWorld,
  toggleVillageLaw,
  triggerSandboxEvent,
  updateVassalSettings,
  updateVillagerSchedule,
} from './engine/simulation';
import { renderEmpireMap, renderWorld, TILE_SIZE } from './engine/renderer';
import { saveToSlot } from './engine/storage';
import { soundEngine } from './engine/audio';
import { JobType, LawType, PlotType, ScenarioId, ScheduleActivity, TownMandate, WorldState } from './types/world';
import { TopBar } from './components/TopBar';
import { ActiveTool, LeftToolbar } from './components/LeftToolbar';
import { VillagerInspector } from './components/VillagerInspector';
import { SocietyPanel } from './components/SocietyPanel';
import { EmpirePanel } from './components/EmpirePanel';
import { ChronicleSuiteModal } from './components/ChronicleSuiteModal';
import { SaveLoadModal } from './components/SaveLoadModal';
import { ScheduleModal } from './components/ScheduleModal';
import { NewWorldModal } from './components/NewWorldModal';

export default function App() {
  const stateRef = useRef<WorldState>(generateWorld('OAK-7742', 'wanderers'));
  const lastAutoSavedDay = useRef(1);
  const [, setUiTick] = useState(0);
  const [viewMode, setViewMode] = useState<'settlement' | 'empire'>('settlement');
  const [speed, setSpeed] = useState<0 | 1 | 2 | 4>(1);
  const [sandboxMode, setSandboxMode] = useState(false);
  const [muted, setMuted] = useState(false);
  const [activeTool, setActiveTool] = useState<ActiveTool>('select');
  const [selectedVillagerId, setSelectedVillagerId] = useState<string | null>(
    stateRef.current.villagers[0]?.id ?? null
  );
  const [hoverTile, setHoverTile] = useState<{ x: number; y: number } | null>(null);
  const [dragRect, setDragRect] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const isPanningRef = useRef(false);
  const panStartRef = useRef({ x: 0, y: 0 });

  const [showReplay, setShowReplay] = useState(false);
  const [showSaves, setShowSaves] = useState(false);
  const [showSchedule, setShowSchedule] = useState(false);
  const [showNewWorld, setShowNewWorld] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const empireCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderTickRef = useRef(0);

  // Simulation loop + Dawn Auto-Save
  useEffect(() => {
    if (speed === 0 || showReplay || showSaves || showSchedule || showNewWorld) return;
    const ms = speed === 4 ? 50 : speed === 2 ? 100 : 200;
    const id = setInterval(() => {
      tickWorld(stateRef.current);
      if (stateRef.current.day > lastAutoSavedDay.current) {
        lastAutoSavedDay.current = stateRef.current.day;
        saveToSlot('autosave', 'Dawn Auto-Save', stateRef.current).catch(() => {});
      }
      setUiTick((t) => t + 1);
    }, ms);
    return () => clearInterval(id);
  }, [speed, showReplay, showSaves, showSchedule, showNewWorld]);

  // Animation / Render loop
  useEffect(() => {
    let rafId = 0;
    const draw = () => {
      renderTickRef.current += 1;
      if (viewMode === 'settlement') {
        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            renderWorld(ctx, stateRef.current, selectedVillagerId, hoverTile, renderTickRef.current, dragRect);
          }
        }
      } else {
        const empCanvas = empireCanvasRef.current;
        if (empCanvas) {
          const ctx = empCanvas.getContext('2d');
          if (ctx) renderEmpireMap(ctx, stateRef.current, renderTickRef.current);
        }
      }
      rafId = requestAnimationFrame(draw);
    };
    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [viewMode, selectedVillagerId, hoverTile, dragRect]);

  const getTileCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const px = (e.clientX - rect.left) * scaleX;
    const py = (e.clientY - rect.top) * scaleY;
    return {
      x: Math.max(0, Math.min(stateRef.current.width - 1, Math.floor(px / TILE_SIZE))),
      y: Math.max(0, Math.min(stateRef.current.height - 1, Math.floor(py / TILE_SIZE))),
      exactX: px / TILE_SIZE,
      exactY: py / TILE_SIZE,
    };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (e.button === 1 || e.button === 2 || (e.button === 0 && e.altKey)) {
      e.preventDefault();
      isPanningRef.current = true;
      panStartRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
      return;
    }

    if (e.button !== 0) return;
    const coords = getTileCoords(e);
    if (!coords) return;

    if (activeTool === 'select') {
      const clicked = stateRef.current.villagers.find(
        (v) => v.alive && Math.hypot(v.x + 0.5 - coords.exactX, v.y + 0.5 - coords.exactY) < 0.95
      );
      if (clicked) {
        setSelectedVillagerId(clicked.id);
      } else {
        isPanningRef.current = true;
        panStartRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
      }
      return;
    }

    setDragRect({ x1: coords.x, y1: coords.y, x2: coords.x, y2: coords.y });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isPanningRef.current) {
      setPan({ x: e.clientX - panStartRef.current.x, y: e.clientY - panStartRef.current.y });
      return;
    }
    const c = getTileCoords(e);
    setHoverTile(c ? { x: c.x, y: c.y } : null);
    if (dragRect && c) {
      setDragRect({ ...dragRect, x2: c.x, y2: c.y });
    }
  };

  const handleMouseUp = () => {
    if (isPanningRef.current) {
      isPanningRef.current = false;
      return;
    }
    if (dragRect && activeTool !== 'select') {
      applyToolRect(stateRef.current, dragRect.x1, dragRect.y1, dragRect.x2, dragRect.y2, activeTool);
      setDragRect(null);
      setUiTick((t) => t + 1);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.15 : -0.15;
    setZoom((z) => Math.max(0.6, Math.min(3.0, Number((z + delta).toFixed(2)))));
  };

  const handleStartNewWorld = (seed: string, scenario: ScenarioId) => {
    stateRef.current = generateWorld(seed, scenario);
    lastAutoSavedDay.current = 1;
    setSelectedVillagerId(stateRef.current.villagers[0]?.id ?? null);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setShowNewWorld(false);
    setUiTick((t) => t + 1);
  };

  const handleLoadState = (loaded: WorldState) => {
    stateRef.current = loaded;
    lastAutoSavedDay.current = loaded.day;
    setSelectedVillagerId(loaded.villagers[0]?.id ?? null);
    setUiTick((t) => t + 1);
  };

  const state = stateRef.current;
  const selectedVillager = state.villagers.find((v) => v.id === selectedVillagerId) ?? null;

  return (
    <div className="h-screen w-screen flex flex-col bg-stone-950 text-stone-100 overflow-hidden">
      <TopBar
        state={state}
        viewMode={viewMode}
        setViewMode={setViewMode}
        speed={speed}
        setSpeed={setSpeed}
        sandboxMode={sandboxMode}
        setSandboxMode={setSandboxMode}
        muted={muted}
        onToggleMute={() => {
          soundEngine.muted = !muted;
          setMuted(!muted);
        }}
        onOpenSchedule={() => setShowSchedule(true)}
        onOpenSaves={() => setShowSaves(true)}
        onOpenReplay={() => setShowReplay(true)}
        onOpenNewWorld={() => setShowNewWorld(true)}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        {viewMode === 'settlement' ? (
          <>
            <LeftToolbar
              activeTool={activeTool}
              setActiveTool={setActiveTool}
              sandboxMode={sandboxMode}
              onSandboxEvent={(ev) => {
                triggerSandboxEvent(state, ev);
                setUiTick((t) => t + 1);
              }}
            />

            <main
              onWheel={handleWheel}
              onContextMenu={(e) => e.preventDefault()}
              className="flex-1 bg-stone-950 flex items-center justify-center p-3 overflow-hidden relative"
            >
              <div
                className="border border-stone-800 rounded-lg overflow-hidden shadow-2xl bg-black transition-transform duration-75"
                style={{
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                  transformOrigin: 'center center',
                }}
              >
                <canvas
                  ref={canvasRef}
                  width={state.width * TILE_SIZE}
                  height={state.height * TILE_SIZE}
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUp}
                  onMouseLeave={() => {
                    setHoverTile(null);
                    isPanningRef.current = false;
                  }}
                  className="max-w-full max-h-[calc(100vh-5rem)] w-auto h-auto block cursor-crosshair"
                  style={{ imageRendering: 'pixelated' }}
                />
              </div>

              <div className="absolute bottom-4 left-4 bg-stone-900/90 border border-stone-800 rounded px-2.5 py-1 text-[11px] text-stone-400 pointer-events-none">
                Seed: <strong className="text-amber-300 font-mono">{state.seed}</strong> · Tool:{' '}
                <strong className="text-amber-300 capitalize">{activeTool}</strong> · Drag box to order · Scroll to zoom
              </div>

              <div className="absolute bottom-4 right-4 flex items-center gap-1 bg-stone-900/95 border border-stone-800 rounded-md p-1 text-xs shadow-lg">
                <button
                  onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.25).toFixed(2))))}
                  className="p-1.5 rounded hover:bg-stone-800 text-stone-300"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="px-1.5 font-mono text-[11px] text-stone-300 min-w-[3rem] text-center">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  onClick={() => setZoom((z) => Math.min(3.0, Number((z + 0.25).toFixed(2))))}
                  className="p-1.5 rounded hover:bg-stone-800 text-stone-300"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => {
                    setZoom(1);
                    setPan({ x: 0, y: 0 });
                  }}
                  className="p-1.5 rounded hover:bg-stone-800 text-stone-300"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </main>

            {selectedVillager && (
              <VillagerInspector
                villager={selectedVillager}
                state={state}
                onAssignJob={(id: string, job: JobType) => {
                  assignVillagerJob(state, id, job);
                  setUiTick((t) => t + 1);
                }}
                onSelectVillager={setSelectedVillagerId}
                onClose={() => setSelectedVillagerId(null)}
              />
            )}

            <SocietyPanel
              state={state}
              selectedVillagerId={selectedVillagerId}
              onSelectVillager={setSelectedVillagerId}
              onAssignJob={(id: string, job: JobType) => {
                assignVillagerJob(state, id, job);
                setUiTick((t) => t + 1);
              }}
              onToggleLaw={(law: LawType) => {
                toggleVillageLaw(state, law);
                setUiTick((t) => t + 1);
              }}
            />
          </>
        ) : (
          <>
            <main className="flex-1 bg-stone-950 flex items-center justify-center p-4 overflow-hidden relative">
              <div className="border border-stone-700 rounded-xl overflow-hidden shadow-2xl w-full h-full max-w-4xl max-h-[82vh]">
                <canvas
                  ref={empireCanvasRef}
                  width={900}
                  height={620}
                  onClick={() => setViewMode('settlement')}
                  className="w-full h-full object-contain cursor-pointer block"
                />
              </div>
              <div className="absolute bottom-6 left-6 bg-stone-900/90 border border-stone-800 rounded px-3 py-1.5 text-xs text-stone-300 pointer-events-none">
                Empire Atlas · Click map to zoom back into {state.villageName}
              </div>
            </main>

            <EmpirePanel
              state={state}
              onFoundVassal={(name, govId) => {
                foundVassalTown(state, name, govId);
                setUiTick((t) => t + 1);
              }}
              onUpdateVassal={(id, mandate: TownMandate, tribute) => {
                updateVassalSettings(state, id, mandate, tribute);
                setUiTick((t) => t + 1);
              }}
              onRaiseArmy={(name) => {
                raiseArmySquad(state, name);
                setUiTick((t) => t + 1);
              }}
              onMarchArmy={(armyId, targetId) => {
                marchArmy(state, armyId, targetId);
                setUiTick((t) => t + 1);
              }}
              onResolveSiege={(armyId, mode) => {
                resolveSiege(state, armyId, mode);
                if (mode === 'live') setViewMode('settlement');
                setUiTick((t) => t + 1);
              }}
              onVictoryChoice={(choice) => {
                applyVictoryChoice(state, choice);
                setUiTick((t) => t + 1);
              }}
              onStartPlot={(type: PlotType, targetId) => {
                startPlot(state, type, targetId);
                setUiTick((t) => t + 1);
              }}
            />
          </>
        )}
      </div>

      {showReplay && <ChronicleSuiteModal state={state} onClose={() => setShowReplay(false)} />}
      {showSaves && <SaveLoadModal state={state} onLoadState={handleLoadState} onClose={() => setShowSaves(false)} />}
      {showSchedule && (
        <ScheduleModal
          state={state}
          onUpdateSchedule={(vid, hr, act: ScheduleActivity) => {
            updateVillagerSchedule(state, vid, hr, act);
            setUiTick((t) => t + 1);
          }}
          onClose={() => setShowSchedule(false)}
        />
      )}
      {showNewWorld && <NewWorldModal onStart={handleStartNewWorld} onClose={() => setShowNewWorld(false)} />}
    </div>
  );
}
