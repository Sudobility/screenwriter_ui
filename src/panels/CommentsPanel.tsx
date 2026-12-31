import { UI_PLATFORM } from '@sudobility/ui';
import { useMemo, useState } from 'react';
import { Box, Pressable, Text, cn } from '@sudobility/ui/components';
import {
  useEditorSelection,
  type ScriptEditorHost,
} from '@sudobility/writing_ui';
import {
  REVIEW_CATEGORIES,
  type AiNote,
  type ReviewCategory,
  type Severity,
} from '@sudobility/screenwriter_types';
import { fixAllTodosWithAi } from '@sudobility/screenwriter_lib';
import {
  AiNotices,
  AiRunButton,
  ChipSelect,
  OutlineButton,
  StatusLine,
  useAiActions,
  useModelTick,
} from '../common';
import { useTexts } from '../host';
import { DynamicText } from '../common/DynamicText';
import { Check, Field } from '../common/Field';
import { fill, plural } from '../texts';
import { NoteFixes } from './NoteFixes';

type Note = ReturnType<ScriptEditorHost['model']['notes']>[number];
type Scene = ReturnType<ScriptEditorHost['model']['scenes']>[number];

type AddAnchor =
  | { kind: 'scene'; elementId: string }
  | { kind: 'element'; elementId: string }
  | {
      kind: 'range';
      range: {
        anchor: { elementId: string; offset: number };
        head: { elementId: string; offset: number };
      };
    };

type NoteStatus = 'pending' | 'todo' | 'rejected' | 'completed';

const when = (ms: number | null | undefined): string =>
  ms ? new Date(ms).toLocaleString() : '';

const WEB = UI_PLATFORM === 'web';
// What each platform's old library drew (web classes / React Native sizes).
const DRAFT_FIELD = WEB ? 'w-full p-2 text-xs' : 'min-h-[44px] p-2 text-xs';
const REPLY_FIELD = 'min-w-0 flex-1 text-xs';
const COMPOSER = WEB ? 'gap-1' : 'gap-1.5';
const CARD = WEB ? 'gap-1' : 'gap-0.5 rounded-md';
const ADD_BUTTON = WEB ? 'self-start' : 'self-start rounded-md py-2';
/**
 * The badge of who wrote a comment, in theme colours. The web gives each
 * source its own (AI: primary, writer: info, member: success); React Native
 * draws every source in the first.
 */
const SOURCE_BADGE: Record<string, { box: string; text: string }> = WEB
  ? {
      ai: { box: 'bg-primary/10', text: 'text-primary' },
      writer: { box: 'bg-info/10', text: 'text-info' },
      member: { box: 'bg-success/10', text: 'text-success' },
    }
  : {};
const SOURCE_BADGE_DEFAULT = WEB
  ? { box: 'bg-muted', text: 'text-foreground' }
  : { box: 'bg-primary/10', text: 'text-primary' };
// The cards of one scene: a list on the web.
const LIST = WEB ? 'flex flex-col gap-2' : 'flex flex-col gap-1.5';
const BADGE = 'flex flex-row rounded px-1.5 py-0.5';
const BADGE_TEXT = 'text-[10px]';

export interface CommentsPanelProps {
  host: ScriptEditorHost;
  /** Scrolls the editor to a scene (its heading's element id) or to a line. */
  onJumpTo(sceneId: string): void;
  /** Whether the viewer may triage comments (owner/manager). Members add and reply only. Default true. */
  canTriage?: boolean;
  /** Resolves a uid to a display name; falls back to the uid. */
  authorName?: (uid: string) => string;
}

/**
 * Structured comments on the script (AI review, the writer, or org members).
 * Reads the live `notes` model and writes through the writing_core `note.*`
 * commands via `host.execute`, so a comment merges collaboratively like any
 * edit. The writer triages each comment: confirm (to TODO), complete, or
 * reject. Render it inside a `PanelFrame`.
 */
export function CommentsPanel({
  host,
  onJumpTo,
  canTriage = true,
  authorName,
}: CommentsPanelProps) {
  useModelTick(host);
  const t = useTexts().comments;
  const selection = useEditorSelection(host);
  const [draft, setDraft] = useState('');
  const [draftCategory, setDraftCategory] = useState<ReviewCategory>('other');
  const [draftSuggestion, setDraftSuggestion] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [replyFor, setReplyFor] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [aiFor, setAiFor] = useState<string | null>(null);
  const ai = useAiActions();
  const [batching, setBatching] = useState(false);
  const [batchMsg, setBatchMsg] = useState<string | null>(null);

  const scenes = host.model.scenes();
  const notes = host.model.notes();
  const name = (uid: string) => authorName?.(uid) ?? uid;

  const sceneForElement = useMemo(() => {
    const m = new Map<string, Scene>();
    for (const s of scenes) for (const id of s.elementIds) m.set(id, s);
    return m;
  }, [scenes]);

  const run = (id: string, params: unknown) =>
    host.execute([{ id, params }], { kind: 'local-command' });
  const setStatus = (noteId: string, status: NoteStatus) =>
    run('note.setStatus', { noteId, status });

  const target = useMemo((): { anchor: AddAnchor; label: string } | null => {
    if (!selection) return null;
    const { anchor: a, head: h } = selection;
    const collapsed = a.elementId === h.elementId && a.offset === h.offset;
    if (collapsed) {
      const scene = scenes.find(s => s.id === a.elementId);
      if (scene)
        return {
          anchor: { kind: 'scene', elementId: a.elementId },
          label: fill(t.targetScene, {
            heading: scene.headingText || t.untitledHeading,
          }),
        };
      const inScene = sceneForElement.get(a.elementId);
      return {
        anchor: { kind: 'element', elementId: a.elementId },
        label: inScene
          ? fill(t.targetLineIn, { scene: inScene.headingText || t.aScene })
          : t.targetLine,
      };
    }
    return {
      anchor: { kind: 'range', range: { anchor: a, head: h } },
      label: t.targetSelection,
    };
  }, [selection, scenes, sceneForElement, t]);

  const groups = useMemo(() => {
    const sceneOf = (n: Note): Scene | undefined => {
      if (n.anchor.kind === 'scene') {
        const headingId = n.anchor.elementId;
        return scenes.find(s => s.id === headingId);
      }
      if (n.anchor.kind === 'element')
        return sceneForElement.get(n.anchor.elementId);
      return undefined;
    };
    const byScene = new Map<string, { scene: Scene; notes: Note[] }>();
    const other: Note[] = [];
    for (const n of notes) {
      if (!showHistory && n.status !== 'pending' && n.status !== 'todo')
        continue;
      const scene = sceneOf(n);
      if (scene) {
        const g = byScene.get(scene.id) ?? { scene, notes: [] };
        g.notes.push(n);
        byScene.set(scene.id, g);
      } else other.push(n);
    }
    return {
      ordered: [...byScene.values()].sort(
        (x, y) => x.scene.index - y.scene.index
      ),
      other,
    };
  }, [notes, scenes, sceneForElement, showHistory]);

  const activeCount = notes.filter(
    n => n.status === 'pending' || n.status === 'todo'
  ).length;
  const todoCount = notes.filter(n => n.status === 'todo').length;

  const add = () => {
    if (!target || !draft.trim()) return;
    run('note.add', {
      anchor: target.anchor,
      body: draft.trim(),
      category: draftCategory,
      source: canTriage ? 'writer' : 'member',
      ...(draftSuggestion.trim() ? { suggestion: draftSuggestion.trim() } : {}),
    });
    setDraft('');
    setDraftSuggestion('');
  };

  const sendReply = (noteId: string) => {
    if (!replyDraft.trim()) return;
    run('note.reply', { noteId, body: replyDraft.trim() });
    setReplyDraft('');
    setReplyFor(null);
  };

  // A stored comment, shaped as an AiNote so the shared per-comment fix machinery (NoteFixes) can act on it.
  const asAiNote = (n: Note, sceneId: string | null): AiNote => {
    const elementId =
      n.anchor.kind === 'element' ? String(n.anchor.elementId) : undefined;
    return {
      id: n.id,
      title: n.title || n.category,
      body: n.body.plain,
      category: n.category as ReviewCategory,
      severity: (n.severity ?? 'moderate') as Severity,
      suggestion: n.suggestion?.plain ?? null,
      anchors: sceneId
        ? [{ sceneId, ...(elementId ? { elementId } : {}), contentHash: '' }]
        : [],
    };
  };

  // Fix every TODO with AI in one pass: for each, ask for fixes and apply the top one, then mark it completed.
  // Each edit is an ordinary undoable command, and the comment stays in history (reopenable), so this is safe to
  // run as a batch. A TODO the AI cannot fix by editing its scene (or whose scene changed) is left as a TODO.
  const fixAllTodos = async () => {
    const todos = host.model.notes({ status: 'todo' });
    if (todos.length === 0) return;
    setBatching(true);
    setBatchMsg(null);
    try {
      const r = await fixAllTodosWithAi(ai, host);
      if (!r.interrupted)
        setBatchMsg(
          r.skipped
            ? plural(r.fixed, t.fixedSkippedOne, t.fixedSkippedOther, {
                skipped: r.skipped,
              })
            : plural(r.fixed, t.fixedOne, t.fixedOther)
        );
    } finally {
      setBatching(false);
    }
  };

  const retired = (n: Note) =>
    n.status === 'completed' || n.status === 'rejected';
  const open = (n: Note) => n.status === 'pending' || n.status === 'todo';

  const sourceLabel: Record<string, string> = {
    ai: t.sourceAi,
    writer: t.sourceWriter,
    member: t.sourceMember,
  };
  const statusLabel: Record<string, string> = {
    pending: t.statusPending,
    todo: t.statusTodo,
    rejected: t.statusRejected,
    completed: t.statusCompleted,
  };
  const byline = (uid: string, at: number | null | undefined) =>
    at ? fill(t.byline, { name: name(uid), when: when(at) }) : name(uid);

  const card = (n: Note, sceneId: string | null) => (
    <Box
      as='li'
      key={n.id}
      testID='comment'
      data={{ 'note-id': n.id, status: n.status, source: n.source }}
      className={cn(
        'flex flex-col rounded border p-2',
        CARD,
        retired(n) ? 'border-border bg-muted opacity-70' : 'border-border'
      )}
    >
      <Box className='flex flex-row flex-wrap items-center gap-1'>
        <Box
          className={cn(
            BADGE,
            (SOURCE_BADGE[n.source] ?? SOURCE_BADGE_DEFAULT).box
          )}
        >
          <Text
            size='xs'
            weight='medium'
            className={cn(
              BADGE_TEXT,
              (SOURCE_BADGE[n.source] ?? SOURCE_BADGE_DEFAULT).text
            )}
          >
            {sourceLabel[n.source] ?? n.source}
          </Text>
        </Box>
        <Box className={cn(BADGE, 'bg-muted')}>
          <Text size='xs' className={BADGE_TEXT}>
            {n.category}
          </Text>
        </Box>
        {n.severity && n.severity !== 'praise' ? (
          <Box className={cn(BADGE, 'bg-warning/10')}>
            <Text size='xs' color='warning' className={BADGE_TEXT}>
              {n.severity}
            </Text>
          </Box>
        ) : null}
        <Box className={cn(BADGE, 'ml-auto')}>
          <Text size='xs' color='muted' className={BADGE_TEXT}>
            {statusLabel[n.status] ?? n.status}
          </Text>
        </Box>
      </Box>
      {n.title ? (
        <Text
          size='xs'
          weight={WEB ? 'medium' : 'semibold'}
          className={WEB ? undefined : 'text-[13px]'}
        >
          {n.title}
        </Text>
      ) : null}
      <Text size='xs' className='whitespace-pre-wrap'>
        {n.body.plain}
      </Text>
      {n.suggestion?.plain ? (
        <Box className='flex flex-col rounded bg-muted p-1'>
          <Text size='xs' className='whitespace-pre-wrap text-[11px]'>
            <Text
              as='span'
              size='xs'
              weight='medium'
              color='muted'
              className='text-[11px]'
            >
              {t.suggestion}
            </Text>{' '}
            {n.suggestion.plain}
          </Text>
        </Box>
      ) : null}
      <Text size='xs' color='muted' className={BADGE_TEXT}>
        {byline(n.authorUid, n.createdAt)}
      </Text>
      {n.replies.length > 0 ? (
        <Box
          as='ul'
          className='flex flex-col gap-1 border-l-2 border-border pl-2'
        >
          {n.replies.map(r => (
            <Box as='li' key={r.id} className='flex flex-col'>
              <Text size='xs' className='whitespace-pre-wrap'>
                {r.body.plain}
              </Text>
              <Text size='xs' color='muted' className={BADGE_TEXT}>
                {byline(r.authorUid, r.createdAt)}
              </Text>
            </Box>
          ))}
        </Box>
      ) : null}
      <Box className='flex flex-row flex-wrap items-center gap-1'>
        {sceneId ? (
          <OutlineButton label={t.jump} onClick={() => onJumpTo(sceneId)} />
        ) : null}
        <OutlineButton
          label={t.reply}
          onClick={() => {
            setReplyFor(replyFor === n.id ? null : n.id);
            setReplyDraft('');
          }}
        />
        {canTriage && n.status === 'pending' ? (
          <OutlineButton
            testID='comment-confirm'
            label={t.confirm}
            onClick={() => setStatus(n.id, 'todo')}
          />
        ) : null}
        {canTriage && open(n) ? (
          <>
            <OutlineButton
              testID='comment-complete'
              label={t.complete}
              onClick={() => setStatus(n.id, 'completed')}
            />
            <OutlineButton
              testID='comment-reject'
              label={t.reject}
              onClick={() => setStatus(n.id, 'rejected')}
            />
            <OutlineButton
              testID='comment-ai'
              label={aiFor === n.id ? t.hideAi : t.fixWithAi}
              onClick={() => setAiFor(aiFor === n.id ? null : n.id)}
            />
          </>
        ) : null}
        {canTriage && retired(n) ? (
          <OutlineButton
            testID='comment-reopen'
            label={t.reopen}
            onClick={() => setStatus(n.id, 'pending')}
          />
        ) : null}
      </Box>
      {replyFor === n.id ? (
        <Box className='flex flex-row items-center gap-1'>
          <Field
            className={REPLY_FIELD}
            aria-label={t.reply}
            value={replyDraft}
            onChange={setReplyDraft}
            placeholder={t.replyPlaceholder}
            enterKeyHint='send'
            // Enter on the web, the keyboard's action key on React Native.
            onKeyDown={e => {
              if (e.key === 'Enter') sendReply(n.id);
            }}
          />
          <OutlineButton
            label={t.send}
            disabled={!replyDraft.trim()}
            onClick={() => sendReply(n.id)}
          />
        </Box>
      ) : null}
      {aiFor === n.id && open(n) ? (
        <NoteFixes
          host={host}
          note={asAiNote(n, sceneId)}
          sceneId={sceneId ?? undefined}
          onJumpTo={onJumpTo}
          onApplied={() => {
            setStatus(n.id, 'completed');
            setAiFor(null);
          }}
        />
      ) : null}
    </Box>
  );

  return (
    <>
      <DynamicText
        as='p'
        testID='comments-count'
        className='text-xs text-muted-foreground'
      >
        {fill(todoCount ? t.countTodo : t.count, {
          open: activeCount,
          todo: todoCount,
        })}
      </DynamicText>

      <Box
        className={cn(
          'flex flex-col rounded border border-border p-2',
          COMPOSER
        )}
      >
        <Text size='xs' color='muted' className='text-[11px]'>
          {target ? fill(t.on, { target: target.label }) : t.noTarget}
        </Text>
        <ChipSelect
          options={REVIEW_CATEGORIES}
          value={draftCategory}
          onChange={v => setDraftCategory(v as ReviewCategory)}
          disabled={!target}
          label={t.categoryLabel}
          testID='comment-category'
          triggerClassName='w-full bg-card text-xs'
        />
        <Field
          multiline
          rows={2}
          className={DRAFT_FIELD}
          testID='comment-draft'
          value={draft}
          onChange={setDraft}
          placeholder={t.draftPlaceholder}
          disabled={!target}
        />
        <Field
          multiline
          rows={2}
          className={DRAFT_FIELD}
          testID='comment-suggestion'
          value={draftSuggestion}
          onChange={setDraftSuggestion}
          placeholder={t.suggestionPlaceholder}
          disabled={!target}
        />
        <AiRunButton
          testID='comment-add'
          label={t.add}
          disabled={!target || !draft.trim()}
          onClick={add}
          className={ADD_BUTTON}
        />
      </Box>

      {WEB ? (
        <Check
          testID='comment-show-history'
          checked={showHistory}
          onChange={setShowHistory}
          label={t.showHistory}
          className='gap-1 text-xs text-muted-foreground'
        />
      ) : (
        // React Native drew the box as a character of the label.
        <Pressable
          testID='comment-show-history'
          className='flex flex-row items-center gap-1.5'
          onClick={() => setShowHistory(s => !s)}
        >
          <Text size='xs'>
            {showHistory ? '☑' : '☐'} {t.showHistory}
          </Text>
        </Pressable>
      )}

      {canTriage && (todoCount > 0 || batchMsg) ? (
        <Box className='flex flex-col gap-1 rounded border border-border p-2'>
          {todoCount > 0 ? (
            <OutlineButton
              testID='comment-fix-all-todos'
              label={
                batching
                  ? t.fixingAll
                  : plural(todoCount, t.fixAllOne, t.fixAllOther)
              }
              disabled={batching || !ai.available}
              onClick={() => void fixAllTodos()}
              className='self-start'
            />
          ) : null}
          <AiNotices ai={ai} showTestBanner={false} />
          {batchMsg ? (
            <StatusLine testID='comment-fix-all-result'>{batchMsg}</StatusLine>
          ) : null}
        </Box>
      ) : null}

      {groups.ordered.length === 0 && groups.other.length === 0 ? (
        <Text size='xs' color='muted'>
          {showHistory ? t.emptyAll : t.empty}
        </Text>
      ) : null}

      {groups.ordered.map(g => (
        <Box
          as='section'
          key={g.scene.id}
          className={cn('flex flex-col', WEB ? 'gap-1' : 'gap-1.5')}
        >
          <Pressable
            className='flex flex-row self-start'
            onClick={() => onJumpTo(g.scene.id)}
          >
            <Text size='xs' weight='medium' className='hover:underline'>
              {g.scene.number ? `${g.scene.number}. ` : ''}
              {g.scene.headingText || t.untitledScene}
            </Text>
          </Pressable>
          <Box as='ul' className={LIST}>
            {g.notes.map(n => card(n, g.scene.id))}
          </Box>
        </Box>
      ))}

      {groups.other.length > 0 ? (
        <Box
          as='section'
          className={cn('flex flex-col', WEB ? 'gap-1' : 'gap-1.5')}
        >
          <Text size='xs' weight='medium'>
            {t.wholeScript}
          </Text>
          <Box as='ul' className={LIST}>
            {groups.other.map(n => card(n, null))}
          </Box>
        </Box>
      ) : null}
    </>
  );
}
