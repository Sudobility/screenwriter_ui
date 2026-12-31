// The dropdown is Radix's, which jsdom cannot open. A native `select` stands
// in for `MenuSelect`, with the trigger's test id on the `select`
// and each option's on its `option`:
//   vi.mock('../src/common/MenuSelect', () => import('./menu-select-stub'));
import type { MenuSelectProps } from '../src/common/MenuSelect';

export function MenuSelect({
  options,
  value,
  onChange,
  disabled,
  label,
  title,
  testID,
}: MenuSelectProps) {
  return (
    <select
      data-testid={testID}
      aria-label={label}
      title={title}
      value={value}
      disabled={disabled}
      onChange={e => onChange(e.target.value)}
    >
      <option value='' />
      {options.map(o => (
        <option
          key={o.value}
          value={o.value}
          disabled={o.disabled}
          data-testid={o.testID}
        >
          {o.label}
        </option>
      ))}
    </select>
  );
}
