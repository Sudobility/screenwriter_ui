import { useState } from 'react';
import { UI_PLATFORM } from '@sudobility/ui';
import { Box, FormModal, Text, Pressable } from '@sudobility/ui/components';
import { resolveStyle } from '@sudobility/writing_core';
import type { ScriptEditorHost } from '@sudobility/writing_ui';
import {
  BUTTON_OUTLINE,
  OutlineButton,
  Section,
  StatusLine,
  useModelTick,
} from '../common';
import { useTexts } from '../host';
import { DynamicText } from '../common/DynamicText';
import { fill } from '../texts';

const WEB = UI_PLATFORM === 'web';

const when = (ms: number | null) => (ms ? new Date(ms).toLocaleString() : '');

export interface LockingSectionProps {
  /** The open document; the buttons run its locking commands. */
  host: ScriptEditorHost;
}

/** Scene-number and page locking controls (Page setup panel). Status text comes from `productionState()`. */
export function LockingSection({ host }: LockingSectionProps) {
  useModelTick(host);
  const texts = useTexts().locking;
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const model = host.model;
  const template = model.template();
  const prod = model.productionState();
  const sceneStyle = template.styles.some(
    s => s.id === template.sceneNumbering.styleId
  )
    ? resolveStyle(template, template.sceneNumbering.styleId)
    : null;
  const numbered = sceneStyle?.numbering?.enabled === true;

  const run = (id: string) => {
    const r = host.execute([{ id, params: {} }], { kind: 'local-command' });
    setError(r.ok ? null : fill(texts.errorRun, { id }));
  };

  return (
    <Section testID='locking-section' title={texts.heading}>
      <Box className='flex flex-col gap-1'>
        <DynamicText
          as='p'
          testID='scene-lock-status'
          className='text-sm text-foreground'
        >
          {prod.scenesLocked
            ? fill(texts.scenesLockedAt, { when: when(prod.scenesLockedAt) })
            : texts.scenesNotLocked}
        </DynamicText>
        <Box className='flex flex-row flex-wrap gap-2'>
          {/* The hint is the button's own `title` on the web (React Native had none). */}
          <Pressable
            testID='lock-scenes'
            disabled={!numbered}
            title={
              numbered ? texts.lockScenesHint : texts.lockScenesNeedNumbers
            }
            onClick={() => run('scene.lockNumbers')}
            className='flex flex-row'
          >
            <Box className={BUTTON_OUTLINE}>
              <Text size='sm'>
                {prod.scenesLocked ? texts.relockScenes : texts.lockScenes}
              </Text>
            </Box>
          </Pressable>
          <OutlineButton
            size='sm'
            testID='unlock-scenes'
            disabled={!prod.scenesLocked}
            label={texts.unlockScenes}
            onClick={() => run('scene.unlockNumbers')}
          />
        </Box>
      </Box>

      <Box className='flex flex-col gap-1'>
        <DynamicText
          as='p'
          testID='page-lock-status'
          className='text-sm text-foreground'
        >
          {prod.pagesLocked
            ? fill(texts.pagesLockedAt, {
                count: prod.pageLocks.length,
                when: when(prod.pagesLockedAt),
              })
            : texts.pagesNotLocked}
        </DynamicText>
        <Box className='flex flex-row flex-wrap gap-2'>
          <OutlineButton
            size='sm'
            testID='lock-pages'
            label={prod.pagesLocked ? texts.lockAPages : texts.lockPages}
            onClick={() => setConfirming(true)}
          />
          <OutlineButton
            size='sm'
            testID='unlock-pages'
            disabled={!prod.pagesLocked}
            label={texts.unlockPages}
            onClick={() => run('page.unlock')}
          />
        </Box>
        <Text size='xs' color='muted'>
          {texts.pagesHelp}
        </Text>
      </Box>
      {error ? (
        <StatusLine tone='error' testID='locking-error'>
          {error}
        </StatusLine>
      ) : null}

      {WEB ? (
        <FormModal
          open={confirming}
          title={
            prod.pagesLocked ? texts.confirmTitleRelock : texts.confirmTitleLock
          }
          onClose={() => setConfirming(false)}
          actions={[
            {
              label: texts.cancel,
              onClick: () => setConfirming(false),
              variant: 'ghost',
            },
            {
              label: texts.confirmLock,
              onClick: () => {
                setConfirming(false);
                run('page.lock');
              },
            },
          ]}
        >
          <Text size='sm'>
            {prod.pagesLocked ? texts.confirmBodyRelock : texts.confirmBodyLock}
          </Text>
        </FormModal>
      ) : confirming ? (
        // React Native asks in the panel itself, under the buttons.
        <Box
          role='alert'
          testID='lock-pages-confirm'
          className='flex flex-col gap-2 rounded-md border border-border bg-card p-3'
        >
          <Text size='sm' weight='semibold'>
            {prod.pagesLocked
              ? texts.confirmTitleRelock
              : texts.confirmTitleLock}
          </Text>
          <Text size='sm'>
            {prod.pagesLocked ? texts.confirmBodyRelock : texts.confirmBodyLock}
          </Text>
          <Box className='flex flex-row flex-wrap gap-2'>
            <OutlineButton
              size='sm'
              label={texts.cancel}
              onClick={() => setConfirming(false)}
            />
            <OutlineButton
              size='sm'
              label={texts.confirmLock}
              onClick={() => {
                setConfirming(false);
                run('page.lock');
              }}
            />
          </Box>
        </Box>
      ) : null}
    </Section>
  );
}
