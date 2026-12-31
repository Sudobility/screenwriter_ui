import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@sudobility/screenwriter_client';
import type { UseImportExport } from '@sudobility/screenwriter_lib';
import type { ConversionReport } from '@sudobility/screenwriter_types';
import { getSelectionStore } from '@sudobility/writing_ui';
import {
  ConversionReportView,
  DEFAULT_SCREENWRITER_TEXTS,
  DualDialogueToggle,
  ExportMenu,
  FixFormattingButton,
  ImportScript,
  InsertShotButton,
  SceneOmitToggle,
  TechniqueMenu,
  currentScene,
  describeError,
  dualStateOf,
} from '../src';
import { rawMessage } from '../src/toolbar/import-error';
import { setFileServices } from '@sudobility/ui/components';
import { createMemoryHost, type MemoryHost } from './memory-host';
import { renderWithHost } from './render';

// Import and export run against the server in screenwriter_lib; here the hook is a stand-in.
const io = vi.hoisted(() => ({ current: null as unknown }));
vi.mock('@sudobility/screenwriter_lib', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/screenwriter_lib')>()),
  useImportExport: () => io.current,
}));

let host: MemoryHost;
const ids = () => host.model.elements().map(e => String(e.id));
const stylesOf = () => host.model.elements().map(e => String(e.style));
const caret = (i: number) =>
  act(() => {
    const at = { elementId: ids()[i]!, offset: 0 };
    getSelectionStore(host).set({ anchor: at, head: at } as never);
  });

function importExport(over: Partial<UseImportExport> = {}): UseImportExport {
  return {
    formats: [],
    importing: false,
    exporting: false,
    error: null,
    importScript: vi.fn(async () => null),
    exportDocument: vi.fn(async () => null),
    clearError: vi.fn(),
    ...over,
  };
}

const report = (
  summary: Partial<ConversionReport['summary']> = {},
  diagnostics: ConversionReport['diagnostics'] = []
): ConversionReport => ({
  direction: 'export',
  format: 'fdx',
  diagnostics,
  stats: { elements: 7, scenes: 2, durationMs: 1 },
  summary: { info: 0, warn: 0, loss: 0, error: 0, ...summary },
});

beforeEach(() => {
  host = createMemoryHost({
    seed: [
      { style: 'st_scene_heading', text: 'int. kitchen - day' },
      { style: 'st_action', text: 'Adam enters.' },
      { style: 'st_character', text: 'Adam' },
      { style: 'st_dialogue', text: 'Hello.' },
      { style: 'st_character', text: 'Anker' },
      { style: 'st_dialogue', text: 'Hi.' },
    ],
  });
  io.current = importExport();
});
afterEach(() => {
  host.dispose();
  vi.useRealTimers();
});

describe('DualDialogueToggle', () => {
  it('dualStateOf says why a block cannot be paired', () => {
    expect(dualStateOf(host, undefined)).toEqual({
      kind: 'unavailable',
      why: 'Put the caret in a dialogue block',
      reason: 'needCaret',
    });
    expect(dualStateOf(host, ids()[1])).toMatchObject({ reason: 'needCaret' });
    // The first dialogue block has an action line before it, not dialogue.
    expect(dualStateOf(host, ids()[3])).toMatchObject({
      kind: 'unavailable',
      reason: 'needBlockRightBefore',
    });
    expect(dualStateOf(host, ids()[5])).toEqual({ kind: 'off' });
  });

  it('is disabled with the reason, in the host text, away from dialogue', () => {
    renderWithHost(<DualDialogueToggle host={host} />, {
      texts: { dualDialogue: { needCaret: 'Curseur dans un dialogue' } },
    });
    const button = screen.getByTestId('dual-toggle');
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-label', 'Curseur dans un dialogue');
  });

  it('pairs and unpairs the block at the caret', () => {
    renderWithHost(<DualDialogueToggle host={host} />);
    caret(5);
    const button = screen.getByTestId('dual-toggle');
    expect(button).not.toBeDisabled();
    expect(button).toHaveAttribute(
      'aria-label',
      'Dual dialogue (Ctrl/Cmd+Alt+D)'
    );
    expect(button).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(button);
    expect(dualStateOf(host, ids()[5])).toEqual({ kind: 'on' });
    expect(button).toHaveAttribute('aria-pressed', 'true');
    // On: the theme's accent.
    expect(button).toHaveClass('bg-accent');
    fireEvent.click(button);
    expect(dualStateOf(host, ids()[5])).toEqual({ kind: 'off' });
  });

  it('toggles on Ctrl/Cmd+Alt+D and keeps the caret on mouse down', () => {
    renderWithHost(<DualDialogueToggle host={host} />);
    caret(5);
    fireEvent.keyDown(document.body, {
      code: 'KeyD',
      ctrlKey: true,
      altKey: true,
    });
    expect(dualStateOf(host, ids()[5])).toEqual({ kind: 'on' });
    fireEvent.keyDown(document.body, { code: 'KeyD', ctrlKey: true });
    expect(dualStateOf(host, ids()[5])).toEqual({ kind: 'on' });
    // A prevented mousedown is what leaves focus (the caret) in the editor.
    expect(fireEvent.mouseDown(screen.getByTestId('dual-toggle'))).toBe(false);
  });
});

describe('SceneOmitToggle', () => {
  it('is disabled without a caret', () => {
    renderWithHost(<SceneOmitToggle host={host} />);
    expect(currentScene(host, undefined)).toBeNull();
    expect(screen.getByTestId('omit-toggle')).toBeDisabled();
  });

  it('omits and restores the scene at the caret, also by Ctrl/Cmd+Alt+O', () => {
    renderWithHost(<SceneOmitToggle host={host} />);
    caret(1);
    const button = screen.getByTestId('omit-toggle');
    expect(button).toHaveAttribute('aria-label', 'Omit scene');
    fireEvent.click(button);
    expect(currentScene(host, ids()[1])).toEqual({
      id: ids()[0],
      omitted: true,
    });
    expect(button).toHaveAttribute('aria-label', 'Restore scene');
    expect(button).toHaveAttribute('aria-pressed', 'true');
    // On: the theme's warning colour.
    expect(button).toHaveClass('bg-warning');
    fireEvent.keyDown(document.body, {
      code: 'KeyO',
      metaKey: true,
      altKey: true,
    });
    expect(currentScene(host, ids()[1])?.omitted).toBe(false);
    expect(fireEvent.mouseDown(button)).toBe(false);
  });
});

describe('InsertShotButton', () => {
  it('is disabled without a caret and inserts a shot after the caret line', () => {
    renderWithHost(<InsertShotButton host={host} />);
    const button = screen.getByTestId('insert-shot');
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute(
      'aria-label',
      'Insert a SHOT heading at the caret'
    );
    caret(1);
    expect(button).not.toBeDisabled();
    const before = stylesOf();
    fireEvent.click(button);
    const after = stylesOf();
    expect(after).toHaveLength(before.length + 1);
    expect(host.model.resolveStyle(host.model.elements()[2]!.id).role).toBe(
      'shot'
    );
  });
});

describe('FixFormattingButton', () => {
  it('counts the issues, fixes them and says what it did', () => {
    renderWithHost(<FixFormattingButton host={host} />);
    const button = screen.getByTestId('fix-formatting');
    // The lower-case heading and the two cues typed in mixed case.
    expect(button).not.toBeDisabled();
    expect(button.textContent).toMatch(/^Fix formatting \(\d+\)$/);
    // The count the web e2e reads, and the browser's own tooltip.
    expect(Number(button.dataset.issues)).toBeGreaterThan(0);
    expect(button.textContent).toContain(`(${button.dataset.issues})`);
    expect(button.getAttribute('title')).toBeTruthy();
    expect(fireEvent.mouseDown(button)).toBe(false);
    fireEvent.click(button);
    expect(host.model.elements()[0]!.text.plain).toBe('INT. KITCHEN - DAY');
    expect(screen.getByTestId('fix-formatting-done').textContent).toMatch(
      /put in capitals/
    );
    expect(button).toBeDisabled();
    expect(button).toHaveTextContent('Fix formatting');
    expect(button).toHaveAttribute('data-issues', '0');
  });

  it('iconOnly: a wrench with a count badge and the host label', () => {
    renderWithHost(<FixFormattingButton host={host} iconOnly />, {
      texts: { fixFormatting: { label: 'Corriger' } },
    });
    const button = screen.getByTestId('fix-formatting');
    expect(button.textContent).toMatch(/\d+$/);
    expect(button.getAttribute('aria-label')).toMatch(
      /^Fix formatting \(\d+\)$/
    );
    // The warning count badge, with the count the button carries.
    const badge = button.querySelector('.bg-warning')!;
    expect(badge).toHaveTextContent(button.dataset.issues!);
    fireEvent.click(button);
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-label', 'Corriger');
    expect(button).toHaveAttribute('data-issues', '0');
    expect(button.querySelector('.bg-warning')).toBeNull();
  });

  it('takes the text button classes from the caller', () => {
    renderWithHost(<FixFormattingButton host={host} className='mine' />);
    expect(screen.getByTestId('fix-formatting')).toHaveClass('mine');
  });
});

describe('TechniqueMenu', () => {
  it('as chips: inserts the technique, refocuses the editor and reports the first line', () => {
    vi.useFakeTimers();
    const onInserted = vi.fn();
    const focusEditor = vi.fn();
    getSelectionStore(host).focusEditor = focusEditor;
    renderWithHost(
      <TechniqueMenu host={host} onInserted={onInserted} as='chips' />
    );
    expect(screen.getByTestId('technique-menu')).toHaveTextContent(
      'Insert technique'
    );
    caret(1);
    const before = ids();
    fireEvent.click(screen.getByTestId('technique-montage'));
    const added = ids().filter(id => !before.includes(id));
    expect(added.length).toBeGreaterThan(0);
    expect(onInserted).toHaveBeenCalledWith(added[0]);
    expect(focusEditor).toHaveBeenCalled();
    expect(screen.getByTestId('technique-done').textContent).toMatch(
      /^Montage inserted: fill in the \d+ \[bracketed\] blanks\.$/
    );
    act(() => void vi.advanceTimersByTime(8000));
    expect(screen.queryByTestId('technique-done')).toBeNull();
  });

  it('on the web: a menu under the test id that shows its name', () => {
    renderWithHost(<TechniqueMenu host={host} onInserted={() => {}} />, {
      texts: { technique: { label: 'Technique' } },
    });
    const menu = screen.getByTestId('technique-menu');
    expect(menu.tagName).toBe('BUTTON');
    expect(menu).toHaveTextContent('Technique');
    expect(screen.queryByTestId('technique-montage')).toBeNull();
  });
});

describe('ConversionReportView', () => {
  it('reports a clean conversion', () => {
    renderWithHost(<ConversionReportView report={report()} />);
    const root = screen.getByTestId('conversion-report');
    expect(root).toHaveAttribute('data-loss', '0');
    expect(screen.getByTestId('report-summary')).toHaveTextContent(
      '0 lost - 0 warnings - 0 notes (7 elements, 2 scenes)'
    );
    expect(root).toHaveTextContent(
      'Nothing to report: the conversion was clean.'
    );
    expect(screen.queryByTestId('loss-banner')).toBeNull();
  });

  it('groups the diagnostics by severity, losses loudest', () => {
    renderWithHost(
      <ConversionReportView
        report={report({ loss: 1, info: 1 }, [
          {
            severity: 'info',
            code: 'A',
            message: 'Kept as a note',
            feature: 'notes',
            count: 1,
          },
          {
            severity: 'loss',
            code: 'B',
            message: 'Dual dialogue flattened',
            feature: 'dual',
            count: 3,
          },
        ] as never)}
      />
    );
    expect(screen.getByTestId('conversion-report')).toHaveAttribute(
      'data-loss',
      '1'
    );
    expect(screen.getByTestId('loss-banner')).toHaveAttribute('role', 'alert');
    expect(screen.getByTestId('report-loss')).toHaveTextContent(
      'Lost (did not survive the conversion) (1)'
    );
    expect(screen.getByTestId('report-loss')).toHaveTextContent(
      'Dual dialogue flattened (x3) [dual]'
    );
    expect(screen.getByTestId('report-info')).toHaveTextContent(
      'Kept as a note [notes]'
    );
    // A section with a heading and a bulleted list, as the web always drew it.
    const loss = screen.getByTestId('report-loss');
    expect(loss.tagName).toBe('SECTION');
    expect(loss.querySelector('h4')).toHaveTextContent('Lost');
    expect(loss.querySelectorAll('ul > li')).toHaveLength(1);
    expect(screen.getByTestId('report-summary').tagName).toBe('P');
    expect(screen.queryByTestId('report-warn')).toBeNull();
  });
});

describe('describeError', () => {
  it('words the API errors for a writer', () => {
    expect(describeError(new Error('boom'), 'ViaInk')).toEqual({
      code: 'UNKNOWN',
      message: 'boom',
      issues: [],
    });
    expect(
      describeError(
        new ApiError('Got .docx.', 'UNSUPPORTED_FORMAT' as never, 415),
        'ViaInk'
      )
    ).toEqual({
      code: 'UNSUPPORTED_FORMAT',
      message:
        'This file is not a format ViaInk can import (Fountain, Final Draft FDX, Fade In). Got .docx.',
      issues: [],
    });
    expect(
      describeError(
        new ApiError('bad', 'IMPORT_INVALID' as never, 422, {
          issues: [{ code: 'E1', message: 'no root' }, {}],
        }),
        'ViaInk'
      )
    ).toEqual({
      code: 'IMPORT_INVALID',
      message:
        'The file was read, but the resulting document failed validation and was not created.',
      issues: ['E1: no root', 'issue: '],
    });
    expect(
      describeError(new ApiError('offline', 'NETWORK_ERROR' as never, 0), 'X', {
        ...DEFAULT_SCREENWRITER_TEXTS.importError,
        network: 'Hors ligne ({message})',
      }).message
    ).toBe('Hors ligne (offline)');
  });
});

describe('rawMessage', () => {
  it('is the error as thrown: what React Native shows unless the app words it', () => {
    expect(rawMessage(new Error('boom'))).toEqual({ message: 'boom' });
    expect(rawMessage('plain')).toEqual({ message: 'plain' });
  });
});

describe('ExportMenu', () => {
  const outcome = (hasLoss: boolean) => ({
    filename: 'script.fdx',
    mimeType: 'application/xml',
    bytes: new Uint8Array([1, 2, 3]),
    format: 'fdx',
    report: report(hasLoss ? { loss: 1 } : {}),
    hasLoss,
  });

  it('lists the fallback formats and PDF, and closes on a press outside', () => {
    const onPrint = vi.fn();
    renderWithHost(
      <ExportMenu documentId='d1' onPrint={onPrint} onDownload={() => {}} />
    );
    expect(screen.queryByTestId('export-menu')).toBeNull();
    const trigger = screen.getByTestId('export-button');
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    // A list that is a menu, each row an item.
    const menu = screen.getByTestId('export-menu');
    expect(menu.tagName).toBe('UL');
    expect(menu).toHaveAttribute('role', 'menu');
    expect(screen.getAllByRole('menuitem').map(i => i.dataset.testid)).toEqual([
      'export-fountain',
      'export-fdx',
      'export-json',
      'export-pdf',
    ]);
    expect(screen.getByTestId('export-fdx').parentElement!.tagName).toBe('LI');
    expect(screen.getByTestId('export-fountain')).toHaveTextContent(
      'Fountain (.fountain)'
    );
    expect(screen.getByTestId('export-fdx')).toHaveTextContent(
      'Final Draft (.fdx)'
    );
    expect(screen.getByTestId('export-json')).toHaveTextContent(
      'Backup (JSON)'
    );
    fireEvent.mouseDown(document.body);
    expect(screen.queryByTestId('export-menu')).toBeNull();

    fireEvent.click(screen.getByTestId('export-button'));
    fireEvent.click(screen.getByTestId('export-pdf'));
    expect(onPrint).toHaveBeenCalled();
    expect(screen.queryByTestId('export-menu')).toBeNull();
  });

  it('offers the formats the server can export', () => {
    io.current = importExport({
      formats: [
        {
          id: 'fdx',
          label: 'FDX',
          extensions: [],
          canImport: true,
          canExport: true,
        },
        {
          id: 'pdf-in',
          label: 'PDF',
          extensions: [],
          canImport: true,
          canExport: false,
        },
        {
          id: 'celtx',
          label: 'Celtx',
          extensions: [],
          canImport: false,
          canExport: true,
        },
      ],
    });
    renderWithHost(
      <ExportMenu documentId='d1' onPrint={() => {}} onDownload={() => {}} />
    );
    fireEvent.click(screen.getByTestId('export-button'));
    expect(screen.getByTestId('export-fdx')).toHaveTextContent(
      'Final Draft (.fdx)'
    );
    expect(screen.getByTestId('export-celtx')).toHaveTextContent('Celtx');
    expect(screen.queryByTestId('export-pdf-in')).toBeNull();
    expect(screen.queryByTestId('export-fountain')).toBeNull();
  });

  it('hands a clean export to onDownload and says so', async () => {
    const exportDocument = vi.fn(async () => outcome(false));
    io.current = importExport({ exportDocument: exportDocument as never });
    const onDownload = vi.fn();
    renderWithHost(
      <ExportMenu documentId='d1' onPrint={() => {}} onDownload={onDownload} />
    );
    fireEvent.click(screen.getByTestId('export-button'));
    fireEvent.click(screen.getByTestId('export-fdx'));
    expect(exportDocument).toHaveBeenCalledWith('d1', 'fdx');
    await waitFor(() =>
      expect(screen.getByTestId('export-done')).toHaveTextContent(
        'Exported script.fdx'
      )
    );
    expect(onDownload).toHaveBeenCalledWith(
      'script.fdx',
      'application/xml',
      new Uint8Array([1, 2, 3])
    );
  });

  it('asks before saving a lossy export', async () => {
    io.current = importExport({
      exportDocument: vi.fn(async () => outcome(true)) as never,
    });
    const onDownload = vi.fn();
    renderWithHost(
      <ExportMenu documentId='d1' onPrint={() => {}} onDownload={onDownload} />
    );
    fireEvent.click(screen.getByTestId('export-button'));
    fireEvent.click(screen.getByTestId('export-fdx'));
    await screen.findByText('Export to FDX: some features are not kept');
    expect(screen.getByTestId('conversion-report')).toBeInTheDocument();
    expect(onDownload).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Download anyway'));
    expect(onDownload).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('export-done')).toBeInTheDocument();
  });

  it('downloads in the browser when the app passes nothing', async () => {
    io.current = importExport({
      exportDocument: vi.fn(async () => outcome(false)) as never,
    });
    const createObjectURL = vi.fn(() => 'blob:x');
    Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() });
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function (this: HTMLAnchorElement) {
        expect(this.download).toBe('script.fdx');
        expect(this.getAttribute('href')).toBe('blob:x');
      });
    renderWithHost(<ExportMenu documentId='d1' onPrint={() => {}} />);
    fireEvent.click(screen.getByTestId('export-button'));
    fireEvent.click(screen.getByTestId('export-fdx'));
    await screen.findByTestId('export-done');
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(click).toHaveBeenCalledTimes(1);
    click.mockRestore();
  });

  it('an export goes to the file service the app registered', async () => {
    io.current = importExport({
      exportDocument: vi.fn(async () => outcome(false)) as never,
    });
    const saveFile = vi.fn(async (_file: { name: string }) => {});
    setFileServices({ saveFile });
    renderWithHost(<ExportMenu documentId='d1' onPrint={() => {}} />);
    fireEvent.click(screen.getByTestId('export-button'));
    fireEvent.click(screen.getByTestId('export-fdx'));
    await screen.findByTestId('export-done');
    expect(saveFile).toHaveBeenCalledTimes(1);
    expect(saveFile.mock.calls[0]![0]).toMatchObject({ name: 'script.fdx' });
    setFileServices({ saveFile: undefined });
  });

  it('shows a failure in words, the busy state, and the app wording when given', () => {
    const clearError = vi.fn();
    io.current = importExport({
      exporting: true,
      error: new ApiError('timeout', 'NETWORK_ERROR' as never, 0),
      clearError,
    });
    const { unmount } = renderWithHost(
      <ExportMenu documentId='d1' onPrint={() => {}} />
    );
    expect(screen.getByTestId('export-button')).toBeDisabled();
    expect(screen.getByTestId('export-button')).toHaveTextContent(
      'Exporting...'
    );
    const error = screen.getByTestId('export-error');
    expect(error).toHaveAttribute('role', 'alert');
    expect(error).toHaveTextContent(
      'Could not reach the server: timeout. Check your connection and try again.'
    );
    fireEvent.click(screen.getByText('Dismiss'));
    expect(clearError).toHaveBeenCalled();
    unmount();

    renderWithHost(
      <ExportMenu
        documentId='d1'
        onPrint={() => {}}
        describeError={() => ({ message: 'Mine' })}
      />
    );
    expect(screen.getByTestId('export-error')).toHaveTextContent('Mine');
  });
});

describe('ImportScript', () => {
  const imported = {
    document: { id: 'doc9', title: 'My Script' },
    report: report(),
    format: 'fountain',
  };
  const file = () =>
    new File([new Uint8Array([104, 105])], 'draft.fountain', {
      type: 'text/plain',
    });

  it('imports the file chosen in the browser dialog and opens the document', async () => {
    const importScript = vi.fn(async () => imported);
    io.current = importExport({
      importScript: importScript as never,
      formats: [
        {
          id: 'celtx',
          label: 'Celtx',
          extensions: ['.celtx'],
          canImport: true,
          canExport: false,
        },
      ],
    });
    const navigate = vi.fn();
    renderWithHost(
      <ImportScript projectId='p1'>
        <span data-testid='list'>documents</span>
      </ImportScript>,
      { navigate }
    );
    expect(screen.getByTestId('list')).toBeInTheDocument();
    expect(screen.getByTestId('import-dropzone')).toHaveTextContent(
      'or drop a file on the list'
    );
    const input = screen.getByTestId('import-file') as HTMLInputElement;
    expect(input.accept).toBe('.fountain,.fdx,.fadein,.txt,.celtx');
    const dialog = vi.spyOn(input, 'click').mockImplementation(() => {});
    fireEvent.click(screen.getByTestId('import-button'));
    expect(dialog).toHaveBeenCalledTimes(1);

    fireEvent.change(input, { target: { files: [file()] } });
    await waitFor(() =>
      expect(importScript).toHaveBeenCalledWith('p1', {
        filename: 'draft.fountain',
        bytes: new Uint8Array([104, 105]),
      })
    );
    expect(await screen.findByTestId('import-format')).toHaveTextContent(
      'fountain'
    );
    expect(screen.getByTestId('import-title')).toHaveTextContent('My Script');
    expect(screen.getByTestId('conversion-report')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Open document'));
    expect(navigate).toHaveBeenCalledWith('/d/doc9');
  });

  it('imports a dropped file and marks the zone while dragging', async () => {
    const importScript = vi.fn(async () => imported);
    io.current = importExport({ importScript: importScript as never });
    renderWithHost(<ImportScript projectId='p1' />);
    const zone = screen.getByTestId('import-dropzone');
    // The contract's `DropZone`: marked while a file is over it.
    expect(zone).not.toHaveAttribute('data-active');
    fireEvent.dragEnter(zone, { dataTransfer: { types: ['Files'] } });
    expect(zone).toHaveAttribute('data-active', 'true');
    expect(zone).toHaveClass('outline-dashed');
    // What the Playwright suite sends: a dragover, then the drop.
    const over = fireEvent.dragOver(zone, {
      dataTransfer: { types: ['Files'] },
    });
    expect(over).toBe(false); // the default was prevented: a drop is allowed
    fireEvent.drop(zone, {
      dataTransfer: { types: ['Files'], files: [file()] },
    });
    expect(zone).not.toHaveAttribute('data-active');
    await waitFor(() => expect(importScript).toHaveBeenCalledTimes(1));
    await screen.findByTestId('import-format');
    fireEvent.click(screen.getByText('Stay here'));
    expect(screen.queryByTestId('import-format')).toBeNull();
  });

  it("uses the app's picker and onOpenDocument when given", async () => {
    const importScript = vi.fn(async () => imported);
    io.current = importExport({ importScript: importScript as never });
    const pickTextFile = vi.fn(async () => ({
      name: 'a.fdx',
      bytes: new Uint8Array([9]),
    }));
    const onOpenDocument = vi.fn();
    const navigate = vi.fn();
    renderWithHost(
      <ImportScript
        projectId='p1'
        pickTextFile={pickTextFile}
        onOpenDocument={onOpenDocument}
      />,
      { navigate, texts: { importScript: { button: 'Importer' } } }
    );
    expect(screen.getByTestId('import-button')).toHaveTextContent('Importer');
    fireEvent.click(screen.getByTestId('import-button'));
    await waitFor(() =>
      expect(importScript).toHaveBeenCalledWith('p1', {
        filename: 'a.fdx',
        bytes: new Uint8Array([9]),
      })
    );
    await screen.findByTestId('import-format');
    fireEvent.click(screen.getByText('Open document'));
    expect(onOpenDocument).toHaveBeenCalledWith('doc9');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('does nothing when the picker is cancelled', async () => {
    const importScript = vi.fn(async () => imported);
    io.current = importExport({ importScript: importScript as never });
    renderWithHost(
      <ImportScript projectId='p1' pickTextFile={async () => null} />
    );
    fireEvent.click(screen.getByTestId('import-button'));
    await act(async () => {});
    expect(importScript).not.toHaveBeenCalled();
  });

  it('shows a failed import with its code and issues, and the busy state', () => {
    const clearError = vi.fn();
    io.current = importExport({
      importing: true,
      error: new ApiError('bad', 'IMPORT_INVALID' as never, 422, {
        issues: [{ code: 'E1', message: 'no root' }],
      }),
      clearError,
    });
    renderWithHost(<ImportScript projectId='p1' />);
    expect(screen.getByTestId('import-button')).toBeDisabled();
    expect(screen.getByTestId('import-button')).toHaveTextContent(
      'Importing...'
    );
    const error = screen.getByTestId('import-error');
    expect(error).toHaveAttribute('data-code', 'IMPORT_INVALID');
    expect(error).toHaveAttribute('role', 'alert');
    expect(screen.getByTestId('import-issues')).toHaveTextContent(
      'E1: no root'
    );
    expect(screen.getByTestId('import-issues').tagName).toBe('UL');
    expect(
      screen.getByTestId('import-issues').querySelectorAll('li')
    ).toHaveLength(1);
    fireEvent.click(screen.getByText('Dismiss'));
    expect(clearError).toHaveBeenCalled();
  });

  it('names the product from the appName prop', () => {
    io.current = importExport({
      error: new ApiError('Got .docx.', 'UNSUPPORTED_FORMAT' as never, 415),
    });
    renderWithHost(<ImportScript projectId='p1' appName='Scripto' />);
    expect(screen.getByTestId('import-error')).toHaveTextContent(
      'This file is not a format Scripto can import'
    );
  });
});
