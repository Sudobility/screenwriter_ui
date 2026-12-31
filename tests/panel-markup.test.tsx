// The web markup of the panel chrome (PanelFrame's bar and scroller, the AI
// wizard's stack of screens), element by element. The snapshots were taken
// from the markup the Playwright suite of `screenwriter_app` runs against;
// they fail on any change to an element, an attribute, a class or a test id.
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { PanelFrame } from '../src';
import { WizardStack } from '../src/aiwizard/WizardStack';
import { renderWithHost } from './render';

function Stack({ onClose }: { onClose(): void }) {
  const [id, setId] = useState<string | null>(null);
  return (
    <WizardStack
      testID='ai-panel'
      ariaLabel='AI'
      rootTitle='AI'
      detail={id ? { id, title: 'Polish dialogue' } : null}
      onBack={() => setId(null)}
      onClose={onClose}
      closeLabel='Close'
      backLabel='Back'
      bodyClassName='gap-3 p-3'
      renderRoot={top => (
        <button
          data-testid='open'
          data-top={String(top)}
          onClick={() => setId('polish')}
        >
          open
        </button>
      )}
      renderDetail={(detailId, top) => (
        <span data-testid='detail' data-top={String(top)}>
          {detailId}
        </span>
      )}
    />
  );
}

describe('the web markup of the panel chrome', () => {
  it('PanelFrame: a bar with title, subtitle and Close over the scroller', () => {
    const { container } = renderWithHost(
      <PanelFrame
        title='Comments'
        subtitle='3 open'
        testId='comments-panel'
        onClose={() => {}}
      >
        <span data-testid='inside' />
      </PanelFrame>
    );
    expect(container.firstElementChild).toMatchSnapshot();
  });

  it('PanelFrame: no subtitle, its own label, close text and body classes', () => {
    const { container } = renderWithHost(
      <PanelFrame
        title='Title page'
        testId='title-page-panel'
        ariaLabel='Title page editor'
        closeLabel='Done'
        bodyClassName='p-0'
        onClose={() => {}}
      >
        x
      </PanelFrame>
    );
    expect(container.firstElementChild).toMatchSnapshot();
  });

  it('the wizard stack: the list, an action sliding in, at rest, and back', async () => {
    const onClose = vi.fn();
    const { container } = renderWithHost(<Stack onClose={onClose} />);
    const panel = container.firstElementChild!;
    expect(panel).toMatchSnapshot('the list alone');

    fireEvent.click(screen.getByTestId('open'));
    const layer = () =>
      screen.getByTestId('detail').closest<HTMLElement>('.absolute')!;
    expect(layer()).toHaveClass('translate-x-full');
    expect(panel).toMatchSnapshot('the action placed off to the right');
    await waitFor(() => expect(layer()).toHaveClass('translate-x-0'));
    expect(panel).toMatchSnapshot('the action sliding in');
    await waitFor(() => expect(layer().className).toBe('absolute inset-0'));
    expect(panel).toMatchSnapshot('the action over the list');

    // What the e2e suite presses: Back by its name inside the panel.
    fireEvent.click(
      within(screen.getByTestId('ai-panel')).getByRole('button', {
        name: 'Back',
      })
    );
    expect(panel).toMatchSnapshot('the action about to slide out');
    await waitFor(() => expect(layer()).toHaveClass('translate-x-full'));
    expect(panel).toMatchSnapshot('the action sliding out');
    await waitFor(() => expect(screen.queryByTestId('detail')).toBeNull());
    expect(panel).toMatchSnapshot('the list again');

    await act(async () => {
      fireEvent.click(screen.getByTestId('ai-close'));
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
