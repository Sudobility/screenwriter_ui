// The images components as React Native has them: its own layouts, button
// kinds and dialog footer. `UI_PLATFORM` is the only thing replaced; the
// components are still drawn with the web's stand-ins, which jsdom can draw.
import { act, fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AiActions } from '@sudobility/screenwriter_lib';
import { insertShot, setShotStoryboard } from '@sudobility/screenwriter_lib';
import { getSelectionStore } from '@sudobility/writing_ui';
import {
  CharacterSheetSection,
  DEFAULT_SCREENWRITER_TEXTS,
  GenerateStoryboardButton,
  ImageTile,
  LocationSheetSection,
  ProductionImagesSection,
  StoryboardDetail,
  StoryboardSection,
} from '../src';
import { createMemoryHost } from './memory-host';
import { renderWithHost } from './render';

vi.mock('@sudobility/ui', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/ui')>()),
  UI_PLATFORM: 'ios',
}));

const fake = vi.hoisted(() => ({
  ai: null as unknown,
  project: { data: { visualStyleId: null as string | null } },
  storyboard: vi.fn(async (..._args: unknown[]) => ({
    status: 'ok',
    result: { frames: [] },
  })),
  apply: vi.fn(async (..._args: unknown[]) => ({ images: [] })),
}));

vi.mock('@sudobility/screenwriter_lib', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/screenwriter_lib')>()),
  useScreenwriter: () => ({}),
  useAiActions: () => fake.ai,
  runStoryboardFromShot: fake.storyboard,
  applyShotStoryboard: fake.apply,
}));
vi.mock('@sudobility/screenwriter_client', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/screenwriter_client')>()),
  useProject: () => fake.project,
}));

const TILES = Array.from(
  { length: 16 },
  (_, i) => `data:image/png;base64,T${i}`
);

beforeEach(() => {
  vi.clearAllMocks();
  fake.project = { data: { visualStyleId: null } };
  fake.ai = {
    available: true,
    loaded: true,
    mode: 'live',
    credits: null,
    busy: false,
    error: null,
    clearError: vi.fn(),
    needsConsent: false,
    acceptConsent: vi.fn(async () => {}),
    declineConsent: vi.fn(),
    run: vi.fn(async () => null),
  } satisfies AiActions;
});

function sceneHost() {
  const host = createMemoryHost();
  const sceneId = String(host.model.scenes()[0]!.id);
  return { host, sceneId };
}

describe('images on React Native', () => {
  it('sheets: filled run buttons, a wrapping 4-across looks grid, a tall field', async () => {
    renderWithHost(
      <CharacterSheetSection
        documentId='d1'
        characterId='c1'
        characterInfo='MAYA'
        value={{
          description: '',
          looksImageId: 'looks-1',
          selectedLook: 0,
          sheetImageId: null,
        }}
        onChange={vi.fn()}
        loadLooks={async () => TILES}
      />
    );
    expect(
      screen.getByRole('button', { name: 'Regenerate 16 looks' })
    ).toHaveClass('bg-primary');
    expect(screen.getByTestId('character-appearance')).toHaveClass(
      'min-h-[64px]',
      'rounded-md',
      'text-[13px]'
    );
    const group = await screen.findByRole('group', { name: 'Character looks' });
    expect(group).toHaveClass('flex-row', 'flex-wrap');
    expect(group).not.toHaveClass('grid');
    expect(group.children).toHaveLength(16);
    expect(group.firstElementChild).toHaveClass('w-1/4');
    expect(within(group).getAllByRole('button')[0]).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });

  it('location times: always two across', async () => {
    renderWithHost(
      <LocationSheetSection
        documentId='d1'
        locationId='l1'
        locationName='Old Mill'
        value={{
          description: '',
          looksImageId: null,
          selectedLook: null,
          timeImageIds: { night: 'x1' },
        }}
        onChange={vi.fn()}
        loadTimeImage={async () => 'data:night'}
      />
    );
    const picture = await screen.findByAltText('Old Mill in the night');
    // The frame of the contract's `Image` states the size; the picture fills it.
    expect(picture.parentElement).toHaveClass('aspect-[4/3]', 'rounded-md');
    expect(picture).toHaveClass('h-full', 'w-full', 'object-cover');
    expect(picture.closest('figure')).toHaveClass('w-1/2');
  });

  it('a tile has a border only while selected', () => {
    const { rerender } = renderWithHost(
      <ImageTile src='data:a' alt='A' selected={false} onSelect={vi.fn()} />
    );
    // The tile's frame is the box around its picture and its press area.
    const tile = () => screen.getByAltText('A').closest('.justify-center')!;
    expect(tile()).toHaveClass('rounded-lg');
    expect(tile()).not.toHaveClass('border-2');
    rerender(<ImageTile src='data:a' alt='A' selected onSelect={vi.fn()} />);
    expect(tile()).toHaveClass('border-2', 'border-primary');
  });

  it('production images: the whole sentence is the style link', () => {
    const onChooseStyle = vi.fn();
    renderWithHost(
      <ProductionImagesSection
        documentId='d1'
        projectId='p1'
        subjectId='v1'
        kind='vehicle'
        images={[]}
        onChange={vi.fn()}
        onChooseStyle={onChooseStyle}
      />
    );
    const link = screen.getByTestId('production-images-choose-style');
    expect(link).toHaveTextContent(
      'Choose a project image style before generating images.'
    );
    fireEvent.click(link);
    expect(onChooseStyle).toHaveBeenCalled();
  });

  it('AI panel storyboards: outlined run button per shot, full-width run-all', () => {
    const { host, sceneId } = sceneHost();
    insertShot(host, sceneId, null, { label: 'WIDE' });
    renderWithHost(
      <StoryboardSection
        host={host}
        documentId='d1'
        scene={{ id: sceneId, heading: 'INT. ROOM' }}
      />
    );
    expect(screen.getByTestId('ai-storyboard-instructions')).toHaveClass(
      'min-h-[48px]'
    );
    expect(screen.getByTestId('ai-storyboard-shot-generate')).toHaveClass(
      'px-3'
    );
    expect(screen.getByTestId('ai-storyboard-generate-all')).not.toHaveClass(
      'self-start'
    );
  });

  it('storyboard detail: scrolls inside, two frames across, typographic wording', async () => {
    const { host, sceneId } = sceneHost();
    const shotId = insertShot(host, sceneId, null, { label: 'WIDE' })!;
    const { rerender } = renderWithHost(
      <StoryboardDetail
        host={host}
        documentId='d1'
        sceneId={sceneId}
        loadFrame={async () => 'data:f'}
      />
    );
    expect(screen.getByTestId('storyboard-detail')).toHaveTextContent(
      'this scene’s shots'
    );
    expect(DEFAULT_SCREENWRITER_TEXTS.storyboardDetail.noBoards).toContain(
      'scene’s'
    );
    act(() =>
      setShotStoryboard(host, shotId, {
        images: [{ id: 'f1', description: 'Maya', styleId: 's' }],
      } as never)
    );
    rerender(
      <StoryboardDetail
        host={host}
        documentId='d1'
        sceneId={sceneId}
        loadFrame={async () => 'data:f'}
      />
    );
    const detail = screen.getByTestId('storyboard-detail');
    expect(detail).not.toHaveClass('overflow-y-auto');
    const frame = await screen.findByTestId('storyboard-frame');
    expect(frame.parentElement).toHaveClass('w-1/2');
    expect(frame.parentElement!.parentElement).toHaveClass('flex-wrap');
  });

  it('toolbar dialog: Generate is the dialog action, not a button in the body', async () => {
    const { host, sceneId } = sceneHost();
    insertShot(host, sceneId, null, { label: 'WIDE' });
    renderWithHost(<GenerateStoryboardButton host={host} documentId='d1' />);
    const elementId = host.model.elements()[1]!.id;
    const pos = { elementId, offset: 0 };
    act(() => getSelectionStore(host).set({ anchor: pos, head: pos } as never));
    fireEvent.click(screen.getByTestId('generate-storyboard'));
    expect(screen.queryByTestId('generate-storyboard-run')).toBeNull();
    const action = screen.getByRole('button', { name: 'Generate storyboards' });
    expect(action).toBeEnabled();
    await act(async () => {
      fireEvent.click(action);
    });
    expect(fake.storyboard).toHaveBeenCalled();
  });
});
