import { useMemo, useState } from 'react';
import { UI_PLATFORM } from '@sudobility/ui';
import { Box, Pressable, Text } from '@sudobility/ui/components';
import {
  useEditorSelection,
  type ScriptEditorHost,
} from '@sudobility/writing_ui';
import { useAi, type ClipboardText } from '@sudobility/screenwriter_lib';
import {
  useAcceptAiConsent,
  useAiConsent,
} from '@sudobility/screenwriter_client';
import { AiRunButton, OutlineButton, useModelTick } from '../common';
import { useTexts } from '../host';
import { WizardStack } from './WizardStack';
import { actionById, useAiActionTexts } from './actions';
import { AiListScreen } from './AiListScreen';
import type { AiWizardCtx } from './shared';

export interface AiWizardProps {
  documentId: string;
  host: ScriptEditorHost;
  onJumpTo(sceneId: string): void;
  onViewStoryboard(sceneId: string): void;
  onClose(): void;
  /**
   * Reads the clipboard, for Smart paste. The web reads the browser's by
   * itself; a React Native app passes one (without it the text is typed or
   * pasted into the box).
   */
  readClipboard?: () => Promise<ClipboardText>;
  /**
   * Copies a text, for Logline & synopsis and Script breakdown. Default: the
   * platform's clipboard where it has one.
   */
  onCopy?: (text: string) => void;
}

/** The panel-global banners: the test-mode notice and the shared AI error / consent prompt. */
function AiBanners({ ctx }: { ctx: AiWizardCtx }) {
  const { ai } = ctx;
  const t = useTexts().aiWizard;
  const consent = useAiConsent();
  const acceptConsent = useAcceptAiConsent();
  const mode = ai.status?.mode;
  const consentNeeded = ai.error?.code === 'AI_CONSENT_REQUIRED';
  const otherError =
    ai.error && ai.error.code !== 'AI_CONSENT_REQUIRED' ? ai.error : null;
  if (mode !== 'fixture' && !consentNeeded && !otherError) return null;
  return (
    <Box className='flex flex-col gap-3'>
      {mode === 'fixture' ? (
        <Box
          role='note'
          testID='ai-test-banner'
          className='flex flex-col rounded border border-warning bg-warning/10 p-2'
        >
          <Text size='sm' weight='medium' color='warning'>
            {t.testMode}
          </Text>
        </Box>
      ) : null}
      {consentNeeded ? (
        <Box
          role='alertdialog'
          aria-label={t.consentLabel}
          testID='ai-panel-consent'
          className='flex flex-col gap-2 rounded border border-border bg-card p-3'
        >
          <Text size='sm' weight='medium'>
            {t.consentTitle}
          </Text>
          <Text size='xs' color='muted'>
            {t.consentBody}
          </Text>
          <Box className='flex flex-row gap-2'>
            <AiRunButton
              testID='ai-panel-consent-accept'
              label={t.consentAccept}
              disabled={acceptConsent.isPending || !consent.data}
              onClick={() => {
                const current = consent.data;
                if (!current) return;
                void acceptConsent
                  .mutateAsync({ version: current.currentVersion })
                  .then(() => ai.clearError());
              }}
            />
            {UI_PLATFORM === 'web' ? (
              <OutlineButton
                testID='ai-panel-consent-decline'
                label={t.consentDecline}
                onClick={ai.clearError}
              />
            ) : (
              // React Native: the outlined twin of "I agree", the same size.
              <AiRunButton
                testID='ai-panel-consent-decline'
                variant='secondary'
                label={t.consentDecline}
                onClick={ai.clearError}
              />
            )}
          </Box>
        </Box>
      ) : null}
      {otherError ? (
        <Box
          role='alert'
          testID='ai-error'
          data={{ code: otherError.code }}
          className='flex flex-row items-start gap-2 rounded border border-destructive bg-destructive/10 p-2'
        >
          <Box className='flex min-w-0 flex-1 flex-col'>
            <Text size='sm' color='danger'>
              {otherError.message}
            </Text>
          </Box>
          <Pressable testID='ai-error-dismiss' onClick={ai.clearError}>
            <Text size='xs' color='danger' className='underline'>
              {t.dismiss}
            </Text>
          </Pressable>
        </Box>
      ) : null}
    </Box>
  );
}

/**
 * The AI panel as a wizard: screen 1 is a searchable, grouped list of
 * actions; selecting one opens its screen, which holds that action's
 * options, the execute button, and its results/suggestions. This is the
 * panel BODY (bar + banners + the current screen); the editor renders it
 * inside its one shared drawer. It mounts fresh each time the AI panel is
 * shown, so it starts at the list. On the web the action's screen slides in
 * over the list, which stays mounted (its search text is still there on the
 * way back); React Native shows one screen at a time, and the list starts
 * afresh.
 */
export function AiWizard({
  documentId,
  host,
  onJumpTo,
  onViewStoryboard,
  onClose,
  readClipboard,
  onCopy,
}: AiWizardProps) {
  const t = useTexts().aiWizard;
  const localized = useAiActionTexts();
  const ai = useAi(documentId);
  useModelTick(host);
  const selection = useEditorSelection(host);
  const scene = useMemo(() => {
    const id = selection?.head.elementId;
    const s = id ? host.model.sceneOf(id as never) : null;
    return s ? { id: String(s.id), heading: s.headingText } : null;
  }, [host, selection]);

  // The stack is list -> one action's options; no action opens a further screen.
  const [actionId, setActionId] = useState<string | null>(null);
  const back = () => setActionId(null);
  const titleOf = (id: string) => {
    const found = actionById(id);
    return found ? localized.action(found).title : '';
  };

  const ctx: AiWizardCtx = {
    documentId,
    host,
    ai,
    scene,
    onJumpTo,
    onViewStoryboard,
    back,
    readClipboard,
    onCopy,
  };
  const usable = ai.status?.available === true;

  return (
    <WizardStack
      testID='ai-panel'
      ariaLabel={t.title}
      rootTitle={t.title}
      detail={actionId ? { id: actionId, title: titleOf(actionId) } : null}
      onBack={back}
      onClose={onClose}
      closeLabel={t.close}
      backLabel={t.back}
      bodyClassName='gap-3 p-3'
      renderRoot={top => (
        <>
          {top ? <AiBanners ctx={ctx} /> : null}
          {!ai.loaded ? (
            <Text size='xs' color='muted'>
              {t.checking}
            </Text>
          ) : !usable ? (
            <Box
              testID='ai-unavailable'
              className='flex flex-col gap-1 rounded border border-border bg-card p-3'
            >
              <Text size='sm' weight='medium'>
                {t.unavailableTitle}
              </Text>
              <Text size='xs' color='muted'>
                {t.unavailableBody}
              </Text>
            </Box>
          ) : (
            <AiListScreen onOpen={a => setActionId(a.id)} />
          )}
        </>
      )}
      renderDetail={(id, top) => {
        const found = actionById(id);
        const action = found ? localized.action(found) : undefined;
        return (
          <>
            {top ? <AiBanners ctx={ctx} /> : null}
            {action ? (
              <action.Options ctx={ctx} />
            ) : (
              <Text size='xs' color='muted'>
                {t.unknownAction}
              </Text>
            )}
          </>
        );
      }}
    />
  );
}

/** The old web name of `AiWizard`. */
export const AiWizardBody = AiWizard;
