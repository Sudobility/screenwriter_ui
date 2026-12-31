import { useCallback, useEffect, useState } from 'react';
import { UI_PLATFORM } from '@sudobility/ui';
import { Box, Text, cn } from '@sudobility/ui/components';
import type {
  DocumentSession,
  RebasedEvent,
} from '@sudobility/screenwriter_lib';
import type {
  SnapshotListResponse,
  VersionListItem,
  VersionPoint,
} from '@sudobility/screenwriter_types';
import { AiRunButton, OutlineButton, SectionHeading } from '../common';
import { useTexts } from '../host';
import { Field } from '../common/Field';
import { fill } from '../texts';

const WEB = UI_PLATFORM === 'web';
// What each platform's old library drew.
const NAME_FIELD = WEB ? 'w-full text-sm' : 'text-[13px]';
const FORK_FIELD = WEB
  ? 'min-w-0 flex-1 py-0.5 text-xs'
  : 'min-w-0 flex-1 text-[13px]';
// The web's small buttons were a little shorter than React Native's.
const SMALL_BUTTON = WEB ? 'py-0.5' : undefined;
const SAVE_BUTTON = WEB ? 'self-start' : 'self-start rounded-md py-2';
// Spell-checked, without the browser's autocorrect; React Native's fields kept its defaults.
const WEB_SPELLCHECK = WEB
  ? ({ spellCheck: true, autoCorrect: false } as const)
  : {};

type SnapshotRow = SnapshotListResponse['snapshots'][number];

export interface SnapshotsPanelProps {
  /** The open document's session: lists, creates, opens and forks snapshots. */
  session: DocumentSession;
  /** Called with the new document's id after a fork; the app goes to it. */
  onForked(documentId: string): void;
  /** Changes when the document was replaced; the lists are reloaded. */
  rebasedTick: RebasedEvent | null;
}

const isVersionPoint = (v: VersionListItem): v is VersionPoint =>
  !('marker' in v);
const fmt = (iso: string) => new Date(iso).toLocaleString();

/**
 * Snapshots and automatic version points of a document: freeze the script,
 * open a snapshot (replaces the content, after an inline confirmation), or
 * fork one into a new document. Render it inside a `PanelFrame`.
 */
export function SnapshotsPanel({
  session,
  onForked,
  rebasedTick,
}: SnapshotsPanelProps) {
  const t = useTexts().snapshots;
  const [list, setList] = useState<SnapshotListResponse | null>(null);
  const [versions, setVersions] = useState<VersionPoint[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [confirmOpen, setConfirmOpen] = useState<string | null>(null);
  const [forking, setForking] = useState<string | null>(null);
  const [forkTitle, setForkTitle] = useState('');

  const refresh = useCallback(async () => {
    try {
      const [snaps, vers] = await Promise.all([
        session.listSnapshots({ includeAutomatic: true }),
        session.listVersions(),
      ]);
      setList(snaps);
      setVersions((vers.data ?? []).filter(isVersionPoint));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [session]);

  useEffect(() => {
    void refresh();
  }, [refresh, rebasedTick]);

  const guard = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const canSave = !busy && !!name.trim();
  const save = () => {
    if (!canSave) return;
    void guard(async () => {
      await session.createSnapshot(name.trim(), note.trim() || undefined);
      setName('');
      setNote('');
      await refresh();
    });
  };

  // The web's fork form relies on the field's `required` (so a title of
  // spaces passes, as it did); React Native has no forms and checks itself.
  const canFork = WEB ? !busy : !busy && !!forkTitle.trim();
  const fork = (s: SnapshotRow) => {
    if (!canFork) return;
    void guard(async () => {
      const doc = await session.forkSnapshot(s.id, forkTitle.trim());
      setForking(null);
      onForked(doc.id);
    });
  };

  const byId = new Map((list?.snapshots ?? []).map(s => [s.id, s]));
  const manual = (list?.snapshots ?? []).filter(s => s.kind === 'manual');
  const auto = (list?.snapshots ?? []).filter(s => s.kind === 'auto');

  const row = (s: SnapshotRow) => (
    <Box
      as='li'
      key={s.id}
      testID='snapshot-row'
      data={{ 'snapshot-name': s.name }}
      className='flex flex-col gap-0.5 rounded border border-border bg-card p-2'
    >
      <Box className='flex flex-row flex-wrap items-center gap-2'>
        <Text size='sm' weight='medium'>
          {s.name}
        </Text>
        <Box className='flex flex-row rounded border border-border px-1'>
          <Text
            size='xs'
            color='muted'
            transform='uppercase'
            className='text-[10px] tracking-wide'
          >
            {s.kind === 'auto'
              ? s.autoReason
                ? fill(t.kindAutoReason, { reason: s.autoReason })
                : t.kindAuto
              : t.kindManual}
          </Text>
        </Box>
        {list?.liveParentSnapshotId === s.id ? (
          <Text size='xs' color='success' className='text-[10px]'>
            {t.currentBase}
          </Text>
        ) : null}
      </Box>
      {s.note ? (
        <Text size='xs' color='muted'>
          {s.note}
        </Text>
      ) : null}
      <Text size='xs' color='muted'>
        {s.parentId
          ? fill(t.createdFrom, {
              when: fmt(s.createdAt),
              name: byId.get(s.parentId)?.name ?? t.earlier,
            })
          : fmt(s.createdAt)}
      </Text>
      {confirmOpen === s.id ? (
        <Box
          role='alertdialog'
          className='mt-1.5 flex flex-col gap-1 rounded border border-warning bg-warning/10 p-2'
        >
          <Text size='xs'>{t.confirmOpen}</Text>
          <Box className='flex flex-row gap-2'>
            <AiRunButton
              size='xs'
              className={cn('px-2', SMALL_BUTTON)}
              label={t.replace}
              disabled={busy}
              onClick={() =>
                void guard(async () => {
                  await session.openSnapshot(s.id);
                  setConfirmOpen(null);
                  await refresh();
                })
              }
            />
            <OutlineButton
              className={SMALL_BUTTON}
              label={t.cancel}
              onClick={() => setConfirmOpen(null)}
            />
          </Box>
        </Box>
      ) : forking === s.id ? (
        // A form on the web: Enter in the field or the submit button creates
        // the fork, once the browser has checked the `required` title.
        <Box
          as='form'
          onSubmit={() => fork(s)}
          className={cn(
            'mt-1.5 flex flex-row items-center',
            WEB ? 'gap-1' : 'gap-1.5'
          )}
        >
          <Field
            {...WEB_SPELLCHECK}
            aria-label={t.forkTitleLabel}
            autoFocus
            value={forkTitle}
            onChange={setForkTitle}
            required
            className={FORK_FIELD}
          />
          <OutlineButton
            className={SMALL_BUTTON}
            label={t.createFork}
            submit
            disabled={!canFork}
            onClick={() => fork(s)}
          />
          <OutlineButton
            className={SMALL_BUTTON}
            label={t.cancel}
            onClick={() => setForking(null)}
          />
        </Box>
      ) : (
        <Box className='mt-1.5 flex flex-row gap-2'>
          <OutlineButton
            className={SMALL_BUTTON}
            label={t.open}
            onClick={() => {
              setForking(null);
              setConfirmOpen(s.id);
            }}
          />
          <OutlineButton
            className={SMALL_BUTTON}
            label={t.fork}
            onClick={() => {
              setConfirmOpen(null);
              setForkTitle(
                fill(t.forkTitle, {
                  title: session.detail?.title ?? t.untitled,
                  name: s.name,
                })
              );
              setForking(s.id);
            }}
          />
        </Box>
      )}
    </Box>
  );

  return (
    <>
      <Text size='xs' color='muted'>
        {t.intro}
      </Text>
      {/* A form on the web: Enter in either field or the submit button saves, once the browser has checked the `required` name (React Native's fields never submitted). */}
      <Box
        as='form'
        onSubmit={save}
        className={cn('flex flex-col', WEB ? 'gap-1' : 'gap-1.5')}
      >
        <Field
          {...WEB_SPELLCHECK}
          aria-label={t.nameLabel}
          value={name}
          onChange={setName}
          placeholder={t.nameLabel}
          required
          className={NAME_FIELD}
        />
        <Field
          {...WEB_SPELLCHECK}
          aria-label={t.noteLabel}
          value={note}
          onChange={setNote}
          placeholder={t.notePlaceholder}
          className={NAME_FIELD}
        />
        <AiRunButton
          label={t.save}
          submit
          disabled={!canSave}
          onClick={save}
          className={SAVE_BUTTON}
        />
      </Box>
      {error ? (
        <Text size='xs' color='danger' role='alert'>
          {error}
        </Text>
      ) : null}
      <Box as='section' className='flex flex-col gap-1'>
        <SectionHeading>{t.yours}</SectionHeading>
        {manual.length === 0 ? (
          <Text size='xs' color='muted'>
            {t.none}
          </Text>
        ) : (
          <Box as='ul' className='flex flex-col gap-2'>
            {manual.map(row)}
          </Box>
        )}
      </Box>
      {auto.length > 0 ? (
        <Box as='section' className='flex flex-col gap-1'>
          <SectionHeading>{t.automatic}</SectionHeading>
          <Box as='ul' className='flex flex-col gap-2'>
            {auto.map(row)}
          </Box>
        </Box>
      ) : null}
      <Box as='section' className='flex flex-col gap-1'>
        <SectionHeading>{t.versions}</SectionHeading>
        {versions.length === 0 ? (
          <Text size='xs' color='muted'>
            {t.noVersions}
          </Text>
        ) : (
          <Box as='ul' testID='version-list' className='flex flex-col gap-0.5'>
            {versions.map(v => (
              <Box as='li' key={v.id} className='flex flex-col'>
                <Text size='xs'>
                  {fill(t.versionLine, {
                    when: fmt(v.createdAt),
                    reason: v.reason,
                    words: v.stats.words,
                  })}
                </Text>
              </Box>
            ))}
          </Box>
        )}
      </Box>
    </>
  );
}
