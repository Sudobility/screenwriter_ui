import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, within } from '@testing-library/react';
import {
  beatLinks,
  beatsList,
  createBeat,
  linkBeats,
  setSceneBeat,
  updateBeat,
  type Skeleton,
} from '@sudobility/screenwriter_lib';
import { BeatBoardCanvas, CharacterSkeletonEditor } from '../src';
import {
  beatAt,
  beatBoardGeometry,
  beatPosition,
  inPort,
  linkPath,
  outPort,
} from '../src/beats/board-geometry';
import { createMemoryHost, type MemoryHost } from './memory-host';
import { renderWithHost } from './render';

const GEOMETRY = { w: 184, h: 96, z: 1 };

/** A host with two beats placed like the web e2e's: Setup at (60,120), Payoff at (460,120). */
function twoBeats(): { host: MemoryHost; setup: string; payoff: string } {
  const host = createMemoryHost();
  createBeat(host, { title: 'Setup', body: 'Where it starts' });
  createBeat(host, { title: 'Payoff' });
  const [setup, payoff] = beatsList(host).map(b => b.id);
  updateBeat(host, setup, { board: { x: 60, y: 120, ...GEOMETRY } });
  updateBeat(host, payoff, { board: { x: 460, y: 120, ...GEOMETRY } });
  return { host, setup, payoff };
}

const node = (id: string) =>
  screen.getAllByTestId('beat-node').find(n => n.dataset.beatId === id)!;

/** A press on a node without movement. */
function click(el: Element, x = 100, y = 150) {
  fireEvent.pointerDown(el, { clientX: x, clientY: y, pointerId: 1 });
  fireEvent.pointerUp(el, { clientX: x, clientY: y, pointerId: 1 });
}

/** A pointer drag from one element to a point (jsdom has no layout: client = board coordinates). */
function drag(
  from: Element,
  start: { x: number; y: number },
  end: { x: number; y: number }
) {
  // The contract's `DragSurface` captures the pointer: every event of the
  // drag reaches the element it started on.
  fireEvent.pointerDown(from, {
    clientX: start.x,
    clientY: start.y,
    pointerId: 1,
  });
  fireEvent.pointerMove(from, {
    clientX: (start.x + end.x) / 2,
    clientY: (start.y + end.y) / 2,
    pointerId: 1,
  });
  fireEvent.pointerMove(from, {
    clientX: end.x,
    clientY: end.y,
    pointerId: 1,
  });
  fireEvent.pointerUp(from, {
    clientX: end.x,
    clientY: end.y,
    pointerId: 1,
  });
}

describe('board geometry', () => {
  it('places a beat at its stored position, or in a four-column grid', () => {
    expect(beatPosition({ x: 5, y: 7 }, 3)).toEqual({ x: 5, y: 7 });
    expect(beatPosition(null, 0)).toEqual({ x: 40, y: 40 });
    expect(beatPosition(null, 1)).toEqual({ x: 294, y: 40 });
    expect(beatPosition(null, 4)).toEqual({ x: 40, y: 206 });
  });

  it('rounds the stored geometry and keeps the node size', () => {
    expect(beatBoardGeometry({ x: 10.4, y: 19.6 })).toEqual({
      x: 10,
      y: 20,
      ...GEOMETRY,
    });
  });

  it('draws a link from the right connector to the left one', () => {
    const a = outPort({ x: 60, y: 120 });
    const b = inPort({ x: 460, y: 120 });
    expect(a).toEqual({ x: 244, y: 168 });
    expect(b).toEqual({ x: 460, y: 168 });
    expect(linkPath(a, b)).toBe('M 244 168 C 352 168, 352 168, 460 168');
    // Close nodes still leave to the right and arrive from the left.
    expect(linkPath({ x: 0, y: 0 }, { x: 10, y: 0 })).toBe(
      'M 0 0 C 40 0, -30 0, 10 0'
    );
  });

  it('finds the node under a point, leaving one out', () => {
    const nodes = [
      { id: 'a', x: 0, y: 0 },
      { id: 'b', x: 100, y: 0 },
    ];
    expect(beatAt(nodes, { x: 150, y: 50 })).toBe('a');
    expect(beatAt(nodes, { x: 150, y: 50 }, 'a')).toBe('b');
    expect(beatAt(nodes, { x: 150, y: 97 })).toBeNull();
  });
});

describe('BeatBoardCanvas', () => {
  it('shows the empty board and adds a first beat, open for editing', () => {
    const host = createMemoryHost();
    renderWithHost(<BeatBoardCanvas host={host} />);
    expect(screen.getByTestId('beats-board')).toBeInTheDocument();
    expect(screen.getByText('No beats yet.')).toBeInTheDocument();
    expect(screen.getByText(/drag from a beat’s right connector/)).toBeTruthy();
    expect(screen.queryByTestId('beat-link-delete')).toBeNull();

    fireEvent.click(screen.getByTestId('beats-add-board'));
    expect(beatsList(host).map(b => b.title)).toEqual(['New beat']);
    expect(screen.getAllByTestId('beat-node')).toHaveLength(1);
    expect(screen.getByTestId('beat-node-title-input')).toHaveValue('New beat');
  });

  it('takes its texts from the host', () => {
    const host = createMemoryHost();
    renderWithHost(<BeatBoardCanvas host={host} />, {
      texts: {
        beatBoard: {
          empty: 'Aucun temps fort.',
          addBeatEmpty: 'Ajouter',
          newBeatTitle: 'Nouveau',
          sceneCountOther: '{count} scènes',
        },
      },
    });
    expect(screen.getByText('Aucun temps fort.')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Ajouter'));
    expect(beatsList(host)[0].title).toBe('Nouveau');
    fireEvent.click(screen.getByTestId('beat-node-save'));
    expect(screen.getByText('0 scènes')).toBeInTheDocument();
  });

  it('places each node by its board geometry, or in the grid without one', () => {
    const { host, setup, payoff } = twoBeats();
    createBeat(host, { title: '' });
    renderWithHost(<BeatBoardCanvas host={host} />);
    expect(screen.getAllByTestId('beat-node')).toHaveLength(3);
    expect(node(setup).style.left).toBe('60px');
    expect(node(setup).style.top).toBe('120px');
    expect(node(setup).style.width).toBe('184px');
    expect(node(setup).style.minHeight).toBe('96px');
    expect(node(payoff).style.left).toBe('460px');
    // The third beat has no geometry: third slot of the grid.
    const third = node(beatsList(host)[2].id);
    expect(third.style.left).toBe('548px');
    expect(third.style.top).toBe('40px');

    expect(within(node(setup)).getByText('Setup')).toBeInTheDocument();
    expect(within(node(setup)).getByText('Where it starts')).toBeTruthy();
    expect(within(node(setup)).getByText('0 scenes')).toBeInTheDocument();
    expect(within(third).getByText('(untitled beat)')).toBeInTheDocument();
    // Both connectors on every node.
    expect(screen.getAllByTestId('beat-port-in')).toHaveLength(3);
    expect(screen.getAllByTestId('beat-port-out')).toHaveLength(3);
  });

  it('edits a beat in place: a click opens it, Enter or Save stores it, Escape drops it', () => {
    const { host, setup, payoff } = twoBeats();
    renderWithHost(<BeatBoardCanvas host={host} />);

    click(node(setup));
    const title = screen.getByTestId('beat-node-title-input');
    expect(title).toHaveValue('Setup');
    expect(screen.getByTestId('beat-node-body-input')).toHaveValue(
      'Where it starts'
    );
    fireEvent.change(title, { target: { value: 'Opening image' } });
    fireEvent.keyDown(title, { key: 'Enter' });
    expect(screen.queryByTestId('beat-node-title-input')).toBeNull();
    expect(beatsList(host)[0].title).toBe('Opening image');
    expect(screen.getByText('Opening image')).toBeInTheDocument();

    click(node(payoff));
    fireEvent.change(screen.getByTestId('beat-node-body-input'), {
      target: { value: 'It lands' },
    });
    fireEvent.click(screen.getByTestId('beat-node-save'));
    expect(beatsList(host)[1].body).toBe('It lands');

    click(node(payoff));
    fireEvent.change(screen.getByTestId('beat-node-title-input'), {
      target: { value: 'Dropped' },
    });
    fireEvent.keyDown(screen.getByTestId('beat-node-title-input'), {
      key: 'Escape',
    });
    expect(screen.queryByTestId('beat-node-title-input')).toBeNull();
    expect(beatsList(host)[1].title).toBe('Payoff');

    click(node(payoff));
    fireEvent.change(screen.getByTestId('beat-node-title-input'), {
      target: { value: 'Also dropped' },
    });
    fireEvent.click(screen.getByTestId('beat-node-cancel'));
    expect(beatsList(host)[1].title).toBe('Payoff');
  });

  it('keeps an open edit when another node or the bare board is pressed', () => {
    const { host, setup, payoff } = twoBeats();
    renderWithHost(<BeatBoardCanvas host={host} />);

    click(node(setup));
    fireEvent.change(screen.getByTestId('beat-node-title-input'), {
      target: { value: 'One' },
    });
    click(node(payoff), 500, 150);
    expect(beatsList(host)[0].title).toBe('One');
    expect(screen.getByTestId('beat-node-title-input')).toHaveValue('Payoff');

    fireEvent.change(screen.getByTestId('beat-node-title-input'), {
      target: { value: 'Two' },
    });
    // The bare board is the nodes' parent.
    fireEvent.click(node(payoff).parentElement!);
    expect(beatsList(host)[1].title).toBe('Two');
    expect(screen.queryByTestId('beat-node-title-input')).toBeNull();
  });

  it('drops an open edit when a beat is added from the toolbar', () => {
    const { host, setup } = twoBeats();
    renderWithHost(<BeatBoardCanvas host={host} />);
    click(node(setup));
    fireEvent.change(screen.getByTestId('beat-node-title-input'), {
      target: { value: 'Unsaved' },
    });
    fireEvent.click(screen.getByTestId('beats-add-board'));
    expect(beatsList(host).map(b => b.title)).toEqual([
      'Setup',
      'Payoff',
      'New beat',
    ]);
    expect(screen.getByTestId('beat-node-title-input')).toHaveValue('New beat');
  });

  it('carries the browser tooltips, the editing look and the link colours', () => {
    const { host, setup, payoff } = twoBeats();
    linkBeats(host, setup, payoff);
    renderWithHost(<BeatBoardCanvas host={host} />);
    expect(screen.getByTestId('beats-add-board')).toHaveAttribute(
      'title',
      'Add a new beat'
    );
    const del = screen.getByTestId('beat-link-delete');
    expect(del).toHaveAttribute('title', 'Select a dependency arrow first');
    const ports = within(node(setup));
    expect(ports.getByTestId('beat-port-in')).toHaveAttribute(
      'title',
      'Incoming dependencies arrive here'
    );
    expect(ports.getByTestId('beat-port-out')).toHaveAttribute(
      'title',
      'Drag to another beat to add a dependency'
    );
    expect(ports.getByTestId('beat-port-out')).toHaveClass('cursor-crosshair');
    expect(node(setup)).toHaveClass('cursor-grab', 'touch-none');

    const link = screen.getByTestId('beat-link');
    expect(link).toHaveClass('stroke-muted-foreground');
    fireEvent.click(screen.getByTestId('beat-link-hit'));
    expect(link).toHaveClass('stroke-primary');
    expect(del).toHaveAttribute(
      'title',
      'Delete the selected dependency (Delete)'
    );

    click(node(setup));
    expect(node(setup)).toHaveClass('cursor-default', 'border-primary');
    expect(node(setup)).not.toHaveClass('cursor-grab');
    // The web keeps both connectors on a node being edited.
    expect(within(node(setup)).getByTestId('beat-port-out')).toBeTruthy();
    expect(screen.getByTestId('beat-node-body-input')).toHaveClass(
      'resize-none'
    );
  });

  it('moves a node by dragging it and stores the rounded position', () => {
    const { host, setup } = twoBeats();
    renderWithHost(<BeatBoardCanvas host={host} />);
    // Grab Setup 40px right and 30px below its corner, drag by (+100.4, +50).
    drag(node(setup), { x: 100, y: 150 }, { x: 200.4, y: 200 });
    expect(beatsList(host)[0].board).toEqual({ x: 160, y: 170, ...GEOMETRY });
    expect(node(setup).style.left).toBe('160px');
    expect(screen.queryByTestId('beat-node-title-input')).toBeNull();

    // The web does not hold a node at the board's top-left edge.
    drag(node(setup), { x: 200, y: 200 }, { x: -500, y: -500 });
    expect(beatsList(host)[0].board).toEqual({
      x: -540,
      y: -530,
      ...GEOMETRY,
    });
  });

  it('follows the pointer while a node is dragged, and its links with it', () => {
    const { host, setup, payoff } = twoBeats();
    linkBeats(host, setup, payoff);
    renderWithHost(<BeatBoardCanvas host={host} />);
    expect(screen.getByTestId('beat-link').getAttribute('d')).toBe(
      'M 244 168 C 352 168, 352 168, 460 168'
    );
    fireEvent.pointerDown(node(payoff), { clientX: 500, clientY: 150 });
    fireEvent.pointerMove(node(payoff), { clientX: 500, clientY: 250 });
    expect(node(payoff).style.top).toBe('220px');
    expect(screen.getByTestId('beat-link').getAttribute('d')).toBe(
      'M 244 168 C 352 168, 352 268, 460 268'
    );
    // Not stored until the pointer is released.
    expect(beatsList(host)[1].board?.y).toBe(120);
    fireEvent.pointerUp(node(payoff), { clientX: 500, clientY: 250 });
    expect(beatsList(host)[1].board?.y).toBe(220);
  });

  it('drags a dependency between two beats, de-dupes it, then deletes it', () => {
    const { host, setup, payoff } = twoBeats();
    renderWithHost(<BeatBoardCanvas host={host} />);
    expect(screen.queryAllByTestId('beat-link')).toHaveLength(0);
    expect(screen.getByTestId('beat-link-delete')).toBeDisabled();

    const out = within(node(setup)).getByTestId('beat-port-out');
    // Mid-drag: a preview curve follows the pointer and the target is marked.
    fireEvent.pointerDown(out, { clientX: 244, clientY: 168 });
    fireEvent.pointerMove(out, { clientX: 500, clientY: 160 });
    expect(screen.getByTestId('beat-link-preview').getAttribute('d')).toBe(
      'M 244 168 C 372 168, 372 160, 500 160'
    );
    expect(node(payoff).className).toContain('border-foreground');
    expect(node(setup).className).not.toContain('border-foreground');
    fireEvent.pointerUp(out, { clientX: 500, clientY: 160 });
    expect(screen.queryByTestId('beat-link-preview')).toBeNull();
    expect(node(payoff).className).not.toContain('border-foreground');

    expect(beatLinks(host)).toMatchObject([{ from: setup, to: payoff }]);
    expect(screen.getAllByTestId('beat-link')).toHaveLength(1);
    // A port drag does not move or open the node.
    expect(beatsList(host)[0].board).toEqual({ x: 60, y: 120, ...GEOMETRY });
    expect(screen.queryByTestId('beat-node-title-input')).toBeNull();

    // The same direction again adds nothing.
    drag(out, { x: 244, y: 168 }, { x: 500, y: 160 });
    expect(screen.getAllByTestId('beat-link')).toHaveLength(1);
    // Dropped on the bare board: nothing.
    drag(out, { x: 244, y: 168 }, { x: 900, y: 900 });
    expect(beatLinks(host)).toHaveLength(1);

    fireEvent.click(screen.getByTestId('beat-link-hit'));
    expect(screen.getByTestId('beat-link').dataset.selected).toBe('true');
    expect(screen.getByTestId('beat-link-delete')).toBeEnabled();
    fireEvent.click(screen.getByTestId('beat-link-delete'));
    expect(screen.queryAllByTestId('beat-link')).toHaveLength(0);
    expect(beatLinks(host)).toHaveLength(0);
    expect(screen.getByTestId('beat-link-delete')).toBeDisabled();
  });

  it('removes the selected dependency with Delete, and Escape deselects', () => {
    const { host, setup, payoff } = twoBeats();
    linkBeats(host, setup, payoff);
    renderWithHost(<BeatBoardCanvas host={host} />);
    // The board itself scrolls and takes the keys (the old web root), and
    // its toolbar is its first child, stuck to the top.
    const surface = screen.getByTestId('beats-board');
    expect(surface).toHaveAttribute('tabindex', '0');
    expect(surface.className).toContain('overflow-auto');
    const toolbar = surface.firstElementChild!;
    expect(toolbar.className).toContain('sticky');
    expect(toolbar.className).toContain('top-0');
    expect(toolbar).toContainElement(screen.getByTestId('beat-link-delete'));

    // Nothing selected: Delete does nothing.
    fireEvent.keyDown(surface, { key: 'Delete' });
    expect(beatLinks(host)).toHaveLength(1);

    fireEvent.click(screen.getByTestId('beat-link-hit'));
    expect(surface).toHaveFocus();
    fireEvent.keyDown(surface, { key: 'Escape' });
    expect(screen.getByTestId('beat-link-delete')).toBeDisabled();
    fireEvent.keyDown(surface, { key: 'Backspace' });
    expect(beatLinks(host)).toHaveLength(1);

    fireEvent.click(screen.getByTestId('beat-link-hit'));
    fireEvent.keyDown(surface, { key: 'Backspace' });
    expect(beatLinks(host)).toHaveLength(0);
  });

  it('does not treat Backspace typed in the open editor as a board shortcut', () => {
    const { host, setup, payoff } = twoBeats();
    linkBeats(host, setup, payoff);
    renderWithHost(<BeatBoardCanvas host={host} />);
    fireEvent.click(screen.getByTestId('beat-link-hit'));
    fireEvent.click(screen.getByTestId('beats-add-board'));
    fireEvent.keyDown(screen.getByTestId('beat-node-title-input'), {
      key: 'Backspace',
    });
    expect(beatLinks(host)).toHaveLength(1);
  });

  it('draws a dashed link dashed, a plain line without an arrowhead, and drops the selection of a link that vanished', () => {
    const { host, setup, payoff } = twoBeats();
    linkBeats(host, setup, payoff);
    renderWithHost(<BeatBoardCanvas host={host} />);
    const link = screen.getByTestId('beat-link');
    expect(link.getAttribute('marker-end')).toBe('url(#beat-arrow)');
    expect(link.getAttribute('stroke-dasharray')).toBeNull();

    fireEvent.click(screen.getByTestId('beat-link-hit'));
    expect(screen.getByTestId('beat-link').getAttribute('marker-end')).toBe(
      'url(#beat-arrow-sel)'
    );
    // The link goes away under the board (another collaborator, undo).
    fireEvent.click(screen.getByTestId('beat-link-delete'));
    linkBeats(host, payoff, setup);
    expect(screen.getByTestId('beat-link-delete')).toBeDisabled();
  });

  it('counts the scenes of a beat', () => {
    const host = createMemoryHost();
    createBeat(host, { title: 'Only' });
    const [beat] = beatsList(host);
    setSceneBeat(host, host.model.scenes()[0].id, beat.id);
    expect(beatsList(host)[0].sceneCount).toBe(1);
    renderWithHost(<BeatBoardCanvas host={host} />);
    expect(screen.getByText('1 scene')).toBeInTheDocument();
  });
});

describe('CharacterSkeletonEditor', () => {
  const section = (name: string) =>
    screen
      .getAllByTestId('skeleton-section')
      .find(s => s.dataset.section === name)!;

  it('shows Age and the filled fields only, in the three sections', () => {
    const onFieldCommit = vi.fn();
    renderWithHost(
      <CharacterSkeletonEditor
        skeleton={{ age: '50', race: 'Human', height: '  ' }}
        onFieldCommit={onFieldCommit}
      />
    );
    expect(screen.getByTestId('skeleton-editor')).toBeInTheDocument();
    expect(
      screen.getAllByTestId('skeleton-section').map(s => s.dataset.section)
    ).toEqual(['physical', 'social', 'psychological']);
    const physical = within(section('physical'));
    expect(physical.getByTestId('skeleton-field-age')).toHaveValue('50');
    expect(physical.getByTestId('skeleton-field-race')).toHaveValue('Human');
    // Blank counts as not filled; it is offered as a chip instead.
    expect(physical.queryByTestId('skeleton-field-height')).toBeNull();
    expect(physical.getByTestId('skeleton-add-field-height')).toBeTruthy();
    expect(physical.queryByTestId('skeleton-add-field-race')).toBeNull();
    // Age is required: it cannot be removed.
    expect(physical.queryByTestId('skeleton-remove-age')).toBeNull();
    expect(physical.getByTestId('skeleton-remove-race')).toBeInTheDocument();
    expect(physical.getByText('*')).toBeInTheDocument();
    expect(onFieldCommit).not.toHaveBeenCalled();
    // A section with an h4, each field inside its label, removed by a "×".
    expect(section('physical').tagName).toBe('SECTION');
    expect(section('physical').querySelector('h4')).not.toBeNull();
    expect(
      physical.getByTestId('skeleton-field-race').closest('label')
    ).toHaveTextContent('Race');
    expect(physical.getByTestId('skeleton-remove-race')).toHaveTextContent('×');
    expect(physical.getByTestId('skeleton-remove-race')).toHaveAttribute(
      'aria-label',
      'Remove Race'
    );
  });

  it('reveals a field with its chip, commits it on blur, and removes it again', () => {
    const onFieldCommit = vi.fn();
    renderWithHost(
      <CharacterSkeletonEditor skeleton={{}} onFieldCommit={onFieldCommit} />
    );
    const physical = within(section('physical'));
    fireEvent.click(physical.getByTestId('skeleton-add-field-height'));
    expect(physical.queryByTestId('skeleton-add-field-height')).toBeNull();
    const height = physical.getByTestId('skeleton-field-height');
    expect(height).toHaveValue('');
    fireEvent.change(height, { target: { value: '6\'0"' } });
    expect(onFieldCommit).not.toHaveBeenCalled();
    fireEvent.blur(height);
    expect(onFieldCommit).toHaveBeenLastCalledWith('height', '6\'0"');

    fireEvent.click(physical.getByTestId('skeleton-remove-height'));
    expect(onFieldCommit).toHaveBeenLastCalledWith('height', '');
    expect(physical.queryByTestId('skeleton-field-height')).toBeNull();
    // Offered again, and blank when brought back.
    fireEvent.click(physical.getByTestId('skeleton-add-field-height'));
    expect(physical.getByTestId('skeleton-field-height')).toHaveValue('');
  });

  it('commits Age on blur', () => {
    const onFieldCommit = vi.fn();
    renderWithHost(
      <CharacterSkeletonEditor skeleton={{}} onFieldCommit={onFieldCommit} />
    );
    const age = screen.getByTestId('skeleton-field-age');
    fireEvent.change(age, { target: { value: '31' } });
    fireEvent.blur(age);
    expect(onFieldCommit).toHaveBeenCalledWith('age', '31');
  });

  it('shows a field filled from outside without a remount, and takes its new value', () => {
    const view = renderWithHost(
      <CharacterSkeletonEditor
        skeleton={{ age: '50' }}
        onFieldCommit={vi.fn()}
      />
    );
    expect(screen.queryByTestId('skeleton-field-race')).toBeNull();
    const filled: Skeleton = { age: '51', race: 'Human' };
    view.rerender(
      <CharacterSkeletonEditor skeleton={filled} onFieldCommit={vi.fn()} />
    );
    expect(screen.getByTestId('skeleton-field-race')).toHaveValue('Human');
    expect(screen.getByTestId('skeleton-field-age')).toHaveValue('51');
  });

  it('draws socialExtra inside the Social section only', () => {
    renderWithHost(
      <CharacterSkeletonEditor
        skeleton={{}}
        onFieldCommit={vi.fn()}
        socialExtra={<span data-testid='aliases'>Aliases</span>}
      />
    );
    expect(within(section('social')).getByTestId('aliases')).toBeTruthy();
    expect(within(section('physical')).queryByTestId('aliases')).toBeNull();
  });

  it('takes its texts from the host', () => {
    renderWithHost(
      <CharacterSkeletonEditor
        skeleton={{ race: 'Human' }}
        onFieldCommit={vi.fn()}
      />,
      {
        texts: {
          skeletonEditor: {
            addField: 'Ajouter {label}',
            removeField: 'Retirer {label}',
          },
        },
      }
    );
    expect(screen.getByText('Ajouter Height')).toBeInTheDocument();
    expect(screen.getByLabelText('Retirer Race')).toBe(
      screen.getByTestId('skeleton-remove-race')
    );
  });
});
