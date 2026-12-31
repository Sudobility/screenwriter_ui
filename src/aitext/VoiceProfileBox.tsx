import { Box, Text } from '@sudobility/ui/components';
import type { ScriptEditorHost } from '@sudobility/writing_ui';
import type { VoiceProfile } from '@sudobility/screenwriter_types';
import { characterLines, runVoiceProfile } from '@sudobility/screenwriter_lib';
import { AiNotices, AiRunButton, Section, useAiActions } from '../common';
import { useTexts } from '../host';
import { plural } from '../texts';
import { WEB } from './chat';

export interface VoiceProfileBoxProps {
  host: ScriptEditorHost;
  /** The character's name. */
  name: string;
  aliases: string[];
  /** The stored profile, if any. */
  value: VoiceProfile | null;
  /** Receives a newly generated profile, for the caller to store. */
  onChange(profile: VoiceProfile): void;
}

/** The parts of a profile, in the order shown; each is `voice-profile-<key>`. */
const FIELDS = ['summary', 'vocabulary', 'rhythm', 'tics', 'sample'] as const;

/**
 * A character's "voice profile": how they speak, generated from their own
 * lines in the script and stored on the character entity
 * (`fields.voiceProfile`). A reference for keeping dialogue consistent: it
 * does not change the script.
 */
export function VoiceProfileBox({
  host,
  name,
  aliases,
  value,
  onChange,
}: VoiceProfileBoxProps) {
  const t = useTexts().voiceProfile;
  const ai = useAiActions();

  const generate = async () => {
    const out = await runVoiceProfile(ai, host, name, aliases);
    if (out.status === 'ok') onChange(out.result);
  };

  const lineCount = characterLines(host, [name, ...aliases]).length;

  return (
    <Section
      testID='voice-profile-box'
      title={t.heading}
      description={plural(lineCount, t.blurbOne, t.blurbOther)}
    >
      <AiRunButton
        testID='voice-profile-generate'
        // Web: an inline button with its own padding. React Native: full width.
        className={WEB ? 'self-start px-3 py-1.5' : undefined}
        variant='secondary'
        label={
          lineCount === 0 ? t.noDialogue : value ? t.regenerate : t.generate
        }
        busyLabel={t.analysing}
        busy={ai.busy}
        disabled={!ai.available || lineCount === 0}
        onClick={() => void generate()}
      />
      <AiNotices ai={ai} showTestBanner={false} />
      {value ? (
        <Box
          as='dl'
          testID='voice-profile-view'
          className={
            WEB
              ? 'flex flex-col gap-1 rounded border border-border bg-card p-2'
              : 'flex flex-col gap-1.5 rounded-md border border-border bg-card p-2'
          }
        >
          {FIELDS.map(key =>
            value[key] ? (
              <Box key={key} className='flex flex-col'>
                <Box as='dt' className='flex flex-col'>
                  <Text
                    size='xs'
                    weight='semibold'
                    color='muted'
                    className={WEB ? undefined : 'text-[11px]'}
                  >
                    {t[key]}
                  </Text>
                </Box>
                <Box
                  as='dd'
                  testID={`voice-profile-${key}`}
                  className='flex flex-col'
                >
                  <Text
                    size='xs'
                    // React Native: the profile can be selected and copied.
                    selectable={!WEB}
                    className='whitespace-pre-wrap'
                  >
                    {value[key]}
                  </Text>
                </Box>
              </Box>
            ) : null
          )}
        </Box>
      ) : null}
    </Section>
  );
}
