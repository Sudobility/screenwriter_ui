// The React Native branches of the sidebar and the detail (`UI_PLATFORM`
// mocked), over the web side of the contract.
import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  beatsList,
  createBeat,
  scenesByBeat,
} from '@sudobility/screenwriter_lib';
import { EditorSidebar, EntityDetailView } from '../src';
import { createMemoryHost, type MemoryHost } from './memory-host';
import { renderWithHost } from './render';

const ai = {
  available: true,
  loaded: true,
  mode: 'live',
  credits: null,
  busy: false,
  error: null,
  clearError: vi.fn(),
  needsConsent: false,
  acceptConsent: vi.fn(async () => {}),
  declineConsent: vi.fn(),
  run: vi.fn(async () => null),
};
vi.mock('@sudobility/screenwriter_lib', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/screenwriter_lib')>()),
  useAiActions: () => ai,
  useScreenwriter: () => ({ createLocationImages: () => ({}) }),
}));
// A phone: pickers are rows of chips, and nothing has a grab cursor.
vi.mock('@sudobility/ui', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/ui')>()),
  UI_PLATFORM: 'ios',
}));

const SEED = [
  { style: 'st_scene_heading', text: 'INT. OFFICE - DAY' },
  { style: 'st_character', text: 'Quinn' },
  { style: 'st_dialogue', text: 'Not today.' },
  { style: 'st_scene_heading', text: 'EXT. STREET - NIGHT' },
  { style: 'st_action', text: 'Rain.' },
];

function sidebar(host: MemoryHost) {
  return {
    host,
    selectedEntityId: null,
    selectedStageId: null,
    onSelectEntity: vi.fn(),
    onJumpToScene: vi.fn(),
    onShowScript: vi.fn(),
    onShowBeats: vi.fn(),
    onSelectStoryboard: vi.fn(),
    selectedStoryboardSceneId: null,
  };
}

beforeEach(() => vi.clearAllMocks());

// React Native's rail buttons all carry the test id `rail`, as they did in
// the old library; the section is their accessible name.
const rail = (name: string) =>
  screen
    .getAllByTestId('rail')
    .find(b => b.getAttribute('aria-label') === name)!;

describe('EditorSidebar on React Native', () => {
  it('the rail buttons are pressables that say which section is open', () => {
    const host = createMemoryHost({ seed: SEED });
    const props = sidebar(host);
    renderWithHost(<EditorSidebar {...props} />);
    const scenes = rail('Scenes');
    // The contract's `Pressable` (here its web side): the toggle state is
    // `aria-pressed`, React Native's selected state.
    expect(scenes.tagName).toBe('BUTTON');
    expect(scenes).toHaveAttribute('aria-label', 'Scenes');
    expect(scenes).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(rail('Beats'));
    expect(props.onShowBeats).toHaveBeenCalledTimes(1);
    expect(rail('Beats')).toHaveAttribute('aria-pressed', 'true');
    expect(scenes).toHaveAttribute('aria-pressed', 'false');
  });

  it('beats: no grab cursor; the buttons reorder and the chips assign', () => {
    const host = createMemoryHost({ seed: SEED });
    createBeat(host, { title: 'One' });
    createBeat(host, { title: 'Two' });
    renderWithHost(<EditorSidebar {...sidebar(host)} />);
    fireEvent.click(rail('Beats'));
    const row = screen.getAllByTestId('beat-group')[0]!.firstElementChild!;
    // The contract's `ReorderItem` (React Native's side of it drags nothing,
    // and the list hides its move buttons: the row brings its own).
    expect(row).toHaveAttribute('data-reorder-id', beatsList(host)[0]!.id);
    expect(row.className).not.toContain('cursor-grab');

    // A title is the accessible name where there is no tooltip.
    const down = screen.getAllByLabelText('Move down');
    expect(down[1]).toBeDisabled();
    // (6 points more to press on every side: the contract's `hitSlop`.)
    expect(down[1]).toHaveClass('opacity-30');
    fireEvent.click(down[1]!);
    expect(beatsList(host).map(b => b.title)).toEqual(['One', 'Two']);
    fireEvent.click(down[0]!);
    expect(beatsList(host).map(b => b.title)).toEqual(['Two', 'One']);

    fireEvent.click(screen.getByLabelText('Expand unassigned'));
    const one = beatsList(host).find(b => b.title === 'One')!;
    const scene = screen.getAllByTestId('beat-scene-row')[0]!;
    fireEvent.click(within(scene).getByTestId(`beat-move-${one.id}`));
    expect(scenesByBeat(host).byBeat.get(one.id)).toHaveLength(1);
  });

  it('renames a beat with the keyboard’s action key', () => {
    const host = createMemoryHost({ seed: SEED });
    renderWithHost(<EditorSidebar {...sidebar(host)} />);
    fireEvent.click(rail('Beats'));
    fireEvent.click(screen.getByTestId('beats-add-rail'));
    const input = screen.getByTestId('beat-name-input');
    fireEvent.change(input, { target: { value: 'Setup' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(beatsList(host).map(b => b.title)).toEqual(['Setup']);
  });

  it('adds another kind from a row of chips', () => {
    const host = createMemoryHost({ seed: SEED });
    const props = sidebar(host);
    renderWithHost(<EditorSidebar {...props} />);
    fireEvent.click(rail('Add other kind'));
    fireEvent.click(screen.getByText('+ Add other kind'));
    fireEvent.click(screen.getByTestId('other-kind-select-prop'));
    fireEvent.change(screen.getByLabelText('New entity name'), {
      target: { value: 'The ledger' },
    });
    fireEvent.click(screen.getByText('Add'));
    const ledger = host.model.entities({ kind: 'prop' as never })[0]!;
    expect(ledger.name).toBe('The ledger');
    expect(props.onSelectEntity).toHaveBeenCalledWith(ledger.id, null);
  });
});

describe('EntityDetailView on React Native', () => {
  it('a location: the setting is a selected state, the fields commit on blur', () => {
    const host = createMemoryHost({ seed: SEED });
    host.execute([{ id: 'entity.rebuild', params: {} }]);
    const office = host.model.entities({ kind: 'location' as never })[0]!;
    renderWithHost(
      <EntityDetailView
        host={host}
        entityId={office.id}
        stageId={null}
        documentId='doc-1'
        projectId='project-1'
        onJumpTo={vi.fn()}
        onSelectStage={vi.fn()}
        onDeleted={vi.fn()}
        imageSeams={{ pickImage: vi.fn(async () => null) }}
      />
    );
    const int = screen.getByTestId('location-setting-int');
    expect(int).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(int);
    expect(int).toHaveAttribute('aria-pressed', 'true');
    expect((host.model.entity(office.id as never)!.fields as any).setting).toBe(
      'int'
    );

    const description = screen.getByTestId('entity-description');
    fireEvent.change(description, { target: { value: 'Grey cubicles.' } });
    fireEvent.blur(description);
    expect(host.model.entity(office.id as never)!.description.plain).toBe(
      'Grey cubicles.'
    );
    // No print seam, no Print button.
    expect(screen.queryByTestId('print-item')).toBeNull();
  });
});

// What the React Native library rendered before the merge with the web.
describe('catalog: what React Native kept', () => {
  it('the rail has no tooltips; rows are compact pressables; arrows are named', () => {
    const host = createMemoryHost({ seed: SEED });
    host.execute([{ id: 'entity.rebuild', params: {} }]);
    const props = sidebar(host);
    renderWithHost(<EditorSidebar {...props} />);
    expect(screen.queryByTestId('rail-scenes')).toBeNull();
    expect(screen.getAllByTestId('rail').length).toBeGreaterThan(4);
    expect(screen.getByTestId('sidebar-rail').tagName).toBe('DIV');

    fireEvent.click(rail('Location'));
    // React Native's short name, where the web has a long tooltip.
    expect(
      screen.getByLabelText('Re-scan the script for entities')
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Add Location')).toHaveTextContent('+');
    const office = host.model.entities({ kind: 'location' as never })[0]!;
    const row = screen.getByText(office.name).parentElement!;
    // A pressed row is the contract's `Box onClick`.
    expect(row.tagName).toBe('DIV');
    expect(row.className).toContain('py-1.5');
    fireEvent.click(row);
    expect(props.onSelectEntity).toHaveBeenLastCalledWith(office.id, null);

    fireEvent.click(rail('Story'));
    props.onSelectEntity.mockClear();
    fireEvent.click(screen.getByLabelText('Expand'));
    expect(props.onSelectEntity).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Collapse')).toHaveTextContent('▾');
  });

  it('beats: the short remove label', () => {
    const host = createMemoryHost({ seed: SEED });
    createBeat(host, { title: 'One' });
    renderWithHost(<EditorSidebar {...sidebar(host)} />);
    fireEvent.click(rail('Beats'));
    expect(screen.getByLabelText('Remove beat')).toBeInTheDocument();
  });
});
