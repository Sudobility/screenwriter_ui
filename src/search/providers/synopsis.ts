import { setSynopsis, type ScriptEditorHost } from '@sudobility/writing_ui';
import { matchRanges } from '@sudobility/screenwriter_lib';
import { searchLocator } from '../../platform/SearchLocator';
import { fill } from '../../texts';
import { DEFAULT_SEARCH_TEXTS } from '../../texts/search';
import { afterMount } from '../highlight';
import type { SearchHit, SearchProvider, SearchSurfaceTexts } from '../types';

/** Band 2: scene synopses come after the title page (0) and script (1), before Catalog entities (3). */
const BAND = 2;

interface SynopsisLoc {
  sceneId: string;
  start: number;
  end: number;
}

type SceneLike = {
  id: unknown;
  synopsis: { plain: string };
  headingText?: string;
};

/**
 * Searches and edits scene synopses (the Navigator / Script Structure
 * sidebar). Reveal calls the optional `nav.showSynopsis` (how a React Native
 * app brings the surface on screen), then the platform's `searchLocator`:
 * on the web it opens the sidebar's Scenes rail when no scene row is
 * mounted, scrolls the row in and highlights the match.
 */
export function createSynopsisProvider(
  host: ScriptEditorHost,
  nav: { showSynopsis?(sceneId: string): void } = {},
  texts: SearchSurfaceTexts = DEFAULT_SEARCH_TEXTS.searchSurfaces
): SearchProvider {
  const scenes = (): readonly SceneLike[] =>
    host.model.scenes() as unknown as readonly SceneLike[];
  const textOf = (sceneId: string): string =>
    scenes().find(s => String(s.id) === sceneId)?.synopsis.plain ?? '';

  return {
    id: 'synopsis',
    find(query, opts): SearchHit[] {
      const hits: SearchHit[] = [];
      scenes().forEach((s, i) => {
        const text = s.synopsis.plain;
        const sceneId = String(s.id);
        const label = s.headingText
          ? fill(texts.synopsisOfScene, { heading: s.headingText })
          : texts.synopsis;
        for (const r of matchRanges(text, query, opts)) {
          hits.push({
            id: `synopsis:${sceneId}:${r.start}`,
            providerId: 'synopsis',
            order: [BAND, i, r.start],
            text: text.slice(r.start, r.end),
            surface: label,
            loc: { sceneId, start: r.start, end: r.end } as SynopsisLoc,
          });
        }
      });
      return hits;
    },
    reveal(hit) {
      const loc = hit.loc as SynopsisLoc;
      nav.showSynopsis?.(loc.sceneId);
      afterMount(searchLocator({ surface: 'synopsis', ...loc }));
    },
    canReplace: () => true,
    replace(hit, replacement) {
      const loc = hit.loc as SynopsisLoc;
      const text = textOf(loc.sceneId);
      return setSynopsis(
        host,
        loc.sceneId,
        text.slice(0, loc.start) + replacement + text.slice(loc.end)
      );
    },
    replaceAll(hits, replacement) {
      const byScene = new Map<string, SynopsisLoc[]>();
      for (const h of hits) {
        const loc = h.loc as SynopsisLoc;
        (
          byScene.get(loc.sceneId) ??
          byScene.set(loc.sceneId, []).get(loc.sceneId)!
        ).push(loc);
      }
      for (const [sceneId, locs] of byScene) {
        locs.sort((a, b) => b.start - a.start);
        let text = textOf(sceneId);
        for (const loc of locs)
          text = text.slice(0, loc.start) + replacement + text.slice(loc.end);
        setSynopsis(host, sceneId, text);
      }
    },
  };
}
