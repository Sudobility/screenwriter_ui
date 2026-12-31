import { UI_PLATFORM } from '@sudobility/ui';
import {
  Box,
  ScrollArea,
  Text,
  cn,
  Pressable,
} from '@sudobility/ui/components';
import { MenuSelect } from './MenuSelect';

/**
 * One option. A bare string is shorthand for `{ value, label: value }`.
 * `disabled`: listed but not choosable. `testID`: the option's own test id
 * (default `<testID>-<value>`).
 */
export type ChipOption =
  | string
  | {
      value: string;
      label: string;
      disabled?: boolean;
      testID?: string;
      /** Web menu only: the option's tooltip. */
      title?: string;
    };

export interface ChipSelectProps {
  options: readonly ChipOption[];
  value: string;
  onChange(value: string): void;
  disabled?: boolean;
  /** Accessible name. */
  label?: string;
  /** Web menu only: the trigger's `title` attribute. */
  title?: string;
  /**
   * `menu`: on the menu's trigger itself (the old web `SelectTrigger` test
   * id, e.g. `ai-tone-select`: a click on it opens the menu, its text is the
   * chosen label). `chips`: on the row. Each option is `<testID>-<value>`
   * unless it states its own.
   */
  testID?: string;
  /**
   * `menu`: a dropdown, the web's look. `chips`: a horizontally scrolling
   * row of chips, one tap per choice, React Native's look. Default: by
   * platform.
   */
  as?: 'menu' | 'chips';
  /** Extra classes of the container (layout: `flex-1`). */
  className?: string;
  /** Menu only: classes of the trigger. Default `bg-card text-xs`. */
  triggerClassName?: string;
  /** Menu only: shown while no option matches `value`. */
  placeholder?: string;
  /** Web menu only: see `MenuSelect`. */
  onCloseFocus?(): void;
}

const normal = (o: ChipOption) =>
  typeof o === 'string' ? { value: o, label: o } : o;

/**
 * Picks one of a short list of options (a tone, a length, a kind): the one
 * control the AI sections use on both platforms.
 */
export function ChipSelect({
  options,
  value,
  onChange,
  disabled,
  label,
  testID,
  title,
  as = UI_PLATFORM === 'web' ? 'menu' : 'chips',
  className,
  triggerClassName = 'bg-card text-xs',
  placeholder,
  onCloseFocus,
}: ChipSelectProps) {
  const items = options.map(normal);
  if (as === 'menu') {
    return (
      <Box className={cn('flex flex-col', className)}>
        <MenuSelect
          options={items.map(o => ({
            ...o,
            testID: o.testID ?? (testID ? `${testID}-${o.value}` : undefined),
          }))}
          value={value}
          onChange={onChange}
          disabled={disabled}
          label={label}
          title={title}
          testID={testID}
          placeholder={placeholder}
          triggerClassName={triggerClassName}
          onCloseFocus={onCloseFocus}
        />
      </Box>
    );
  }
  return (
    <Box
      testID={testID}
      role='group'
      aria-label={label}
      className={cn('flex flex-col', className)}
    >
      <ScrollArea direction='horizontal' hideScrollbar>
        <Box className='flex flex-row gap-1.5'>
          {items.map(o => {
            const selected = o.value === value;
            return (
              // A button with a selected state, as React Native's chips were.
              <Pressable
                key={o.value}
                aria-pressed={selected}
                testID={
                  o.testID ?? (testID ? `${testID}-${o.value}` : undefined)
                }
                disabled={disabled || o.disabled}
                onClick={() => onChange(o.value)}
                className={cn(
                  'flex flex-row items-center rounded-full border px-3 py-1.5',
                  selected
                    ? 'border-primary bg-primary'
                    : 'border-border bg-card'
                )}
              >
                <Text
                  size='sm'
                  className={cn(
                    'text-[13px]',
                    selected ? 'text-primary-foreground' : undefined
                  )}
                >
                  {o.label}
                </Text>
              </Pressable>
            );
          })}
        </Box>
      </ScrollArea>
    </Box>
  );
}
