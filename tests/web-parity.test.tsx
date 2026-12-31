// What the old web library did and the merged one must keep on the web:
// details the Playwright suite cannot see but a writer can.
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import { Field } from '../src/common/Field';
import { renderWithHost } from './render';

describe('Field on the web', () => {
  it('submits on Enter also while an input method is composing', () => {
    // The old web library's fields had `onKeyDown={e => e.key === "Enter" && …}`: no composition guard.
    const onSubmit = vi.fn();
    renderWithHost(
      <Field value='ni' onChange={() => {}} onSubmit={onSubmit} testID='f' />
    );
    fireEvent.keyDown(screen.getByTestId('f'), {
      key: 'Enter',
      isComposing: true,
    });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(screen.getByTestId('f'), { key: 'Enter' });
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });

  it('carries maxLength and required as attributes', () => {
    renderWithHost(
      <Field value='' onChange={() => {}} maxLength={12} required testID='f' />
    );
    const field = screen.getByTestId('f') as HTMLInputElement;
    expect(field.maxLength).toBe(12);
    expect(field.required).toBe(true);
  });
});

// Every source file's text (Vite reads them; the tests have no Node types).
const SOURCES = (
  import.meta as unknown as {
    glob(pattern: string, options: object): Record<string, string>;
  }
).glob('../src/**/*.{ts,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
});

describe('colours', () => {
  const PALETTE =
    /\b(?:bg|text|border|ring|outline|fill|stroke|from|to|via|divide|placeholder|decoration|shadow)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|white|black)(?:-\d+)?\b/;
  const VALUE = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\((?!var\()/;
  // The one literal: white text on a revision set's own colour, which is
  // data (an ink for white paper), not a theme colour.
  const ALLOWED = new Set(["const ON_REVISION_COLOR = '#ffffff';"]);

  it('are theme tokens: no palette class and no colour value in src', () => {
    const found: string[] = [];
    expect(Object.keys(SOURCES).length).toBeGreaterThan(100);
    for (const [file, text] of Object.entries(SOURCES)) {
      text.split('\n').forEach((line, i) => {
        const code = line.trim();
        // Comments and doc text may name a colour.
        if (/^(\/\/|\*|\/\*)/.test(code) || ALLOWED.has(code)) return;
        if (PALETTE.test(code) || VALUE.test(code)) {
          found.push(`${file}:${i + 1}: ${code}`);
        }
      });
    }
    expect(found).toEqual([]);
  });

  it('draw a selected surface in the accent pair and a hovered or pressed one muted', () => {
    // The theme's `accent` is its quiet selected surface, with a readable
    // `accent-foreground`; `muted` is what a pointer or a press shows. A
    // selected row is so told apart from a hovered one.
    const found: string[] = [];
    for (const [file, text] of Object.entries(SOURCES)) {
      // Never the same surface for selected as for hover.
      if (/selected \? 'bg-muted'/.test(text)) found.push(`${file}: muted`);
      // An accent surface comes with its own text colour.
      if (/bg-accent/.test(text) && !/text-accent-foreground/.test(text))
        found.push(`${file}: accent without accent-foreground`);
    }
    expect(found).toEqual([]);
    const selectedRows = [
      SOURCES['../src/catalog/EditorSidebar.tsx'],
      SOURCES['../src/catalog/parts.tsx'],
    ];
    for (const text of selectedRows) {
      expect(text).toMatch(/selected \? 'bg-accent'/);
    }
  });
});
