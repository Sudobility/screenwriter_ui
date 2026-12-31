/**
 * The geometry of the beat board (`BeatsBoard`, `BeatBoardCanvas`). Pure:
 * no UI.
 */

export const BEAT_NODE_WIDTH = 184;
export const BEAT_NODE_HEIGHT = 96;
export const BEAT_BOARD_WIDTH = 2200;
export const BEAT_BOARD_HEIGHT = 1500;

export interface BoardPoint {
  x: number;
  y: number;
}

/** The board's top-left corner: where a node with no known position is drawn. */
export const BOARD_ORIGIN: BoardPoint = { x: 0, y: 0 };

/**
 * Every node's position by id, the one being dragged at its live position
 * (it is stored only on release).
 */
export function nodePositions(
  nodes: readonly ({ id: string } & BoardPoint)[],
  live: ({ id: string } & BoardPoint) | null
): Map<string, BoardPoint> {
  return new Map<string, BoardPoint>(
    nodes.map(n => [
      n.id,
      live?.id === n.id ? { x: live.x, y: live.y } : { x: n.x, y: n.y },
    ])
  );
}

/**
 * Where a beat sits: its stored `board` geometry, or a slot of a four-column
 * grid by its index, so a fresh sheet still shows a usable board.
 */
export function beatPosition(
  board: BoardPoint | null | undefined,
  index: number
): BoardPoint {
  return {
    x: board?.x ?? 40 + (index % 4) * (BEAT_NODE_WIDTH + 70),
    y: board?.y ?? 40 + Math.floor(index / 4) * (BEAT_NODE_HEIGHT + 70),
  };
}

/** The `board` value stored for a node moved to `position`. */
export function beatBoardGeometry(position: BoardPoint) {
  return {
    x: Math.round(position.x),
    y: Math.round(position.y),
    w: BEAT_NODE_WIDTH,
    h: BEAT_NODE_HEIGHT,
    z: 1,
  };
}

/** The right connector of a node at `position`: dependencies leave here. */
export function outPort(position: BoardPoint): BoardPoint {
  return {
    x: position.x + BEAT_NODE_WIDTH,
    y: position.y + BEAT_NODE_HEIGHT / 2,
  };
}

/** The left connector of a node at `position`: dependencies arrive here. */
export function inPort(position: BoardPoint): BoardPoint {
  return { x: position.x, y: position.y + BEAT_NODE_HEIGHT / 2 };
}

/** A cubic-bezier path from an out port to an in port: leaves to the right, arrives from the left. */
export function linkPath(a: BoardPoint, b: BoardPoint): string {
  const dx = Math.max(40, Math.abs(b.x - a.x) * 0.5);
  return `M ${a.x} ${a.y} C ${a.x + dx} ${a.y}, ${b.x - dx} ${b.y}, ${b.x} ${b.y}`;
}

/** The node whose box contains a board point, leaving out `exclude`. */
export function beatAt(
  nodes: readonly ({ id: string } & BoardPoint)[],
  point: BoardPoint,
  exclude?: string
): string | null {
  for (const node of nodes) {
    if (node.id === exclude) continue;
    if (
      point.x >= node.x &&
      point.x <= node.x + BEAT_NODE_WIDTH &&
      point.y >= node.y &&
      point.y <= node.y + BEAT_NODE_HEIGHT
    ) {
      return node.id;
    }
  }
  return null;
}
