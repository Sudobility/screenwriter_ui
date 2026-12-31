import {
  createContext,
  useContext,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { UI_PLATFORM } from '@sudobility/ui';
import {
  Box,
  DragSurface,
  Pressable,
  ScrollArea,
  Svg,
  SvgDefs,
  SvgG,
  SvgMarker,
  SvgPath,
  cn,
  type DragPoint,
  type ElementHandle,
  type ElementKeyEvent,
} from '@sudobility/ui/components';
import {
  BEAT_BOARD_HEIGHT,
  BEAT_BOARD_WIDTH,
  beatAt,
  inPort,
  linkPath,
  nodePositions,
  BOARD_ORIGIN,
  outPort,
  type BoardPoint,
} from './board-geometry';

const WEB = UI_PLATFORM === 'web';

/** Pointer travel (px) below which a press on a node is a click, not a drag (web). */
const CLICK_SLOP = 5;

/** A node of the board: a beat's id and where its top-left corner is. */
export interface BeatsBoardNode {
  id: string;
  x: number;
  y: number;
}

/** A dependency drawn from one node's right connector to another's left. */
export interface BeatsBoardLink {
  id: string;
  from: string;
  to: string;
  /** `arrow`: a line with an arrowhead. `line`: no arrowhead. `dashed`: a dashed line with one. */
  style: 'arrow' | 'line' | 'dashed';
}

/**
 * The surface of the beat board: a board of a fixed size that scrolls both
 * ways, and what a pointer does on it. Its children are one `BeatsLinks` and
 * a `BeatsNode` per node; what is inside a node (texts, the inline editor,
 * the connectors' look) comes in as children.
 *
 * Written once on the contract (`Box`, `DragSurface`, `Svg*`); the gestures
 * that differ are `UI_PLATFORM` branches, the outcome is the same:
 * - Move a node: drag its body, on both. `onNodeMove` on release.
 * - Open a node: press it without dragging. `onNodeTap`.
 * - Add a dependency: on the web, drag from a node's `BeatsPort` onto
 *   another node. On React Native, where a touch drag would fight the
 *   board's scrolling, tap the port (the node becomes the source), then tap
 *   the target node; tapping the port again, the source node or the bare
 *   board cancels. `onLink`.
 * - Delete / Backspace and Escape typed while the board has focus: the web,
 *   and a React Native desktop keyboard.
 */
export interface BeatsBoardProps {
  /** Every node with its position; node and link drawing read it. */
  nodes: BeatsBoardNode[];
  /** The board's size, in CSS pixels / points. */
  width: number;
  height: number;
  /** The node whose inline editor is open: it is not dragged or tapped. */
  editingId: string | null;
  /** A node was pressed without being dragged. */
  onNodeTap(id: string): void;
  /**
   * A node was dragged to a new position. React Native keeps it at 0 or
   * above; the web does not hold it.
   */
  onNodeMove(id: string, position: { x: number; y: number }): void;
  /** A dependency gesture started on a node's out port. */
  onLinkStart?(from: string): void;
  /** A dependency gesture ended on another node. */
  onLink(from: string, to: string): void;
  /** The bare board was pressed. */
  onBackgroundPress(): void;
  /** Delete or Backspace with the board focused and no editor open. */
  onDeleteKey?(): void;
  /** Escape with the board focused and no editor open. */
  onEscapeKey?(): void;
  /**
   * The toolbar over the board. Web: the first child of the scrolling board
   * itself (give it `sticky top-0`: it stays at the top while the board
   * scrolls down, and a press on it leaves focus on the board). React Native:
   * a fixed row above the scroll views.
   */
  header?: ReactNode;
  /** On the outermost box (the web's scrolling, focusable board). */
  testID?: string;
  /** Classes of the outermost box (its size and background). */
  className?: string;
  children: ReactNode;
}

/** One node's frame, placed at its position (test id `beat-node`). Inside a `BeatsBoard`. */
export interface BeatsNodeProps {
  id: string;
  /** Size in CSS pixels / points; the node grows past `minHeight` with its content. */
  width: number;
  minHeight: number;
  /** The frame's look (border, background, padding); a flex column. */
  className?: string;
  /** Added while a dependency gesture could end on this node. */
  targetClassName?: string;
  /** Added while this node is the source of a dependency gesture (React Native's tap mode). */
  sourceClassName?: string;
  children: ReactNode;
}

/**
 * A node's out connector (test id `beat-port-out`), inside its `BeatsNode`:
 * what starts a dependency (dragged on the web, tapped on React Native).
 */
export interface BeatsPortProps {
  nodeId: string;
  /** Tooltip on the web, accessible name on React Native. */
  label: string;
  /** The connector's look and place; a centred flex row. */
  className?: string;
  /** Added while this node is the source of a dependency gesture. */
  activeClassName?: string;
  children: ReactNode;
}

/**
 * The dependency curves, under the nodes (test ids `beat-link` and, for the
 * hit area, `beat-link-hit`). Pressing a curve selects it. Colours are the
 * theme's on both: muted, the primary colour for the selected one.
 */
export interface BeatsLinksProps {
  links: BeatsBoardLink[];
  selectedId: string | null;
  onSelect(id: string): void;
  /** What pressing a curve does: tooltip on the web, accessible name on React Native. */
  hitLabel: string;
}

interface BoardContextValue {
  /** Every node's position, the dragged one at its live position. */
  positions: ReadonlyMap<string, BoardPoint>;
  editingId: string | null;
  /**
   * The source of the dependency gesture under way. Web: the port being
   * dragged out of, with the pointer's board position. React Native: the
   * node whose port was tapped (the next node tapped is linked from it).
   */
  linkFrom: string | null;
  linkAt: BoardPoint | null;
  /** Web: the node the dragged dependency would land on. */
  hoverTarget: string | null;
  /** The board's own box: a port's drag is measured from its corner. */
  board: RefObject<ElementHandle | null>;
  nodeDragStart(id: string): void;
  nodeDragMove(id: string, p: DragPoint): void;
  nodeDragEnd(id: string, p: DragPoint): void;
  nodeDragCancel(): void;
  linkDragStart(id: string, p: DragPoint): void;
  linkDragMove(p: DragPoint): void;
  linkDragEnd(p: DragPoint): void;
  linkDragCancel(): void;
  tapPort(id: string): void;
  focus(): void;
}

const BoardContext = createContext<BoardContextValue | null>(null);

function useBoard(): BoardContextValue {
  const board = useContext(BoardContext);
  if (!board) throw new Error('Beats board parts must be inside a BeatsBoard');
  return board;
}

export function BeatsBoard({
  nodes,
  width,
  height,
  editingId,
  onNodeTap,
  onNodeMove,
  onLinkStart,
  onLink,
  onBackgroundPress,
  onDeleteKey,
  onEscapeKey,
  header,
  testID,
  className,
  children,
}: BeatsBoardProps) {
  const root = useRef<ElementHandle | null>(null);
  const board = useRef<ElementHandle | null>(null);
  // The node being moved: where it was when the drag started, and whether
  // the pointer has moved since.
  const drag = useRef<({ id: string; moved: boolean } & BoardPoint) | null>(
    null
  );
  // Live position of the node being dragged (stored on release).
  const [live, setLive] = useState<({ id: string } & BoardPoint) | null>(null);
  const [linkFrom, setLinkFrom] = useState<string | null>(null);
  const [linkAt, setLinkAt] = useState<BoardPoint | null>(null);

  const positions = nodePositions(nodes, live);

  /** Where a dragged node is: React Native holds it on the board, the web does not. */
  const dragged = (start: BoardPoint, p: DragPoint): BoardPoint =>
    WEB
      ? { x: start.x + p.dx, y: start.y + p.dy }
      : {
          x: Math.max(0, start.x + p.dx),
          y: Math.max(0, start.y + p.dy),
        };

  /** A node was pressed without being dragged. */
  const tapNode = (id: string) => {
    // React Native's tap mode: the node tapped after a port is the target.
    if (!WEB && linkFrom) {
      if (linkFrom !== id) onLink(linkFrom, id);
      setLinkFrom(null); // tapping the source again cancels
    } else {
      onNodeTap(id);
    }
  };

  const value: BoardContextValue = {
    positions,
    editingId,
    linkFrom,
    linkAt,
    hoverTarget:
      WEB && linkFrom && linkAt ? beatAt(nodes, linkAt, linkFrom) : null,
    board,
    nodeDragStart: id => {
      const at = positions.get(id);
      drag.current = at ? { id, moved: false, x: at.x, y: at.y } : null;
    },
    nodeDragMove: (id, p) => {
      const d = drag.current;
      if (!d || d.id !== id) return;
      d.moved = true;
      setLive({ id, ...dragged(d, p) });
    },
    nodeDragEnd: (id, p) => {
      const d = drag.current;
      if (!d || d.id !== id) return;
      drag.current = null;
      setLive(null);
      // The web tells a click from a drag by how far the pointer ended from
      // where it went down; a touch that moved at all is a drag.
      const tap = WEB ? Math.abs(p.dx) + Math.abs(p.dy) < CLICK_SLOP : !d.moved;
      if (tap) tapNode(id);
      else onNodeMove(id, dragged(d, p));
    },
    nodeDragCancel: () => {
      drag.current = null;
      setLive(null);
    },
    linkDragStart: (id, p) => {
      onLinkStart?.(id);
      setLinkFrom(id);
      setLinkAt({ x: p.x, y: p.y });
    },
    linkDragMove: p => setLinkAt({ x: p.x, y: p.y }),
    linkDragEnd: p => {
      if (linkFrom) {
        const to = beatAt(nodes, p, linkFrom);
        if (to) onLink(linkFrom, to);
      }
      setLinkFrom(null);
      setLinkAt(null);
    },
    linkDragCancel: () => {
      setLinkFrom(null);
      setLinkAt(null);
    },
    tapPort: id => {
      onLinkStart?.(id); // also when the tap cancels
      setLinkFrom(linkFrom === id ? null : id);
    },
    focus: () => root.current?.focus(),
  };

  const onKeyDown = (e: ElementKeyEvent) => {
    if (editingId) return; // typing in the editor is not a board shortcut
    if ((e.key === 'Delete' || e.key === 'Backspace') && onDeleteKey) {
      e.preventDefault();
      onDeleteKey();
    } else if (e.key === 'Escape') {
      onEscapeKey?.();
    }
  };

  const surface = (
    <Box
      handle={board}
      className='relative'
      dynamicStyle={{ width, height }}
      onPressAt={p => {
        // The web: a press on the bare board only (one on a node or a curve
        // bubbles up here too). React Native: a press no node took.
        if (WEB && !p.self) return;
        if (!WEB) setLinkFrom(null);
        onBackgroundPress();
      }}
    >
      <BoardContext.Provider value={value}>{children}</BoardContext.Provider>
    </Box>
  );

  // The web's board is the scrolling, focusable box itself, the toolbar its
  // first child. React Native's is a fixed toolbar over two scroll views,
  // one for each way.
  return (
    <Box
      handle={root}
      tabIndex={0}
      testID={testID}
      className={cn(WEB && 'relative overflow-auto outline-none', className)}
      onKeyDown={onKeyDown}
    >
      {header}
      {WEB ? (
        surface
      ) : (
        <ScrollArea className='flex-1'>
          <ScrollArea direction='horizontal'>{surface}</ScrollArea>
        </ScrollArea>
      )}
    </Box>
  );
}

export function BeatsNode({
  id,
  width,
  minHeight,
  className,
  targetClassName,
  sourceClassName,
  children,
}: BeatsNodeProps) {
  const board = useBoard();
  const position = board.positions.get(id) ?? BOARD_ORIGIN;
  const editing = board.editingId === id;
  const from = board.linkFrom;
  const frame = {
    testID: 'beat-node',
    data: { node: id, 'beat-id': id },
    dynamicStyle: {
      left: position.x,
      top: position.y,
      width,
      minHeight,
    },
    className: cn(
      'absolute flex flex-col',
      WEB && (editing ? 'cursor-default' : 'cursor-grab touch-none'),
      className,
      WEB
        ? board.hoverTarget === id && targetClassName
        : from === id
          ? sourceClassName
          : from && targetClassName
    ),
  };
  // The open editor's fields handle their own pointer: the node is a plain
  // box while it is open.
  return editing ? (
    <Box {...frame}>{children}</Box>
  ) : (
    <DragSurface
      {...frame}
      onDragStart={() => board.nodeDragStart(id)}
      onDragMove={p => board.nodeDragMove(id, p)}
      onDragEnd={p => board.nodeDragEnd(id, p)}
      onDragCancel={board.nodeDragCancel}
    >
      {children}
    </DragSurface>
  );
}

export function BeatsPort({
  nodeId,
  label,
  className,
  activeClassName,
  children,
}: BeatsPortProps) {
  const board = useBoard();
  const classes = cn(
    'flex flex-row items-center justify-center',
    WEB && 'cursor-crosshair',
    className,
    board.linkFrom === nodeId && activeClassName
  );
  // The web drags a dependency out of the port (not a node drag: the drag
  // stops here), measured in the board's own coordinates.
  return WEB ? (
    <DragSurface
      as='span'
      testID='beat-port-out'
      title={label}
      className={classes}
      stopPropagation
      relativeTo={board.board}
      onDragStart={p => board.linkDragStart(nodeId, p)}
      onDragMove={board.linkDragMove}
      onDragEnd={board.linkDragEnd}
      onDragCancel={board.linkDragCancel}
    >
      {children}
    </DragSurface>
  ) : (
    <Pressable
      testID='beat-port-out'
      label={label}
      aria-selected={board.linkFrom === nodeId}
      hitSlop={10}
      onClick={e => {
        e.stopPropagation(); // not a press on the board
        board.tapPort(nodeId);
      }}
      className={classes}
    >
      {children}
    </Pressable>
  );
}

// The curves' colours are the theme's: muted, the primary colour when
// selected, the text colour while one is being dragged out. The web paints
// with the stroke and fill classes; React Native has none, so a shape there
// takes its text colour (`currentColor`).
const LINK = WEB
  ? { className: 'pointer-events-none stroke-muted-foreground' }
  : { className: 'text-muted-foreground', stroke: 'currentColor' };
const LINK_SELECTED = WEB
  ? { className: 'pointer-events-none stroke-primary' }
  : { className: 'text-primary', stroke: 'currentColor' };
const HEAD = WEB
  ? { className: 'fill-muted-foreground' }
  : { className: 'text-muted-foreground', fill: 'currentColor' };
const HEAD_SELECTED = WEB
  ? { className: 'fill-primary' }
  : { className: 'text-primary', fill: 'currentColor' };

export function BeatsLinks({
  links,
  selectedId,
  onSelect,
  hitLabel,
}: BeatsLinksProps) {
  const board = useBoard();
  const at = (id: string) => board.positions.get(id) ?? BOARD_ORIGIN;
  const drawn = links.map(link => ({
    link,
    a: outPort(at(link.from)),
    b: inPort(at(link.to)),
    selected: selectedId === link.id,
  }));
  const preview =
    WEB && board.linkFrom && board.linkAt
      ? linkPath(outPort(at(board.linkFrom)), board.linkAt)
      : null;
  return (
    <>
      <Svg
        className={
          WEB
            ? 'pointer-events-none absolute inset-0 h-full w-full'
            : 'pointer-events-none absolute inset-0'
        }
        // The web's drawing fills the board; React Native's is given its size.
        width={WEB ? undefined : BEAT_BOARD_WIDTH}
        height={WEB ? undefined : BEAT_BOARD_HEIGHT}
      >
        {/* The web's arrowheads are markers, turned to the curve's end. */}
        {WEB ? (
          <SvgDefs>
            <SvgMarker
              id='beat-arrow'
              markerWidth={8}
              markerHeight={8}
              refX={7}
              refY={4}
              orient='auto'
            >
              <SvgPath d='M0,0 L8,4 L0,8 Z' {...HEAD} />
            </SvgMarker>
            <SvgMarker
              id='beat-arrow-sel'
              markerWidth={9}
              markerHeight={9}
              refX={7}
              refY={4.5}
              orient='auto'
            >
              <SvgPath d='M0,0 L9,4.5 L0,9 Z' {...HEAD_SELECTED} />
            </SvgMarker>
          </SvgDefs>
        ) : null}
        {drawn.map(({ link, a, b, selected }) => (
          <SvgG key={link.id}>
            {/* A wide invisible path, so the thin curve is easy to press (web). */}
            {WEB ? (
              <SvgPath
                testID='beat-link-hit'
                data={{ 'link-id': link.id }}
                d={linkPath(a, b)}
                fill='none'
                stroke='transparent'
                strokeWidth={14}
                className='pointer-events-auto cursor-pointer'
                title={hitLabel}
                onClick={e => {
                  e.stopPropagation();
                  onSelect(link.id);
                  board.focus(); // so Delete reaches the board
                }}
              />
            ) : null}
            <SvgPath
              testID='beat-link'
              data={{ 'link-id': link.id, selected: selected || undefined }}
              d={linkPath(a, b)}
              fill='none'
              strokeWidth={selected ? 2.5 : 1.5}
              strokeDasharray={link.style === 'dashed' ? '5,4' : undefined}
              markerEnd={
                !WEB || link.style === 'line'
                  ? undefined
                  : selected
                    ? 'url(#beat-arrow-sel)'
                    : 'url(#beat-arrow)'
              }
              {...(selected ? LINK_SELECTED : LINK)}
            />
            {/*
              React Native draws the head itself: the curve arrives from the
              left, so the head always points right.
            */}
            {!WEB && link.style !== 'line' ? (
              <SvgPath
                testID='beat-link-head'
                d={`M ${b.x - 8} ${b.y - 4} L ${b.x} ${b.y} L ${b.x - 8} ${b.y + 4} Z`}
                {...(selected ? HEAD_SELECTED : HEAD)}
              />
            ) : null}
          </SvgG>
        ))}
        {preview ? (
          <SvgPath
            testID='beat-link-preview'
            d={preview}
            fill='none'
            className='stroke-foreground'
            strokeWidth={1.5}
            strokeDasharray='4,3'
            markerEnd='url(#beat-arrow)'
          />
        ) : null}
      </Svg>
      {/* React Native: touch targets at the middle of each curve (the drawing takes no touches). */}
      {WEB
        ? null
        : drawn.map(({ link, a, b, selected }) => (
            <Pressable
              key={link.id}
              testID='beat-link-hit'
              label={hitLabel}
              aria-selected={selected}
              onClick={e => {
                e.stopPropagation(); // not a press on the board
                onSelect(link.id);
                board.focus(); // so a desktop keyboard's Delete reaches the board
              }}
              dynamicStyle={{
                position: 'absolute',
                left: (a.x + b.x) / 2 - 16,
                top: (a.y + b.y) / 2 - 16,
                width: 32,
                height: 32,
              }}
            />
          ))}
    </>
  );
}
