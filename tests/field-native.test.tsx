// The React Native branch of the shared `Field` and `Check` (`UI_PLATFORM`
// mocked), over the web side of the contract's `Input`, `TextArea` and
// `Checkbox`.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Check, Field } from '../src/common/Field';

vi.mock('@sudobility/ui', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/ui')>()),
  UI_PLATFORM: 'ios',
}));

describe('Field on React Native', () => {
  it('is a multiline field with its test id on the field and a height by its rows', () => {
    const onChange = vi.fn();
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    render(
      <>
        <Field
          multiline
          rows={3}
          testID='comment-draft'
          aria-label='Comment'
          value='a'
          onChange={onChange}
          onFocus={onFocus}
          onBlur={onBlur}
          placeholder='Comment…'
          spellCheck={false}
        />
        <Field
          multiline
          disabled
          testID='tall'
          value=''
          onChange={() => {}}
          className='min-h-[44px]'
        />
      </>
    );
    const field = screen.getByTestId('comment-draft') as HTMLTextAreaElement;
    expect(field.tagName).toBe('TEXTAREA');
    expect(field).toHaveAttribute('aria-label', 'Comment');
    expect(field.placeholder).toBe('Comment…');
    // The field's surface with the taller touch target, 20 points a row.
    expect(field).toHaveClass('border-border', 'py-1.5', 'min-h-[60px]');
    // Auto-correction follows the spelling check.
    expect(field).toHaveAttribute('autocorrect', 'off');
    fireEvent.change(field, { target: { value: 'ab' } });
    expect(onChange).toHaveBeenCalledWith('ab');
    fireEvent.focus(field);
    fireEvent.blur(field);
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onBlur).toHaveBeenCalledTimes(1);

    // A stated height wins; a disabled field is faded by a class.
    const tall = screen.getByTestId('tall');
    expect(tall).toBeDisabled();
    expect(tall).toHaveClass('min-h-[44px]', 'opacity-50');
    expect(tall.className).not.toContain('min-h-[40px]');
  });

  it('types a date as text, with the form as placeholder, and a search as a plain field', () => {
    render(
      <>
        <Field
          type='date'
          testID='rev-date'
          aria-label='Revision date'
          placeholder='yyyy-mm-dd'
          value='2026-03-04'
          spellCheck
          onChange={() => {}}
        />
        <Field type='search' testID='find' value='' onChange={() => {}} />
      </>
    );
    const field = screen.getByLabelText('Revision date') as HTMLInputElement;
    expect(field.getAttribute('data-testid')).toBe('rev-date');
    expect(field.placeholder).toBe('yyyy-mm-dd');
    // The contract's `Input` gives a date the digits keyboard there.
    expect(field).toHaveAttribute('type', 'date');
    expect(field).toHaveAttribute('autocorrect', 'off');
    expect(screen.getByTestId('find')).toHaveAttribute('type', 'text');
  });

  it('reports typing, and only the submit key as Enter', () => {
    const onChange = vi.fn();
    const onKeyDown = vi.fn();
    const onSubmit = vi.fn();
    const onEscape = vi.fn();
    render(
      <Field
        testID='field'
        value='bob'
        aria-label='Find in project'
        className='flex-1'
        enterKeyHint='search'
        required
        onChange={onChange}
        onKeyDown={onKeyDown}
        onSubmit={onSubmit}
        onEscape={onEscape}
      />
    );
    const input = screen.getByTestId('field');
    expect(input).toHaveAttribute('enterkeyhint', 'search');
    // No forms there: `required` is the web's.
    expect(input).not.toHaveAttribute('required');
    expect(input.className).toContain('flex-1');
    fireEvent.change(input, { target: { value: 'bobby' } });
    expect(onChange).toHaveBeenCalledWith('bobby');
    fireEvent.keyDown(input, { key: 'a' });
    expect(onKeyDown).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(onKeyDown.mock.calls[0]![0]).toMatchObject({
      key: 'Enter',
      shiftKey: false,
    });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    // A desktop keyboard's Escape.
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(onEscape).toHaveBeenCalledTimes(1);
    expect(onKeyDown).toHaveBeenCalledTimes(1);
  });

  it('a multiline field never submits', () => {
    const onSubmit = vi.fn();
    const onKeyDown = vi.fn();
    render(
      <Field
        multiline
        testID='field'
        value=''
        onChange={() => {}}
        onSubmit={onSubmit}
        onKeyDown={onKeyDown}
      />
    );
    fireEvent.keyDown(screen.getByTestId('field'), { key: 'Enter' });
    expect(onSubmit).not.toHaveBeenCalled();
    expect(onKeyDown).not.toHaveBeenCalled();
  });

  it('takes focus on mount and on each new focus signal, only when one is given', () => {
    const field = (signal?: number) => (
      <>
        <button data-testid='other' />
        <Field
          testID='field'
          value='abc'
          onChange={() => {}}
          focusSignal={signal}
        />
      </>
    );
    const view = render(field());
    const input = () => screen.getByTestId('field') as HTMLInputElement;
    expect(document.activeElement).not.toBe(input());
    view.rerender(field(0));
    expect(document.activeElement).toBe(input());
    screen.getByTestId('other').focus();
    view.rerender(field(0));
    expect(document.activeElement).not.toBe(input());
    view.rerender(field(1));
    expect(document.activeElement).toBe(input());
  });
});

describe('Check on React Native', () => {
  it('checks with its test id on the check box, beside its label', () => {
    const onChange = vi.fn();
    render(
      <Check
        testID='rev-display-toggle'
        checked={false}
        onChange={onChange}
        label='Show revision marks'
      />
    );
    fireEvent.click(screen.getByTestId('rev-display-toggle'));
    expect(onChange).toHaveBeenCalledWith(true);
    expect(screen.getByText('Show revision marks')).toBeTruthy();
  });
});
