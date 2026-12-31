import { UI_PLATFORM } from '@sudobility/ui';
import { Box, Pressable, Text } from '@sudobility/ui/components';
import type { AiActions } from '@sudobility/screenwriter_lib';
import { useTexts } from '../host';
import { DynamicText } from './DynamicText';
import { fill } from '../texts';
import { AiRunButton, OutlineButton } from './AiRunButton';

export interface AiNoticesProps {
  /** From `useAiActions()`. */
  ai: AiActions;
  /** Also show the credit balance. Default false. */
  showCredits?: boolean;
  /** Show the test-mode banner; pass false where the surrounding panel shows its own. Default true. */
  showTestBanner?: boolean;
}

/**
 * The status lines every AI action UI shows the same way: the test-mode
 * banner, "not configured", the consent notice (the API refuses an action
 * until the writer has accepted it), the last error, and the credit balance.
 */
export function AiNotices({
  ai,
  showCredits = false,
  showTestBanner = true,
}: AiNoticesProps) {
  const t = useTexts().aiNotices;
  return (
    <Box testID='ai-notices' className='flex flex-col gap-2'>
      {showTestBanner && ai.mode === 'fixture' ? (
        <Box
          // React Native announced the banner (an alert); the web's is a note.
          role={UI_PLATFORM === 'web' ? 'note' : 'alert'}
          testID='ai-action-test-banner'
          className='flex flex-col rounded border border-warning bg-warning/10 p-2'
        >
          <Text size='xs' weight='medium' color='warning'>
            {t.testMode}
          </Text>
        </Box>
      ) : null}
      {ai.loaded && !ai.available ? (
        <DynamicText
          as='p'
          testID='ai-action-unavailable'
          className='text-xs text-muted-foreground'
        >
          {t.unavailable}
        </DynamicText>
      ) : null}
      {ai.needsConsent ? (
        <Box
          role='alertdialog'
          aria-label={t.consentLabel}
          testID='ai-consent'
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
              testID='ai-consent-accept'
              label={t.consentAccept}
              onClick={() => void ai.acceptConsent()}
            />
            <OutlineButton
              testID='ai-consent-decline'
              label={t.consentDecline}
              onClick={ai.declineConsent}
            />
          </Box>
        </Box>
      ) : null}
      {ai.error ? (
        <Box
          role='alert'
          testID='ai-action-error'
          data={{ code: ai.error.code }}
          className='flex flex-row items-start gap-2 rounded border border-destructive bg-destructive/10 p-2'
        >
          <Box className='flex min-w-0 flex-1 flex-col'>
            <Text size='xs' color='danger'>
              {ai.error.message}
            </Text>
          </Box>
          <Pressable testID='ai-action-error-dismiss' onClick={ai.clearError}>
            <Text size='xs' color='danger' className='underline'>
              {t.dismiss}
            </Text>
          </Pressable>
        </Box>
      ) : null}
      {showCredits && ai.credits !== null ? (
        <DynamicText
          as='p'
          testID='ai-credits'
          className='text-[11px] text-muted-foreground'
        >
          {fill(t.credits, { count: ai.credits })}
        </DynamicText>
      ) : null}
    </Box>
  );
}
