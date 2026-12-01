import {
  ReplayFrame,
  SeasonType,
  StructureType,
  TileType,
  TimeOfDay,
  Villager,
  WeatherType,
  WorldState,
} from '../types/world';

export const TILE_SIZE = 24;

function getSeasonPalette(season: SeasonType) {
  if (season === 'Winter') {
    return {
      grassA: '#cbd5e1',
      grassB: '#e2e8f0',
      grassDetail: '#94a3b8',
      fertile: '#94a3b8',
      canopyA: '#475569',
      canopyB: '#64748b',
      canopyC: '#f1f5f9',
      water: '#1e3a8a',
      waterWave: '#93c5fd',
    };
  }
  if (season === 'Autumn') {
    return {
      grassA: '#4d5e24',
      grassB: '#576828',
      grassDetail: '#787132',
      fertile: '#5c5323',
      canopyA: '#9a3412',
      canopyB: '#d97706',
      canopyC: '#f59e0b',
      water: '#1d4ed8',
      waterWave: '#60a5fa',
    };
  }
  if (season === 'Spring') {
    return {
      grassA: '#3f6212',
      grassB: '#4d7c0f',
      grassDetail: '#65a30d',
      fertile: '#365314',
      canopyA: '#15803d',
      canopyB: '#22c55e',
      canopyC: '#f9a8d4', // Spring blossoms!
      water: '#1d4ed8',
      waterWave: '#60a5fa',
    };
  }
  // Summer
  return {
    grassA: '#365314',
    grassB: '#3b5b16',
    grassDetail: '#4d7c0f',
    fertile: '#2e4c10',
    canopyA: '#14532d',
    canopyB: '#166534',
    canopyC: '#22c55e',
    water: '#1d4ed8',
    waterWave: '#3b82f6',
  };
}

function drawPixelTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  type: TileType,
  resourceAmount: number,
  cropGrowth: number,
  season: SeasonType,
  tick: number,
  isLandmark: boolean
) {
  const px = x * TILE_SIZE;
  const py = y * TILE_SIZE;
  const pal = getSeasonPalette(season);

  if (type === 'water') {
    ctx.fillStyle = pal.water;
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = pal.waterWave;
    const wave = ((tick + x * 3 + y * 5) % 24) < 12 ? 3 : 9;
    ctx.fillRect(px + wave, py + 7, 7, 2);
    ctx.fillRect(px + ((wave + 7) % 16), py + 15, 6, 2);
    return;
  }

  if (type === 'sand') {
    ctx.fillStyle = season === 'Winter' ? '#cbd5e1' : '#d6b88d';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = season === 'Winter' ? '#94a3b8' : '#c4a274';
    ctx.fillRect(px + 5, py + 8, 3, 2);
    ctx.fillRect(px + 15, py + 17, 2, 2);
    return;
  }

  if (type === 'fertile' || type === 'crop') {
    ctx.fillStyle = pal.fertile;
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#3f2e18';
    ctx.fillRect(px + 3, py + 5, 18, 2);
    ctx.fillRect(px + 3, py + 11, 18, 2);
    ctx.fillRect(px + 3, py + 17, 18, 2);

    if (type === 'crop') {
      const h = Math.max(2, Math.round((cropGrowth / 100) * 8));
      ctx.fillStyle = cropGrowth >= 100 ? '#facc15' : '#84cc16';
      for (let gx = 4; gx < 20; gx += 5) {
        ctx.fillRect(px + gx, py + 10 - h, 2, h);
        ctx.fillRect(px + gx + 1, py + 18 - h, 2, h);
      }
    }
    return;
  }

  // Grass
  ctx.fillStyle = (x + y) % 2 === 0 ? pal.grassA : pal.grassB;
  ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
  if ((x * 7 + y * 13) % 3 === 0) {
    ctx.fillStyle = pal.grassDetail;
    ctx.fillRect(px + 5, py + 16, 2, 3);
    ctx.fillRect(px + 16, py + 6, 2, 3);
  }

  if (type === 'forest' && resourceAmount > 0) {
    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(px + 5, py + 19, 14, 3);
    // Trunk
    ctx.fillStyle = '#57361a';
    ctx.fillRect(px + 10, py + 13, 4, 8);
    // Layered canopy
    ctx.fillStyle = isLandmark ? '#b45309' : pal.canopyA;
    ctx.fillRect(px + 4, py + 4, 16, 11);
    ctx.fillStyle = isLandmark ? '#d97706' : pal.canopyB;
    ctx.fillRect(px + 6, py + 2, 12, 9);
    ctx.fillStyle = isLandmark ? '#fbbf24' : pal.canopyC;
    ctx.fillRect(px + 8, py + 4, 6, 4);
  } else if (type === 'berries') {
    ctx.fillStyle = pal.canopyA;
    ctx.fillRect(px + 5, py + 8, 14, 10);
    ctx.fillStyle = pal.canopyB;
    ctx.fillRect(px + 7, py + 6, 10, 8);
    if (resourceAmount > 0) {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(px + 8, py + 9, 3, 3);
      ctx.fillRect(px + 14, py + 11, 3, 3);
      ctx.fillRect(px + 10, py + 13, 2, 2);
    }
  } else if (type === 'stone' && resourceAmount > 0) {
    ctx.fillStyle = '#44403c';
    ctx.fillRect(px + 5, py + 9, 14, 10);
    ctx.fillStyle = '#78716c';
    ctx.fillRect(px + 7, py + 7, 10, 8);
    if (isLandmark) {
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(px + 10, py + 9, 4, 4);
    }
  }
}

function drawStructure(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  type: StructureType,
  built: boolean,
  tick: number
) {
  const px = x * TILE_SIZE;
  const py = y * TILE_SIZE;

  if (!built) {
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.25)';
    ctx.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    return;
  }

  if (type === 'bridge') {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(px, py + 3, TILE_SIZE, TILE_SIZE - 6);
    ctx.fillStyle = '#92400e';
    for (let i = 2; i < TILE_SIZE; i += 5) {
      ctx.fillRect(px + i, py + 4, 3, TILE_SIZE - 8);
    }
    return;
  }

  if (type === 'stockpile') {
    ctx.fillStyle = 'rgba(120, 53, 15, 0.35)';
    ctx.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    ctx.fillStyle = '#a16207';
    ctx.fillRect(px + 5, py + 10, 6, 6);
    ctx.fillRect(px + 13, py + 12, 6, 6);
    return;
  }

  if (type === 'grave') {
    ctx.fillStyle = '#78716c';
    ctx.fillRect(px + 9, py + 7, 6, 11);
    ctx.fillStyle = '#a8a29e';
    ctx.fillRect(px + 8, py + 16, 8, 3);
    return;
  }

  if (type === 'campfire') {
    ctx.fillStyle = '#57534e';
    ctx.fillRect(px + 6, py + 14, 12, 5);
    const flicker = tick % 10 < 5 ? 0 : 2;
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(px + 8, py + 7 + flicker, 8, 8 - flicker);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(px + 10, py + 9 + flicker, 4, 5 - flicker);
    // Smoke particle
    const smokeY = py + 3 - ((tick % 18) * 0.4);
    ctx.fillStyle = 'rgba(214, 211, 209, 0.45)';
    ctx.fillRect(px + 11, smokeY, 3, 3);
    return;
  }

  if (type === 'hut') {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(px + 3, py + 20, 18, 3);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(px + 3, py + 10, 18, 11);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(px + 2, py + 4, 20, 6);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(px + 10, py + 14, 4, 7);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(px + 5, py + 12, 3, 3);
  } else if (type === 'stone_house') {
    ctx.fillStyle = '#57534e';
    ctx.fillRect(px + 3, py + 9, 18, 12);
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(px + 2, py + 3, 20, 6);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(px + 5, py + 12, 4, 4);
    ctx.fillRect(px + 14, py + 12, 4, 4);
  } else if (type === 'granary') {
    ctx.fillStyle = '#a16207';
    ctx.fillRect(px + 4, py + 8, 16, 13);
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(px + 2, py + 4, 20, 5);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(px + 9, py + 13, 6, 8);
  } else if (type === 'workshop') {
    ctx.fillStyle = '#57534e';
    ctx.fillRect(px + 3, py + 9, 18, 12);
    ctx.fillStyle = '#292524';
    ctx.fillRect(px + 8, py + 13, 8, 5);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(px + 5, py + 5, 5, 4);
  } else if (type === 'infirmary') {
    ctx.fillStyle = '#e7e5e4';
    ctx.fillRect(px + 3, py + 9, 18, 12);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(px + 10, py + 11, 4, 8);
    ctx.fillRect(px + 8, py + 13, 8, 4);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(px + 2, py + 4, 20, 5);
  } else if (type === 'tavern') {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(px + 2, py + 8, 20, 14);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(px + 1, py + 3, 22, 6);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(px + 5, py + 11, 4, 4);
    ctx.fillRect(px + 15, py + 11, 4, 4);
  } else if (type === 'shrine') {
    ctx.fillStyle = '#a8a29e';
    ctx.fillRect(px + 6, py + 14, 12, 7);
    ctx.fillStyle = '#d6d3d1';
    ctx.fillRect(px + 9, py + 5, 6, 10);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(px + 10, py + 7, 4, 4);
  } else if (type === 'watchtower') {
    ctx.fillStyle = '#57534e';
    ctx.fillRect(px + 6, py + 6, 12, 16);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(px + 4, py + 3, 16, 5);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(px + 10, py + 9, 4, 4);
  } else if (type === 'palisade') {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(px + 3, py + 3, 4, 18);
    ctx.fillRect(px + 10, py + 2, 4, 19);
    ctx.fillRect(px + 17, py + 3, 4, 18);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(px + 2, py + 11, 20, 3);
  }
}

function drawVillagerSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tunicColor: string,
  skin: string,
  hairColor: string,
  hairStyle: Villager['appearance']['hairStyle'],
  cliqueColor: string | null,
  isElder: boolean,
  isSelected: boolean,
  name: string,
  thoughtBubble: string | null,
  exiled: boolean,
  carryingType: string | null,
  isSoldier: boolean,
  isInjured: boolean,
  tick: number
) {
  const px = Math.round(x * TILE_SIZE);
  const py = Math.round(y * TILE_SIZE);
  const bob = Math.sin(tick * 0.25 + x) > 0 ? 0 : 1;

  if (isSelected) {
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px + 12, py + 14, 11, 0, Math.PI * 2);
    ctx.stroke();
  } else if (cliqueColor) {
    ctx.strokeStyle = cliqueColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(px + 12, py + 19, 7, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(px + 7, py + 20, 10, 3);

  // Body
  ctx.fillStyle = exiled ? '#57534e' : isSoldier ? '#64748b' : tunicColor;
  ctx.fillRect(px + 8, py + 11 + bob, 8, 8);

  // Head
  ctx.fillStyle = skin;
  ctx.fillRect(px + 8, py + 4 + bob, 8, 7);
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(px + 9, py + 7 + bob, 2, 2);
  ctx.fillRect(px + 13, py + 7 + bob, 2, 2);

  if (hairStyle !== 'bald') {
    ctx.fillStyle = hairColor;
    ctx.fillRect(px + 8, py + 2 + bob, 8, 3);
    if (hairStyle === 'long' || hairStyle === 'braid') {
      ctx.fillRect(px + 7, py + 4 + bob, 2, 5);
      ctx.fillRect(px + 15, py + 4 + bob, 2, 5);
    } else if (hairStyle === 'mohawk') {
      ctx.fillRect(px + 10, py + bob, 4, 3);
    }
  }

  if (isSoldier) {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(px + 17, py + 4 + bob, 2, 14);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(px + 5, py + 11 + bob, 3, 6);
  }

  if (carryingType) {
    ctx.fillStyle = carryingType === 'food' ? '#ef4444' : carryingType === 'wood' ? '#78350f' : '#94a3b8';
    ctx.fillRect(px + 15, py + 10 + bob, 5, 5);
  }

  if (isElder) {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(px + 8, py + bob, 8, 2);
  }

  if (isInjured) {
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(px + 16, py + 2, 3, 3);
  }

  ctx.font = 'bold 8px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  const tw = ctx.measureText(name).width + 6;
  ctx.fillRect(px + 12 - tw / 2, py + 22, tw, 10);
  ctx.fillStyle = exiled ? '#fca5a5' : '#f5f5f4';
  ctx.fillText(name, px + 12, py + 29);

  if (thoughtBubble) {
    ctx.fillStyle = '#fafaf9';
    ctx.fillRect(px + 16, py - 7, 16, 10);
    ctx.fillStyle = '#1c1917';
    ctx.fillText(thoughtBubble, px + 24, py + 1);
  }
}

function applyLightingAndWeather(
  ctx: CanvasRenderingContext2D,
  widthPx: number,
  heightPx: number,
  timeOfDay: TimeOfDay,
  weather: WeatherType,
  campfires: { x: number; y: number }[],
  tick: number
) {
  let overlay = 'rgba(0,0,0,0)';
  if (timeOfDay === 'dawn') overlay = 'rgba(251, 146, 60, 0.14)';
  else if (timeOfDay === 'dusk') overlay = 'rgba(217, 119, 6, 0.24)';
  else if (timeOfDay === 'night') overlay = 'rgba(15, 23, 42, 0.56)';

  if (overlay !== 'rgba(0,0,0,0)') {
    ctx.fillStyle = overlay;
    ctx.fillRect(0, 0, widthPx, heightPx);
  }

  if (timeOfDay === 'night' || timeOfDay === 'dusk') {
    for (const cf of campfires) {
      const cx = cf.x * TILE_SIZE + TILE_SIZE / 2;
      const cy = cf.y * TILE_SIZE + TILE_SIZE / 2;
      const grad = ctx.createRadialGradient(cx, cy, 6, cx, cy, TILE_SIZE * 5);
      grad.addColorStop(0, 'rgba(251, 146, 60, 0.38)');
      grad.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(cx - TILE_SIZE * 5, cy - TILE_SIZE * 5, TILE_SIZE * 10, TILE_SIZE * 10);
    }
  }

  if (weather === 'rain' || weather === 'storm') {
    ctx.strokeStyle = 'rgba(147, 197, 253, 0.45)';
    ctx.lineWidth = 1;
    const count = weather === 'storm' ? 120 : 60;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const rx = (i * 97 + tick * 7) % widthPx;
      const ry = (i * 53 + tick * 11) % heightPx;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 10);
    }
    ctx.stroke();
  } else if (weather === 'cold_snap') {
    ctx.fillStyle = 'rgba(241, 245, 249, 0.78)';
    for (let i = 0; i < 80; i++) {
      const sx = (i * 83 + tick * 2) % widthPx;
      const sy = (i * 61 + tick * 3) % heightPx;
      ctx.fillRect(sx, sy, 2, 2);
    }
  }
}

export function renderWorld(
  ctx: CanvasRenderingContext2D,
  state: WorldState,
  selectedVillagerId: string | null,
  hoverTile: { x: number; y: number } | null,
  tick: number,
  dragRect: { x1: number; y1: number; x2: number; y2: number } | null = null
) {
  ctx.imageSmoothingEnabled = false;
  const wPx = state.width * TILE_SIZE;
  const hPx = state.height * TILE_SIZE;
  ctx.clearRect(0, 0, wPx, hPx);

  for (const t of state.tiles) {
    drawPixelTile(ctx, t.x, t.y, t.type, t.resourceAmount, t.cropGrowth, state.season, tick, Boolean(t.landmarkId));
    if (t.designation) {
      ctx.strokeStyle =
        t.designation === 'chop' ? '#f59e0b' : t.designation === 'forage' ? '#4ade80' : t.designation === 'farm' ? '#a3e635' : '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(t.x * TILE_SIZE + 2, t.y * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    }
  }

  ctx.font = 'bold 9px sans-serif';
  ctx.textAlign = 'center';
  for (const lm of state.landmarks) {
    const lx = lm.x * TILE_SIZE + 12;
    const ly = lm.y * TILE_SIZE - 3;
    ctx.fillStyle = 'rgba(28, 25, 23, 0.75)';
    const w = ctx.measureText(lm.name).width + 8;
    ctx.fillRect(lx - w / 2, ly - 9, w, 11);
    ctx.fillStyle = '#fcd34d';
    ctx.fillText(lm.name, lx, ly);
  }

  for (const s of state.structures) {
    drawStructure(ctx, s.x, s.y, s.type, s.built, tick);
  }

  for (const w of state.wildlife) {
    const wx = Math.round(w.x * TILE_SIZE);
    const wy = Math.round(w.y * TILE_SIZE);
    if (w.kind === 'deer') {
      ctx.fillStyle = '#b45309';
      ctx.fillRect(wx + 6, wy + 10, 11, 7);
      ctx.fillRect(wx + 15, wy + 6, 4, 5);
    } else if (w.kind === 'wolf') {
      ctx.fillStyle = '#44403c';
      ctx.fillRect(wx + 6, wy + 10, 12, 6);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(wx + 16, wy + 9, 2, 2);
    } else {
      // Raider
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(wx + 7, wy + 9, 9, 9);
      ctx.fillStyle = '#fca5a5';
      ctx.fillRect(wx + 8, wy + 4, 7, 6);
    }
  }

  for (const v of state.villagers) {
    if (!v.alive) continue;
    const clique = state.cliques.find((c) => c.id === v.cliqueId);
    drawVillagerSprite(
      ctx,
      v.x,
      v.y,
      v.appearance.tunicColor,
      v.appearance.skin,
      v.appearance.hairColor,
      v.appearance.hairStyle,
      clique ? clique.color : null,
      state.elderId === v.id,
      selectedVillagerId === v.id,
      v.name,
      v.thoughtBubble,
      v.exiled,
      v.carrying ? v.carrying.type : null,
      v.job === 'soldier',
      v.injury !== 'none',
      tick
    );
  }

  const campfires = state.structures
    .filter((s) => s.type === 'campfire' && s.built)
    .map((s) => ({ x: s.x, y: s.y }));
  applyLightingAndWeather(ctx, wPx, hPx, state.timeOfDay, state.weather, campfires, tick);

  if (dragRect) {
    const minX = Math.min(dragRect.x1, dragRect.x2);
    const maxX = Math.max(dragRect.x1, dragRect.x2);
    const minY = Math.min(dragRect.y1, dragRect.y2);
    const maxY = Math.max(dragRect.y1, dragRect.y2);
    const rx = minX * TILE_SIZE;
    const ry = minY * TILE_SIZE;
    const rw = (maxX - minX + 1) * TILE_SIZE;
    const rh = (maxY - minY + 1) * TILE_SIZE;
    ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.strokeRect(rx + 1, ry + 1, rw - 2, rh - 2);
  } else if (hoverTile) {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(hoverTile.x * TILE_SIZE + 1, hoverTile.y * TILE_SIZE + 1, TILE_SIZE - 2, TILE_SIZE - 2);
  }
}

export function renderReplayFrame(
  ctx: CanvasRenderingContext2D,
  frame: ReplayFrame,
  width: number,
  height: number,
  tick: number
) {
  ctx.imageSmoothingEnabled = false;
  const wPx = width * TILE_SIZE;
  const hPx = height * TILE_SIZE;
  ctx.clearRect(0, 0, wPx, hPx);

  for (let i = 0; i < frame.tiles.length; i++) {
    const x = i % width;
    const y = Math.floor(i / width);
    const t = frame.tiles[i];
    drawPixelTile(ctx, x, y, t.type, t.resourceAmount, 50, frame.season, tick, false);
  }

  for (const s of frame.structures) {
    drawStructure(ctx, s.x, s.y, s.type, s.built, tick);
  }

  for (const v of frame.villagers) {
    if (!v.alive) continue;
    drawVillagerSprite(
      ctx,
      v.x,
      v.y,
      v.tunicColor,
      '#e5b899',
      '#292524',
      'short',
      v.cliqueColor,
      frame.elderName === v.name,
      false,
      v.name,
      null,
      v.exiled,
      null,
      v.job === 'soldier',
      false,
      tick
    );
  }

  const campfires = frame.structures
    .filter((s) => s.type === 'campfire' && s.built)
    .map((s) => ({ x: s.x, y: s.y }));
  applyLightingAndWeather(ctx, wPx, hPx, frame.timeOfDay, frame.weather, campfires, tick);
}

export function renderEmpireMap(ctx: CanvasRenderingContext2D, state: WorldState, tick: number) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Rich Atlas background
  ctx.fillStyle = state.season === 'Winter' ? '#1e293b' : '#1c2419';
  ctx.fillRect(0, 0, w, h);

  // Subtle cartographic grid
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx < w; gx += 48) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }
  for (let gy = 0; gy < h; gy += 48) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }

  // Trade & supply roads from Capital
  const cap = state.settlements.find((s) => s.kind === 'capital');
  if (cap) {
    for (const s of state.settlements) {
      if (s.id === cap.id) continue;
      if (s.kind === 'vassal' || s.tradePact) {
        ctx.strokeStyle = s.kind === 'vassal' ? 'rgba(16, 185, 129, 0.45)' : 'rgba(251, 191, 36, 0.35)';
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo((cap.x / 100) * w, (cap.y / 100) * h);
        ctx.lineTo((s.x / 100) * w, (s.y / 100) * h);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }

  // Settlements
  for (const s of state.settlements) {
    const sx = (s.x / 100) * w;
    const sy = (s.y / 100) * h;

    // Territory aura
    ctx.fillStyle = s.kind === 'rebel' ? 'rgba(239,68,68,0.16)' : `${s.color}22`;
    ctx.beginPath();
    ctx.arc(sx, sy, s.kind === 'capital' ? 44 : 32, 0, Math.PI * 2);
    ctx.fill();

    // Keep icon
    ctx.fillStyle = s.kind === 'rebel' ? '#ef4444' : s.color;
    ctx.fillRect(sx - 12, sy - 12, 24, 24);
    ctx.strokeStyle = '#fafaf9';
    ctx.lineWidth = 2;
    ctx.strokeRect(sx - 12, sy - 12, 24, 24);

    // Label
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f5f5f4';
    ctx.fillText(`${s.name} (${s.population})`, sx, sy + 28);
    ctx.font = '10px sans-serif';
    ctx.fillStyle = s.kind === 'rebel' ? '#fca5a5' : '#a8a29e';
    ctx.fillText(
      s.kind === 'capital'
        ? `Capital · ${state.realmTier.toUpperCase()}`
        : s.kind === 'vassal'
          ? `Vassal · Loyalty ${Math.round(s.loyalty)}%`
          : s.kind === 'rebel'
            ? `REBEL! Def ${s.defense}`
            : `AI Realm · Rel ${s.relation}`,
      sx,
      sy + 41
    );
  }

  // Marching Armies
  for (const a of state.armies) {
    const ax = (a.x / 100) * w;
    const ay = (a.y / 100) * h + Math.sin(tick * 0.2) * 2;
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(ax, ay - 16, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.stroke();
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde68a';
    ctx.fillText(`⚔ ${a.name} (${a.soldiers})`, ax, ay - 30);
  }
}
