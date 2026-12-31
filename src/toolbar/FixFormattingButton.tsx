import { useEffect, useState } from 'react';
import { UI_PLATFORM } from '@sudobility/ui';
import { Box, Text, Tooltip, cn, Pressable } from '@sudobility/ui/components';
import {
  describeFix,
  findFormatIssues,
  fixFormatting,
} from '@sudobility/screenwriter_lib';
import type { ScriptEditorHost } from '@sudobility/writing_ui';
import {
  IconButton,
  StatusLine,
  TOOLBAR_ICON,
  TOOLBAR_IDLE,
  useModelTick,
} from '../common';
import { Icon, useTexts } from '../host';
import { fill } from '../texts';

export interface FixFormattingButtonProps {
  host: ScriptEditorHost;
  /** The text button's classes (not used with `iconOnly`). */
  className?: string;
  /**
   * A compact wrench icon with a count badge, for the editor toolbar.
   * Otherwise a text button (used inside review notes).
   */
  iconOnly?: boolean;
}

const WEB = UI_PLATFORM === 'web';
const TEXT_BUTTON =
  'flex flex-row items-center justify-center rounded border border-border px-3 py-1 hover:bg-muted';

/**
 * One press for the formatting the writer cannot see: headings, cues and
 * transitions stored in the case they are shown in (capitals), empty lines
 * removed, stray spaces trimmed (no AI). The count is what a press would
 * fix; afterwards a status line says what it did.
 */
export function FixFormattingButton({
  host,
  className,
  iconOnly,
}: FixFormattingButtonProps) {
  useModelTick(host);
  const texts = useTexts().fixFormatting;
  const [done, setDone] = useState<string | null>(null);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(null), 6000);
    return () => clearTimeout(t);
  }, [done]);

  const issues = findFormatIssues(host);
  const total = issues.total;
  const label =
    total > 0 ? fill(texts.labelCount, { count: total }) : texts.label;
  const title =
    total === 0
      ? texts.clean
      : fill(texts.issues, {
          list: [
            issues.caseIds.length
              ? fill(texts.caseIssues, { count: issues.caseIds.length })
              : '',
            issues.emptyIds.length
              ? fill(texts.emptyIssues, { count: issues.emptyIds.length })
              : '',
            issues.spaceIds.length
              ? fill(texts.spaceIssues, { count: issues.spaceIds.length })
              : '',
          ]
            .filter(Boolean)
            .join(texts.separator),
        });
  const run = () => setDone(describeFix(fixFormatting(host)));

  const badge =
    total > 0 ? (
      // A warning count.
      <Box
        className={cn(
          'flex h-4 min-w-4 flex-row items-center justify-center rounded-full bg-warning px-1',
          WEB ? 'absolute -right-0.5 -top-0.5' : 'absolute right-0.5 top-0.5'
        )}
      >
        <Text className='text-center text-[10px] leading-4 text-warning-foreground'>
          {total}
        </Text>
      </Box>
    ) : undefined;

  return (
    <Box className='flex flex-row items-center gap-2'>
      {iconOnly ? (
        WEB ? (
          // Not `IconButton`: the tooltip lists the issues (the name is the
          // label with the count), and the button carries `data-issues`.
          <Tooltip
            content={total > 0 ? title : label}
            placement='bottom'
            delayShow={150}
          >
            <Pressable
              keepFocus
              testID='fix-formatting'
              data={{ issues: total }}
              label={label}
              disabled={total === 0}
              onClick={run}
              className={cn(TOOLBAR_ICON, TOOLBAR_IDLE)}
            >
              <Icon
                name='wrenchScrewdriver'
                className='h-5 w-5 text-foreground'
              />
              {badge}
            </Pressable>
          </Tooltip>
        ) : (
          <IconButton
            icon='wrenchScrewdriver'
            // The name carries the count (`Fix formatting (5)`); the badge shows it.
            label={label}
            disabled={total === 0}
            testId='fix-formatting'
            onClick={run}
            badge={badge}
          />
        )
      ) : (
        // The web's own tooltip (`title`) lists the issues; React Native has none.
        <Pressable
          keepFocus
          testID='fix-formatting'
          data={{ issues: total }}
          title={title}
          label={WEB ? undefined : label}
          disabled={total === 0}
          onClick={run}
          className={className ?? TEXT_BUTTON}
        >
          <Text size='sm'>{label}</Text>
        </Pressable>
      )}
      {done ? (
        <StatusLine testID='fix-formatting-done'>{done}</StatusLine>
      ) : null}
    </Box>
  );
}
