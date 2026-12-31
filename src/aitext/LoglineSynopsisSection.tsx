import { useState } from 'react';
import {
  Box,
  Pressable,
  Text,
  canCopyText,
  copyText,
} from '@sudobility/ui/components';
import type { ScriptEditorHost } from '@sudobility/writing_ui';
import type { LoglineSynopsisResult } from '@sudobility/screenwriter_types';
import { runLoglineSynopsis } from '@sudobility/screenwriter_lib';
import {
  AiNotices,
  AiRunButton,
  Section,
  StatusLine,
  useAiActions,
} from '../common';
import { useTexts } from '../host';
import { RUN_BUTTON, WEB } from './chat';

// The body of a result: small on the web, a size up on React Native.
const BODY = WEB ? undefined : 'text-[13px]';

export interface LoglineSynopsisSectionProps {
  host: ScriptEditorHost;
  /**
   * Copies a field's text. Web: optional, the browser's clipboard by
   * default. React Native: the Copy control shows only when this is passed
   * (the text is selectable instead), as in the old native library.
   */
  onCopy?(text: string): void;
}

function Field({
  testID,
  label,
  text,
  copyLabel,
  onCopy,
}: {
  testID: string;
  label: string;
  text: string;
  copyLabel: string;
  onCopy?: (text: string) => void;
}) {
  return (
    <Box testID={testID} className='flex flex-col'>
      <Box className='flex flex-row items-center gap-2'>
        <Text
          size='xs'
          weight='semibold'
          color='muted'
          transform='uppercase'
          className='text-[10px]'
        >
          {label}
        </Text>
        {onCopy ? (
          <Pressable testID={`${testID}-copy`} onClick={() => onCopy(text)}>
            <Text size='xs' color='muted' className='text-[10px] underline'>
              {copyLabel}
            </Text>
          </Pressable>
        ) : null}
      </Box>
      <Text size='xs' selectable className={WEB ? 'whitespace-pre-wrap' : BODY}>
        {text}
      </Text>
    </Box>
  );
}

/**
 * Pitch material from the whole script: logline, genre, synopsis and a
 * one-to-two-page treatment. A synchronous AI action (gated by consent and
 * credits through `useAiActions`). The result is shown for the writer to
 * copy; nothing is written into the document.
 */
export function LoglineSynopsisSection({
  host,
  onCopy,
}: LoglineSynopsisSectionProps) {
  const t = useTexts().loglineSynopsis;
  const ai = useAiActions();
  const [result, setResult] = useState<LoglineSynopsisResult | null>(null);
  const [empty, setEmpty] = useState(false);

  const generate = async () => {
    setEmpty(false);
    const out = await runLoglineSynopsis(ai, host);
    if (out.status === 'empty') {
      setEmpty(true);
      return;
    }
    if (out.status === 'ok') setResult(out.result);
  };

  const copy =
    onCopy ??
    (WEB && canCopyText()
      ? (text: string) => void copyText(text).catch(() => undefined)
      : undefined);
  const field = (key: 'logline' | 'synopsis' | 'treatment') => (
    <Field
      testID={`ai-logline-${key}`}
      label={t[key]}
      text={result ? result[key] : ''}
      copyLabel={t.copy}
      onCopy={copy}
    />
  );

  return (
    <Section
      testID='ai-logline-section'
      title={t.heading}
      description={t.blurb}
    >
      <AiRunButton
        testID='ai-logline-button'
        className={RUN_BUTTON}
        label={result ? t.regenerate : t.generate}
        busyLabel={t.writing}
        busy={ai.busy}
        disabled={!ai.available}
        onClick={() => void generate()}
      />
      <AiNotices ai={ai} showTestBanner={false} />
      {empty ? (
        <StatusLine testID='ai-logline-empty'>{t.empty}</StatusLine>
      ) : null}
      {result ? (
        <Box
          testID='ai-logline-result'
          className='flex flex-col gap-2 rounded border border-border bg-card p-2'
        >
          {field('logline')}
          {result.genre.length > 0 ? (
            <Text size='xs' className={BODY}>
              <Text as='span' size='xs' weight='medium' className={BODY}>
                {t.genre}
              </Text>
              {result.genre.join(t.genreSeparator)}
            </Text>
          ) : null}
          {field('synopsis')}
          {field('treatment')}
        </Box>
      ) : null}
    </Section>
  );
}
