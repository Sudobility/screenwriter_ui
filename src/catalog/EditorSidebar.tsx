import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  ENTITY_KINDS,
  type EntityKind,
  type EntityView,
  type SceneView,
} from '@sudobility/writing_core';
import {
  defaultSpellingPolicy,
  Navigator,
  type ScriptEditorHost,
} from '@sudobility/writing_ui';
import {
  BEAT_TEMPLATES,
  addNote,
  addSubplot,
  beatsList,
  clearLegacyStoryboards,
  createBeat,
  deleteBeat,
  ensureStoryEntity,
  findStoryEntity,
  getStages,
  getSubplots,
  isNote,
  isStoryEntity,
  kindLabel,
  listNotes,
  moveSceneInScript,
  reorderBeat,
  sceneCountOf,
  scenesByBeat,
  seedBeatTemplate,
  setSceneBeat,
  stageLabel,
  storyboardList,
  updateBeat,
} from '@sudobility/screenwriter_lib';
import {
  Box,
  ReorderItem,
  ReorderList,
  ScrollArea,
  Tooltip,
  cn,
} from '@sudobility/ui/components';
import { ChipSelect, OutlineButton, useModelTick } from '../common';
import { Icon, useTexts } from '../host';
import type { ScreenwriterIconName } from '../icons';
import { Field } from '../common/Field';
import { DynamicText } from '../common/DynamicText';
import { fill, plural } from '../texts';
import {
  CatalogButton,
  CatalogHeading,
  CatalogItem,
  MUTED_XS,
  WEB,
} from './parts';

type SpecialSection =
  'beats' | 'scenes' | 'storyboards' | 'story' | 'notes' | 'more';
/** The top-level nav is one of these, chosen in the icon rail; the list beside it shows that section's items. */
type Section = SpecialSection | EntityKind;

/** Character and Location are always offered (the two kinds the script itself can harvest); every other kind
 * only once it has an entity, or through the rail's "+" item. */
const ALWAYS_KINDS: readonly EntityKind[] = ['character', 'location'];

/** An icon per entity kind for the rail; `cube` is the neutral one for the kinds without their own. */
const KIND_ICONS: Partial<Record<EntityKind, ScreenwriterIconName>> = {
  character: 'users',
  location: 'mapPin',
  prop: 'cube',
  wardrobe: 'swatch',
  makeupHair: 'sparkles',
  vehicle: 'truck',
  animal: 'tag',
  setDressing: 'home',
  greenery: 'tag',
  specialEffect: 'fire',
  visualEffect: 'sparkles',
  mechanicalEffect: 'cog',
  stunt: 'bolt',
  sound: 'speakerWave',
  music: 'musicalNote',
  camera: 'camera',
  specialEquipment: 'wrench',
  backgroundActor: 'userPlus',
  security: 'shieldCheck',
  additionalLabor: 'wrench',
  animalHandler: 'tag',
  artDepartment: 'paintBrush',
  unit: 'rectangleGroup',
  scriptDay: 'calendarDays',
  sequence: 'listBullet',
  misc: 'tag',
};
const kindIcon = (k: EntityKind): ScreenwriterIconName =>
  KIND_ICONS[k] ?? 'cube';

const NO_BEAT = '__none__';
const UNASSIGNED = 'beat:__unassigned__';
/** A row that can be picked up: the grab cursor is the web's. */
const GRAB = WEB ? 'cursor-grab active:cursor-grabbing' : '';

/** The name field of an "add" row: the old plain bordered input (no focus colour of its own). */
const NAME_FIELD = 'min-w-0 flex-1 bg-card text-sm';

/**
 * A row of the beats list (the contract's `ReorderItem`). Web: the browser's
 * drag and drop; the row being dragged fades, and where it would land is a
 * line on that edge of the row under it. React Native: nothing is dragged
 * (the lists hide the contract's move buttons): the rows' own move up /
 * down buttons and the "assign to beat" picker do those jobs.
 */
const DRAG_ROW = {
  draggingClassName: 'opacity-40',
  beforeClassName: 'border-t-2 border-t-foreground',
  afterClassName: 'border-b-2 border-b-foreground',
};
/** The scene rows of every beat are one group: a scene is dropped among another beat's scenes. */
const SCENE_ROWS = 'beat-scenes';

export interface EditorSidebarProps {
  host: ScriptEditorHost;
  selectedEntityId: string | null;
  /** A character's life stage, or the Story item (`theme`, `plot`, `subplot:<id>`, ...). */
  selectedStageId: string | null;
  onSelectEntity(entityId: string, stageId?: string | null): void;
  onJumpToScene(elementId: string): void;
  /** The Scenes section was chosen: show the script. */
  onShowScript(): void;
  /** The Beats section was chosen: show the beats board. */
  onShowBeats(): void;
  onSelectStoryboard(sceneId: string): void;
  selectedStoryboardSceneId: string | null;
}

/** The "+" of a list's heading or of a branch: the old libraries' own glyph, with its tooltip. */
function HeaderAdd({
  title,
  testID,
  onClick,
  small,
}: {
  title: string;
  testID?: string;
  onClick(): void;
  /** Inside a row (the plot's "+"): the row's text size on the web. */
  small?: boolean;
}) {
  return (
    <CatalogButton
      title={title}
      testID={testID}
      onClick={onClick}
      className='flex flex-row items-center px-1'
    >
      <DynamicText
        className={cn(
          'text-muted-foreground',
          WEB
            ? cn(
                'hover:text-foreground',
                small ? 'text-sm' : 'text-base leading-none'
              )
            : 'text-lg leading-5'
        )}
      >
        +
      </DynamicText>
    </CatalogButton>
  );
}

/**
 * The open / closed arrow of a branch: the glyph both old libraries drew. On
 * the web it is the button's name unless `label` is given (the e2e suite
 * presses "▸"); React Native always has `label`.
 */
function Caret({
  open,
  label,
  webLabel = false,
  onClick,
}: {
  open: boolean;
  label: string;
  /** Web: `label` is the accessible name (the beats list); otherwise the glyph is. */
  webLabel?: boolean;
  onClick(): void;
}) {
  return (
    <CatalogButton
      label={WEB && !webLabel ? undefined : label}
      hitSlop
      onClick={onClick}
      // React Native: 14 points wide, and the 6 to press on either side.
      className={WEB ? 'w-3 shrink-0' : 'w-[26px]'}
    >
      <DynamicText className='text-xs text-muted-foreground'>
        {open ? '▾' : '▸'}
      </DynamicText>
    </CatalogButton>
  );
}

/** The scrolling list beside the rail: on the web the test id is on the element that scrolls. */
function ListScroller({ children }: { children: ReactNode }) {
  if (WEB) {
    return (
      <Box
        testID='sidebar-list'
        className='min-h-0 min-w-0 flex-1 overflow-y-auto'
      >
        {children}
      </Box>
    );
  }
  return (
    <Box testID='sidebar-list' className='flex min-h-0 min-w-0 flex-1 flex-col'>
      <ScrollArea className='min-h-0 flex-1'>
        <Box className='flex flex-col'>{children}</Box>
      </ScrollArea>
    </Box>
  );
}

/**
 * The editor's left navigation, in two levels: a vertical icon rail is the
 * top level (Beats, Scenes, Storyboards, Story, Notes, then one icon per
 * visible entity kind, then "+" to add another kind), and choosing one shows
 * that section's list beside it.
 *
 * Choosing an item of a list is a master/detail selection the caller owns:
 * an entity shows its `EntityDetailView` in place of the script, a scene
 * jumps the script, a storyboard scene shows its detail. The rail's open
 * section is this component's own state, but it follows a selection made
 * elsewhere (the find bar opening an entity, a new entity being selected);
 * choosing Scenes brings the script back (`onShowScript`).
 *
 * A character with life stages is a branch of the Characters list; the Story
 * record and the notes have their own sections. Keep it mounted (it owns the
 * open branches).
 *
 * Beats: on the web a beat row is dragged to reorder, and a scene row is
 * dragged to move the scene in the script (and into the beat it is dropped
 * in). React Native has no dragging: the move up / down buttons and the
 * "assign to beat" picker remain.
 */
export function EditorSidebar({
  host,
  selectedEntityId,
  selectedStageId,
  onSelectEntity,
  onJumpToScene,
  onShowScript,
  onShowBeats,
  onSelectStoryboard,
  selectedStoryboardSceneId,
}: EditorSidebarProps) {
  useModelTick(host);
  const t = useTexts().editorSidebar;
  const [active, setActive] = useState<Section>('scenes');
  // Branches inside a list only (a character's life stages, the plot's subplots, a beat's scenes).
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [addingKind, setAddingKind] = useState<EntityKind | null>(null);
  const [newName, setNewName] = useState('');
  const [pickingOtherKind, setPickingOtherKind] = useState(false);
  const [otherKind, setOtherKind] = useState<EntityKind | ''>('');
  const [otherName, setOtherName] = useState('');
  const [renamingBeat, setRenamingBeat] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Refresh characters and locations from the script once per mount, so a document that was never rebuilt
  // does not show an empty catalog. Harmless to repeat: a harvest that finds nothing new writes nothing.
  useEffect(() => {
    host.execute([{ id: 'entity.rebuild', params: {} }], {
      kind: 'local-command',
    });
    ensureStoryEntity(host);
    clearLegacyStoryboards(host);
  }, [host]);

  // The Story record and the notes have their own sections, never rows of a kind.
  const all = host.model
    .entities()
    .filter(e => !isStoryEntity(e) && !isNote(e));
  const notes = listNotes(host);
  // Storyboards hang off shots; the list is by scene.
  const storyboards = (() => {
    const byScene = new Map<
      string,
      { sceneId: string; heading: string; shots: number }
    >();
    for (const item of storyboardList(host)) {
      const cur = byScene.get(item.sceneId) ?? {
        sceneId: item.sceneId,
        heading: item.sceneHeading,
        shots: 0,
      };
      cur.shots += 1;
      byScene.set(item.sceneId, cur);
    }
    return [...byScene.values()];
  })();
  const sceneCount = host.model.scenes().length;
  const storyEntity = findStoryEntity(host);
  const subplots = storyEntity ? getSubplots(storyEntity) : [];
  const storySelected = !!storyEntity && selectedEntityId === storyEntity.id;
  const plotOpen =
    expanded.has('__plot__') ||
    (storySelected &&
      (selectedStageId === 'plot' ||
        !!selectedStageId?.startsWith('subplot:')));
  const openStoryItem = (key: string) => {
    ensureStoryEntity(host);
    const e = findStoryEntity(host);
    if (e) onSelectEntity(e.id, key);
  };
  const byKind = useMemo(() => {
    const m = new Map<EntityKind, EntityView[]>();
    for (const e of all) m.set(e.kind, [...(m.get(e.kind) ?? []), e]);
    return m;
  }, [all]);
  const visibleKinds = ENTITY_KINDS.filter(
    k => ALWAYS_KINDS.includes(k) || (byKind.get(k)?.length ?? 0) > 0
  );
  const otherKinds = ENTITY_KINDS.filter(k => !visibleKinds.includes(k));

  // Follow a selection made elsewhere, so the rail shows the list the selected item is in. No selection means
  // the script is on screen: the rail stays where the writer left it.
  useEffect(() => {
    if (selectedStoryboardSceneId) {
      setActive('storyboards');
      return;
    }
    if (!selectedEntityId) return;
    const e = host.model.entity(selectedEntityId as never);
    if (!e) return;
    if (isStoryEntity(e)) setActive('story');
    else if (isNote(e)) setActive('notes');
    else setActive(e.kind);
  }, [selectedEntityId, selectedStoryboardSceneId, host]);

  const run = (id: string, params: Record<string, unknown>) => {
    const r = host.execute([{ id, params }], { kind: 'local-command' });
    if (!r.ok) {
      setError(fill(t.commandFailed, { command: id }));
      return { ok: false as const, detail: r.detail };
    }
    setError(null);
    const first = r.results[0];
    return { ok: true as const, effects: (first?.ok && first.effects) || [] };
  };

  const toggle = (key: string) =>
    setExpanded(cur => {
      const next = new Set(cur);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  const ensureExpanded = (key: string) => {
    if (!expanded.has(key)) toggle(key);
  };

  const addEntity = (kind: EntityKind, name: string, onDone: () => void) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const res = run('entity.create', { kind, name: trimmed });
    if (res.ok) {
      onDone();
      const created = res.effects.find(e => e.kind === 'entityCreated');
      if (created) onSelectEntity(created.id, null); // selecting it moves the rail to this kind
    } else if (res.detail?.existingId) {
      setError(fill(t.duplicateName, { name: trimmed }));
    }
  };

  // Choosing a rail section. Scenes is the script, so it brings the editor back; Beats shows the board; the
  // others open their first item (if any), so the detail matches the section. Story is left out on purpose:
  // its detail is one field at a time, opened from the list.
  const selectSection = (key: Section) => {
    setActive(key);
    setError(null);
    if (key !== 'more') {
      setPickingOtherKind(false);
      setOtherKind('');
      setOtherName('');
    }
    if (key === 'scenes') {
      onShowScript();
    } else if (key === 'beats') {
      onShowBeats();
    } else if (key === 'storyboards') {
      const first = storyboards[0];
      if (first) onSelectStoryboard(first.sceneId);
    } else if (key === 'notes') {
      if (notes[0]) onSelectEntity(notes[0].id, null);
    } else if (key !== 'more' && key !== 'story') {
      const first = byKind.get(key)?.[0];
      if (first) onSelectEntity(first.id, null);
    }
  };

  const railItems: {
    key: Section;
    label: string;
    icon: ScreenwriterIconName;
    count?: number;
  }[] = [
    { key: 'beats', label: t.beats, icon: 'rectangleGroup' },
    { key: 'scenes', label: t.scenes, icon: 'film', count: sceneCount },
    { key: 'storyboards', label: t.storyboards, icon: 'squares2X2' },
    { key: 'story', label: t.story, icon: 'bookOpen' },
    { key: 'notes', label: t.notes, icon: 'pencilSquare', count: notes.length },
    ...visibleKinds.map(k => ({
      key: k as Section,
      label: kindLabel(k),
      icon: kindIcon(k),
      count: byKind.get(k)?.length ?? 0,
    })),
    ...(otherKinds.length > 0
      ? [
          {
            key: 'more' as Section,
            label: t.addOtherKind,
            icon: 'plus' as const,
          },
        ]
      : []),
  ];

  const railButton = (item: (typeof railItems)[number]) => {
    const on = active === item.key;
    const button = (
      <CatalogButton
        key={item.key}
        label={item.label}
        active={on}
        // The web e2e suite presses `rail-<section>`; React Native's rail buttons all were `rail`.
        testID={WEB ? `rail-${item.key}` : 'rail'}
        onClick={() => selectSection(item.key)}
        className={cn(
          'relative flex h-9 w-9 shrink-0 flex-row items-center justify-center',
          WEB ? 'rounded' : 'rounded-md',
          // Both old libraries drew the open section dark on light, not in the brand colour.
          on ? 'bg-foreground' : 'hover:bg-foreground/10'
        )}
      >
        <Icon
          name={item.icon}
          className={cn(
            'h-5 w-5',
            on ? 'text-background' : 'text-muted-foreground'
          )}
        />
        {item.count ? (
          <Box className='absolute -right-0.5 -top-0.5 flex h-4 min-w-4 flex-row items-center justify-center rounded-full bg-secondary px-1'>
            <DynamicText className='text-[10px] leading-4 text-secondary-foreground'>
              {item.count}
            </DynamicText>
          </Box>
        ) : null}
      </CatalogButton>
    );
    // A tooltip on hover is the web's; React Native's rail had none.
    return WEB ? (
      <Tooltip
        key={item.key}
        content={item.label}
        placement='right'
        delayShow={150}
      >
        {button}
      </Tooltip>
    ) : (
      button
    );
  };

  const sectionHeader = (label: string, right?: ReactNode) => (
    <Box className='flex flex-row items-center gap-2 border-b border-border px-3 py-2'>
      <CatalogHeading as='h3' className='flex-1'>
        {label}
      </CatalogHeading>
      {right}
    </Box>
  );

  const count = (n: number | string) => (
    <DynamicText className={MUTED_XS}>{n}</DynamicText>
  );

  /**
   * A row that is a branch: the row selects it, its arrow opens it. On the
   * web the arrow is named by its glyph, as it was.
   */
  const branchRow = (o: {
    open: boolean;
    selected: boolean;
    label: string;
    onToggle(): void;
    onSelect(): void;
    right?: ReactNode;
  }) => (
    <Box
      onClick={o.onSelect}
      className={cn(
        'flex flex-row items-center gap-1 py-1.5 pl-4 pr-3',
        WEB ? 'cursor-pointer' : '',
        // Selected is the theme's accent surface; a pointer over another row is muted.
        o.selected ? 'bg-accent' : WEB ? 'hover:bg-muted' : ''
      )}
    >
      <Caret
        open={o.open}
        label={o.open ? t.collapse : t.expand}
        onClick={o.onToggle}
      />
      <DynamicText
        className={cn(
          'flex-1 text-sm',
          o.selected ? 'text-accent-foreground' : 'text-foreground',
          WEB && o.selected ? 'font-medium' : ''
        )}
      >
        {o.label}
      </DynamicText>
      {o.right}
    </Box>
  );

  const kindList = (k: EntityKind) => {
    const entities = byKind.get(k) ?? [];
    const submit = () =>
      addEntity(k, newName, () => {
        setNewName('');
        setAddingKind(null);
      });
    return (
      <Box
        testID='catalog-kind-group'
        data={{ kind: k }}
        className='flex flex-col'
      >
        {sectionHeader(
          kindLabel(k),
          <>
            {count(entities.length)}
            {k === 'character' || k === 'location' ? (
              <CatalogButton
                title={t.refreshHint}
                onClick={() => run('entity.rebuild', {})}
                className='flex flex-row'
              >
                <DynamicText
                  className={cn(MUTED_XS, WEB ? 'hover:text-foreground' : '')}
                >
                  {t.refresh}
                </DynamicText>
              </CatalogButton>
            ) : null}
            <HeaderAdd
              title={fill(t.addKind, { kind: kindLabel(k) })}
              onClick={() => {
                setAddingKind(k);
                setNewName('');
              }}
            />
          </>
        )}
        {entities.map(en => {
          const stages = k === 'character' ? getStages(en) : [];
          if (stages.length === 0) {
            return (
              <CatalogItem
                key={en.id}
                selected={selectedEntityId === en.id && !selectedStageId}
                onClick={() => onSelectEntity(en.id, null)}
                label={en.name}
                description={plural(
                  sceneCountOf(host, en.id),
                  t.sceneCountOne,
                  t.sceneCountOther
                )}
              />
            );
          }
          // Open while the character or one of its stages is selected: "+ Add Age" selects a stage, which
          // must then be visible, and so must its siblings.
          const branchOpen = expanded.has(en.id) || selectedEntityId === en.id;
          return (
            <Box key={en.id} className='flex flex-col'>
              {branchRow({
                open: branchOpen,
                selected: selectedEntityId === en.id && !selectedStageId,
                label: en.name,
                onToggle: () => toggle(en.id),
                onSelect: () => onSelectEntity(en.id, null),
              })}
              {branchOpen
                ? stages.map(s => (
                    <CatalogItem
                      key={s.id}
                      nested
                      selected={
                        selectedEntityId === en.id && selectedStageId === s.id
                      }
                      onClick={() => onSelectEntity(en.id, s.id)}
                      label={stageLabel(s)}
                    />
                  ))
                : null}
            </Box>
          );
        })}
        {addingKind === k ? (
          <Box
            className={cn(
              'flex flex-row gap-2 px-3 py-1.5',
              WEB ? '' : 'items-center'
            )}
          >
            <Field
              autoFocus
              spellCheck={defaultSpellingPolicy.entityName(k)}
              // Web: never the browser's autocorrect. React Native: with the spelling check, as it was.
              autoCorrect={WEB ? false : defaultSpellingPolicy.entityName(k)}
              aria-label={fill(t.newKindName, { kind: kindLabel(k) })}
              placeholder={t.namePlaceholder}
              className={NAME_FIELD}
              value={newName}
              onChange={setNewName}
              onSubmit={submit}
            />
            <OutlineButton
              label={t.add}
              testID='entity-add'
              disabled={!newName.trim()}
              onClick={submit}
            />
          </Box>
        ) : null}
      </Box>
    );
  };

  const beatsSection = () => {
    const beats = beatsList(host);
    const { byBeat, unassigned } = scenesByBeat(host);
    const commitRename = () => {
      if (renamingBeat)
        updateBeat(host, renamingBeat.id, { title: renamingBeat.name.trim() });
      setRenamingBeat(null);
    };
    const beatOptions = [
      ...beats.map(o => ({ value: o.id, label: o.title || t.untitledBeat })),
      { value: NO_BEAT, label: t.unassigned },
    ];
    const beatIcon = WEB
      ? 'h-3.5 w-3.5 text-muted-foreground'
      : 'h-[15px] w-[15px] text-muted-foreground';
    // One scene row (of a beat or of Unassigned): press to jump, drag to move it in the script (web), pick
    // its beat. `current` is the scene's beat, or null.
    const sceneRow = (s: SceneView, current: string | null) => {
      const id = String(s.id);
      return (
        <ReorderItem
          key={id}
          id={id}
          testID='beat-scene-row'
          className={cn(
            'flex flex-row items-center gap-2 py-1 pl-10 pr-3',
            WEB ? 'hover:bg-muted' : '',
            GRAB
          )}
          {...DRAG_ROW}
        >
          <CatalogButton
            onClick={() => {
              onJumpToScene(id);
              setActive('scenes');
            }}
            className='flex min-w-0 flex-1 flex-row'
          >
            <DynamicText
              numberOfLines={1}
              className={cn(
                'min-w-0 flex-1 text-left text-foreground',
                WEB ? 'text-sm' : 'text-[13px]'
              )}
            >
              <DynamicText
                className={cn('text-muted-foreground', WEB ? 'mr-1.5' : '')}
              >
                {s.number ?? (s.index >= 0 ? s.index + 1 : '')}
                {WEB ? '' : ' '}
              </DynamicText>
              {s.headingText || t.untitledScene}
            </DynamicText>
          </CatalogButton>
          <ChipSelect
            testID='beat-move'
            label={t.assignToBeat}
            options={beatOptions}
            value={current ?? NO_BEAT}
            onChange={v => setSceneBeat(host, id, v === NO_BEAT ? null : v)}
            className={WEB ? 'shrink-0' : 'max-w-40'}
            triggerClassName='h-6 w-24 shrink-0 px-1.5 text-xs'
          />
        </ReorderItem>
      );
    };
    // The scene rows of one beat (or of Unassigned: `current` null).
    // Dragging a scene moves it in the script; dropped among another beat's
    // scenes it joins that beat.
    const sceneRows = (
      scenes: readonly SceneView[],
      current: string | null
    ) => (
      <ReorderList
        group={SCENE_ROWS}
        hideMoveButtons
        onReorder={(moving, onto, drop) => {
          moveSceneInScript(
            host,
            moving,
            drop.side === 'before' ? { before: onto } : { after: onto }
          );
          setSceneBeat(host, moving, current);
        }}
      >
        {scenes.map(s => sceneRow(s, current))}
      </ReorderList>
    );
    const unassignedOpen = expanded.has(UNASSIGNED);
    return (
      <Box as='section' testID='beats-section' className='flex flex-col'>
        {sectionHeader(
          t.beats,
          <>
            {count(beats.length)}
            <HeaderAdd
              title={t.addBeat}
              testID='beats-add-rail'
              onClick={() => {
                const before = new Set(beatsList(host).map(b => b.id));
                createBeat(host, { title: t.newBeat });
                const added = beatsList(host).find(b => !before.has(b.id));
                if (added) {
                  ensureExpanded(`beat:${added.id}`);
                  setRenamingBeat({ id: added.id, name: added.title });
                }
              }}
            />
          </>
        )}
        {beats.length === 0 ? (
          <Box className='flex flex-col gap-2 px-4 py-3'>
            <DynamicText as='p' className='text-xs text-muted-foreground'>
              {t.noBeats}
            </DynamicText>
            <ChipSelect
              testID='beats-template'
              label={t.templateLabel}
              placeholder={t.templatePlaceholder}
              triggerClassName='h-8 w-full bg-card'
              options={BEAT_TEMPLATES.map(o => ({
                value: o.id,
                label: o.name,
              }))}
              value=''
              onChange={id => {
                if (id) seedBeatTemplate(host, id);
              }}
            />
            <DynamicText as='p' className={MUTED_XS}>
              {t.templateHint}
            </DynamicText>
          </Box>
        ) : null}
        <ReorderList
          hideMoveButtons
          onReorder={(moving, onto, drop) =>
            reorderBeat(
              host,
              moving,
              drop.side === 'before' ? { before: onto } : { after: onto }
            )
          }
        >
          {beats.map((beat, i) => {
            const open = expanded.has(`beat:${beat.id}`);
            const renaming = renamingBeat?.id === beat.id;
            const beatScenes = byBeat.get(beat.id) ?? [];
            return (
              <Box
                key={beat.id}
                testID='beat-group'
                data={{ beat: beat.id }}
                className='flex flex-col'
              >
                <ReorderItem
                  id={beat.id}
                  className={cn(
                    'flex flex-row items-center py-1.5 pl-3 pr-2',
                    WEB ? 'gap-1 hover:bg-muted' : 'gap-1.5',
                    renaming ? '' : GRAB
                  )}
                  // Not picked up while its name is being typed.
                  draggable={!renaming}
                  {...DRAG_ROW}
                >
                  <Caret
                    webLabel
                    open={open}
                    label={open ? t.collapseBeat : t.expandBeat}
                    onClick={() => toggle(`beat:${beat.id}`)}
                  />
                  {renaming ? (
                    <Field
                      autoFocus
                      aria-label={t.beatName}
                      testID='beat-name-input'
                      className='min-w-0 flex-1 bg-card px-1.5 py-0.5 text-sm'
                      value={renamingBeat.name}
                      onChange={name => setRenamingBeat({ id: beat.id, name })}
                      onBlur={commitRename}
                      onSubmit={commitRename}
                      onEscape={() => setRenamingBeat(null)}
                    />
                  ) : (
                    <CatalogButton
                      title={WEB ? t.renameBeat : undefined}
                      testID='beat-name'
                      onClick={() =>
                        setRenamingBeat({ id: beat.id, name: beat.title })
                      }
                      className='flex min-w-0 flex-1 flex-row'
                    >
                      <DynamicText
                        numberOfLines={1}
                        className='min-w-0 flex-1 text-left text-sm text-foreground'
                      >
                        <DynamicText
                          className={cn(
                            'text-muted-foreground',
                            WEB ? 'mr-1.5' : ''
                          )}
                        >
                          {i + 1}
                          {WEB ? '' : ' '}
                        </DynamicText>
                        {beat.title || t.untitledBeat}
                      </DynamicText>
                    </CatalogButton>
                  )}
                  <DynamicText
                    className={cn(MUTED_XS, 'w-5 shrink-0 text-right')}
                  >
                    {beatScenes.length}
                  </DynamicText>
                  <CatalogButton
                    title={t.moveUp}
                    hitSlop
                    disabled={i === 0}
                    disabledClassName='opacity-30'
                    onClick={() =>
                      reorderBeat(host, beat.id, { before: beats[i - 1]!.id })
                    }
                    className='flex shrink-0 flex-row'
                  >
                    <Icon name='chevronUp' className={beatIcon} />
                  </CatalogButton>
                  <CatalogButton
                    title={t.moveDown}
                    hitSlop
                    disabled={i === beats.length - 1}
                    disabledClassName='opacity-30'
                    onClick={() =>
                      reorderBeat(host, beat.id, { after: beats[i + 1]!.id })
                    }
                    className='flex shrink-0 flex-row'
                  >
                    <Icon name='chevronDown' className={beatIcon} />
                  </CatalogButton>
                  <CatalogButton
                    title={t.removeBeat}
                    hitSlop
                    testID='beat-remove'
                    onClick={() => {
                      deleteBeat(host, beat.id);
                      if (renamingBeat?.id === beat.id) setRenamingBeat(null);
                    }}
                    className='flex shrink-0 flex-row'
                  >
                    <Icon
                      name='trash'
                      className={cn(
                        beatIcon,
                        WEB ? 'hover:text-destructive' : ''
                      )}
                    />
                  </CatalogButton>
                </ReorderItem>
                {open ? (
                  beatScenes.length === 0 ? (
                    <DynamicText
                      as='p'
                      className='py-1 pl-10 pr-3 text-xs text-muted-foreground'
                    >
                      {t.noScenes}
                    </DynamicText>
                  ) : (
                    sceneRows(beatScenes, beat.id)
                  )
                ) : null}
              </Box>
            );
          })}
        </ReorderList>
        {unassigned.length > 0 ? (
          <Box
            testID='beat-unassigned'
            data={{ beat: '__unassigned__' }}
            className='flex flex-col'
          >
            <Box
              onClick={() => toggle(UNASSIGNED)}
              className={cn(
                'flex flex-row items-center py-1.5 pl-3',
                WEB
                  ? 'cursor-pointer gap-1 pr-3 hover:bg-muted'
                  : 'gap-1.5 pr-2'
              )}
            >
              <Caret
                webLabel
                open={unassignedOpen}
                label={
                  unassignedOpen ? t.collapseUnassigned : t.expandUnassigned
                }
                onClick={() => toggle(UNASSIGNED)}
              />
              <DynamicText
                numberOfLines={1}
                className='min-w-0 flex-1 text-sm italic text-muted-foreground'
              >
                {t.unassigned}
              </DynamicText>
              {count(unassigned.length)}
            </Box>
            {unassignedOpen ? sceneRows(unassigned, null) : null}
          </Box>
        ) : null}
      </Box>
    );
  };

  const storyItem = (key: string, label: string, nested = false) => (
    <CatalogItem
      key={key}
      nested={nested}
      selected={storySelected && selectedStageId === key}
      onClick={() => openStoryItem(key)}
      label={label}
    />
  );

  const rail = railItems.map(railButton);

  return (
    <Box
      testID='editor-sidebar'
      className='flex h-full min-h-0 flex-1 flex-row'
    >
      {WEB ? (
        <Box
          as='nav'
          testID='sidebar-rail'
          aria-label={t.railLabel}
          className='flex shrink-0 flex-col items-center gap-1 overflow-y-auto border-r border-border bg-muted px-1 py-2'
        >
          {rail}
        </Box>
      ) : (
        <Box
          testID='sidebar-rail'
          role='group'
          aria-label={t.railLabel}
          className='flex shrink-0 flex-col border-r border-border bg-muted'
        >
          <ScrollArea className='min-h-0 flex-1'>
            <Box className='flex flex-col items-center gap-1 px-1 py-2'>
              {rail}
            </Box>
          </ScrollArea>
        </Box>
      )}

      <ListScroller>
        {active === 'beats' ? beatsSection() : null}

        {active === 'scenes' ? (
          <Box as='section' testID='scenes-section' className='flex flex-col'>
            {sectionHeader(
              t.scenes,
              count(plural(sceneCount, t.sceneCountOne, t.sceneCountOther))
            )}
            {/* Drag to reorder, the omit menu and the colour chips are the navigator's own. */}
            <Navigator host={host} onJumpTo={onJumpToScene} />
          </Box>
        ) : null}

        {active === 'storyboards' ? (
          <Box
            as='section'
            testID='storyboards-navigation'
            className='flex flex-col'
          >
            {sectionHeader(t.storyboards)}
            {storyboards.length === 0 ? (
              <DynamicText
                as='p'
                className='px-4 py-2 text-xs text-muted-foreground'
              >
                {t.noStoryboards}
              </DynamicText>
            ) : (
              storyboards.map(({ sceneId, heading, shots }) => (
                <CatalogItem
                  key={sceneId}
                  label={heading || t.untitledScene}
                  description={plural(
                    shots,
                    t.shotsBoardedOne,
                    t.shotsBoardedOther
                  )}
                  selected={selectedStoryboardSceneId === sceneId}
                  onClick={() => onSelectStoryboard(sceneId)}
                />
              ))
            )}
          </Box>
        ) : null}

        {active === 'story' ? (
          <Box testID='catalog-story-group' className='flex flex-col'>
            {sectionHeader(t.story)}
            {storyItem('theme', t.theme)}
            {storyItem('tagline', t.tagline)}
            {storyItem('synopsis', t.synopsis)}
            <Box className='flex flex-col'>
              {branchRow({
                open: plotOpen,
                selected: storySelected && selectedStageId === 'plot',
                label: t.plot,
                onToggle: () => toggle('__plot__'),
                onSelect: () => openStoryItem('plot'),
                right: (
                  <HeaderAdd
                    small
                    title={t.addSubplot}
                    onClick={() => {
                      ensureExpanded('__plot__');
                      const e = findStoryEntity(host);
                      if (e)
                        onSelectEntity(e.id, `subplot:${addSubplot(host, e)}`);
                    }}
                  />
                ),
              })}
              {plotOpen
                ? subplots.map(s =>
                    storyItem(
                      `subplot:${s.id}`,
                      s.name || t.untitledSubplot,
                      true
                    )
                  )
                : null}
            </Box>
          </Box>
        ) : null}

        {active === 'notes' ? (
          <Box testID='catalog-notes-group' className='flex flex-col'>
            {sectionHeader(
              t.notes,
              <>
                {count(notes.length)}
                <HeaderAdd
                  title={t.addNote}
                  testID='note-add'
                  onClick={() => {
                    const id = addNote(host);
                    if (id) onSelectEntity(id, null);
                    else setError(t.noteFailed);
                  }}
                />
              </>
            )}
            {notes.map(n => (
              <CatalogItem
                key={n.id}
                selected={selectedEntityId === n.id}
                onClick={() => onSelectEntity(n.id, null)}
                label={n.name}
                description={
                  n.description.plain.trim().split('\n')[0]?.slice(0, 60) ||
                  t.emptyNote
                }
              />
            ))}
          </Box>
        ) : null}

        {active !== 'beats' &&
        active !== 'scenes' &&
        active !== 'storyboards' &&
        active !== 'story' &&
        active !== 'notes' &&
        active !== 'more'
          ? kindList(active)
          : null}

        {active === 'more' ? (
          <Box testID='catalog-other-group' className='flex flex-col'>
            {sectionHeader(t.addOtherKind)}
            {pickingOtherKind ? (
              <Box className='flex flex-col gap-2 px-3 py-2'>
                <ChipSelect
                  testID='other-kind-select'
                  label={t.otherKind}
                  placeholder={t.kindPlaceholder}
                  triggerClassName='w-full'
                  options={otherKinds.map(k => ({
                    value: k,
                    label: kindLabel(k),
                  }))}
                  value={otherKind}
                  onChange={v => setOtherKind(v as EntityKind)}
                />
                <Field
                  spellCheck={
                    otherKind
                      ? defaultSpellingPolicy.entityName(otherKind)
                      : false
                  }
                  autoCorrect={
                    WEB
                      ? false
                      : otherKind
                        ? defaultSpellingPolicy.entityName(otherKind)
                        : false
                  }
                  className={WEB ? 'w-full bg-card text-sm' : NAME_FIELD}
                  aria-label={t.newEntityName}
                  placeholder={t.namePlaceholder}
                  value={otherName}
                  onChange={setOtherName}
                />
                <OutlineButton
                  label={t.add}
                  disabled={!otherKind || !otherName.trim()}
                  onClick={() => {
                    if (otherKind)
                      addEntity(otherKind, otherName, () => {
                        setOtherName('');
                        setPickingOtherKind(false);
                        setOtherKind('');
                      });
                  }}
                />
              </Box>
            ) : (
              <CatalogButton
                onClick={() => setPickingOtherKind(true)}
                className={cn(
                  'flex flex-row px-3 py-2',
                  WEB ? 'w-full hover:bg-muted' : ''
                )}
              >
                <DynamicText className='text-xs text-muted-foreground'>
                  {t.addOtherKindRow}
                </DynamicText>
              </CatalogButton>
            )}
          </Box>
        ) : null}

        {error ? (
          <DynamicText as='p' className='px-3 py-1 text-xs text-destructive'>
            {error}
          </DynamicText>
        ) : null}
      </ListScroller>
    </Box>
  );
}
