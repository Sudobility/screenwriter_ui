import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AiActions } from '@sudobility/screenwriter_lib';
import {
  getShotStoryboard,
  insertShot,
  setShotStoryboard,
  shotsForScene,
} from '@sudobility/screenwriter_lib';
import { getSelectionStore } from '@sudobility/writing_ui';
import {
  CharacterSheetSection,
  GenerateStoryboardButton,
  ImageTile,
  ImageUploadButton,
  LocationSheetSection,
  ProductionImagesSection,
  PropSheetSection,
  StoryboardDetail,
  StoryboardSection,
  type EntityImageSeams,
  type ImageSeams,
} from '../src';
import { createMemoryHost, type MemoryHost } from './memory-host';
import { renderWithHost } from './render';

const TILES = Array.from(
  { length: 16 },
  (_, i) => `data:image/png;base64,T${i}`
);

const fake = vi.hoisted(() => {
  const flow = () => ({
    image: vi.fn(
      async (..._args: unknown[]) => new Uint8Array([137, 80, 78, 71])
    ),
    upload: vi.fn(async (..._args: unknown[]) => ({
      id: 'uploaded',
      styleId: 'style-1',
    })),
    generate: vi.fn(async (..._args: unknown[]) => ({
      id: 'generated',
      styleId: 'style-1',
    })),
    delete: vi.fn(async (..._args: unknown[]) => ({ deleted: true })),
  });
  const character = flow();
  const location = flow();
  const prop = flow();
  const production = flow();
  return {
    character,
    location,
    prop,
    production,
    sw: {
      createCharacterImages: vi.fn(() => character),
      createLocationImages: vi.fn(() => location),
      createPropImages: vi.fn(() => prop),
      createProductionImages: vi.fn((..._args: unknown[]) => production),
    },
    ai: null as unknown,
    project: {
      data: { visualStyleId: 'style-1' } as { visualStyleId: string | null },
    },
    looks: vi.fn(async (..._args: unknown[]) => ({
      status: 'ok',
      result: { id: 'looks-2' },
    })),
    sheet: vi.fn(async (..._args: unknown[]) => ({
      status: 'ok',
      result: { id: 'sheet-2' },
    })),
    times: vi.fn(async (..._args: unknown[]) => ({
      status: 'ok',
      result: {
        images: { morning: 'm1', noon: 'n1', afternoon: 'a1', night: 'x1' },
      },
    })),
    storyboard: vi.fn(async (..._args: unknown[]) => ({
      status: 'ok',
      result: { frames: [] },
    })),
    apply: vi.fn(async (..._args: unknown[]) => ({ images: [] })),
    toPng: vi.fn(async (_file: File) => 'data:image/png;base64,PICKED'),
  };
});

vi.mock('@sudobility/screenwriter_lib', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/screenwriter_lib')>()),
  useScreenwriter: () => fake.sw,
  useAiActions: () => fake.ai,
  runGenerateCharacterLooks: fake.looks,
  runGenerateCharacterSheet: fake.sheet,
  runGeneratePropLooks: fake.looks,
  runGeneratePropSheet: fake.sheet,
  runGenerateLocationLooks: fake.looks,
  runGenerateLocationTimes: fake.times,
  runStoryboardFromShot: fake.storyboard,
  applyShotStoryboard: fake.apply,
  fileToPngDataUrl: fake.toPng,
}));
vi.mock('@sudobility/screenwriter_client', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/screenwriter_client')>()),
  useProject: () => fake.project,
}));

function ai(over: Partial<AiActions> = {}): AiActions {
  return {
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
    ...over,
  };
}

let objectUrls = 0;
const revoked: string[] = [];

beforeEach(() => {
  vi.clearAllMocks();
  fake.ai = ai();
  fake.project = { data: { visualStyleId: 'style-1' } };
  objectUrls = 0;
  revoked.length = 0;
  URL.createObjectURL = vi.fn(() => `blob:test/${++objectUrls}`);
  URL.revokeObjectURL = vi.fn((url: string) => void revoked.push(url));
});

const field = (testID: string) =>
  // The test id is on the field itself, as in the old web library.
  screen.getByTestId(testID);
const press = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole('button', { name }));

describe('seam types', () => {
  it('exports one seams type under both names, every seam optional', () => {
    const none: ImageSeams = {};
    const same: EntityImageSeams = none;
    expect(same).toBe(none);
  });
});

describe('ImageUploadButton', () => {
  it('uses the pickImage seam and hands the data URL to onUpload', async () => {
    const onUpload = vi.fn();
    const pickImage = vi.fn(async () => 'data:image/jpeg;base64,SEAM');
    const { container } = renderWithHost(
      <ImageUploadButton
        label='Upload'
        onUpload={onUpload}
        pickImage={pickImage}
      />
    );
    expect(container.querySelector('input[type=file]')).toBeNull();
    press('Upload');
    await waitFor(() =>
      expect(onUpload).toHaveBeenCalledWith('data:image/jpeg;base64,SEAM')
    );
  });

  it('does nothing when the pick is cancelled', async () => {
    const onUpload = vi.fn();
    const pickImage = vi.fn(async () => null);
    renderWithHost(
      <ImageUploadButton
        label='Upload'
        onUpload={onUpload}
        pickImage={pickImage}
      />
    );
    press('Upload');
    await waitFor(() => expect(pickImage).toHaveBeenCalled());
    expect(onUpload).not.toHaveBeenCalled();
  });

  it('opens the web file dialog by itself and converts the file to PNG', async () => {
    const onUpload = vi.fn();
    renderWithHost(<ImageUploadButton label='Upload' onUpload={onUpload} />);
    // The contract's `pickFile`: an input made for this one dialog.
    const click = vi
      .spyOn(HTMLInputElement.prototype, 'click')
      .mockImplementation(() => {});
    press('Upload');
    await waitFor(() => expect(click).toHaveBeenCalled());
    const input = document.body.querySelector(
      'input[type=file]'
    ) as HTMLInputElement;
    expect(input.accept).toBe('image/*');
    const file = new File(['x'], 'a.png', { type: 'image/png' });
    fireEvent.change(input, { target: { files: [file] } });
    await waitFor(() =>
      expect(onUpload).toHaveBeenCalledWith('data:image/png;base64,PICKED')
    );
    // The conversion gets the file's bytes and type.
    const calls = fake.toPng.mock.calls;
    const given = calls[calls.length - 1]![0] as Blob;
    expect(given.type).toBe('image/png');
    expect(given.size).toBe(1);
    expect(document.body.querySelector('input[type=file]')).toBeNull();
    click.mockRestore();
  });

  it('shows the upload error, or the host text when it has no message', async () => {
    const onUpload = vi
      .fn()
      .mockRejectedValueOnce(new Error('Too large'))
      .mockRejectedValueOnce('nope');
    renderWithHost(
      <ImageUploadButton
        label='Upload'
        onUpload={onUpload}
        pickImage={async () => 'data:x'}
      />,
      { texts: { imageUpload: { error: 'Échec' } } }
    );
    press('Upload');
    expect(await screen.findByRole('alert')).toHaveTextContent('Too large');
    press('Upload');
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('Échec')
    );
  });

  it('is disabled when told to', () => {
    renderWithHost(
      <ImageUploadButton label='Upload' onUpload={vi.fn()} disabled />
    );
    expect(screen.getByRole('button', { name: 'Upload' })).toBeDisabled();
  });
});

describe('ImageTile', () => {
  it('shows a given image and toggles selection', () => {
    const onSelect = vi.fn();
    renderWithHost(
      <ImageTile
        src='data:a'
        alt='Look 1'
        selected={false}
        onSelect={onSelect}
      />
    );
    expect(screen.getByAltText('Look 1')).toHaveAttribute('src', 'data:a');
    const tile = screen.getByRole('button', { name: 'Select' });
    expect(tile).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(tile);
    expect(onSelect).toHaveBeenCalled();
  });

  it('asks the loadThumbnail seam for an image of its measured size', async () => {
    const rect = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue({ width: 120.2, height: 160 } as DOMRect);
    const loadThumbnail = vi.fn(async () => 'data:thumb');
    const onDownload = vi.fn();
    renderWithHost(
      <ImageTile
        imageId='i1'
        loadThumbnail={loadThumbnail}
        alt='Frame'
        label='Morning'
        onDownload={onDownload}
      />
    );
    await waitFor(() =>
      expect(screen.getByAltText('Frame')).toHaveAttribute('src', 'data:thumb')
    );
    expect(loadThumbnail).toHaveBeenCalledWith(121, 160, expect.any(Number));
    expect(screen.getByText('Morning')).toBeInTheDocument();
    press('Download');
    expect(onDownload).toHaveBeenCalled();
    rect.mockRestore();
  });

  it('says so when the thumbnail cannot be loaded', async () => {
    const rect = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue({ width: 10, height: 10 } as DOMRect);
    renderWithHost(
      <ImageTile
        imageId='i1'
        loadThumbnail={() => Promise.reject(new Error('x'))}
        alt='Frame'
      />
    );
    expect(await screen.findByText('Image unavailable')).toBeInTheDocument();
    rect.mockRestore();
  });
});

describe('CharacterSheetSection', () => {
  const base = {
    documentId: 'd1',
    characterId: 'c1',
    characterInfo: 'MAYA, a tired writer',
  };

  it('generates looks from the character info plus the typed notes', async () => {
    const onChange = vi.fn();
    renderWithHost(
      <CharacterSheetSection {...base} value={null} onChange={onChange} />,
      { texts: { characterSheet: { heading: 'Fiche personnage' } } }
    );
    expect(screen.getByTestId('character-sheet-section')).toHaveTextContent(
      'Fiche personnage'
    );
    fireEvent.change(field('character-appearance'), {
      target: { value: ' red coat ' },
    });
    press('Generate 16 looks');
    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith({
        description: 'red coat',
        looksImageId: 'looks-2',
        selectedLook: null,
        sheetImageId: null,
      })
    );
    expect(fake.looks).toHaveBeenCalledWith(
      fake.ai,
      'd1',
      'c1',
      'MAYA, a tired writer\n\nred coat'
    );
  });

  it('cannot generate outside live mode, and says why', () => {
    fake.ai = ai({ mode: 'fixture' });
    renderWithHost(
      <CharacterSheetSection {...base} value={null} onChange={vi.fn()} />
    );
    expect(
      screen.getByRole('button', { name: 'Generate 16 looks' })
    ).toBeDisabled();
    expect(
      screen.getByText(
        'Character images require a live image generation endpoint.'
      )
    ).toBeInTheDocument();
  });

  it('with seams: shows the looks, picks one, generates the sheet from that tile', async () => {
    const onChange = vi.fn();
    const loadLooks = vi.fn(async () => TILES);
    const loadSheet = vi.fn(async () => 'data:sheet');
    const value = {
      description: 'red coat',
      looksImageId: 'looks-1',
      selectedLook: 2,
      sheetImageId: 'sheet-1',
    };
    renderWithHost(
      <CharacterSheetSection
        {...base}
        value={value}
        onChange={onChange}
        loadLooks={loadLooks}
        loadSheet={loadSheet}
      />
    );
    const group = await screen.findByRole('group', { name: 'Character looks' });
    expect(within(group).getAllByRole('button')).toHaveLength(16);
    expect(loadLooks).toHaveBeenCalledWith('looks-1');
    expect(fake.character.image).not.toHaveBeenCalled();
    expect(
      screen.getByRole('button', { name: 'Choose look 3' })
    ).toHaveAttribute('aria-pressed', 'true');
    expect(
      await screen.findByAltText('Eight views around the selected character')
    ).toHaveAttribute('src', 'data:sheet');

    press('Choose look 5');
    expect(onChange).toHaveBeenCalledWith({
      ...value,
      selectedLook: 4,
      sheetImageId: null,
    });
    press('Generate eight-view sheet');
    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith({
        ...value,
        sheetImageId: 'sheet-2',
      })
    );
    expect(fake.sheet).toHaveBeenCalledWith(fake.ai, 'd1', 'c1', {
      description: 'MAYA, a tired writer\n\nred coat',
      selectedLook: 2,
      referenceImage: TILES[2],
    });
  });

  it('without seams: reads the sheet through the client as an object URL, and frees it', async () => {
    const value = {
      description: '',
      looksImageId: null,
      selectedLook: null,
      sheetImageId: 'sheet-1',
    };
    const { unmount } = renderWithHost(
      <CharacterSheetSection {...base} value={value} onChange={vi.fn()} />
    );
    expect(
      await screen.findByAltText('Eight views around the selected character')
    ).toHaveAttribute('src', 'blob:test/1');
    expect(fake.sw.createCharacterImages).toHaveBeenCalledWith('d1', 'c1');
    expect(fake.character.image).toHaveBeenCalledWith('sheet', 'sheet-1');
    unmount();
    expect(revoked).toEqual(['blob:test/1']);
  });

  it('without seams: slices the looks image into 16 tiles on a canvas', async () => {
    const close = vi.fn();
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn(async () => ({ width: 400, height: 200, close }))
    );
    const drawImage = vi.fn();
    const context = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue({ clearRect: vi.fn(), drawImage } as never);
    let n = 0;
    const dataUrl = vi
      .spyOn(HTMLCanvasElement.prototype, 'toDataURL')
      .mockImplementation(() => `data:tile-${n++}`);
    renderWithHost(
      <CharacterSheetSection
        {...base}
        value={{
          description: '',
          looksImageId: 'looks-1',
          selectedLook: 15,
          sheetImageId: null,
        }}
        onChange={vi.fn()}
      />
    );
    const group = await screen.findByRole('group', { name: 'Character looks' });
    expect(within(group).getAllByRole('img')).toHaveLength(16);
    expect(screen.getByAltText('Character look 16')).toHaveAttribute(
      'src',
      'data:tile-15'
    );
    expect(fake.character.image).toHaveBeenCalledWith('looks', 'looks-1');
    // Tile 16 is the bottom-right cell of the 4 x 4 image.
    expect(drawImage.mock.calls[15]!.slice(1, 5)).toEqual([300, 150, 100, 50]);
    expect(close).toHaveBeenCalled();
    context.mockRestore();
    dataUrl.mockRestore();
    vi.unstubAllGlobals();
  });

  it('reports a looks image that cannot be loaded', async () => {
    renderWithHost(
      <CharacterSheetSection
        {...base}
        value={{
          description: '',
          looksImageId: 'looks-1',
          selectedLook: null,
          sheetImageId: null,
        }}
        onChange={vi.fn()}
        loadLooks={() => Promise.reject(new Error('x'))}
      />
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not load the alternatives.'
    );
  });

  it('uploads a sheet: through the client by default, through uploadSheet when given', async () => {
    const onChange = vi.fn();
    const pickImage = vi.fn(async () => 'data:picked');
    const { rerender } = renderWithHost(
      <CharacterSheetSection
        {...base}
        value={null}
        onChange={onChange}
        pickImage={pickImage}
      />
    );
    press('Upload a character sheet');
    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith(
        expect.objectContaining({ sheetImageId: 'uploaded' })
      )
    );
    expect(fake.character.upload).toHaveBeenCalledWith('sheet', 'data:picked');

    const uploadSheet = vi.fn(async () => 'seam-id');
    rerender(
      <CharacterSheetSection
        {...base}
        value={null}
        onChange={onChange}
        pickImage={pickImage}
        uploadSheet={uploadSheet}
      />
    );
    press('Upload a character sheet');
    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith(
        expect.objectContaining({ sheetImageId: 'seam-id' })
      )
    );
    expect(uploadSheet).toHaveBeenCalledWith('data:picked');
    expect(fake.character.upload).toHaveBeenCalledTimes(1);
  });
});

describe('PropSheetSection', () => {
  it('needs a description, then generates looks from it', async () => {
    const onChange = vi.fn();
    renderWithHost(
      <PropSheetSection
        documentId='d1'
        propId='p1'
        value={null}
        onChange={onChange}
      />
    );
    expect(screen.getByTestId('prop-sheet-section')).toBeInTheDocument();
    const run = screen.getByRole('button', { name: 'Generate 16 looks' });
    expect(run).toBeDisabled();
    fireEvent.change(field('prop-appearance'), {
      target: { value: 'brass key' },
    });
    expect(run).toBeEnabled();
    fireEvent.click(run);
    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith({
        description: 'brass key',
        looksImageId: 'looks-2',
        selectedLook: null,
        sheetImageId: null,
      })
    );
    expect(fake.looks).toHaveBeenCalledWith(fake.ai, 'd1', 'p1', 'brass key');
  });
});

describe('LocationSheetSection', () => {
  const base = { documentId: 'd1', locationId: 'l1', locationName: 'Old Mill' };

  it('shows each time-of-day image with a web download link', async () => {
    renderWithHost(
      <LocationSheetSection
        {...base}
        value={{
          description: 'stone',
          looksImageId: null,
          selectedLook: null,
          timeImageIds: { morning: 'm1', night: 'x1' },
        }}
        onChange={vi.fn()}
      />
    );
    expect(screen.getByTestId('location-sheet-section')).toBeInTheDocument();
    const morning = await screen.findByAltText('Old Mill in the morning');
    expect(morning.getAttribute('src')).toMatch(/^blob:test\//);
    expect(screen.getByAltText('Old Mill in the night')).toBeInTheDocument();
    expect(screen.queryByAltText('Old Mill in the noon')).toBeNull();
    expect(fake.location.image).toHaveBeenCalledWith('morning', 'm1');
    const links = screen.getAllByRole('link', { name: 'Download' });
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveClass('text-sm', 'text-primary', 'underline');
    // The old plain link's look on the link variant's theme tokens: no button height, normal weight, no palette colour.
    expect(links[0]).toHaveClass(
      'min-h-0',
      'font-normal',
      'focus-visible:ring-ring'
    );
    expect(links[0]!.className).not.toMatch(/blue|dark:|min-h-\[44px\]/);
    // A real download link: the picture's own URI, saved under its name.
    expect(links[0]!.tagName).toBe('A');
    expect(links[0]).toHaveAttribute('href', morning.getAttribute('src'));
    expect(links[0]).toHaveAttribute('download', 'Old-Mill-morning.png');
  });

  it('uses the loadTimeImage and downloadImage seams when given', async () => {
    const loadTimeImage = vi.fn(async (time: string) => `data:${time}`);
    const downloadImage = vi.fn();
    renderWithHost(
      <LocationSheetSection
        {...base}
        value={{
          description: 'stone',
          looksImageId: null,
          selectedLook: null,
          timeImageIds: { noon: 'n1' },
        }}
        onChange={vi.fn()}
        loadTimeImage={loadTimeImage}
        downloadImage={downloadImage}
      />
    );
    expect(await screen.findByAltText('Old Mill in the noon')).toHaveAttribute(
      'src',
      'data:noon'
    );
    expect(fake.location.image).not.toHaveBeenCalled();
    expect(screen.queryByRole('link', { name: 'Download' })).toBeNull();
    press('Download');
    expect(downloadImage).toHaveBeenCalledWith(
      'Old-Mill-noon.png',
      'data:noon'
    );
  });

  it('uploads an image for one time of day', async () => {
    const onChange = vi.fn();
    const uploadTime = vi.fn(async () => 'up-1');
    renderWithHost(
      <LocationSheetSection
        {...base}
        value={null}
        onChange={onChange}
        pickImage={async () => 'data:picked'}
        uploadTime={uploadTime}
      />
    );
    press('Upload afternoon');
    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith(
        expect.objectContaining({ timeImageIds: { afternoon: 'up-1' } })
      )
    );
    expect(uploadTime).toHaveBeenCalledWith('afternoon', 'data:picked');
  });

  it('generates the four times of day from the chosen design', async () => {
    const onChange = vi.fn();
    const value = {
      description: 'stone',
      looksImageId: 'looks-1',
      selectedLook: 0,
      timeImageIds: {},
    };
    renderWithHost(
      <LocationSheetSection
        {...base}
        value={value}
        onChange={onChange}
        loadLooks={async () => TILES}
      />
    );
    await screen.findByRole('group', { name: 'Location designs' });
    press('Generate four times of day');
    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith({
        ...value,
        timeImageIds: {
          morning: 'm1',
          noon: 'n1',
          afternoon: 'a1',
          night: 'x1',
        },
      })
    );
    expect(fake.times).toHaveBeenCalledWith(fake.ai, 'd1', 'l1', {
      description: 'stone',
      selectedLook: 0,
      referenceImage: TILES[0],
    });
  });
});

function sceneHost(): { host: MemoryHost; sceneId: string } {
  const host = createMemoryHost();
  const sceneId = String(host.model.scenes()[0]!.id);
  return { host, sceneId };
}

function boardedHost() {
  const { host, sceneId } = sceneHost();
  const shotId = insertShot(host, sceneId, null, { label: 'WIDE' })!;
  expect(shotId).toBeTruthy();
  setShotStoryboard(host, shotId, {
    images: [
      { id: 'f1', description: 'Maya at the desk', styleId: 's' },
      { id: 'f2', description: 'Close on the cursor', styleId: 's' },
    ],
  } as never);
  return { host, sceneId, shotId };
}

describe('StoryboardSection', () => {
  it('asks for a scene, then for shots', () => {
    const { host, sceneId } = sceneHost();
    const { rerender } = renderWithHost(
      <StoryboardSection host={host} documentId='d1' scene={null} />
    );
    expect(screen.getByTestId('ai-storyboard-scope')).toHaveTextContent(
      '(click in the script to choose a scene)'
    );
    rerender(
      <StoryboardSection
        host={host}
        documentId='d1'
        scene={{ id: sceneId, heading: '' }}
      />
    );
    expect(screen.getByTestId('ai-storyboard-scope')).toHaveTextContent(
      '(untitled scene)'
    );
    expect(screen.getByTestId('ai-storyboard-needs-shots')).toBeInTheDocument();
    expect(screen.queryByTestId('ai-storyboard-generate-all')).toBeNull();
  });

  it('boards one shot and offers to view the storyboards', async () => {
    const { host, sceneId } = sceneHost();
    const shotId = insertShot(host, sceneId, null, { label: 'WIDE' })!;
    const onView = vi.fn();
    renderWithHost(
      <StoryboardSection
        host={host}
        documentId='d1'
        scene={{ id: sceneId, heading: 'INT. ROOM' }}
        onView={onView}
      />
    );
    const row = screen.getByTestId('ai-storyboard-shot');
    expect(row).toHaveAttribute('data-status', 'idle');
    expect(row).toHaveTextContent('Shot 1');
    fireEvent.change(field('ai-storyboard-instructions'), {
      target: { value: ' moody ' },
    });
    fireEvent.click(screen.getByTestId('ai-storyboard-shot-generate'));
    await waitFor(() =>
      expect(screen.getByTestId('ai-storyboard-shot')).toHaveAttribute(
        'data-status',
        'done'
      )
    );
    expect(fake.apply).toHaveBeenCalledWith(
      fake.sw,
      host,
      'd1',
      shotId,
      'WIDE',
      { frames: [] },
      expect.objectContaining({ elements: expect.any(Array) }),
      'moody'
    );
    expect(screen.getByTestId('ai-storyboard-shot-done')).toHaveTextContent(
      'drawn ✓'
    );
    expect(screen.getByTestId('ai-storyboard-done')).toHaveTextContent(
      'Boarded 1 shot.'
    );
    fireEvent.click(screen.getByTestId('ai-storyboard-view'));
    expect(onView).toHaveBeenCalledWith(sceneId);
  });

  it('marks a shot that failed and shows the error', async () => {
    const { host, sceneId } = sceneHost();
    insertShot(host, sceneId, null, { label: 'WIDE' });
    fake.apply.mockRejectedValueOnce(new Error('Draw failed'));
    renderWithHost(
      <StoryboardSection
        host={host}
        documentId='d1'
        scene={{ id: sceneId, heading: 'INT. ROOM' }}
      />
    );
    fireEvent.click(screen.getByTestId('ai-storyboard-generate-all'));
    expect(await screen.findByTestId('ai-storyboard-error')).toHaveTextContent(
      'Draw failed'
    );
    expect(screen.getByTestId('ai-storyboard-shot')).toHaveAttribute(
      'data-status',
      'error'
    );
  });

  it('cannot generate when AI is unavailable', () => {
    fake.ai = ai({ available: false });
    const { host, sceneId } = sceneHost();
    insertShot(host, sceneId, null, { label: 'WIDE' });
    renderWithHost(
      <StoryboardSection
        host={host}
        documentId='d1'
        scene={{ id: sceneId, heading: 'INT. ROOM' }}
      />
    );
    expect(screen.getByTestId('ai-storyboard-generate-all')).toBeDisabled();
    expect(screen.getByTestId('ai-storyboard-shot-generate')).toBeDisabled();
  });
});

describe('StoryboardDetail', () => {
  it('says when the scene is gone or has nothing to show', () => {
    const { host, sceneId } = sceneHost();
    const { rerender } = renderWithHost(
      <StoryboardDetail host={host} documentId='d1' sceneId='missing' />
    );
    expect(screen.getByText('Scene no longer exists.')).toBeInTheDocument();
    rerender(
      <StoryboardDetail host={host} documentId='d1' sceneId={sceneId} />
    );
    const detail = screen.getByTestId('storyboard-detail');
    expect(detail).toHaveAttribute('data-scene-id', sceneId);
    expect(detail).toHaveTextContent('This scene has no shots yet.');
    expect(screen.getByTestId('storyboard-title')).toHaveTextContent(
      'Storyboards'
    );
  });

  it('shows the frames through the loadFrame seam and jumps to the scene', async () => {
    const { host, sceneId, shotId } = boardedHost();
    const loadFrame = vi.fn(
      async (_shot: string, image: string) => `data:${image}`
    );
    const onJumpTo = vi.fn();
    renderWithHost(
      <StoryboardDetail
        host={host}
        documentId='d1'
        projectId='p1'
        sceneId={sceneId}
        loadFrame={loadFrame}
        onJumpTo={onJumpTo}
      />
    );
    expect(screen.getByTestId('storyboard-shot')).toHaveAttribute(
      'data-shot-id',
      shotId
    );
    expect(screen.getByTestId('storyboard-shot')).toHaveTextContent(
      'SHOT 1 — WIDE'
    );
    const frames = screen.getAllByTestId('storyboard-frame');
    expect(frames.map(f => f.getAttribute('data-image-id'))).toEqual([
      'f1',
      'f2',
    ]);
    expect(frames[0]).toHaveTextContent('Loading…');
    expect(await screen.findByAltText('Maya at the desk')).toHaveAttribute(
      'src',
      'data:f1'
    );
    expect(loadFrame).toHaveBeenCalledWith(shotId, 'f2');
    expect(fake.production.image).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('storyboard-goto-scene'));
    expect(onJumpTo).toHaveBeenCalledWith(sceneId);
  });

  it('reads frames through the client by default and deletes one frame', async () => {
    const { host, sceneId, shotId } = boardedHost();
    const onDeleted = vi.fn();
    renderWithHost(
      <StoryboardDetail
        host={host}
        documentId='d1'
        sceneId={sceneId}
        onDeleted={onDeleted}
      />
    );
    await screen.findByAltText('Maya at the desk');
    expect(fake.sw.createProductionImages).toHaveBeenCalledWith(
      'd1',
      'storyboard',
      shotId
    );
    expect(fake.production.image).toHaveBeenCalledTimes(2);
    await act(async () => {
      fireEvent.click(screen.getAllByTestId('storyboard-frame-delete')[0]!);
    });
    await waitFor(() =>
      expect(screen.getAllByTestId('storyboard-frame')).toHaveLength(1)
    );
    expect(fake.production.delete).toHaveBeenCalledWith('f1');
    expect(getShotStoryboard(host, shotId)?.images.map(i => i.id)).toEqual([
      'f2',
    ]);
    // The frame that stays is not fetched again; the deleted one is freed.
    expect(fake.production.image).toHaveBeenCalledTimes(2);
    expect(revoked).toHaveLength(1);
    expect(onDeleted).not.toHaveBeenCalled();
  });

  it('deletes a whole shot storyboard and reports the scene empty', async () => {
    const { host, sceneId, shotId } = boardedHost();
    const onDeleted = vi.fn();
    renderWithHost(
      <StoryboardDetail
        host={host}
        documentId='d1'
        sceneId={sceneId}
        onDeleted={onDeleted}
        loadFrame={async () => 'data:x'}
      />
    );
    await act(async () => {
      fireEvent.click(screen.getByTestId('storyboard-delete-shot'));
    });
    await waitFor(() => expect(onDeleted).toHaveBeenCalled());
    expect(getShotStoryboard(host, shotId)).toBeNull();
    expect(screen.queryByTestId('storyboard-shot')).toBeNull();
  });
});

describe('GenerateStoryboardButton', () => {
  const caretInScene = (host: MemoryHost) => {
    const elementId = host.model.elements()[1]!.id;
    const pos = { elementId, offset: 0 };
    act(() => getSelectionStore(host).set({ anchor: pos, head: pos } as never));
  };

  it('is disabled without a caret in a scene', () => {
    const { host } = sceneHost();
    renderWithHost(<GenerateStoryboardButton host={host} documentId='d1' />);
    expect(screen.getByTestId('generate-storyboard')).toBeDisabled();
  });

  it('says the scene needs shots first', () => {
    const { host } = sceneHost();
    renderWithHost(<GenerateStoryboardButton host={host} documentId='d1' />);
    caretInScene(host);
    fireEvent.click(screen.getByTestId('generate-storyboard'));
    expect(
      screen.getByTestId('generate-storyboard-needs-shots')
    ).toBeInTheDocument();
    expect(screen.getByTestId('generate-storyboard-run')).toBeDisabled();
  });

  it('boards every shot of the scene at the caret', async () => {
    const { host, sceneId } = sceneHost();
    insertShot(host, sceneId, null, { label: 'WIDE' });
    insertShot(host, sceneId, null, { label: '' });
    const shots = shotsForScene(host, sceneId);
    const onGenerated = vi.fn();
    renderWithHost(
      <GenerateStoryboardButton
        host={host}
        documentId='d1'
        onGenerated={onGenerated}
      />
    );
    caretInScene(host);
    fireEvent.click(screen.getByTestId('generate-storyboard'));
    expect(
      screen.getByText(
        "2 shots will be boarded (each shot's existing storyboard is replaced)."
      )
    ).toBeInTheDocument();
    fireEvent.change(field('generate-storyboard-instructions'), {
      target: { value: 'noir' },
    });
    fireEvent.click(screen.getByTestId('generate-storyboard-run'));
    await waitFor(() => expect(onGenerated).toHaveBeenCalledWith(sceneId));
    expect(fake.apply).toHaveBeenCalledTimes(2);
    expect(fake.apply.mock.calls.map(call => call[3])).toEqual(
      shots.map(shot => shot.id)
    );
    expect(fake.storyboard.mock.calls[0]![3]).toBe('noir');
  });
});

describe('ProductionImagesSection', () => {
  const base = {
    documentId: 'd1',
    projectId: 'p1',
    subjectId: 'v1',
  };
  const images = [
    { id: 'i1', description: 'Rusty truck', styleId: 'style-1' },
    { id: 'i2', description: 'Other style', styleId: 'style-0' },
  ];

  it('links to the project settings when the project has no image style', () => {
    fake.project = { data: { visualStyleId: null } };
    const navigate = vi.fn();
    renderWithHost(
      <ProductionImagesSection
        {...base}
        kind='vehicle'
        images={images}
        onChange={vi.fn()}
      />,
      { href: path => `/en${path}`, navigate }
    );
    expect(screen.getByTestId('vehicle-images')).toHaveTextContent(
      'Vehicle designs'
    );
    const link = screen.getByTestId('production-images-choose-style');
    expect(link).toHaveAttribute('href', '/en/p/p1?settings=1');
    fireEvent.click(link);
    expect(navigate).toHaveBeenCalledWith('/p/p1?settings=1');
    expect(screen.getByTestId('production-images-create')).toBeDisabled();
    expect(screen.queryByText('Rusty truck')).toBeNull();
  });

  it('uses the onChooseStyle seam instead of the link', () => {
    fake.project = { data: { visualStyleId: null } };
    const onChooseStyle = vi.fn();
    renderWithHost(
      <ProductionImagesSection
        {...base}
        kind='vehicle'
        images={[]}
        onChange={vi.fn()}
        onChooseStyle={onChooseStyle}
      />
    );
    fireEvent.click(screen.getByTestId('production-images-choose-style'));
    expect(onChooseStyle).toHaveBeenCalled();
  });

  it('shows the images of the project style and creates one', async () => {
    const onChange = vi.fn();
    renderWithHost(
      <ProductionImagesSection
        {...base}
        kind='vehicle'
        images={images}
        onChange={onChange}
        loadImage={async id => `data:${id}`}
      />
    );
    expect(await screen.findByAltText('Rusty truck')).toHaveAttribute(
      'src',
      'data:i1'
    );
    expect(screen.queryByText('Other style')).toBeNull();
    fireEvent.change(field('production-images-description'), {
      target: { value: ' blue van ' },
    });
    fireEvent.click(screen.getByTestId('production-images-create'));
    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith([
        ...images,
        { id: 'generated', description: 'blue van', styleId: 'style-1' },
      ])
    );
    expect(fake.sw.createProductionImages).toHaveBeenCalledWith(
      'd1',
      'vehicle',
      'v1'
    );
    expect(fake.production.generate).toHaveBeenCalledWith({
      description: 'blue van',
    });
  });

  it('deletes an image, and uploads one', async () => {
    const onChange = vi.fn();
    renderWithHost(
      <ProductionImagesSection
        {...base}
        kind='setDressing'
        images={images}
        onChange={onChange}
        pickImage={async () => 'data:picked'}
      />
    );
    press('Delete image');
    await waitFor(() => expect(onChange).toHaveBeenCalledWith([images[1]]));
    expect(fake.production.delete).toHaveBeenCalledWith('i1');
    press('Upload an image');
    await waitFor(() =>
      expect(fake.production.upload).toHaveBeenCalledWith('data:picked')
    );
  });

  it('wardrobe needs a character before it can create', () => {
    renderWithHost(
      <ProductionImagesSection
        {...base}
        kind='wardrobe'
        images={[]}
        onChange={vi.fn()}
        characters={[{ id: 'c1', name: 'Maya' }]}
        initialDescription='long coat'
      />
    );
    expect(screen.getByTestId('wardrobe-images')).toHaveTextContent(
      'Wardrobe designs'
    );
    expect(screen.getByText('Choose a character')).toBeInTheDocument();
    expect(screen.getByTestId('production-images-create')).toBeDisabled();
  });
});

// What the old web library rendered, element for element: the Playwright
// suite and the apps' own styles read these.
describe('web markup the old library had', () => {
  it('sheets: a section, an h3, the test id on the textarea, plain look buttons', async () => {
    renderWithHost(
      <CharacterSheetSection
        documentId='d1'
        characterId='c1'
        characterInfo='MAYA'
        value={{
          description: 'red coat',
          looksImageId: 'looks-1',
          selectedLook: 2,
          sheetImageId: null,
        }}
        onChange={vi.fn()}
        loadLooks={async () => TILES}
      />
    );
    const section = screen.getByTestId('character-sheet-section');
    expect(section.tagName).toBe('SECTION');
    expect(section.querySelector('h3')).toHaveTextContent('AI character sheet');
    const area = screen.getByTestId('character-appearance');
    expect(area.tagName).toBe('TEXTAREA');
    expect(area).toHaveAttribute('rows', '3');
    expect(area.closest('label')).toHaveTextContent(
      'Character appearance (optional)'
    );
    const group = await screen.findByRole('group', { name: 'Character looks' });
    expect(group).toHaveClass('grid', 'grid-cols-4');
    const looks = within(group).getAllByRole('button');
    expect(looks[2]).toHaveAttribute('aria-pressed', 'true');
    expect(looks[0]).toHaveAttribute('aria-pressed', 'false');
    expect(looks[2]).toHaveClass('border-2', 'border-primary');
    // A look is its picture only: no "selected" badge over it.
    // (The contract's `Image`: the picture in its frame.)
    expect(looks[2]!.children).toHaveLength(1);
    const frame = looks[2]!.firstElementChild!;
    expect(frame).toHaveClass('block', 'aspect-square', 'w-full');
    expect(frame.children).toHaveLength(1);
    expect(frame.firstElementChild!.tagName).toBe('IMG');
    expect(frame.firstElementChild).toHaveClass('object-cover');
    expect(frame.firstElementChild).toHaveAttribute('loading', 'eager');
    // Outlined, not the filled run button.
    expect(
      screen.getByRole('button', { name: 'Regenerate 16 looks' })
    ).not.toHaveClass('bg-primary');
  });

  it('AI panel storyboards: p, ul / li, and test ids on the elements themselves', async () => {
    const { host, sceneId } = sceneHost();
    insertShot(host, sceneId, null, { label: 'WIDE' });
    renderWithHost(
      <StoryboardSection
        host={host}
        documentId='d1'
        scene={{ id: sceneId, heading: 'INT. ROOM' }}
        onView={vi.fn()}
      />
    );
    const scope = screen.getByTestId('ai-storyboard-scope');
    expect(scope.tagName).toBe('P');
    expect(scope.querySelector('strong')).toHaveTextContent('INT. ROOM');
    const list = screen.getByTestId('ai-storyboard-shots');
    expect(list.tagName).toBe('UL');
    expect(screen.getByTestId('ai-storyboard-shot').tagName).toBe('LI');
    const area = screen.getByTestId('ai-storyboard-instructions');
    expect(area.tagName).toBe('TEXTAREA');
    expect(area).toHaveAttribute('rows', '2');
    fireEvent.click(screen.getByTestId('ai-storyboard-shot-generate'));
    const done = await screen.findByTestId('ai-storyboard-shot-done');
    expect(done.tagName).toBe('SPAN');
    expect(done).toHaveClass('text-[10px]');
    const summary = screen.getByTestId('ai-storyboard-done');
    expect(summary.tagName).toBe('P');
    expect(screen.getByTestId('ai-storyboard-view').tagName).toBe('BUTTON');
    expect(summary).toContainElement(screen.getByTestId('ai-storyboard-view'));
  });

  it('storyboard detail: its own scroller, h2, titled controls, figures', async () => {
    const { host, sceneId } = boardedHost();
    renderWithHost(
      <StoryboardDetail
        host={host}
        documentId='d1'
        sceneId={sceneId}
        loadFrame={async (_shot, image) => `data:${image}`}
        onJumpTo={vi.fn()}
      />
    );
    const detail = screen.getByTestId('storyboard-detail');
    expect(detail).toHaveClass('h-full', 'overflow-y-auto', 'p-6');
    expect(detail).toHaveAttribute('data-scene-id', sceneId);
    expect(screen.getByTestId('storyboard-title').tagName).toBe('H2');
    const goto = screen.getByTestId('storyboard-goto-scene');
    expect(goto.tagName).toBe('BUTTON');
    expect(goto).toHaveAttribute('title', 'Go to this scene in the script');
    expect(screen.getByTestId('storyboard-shot').tagName).toBe('SECTION');
    const frames = screen.getAllByTestId('storyboard-frame');
    expect(frames[0]!.tagName).toBe('FIGURE');
    expect(frames[0]).toHaveAttribute('data-image-id', 'f1');
    expect(frames[0]!.parentElement).toHaveClass('grid', 'sm:grid-cols-2');
    const del = screen.getAllByTestId('storyboard-frame-delete')[0]!;
    expect(del).toHaveAttribute('title', 'Delete this frame');
    expect(del).toHaveAttribute('aria-label', 'Delete this frame');
    await waitFor(() =>
      expect(screen.getByAltText('Maya at the desk').tagName).toBe('IMG')
    );
    expect(frames[0]!.querySelector('figcaption')).toHaveTextContent(
      'Maya at the desk'
    );
  });

  it('production images: the character menu shows its placeholder, ids on the paragraph', async () => {
    renderWithHost(
      <ProductionImagesSection
        documentId='d1'
        projectId='p1'
        subjectId='v1'
        kind='wardrobe'
        images={[{ id: 'i1', description: 'Long coat', styleId: 'style-1' }]}
        onChange={vi.fn()}
        characters={[{ id: 'c1', name: 'Maya' }]}
      />
    );
    expect(screen.getByTestId('wardrobe-images').tagName).toBe('SECTION');
    // Once, as the menu's placeholder: not a second line of hint text.
    expect(screen.getAllByText('Choose a character')).toHaveLength(1);
    expect(screen.getByTestId('production-images-description').tagName).toBe(
      'TEXTAREA'
    );
    const caption = screen.getByText('Long coat');
    expect(caption.tagName).toBe('P');
    expect(caption).toHaveAttribute('data-image-id', 'i1');
  });

  it('toolbar dialog: the run button is in the body, the id on the textarea', () => {
    const { host, sceneId } = sceneHost();
    insertShot(host, sceneId, null, { label: 'WIDE' });
    renderWithHost(<GenerateStoryboardButton host={host} documentId='d1' />);
    const elementId = host.model.elements()[1]!.id;
    const pos = { elementId, offset: 0 };
    act(() => getSelectionStore(host).set({ anchor: pos, head: pos } as never));
    fireEvent.click(screen.getByTestId('generate-storyboard'));
    expect(screen.getByTestId('generate-storyboard-instructions').tagName).toBe(
      'TEXTAREA'
    );
    expect(screen.getByTestId('generate-storyboard-run')).toBeEnabled();
  });
});
