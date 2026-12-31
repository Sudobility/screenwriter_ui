import { useState } from 'react';
import { UI_PLATFORM } from '@sudobility/ui';
import { Box, Pressable, Text } from '@sudobility/ui/components';
import { Icon, useTexts } from '../host';
import { Field } from '../common/Field';
import { DynamicText } from '../common/DynamicText';
import { fill } from '../texts';
import { useFilteredGroups, type AiAction } from './actions';

export interface AiListScreenProps {
  /** Opens an action's options screen. The action carries the host's title and blurb. */
  onOpen(action: AiAction): void;
  /**
   * The search text, when the parent keeps it. Default: kept here (so on
   * React Native, where the list is unmounted behind an action, it starts
   * empty again on the way back).
   */
  query?: string;
  onQueryChange?(query: string): void;
}

const WEB = UI_PLATFORM === 'web';
// The web's search box is the design system's input; React Native's is a
// taller touch target.
const SEARCH = WEB
  ? 'h-10 w-full rounded-md bg-card px-3 py-2 text-sm'
  : 'rounded-md bg-card px-2.5 py-2 text-sm';
const GROUP_HEADING = WEB
  ? 'text-[11px] font-semibold uppercase tracking-wide text-muted-foreground'
  : 'text-[11px] font-bold uppercase tracking-wide text-muted-foreground';
const ROW = WEB
  ? 'flex w-full flex-row items-start gap-2 rounded border border-border bg-card p-2 text-left hover:bg-muted'
  : 'flex w-full flex-row items-start gap-2 rounded-md border border-border bg-card p-2';

/**
 * The wizard's first screen: a searchable, grouped list of AI actions.
 * Selecting a row opens that action's options screen (`onOpen`).
 */
export function AiListScreen({
  onOpen,
  query: controlled,
  onQueryChange,
}: AiListScreenProps) {
  const t = useTexts().aiWizard;
  const [own, setOwn] = useState('');
  const query = controlled ?? own;
  const setQuery = (q: string) => {
    setOwn(q);
    onQueryChange?.(q);
  };
  const groups = useFilteredGroups(query);

  return (
    <Box testID='ai-action-list' className='flex flex-col gap-3'>
      <Field
        type='search'
        testID='ai-action-search'
        aria-label={t.searchLabel}
        placeholder={t.searchPlaceholder}
        value={query}
        onChange={setQuery}
        className={SEARCH}
      />
      {groups.length === 0 ? (
        <Text size='xs' color='muted'>
          {fill(t.noMatch, { query })}
        </Text>
      ) : null}
      {groups.map(({ group, label, actions }) => (
        <Box as='section' key={group} className='flex flex-col gap-1'>
          <DynamicText as='h3' className={GROUP_HEADING}>
            {label}
          </DynamicText>
          <Box as='ul' className='flex flex-col gap-1'>
            {actions.map(a => (
              <Box as='li' key={a.id} className='flex flex-col'>
                <Pressable
                  testID={`ai-action-${a.id}`}
                  // React Native names the row by its title; the web by its text.
                  label={WEB ? undefined : a.title}
                  onClick={() => onOpen(a)}
                  className={ROW}
                >
                  <Box className='flex min-w-0 flex-1 flex-col'>
                    <Text size='sm' weight='medium'>
                      {a.title}
                    </Text>
                    <Text size='xs' color='muted'>
                      {a.blurb}
                    </Text>
                  </Box>
                  {WEB ? (
                    <DynamicText
                      aria-hidden
                      className='mt-0.5 text-muted-foreground'
                    >
                      ›
                    </DynamicText>
                  ) : (
                    <Icon
                      name='chevronRight'
                      className='mt-0.5 h-4 w-4 text-muted-foreground'
                    />
                  )}
                </Pressable>
              </Box>
            ))}
          </Box>
        </Box>
      ))}
    </Box>
  );
}
