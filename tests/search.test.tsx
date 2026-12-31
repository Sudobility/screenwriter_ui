import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi, type Mock } from 'vitest';
import { getSelectionStore } from '@sudobility/writing_ui';
import {
  DEFAULT_SCREENWRITER_TEXTS,
  FindReplaceBar,
  afterMount,
  createProviders,
  type FindNav,
  type SearchHit,
  type SearchProvider,
} from '../src';
import { searchLocator } from '../src/platform/SearchLocator';
import { createMemoryHost, type MemoryHost } from './memory-host';
import { renderWithHost } from './render';

const SEED = [
  { style: 'st_scene_heading', text: 'int. house - day' },
  { style: 'st_action', text: 'Bob opens the door. Bob waits.' },
  { style: 'st_character', text: 'Bob' },
  { style: 'st_dialogue', text: 'Nobody home.' },
];

function nav(): FindNav & { [K in keyof FindNav]-?: Mock } {
  return {
    showScript: vi.fn(),
    showEntity: vi.fn(),
    showStoryboard: vi.fn(),
    openTitlePanel: vi.fn(),
    showSynopsis: vi.fn(),
  };
}

function setup(options: { onClose?: () => void; texts?: object } = {}) {
  const host = createMemoryHost({ seed: SEED });
  host.execute([
    { id: 'title.setField', params: { field: 'title', text: "Bob's Story" } },
  ]);
  const n = nav();
  const providers = createProviders(host, n);
  const onClose = options.onClose ?? vi.fn();
  const view = renderWithHost(
    <FindReplaceBar host={host} providers={providers} onClose={onClose} />,
    options.texts ? { texts: options.texts } : {}
  );
  return { host, nav: n, providers, onClose, view };
}

const findBox = () => screen.getByLabelText('Find in project');
const replaceBox = () => screen.getByLabelText('Replace with');
const button = (name: string) => screen.getByRole('button', { name });
const count = () => screen.getByTestId('find-count').textContent;
const type = (el: HTMLElement, value: string) =>
  fireEvent.change(el, { target: { value } });
const plain = (host: MemoryHost) =>
  host.model.elements().map(v => v.text.plain);

afterEach(() => vi.restoreAllMocks());

describe('FindReplaceBar', () => {
  it('renders the bar with its test ids, labels and the find box focused', () => {
    setup();
    const bar = screen.getByTestId('find-replace-bar');
    expect(bar).toHaveAttribute('role', 'search');
    expect(bar).toHaveAttribute('aria-label', 'Find and replace');
    expect(findBox()).toHaveAttribute('placeholder', 'Find in project');
    expect(findBox()).toHaveFocus();
    expect(replaceBox()).toHaveAttribute('placeholder', 'Replace with');
    expect(count()).toBe('');
    expect(screen.queryByTestId('find-surface')).toBeNull();
    expect(button('Find next')).toHaveTextContent('↓ Find');
    expect(button('Find previous')).toHaveTextContent('↑ Find');
    expect(button('Replace all')).toHaveTextContent('Replace all');
    expect(button('Close find')).toHaveTextContent('✕');
    // The browser's own tooltips, with the keys.
    expect(button('Close find')).toHaveAttribute('title', 'Close (Esc)');
    expect(button('Find next')).toHaveAttribute(
      'title',
      'Find next (Enter, ⌘G)'
    );
    expect(button('Find previous')).toHaveAttribute(
      'title',
      'Find previous (Shift+Enter, ⇧⌘G)'
    );
    expect(button('Replace and find next')).toHaveAttribute(
      'title',
      'Replace and find next (Enter)'
    );
    expect(button('Replace all')).not.toHaveAttribute('title');
    // The count's test id is on the text itself; the web sets no keyboard hint.
    expect(screen.getByTestId('find-count').tagName).toBe('SPAN');
    expect(findBox()).not.toHaveAttribute('enterkeyhint');
  });

  it('Escape closes the bar from a button too, and a press on a button takes focus', () => {
    const { onClose } = setup();
    fireEvent.keyDown(button('Replace all'), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    // Plain buttons: the mouse down is not prevented.
    expect(fireEvent.mouseDown(button('Aa'))).toBe(true);
  });

  it('takes its texts from the host', () => {
    setup({
      texts: {
        findReplace: {
          findPlaceholder: 'Chercher',
          noResults: 'Rien',
          findNext: '↓ Suivant',
          counter: '{current} sur {total}',
        },
      },
    });
    const box = screen.getByLabelText('Chercher');
    expect(button('Find next')).toHaveTextContent('↓ Suivant');
    type(box, 'zzz');
    expect(count()).toBe('Rien');
    type(box, 'bob');
    expect(count()).toBe('0 sur 4');
  });

  it('disables Find without matches and Replace without a replacement', () => {
    setup();
    expect(button('Find next')).toBeDisabled();
    expect(button('Replace all')).toBeDisabled();
    type(findBox(), 'zzz');
    expect(count()).toBe('No results');
    expect(button('Find next')).toBeDisabled();
    type(findBox(), 'bob');
    expect(count()).toBe('0/4');
    expect(button('Find next')).toBeEnabled();
    expect(button('Find previous')).toBeEnabled();
    expect(button('Replace and find next')).toBeDisabled();
    expect(button('Replace all')).toBeDisabled();
    type(replaceBox(), 'Sue');
    expect(button('Replace and find next')).toBeEnabled();
    expect(button('Replace and find previous')).toBeEnabled();
    expect(button('Replace all')).toBeEnabled();
  });

  it('steps through the hits of every surface in project order and reveals each', () => {
    const { nav: n } = setup();
    type(findBox(), 'bob');
    fireEvent.click(button('Find next'));
    expect(count()).toBe('1/4');
    expect(screen.getByTestId('find-surface')).toHaveTextContent(
      'Title page · Title'
    );
    expect(screen.getByTestId('find-surface')).toHaveAttribute(
      'title',
      'Title page · Title'
    );
    expect(n.openTitlePanel).toHaveBeenCalledTimes(1);
    fireEvent.click(button('Find next'));
    expect(count()).toBe('2/4');
    expect(screen.getByTestId('find-surface')).toHaveTextContent('Script');
    expect(n.showScript).toHaveBeenCalledTimes(1);
    fireEvent.click(button('Find previous'));
    expect(count()).toBe('1/4');
    // Wraps around both ways.
    fireEvent.click(button('Find previous'));
    expect(count()).toBe('4/4');
    fireEvent.click(button('Find next'));
    expect(count()).toBe('1/4');
  });

  it('Enter / Shift+Enter in the find box step, Escape closes', () => {
    const { onClose } = setup();
    type(findBox(), 'bob');
    fireEvent.keyDown(findBox(), { key: 'Enter' });
    expect(count()).toBe('1/4');
    fireEvent.keyDown(findBox(), { key: 'Enter' });
    expect(count()).toBe('2/4');
    fireEvent.keyDown(findBox(), { key: 'Enter', shiftKey: true });
    expect(count()).toBe('1/4');
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.keyDown(findBox(), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(replaceBox(), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(2);
    fireEvent.click(button('Close find'));
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('Ctrl/Cmd+G and F3 step from anywhere; Ctrl/Cmd+F refocuses and selects the find box', () => {
    setup();
    type(findBox(), 'bob');
    fireEvent.keyDown(document.body, { key: 'g', metaKey: true });
    expect(count()).toBe('1/4');
    fireEvent.keyDown(document.body, {
      key: 'G',
      ctrlKey: true,
      shiftKey: true,
    });
    expect(count()).toBe('4/4');
    fireEvent.keyDown(document.body, { key: 'F3' });
    expect(count()).toBe('1/4');
    fireEvent.keyDown(document.body, { key: 'F3', shiftKey: true });
    expect(count()).toBe('4/4');
    // Alt+Cmd+G is another shortcut.
    fireEvent.keyDown(document.body, { key: 'g', metaKey: true, altKey: true });
    expect(count()).toBe('4/4');

    replaceBox().focus();
    expect(findBox()).not.toHaveFocus();
    fireEvent.keyDown(document.body, { key: 'f', metaKey: true });
    const box = findBox() as HTMLInputElement;
    expect(box).toHaveFocus();
    expect([box.selectionStart, box.selectionEnd]).toEqual([0, 3]);
  });

  it('the toggles narrow the search and announce their state', () => {
    setup();
    // "Bob's", two "Bob" in the action, the "Bob" cue and "Nobody".
    type(findBox(), 'bo');
    expect(count()).toBe('0/5');
    fireEvent.click(button('Find next'));
    expect(count()).toBe('1/5');
    // Named by what they show; the tooltip says what they do.
    expect(button('W')).toHaveAttribute('aria-pressed', 'false');
    expect(button('W')).toHaveAttribute('title', 'Whole word');
    expect(button('Aa')).toHaveAttribute('title', 'Match case');
    fireEvent.click(button('Aa'));
    expect(button('Aa')).toHaveAttribute('aria-pressed', 'true');
    // Changing an option drops the active hit; only "Nobody" has a lower-case "bo".
    expect(count()).toBe('0/1');
    fireEvent.click(button('W'));
    expect(button('W')).toHaveAttribute('aria-pressed', 'true');
    expect(count()).toBe('No results');
    fireEvent.click(button('Aa'));
    type(findBox(), 'bob');
    expect(count()).toBe('0/4');
  });

  it('starts with a one-element script selection as the query, selected', () => {
    const host = createMemoryHost({ seed: SEED });
    const el = host.model.elements()[1]!;
    getSelectionStore(host).set({
      anchor: { elementId: el.id, offset: 4 },
      head: { elementId: el.id, offset: 9 },
    });
    renderWithHost(
      <FindReplaceBar
        host={host}
        providers={createProviders(host, nav())}
        onClose={() => {}}
      />
    );
    const box = findBox() as HTMLInputElement;
    expect(box.value).toBe('opens');
    expect(count()).toBe('0/1');
    expect(box).toHaveFocus();
    expect([box.selectionStart, box.selectionEnd]).toEqual([0, 5]);
  });

  it('starts Find from the caret of the script', () => {
    const host = createMemoryHost({ seed: SEED });
    const el = host.model.elements()[1]!;
    getSelectionStore(host).set({
      anchor: { elementId: el.id, offset: 5 },
      head: { elementId: el.id, offset: 5 },
    });
    renderWithHost(
      <FindReplaceBar
        host={host}
        providers={createProviders(host, nav())}
        onClose={() => {}}
      />
    );
    type(findBox(), 'bob');
    // Hits: offsets 0 and 20 of the action, then the character cue. The caret is past the first.
    fireEvent.click(button('Find next'));
    expect(count()).toBe('2/3');
  });

  it('replaces the active hit in the document and moves to the next', () => {
    const { host } = setup();
    type(findBox(), 'bob');
    type(replaceBox(), 'Sue');
    // Without an active hit, Replace only finds.
    fireEvent.click(button('Replace and find next'));
    expect(count()).toBe('1/4');
    expect(host.model.titlePage().fields.title?.text).toBe("Bob's Story");
    fireEvent.click(button('Replace and find next'));
    expect(host.model.titlePage().fields.title?.text).toBe("Sue's Story");
    expect(count()).toBe('1/3');
    expect(screen.getByTestId('find-surface')).toHaveTextContent('Script');
    // Enter in the replacement box replaces too.
    fireEvent.keyDown(replaceBox(), { key: 'Enter' });
    expect(plain(host)[1]).toBe('Sue opens the door. Bob waits.');
    expect(count()).toBe('1/2');
    fireEvent.keyDown(replaceBox(), { key: 'Enter', shiftKey: true });
    expect(plain(host)[1]).toBe('Sue opens the door. Sue waits.');
    expect(count()).toBe('1/1');
  });

  it('Replace all rewrites every surface', () => {
    const { host } = setup();
    type(findBox(), 'bob');
    type(replaceBox(), 'Sue');
    fireEvent.click(button('Replace all'));
    expect(host.model.titlePage().fields.title?.text).toBe("Sue's Story");
    expect(plain(host)).toEqual([
      'int. house - day',
      'Sue opens the door. Sue waits.',
      'Sue',
      'Nobody home.',
    ]);
    expect(count()).toBe('No results');
    expect(screen.queryByTestId('find-surface')).toBeNull();
  });

  it('recomputes when the document changes under it', () => {
    const { host } = setup();
    type(findBox(), 'bob');
    expect(count()).toBe('0/4');
    act(() => {
      host.execute([
        { id: 'element.insert', params: { style: 'st_action', text: 'Bob.' } },
      ]);
    });
    expect(count()).toBe('0/5');
  });

  it('falls back to replace per hit, last first, for a provider without replaceAll', () => {
    const host = createMemoryHost({ seed: [] });
    const replaced: string[] = [];
    const hit = (n: number): SearchHit => ({
      id: `h${n}`,
      providerId: 'p',
      order: [n],
      text: 'x',
      surface: 'P',
      loc: n,
    });
    const provider: SearchProvider = {
      id: 'p',
      find: q => (q ? [hit(2), hit(0), hit(1)] : []),
      reveal: vi.fn(),
      canReplace: () => true,
      replace: h => {
        replaced.push(h.id);
        return true;
      },
    };
    renderWithHost(
      <FindReplaceBar host={host} providers={[provider]} onClose={() => {}} />
    );
    type(findBox(), 'x');
    type(replaceBox(), 'y');
    fireEvent.click(button('Find next'));
    expect(provider.reveal).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'h0' })
    );
    fireEvent.click(button('Replace all'));
    expect(replaced).toEqual(['h2', 'h1', 'h0']);
  });
});

describe('search surface texts', () => {
  it('labels hits with the texts the app passes', () => {
    const host = createMemoryHost({ seed: SEED });
    host.execute([
      { id: 'title.setField', params: { field: 'author', text: 'Bob' } },
    ]);
    const texts = {
      ...DEFAULT_SCREENWRITER_TEXTS.searchSurfaces,
      script: 'Scénario',
      titlePage: 'Page de titre : {field}',
      titleAuthor: 'Écrit par',
    };
    const surfaces = createProviders(host, nav(), texts)
      .flatMap(p => p.find('Bob', { caseSensitive: true, wholeWord: true }))
      .map(h => h.surface);
    expect(surfaces).toEqual([
      'Page de titre : Écrit par',
      'Scénario',
      'Scénario',
      'Scénario',
    ]);
  });
});

/** Runs the frames `afterMount` asked for, one per call. */
function frames() {
  const queue: FrameRequestCallback[] = [];
  vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation(cb => {
    queue.push(cb);
    return queue.length;
  });
  return { next: () => queue.shift()?.(0), pending: () => queue.length };
}

describe('reveal', () => {
  it('afterMount retries each frame until the step is done, and stops on a throw', () => {
    const f = frames();
    const step = vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(true);
    afterMount(step);
    expect(step).not.toHaveBeenCalled();
    f.next();
    f.next();
    expect(step).toHaveBeenCalledTimes(2);
    expect(f.pending()).toBe(0);

    afterMount(() => {
      throw new Error('gone');
    });
    f.next();
    expect(f.pending()).toBe(0);

    const never = vi.fn(() => false);
    afterMount(never, 2);
    while (f.pending()) f.next();
    expect(never).toHaveBeenCalledTimes(3);
  });

  it('the script provider navigates, then moves the editor selection once it is mounted', () => {
    const f = frames();
    const host = createMemoryHost({ seed: SEED });
    const n = nav();
    const script = createProviders(host, n).find(p => p.id === 'script')!;
    const hit = script.find('waits', {
      caseSensitive: false,
      wholeWord: false,
    })[0]!;
    const store = getSelectionStore(host);
    store.reveal = null;
    script.reveal(hit);
    expect(n.showScript).toHaveBeenCalled();
    f.next(); // editor not mounted yet
    expect(f.pending()).toBe(1);
    const reveal = vi.fn();
    const focusEditor = vi.fn();
    store.reveal = reveal;
    store.focusEditor = focusEditor;
    f.next();
    const elementId = String(host.model.elements()[1]!.id);
    expect(reveal).toHaveBeenCalledWith(
      { elementId, offset: 24 },
      { elementId, offset: 29 }
    );
    expect(focusEditor).toHaveBeenCalled();
    expect(f.pending()).toBe(0);
    store.reveal = null;
    store.focusEditor = null;
  });

  it('web: the title-page provider opens the panel and selects the match in its field', () => {
    const f = frames();
    const host = createMemoryHost({ seed: SEED });
    host.execute([
      { id: 'title.setField', params: { field: 'title', text: "Bob's Story" } },
    ]);
    const n = nav();
    const title = createProviders(host, n).find(p => p.id === 'titlePage')!;
    title.reveal(
      title.find('story', { caseSensitive: false, wholeWord: false })[0]!
    );
    expect(n.openTitlePanel).toHaveBeenCalled();
    f.next(); // panel not mounted yet: keeps polling
    expect(f.pending()).toBe(1);
    const view = renderWithHost(
      <div data-testid='title-panel'>
        <input data-testid='title-title' defaultValue="Bob's Story" />
      </div>
    );
    f.next();
    const input = view.getByTestId('title-title') as HTMLInputElement;
    expect(input).toHaveFocus();
    expect([input.selectionStart, input.selectionEnd]).toEqual([6, 11]);
    expect(f.pending()).toBe(0);
  });

  it('web: a synopsis hit opens the Scenes rail when no row is mounted, then selects the text', () => {
    const openRail = vi.fn();
    const step = searchLocator({
      surface: 'synopsis',
      sceneId: 'sc2',
      start: 4,
      end: 9,
    });
    const view = renderWithHost(
      <button data-testid='rail-scenes' onClick={openRail} />
    );
    expect(step()).toBe(false);
    expect(step()).toBe(false);
    expect(openRail).toHaveBeenCalledTimes(1);
    view.rerender(
      <div>
        <div data-scene-id='sc1'>
          <p data-testid='nav-synopsis'>Maya waits.</p>
        </div>
        <div data-scene-id='sc2'>
          <p data-testid='nav-synopsis'>
            Bob <b>enters</b> late.
          </p>
        </div>
      </div>
    );
    expect(step()).toBe(true);
    expect(String(view.container.ownerDocument.getSelection())).toBe('enter');
  });

  it('the synopsis provider asks the app for the surface when it can', () => {
    frames();
    const host = createMemoryHost({ seed: SEED });
    const sceneId = String(host.model.scenes()[0]!.id);
    const n = nav();
    const synopsis = createProviders(host, n).find(p => p.id === 'synopsis')!;
    synopsis.reveal({
      id: 'x',
      providerId: 'synopsis',
      order: [2, 0, 0],
      text: 'a',
      surface: 'Synopsis',
      loc: { sceneId, start: 0, end: 1 },
    });
    expect(n.showSynopsis).toHaveBeenCalledWith(sceneId);
  });

  it('web: entity targets wait for the detail, its stage and its field', () => {
    const view = renderWithHost(<div />);
    const field = searchLocator({
      surface: 'entityField',
      testId: 'skeleton-field-age',
      stageId: 'st2',
      syncValue: () => 'forty-one',
      start: 6,
      end: 9,
    });
    expect(field()).toBe(false); // no detail
    const detail = (stage: string) => (
      <div data-testid='entity-detail' data-stage-id={stage}>
        <span data-alias='Bob the Great'>Bob the Great</span>
        <input data-testid='skeleton-field-age' defaultValue='forty' />
        <p data-image-id='img1'>a bob-tailed coat</p>
      </div>
    );
    view.rerender(detail('st1'));
    expect(field()).toBe(false); // another life stage is showing
    view.rerender(detail('st2'));
    expect(field()).toBe(true);
    const input = view.getByTestId('skeleton-field-age') as HTMLInputElement;
    // An uncontrolled field is brought up to date with the document first.
    expect(input.value).toBe('forty-one');
    expect([input.selectionStart, input.selectionEnd]).toEqual([6, 9]);

    const selection = () => String(view.container.ownerDocument.getSelection());
    expect(
      searchLocator({
        surface: 'entityAlias',
        alias: 'Bob the Great',
        start: 0,
        end: 3,
      })()
    ).toBe(true);
    expect(selection()).toBe('Bob');
    expect(
      searchLocator({
        surface: 'entityImage',
        imageId: 'img1',
        start: 2,
        end: 5,
      })()
    ).toBe(true);
    expect(selection()).toBe('bob');
    expect(
      searchLocator({
        surface: 'storyboardImage',
        imageId: 'nope',
        start: 0,
        end: 1,
      })()
    ).toBe(false);
    // A field without a test id, or a missing alias chip: the detail is shown, which is enough.
    expect(
      searchLocator({ surface: 'entityField', testId: '', start: 0, end: 1 })()
    ).toBe(true);
    expect(
      searchLocator({ surface: 'entityAlias', alias: 'x', start: 0, end: 1 })()
    ).toBe(true);
  });

  it('the entity provider navigates to the entity, the life stage or the storyboard', () => {
    frames();
    const entities = [
      {
        id: 'ent1',
        kind: 'character',
        name: 'Bobby',
        aliases: [],
        description: { plain: '' },
        attributes: { 'character.skeleton': {} },
        fields: {},
      },
      {
        id: 'story1',
        kind: 'misc',
        name: 'Story',
        aliases: [],
        description: { plain: '' },
        attributes: { 'story.reserved': true, 'story.theme': 'bob theme' },
        fields: {
          storyboards: { sc1: [{ id: 'sb1', description: 'bob in frame' }] },
        },
      },
    ];
    const host = {
      model: {
        entities: () => entities,
        entity: (id: string) => entities.find(e => e.id === id),
      },
    } as never;
    const n = nav();
    const entity = createProviders(host, n).find(p => p.id === 'entity')!;
    const hits = entity.find('bob', { caseSensitive: false, wholeWord: false });
    const by = (surface: string) => hits.find(h => h.surface === surface)!;
    entity.reveal(by('Bobby · Name'));
    expect(n.showEntity).toHaveBeenLastCalledWith('ent1', null);
    entity.reveal(by('Story · Theme'));
    expect(n.showEntity).toHaveBeenLastCalledWith('story1', 'theme');
    entity.reveal(by('Storyboard caption'));
    expect(n.showStoryboard).toHaveBeenCalledWith('sc1');
  });
});
