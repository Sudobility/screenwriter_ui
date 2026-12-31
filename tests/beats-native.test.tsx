// The React Native branches of the beat board and the skeleton form
// (`UI_PLATFORM` mocked), over the web side of the contract: a drag is the
// contract's `DragSurface`, driven here with pointer events.
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, within } from '@testing-library/react';
import {
  beatLinks,
  beatsList,
  createBeat,
  linkBeats,
  updateBeat,
} from '@sudobility/screenwriter_lib';
import { BeatBoardCanvas, CharacterSkeletonEditor } from '../src';
import { createMemoryHost, type MemoryHost } from './memory-host';
import { renderWithHost } from './render';

// The single-source board asks which platform it is on for its rules.
vi.mock('@sudobility/ui', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/ui')>()),
  UI_PLATFORM: 'ios',
}));

const GEOMETRY = { w: 184, h: 96, z: 1 };

function twoBeats(): { host: MemoryHost; setup: string; payoff: string } {
  const host = createMemoryHost();
  createBeat(host, { title: 'Setup' });
  createBeat(host, { title: 'Payoff' });
  const [setup, payoff] = beatsList(host).map(b => b.id);
  updateBeat(host, setup, { board: { x: 60, y: 120, ...GEOMETRY } });
  updateBeat(host, payoff, { board: { x: 460, y: 120, ...GEOMETRY } });
  return { host, setup, payoff };
}

const nodes = () => screen.getAllByTestId('beat-node');
/** A touch on a node that moves by each (dx, dy) in turn, or a tap. */
function touchDown(el: HTMLElement) {
  fireEvent.pointerDown(el, { clientX: 0, clientY: 0, pointerId: 1 });
}
function touchMove(el: HTMLElement, g: { dx: number; dy: number }) {
  fireEvent.pointerMove(el, { clientX: g.dx, clientY: g.dy, pointerId: 1 });
}
function touchUp(el: HTMLElement, g: { dx: number; dy: number }) {
  fireEvent.pointerUp(el, { clientX: g.dx, clientY: g.dy, pointerId: 1 });
}
function touch(el: HTMLElement, moves: { dx: number; dy: number }[] = []) {
  touchDown(el);
  for (const g of moves) touchMove(el, g);
  touchUp(el, moves[moves.length - 1] ?? { dx: 0, dy: 0 });
}

describe('BeatBoardCanvas on React Native', () => {
  it('places the nodes and opens one with a tap', () => {
    const { host } = twoBeats();
    renderWithHost(<BeatBoardCanvas host={host} />);
    expect(nodes()).toHaveLength(2);
    expect(nodes()[0].style.left).toBe('60px');
    expect(nodes()[1].style.left).toBe('460px');

    touch(nodes()[0]);
    const title = screen.getByTestId('beat-node-title-input');
    expect(title).toHaveValue('Setup');
    // The open editor's node takes no gestures: its fields get the touches.
    touch(nodes()[0], [{ dx: 30, dy: 30 }]);
    expect(nodes()[0].style.left).toBe('60px');
    expect(beatsList(host)[0].board).toMatchObject({ x: 60, y: 120 });
    fireEvent.change(title, { target: { value: 'Opening' } });
    fireEvent.keyDown(title, { key: 'Enter' });
    expect(beatsList(host)[0].title).toBe('Opening');
  });

  it('moves a node with a drag, following the finger, and stores it on release', () => {
    const { host, setup, payoff } = twoBeats();
    linkBeats(host, setup, payoff);
    renderWithHost(<BeatBoardCanvas host={host} />);
    touchDown(nodes()[1]);
    touchMove(nodes()[1], { dx: 10, dy: 100 });
    expect(nodes()[1].style.top).toBe('220px');
    expect(screen.getByTestId('beat-link').getAttribute('d')).toBe(
      'M 244 168 C 357 168, 357 268, 470 268'
    );
    expect(beatsList(host)[1].board?.y).toBe(120);
    touchUp(nodes()[1], { dx: 20.4, dy: 100 });
    expect(beatsList(host)[1].board).toEqual({ x: 480, y: 220, ...GEOMETRY });
    expect(screen.queryByTestId('beat-node-title-input')).toBeNull();

    // A second drag starts from where the first one ended, and stops at the edge.
    touch(nodes()[1], [{ dx: -1000, dy: -20 }]);
    expect(beatsList(host)[1].board).toEqual({ x: 0, y: 200, ...GEOMETRY });
  });

  it('adds a dependency by tapping a connector, then the target node', () => {
    const { host, setup, payoff } = twoBeats();
    renderWithHost(<BeatBoardCanvas host={host} />);
    const port = () => within(nodes()[0]).getByTestId('beat-port-out');

    fireEvent.click(port());
    // The source and the possible targets are marked.
    expect(nodes()[0].className).toContain('border-primary');
    expect(nodes()[1].className).toContain('border-foreground');
    expect(port().className).toContain('bg-primary');
    touch(nodes()[1]);
    expect(beatLinks(host)).toMatchObject([{ from: setup, to: payoff }]);
    expect(screen.getAllByTestId('beat-link')).toHaveLength(1);
    expect(screen.getAllByTestId('beat-link-head')).toHaveLength(1);
    expect(nodes()[1].className).not.toContain('border-foreground');
    // The tap linked; it did not open the node.
    expect(screen.queryByTestId('beat-node-title-input')).toBeNull();

    // The same pair again adds nothing.
    fireEvent.click(port());
    touch(nodes()[1]);
    expect(beatLinks(host)).toHaveLength(1);
  });

  it('cancels link mode with the connector, the source node or the bare board', () => {
    const { host } = twoBeats();
    renderWithHost(<BeatBoardCanvas host={host} />);
    const port = () => within(nodes()[0]).getByTestId('beat-port-out');

    fireEvent.click(port());
    fireEvent.click(port());
    expect(nodes()[1].className).not.toContain('border-foreground');

    fireEvent.click(port());
    touch(nodes()[0]);
    expect(nodes()[1].className).not.toContain('border-foreground');
    expect(screen.queryByTestId('beat-node-title-input')).toBeNull();

    fireEvent.click(port());
    fireEvent.click(nodes()[0].parentElement!);
    expect(nodes()[1].className).not.toContain('border-foreground');
    touch(nodes()[1]);
    expect(beatLinks(host)).toHaveLength(0);
    expect(screen.getByTestId('beat-node-title-input')).toHaveValue('Payoff');
  });

  it('keeps its own rules for an editor left open', () => {
    const { host } = twoBeats();
    renderWithHost(<BeatBoardCanvas host={host} />);
    touch(nodes()[0]);
    // No connectors on the node being edited.
    expect(within(nodes()[0]).queryByTestId('beat-port-out')).toBeNull();
    expect(within(nodes()[1]).getByTestId('beat-port-out')).toBeTruthy();
    fireEvent.change(screen.getByTestId('beat-node-title-input'), {
      target: { value: 'Unsaved' },
    });
    // Dragging another node leaves the editor open with its draft.
    touch(nodes()[1], [{ dx: 10, dy: 10 }]);
    expect(screen.getByTestId('beat-node-title-input')).toHaveValue('Unsaved');
    // Opening another node drops the draft.
    touch(nodes()[1]);
    expect(screen.getByTestId('beat-node-title-input')).toHaveValue('Payoff');
    expect(beatsList(host)[0].title).toBe('Setup');
    // So does adding a beat.
    fireEvent.change(screen.getByTestId('beat-node-title-input'), {
      target: { value: 'Unsaved too' },
    });
    fireEvent.click(screen.getByTestId('beats-add-board'));
    expect(beatsList(host).map(b => b.title)).toEqual([
      'Setup',
      'Payoff',
      'New beat',
    ]);
    // The bare board saves it.
    fireEvent.change(screen.getByTestId('beat-node-title-input'), {
      target: { value: 'Third' },
    });
    fireEvent.click(nodes()[0].parentElement!);
    expect(beatsList(host)[2].title).toBe('Third');
  });

  it('selects a dependency by its touch target and deletes it from the toolbar', () => {
    const { host, setup, payoff } = twoBeats();
    linkBeats(host, setup, payoff);
    renderWithHost(<BeatBoardCanvas host={host} />);
    const hit = screen.getByTestId('beat-link-hit');
    // In the middle of the curve.
    expect(hit.style.left).toBe('336px');
    expect(hit.style.top).toBe('152px');
    expect(screen.getByTestId('beat-link-delete')).toBeDisabled();
    // Muted, then the primary colour when selected: the theme's colours,
    // as the text colour a shape paints with (`currentColor`).
    const link = () => screen.getByTestId('beat-link');
    expect(link()).toHaveAttribute('stroke', 'currentColor');
    expect(link()).toHaveClass('text-muted-foreground');
    // No markers: the head is drawn.
    expect(link()).not.toHaveAttribute('marker-end');
    fireEvent.click(hit);
    expect(link()).toHaveClass('text-primary');
    expect(screen.getByTestId('beat-link-head')).toHaveAttribute(
      'fill',
      'currentColor'
    );
    expect(screen.getByTestId('beat-link-head')).toHaveClass('text-primary');
    expect(screen.getByTestId('beat-link-head')).toHaveAttribute(
      'd',
      'M 452 164 L 460 168 L 452 172 Z'
    );
    fireEvent.click(screen.getByTestId('beat-link-delete'));
    expect(beatLinks(host)).toHaveLength(0);
  });
});

describe('CharacterSkeletonEditor on React Native', () => {
  it('commits a field when it loses focus', () => {
    const onFieldCommit = vi.fn();
    renderWithHost(
      <CharacterSkeletonEditor skeleton={{}} onFieldCommit={onFieldCommit} />
    );
    fireEvent.click(screen.getByTestId('skeleton-add-field-race'));
    const race = screen.getByTestId('skeleton-field-race');
    fireEvent.change(race, { target: { value: 'Human' } });
    fireEvent.blur(race);
    expect(onFieldCommit).toHaveBeenCalledWith('race', 'Human');
  });
});
