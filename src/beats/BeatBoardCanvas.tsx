import { useEffect, useState } from 'react';
import type { ScriptEditorHost } from '@sudobility/writing_ui';
import {
  beatLinks,
  beatsList,
  createBeat,
  linkBeats,
  unlinkBeat,
  updateBeat,
} from '@sudobility/screenwriter_lib';
import { UI_PLATFORM } from '@sudobility/ui';
import { Box, Pressable, Text, cn } from '@sudobility/ui/components';
import {
  BUTTON_OUTLINE,
  useModelTick,
  FIELD_WEB_NO_AUTOCORRECT,
  FIELD_INLINE,
} from '../common';
import { Icon, useTexts } from '../host';
import { Field } from '../common/Field';
import { plural } from '../texts';
import { BeatsBoard, BeatsLinks, BeatsNode, BeatsPort } from './BeatsBoard';
import {
  BEAT_BOARD_HEIGHT,
  BEAT_BOARD_WIDTH,
  BEAT_NODE_HEIGHT,
  BEAT_NODE_WIDTH,
  beatBoardGeometry,
  beatPosition,
} from './board-geometry';

export interface BeatBoardCanvasProps {
  host: ScriptEditorHost;
}

const WEB = UI_PLATFORM === 'web';

// A connector is a 14px circle centred on the node's edge. The web centres it
// on the node's height (it moves down as an open editor makes the node
// taller); React Native keeps it where the dependency curves start and end
// (half the node's minimum height).
const PORT = cn(
  'absolute flex h-3.5 w-3.5 flex-row items-center justify-center rounded-full border',
  WEB ? 'top-1/2 -translate-y-1/2' : 'top-[41px]'
);
// A toolbar button: 4px above and below on the web, 5 on React Native.
const TOOLBAR_BUTTON = cn(BUTTON_OUTLINE, 'gap-1', !WEB && 'py-[5px]');

/**
 * The beats flowchart board: beat nodes placed by each beat's `board`
 * geometry, with `beatLinks` drawn as curved arrows between them to show
 * dependencies. Each node has two connectors: the RIGHT one leads out, the
 * LEFT one leads in. Linking the first beat's right connector to a second
 * beat adds a dependency arrow from the first to the second (the `beat.link`
 * command de-dupes, so the same pair never doubles up): dragged on the web,
 * tapped (connector, then target) on React Native. Pressing an arrow selects
 * it; the toolbar's "Delete link" (or Delete / Backspace on a keyboard)
 * removes it. Drag a node to move it; press it without dragging to edit its
 * title and description in place. The toolbar's "Beat" adds one. The beat
 * LIST (reorder, remove, scene assignment) lives in the editor sidebar.
 */
export function BeatBoardCanvas({ host }: BeatBoardCanvasProps) {
  useModelTick(host);
  const t = useTexts().beatBoard;
  const beats = beatsList(host);
  const links = beatLinks(host);
  const [selectedLink, setSelectedLink] = useState<string | null>(null);
  const [editingBeat, setEditingBeat] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    title: string;
    body: string;
  } | null>(null);
  // Dependencies are dragged with a pointer on the web and tapped elsewhere.
  const touch = !WEB;

  // Keep the selection valid: a link that vanished (its beat was deleted) is dropped.
  useEffect(() => {
    if (selectedLink && !links.some(l => l.id === selectedLink)) {
      setSelectedLink(null);
    }
  }, [links, selectedLink]);

  const removeSelected = () => {
    if (selectedLink) {
      unlinkBeat(host, selectedLink);
      setSelectedLink(null);
    }
  };

  const openEditor = (beatId: string) => {
    const beat = beatsList(host).find(b => b.id === beatId);
    setEditingBeat(beatId);
    setEditDraft({ title: beat?.title ?? '', body: beat?.body ?? '' });
  };
  const commitEditor = () => {
    if (editingBeat && editDraft) {
      updateBeat(host, editingBeat, {
        title: editDraft.title,
        body: editDraft.body,
      });
    }
    setEditingBeat(null);
    setEditDraft(null);
  };
  const cancelEditor = () => {
    setEditingBeat(null);
    setEditDraft(null);
  };

  // As both libraries had it: adding a beat while another one's editor is
  // open does not save that editor's draft.
  const onAddBeat = () => {
    const before = new Set(beatsList(host).map(b => b.id));
    createBeat(host, { title: t.newBeatTitle });
    const added = beatsList(host).find(b => !before.has(b.id));
    if (added) openEditor(added.id);
  };

  const addButton = (label: string, title?: string) => (
    <Pressable
      testID='beats-add-board'
      title={title}
      // React Native names both add buttons "Beat".
      label={touch ? t.addBeat : undefined}
      onClick={onAddBeat}
      className={TOOLBAR_BUTTON}
    >
      <Icon name='plus' className='h-3.5 w-3.5 text-foreground' />
      <Text size='xs'>{label}</Text>
    </Pressable>
  );

  if (beats.length === 0) {
    return (
      <Box testID='beats-board' className='flex h-full flex-1 flex-col'>
        <Box className='flex flex-row items-center justify-end border-b border-border bg-muted px-4 py-1.5'>
          {addButton(t.addBeatEmpty)}
        </Box>
        <Box className='flex flex-1 flex-col items-center justify-center p-8'>
          <Box className='flex max-w-md flex-col gap-2'>
            <Text size='sm' color='muted' align='center'>
              {t.empty}
            </Text>
            <Text size='sm' color='muted' align='center'>
              {touch ? t.emptyHintTouch : t.emptyHint}
            </Text>
          </Box>
        </Box>
      </Box>
    );
  }

  // The web's toolbar is the first thing inside the scrolling board and
  // sticks to its top (slightly see-through); React Native's is a fixed row.
  const toolbar = (
    <Box
      className={cn(
        'flex flex-row items-center justify-between gap-2 border-b border-border py-1.5',
        WEB ? 'sticky top-0 z-10 bg-muted/95 px-4' : 'bg-muted px-3'
      )}
    >
      <Text
        color='muted'
        // The web's hint wraps as it needs; React Native's is cut at two lines.
        numberOfLines={WEB ? undefined : 2}
        className={cn('flex-1', WEB ? 'text-xs' : 'text-[11px]')}
      >
        {touch ? t.hintTouch : t.hint}
      </Text>
      <Box className='flex shrink-0 flex-row items-center gap-1.5'>
        {addButton(t.addBeat, t.addBeatTitle)}
        <Pressable
          testID='beat-link-delete'
          title={selectedLink ? t.deleteLinkTitle : t.deleteLinkDisabledTitle}
          onClick={removeSelected}
          disabled={!selectedLink}
          className={cn(TOOLBAR_BUTTON, !selectedLink && 'opacity-40')}
        >
          <Icon name='trash' className='h-3.5 w-3.5 text-foreground' />
          <Text size='xs'>{t.deleteLink}</Text>
        </Pressable>
      </Box>
    </Box>
  );

  return (
    <BeatsBoard
      testID='beats-board'
      className={
        WEB ? 'h-full bg-muted' : 'flex h-full flex-1 flex-col bg-muted'
      }
      header={toolbar}
      nodes={beats.map((beat, i) => ({
        id: beat.id,
        ...beatPosition(beat.board, i),
      }))}
      width={BEAT_BOARD_WIDTH}
      height={BEAT_BOARD_HEIGHT}
      editingId={editingBeat}
      // Each platform keeps its rule for an editor left open on another
      // node: the web saves it when a node is pressed or dragged; React
      // Native drops its draft when another node is opened, and leaves it
      // open while a node is dragged.
      onNodeTap={id => {
        setSelectedLink(null);
        if (WEB && editingBeat) commitEditor();
        openEditor(id);
      }}
      onNodeMove={(id, position) => {
        if (WEB) {
          setSelectedLink(null);
          if (editingBeat) commitEditor();
        }
        updateBeat(host, id, { board: beatBoardGeometry(position) });
      }}
      onLinkStart={() => setSelectedLink(null)}
      onLink={(from, to) => linkBeats(host, from, to)}
      onBackgroundPress={() => {
        setSelectedLink(null);
        if (editingBeat) commitEditor();
      }}
      onDeleteKey={selectedLink ? removeSelected : undefined}
      onEscapeKey={() => setSelectedLink(null)}
    >
      <BeatsLinks
        links={links}
        selectedId={selectedLink}
        onSelect={setSelectedLink}
        hitLabel={touch ? t.linkTitleTouch : t.linkTitle}
      />
      {beats.map(beat => {
        const editing = editingBeat === beat.id;
        return (
          <BeatsNode
            key={beat.id}
            id={beat.id}
            width={BEAT_NODE_WIDTH}
            minHeight={BEAT_NODE_HEIGHT}
            className={cn(
              'border bg-card p-2',
              WEB ? 'rounded shadow-sm' : 'rounded-md',
              editing ? 'border-primary' : 'border-border',
              // The web rings the node whose editor is open, and the one a
              // dragged dependency would land on.
              editing && WEB && 'ring-2 ring-primary/30'
            )}
            targetClassName={
              WEB ? 'ring-2 ring-border border-foreground' : 'border-foreground'
            }
            sourceClassName='border-primary'
          >
            {editing && editDraft ? (
              <Box className='flex flex-col gap-1'>
                <Field
                  testID='beat-node-title-input'
                  autoFocus
                  spellCheck
                  autoCorrect={FIELD_WEB_NO_AUTOCORRECT}
                  value={editDraft.title}
                  onChange={title => setEditDraft({ ...editDraft, title })}
                  onSubmit={commitEditor}
                  onEscape={cancelEditor}
                  placeholder={t.titlePlaceholder}
                  aria-label={t.titlePlaceholder}
                  className={cn(
                    FIELD_INLINE,
                    'px-1 py-0.5 text-xs font-semibold'
                  )}
                />
                <Field
                  testID='beat-node-body-input'
                  multiline
                  rows={3}
                  spellCheck
                  autoCorrect={FIELD_WEB_NO_AUTOCORRECT}
                  value={editDraft.body}
                  onChange={body => setEditDraft({ ...editDraft, body })}
                  onEscape={cancelEditor}
                  placeholder={t.bodyPlaceholder}
                  aria-label={t.bodyPlaceholder}
                  className={cn(
                    FIELD_INLINE,
                    'px-1 py-0.5 text-[11px]',
                    WEB ? 'resize-none' : 'min-h-[44px]'
                  )}
                />
                <Box className='flex flex-row justify-end gap-1'>
                  <Pressable
                    testID='beat-node-cancel'
                    onClick={cancelEditor}
                    className={cn(
                      'flex flex-row rounded px-1.5',
                      WEB ? 'py-0.5 hover:bg-muted' : 'py-[3px]'
                    )}
                  >
                    <Text color='muted' className='text-[10px]'>
                      {t.cancel}
                    </Text>
                  </Pressable>
                  <Pressable
                    testID='beat-node-save'
                    onClick={commitEditor}
                    // Near-black, as both libraries had it (not the theme's primary).
                    className={cn(
                      'flex flex-row rounded bg-foreground px-1.5',
                      WEB ? 'py-0.5 hover:bg-foreground/90' : 'py-[3px]'
                    )}
                  >
                    <Text className='text-[10px] text-background'>
                      {t.save}
                    </Text>
                  </Pressable>
                </Box>
              </Box>
            ) : (
              <>
                <Text size='xs' weight='semibold' truncate className='pr-1'>
                  {beat.title || t.untitled}
                </Text>
                <Text color='muted' lineClamp={3} className='mt-1 text-[11px]'>
                  {beat.body}
                </Text>
                <Text color='muted' className='mt-1 text-[10px]'>
                  {plural(beat.sceneCount, t.sceneCountOne, t.sceneCountOther)}
                </Text>
              </>
            )}
            {/* React Native draws no connectors on a node whose editor is open. */}
            {touch && editing ? null : (
              <>
                {/* LEFT connector: dependencies arrive here. */}
                <Box
                  testID='beat-port-in'
                  title={t.portIn}
                  aria-label={touch ? t.portIn : undefined}
                  className={cn(PORT, '-left-[7px] border-border bg-card')}
                >
                  <Icon
                    name='chevronRight'
                    className='h-2.5 w-2.5 text-muted-foreground'
                  />
                </Box>
                {/* RIGHT connector: start a dependency from this beat. */}
                <BeatsPort
                  nodeId={beat.id}
                  label={touch ? t.portOutTouch : t.portOut}
                  className={cn(
                    PORT,
                    '-right-[7px] border-foreground bg-foreground',
                    WEB && 'hover:bg-foreground/80'
                  )}
                  activeClassName='border-primary bg-primary'
                >
                  <Icon
                    name='chevronRight'
                    className='h-2.5 w-2.5 text-background'
                  />
                </BeatsPort>
              </>
            )}
          </BeatsNode>
        );
      })}
    </BeatsBoard>
  );
}
