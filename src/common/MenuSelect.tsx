import { UI_PLATFORM } from '@sudobility/ui';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Box,
} from '@sudobility/ui/components';

/** One choice of a `MenuSelect`. */
export interface MenuSelectOption {
  value: string;
  label: string;
  /** Listed, but cannot be chosen. */
  disabled?: boolean;
  /** Web: `data-testid` on the option (the e2e suite clicks options by test id). */
  testID?: string;
  /** Web only: the option's `title` attribute (its tooltip). */
  title?: string;
}

/**
 * A dropdown that picks one of a short list (the contract's `Select`), with
 * what its shared types do not carry: a test id and an accessible name on
 * the trigger itself (the web e2e suite clicks it, and reads its text and
 * state), and a test id on each option.
 */
export interface MenuSelectProps {
  options: readonly MenuSelectOption[];
  value: string;
  onChange(value: string): void;
  disabled?: boolean;
  /** The trigger's accessible name. */
  label?: string;
  /** Web only: the trigger's `title` attribute. */
  title?: string;
  /** Web: `data-testid` on the trigger. React Native: `testID` of the control's container. */
  testID?: string;
  /** Web: shown while no option matches `value`. */
  placeholder?: string;
  /** Classes of the trigger. */
  triggerClassName?: string;
  /**
   * Web only: called when the menu closes, in place of the browser putting
   * keyboard focus back on the trigger (the editor's toolbar hands it back to
   * the script).
   */
  onCloseFocus?(): void;
}

const WEB = UI_PLATFORM === 'web';

export function MenuSelect({
  options,
  value,
  onChange,
  disabled,
  label,
  title,
  testID,
  placeholder,
  triggerClassName,
  onCloseFocus,
}: MenuSelectProps) {
  const select = (
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      {/* React Native's name and test id go on the box around the select (below). */}
      <SelectTrigger
        className={triggerClassName}
        aria-label={WEB ? label : undefined}
        title={title}
        testID={WEB ? testID : undefined}
      >
        <SelectValue placeholder={WEB ? placeholder : undefined} />
      </SelectTrigger>
      <SelectContent
        onCloseAutoFocus={
          WEB && onCloseFocus
            ? e => {
                e.preventDefault();
                onCloseFocus();
              }
            : undefined
        }
      >
        {options.map(o => (
          <SelectItem
            key={o.value}
            value={o.value}
            disabled={o.disabled}
            testID={WEB ? o.testID : undefined}
            title={o.title}
          >
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
  // React Native's `Select` draws its own trigger and sheet; the test id
  // and the name go on a box around it.
  return WEB ? (
    select
  ) : (
    <Box testID={testID} aria-label={label}>
      {select}
    </Box>
  );
}
