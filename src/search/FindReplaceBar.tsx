import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { UI_PLATFORM } from '@sudobility/ui';
import { Box, Text, cn, Pressable } from '@sudobility/ui/components';
import {
  getSelectionStore,
  type ScriptEditorHost,
} from '@sudobility/writing_ui';
import { useTexts } from '../host';
import { DynamicText } from '../common/DynamicText';
import { KeyShortcut } from '../common/KeyShortcut';
import { Field } from '../common/Field';
import type { FieldKeyEvent } from '../common/Field';
import { fill } from '../texts';
import { compareOrder, type SearchHit, type SearchProvider } from './types';

export interface FindReplaceBarProps {
  host: ScriptEditorHost;
  /** The surfaces to search (`createProviders(host, nav, texts.searchSurfaces)`). */
  providers: readonly SearchProvider[];
  onClose(): void;
  /**
   * Classes for the card, which win over its own: by default it floats at
   * the top right of the nearest positioned parent (`absolute top-3 right-4`).
   */
  className?: string;
}

const WEB = UI_PLATFORM === 'web';

// The find and replace boxes: typed as typed. (The web selects the find
// box's text when it takes focus; React Native only focuses it.)
const SEARCH_FIELD = {
  spellCheck: false,
  autoCorrect: false,
  autoCapitalize: 'none',
} as const;
const CARD = cn(
  'absolute top-3 right-4 z-30 flex w-[23rem] flex-col gap-2 rounded-lg border border-border bg-card p-2 shadow-lg',
  WEB ? 'max-w-[calc(100%-2rem)] print:hidden' : 'max-w-[94%]'
);
const BUTTON = 'items-center justify-center rounded border px-2 py-1';
// The boxes' own size: 4px above and below on the web, 6 on React Native.
const INPUT = WEB ? 'rounded px-2 py-1 text-sm' : 'rounded px-2 py-1.5 text-sm';

/** A single-element, single-line selection of the script: what Find starts with. */
function selectedText(host: ScriptEditorHost): string {
  const sel = getSelectionStore(host).get();
  if (
    !sel ||
    sel.anchor.elementId !== sel.head.elementId ||
    sel.anchor.offset === sel.head.offset
  )
    return '';
  const v = host.model.element(sel.anchor.elementId as never);
  if (!v) return '';
  const a = Math.min(sel.anchor.offset, sel.head.offset);
  const b = Math.max(sel.anchor.offset, sel.head.offset);
  const text = v.text.plain.slice(a, b);
  return text.includes('\n') ? '' : text;
}

function BarButton({
  text,
  label,
  title,
  onClick,
  disabled,
  pressed,
}: {
  /** What the button shows. */
  text: string;
  /** The accessible name; left out, the text is the name. */
  label?: string;
  /** Web: the `title` attribute (the browser's tooltip). React Native has none. */
  title?: string;
  onClick(): void;
  disabled?: boolean;
  /** A toggle's state. */
  pressed?: boolean;
}) {
  return (
    <Pressable
      label={label}
      title={title}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        BUTTON,
        disabled && 'opacity-40', // as both libraries had it
        pressed
          ? 'border-foreground bg-foreground'
          : cn('border-border', WEB && 'hover:bg-muted')
      )}
    >
      <Text
        as='span'
        numberOfLines={1}
        className={cn(
          'text-xs',
          pressed ? 'text-background' : 'text-foreground'
        )}
      >
        {text}
      </Text>
    </Pressable>
  );
}

/**
 * Project-wide Find & Replace. Searches every surface its `providers` cover
 * (title page, script, scene synopses, Catalog entities: names,
 * descriptions, character skeletons, the Story record, notes), merges the
 * hits into one reading order, and drives Find Next/Previous, Replace and
 * Find Next/Previous, and Replace All. Each provider reveals its own match
 * (navigates to the surface; on the web also scrolls it in and highlights
 * it) and replaces its own text. Replace actions enable only when the
 * replacement box has text; otherwise just the Find actions.
 *
 * Keys: Enter / Shift+Enter in the find box step forward / back, in the
 * replacement box they replace and step. On the web, Escape anywhere in the
 * bar closes it, Ctrl/Cmd+G and F3 (with Shift for previous) step through
 * matches from anywhere, and Ctrl/Cmd+F puts focus back in the find box.
 */
export function FindReplaceBar({
  host,
  providers,
  onClose,
  className,
}: FindReplaceBarProps) {
  const t = useTexts().findReplace;
  // Recompute when the document changes (a replace, a remote edit): every surface derives from host.model.
  const [tick, bump] = useReducer((n: number) => n + 1, 0);
  useEffect(() => host.subscribe(() => bump()), [host]);

  // On open: the query starts as a one-element script selection, and the
  // find box takes focus with that text selected.
  const [query, setQuery] = useState(() => selectedText(host));
  const [focusSignal, setFocusSignal] = useState(0);
  const [replacement, setReplacement] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [active, setActive] = useState<SearchHit | null>(null);
  const [revealNonce, setRevealNonce] = useState(0);
  const activeRef = useRef<SearchHit | null>(null);
  activeRef.current = active;

  const opts = { caseSensitive, wholeWord };
  const computeHits = (): SearchHit[] =>
    providers
      .flatMap(p => p.find(query, opts))
      .sort((a, b) => compareOrder(a.order, b.order));
  // `tick` stands for the document; `computeHits` reads the rest.
  const hits = useMemo(computeHits, [
    providers,
    query,
    caseSensitive,
    wholeWord,
    tick,
  ]);
  const activeIndex = active ? hits.findIndex(h => h.id === active.id) : -1;

  const providerOf = (hit: SearchHit): SearchProvider | undefined =>
    providers.find(p => p.id === hit.providerId);

  // Select + scroll to the active hit, after app state / editor have committed.
  useEffect(() => {
    const h = activeRef.current;
    if (h) providerOf(h)?.reveal(h);
    // Only a new reveal request runs it, not a new `active` object.
  }, [revealNonce]);

  const reveal = (hit: SearchHit | null) => {
    setActive(hit);
    setRevealNonce(n => n + 1);
  };

  // Where the editor caret sits, as a global order vector (only the script provides one); starts Find from there.
  const caretOrder = (): readonly number[] | null => {
    for (const p of providers) {
      const c = p.cursor?.();
      if (c) return c;
    }
    return null;
  };

  const hasHits = hits.length > 0;
  const canFind = query.length > 0 && hasHits;
  const canReplace = canFind && replacement.length > 0;

  const findNext = () => {
    if (!hasHits) return;
    if (active && activeIndex >= 0)
      return reveal(hits[(activeIndex + 1) % hits.length]!);
    const ref = caretOrder();
    reveal(
      (ref && hits.find(h => compareOrder(h.order, ref) >= 0)) || hits[0]!
    );
  };

  const findPrev = () => {
    if (!hasHits) return;
    if (active && activeIndex >= 0)
      return reveal(hits[(activeIndex - 1 + hits.length) % hits.length]!);
    const ref = caretOrder();
    if (!ref) return reveal(hits[hits.length - 1]!);
    for (let i = hits.length - 1; i >= 0; i--)
      if (compareOrder(hits[i]!.order, ref) < 0) return reveal(hits[i]!);
    reveal(hits[hits.length - 1]!);
  };

  const replaceOne = (hit: SearchHit): boolean =>
    providerOf(hit)?.replace(hit, replacement) ?? false;

  const replaceAndFindNext = () => {
    if (!canReplace) return;
    if (!(active && activeIndex >= 0)) return findNext();
    const cur = active;
    if (!replaceOne(cur)) return;
    const next = computeHits();
    reveal(
      next.find(h => compareOrder(h.order, cur.order) > 0) ?? next[0] ?? null
    );
  };

  const replaceAndFindPrev = () => {
    if (!canReplace) return;
    if (!(active && activeIndex >= 0)) return findPrev();
    const cur = active;
    if (!replaceOne(cur)) return;
    const next = computeHits();
    for (let i = next.length - 1; i >= 0; i--)
      if (compareOrder(next[i]!.order, cur.order) < 0) return reveal(next[i]!);
    reveal(next[next.length - 1] ?? null);
  };

  const replaceAll = () => {
    if (!canReplace || !hasHits) return;
    const byProvider = new Map<string, SearchHit[]>();
    for (const h of hits)
      (
        byProvider.get(h.providerId) ??
        byProvider.set(h.providerId, []).get(h.providerId)!
      ).push(h);
    for (const [pid, group] of byProvider) {
      const p = providers.find(x => x.id === pid);
      if (!p) continue;
      if (p.replaceAll) p.replaceAll(group, replacement);
      else
        for (const h of [...group].sort((a, b) =>
          compareOrder(b.order, a.order)
        ))
          p.replace(h, replacement);
    }
    reveal(null);
  };

  /** Enter steps forward, Shift+Enter back. */
  const keys = (forward: () => void, back: () => void) => {
    return (e: FieldKeyEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (e.shiftKey) back();
        else forward();
      }
    };
  };

  const counter = !query
    ? ''
    : hasHits
      ? fill(t.counter, {
          current: activeIndex >= 0 ? activeIndex + 1 : 0,
          total: hits.length,
        })
      : t.noResults;

  return (
    <Box
      role='search'
      aria-label={t.label}
      testID='find-replace-bar'
      className={cn(CARD, className)}
      // Web: Escape closes the bar from any of its boxes and buttons.
      onKeyDown={e => {
        if (e.key === 'Escape') {
          e.preventDefault();
          onClose();
        }
      }}
    >
      {/* Web only: step through matches, and refocus the find box, from any focus. */}
      <KeyShortcut
        keyName='g'
        mod
        alt={false}
        onTrigger={e => (e.shiftKey ? findPrev() : findNext())}
      />
      <KeyShortcut
        keyName='F3'
        onTrigger={e => (e.shiftKey ? findPrev() : findNext())}
      />
      <KeyShortcut
        keyName='f'
        mod
        alt={false}
        shift={false}
        onTrigger={() => setFocusSignal(n => n + 1)}
      />

      <Box className='flex flex-row items-center gap-1'>
        <Field
          {...SEARCH_FIELD}
          className={cn('min-w-0 flex-1', INPUT)}
          placeholder={t.findPlaceholder}
          aria-label={t.findPlaceholder}
          // React Native's keyboard shows Search; the web never set a hint.
          enterKeyHint={WEB ? undefined : 'search'}
          focusSignal={focusSignal}
          value={query}
          onChange={value => {
            setQuery(value);
            setActive(null);
          }}
          onKeyDown={keys(findNext, findPrev)}
        />
        <DynamicText
          testID='find-count'
          className={cn(
            'shrink-0 text-center text-xs tabular-nums text-muted-foreground',
            WEB ? 'w-16' : 'w-14'
          )}
        >
          {counter}
        </DynamicText>
        {/* The web names the toggles by what they show ("Aa", "W") and explains them in the tooltip. */}
        <BarButton
          text={t.matchCaseShort}
          label={WEB ? undefined : t.matchCase}
          title={t.matchCase}
          pressed={caseSensitive}
          onClick={() => {
            setCaseSensitive(v => !v);
            setActive(null);
          }}
        />
        <BarButton
          text={t.wholeWordShort}
          label={WEB ? undefined : t.wholeWord}
          title={t.wholeWord}
          pressed={wholeWord}
          onClick={() => {
            setWholeWord(v => !v);
            setActive(null);
          }}
        />
        <BarButton
          text={t.closeShort}
          label={t.close}
          title={t.closeTitle}
          onClick={onClose}
        />
      </Box>

      <Field
        {...SEARCH_FIELD}
        className={cn('w-full', INPUT)}
        placeholder={t.replacePlaceholder}
        aria-label={t.replacePlaceholder}
        value={replacement}
        onChange={setReplacement}
        onKeyDown={keys(replaceAndFindNext, replaceAndFindPrev)}
      />

      {active ? (
        <Box
          testID='find-surface'
          title={active.surface}
          className='flex flex-row'
        >
          <Text numberOfLines={1} className='text-xs text-muted-foreground'>
            {active.surface}
          </Text>
        </Box>
      ) : null}

      <Box className='flex flex-row flex-wrap items-center gap-1'>
        <BarButton
          text={t.findPrev}
          label={t.findPrevLabel}
          title={t.findPrevTitle}
          disabled={!canFind}
          onClick={findPrev}
        />
        <BarButton
          text={t.findNext}
          label={t.findNextLabel}
          title={t.findNextTitle}
          disabled={!canFind}
          onClick={findNext}
        />
        <Box className='flex flex-1 flex-row'>{null}</Box>
        <BarButton
          text={t.replacePrev}
          label={t.replacePrevLabel}
          title={t.replacePrevLabel}
          disabled={!canReplace}
          onClick={replaceAndFindPrev}
        />
        <BarButton
          text={t.replaceNext}
          label={t.replaceNextLabel}
          title={t.replaceNextTitle}
          disabled={!canReplace}
          onClick={replaceAndFindNext}
        />
        <BarButton
          text={t.replaceAll}
          label={t.replaceAll}
          disabled={!canReplace}
          onClick={replaceAll}
        />
      </Box>
    </Box>
  );
}
