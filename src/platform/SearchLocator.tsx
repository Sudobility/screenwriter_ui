import type { SearchLocator, SearchTarget } from './SearchLocator.types';

/**
 * Scroll `el` into view and highlight `[start, end)` of its text. For an
 * input/textarea, `syncValue` (when given) is written first so an
 * uncontrolled field reflects a just-applied Replace before it is
 * highlighted.
 */
function highlightInField(
  el: HTMLElement,
  start: number,
  end: number,
  syncValue?: string
): void {
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    if (syncValue !== undefined && el.value !== syncValue) el.value = syncValue;
    el.focus({ preventScroll: true });
    try {
      el.setSelectionRange(start, end);
    } catch {
      /* some input types reject setSelectionRange; the scroll below still reveals the field */
    }
    el.scrollIntoView?.({ block: 'center' });
    return;
  }
  selectTextRange(el, start, end);
  el.scrollIntoView?.({ block: 'center' });
}

/** Select `[start, end)` plain-text offsets inside a read-only element, mapping offsets to its text nodes. */
function selectTextRange(el: HTMLElement, start: number, end: number): void {
  const doc = el.ownerDocument;
  const walker = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let acc = 0;
  let a: { node: Text; offset: number } | null = null;
  let b: { node: Text; offset: number } | null = null;
  for (
    let n = walker.nextNode() as Text | null;
    n;
    n = walker.nextNode() as Text | null
  ) {
    const len = n.data.length;
    if (!a && start <= acc + len) a = { node: n, offset: start - acc };
    if (!b && end <= acc + len) b = { node: n, offset: end - acc };
    acc += len;
    if (a && b) break;
  }
  const sel = doc.getSelection();
  if (!a || !b || !sel) return;
  if (typeof sel.setBaseAndExtent === 'function')
    sel.setBaseAndExtent(a.node, a.offset, b.node, b.offset);
}

const byImageId = (root: ParentNode, imageId: string) =>
  root.querySelector<HTMLElement>(`[data-image-id="${imageId}"]`);

/** A target of the entity detail: wait for the detail, then for the field. */
function locateInEntityDetail(
  target: Extract<
    SearchTarget,
    { surface: 'entityAlias' | 'entityImage' | 'entityField' }
  >
): boolean {
  const frame = document.querySelector<HTMLElement>(
    '[data-testid="entity-detail"]'
  );
  if (!frame) return false;
  const scrollFrame = () => {
    frame.scrollIntoView?.({ block: 'center' });
    return true;
  };
  if (target.surface === 'entityAlias') {
    const chip = Array.from(
      frame.querySelectorAll<HTMLElement>('[data-alias]')
    ).find(s => s.getAttribute('data-alias') === target.alias);
    if (!chip) return scrollFrame();
    highlightInField(chip, target.start, target.end);
    return true;
  }
  if (target.surface === 'entityImage') {
    const el = byImageId(frame, target.imageId);
    if (!el) return false;
    highlightInField(el, target.start, target.end);
    return true;
  }
  if (
    target.stageId !== undefined &&
    frame.getAttribute('data-stage-id') !== target.stageId
  )
    return false;
  const el = target.testId
    ? frame.querySelector<HTMLElement>(`[data-testid="${target.testId}"]`)
    : null;
  if (!el) return scrollFrame();
  highlightInField(el, target.start, target.end, target.syncValue?.());
  return true;
}

export const searchLocator: SearchLocator = target => {
  // The Navigator lives under the sidebar's "Scenes" rail item: select it
  // once so the scene rows mount, then keep polling for them.
  let openedStructure = false;
  return () => {
    switch (target.surface) {
      case 'synopsis': {
        const rows = Array.from(
          document.querySelectorAll<HTMLElement>('[data-scene-id]')
        );
        if (rows.length === 0) {
          if (!openedStructure) {
            openedStructure = true;
            document
              .querySelector<HTMLElement>('[data-testid="rail-scenes"]')
              ?.click();
          }
          return false;
        }
        const row = rows.find(r => r.dataset.sceneId === target.sceneId);
        if (!row) return false;
        row.scrollIntoView?.({ block: 'nearest' });
        const syn = row.querySelector<HTMLElement>(
          '[data-testid="nav-synopsis"]'
        );
        if (syn) highlightInField(syn, target.start, target.end);
        return true;
      }
      case 'titleField': {
        const el = document.querySelector<HTMLElement>(
          `[data-testid="title-panel"] [data-testid="title-${target.field}"]`
        );
        if (!el) return false;
        // A controlled input already shows the model's text.
        highlightInField(el, target.start, target.end);
        return true;
      }
      case 'storyboardImage': {
        const el = byImageId(document, target.imageId);
        if (!el) return false;
        highlightInField(el, target.start, target.end);
        return true;
      }
      default:
        return locateInEntityDetail(target);
    }
  };
};
