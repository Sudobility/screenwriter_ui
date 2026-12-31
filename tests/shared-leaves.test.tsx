// Controls that used to be written once per platform and are now one shared
// component over a small leaf: their web markup is what it was.
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Field } from '../src';
import { CatalogButton } from '../src/catalog/parts';
import { Box } from '@sudobility/ui/components';
import { renderWithHost } from './render';

describe('CatalogButton on the web', () => {
  it('is a bare button with the title, the toggle state and its classes', () => {
    const onClick = vi.fn();
    const onRow = vi.fn();
    renderWithHost(
      <Box onClick={onRow}>
        <CatalogButton
          testID='rail-beats'
          title='Beats'
          label='Beats'
          active
          onClick={onClick}
          className='flex h-9 w-9'
        >
          x
        </CatalogButton>
        <CatalogButton testID='off' active={false} disabled onClick={onClick}>
          y
        </CatalogButton>
        <CatalogButton testID='plain' onClick={onClick}>
          z
        </CatalogButton>
      </Box>
    );
    const on = screen.getByTestId('rail-beats');
    expect(on.tagName).toBe('BUTTON');
    expect(on.getAttributeNames().sort()).toEqual([
      'aria-label',
      'aria-pressed',
      'class',
      'data-active',
      'data-testid',
      'title',
      'type',
    ]);
    expect(on).toHaveAttribute('type', 'button');
    expect(on).toHaveAttribute('title', 'Beats');
    expect(on).toHaveAttribute('aria-pressed', 'true');
    expect(on).toHaveAttribute('data-active', 'true');
    // The contract's Pressable: a button with no browser styling, laid out
    // by the button's own classes.
    expect(on.className).toBe(
      'appearance-none border-0 bg-transparent p-0 text-left text-inherit cursor-pointer flex-row flex h-9 w-9'
    );
    // A press does not reach the row around the button.
    fireEvent.click(on);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onRow).not.toHaveBeenCalled();

    const off = screen.getByTestId('off');
    expect(off).toHaveAttribute('aria-pressed', 'false');
    expect(off).toHaveAttribute('data-active', 'false');
    expect(off).toBeDisabled();
    // Without classes of its own it is laid out as a web button is: inline.
    expect(off.className).toBe(
      'appearance-none border-0 bg-transparent p-0 text-left text-inherit cursor-not-allowed inline-block flex-row opacity-40'
    );
    const plain = screen.getByTestId('plain');
    expect(plain).not.toHaveAttribute('aria-pressed');
    expect(plain).not.toHaveAttribute('data-active');
  });
});

describe('the field surface', () => {
  it('is the same classes on the web field as before', () => {
    renderWithHost(<Field value='' onChange={() => {}} testID='f' />);
    expect(screen.getByTestId('f').className).toBe(
      'min-w-0 rounded border border-border bg-background px-2 py-1 text-foreground placeholder:text-muted-foreground disabled:opacity-50'
    );
  });
});
