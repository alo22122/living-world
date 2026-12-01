import {
  ReplayFrame,
  StructureType,
  TileType,
  TimeOfDay,
  Villager,
  WeatherType,
  WorldState,
} from '../types/world';

export const TILE_SIZE = 28;

function drawPixelTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  type: TileType,
  resourceAmount: number,
  tick: number,
  isLandmark: boolean
) {
  const px = x * TILE_SIZE;
  const py = y * TILE_SIZE;

  // Base ground
  if (type === 'water') {
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#3b82f6';
    const wave = ((tick + x * 3 + y * 5) % 24) < 12 ? 4 : 10;
    ctx.fillRect(px + wave, py + 8, 8, 2);
    ctx.fillRect(px + ((wave + 8) % 18), py + 18, 6, 2);
    return;
  }

  if (type === 'sand') {
    ctx.fillStyle = '#d6b88d';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#c4a274';
    ctx.fillRect(px + 6, py + 10, 3, 2);
    ctx.fillRect(px + 18, py + 20, 2, 2);
    return;
  }

  if (type === 'fertile') {
    ctx.fillStyle = '#3f6212';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#4d7c0f';
    ctx.fillRect(px + 4, py + 6, 4, 2);
    ctx.fillRect(px + 16, py + 16, 4, 2);
  } else {
    ctx.fillStyle = (x + y) % 2 === 0 ? '#365314' : '#3a5a16';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#4d7c0f';
    ctx.fillRect(px + 5, py + 20, 2, 3);
    ctx.fillRect(px + 20, py + 8, 2, 3);
  }

  if (type === 'forest' && resourceAmount > 0) {
    // Trunk
    ctx.fillStyle = '#57361a';
    ctx.fillRect(px + 12, py + 15, 4, 10);
    // Canopy
    ctx.fillStyle = isLandmark ? '#d97706' : '#14532d';
    ctx.fillRect(px + 5, py + 5, 18, 12);
    ctx.fillStyle = isLandmark ? '#f59e0b' : '#166534';
    ctx.fillRect(px + 7, py + 3, 14, 10);
    ctx.fillStyle = isLandmark ? '#fbbf24' : '#15803d';
    ctx.fillRect(px + 9, py + 5, 8, 5);
  } else if (type === 'berries') {
    ctx.fillStyle = '#14532d';
    ctx.fillRect(px + 6, py + 9, 16, 12);
    ctx.fillStyle = '#166534';
    ctx.fillRect(px + 8, py + 7, 12, 10);
    if (resourceAmount > 0) {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(px + 9, py + 10, 3, 3);
      ctx.fillRect(px + 16, py + 12, 3, 3);
      ctx.fillRect(px + 12, py + 15, 3, 3);
    }
  } else if (type === 'stone' && resourceAmount > 0) {
    ctx.fillStyle = '#57534e';
    ctx.fillRect(px + 6, py + 10, 16, 12);
    ctx.fillStyle = '#78716c';
    ctx.fillRect(px + 8, py + 8, 11, 10);
    if (isLandmark) {
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(px + 12, py + 11, 4, 4);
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
    ctx.strokeRect(px + 3, py + 3, TILE_SIZE - 6, TILE_SIZE - 6);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.25)';
    ctx.fillRect(px + 3, py + 3, TILE_SIZE - 6, TILE_SIZE - 6);
    return;
  }

  if (type === 'campfire') {
    ctx.fillStyle = '#57534e';
    ctx.fillRect(px + 8, py + 16, 12, 6);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(px + 9, py + 14, 10, 4);
    const flicker = tick % 10 < 5 ? 0 : 2;
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(px + 10, py + 8 + flicker, 8, 8 - flicker);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(px + 12, py + 10 + flicker, 4, 5 - flicker);
  } else if (type === 'hut') {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(px + 4, py + 11, 20, 14);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(px + 2, py + 5, 24, 7);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(px + 12, py + 17, 5, 8);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(px + 6, py + 14, 4, 4);
  } else if (type === 'granary') {
    ctx.fillStyle = '#a16207';
    ctx.fillRect(px + 5, py + 9, 18, 16);
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(px + 3, py + 5, 22, 5);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(px + 11, py + 15, 6, 10);
  } else if (type === 'workshop') {
    ctx.fillStyle = '#57534e';
    ctx.fillRect(px + 4, py + 10, 20, 15);
    ctx.fillStyle = '#292524';
    ctx.fillRect(px + 9, py + 15, 10, 6);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(px + 6, py + 6, 6, 4);
  } else if (type === 'shrine') {
    ctx.fillStyle = '#a8a29e';
    ctx.fillRect(px + 7, py + 16, 14, 8);
    ctx.fillStyle = '#d6d3d1';
    ctx.fillRect(px + 10, py + 6, 8, 11);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(px + 12, py + 8, 4, 4);
  } else if (type === 'palisade') {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(px + 4, py + 4, 5, 20);
    ctx.fillRect(px + 11, py + 3, 6, 21);
    ctx.fillRect(px + 19, py + 4, 5, 20);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(px + 3, py + 13, 22, 3);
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
  tick: number
) {
  const px = Math.round(x * TILE_SIZE);
  const py = Math.round(y * TILE_SIZE);
  const bob = Math.sin(tick * 0.25 + x) > 0 ? 0 : 1;

  if (isSelected) {
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px + 14, py + 16, 13, 0, Math.PI * 2);
    ctx.stroke();
  } else if (cliqueColor) {
    ctx.strokeStyle = cliqueColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(px + 14, py + 22, 8, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(px + 9, py + 23, 10, 3);

  // Body / Tunic
  ctx.fillStyle = exiled ? '#57534e' : tunicColor;
  ctx.fillRect(px + 9, py + 13 + bob, 10, 9);

  // Head
  ctx.fillStyle = skin;
  ctx.fillRect(px + 10, py + 5 + bob, 8, 8);

  // Eyes
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(px + 11, py + 8 + bob, 2, 2);
  ctx.fillRect(px + 15, py + 8 + bob, 2, 2);

  // Hair
  if (hairStyle !== 'bald') {
    ctx.fillStyle = hairColor;
    ctx.fillRect(px + 9, py + 3 + bob, 10, 3);
    if (hairStyle === 'long' || hairStyle === 'braid') {
      ctx.fillRect(px + 9, py + 5 + bob, 2, 6);
      ctx.fillRect(px + 17, py + 5 + bob, 2, 6);
    } else if (hairStyle === 'mohawk') {
      ctx.fillRect(px + 12, py + 1 + bob, 4, 3);
    }
  }

  // Elder Crown
  if (isElder) {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(px + 10, py + 1 + bob, 8, 2);
    ctx.fillRect(px + 10, py + bob, 2, 2);
    ctx.fillRect(px + 13, py + bob, 2, 2);
    ctx.fillRect(px + 16, py + bob, 2, 2);
  }

  // Name tag
  ctx.font = 'bold 9px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  const tw = ctx.measureText(name).width + 6;
  ctx.fillRect(px + 14 - tw / 2, py + 26, tw, 11);
  ctx.fillStyle = exiled ? '#fca5a5' : '#f5f5f4';
  ctx.fillText(name, px + 14, py + 34);

  // Thought bubble
  if (thoughtBubble) {
    ctx.fillStyle = '#fafaf9';
    ctx.fillRect(px + 18, py - 8, 18, 12);
    ctx.fillStyle = '#1c1917';
    ctx.font = 'bold 9px sans-serif';
    ctx.fillText(thoughtBubble, px + 27, py + 1);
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

  // Warm radial glow around campfires at dusk/night
  if (timeOfDay === 'night' || timeOfDay === 'dusk') {
    for (const cf of campfires) {
      const cx = cf.x * TILE_SIZE + TILE_SIZE / 2;
      const cy = cf.y * TILE_SIZE + TILE_SIZE / 2;
      const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, TILE_SIZE * 4.5);
      grad.addColorStop(0, 'rgba(251, 146, 60, 0.35)');
      grad.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(cx - TILE_SIZE * 4.5, cy - TILE_SIZE * 4.5, TILE_SIZE * 9, TILE_SIZE * 9);
    }
  }

  // Weather particles
  if (weather === 'rain' || weather === 'storm') {
    ctx.strokeStyle = 'rgba(147, 197, 253, 0.45)';
    ctx.lineWidth = 1;
    const count = weather === 'storm' ? 90 : 45;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const rx = ((i * 97 + tick * 7) % widthPx);
      const ry = ((i * 53 + tick * 11) % heightPx);
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 10);
    }
    ctx.stroke();
  } else if (weather === 'cold_snap') {
    ctx.fillStyle = 'rgba(241, 245, 249, 0.75)';
    for (let i = 0; i < 60; i++) {
      const sx = ((i * 83 + tick * 2) % widthPx);
      const sy = ((i * 61 + tick * 3) % heightPx);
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

  // 1. Tiles
  for (const t of state.tiles) {
    drawPixelTile(ctx, t.x, t.y, t.type, t.resourceAmount, tick, Boolean(t.landmarkId));
    if (t.designation) {
      ctx.strokeStyle =
        t.designation === 'chop' ? '#f59e0b' : t.designation === 'forage' ? '#4ade80' : '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(t.x * TILE_SIZE + 2, t.y * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    }
  }

  // 2. Landmark Labels
  ctx.font = 'bold 9px sans-serif';
  ctx.textAlign = 'center';
  for (const lm of state.landmarks) {
    const lx = lm.x * TILE_SIZE + 14;
    const ly = lm.y * TILE_SIZE - 3;
    ctx.fillStyle = 'rgba(28, 25, 23, 0.75)';
    const w = ctx.measureText(lm.name).width + 8;
    ctx.fillRect(lx - w / 2, ly - 9, w, 11);
    ctx.fillStyle = '#fcd34d';
    ctx.fillText(lm.name, lx, ly);
  }

  // 3. Structures
  for (const s of state.structures) {
    drawStructure(ctx, s.x, s.y, s.type, s.built, tick);
  }

  // 4. Wildlife
  for (const w of state.wildlife) {
    const wx = Math.round(w.x * TILE_SIZE);
    const wy = Math.round(w.y * TILE_SIZE);
    if (w.kind === 'deer') {
      ctx.fillStyle = '#b45309';
      ctx.fillRect(wx + 8, wy + 12, 12, 8);
      ctx.fillRect(wx + 17, wy + 7, 5, 6);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(wx + 8, wy + 15, 3, 3);
    } else {
      ctx.fillStyle = '#44403c';
      ctx.fillRect(wx + 7, wy + 12, 13, 7);
      ctx.fillRect(wx + 17, wy + 9, 6, 5);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(wx + 20, wy + 10, 2, 2);
    }
  }

  // 5. Villagers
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
      tick
    );
  }

  // 6. Lighting & Weather
  const campfires = state.structures
    .filter((s) => s.type === 'campfire' && s.built)
    .map((s) => ({ x: s.x, y: s.y }));
  applyLightingAndWeather(ctx, wPx, hPx, state.timeOfDay, state.weather, campfires, tick);

  // 7. Drag-to-Square Selection Preview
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
    // 8. Hover Cursor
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
    drawPixelTile(ctx, x, y, t.type, t.resourceAmount, tick, false);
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
      tick
    );
  }

  const campfires = frame.structures
    .filter((s) => s.type === 'campfire' && s.built)
    .map((s) => ({ x: s.x, y: s.y }));
  applyLightingAndWeather(ctx, wPx, hPx, frame.timeOfDay, frame.weather, campfires, tick);
}
