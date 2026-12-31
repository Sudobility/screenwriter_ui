import { useState } from 'react';
import { Box } from '@sudobility/ui/components';
import {
  SKELETON_SECTIONS,
  runGenerateCharacterSkeleton,
  type Skeleton,
} from '@sudobility/screenwriter_lib';
import {
  AiNotices,
  AiRunButton,
  StatusLine,
  useAiActions,
  FIELD_WEB_NO_AUTOCORRECT,
} from '../common';
import { useTexts } from '../host';
import { Field } from '../common/Field';
import { DynamicText } from '../common/DynamicText';
import { plural } from '../texts';
import { RUN_BUTTON, WEB } from './chat';

export interface GenerateSkeletonBoxProps {
  /** The skeleton currently shown. */
  existing: Skeleton;
  /** Receives `existing` with its blank fields filled in. */
  onApply(merged: Skeleton): void;
}

const fieldLabel = (key: string) =>
  Object.values(SKELETON_SECTIONS)
    .flatMap(s => s.fields)
    .find(f => f.key === key)?.label ?? key;

/**
 * "Generate from description" for a character skeleton: the writer pastes a
 * free-form paragraph, the AI returns a structured skeleton, and it is
 * merged onto the skeleton being edited, filling blank fields only, so
 * nothing the writer already wrote is overwritten.
 */
export function GenerateSkeletonBox({
  existing,
  onApply,
}: GenerateSkeletonBoxProps) {
  const t = useTexts().generateSkeleton;
  const ai = useAiActions();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  /** The keys of the fields the last run filled in; null before a run. */
  const [filled, setFilled] = useState<string[] | null>(null);

  const generate = async () => {
    setFilled(null);
    const out = await runGenerateCharacterSkeleton(ai, existing, text);
    if (out.status !== 'ok') return;
    onApply(out.result.skeleton);
    setFilled(out.result.filled);
    setText('');
  };

  if (!open) {
    return (
      <AiRunButton
        testID='ai-skeleton-toggle'
        className={RUN_BUTTON}
        variant='secondary'
        label={t.toggle}
        onClick={() => setOpen(true)}
      />
    );
  }
  return (
    <Box
      testID='ai-skeleton-box'
      className='flex flex-col gap-2 rounded border border-border bg-muted p-3'
    >
      {/* Web: the prompt is the field's `label`. React Native: prompt and field are spaced like the rest. */}
      <Box as='label' className={WEB ? 'flex flex-col' : 'flex flex-col gap-2'}>
        <DynamicText className='text-xs text-muted-foreground'>
          {t.prompt}
        </DynamicText>
        <Field
          multiline
          rows={4}
          spellCheck
          autoCorrect={FIELD_WEB_NO_AUTOCORRECT}
          className={WEB ? 'bg-card text-sm' : 'bg-card text-[13px]'}
          testID='ai-skeleton-text'
          aria-label={t.prompt}
          placeholder={t.placeholder}
          value={text}
          onChange={setText}
        />
      </Box>
      <Box className='flex flex-row items-center gap-2'>
        <AiRunButton
          testID='ai-skeleton-generate'
          variant='secondary'
          label={t.generate}
          busyLabel={t.generating}
          busy={ai.busy}
          disabled={!text.trim() || !ai.available}
          onClick={() => void generate()}
        />
        <AiRunButton
          variant='secondary'
          label={t.close}
          disabled={ai.busy}
          onClick={() => setOpen(false)}
        />
      </Box>
      <AiNotices ai={ai} showCredits />
      {filled ? (
        <StatusLine testID='ai-skeleton-result' tone='success'>
          {filled.length === 0
            ? t.nothing
            : plural(filled.length, t.filledOne, t.filledOther, {
                fields: filled.map(fieldLabel).join(t.fieldSeparator),
              })}
        </StatusLine>
      ) : null}
    </Box>
  );
}
