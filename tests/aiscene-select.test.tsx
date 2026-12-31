import { screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import type { AiActions } from '@sudobility/screenwriter_lib';
import { InsertShotsSection, SmartPasteSection } from '../src';
import { createMemoryHost } from './memory-host';
import { renderWithHost } from './render';

// The real dropdown (not the stand-in of `aiscene.test.tsx`): what its
// trigger shows before and without a choice.
const ai: AiActions = {
  available: true,
  loaded: true,
  mode: 'live',
  credits: 12,
  busy: false,
  error: null,
  clearError: vi.fn(),
  needsConsent: false,
  acceptConsent: vi.fn(async () => {}),
  declineConsent: vi.fn(),
  run: vi.fn(async () => null),
};
vi.mock('@sudobility/screenwriter_lib', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/screenwriter_lib')>()),
  useAiActions: () => ai,
}));

it('Smart Paste: the menu shows its placeholder until a kind is chosen', () => {
  const host = createMemoryHost();
  renderWithHost(
    <SmartPasteSection host={host} scene={null} onInserted={vi.fn()} />,
    { texts: { smartPaste: { select: 'Einfügen als' } } }
  );
  const select = screen.getByTestId('smart-paste-select');
  expect(select).toHaveAttribute('role', 'combobox');
  expect(select).toHaveTextContent('Einfügen als');
  expect(select).toBeEnabled();
  expect(screen.getByTestId('ai-credits')).toHaveTextContent('Credits: 12');
});

it('a scope menu shows the chosen scope under its label', () => {
  const host = createMemoryHost();
  renderWithHost(<InsertShotsSection host={host} scene={null} />);
  expect(screen.getByText('What to break down')).toBeInTheDocument();
  expect(screen.getByTestId('ai-insert-shots-scope')).toHaveTextContent(
    'Current scene'
  );
});
