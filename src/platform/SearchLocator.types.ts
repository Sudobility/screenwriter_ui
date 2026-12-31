/**
 * Where a search match is shown on a surface other than the script, in terms
 * both platforms understand: which field, and `[start, end)` plain-text
 * offsets inside it. The search providers build one per reveal, after asking
 * the app to navigate to the surface.
 */
export type SearchTarget = { start: number; end: number } & (
  | {
      /** A scene's synopsis in the Navigator (Script Structure). */
      surface: 'synopsis';
      sceneId: string;
    }
  | {
      /** A field of the Title page panel (`title`, `author`, …). */
      surface: 'titleField';
      field: string;
    }
  | {
      /** A storyboard image's caption, on the scene's storyboard detail. */
      surface: 'storyboardImage';
      imageId: string;
    }
  | {
      /** One alias chip of the entity detail. */
      surface: 'entityAlias';
      alias: string;
    }
  | {
      /** A production image's caption, on the entity detail. */
      surface: 'entityImage';
      imageId: string;
    }
  | {
      /** A field of the entity detail, by the test id it carries. */
      surface: 'entityField';
      /** Empty when the field has no test id: the detail is scrolled in only. */
      testId: string;
      /** The character life stage the detail must be showing first. */
      stageId?: string;
      /** The field's text in the document, read when it is highlighted. */
      syncValue?(): string;
    }
);

/**
 * `searchLocator(target)` returns the step `afterMount` polls: it looks for
 * the target on screen and returns false while it is not mounted yet.
 *
 * - Web: finds the element in the DOM (by the `data-testid` / `data-*`
 *   attributes the panels carry), scrolls it into view and selects the
 *   matched text (an input's own selection, or a document range over
 *   read-only text). For a synopsis it first opens the sidebar's Scenes rail
 *   when no scene row is mounted.
 * - React Native: there is nothing to query, so the step does nothing and
 *   reports done at once; the reveal is the navigation the provider already
 *   asked the app for (`FindNav`).
 */
export type SearchLocator = (target: SearchTarget) => () => boolean;
