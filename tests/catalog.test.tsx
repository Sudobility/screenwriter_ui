import { act, fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addAge,
  addNote,
  beatsList,
  createBeat,
  ensureStoryEntity,
  findStoryEntity,
  getStages,
  getSubplots,
  getTheme,
  listNotes,
  scenesByBeat,
  type AiActions,
} from '@sudobility/screenwriter_lib';
import { EditorSidebar, EntityDetailView } from '../src';
import { createMemoryHost, type MemoryHost } from './memory-host';
import { renderWithHost } from './render';

const ai: AiActions = {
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
const images = {
  image: vi.fn(async () => new Uint8Array([137, 80, 78, 71])),
  upload: vi.fn(),
  generate: vi.fn(),
  delete: vi.fn(),
};
vi.mock('@sudobility/screenwriter_lib', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/screenwriter_lib')>()),
  useAiActions: () => ai,
  useScreenwriter: () => ({
    createCharacterImages: () => images,
    createLocationImages: () => images,
    createPropImages: () => images,
    createProductionImages: () => images,
  }),
}));
vi.mock('@sudobility/screenwriter_client', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/screenwriter_client')>()),
  useProject: () => ({ data: { visualStyleId: 'style-1' } }),
}));

vi.mock('../src/common/MenuSelect', () => import('./menu-select-stub'));

// The dropdown is Radix's, which jsdom cannot open; a native `select` stands
// in for it.
vi.mock('@sudobility/ui/components', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/ui/components')>()),
  Select: ({ value, onValueChange, disabled, children }: any) => (
    <select
      value={value}
      disabled={disabled}
      onChange={e => onValueChange(e.target.value)}
    >
      <option value='' />
      {children}
    </select>
  ),
  SelectTrigger: () => null,
  SelectValue: () => null,
  SelectContent: ({ children }: any) => <>{children}</>,
  SelectItem: ({ value, children }: any) => (
    <option value={value}>{children}</option>
  ),
}));

const SEED = [
  { style: 'st_scene_heading', text: 'INT. OFFICE - DAY' },
  { style: 'st_action', text: 'Quinn waits.' },
  { style: 'st_character', text: 'Quinn' },
  { style: 'st_dialogue', text: 'Not today.' },
  { style: 'st_scene_heading', text: 'EXT. STREET - NIGHT' },
  { style: 'st_action', text: 'Rain.' },
];

function harvested(): MemoryHost {
  const host = createMemoryHost({ seed: SEED });
  host.execute([{ id: 'entity.rebuild', params: {} }]);
  return host;
}

const entityOf = (host: MemoryHost, kind: string) =>
  host.model.entities({ kind: kind as never })[0]!;

function sidebar(
  host: MemoryHost,
  over: Partial<React.ComponentProps<typeof EditorSidebar>> = {}
) {
  const props = {
    host,
    selectedEntityId: null,
    selectedStageId: null,
    onSelectEntity: vi.fn(),
    onJumpToScene: vi.fn(),
    onShowScript: vi.fn(),
    onShowBeats: vi.fn(),
    onSelectStoryboard: vi.fn(),
    selectedStoryboardSceneId: null,
    ...over,
  };
  return props;
}

function detail(
  host: MemoryHost,
  entityId: string,
  over: Partial<React.ComponentProps<typeof EntityDetailView>> = {}
) {
  return {
    host,
    entityId,
    stageId: null,
    documentId: 'doc-1',
    projectId: 'project-1',
    onJumpTo: vi.fn(),
    onSelectStage: vi.fn(),
    onDeleted: vi.fn(),
    ...over,
  };
}

/** What a drag event carries in a browser (jsdom has no `DataTransfer`). */
const dataTransfer = () => ({
  effectAllowed: '',
  dropEffect: '',
  setData: vi.fn(),
});

beforeEach(() => vi.clearAllMocks());

describe('EditorSidebar', () => {
  it('opens on Scenes: the rail marks it, the list shows the navigator', () => {
    const host = createMemoryHost({ seed: SEED });
    renderWithHost(<EditorSidebar {...sidebar(host)} />);
    expect(screen.getByTestId('editor-sidebar')).toBeInTheDocument();
    expect(screen.getByTestId('sidebar-rail')).toHaveAttribute(
      'aria-label',
      'Sidebar sections'
    );
    const scenes = screen.getByTestId('rail-scenes');
    expect(scenes).toHaveAttribute('data-active', 'true');
    expect(scenes).toHaveAttribute('aria-pressed', 'true');
    expect(scenes).toHaveAccessibleName('Scenes');
    expect(scenes).toHaveTextContent('2'); // the count badge
    expect(screen.getByTestId('rail-character')).toHaveAttribute(
      'data-active',
      'false'
    );
    expect(screen.getByTestId('scenes-section')).toHaveTextContent('2 scenes');
    // The find bar finds scene rows by these attributes.
    // (The navigator is drawn bare, as it was: its own `nav` carries the `navigator` test id.)
    const rows = screen
      .getByTestId('scenes-section')
      .querySelectorAll('[data-scene-id]');
    expect(rows).toHaveLength(2);
  });

  it('harvests characters and locations on mount, and ensures the Story record', () => {
    const host = createMemoryHost({ seed: SEED });
    expect(host.model.entities()).toHaveLength(0);
    renderWithHost(<EditorSidebar {...sidebar(host)} />);
    expect(entityOf(host, 'character').name).toBe('QUINN');
    expect(host.model.entities({ kind: 'location' as never })).toHaveLength(2);
    expect(findStoryEntity(host)).toBeTruthy();
    // Neither the Story record nor a kind without entities is on the rail.
    expect(screen.queryByTestId('rail-misc')).toBeNull();
    expect(screen.queryByTestId('rail-prop')).toBeNull();
    expect(screen.getByTestId('rail-more')).toBeInTheDocument();
  });

  it('takes its texts from the host', () => {
    const host = createMemoryHost({ seed: SEED });
    renderWithHost(<EditorSidebar {...sidebar(host)} />, {
      texts: {
        editorSidebar: { scenes: 'Szenen', sceneCountOther: '{count} Szenen' },
      },
    });
    expect(screen.getByTestId('rail-scenes')).toHaveAccessibleName('Szenen');
    expect(screen.getByTestId('scenes-section')).toHaveTextContent('Szenen');
    expect(screen.getByTestId('scenes-section')).toHaveTextContent('2 Szenen');
  });

  it('a kind section lists its entities and opens the first one', () => {
    const host = createMemoryHost({ seed: SEED });
    const props = sidebar(host);
    renderWithHost(<EditorSidebar {...props} />);
    fireEvent.click(screen.getByTestId('rail-character'));
    expect(screen.getByTestId('rail-character')).toHaveAttribute(
      'data-active',
      'true'
    );
    const quinn = entityOf(host, 'character');
    expect(props.onSelectEntity).toHaveBeenCalledWith(quinn.id, null);
    const group = screen.getByTestId('catalog-kind-group');
    expect(group).toHaveAttribute('data-kind', 'character');
    expect(within(group).getByText('QUINN')).toBeInTheDocument();
    expect(within(group).getByText('1 scene')).toBeInTheDocument();
    // "Refresh" keeps its plain accessible name (the hint is a title).
    const refresh = screen.getByRole('button', { name: 'Refresh' });
    expect(refresh.getAttribute('title')).toMatch(/^Re-scan the script/);
    fireEvent.click(within(group).getByText('QUINN'));
    expect(props.onSelectEntity).toHaveBeenLastCalledWith(quinn.id, null);
  });

  it('Scenes shows the script again and Beats the board', () => {
    const host = createMemoryHost({ seed: SEED });
    const props = sidebar(host);
    renderWithHost(<EditorSidebar {...props} />);
    fireEvent.click(screen.getByTestId('rail-beats'));
    expect(props.onShowBeats).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('beats-section')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('rail-scenes'));
    expect(props.onShowScript).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('scenes-section')).toBeInTheDocument();
  });

  it('adds an entity of a kind and selects it; a taken name is refused', () => {
    const host = createMemoryHost({ seed: SEED });
    const props = sidebar(host);
    renderWithHost(<EditorSidebar {...props} />);
    fireEvent.click(screen.getByTestId('rail-location'));
    fireEvent.click(screen.getByTitle('Add Location'));
    const add = screen.getByTestId('entity-add');
    expect(add).toBeDisabled();
    const name = screen.getByLabelText('New Location name');
    fireEvent.change(name, { target: { value: 'The pier' } });
    fireEvent.click(add);
    const pier = host.model
      .entities({ kind: 'location' as never })
      .find(e => e.name === 'The pier')!;
    expect(pier).toBeTruthy();
    expect(props.onSelectEntity).toHaveBeenLastCalledWith(pier.id, null);
    expect(screen.queryByTestId('entity-add')).toBeNull();

    fireEvent.click(screen.getByTitle('Add Location'));
    fireEvent.change(screen.getByLabelText('New Location name'), {
      target: { value: 'The pier' },
    });
    fireEvent.keyDown(screen.getByLabelText('New Location name'), {
      key: 'Enter',
    });
    expect(
      screen.getByText('An entity named "The pier" already exists.')
    ).toBeInTheDocument();
  });

  it('adds a kind nothing harvests through the rail\'s "+"', () => {
    const host = createMemoryHost({ seed: SEED });
    const props = sidebar(host);
    renderWithHost(<EditorSidebar {...props} />);
    fireEvent.click(screen.getByTestId('rail-more'));
    expect(props.onSelectEntity).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('+ Add other kind'));
    const addButton = screen.getByRole('button', { name: 'Add' });
    expect(addButton).toBeDisabled();
    fireEvent.change(screen.getByTestId('other-kind-select'), {
      target: { value: 'prop' },
    });
    fireEvent.change(screen.getByLabelText('New entity name'), {
      target: { value: 'The ledger' },
    });
    fireEvent.click(addButton);
    const ledger = entityOf(host, 'prop');
    expect(ledger.name).toBe('The ledger');
    expect(props.onSelectEntity).toHaveBeenCalledWith(ledger.id, null);
    expect(screen.getByTestId('rail-prop')).toBeInTheDocument();
  });

  it('follows a selection made elsewhere', () => {
    const host = harvested();
    const noteId = addNote(host)!;
    const props = sidebar(host);
    const view = renderWithHost(<EditorSidebar {...props} />);
    expect(screen.getByTestId('rail-scenes')).toHaveAttribute(
      'data-active',
      'true'
    );
    view.rerender(<EditorSidebar {...props} selectedEntityId={noteId} />);
    expect(screen.getByTestId('rail-notes')).toHaveAttribute(
      'data-active',
      'true'
    );
    expect(screen.getByTestId('catalog-notes-group')).toBeInTheDocument();
    view.rerender(
      <EditorSidebar
        {...props}
        selectedEntityId={entityOf(host, 'location').id}
      />
    );
    expect(screen.getByTestId('rail-location')).toHaveAttribute(
      'data-active',
      'true'
    );
    view.rerender(
      <EditorSidebar {...props} selectedStoryboardSceneId='scene-1' />
    );
    expect(screen.getByTestId('storyboards-navigation')).toHaveTextContent(
      'No storyboards yet.'
    );
  });

  it('notes: adds one and selects it; the list shows its first line', () => {
    const host = harvested();
    const props = sidebar(host);
    renderWithHost(<EditorSidebar {...props} />);
    fireEvent.click(screen.getByTestId('rail-notes'));
    expect(props.onSelectEntity).not.toHaveBeenCalled(); // no note yet
    fireEvent.click(screen.getByTestId('note-add'));
    const note = listNotes(host)[0]!;
    expect(props.onSelectEntity).toHaveBeenCalledWith(note.id, null);
    expect(screen.getByTestId('catalog-notes-group')).toHaveTextContent(
      'Empty'
    );
    act(() => {
      host.execute([
        {
          id: 'entity.update',
          params: {
            entityId: note.id,
            patch: { description: 'Lighthouses\nand more' },
          },
        },
      ]);
    });
    expect(screen.getByTestId('catalog-notes-group')).toHaveTextContent(
      'Lighthouses'
    );
    expect(screen.getByTestId('catalog-notes-group')).not.toHaveTextContent(
      'and more'
    );
  });

  it('story: its items select the Story record with the item as the stage', () => {
    const host = harvested();
    const props = sidebar(host);
    renderWithHost(<EditorSidebar {...props} />);
    fireEvent.click(screen.getByTestId('rail-story'));
    expect(props.onSelectEntity).not.toHaveBeenCalled();
    const story = findStoryEntity(host)!;
    const group = within(screen.getByTestId('catalog-story-group'));
    fireEvent.click(group.getByText('Synopsis'));
    expect(props.onSelectEntity).toHaveBeenLastCalledWith(story.id, 'synopsis');
    fireEvent.click(group.getByText('Plot'));
    expect(props.onSelectEntity).toHaveBeenLastCalledWith(story.id, 'plot');
    fireEvent.click(group.getByTitle('Add subplot'));
    const subplot = getSubplots(findStoryEntity(host)!)[0]!;
    expect(props.onSelectEntity).toHaveBeenLastCalledWith(
      story.id,
      `subplot:${subplot.id}`
    );
    // Adding one opens the branch.
    expect(group.getByText('New subplot')).toBeInTheDocument();
    fireEvent.click(group.getByRole('button', { name: '▾' }));
    expect(group.queryByText('New subplot')).toBeNull();
  });

  it('a character with life stages is a branch', () => {
    const host = harvested();
    const quinn = entityOf(host, 'character');
    const stageId = addAge(host, quinn);
    const props = sidebar(host);
    renderWithHost(<EditorSidebar {...props} />);
    fireEvent.click(screen.getByTestId('rail-character'));
    const group = within(screen.getByTestId('catalog-kind-group'));
    expect(group.queryByText('New')).toBeNull();
    fireEvent.click(group.getByRole('button', { name: '▸' }));
    // The first "Add Age" makes two stages: the character's own skeleton, and the new one.
    fireEvent.click(group.getAllByText('New')[1]!);
    expect(props.onSelectEntity).toHaveBeenLastCalledWith(quinn.id, stageId);
  });

  describe('beats', () => {
    function open(host: MemoryHost, over = {}) {
      const props = sidebar(host, over);
      renderWithHost(<EditorSidebar {...props} />);
      fireEvent.click(screen.getByTestId('rail-beats'));
      return props;
    }
    const titles = (host: MemoryHost) => beatsList(host).map(b => b.title);

    it('without beats offers the templates', () => {
      const host = createMemoryHost({ seed: SEED });
      open(host);
      expect(screen.getByText('No beats yet.')).toBeInTheDocument();
      const menu = screen.getByTestId('beats-template');
      const first = menu.querySelectorAll('option')[1]!;
      fireEvent.change(menu, { target: { value: first.value } });
      expect(beatsList(host).length).toBeGreaterThan(1);
      expect(screen.queryByText('No beats yet.')).toBeNull();
    });

    it('adds a beat and renames it in place', () => {
      const host = createMemoryHost({ seed: SEED });
      open(host);
      fireEvent.click(screen.getByTestId('beats-add-rail'));
      expect(titles(host)).toEqual(['New beat']);
      const input = screen.getByTestId('beat-name-input');
      expect(input).toHaveValue('New beat');
      fireEvent.change(input, { target: { value: '  Setup ' } });
      fireEvent.keyDown(input, { key: 'Enter' });
      expect(titles(host)).toEqual(['Setup']);
      expect(screen.queryByTestId('beat-name-input')).toBeNull();
      expect(screen.getAllByTestId('beat-group')).toHaveLength(1);
      // A new beat is left open.
      expect(screen.getByText('No scenes')).toBeInTheDocument();

      // Escape leaves the name alone.
      fireEvent.click(screen.getByTestId('beat-name'));
      fireEvent.change(screen.getByTestId('beat-name-input'), {
        target: { value: 'Other' },
      });
      fireEvent.keyDown(screen.getByTestId('beat-name-input'), {
        key: 'Escape',
      });
      expect(titles(host)).toEqual(['Setup']);
      expect(screen.getByTestId('beat-name')).toHaveTextContent('Setup');
    });

    it('moves a beat with the buttons, and removes it', () => {
      const host = createMemoryHost({ seed: SEED });
      createBeat(host, { title: 'One' });
      createBeat(host, { title: 'Two' });
      open(host);
      const up = screen.getAllByTitle('Move up');
      const down = screen.getAllByTitle('Move down');
      expect(up[0]).toBeDisabled();
      expect(down[1]).toBeDisabled();
      fireEvent.click(down[0]!);
      expect(titles(host)).toEqual(['Two', 'One']);
      fireEvent.click(screen.getAllByTestId('beat-remove')[0]!);
      expect(titles(host)).toEqual(['One']);
    });

    it('drags a beat onto another to reorder (web)', () => {
      const host = createMemoryHost({ seed: SEED });
      createBeat(host, { title: 'One' });
      createBeat(host, { title: 'Two' });
      createBeat(host, { title: 'Three' });
      open(host);
      const rows = screen
        .getAllByTestId('beat-group')
        .map(g => g.firstElementChild!);
      expect(rows[0]).toHaveAttribute('draggable', 'true');
      const transfer = dataTransfer();
      fireEvent.dragStart(rows[2]!, { dataTransfer: transfer });
      expect(transfer.setData).toHaveBeenCalled();
      // jsdom has no layout: the pointer is never above the row's middle, so the row lands after.
      fireEvent.dragOver(rows[0]!, { dataTransfer: transfer });
      expect(rows[0]!.className).toContain('border-b-2');
      fireEvent.drop(rows[0]!, { dataTransfer: transfer });
      expect(titles(host)).toEqual(['One', 'Three', 'Two']);
      expect(rows[0]!.className).not.toContain('border-b-2');
    });

    it('a scene row jumps to the script, and is assigned from its menu', () => {
      const host = createMemoryHost({ seed: SEED });
      createBeat(host, { title: 'One' });
      const props = open(host);
      const beat = beatsList(host)[0]!;
      const unassigned = screen.getByTestId('beat-unassigned');
      expect(unassigned).toHaveAttribute('data-beat', '__unassigned__');
      expect(screen.queryByTestId('beat-scene-row')).toBeNull();
      fireEvent.click(
        within(unassigned).getByRole('button', { name: 'Expand unassigned' })
      );
      const rows = screen.getAllByTestId('beat-scene-row');
      expect(rows).toHaveLength(2);
      expect(rows[0]).toHaveTextContent('INT. OFFICE - DAY');

      fireEvent.change(within(rows[0]!).getByTestId('beat-move'), {
        target: { value: beat.id },
      });
      expect(scenesByBeat(host).byBeat.get(beat.id)).toHaveLength(1);
      expect(scenesByBeat(host).unassigned).toHaveLength(1);

      const scene = host.model.scenes()[1]!;
      fireEvent.click(
        within(screen.getByTestId('beat-scene-row')).getByText(
          'EXT. STREET - NIGHT'
        )
      );
      expect(props.onJumpToScene).toHaveBeenCalledWith(String(scene.id));
      expect(screen.getByTestId('rail-scenes')).toHaveAttribute(
        'data-active',
        'true'
      );
    });

    it('dragging a scene onto another moves it in the script and into that beat (web)', () => {
      const host = createMemoryHost({ seed: SEED });
      createBeat(host, { title: 'One' });
      const beat = beatsList(host)[0]!;
      const [office, street] = host.model.scenes().map(s => String(s.id));
      open(host);
      fireEvent.click(
        screen.getByRole('button', { name: 'Expand unassigned' })
      );
      fireEvent.change(
        within(screen.getAllByTestId('beat-scene-row')[1]!).getByTestId(
          'beat-move'
        ),
        { target: { value: beat.id } }
      );
      fireEvent.click(screen.getByRole('button', { name: 'Expand beat' }));
      // The beat's scene (street) comes first in the list, then the unassigned one (office).
      const rows = screen.getAllByTestId('beat-scene-row');
      expect(rows[0]).toHaveTextContent('EXT. STREET - NIGHT');
      const transfer = dataTransfer();
      fireEvent.dragStart(rows[1]!, { dataTransfer: transfer });
      fireEvent.dragOver(rows[0]!, { dataTransfer: transfer });
      fireEvent.drop(rows[0]!, { dataTransfer: transfer });
      // Office now follows Street in the script, and joined Street's beat.
      expect(host.model.scenes().map(s => String(s.id))).toEqual([
        street,
        office,
      ]);
      expect(scenesByBeat(host).byBeat.get(beat.id)).toHaveLength(2);
      expect(screen.queryByTestId('beat-unassigned')).toBeNull();
    });
  });
});

describe('EntityDetailView', () => {
  it('a character: name, kind and scenes, skeleton with the aliases in Social', () => {
    const host = harvested();
    const quinn = entityOf(host, 'character');
    const props = detail(host, quinn.id);
    renderWithHost(<EntityDetailView {...props} />);
    const frame = screen.getByTestId('entity-detail');
    expect(frame).not.toHaveAttribute('data-stage-id');
    expect(screen.getByTestId('entity-name')).toHaveValue('QUINN');
    expect(screen.getByText('Character · 1 scene')).toBeInTheDocument();
    expect(screen.queryByTestId('entity-description')).toBeNull();
    expect(screen.queryByTestId('print-item')).toBeNull(); // no print seam

    const social = within(
      screen
        .getAllByTestId('skeleton-section')
        .find(s => s.getAttribute('data-section') === 'social')!
    );
    expect(social.getByText('Aliases')).toBeInTheDocument();
    const add = social.getByRole('button', { name: 'Add' });
    expect(add).toBeDisabled();
    fireEvent.change(social.getByLabelText('New alias'), {
      target: { value: ' Q ' },
    });
    fireEvent.click(add);
    expect(host.model.entity(quinn.id as never)!.aliases).toEqual(['Q']);
    // The find bar finds an alias by this attribute.
    const chip = frame.querySelector('[data-alias="Q"]')!;
    expect(chip).toHaveTextContent('Q');
    expect(social.getByLabelText('New alias')).toHaveValue('');
    fireEvent.click(social.getByRole('button', { name: 'Remove' }));
    expect(host.model.entity(quinn.id as never)!.aliases).toEqual([]);

    fireEvent.click(screen.getByRole('button', { name: 'Speaks' }));
    expect(props.onJumpTo).toHaveBeenCalledWith(
      host.model.occurrences(quinn.id)[0]!.elementId
    );
  });

  it('renames on blur, and shows a name changed in the document', () => {
    const host = harvested();
    const quinn = entityOf(host, 'character');
    renderWithHost(<EntityDetailView {...detail(host, quinn.id)} />);
    const name = screen.getByTestId('entity-name');
    fireEvent.change(name, { target: { value: '  ' } });
    fireEvent.blur(name);
    expect(host.model.entity(quinn.id as never)!.name).toBe('QUINN');
    fireEvent.change(name, { target: { value: 'QUINCY ' } });
    expect(host.model.entity(quinn.id as never)!.name).toBe('QUINN'); // not before blur
    fireEvent.blur(name);
    expect(host.model.entity(quinn.id as never)!.name).toBe('QUINCY');
    // A Replace from the find bar (or a collaborator) reaches the field.
    act(() => {
      host.execute([
        {
          id: 'entity.update',
          params: { entityId: quinn.id, patch: { name: 'QUENTIN' } },
        },
      ]);
    });
    expect(screen.getByTestId('entity-name')).toHaveValue('QUENTIN');
  });

  it('takes its texts from the host', () => {
    const host = harvested();
    renderWithHost(
      <EntityDetailView {...detail(host, entityOf(host, 'location').id)} />,
      {
        texts: {
          entityDetail: {
            description: 'Beschreibung',
            kindAndScenesOne: '{kind}: {count} Szene',
          },
        },
      }
    );
    expect(screen.getByLabelText('Beschreibung')).toBe(
      screen.getByTestId('entity-description')
    );
    expect(screen.getByText('Location: 1 Szene')).toBeInTheDocument();
  });

  it('"+ Add Age" adds a life stage; a staged character lists its stages', () => {
    const host = harvested();
    const quinn = entityOf(host, 'character');
    const props = detail(host, quinn.id);
    renderWithHost(<EntityDetailView {...props} />);
    expect(screen.queryByTestId('life-stages')).toBeNull();
    fireEvent.click(screen.getByTestId('add-age'));
    // The first one makes two stages: the character's own skeleton, and the new one.
    const stage = getStages(host.model.entity(quinn.id as never)!)[1]!;
    expect(props.onSelectStage).toHaveBeenCalledWith(stage.id);
    // Still on the character: its stages are listed in place of the skeleton.
    expect(screen.queryByTestId('skeleton-editor')).toBeNull();
    expect(screen.getByText('Aliases')).toBeInTheDocument();
    fireEvent.click(
      within(screen.getByTestId('life-stages')).getAllByText('New')[1]!
    );
    expect(props.onSelectStage).toHaveBeenLastCalledWith(stage.id);
  });

  it('a life stage: its skeleton alone, deleted after a confirmation', () => {
    const host = harvested();
    const quinn = entityOf(host, 'character');
    const stageId = addAge(host, quinn);
    const props = detail(host, quinn.id, { stageId });
    renderWithHost(<EntityDetailView {...props} />);
    expect(screen.getByTestId('entity-detail')).toHaveAttribute(
      'data-stage-id',
      stageId
    );
    expect(screen.getByTestId('stage-heading')).toHaveTextContent(
      'QUINN · Age New'
    );
    expect(screen.queryByTestId('entity-name')).toBeNull();
    const age = screen.getByTestId('skeleton-field-age');
    fireEvent.change(age, { target: { value: '50' } });
    fireEvent.blur(age);
    expect(screen.getByTestId('stage-heading')).toHaveTextContent(
      'QUINN · Age 50'
    );
    fireEvent.click(screen.getByText('← QUINN'));
    expect(props.onSelectStage).toHaveBeenLastCalledWith(null);

    fireEvent.click(screen.getByRole('button', { name: 'Delete this stage' }));
    expect(
      screen.getByText('Delete this life stage? This cannot be undone.')
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete this stage' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete stage' }));
    expect(getStages(host.model.entity(quinn.id as never)!)).toHaveLength(1);
    expect(props.onSelectStage).toHaveBeenLastCalledWith(null);
  });

  it('a location: setting toggles, description commits on blur', () => {
    const host = harvested();
    const office = entityOf(host, 'location');
    renderWithHost(<EntityDetailView {...detail(host, office.id)} />);
    const setting = () =>
      (host.model.entity(office.id as never)!.fields as any).setting;
    const int = screen.getByTestId('location-setting-int');
    const ext = screen.getByTestId('location-setting-ext');
    expect(int).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(int);
    expect(setting()).toBe('int');
    expect(int).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(ext);
    expect(ext).toHaveAttribute('aria-pressed', 'true');
    expect(int).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(ext);
    expect(setting() ?? null).toBeNull();
    expect(ext).toHaveAttribute('aria-pressed', 'false');

    const description = screen.getByTestId('entity-description');
    fireEvent.change(description, { target: { value: 'Grey cubicles.' } });
    fireEvent.blur(description);
    expect(host.model.entity(office.id as never)!.description.plain).toBe(
      'Grey cubicles.'
    );
    expect(screen.queryByText('Aliases')).toBeNull();
    expect(screen.queryByTestId('add-age')).toBeNull();
  });

  it('an entity used in the script is deleted only after a confirmation', () => {
    const real = harvested();
    const office = entityOf(real, 'location');
    // The document refuses an unforced delete of an entity a tag points at.
    const host = Object.create(real) as MemoryHost;
    host.execute = (commands, options) =>
      commands[0]!.id === 'entity.delete' &&
      !(commands[0]!.params as { force?: boolean }).force
        ? ({ ok: false, detail: { tagIds: ['tag_1'] } } as never)
        : real.execute(commands, options);
    const props = detail(host, office.id);
    renderWithHost(<EntityDetailView {...props} />);
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(props.onDeleted).not.toHaveBeenCalled();
    expect(
      screen.getByText(/This entity is used elsewhere/)
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Delete anyway' }));
    expect(props.onDeleted).toHaveBeenCalled();
    expect(host.model.entity(office.id as never)).toBeFalsy();
  });

  it('an entity that is gone: tells the caller and draws nothing', () => {
    const host = harvested();
    const props = detail(host, 'no-such-entity');
    renderWithHost(<EntityDetailView {...props} />);
    expect(props.onDeleted).toHaveBeenCalled();
    expect(screen.queryByTestId('entity-detail')).toBeNull();
  });

  it('a stage that is gone falls back to the entity', () => {
    const host = harvested();
    const props = detail(host, entityOf(host, 'character').id, {
      stageId: 'no-such-stage',
    });
    renderWithHost(<EntityDetailView {...props} />);
    expect(props.onSelectStage).toHaveBeenCalledWith(null);
    expect(screen.queryByTestId('entity-detail')).toBeNull();
  });

  it('a note: title and text, deleted after a confirmation', () => {
    const host = harvested();
    const noteId = addNote(host)!;
    const props = detail(host, noteId);
    renderWithHost(<EntityDetailView {...props} />);
    const title = screen.getByTestId('note-title');
    fireEvent.change(title, { target: { value: 'Research' } });
    fireEvent.blur(title);
    const body = screen.getByTestId('note-body');
    expect(body.tagName).toBe('TEXTAREA');
    fireEvent.change(body, { target: { value: 'Lighthouses.' } });
    fireEvent.blur(body);
    const note = host.model.entity(noteId as never)!;
    expect(note.name).toBe('Research');
    expect(note.description.plain).toBe('Lighthouses.');
    expect(screen.queryByText('Appears in')).toBeNull();

    fireEvent.click(screen.getByTestId('note-delete'));
    expect(props.onDeleted).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('note-delete-confirm'));
    expect(props.onDeleted).toHaveBeenCalled();
    expect(host.model.entity(noteId as never)).toBeFalsy();
  });

  it('the Story record: one item at a time; a subplot is added and deleted', () => {
    const host = harvested();
    ensureStoryEntity(host);
    const story = findStoryEntity(host)!;
    const props = detail(host, story.id, { stageId: 'theme' });
    const view = renderWithHost(<EntityDetailView {...props} />);
    const theme = screen.getByTestId('story-field-theme');
    fireEvent.change(theme, { target: { value: 'Trust' } });
    fireEvent.blur(theme);
    expect(getTheme(findStoryEntity(host)!)).toBe('Trust');
    expect(screen.queryByTestId('add-subplot')).toBeNull();
    expect(screen.queryByTestId('entity-name')).toBeNull();

    view.rerender(<EntityDetailView {...props} stageId='plot' />);
    expect(screen.getByTestId('story-field-plot-main').tagName).toBe(
      'TEXTAREA'
    );
    fireEvent.click(screen.getByTestId('add-subplot'));
    const subplot = getSubplots(findStoryEntity(host)!)[0]!;
    expect(props.onSelectStage).toHaveBeenLastCalledWith(
      `subplot:${subplot.id}`
    );

    view.rerender(
      <EntityDetailView {...props} stageId={`subplot:${subplot.id}`} />
    );
    const name = screen.getByTestId('story-field-subplot-name');
    fireEvent.change(name, { target: { value: ' ' } });
    fireEvent.blur(name);
    expect(getSubplots(findStoryEntity(host)!)[0]!.name).toBe(
      'Untitled subplot'
    );
    fireEvent.change(screen.getByTestId('story-field-subplot-text'), {
      target: { value: 'The ledger goes missing.' },
    });
    fireEvent.blur(screen.getByTestId('story-field-subplot-text'));
    expect(getSubplots(findStoryEntity(host)!)[0]!.text).toBe(
      'The ledger goes missing.'
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Delete this subplot' })
    );
    fireEvent.click(screen.getByRole('button', { name: 'Delete subplot' }));
    expect(getSubplots(findStoryEntity(host)!)).toHaveLength(0);
    expect(props.onSelectStage).toHaveBeenCalledWith('plot');
  });

  it('print is a seam: asked first, and "nothing to print" is said', () => {
    const host = harvested();
    const noteId = addNote(host)!;
    const onPrintItem = vi.fn<(...args: unknown[]) => boolean | void>(
      () => false
    );
    const canPrintItem = vi.fn(() => true);
    const props = detail(host, noteId, {
      scriptTitle: 'The Script',
      onPrintItem,
      canPrintItem,
    });
    const view = renderWithHost(<EntityDetailView {...props} />);
    const print = screen.getByTestId('print-item');
    expect(print).toHaveAttribute('title', 'Print this, or save it as a PDF');
    expect(canPrintItem.mock.calls[0]).toEqual([
      expect.objectContaining({ id: noteId }),
      null,
    ]);
    expect(screen.queryByTestId('print-item-empty')).toBeNull();
    fireEvent.click(print);
    expect(onPrintItem).toHaveBeenCalledWith(noteId, null, 'The Script');
    expect(screen.getByTestId('print-item-empty')).toHaveTextContent(
      'Nothing written here yet.'
    );
    onPrintItem.mockReturnValue(undefined);
    fireEvent.click(print);
    expect(screen.queryByTestId('print-item-empty')).toBeNull();

    canPrintItem.mockReturnValue(false);
    view.rerender(<EntityDetailView {...props} />);
    expect(screen.queryByTestId('print-item')).toBeNull();
  });

  it('forwards the image seams to the reference sheet', () => {
    const host = harvested();
    const prop = host.execute([
      { id: 'entity.create', params: { kind: 'prop', name: 'The ledger' } },
    ]);
    expect(prop.ok).toBe(true);
    const pickImage = vi.fn(async () => null);
    renderWithHost(
      <EntityDetailView
        {...detail(host, entityOf(host, 'prop').id, {
          imageSeams: { pickImage },
        })}
      />
    );
    expect(screen.getByTestId('prop-appearance')).toBeInTheDocument();
    expect(screen.getByText('Not used anywhere yet.')).toBeInTheDocument();
  });
});

// What the web library rendered before the merge with React Native: the
// markup, names and attributes the Playwright suite and assistive technology
// read.
describe('catalog: the web markup', () => {
  it('the rail is a nav that scrolls, the list is the scroller, headings are h3', () => {
    const host = harvested();
    renderWithHost(<EditorSidebar {...sidebar(host)} />);
    const rail = screen.getByTestId('sidebar-rail');
    expect(rail.tagName).toBe('NAV');
    expect(rail).not.toHaveAttribute('role');
    expect(rail.className).toContain('overflow-y-auto');
    expect(screen.getByTestId('sidebar-list').className).toContain(
      'overflow-y-auto'
    );
    expect(screen.getByTestId('scenes-section').tagName).toBe('SECTION');
    expect(
      screen.getByRole('heading', { level: 3, name: 'Scenes' })
    ).toBeInTheDocument();
    // The open section is dark on light, not the brand colour.
    expect(screen.getByTestId('rail-scenes').className).toContain(
      'bg-foreground'
    );
  });

  it('a list\'s "+" is the glyph with a title; Refresh has its long title', () => {
    const host = harvested();
    renderWithHost(<EditorSidebar {...sidebar(host)} />);
    fireEvent.click(screen.getByTestId('rail-location'));
    const add = screen.getByTitle('Add Location');
    expect(add.tagName).toBe('BUTTON');
    expect(add).toHaveTextContent('+');
    expect(add).not.toHaveAttribute('aria-label');
    expect(screen.getByText('Refresh').closest('button')).toHaveAttribute(
      'title',
      expect.stringContaining('harvesting only runs once')
    );
    fireEvent.click(screen.getByTestId('rail-story'));
    expect(
      screen
        .getByTestId('catalog-story-group')
        .querySelector('button[title="Add subplot"]')
    ).not.toBeNull();
  });

  it('a branch: the arrow is named by its glyph, the whole row selects', () => {
    const host = harvested();
    const props = sidebar(host);
    renderWithHost(<EditorSidebar {...props} />);
    fireEvent.click(screen.getByTestId('rail-story'));
    const group = within(screen.getByTestId('catalog-story-group'));
    const caret = group.getByRole('button', { name: '▸' });
    expect(caret).not.toHaveAttribute('aria-label');
    const story = findStoryEntity(host)!;
    vi.mocked(props.onSelectEntity).mockClear();
    fireEvent.click(caret); // opens, selects nothing
    expect(props.onSelectEntity).not.toHaveBeenCalled();
    expect(group.getByRole('button', { name: '▾' })).toBeInTheDocument();
    fireEvent.click(group.getByText('Plot'));
    expect(props.onSelectEntity).toHaveBeenLastCalledWith(story.id, 'plot');
  });

  it('beats: named arrows, the drag carries the id, menus keep their names', () => {
    const host = createMemoryHost({ seed: SEED });
    renderWithHost(<EditorSidebar {...sidebar(host)} />);
    fireEvent.click(screen.getByTestId('rail-beats'));
    expect(screen.getByTestId('beats-section').tagName).toBe('SECTION');
    const template = screen.getByTestId('beats-template');
    expect(template).toHaveAccessibleName('Start from a template');
    act(() => {
      createBeat(host, { title: 'One' });
    });
    const beat = beatsList(host)[0]!;
    const group = screen.getByTestId('beat-group');
    expect(group).toHaveAttribute('data-beat', beat.id);
    expect(
      within(group).getByRole('button', { name: 'Expand beat' })
    ).toHaveTextContent('▸');
    expect(within(group).getByTitle('Move up')).toBeDisabled();
    expect(
      within(group).getByTitle(
        'Remove beat (its scenes stay in the script, just unassigned)'
      )
    ).toBeInTheDocument();
    const setData = vi.fn();
    fireEvent.dragStart(group.firstElementChild!, {
      dataTransfer: { setData, effectAllowed: '' },
    });
    expect(setData).toHaveBeenCalledWith('text/plain', beat.id);
    fireEvent.click(screen.getByRole('button', { name: 'Expand unassigned' }));
    expect(screen.getAllByTestId('beat-move')[0]).toHaveAccessibleName(
      'Assign scene to beat'
    );
  });

  it('the detail: fields sit in labels, lists are lists, headings are h4', () => {
    const host = harvested();
    const quinn = entityOf(host, 'character');
    host.execute([
      { id: 'entity.addAlias', params: { entityId: quinn.id, alias: 'Q' } },
    ]);
    addAge(host, quinn);
    renderWithHost(<EntityDetailView {...detail(host, quinn.id)} />);
    const name = screen.getByLabelText('Name');
    expect(name).toBe(screen.getByTestId('entity-name'));
    expect(name.closest('label')).not.toBeNull();
    expect(name).not.toHaveAttribute('aria-label');
    const aliases = screen.getByTestId('entity-aliases');
    expect(aliases.tagName).toBe('UL');
    const alias = aliases.querySelector('li > [data-alias="Q"]')!;
    expect(alias).toHaveTextContent('Q');
    const stages = screen.getByTestId('life-stages');
    expect(stages.tagName).toBe('UL');
    expect(stages.querySelectorAll('li > button').length).toBeGreaterThan(0);
    expect(
      screen.getByRole('heading', { level: 4, name: 'Aliases' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 4, name: 'Appears in' })
    ).toBeInTheDocument();
    expect(
      screen.getByTestId('entity-detail').firstElementChild!.className
    ).toContain('overflow-y-auto');
  });

  it('a life stage: the heading is a paragraph with the stage on the frame', () => {
    const host = harvested();
    const quinn = entityOf(host, 'character');
    const stageId = addAge(host, quinn);
    renderWithHost(
      <EntityDetailView {...detail(host, quinn.id, { stageId })} />
    );
    const heading = screen.getByTestId('stage-heading');
    expect(heading.tagName).toBe('P');
    expect(heading).toHaveTextContent(/^Quinn · Age /i);
    expect(screen.getByTestId('entity-detail')).toHaveAttribute(
      'data-stage-id',
      stageId
    );
  });
});
