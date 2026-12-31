import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProjectStyleSettings, resolveSampleImageUrl } from '../src';
import { renderWithHost } from './render';

// The data layer is screenwriter_client's and screenwriter_lib's; here it is canned.
const api = vi.hoisted(() => ({
  project: { role: 'owner', visualStyleId: null as string | null },
  styles: {
    isLoading: false,
    isError: false,
    data: {
      groups: [
        {
          id: 'g1',
          name: 'Painted',
          styles: [
            {
              id: 's1',
              name: 'Watercolor',
              description: 'Soft washes',
              sampleImageUrl: '/samples/s1.png',
            },
            {
              id: 's2',
              name: 'Oil',
              description: 'Thick paint',
              sampleImageUrl: 'https://cdn.example.com/s2.png',
            },
          ],
        },
        {
          id: 'g2',
          name: 'Photo',
          styles: [
            {
              id: 's3',
              name: 'Noir',
              description: 'Black and white',
              sampleImageUrl: 'samples/s3.png',
            },
          ],
        },
      ],
    } as any,
  },
  count: vi.fn(async () => ({ count: 3 })),
  mutate: vi.fn(async () => ({})),
  refetch: vi.fn(async () => ({})),
  load: vi.fn(async () => {}),
}));
vi.mock('@sudobility/screenwriter_client', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/screenwriter_client')>()),
  useProject: () => ({ data: api.project, refetch: api.refetch }),
  useVisualStyles: () => api.styles,
  useUpdateProject: () => ({ mutateAsync: api.mutate }),
  useCountGeneratedImages: () => api.count,
}));
vi.mock('@sudobility/screenwriter_lib', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/screenwriter_lib')>()),
  useScreenwriter: () => ({
    stores: { projects: { getState: () => ({ load: api.load }) } },
  }),
}));

const API = 'https://api.example.com/';
const openGroup = (id = 'g1') => {
  fireEvent.click(screen.getByTestId('project-style-choose'));
  fireEvent.click(screen.getByTestId(`project-style-group-${id}`));
};

beforeEach(() => {
  api.project = { role: 'owner', visualStyleId: null };
  api.styles.isLoading = false;
  api.styles.isError = false;
  api.count.mockClear();
  api.count.mockImplementation(async () => ({ count: 3 }));
  api.mutate.mockClear();
  api.mutate.mockImplementation(async () => ({}));
  api.refetch.mockClear();
  api.load.mockClear();
});

describe('resolveSampleImageUrl', () => {
  it('keeps absolute URLs and resolves the rest against the API', () => {
    expect(resolveSampleImageUrl('https://cdn.x/a.png', API)).toBe(
      'https://cdn.x/a.png'
    );
    expect(resolveSampleImageUrl('/samples/a.png', API)).toBe(
      'https://api.example.com/samples/a.png'
    );
    expect(
      resolveSampleImageUrl('/samples/a.png', 'https://api.example.com/v1')
    ).toBe('https://api.example.com/samples/a.png');
    expect(resolveSampleImageUrl('samples/a.png', API)).toBe(
      'https://api.example.com/samples/a.png'
    );
  });
});

describe('ProjectStyleSettings', () => {
  it('walks settings -> groups -> styles, and Back walks out again', () => {
    const onClose = vi.fn();
    renderWithHost(
      <ProjectStyleSettings projectId='p1' apiBaseUrl={API} onClose={onClose} />
    );
    // As the web library drew it: a section under its heading, rows that end in a mark.
    expect(screen.getByText('Project settings').tagName).toBe('H2');
    expect(screen.getByTestId('project-style-settings').tagName).toBe(
      'SECTION'
    );
    expect(screen.getByTestId('project-style-choose').textContent).toContain(
      '›'
    );
    expect(screen.getByTestId('project-style-current').textContent).toBe(
      'Current style: Undefined'
    );
    fireEvent.click(screen.getByTestId('project-style-choose'));
    expect(screen.getByText('Painted')).toBeTruthy();
    expect(screen.getByText('2 styles')).toBeTruthy();
    expect(screen.getByText('1 style')).toBeTruthy();
    fireEvent.click(screen.getByTestId('project-style-group-g1'));
    expect(screen.getByText('Watercolor')).toBeTruthy();
    const img = screen.getByAltText('Watercolor sample') as HTMLImageElement;
    expect(img.getAttribute('src')).toBe(
      'https://api.example.com/samples/s1.png'
    );

    const back = screen.getByTestId('project-style-back');
    fireEvent.click(back);
    expect(screen.getByText('Photo')).toBeTruthy();
    fireEvent.click(back);
    expect(screen.getByText('Project settings')).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(back);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('asks the app’s confirm with the image count, then saves and reloads', async () => {
    const confirm = vi.fn(async (_message: string) => true);
    renderWithHost(
      <ProjectStyleSettings
        projectId='p1'
        apiBaseUrl={API}
        onClose={() => {}}
        confirm={confirm}
      />
    );
    openGroup();
    await act(async () => {
      fireEvent.click(screen.getByTestId('project-style-s1'));
    });
    expect(api.count).toHaveBeenCalledWith('p1');
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(confirm.mock.calls[0]![0]).toContain(
      'permanently delete 3 generated images from this project'
    );
    expect(api.mutate).toHaveBeenCalledWith({
      visualStyleId: 's1',
      confirmDeleteGeneratedImages: true,
    });
    expect(api.refetch).toHaveBeenCalled();
    expect(api.load).toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('does nothing when the confirm is declined', async () => {
    api.count.mockImplementation(async () => ({ count: 1 }));
    const confirm = vi.fn(async (_message: string) => false);
    renderWithHost(
      <ProjectStyleSettings
        projectId='p1'
        apiBaseUrl={API}
        onClose={() => {}}
        confirm={confirm}
      />
    );
    openGroup();
    await act(async () => {
      fireEvent.click(screen.getByTestId('project-style-s2'));
    });
    expect(confirm.mock.calls[0]![0]).toContain('1 generated image from');
    expect(api.mutate).not.toHaveBeenCalled();
    expect(screen.getByTestId('project-style-s2')).toHaveProperty(
      'disabled',
      false
    );
  });

  it('asks in its own dialog when the app passes no confirm', async () => {
    renderWithHost(
      <ProjectStyleSettings
        projectId='p1'
        apiBaseUrl={API}
        onClose={() => {}}
      />,
      { texts: { projectStyle: { confirmContinue: 'Go on' } } }
    );
    openGroup();
    await act(async () => {
      fireEvent.click(screen.getByTestId('project-style-s1'));
    });
    let dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/permanently delete 3/)).toBeTruthy();
    // Tiles are disabled while the question is open.
    expect(screen.getByTestId('project-style-s2')).toHaveProperty(
      'disabled',
      true
    );
    await act(async () => {
      fireEvent.click(
        within(dialog)
          .getAllByRole('button', { name: 'Cancel' })
          .find(b => b.textContent === 'Cancel')!
      );
    });
    expect(api.mutate).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    await act(async () => {
      fireEvent.click(screen.getByTestId('project-style-s1'));
    });
    dialog = await screen.findByRole('dialog');
    await act(async () => {
      fireEvent.click(within(dialog).getByRole('button', { name: 'Go on' }));
    });
    expect(api.mutate).toHaveBeenCalledWith({
      visualStyleId: 's1',
      confirmDeleteGeneratedImages: true,
    });
  });

  it('marks the selected style, offers Clear, and ignores a press on it', async () => {
    api.project = { role: 'manager', visualStyleId: 's2' };
    const confirm = vi.fn(async (_message: string) => true);
    renderWithHost(
      <ProjectStyleSettings
        projectId='p1'
        apiBaseUrl={API}
        onClose={() => {}}
        confirm={confirm}
      />
    );
    expect(screen.getByTestId('project-style-current').textContent).toBe(
      'Current style: Oil'
    );
    openGroup();
    const tile = screen.getByTestId('project-style-s2');
    expect(tile.getAttribute('aria-pressed')).toBe('true');
    // The tiles are the cells of a CSS grid, as in the old web library.
    expect(tile.parentElement?.className).toBe(
      'grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4'
    );
    expect(within(tile).getByText('Selected')).toBeTruthy();
    await act(async () => {
      fireEvent.click(tile);
    });
    expect(api.count).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.click(screen.getByTestId('project-style-clear'));
    });
    expect(api.mutate).toHaveBeenCalledWith({
      visualStyleId: null,
      confirmDeleteGeneratedImages: true,
    });
  });

  it('is read-only without edit access', () => {
    api.project = { role: 'viewer', visualStyleId: 's1' };
    renderWithHost(
      <ProjectStyleSettings
        projectId='p1'
        apiBaseUrl={API}
        onClose={() => {}}
      />
    );
    openGroup();
    expect(
      screen.getByText('You need project edit access to change the style.')
    ).toBeTruthy();
    expect(screen.getByTestId('project-style-s1')).toHaveProperty(
      'disabled',
      true
    );
    expect(screen.queryByTestId('project-style-clear')).toBeNull();
  });

  it('shows load and save errors', async () => {
    api.styles.isError = true;
    api.mutate.mockImplementation(async () => {
      throw new Error('Server said no');
    });
    renderWithHost(
      <ProjectStyleSettings
        projectId='p1'
        apiBaseUrl={API}
        onClose={() => {}}
        confirm={async () => true}
      />
    );
    expect(screen.getByTestId('project-style-error').textContent).toBe(
      'Could not load visual styles.'
    );
    openGroup();
    await act(async () => {
      fireEvent.click(screen.getByTestId('project-style-s1'));
    });
    expect(screen.getByTestId('project-style-error').textContent).toBe(
      'Server said no'
    );
    expect(api.load).not.toHaveBeenCalled();
  });
});
