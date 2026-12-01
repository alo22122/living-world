import { WorldState } from '../types/world';

interface Node {
  x: number;
  y: number;
  g: number;
  f: number;
  parent: Node | null;
}

export function isPassable(state: WorldState, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= state.width || y >= state.height) return false;
  const tile = state.tiles[y * state.width + x];
  if (!tile) return false;

  const hasBridge = state.structures.some((s) => s.type === 'bridge' && s.built && s.x === x && s.y === y);
  if (tile.type === 'water' && !tile.landmarkId && !hasBridge) return false;

  const hasWall = state.structures.some((s) => s.type === 'palisade' && s.built && s.x === x && s.y === y);
  if (hasWall) return false;

  return true;
}

export function findPath(
  state: WorldState,
  startX: number,
  startY: number,
  goalX: number,
  goalY: number,
  maxIterations = 450
): { x: number; y: number }[] {
  const sx = Math.max(0, Math.min(state.width - 1, Math.round(startX)));
  const sy = Math.max(0, Math.min(state.height - 1, Math.round(startY)));
  const gx = Math.max(0, Math.min(state.width - 1, Math.round(goalX)));
  const gy = Math.max(0, Math.min(state.height - 1, Math.round(goalY)));

  if (sx === gx && sy === gy) return [];

  const open: Node[] = [{ x: sx, y: sy, g: 0, f: Math.hypot(gx - sx, gy - sy), parent: null }];
  const closed = new Set<number>();
  const bestG = new Map<number, number>();
  bestG.set(sy * state.width + sx, 0);

  const dirs = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, 1.41],
    [-1, 1, 1.41],
    [1, -1, 1.41],
    [-1, -1, 1.41],
  ];

  let iter = 0;
  let closestNode = open[0];

  while (open.length > 0 && iter < maxIterations) {
    iter++;
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestIdx].f) bestIdx = i;
    }
    const curr = open.splice(bestIdx, 1)[0];
    const key = curr.y * state.width + curr.x;

    if (Math.hypot(gx - curr.x, gy - curr.y) < Math.hypot(gx - closestNode.x, gy - closestNode.y)) {
      closestNode = curr;
    }

    if (curr.x === gx && curr.y === gy) {
      return reconstructPath(curr);
    }

    closed.add(key);

    for (const [dx, dy, cost] of dirs) {
      const nx = curr.x + dx;
      const ny = curr.y + dy;
      if (nx < 0 || ny < 0 || nx >= state.width || ny >= state.height) continue;
      const nKey = ny * state.width + nx;
      if (closed.has(nKey)) continue;

      const isGoal = nx === gx && ny === gy;
      if (!isGoal && !isPassable(state, nx, ny)) continue;

      const g = curr.g + cost;
      const prevG = bestG.get(nKey);
      if (prevG !== undefined && g >= prevG) continue;

      bestG.set(nKey, g);
      const h = Math.hypot(gx - nx, gy - ny);
      open.push({ x: nx, y: ny, g, f: g + h, parent: curr });
    }
  }

  return reconstructPath(closestNode);
}

function reconstructPath(node: Node): { x: number; y: number }[] {
  const path: { x: number; y: number }[] = [];
  let curr: Node | null = node;
  while (curr && curr.parent) {
    path.unshift({ x: curr.x, y: curr.y });
    curr = curr.parent;
  }
  return path;
}
