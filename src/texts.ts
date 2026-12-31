/**
 * Every string the components show, in English. A host app overrides any of
 * them through `ScreenwriterUiProvider texts` (usually built from its i18n);
 * the components never import an i18n library.
 *
 * Groups are flat (`group.key`) and live per area in `src/texts/<area>.ts`.
 * A text that takes values uses `{name}` placeholders and is filled with
 * `fill()`.
 */
import { DEFAULT_COMMON_TEXTS, type CommonTexts } from './texts/common';
import { DEFAULT_TOOLBAR_TEXTS, type ToolbarTexts } from './texts/toolbar';
import { DEFAULT_SEARCH_TEXTS, type SearchTexts } from './texts/search';
import { DEFAULT_PANELS_TEXTS, type PanelsTexts } from './texts/panels';
import { DEFAULT_SETUP_TEXTS, type SetupTexts } from './texts/setup';
import { DEFAULT_AITEXT_TEXTS, type AitextTexts } from './texts/aitext';
import { DEFAULT_AISCENE_TEXTS, type AisceneTexts } from './texts/aiscene';
import { DEFAULT_AIWIZARD_TEXTS, type AiwizardTexts } from './texts/aiwizard';
import { DEFAULT_IMAGES_TEXTS, type ImagesTexts } from './texts/images';
import { DEFAULT_CATALOG_TEXTS, type CatalogTexts } from './texts/catalog';
import { DEFAULT_BEATS_TEXTS, type BeatsTexts } from './texts/beats';

/** Every text group, by area (each area keeps its groups in `src/texts/<area>.ts`). */
export interface ScreenwriterTexts
  extends
    CommonTexts,
    ToolbarTexts,
    SearchTexts,
    PanelsTexts,
    SetupTexts,
    AitextTexts,
    AisceneTexts,
    AiwizardTexts,
    ImagesTexts,
    CatalogTexts,
    BeatsTexts {}

export const DEFAULT_SCREENWRITER_TEXTS: ScreenwriterTexts = {
  ...DEFAULT_COMMON_TEXTS,
  ...DEFAULT_TOOLBAR_TEXTS,
  ...DEFAULT_SEARCH_TEXTS,
  ...DEFAULT_PANELS_TEXTS,
  ...DEFAULT_SETUP_TEXTS,
  ...DEFAULT_AITEXT_TEXTS,
  ...DEFAULT_AISCENE_TEXTS,
  ...DEFAULT_AIWIZARD_TEXTS,
  ...DEFAULT_IMAGES_TEXTS,
  ...DEFAULT_CATALOG_TEXTS,
  ...DEFAULT_BEATS_TEXTS,
};

/** Fill `{name}` placeholders in a text. */
export function fill(
  text: string,
  values: Record<string, string | number>
): string {
  return text.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );
}

/** Picks the `<key>One` or `<key>Other` text for a count, filling `{count}`. */
export function plural(
  count: number,
  one: string,
  other: string,
  values: Record<string, string | number> = {}
): string {
  return fill(count === 1 ? one : other, { ...values, count });
}

/** Deep partial, for overriding some texts of some groups. */
export type ScreenwriterTextsOverride = {
  [G in keyof ScreenwriterTexts]?: Partial<ScreenwriterTexts[G]>;
};

export function mergeTexts(
  overrides: ScreenwriterTextsOverride | undefined
): ScreenwriterTexts {
  if (!overrides) return DEFAULT_SCREENWRITER_TEXTS;
  const merged = { ...DEFAULT_SCREENWRITER_TEXTS } as Record<string, object>;
  for (const [group, values] of Object.entries(overrides)) {
    merged[group] = {
      ...(DEFAULT_SCREENWRITER_TEXTS as unknown as Record<string, object>)[
        group
      ],
      ...(values as object),
    };
  }
  return merged as unknown as ScreenwriterTexts;
}
