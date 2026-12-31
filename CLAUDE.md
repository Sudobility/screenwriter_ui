# screenwriter_ui

> **Git policy — never auto-commit or auto-push.** Run `git commit`, `git push`,
> or publish only when the user explicitly asks in that turn.

Screenwriter's presentational UI for its web and React Native apps, from one
source. The apps keep routing, data fetching, auth and platform glue, and
render these components with props. Conventions shared by every product
`_ui` library: `~/projects/ui/docs/product-ui-conventions.md`
(`node ~/projects/ui/scripts/check-product-ui.mjs .` checks them).

- **Import UI only from `@sudobility/ui` subpaths** everywhere outside
  `src/platform/`. No `react-dom`, `react-native`, platform packages, DOM
  elements, `window`/`navigator`, routers, i18n, auth, Firebase or DI; lint
  enforces it. The contract types (`~/projects/ui/src/<subpath>/contract.ts`)
  are what both platforms accept, so a typecheck here is the check for both.
- **One platform pair remains, in `src/platform/`** (`Name.types.ts`,
  `Name.tsx` for web compiled to `dist`, `Name.native.tsx` for React Native
  read from `src` by Metro): one interface, two internal implementations.
  A pair is a LEAF (an element, a gesture, a platform API), never a
  component's structure, layout, colours or texts. Do not add one for
  something the contract can say: ask for the contract prop instead.

  | Pair | What it is | Why it is not shared |
  | --- | --- | --- |
  | `SearchLocator` | Find-in-page highlighting | No neutral form (DOM ranges and `querySelector` on the web; nothing to locate on React Native) |

- **What used to be a pair is the contract now** (keep it single):
  - A box is the contract's `Box` with `as`, `role`, `testID`, `title`,
    `dynamicStyle` (a style that is data) and `data={{...}}` (the contract
    writes a `false` flag out, `data-scene-allowed="false"`, as the
    Playwright suite reads it; pass `flag || undefined` where the attribute
    must be absent, as the beat link's `data-selected` is). A web form is
    `Box as='form' onSubmit` with `required` fields and a submit button.
  - `common/Field.tsx` (`Field`, `Check`): the one text field and check
    box. `Field` is the contract's `Input` / `TextArea` `unstyled` (the
    element itself carries the test id and exactly `FIELD_SURFACE` of
    `common/control-styles.ts` merged with `className`), with `handle` for
    focus on demand (`focusSignal`: focus and select on the web, focus on
    React Native), Enter (`onSubmit`), Escape (`onEscape`) and `title`.
    The `UI_PLATFORM` branches keep each side's old behaviour: every key
    reaches `onKeyDown` on the web, only the submit key on React Native;
    `required` is the web's; `selectOnFocus`, `autoCapitalize`, the taller
    padding and a multiline field's height by `rows` (static `min-h-[..]`
    classes) are React Native's. `Check` is `Checkbox native`: the real
    `input type=checkbox` the Playwright suite checks by test id.
  - `beats/BeatsBoard.tsx` (`BeatsBoard`, `BeatsNode`, `BeatsPort`,
    `BeatsLinks`): the beat board's gesture surface. A focusable `Box`
    (`tabIndex`, `handle`, `onKeyDown`: Delete / Backspace / Escape, also
    with a keyboard on React Native), a press on the bare board through
    `onPressAt` (`self`), nodes and ports as `DragSurface`s (a port's drag
    starts inside its node's: `stopPropagation`, and is measured in the
    board: `relativeTo`), arrows as `Svg*` (`SvgDefs` / `SvgMarker`
    arrowheads and `title` on the web). The `UI_PLATFORM` branches: the web
    is the scrolling `beats-board` itself with drag-to-link; React Native
    scrolls it in two `ScrollArea`s, links by tap-tap on the ports, draws
    the arrowheads as paths in `currentColor` of a text colour class and
    presses an arrow through a 32-point `Pressable` at its middle.
  - The beats list's rows (`catalog/EditorSidebar.tsx`) are `ReorderItem`s:
    the beats in one `ReorderList`, each beat's scenes in a `ReorderList`
    of the `beat-scenes` group (a drop across beats). `hideMoveButtons`
    (the rows bring their own), `onReorder`'s `drop.side` is the before /
    after half, `beforeClassName` / `afterClassName` draw the drop line.
  - `PersistentFileInput` (the import's `import-file` input stays in the
    page: the Playwright suite hands it files by test id),
    `OutsidePressBox pressEvent='mousedown' nativeLayer={false}` (the
    export menu), `getPixelRatio` and `cropImageTiles` (a looks image's
    tiles; a React Native app without a registered cropper passes
    `loadLooks`).
  - A button is the contract's `Pressable` (`keepFocus` leaves the editor's
    caret alone, `aria-pressed`, `type='submit'`, `title`, `data`). It is a
    column: state `flex-row` for a row.
  - `common/DynamicText.tsx`: a run of text whose classes are its whole
    look. Web: the element (`as`) with exactly those classes. React Native:
    the contract's `Text`; a run inside another is `Text bare` (no size or
    colour of its own), so it inherits from the run around it as React
    Native's nested text does.
  - `common/FoldingBlock.tsx` (the contract's `Disclosure`; the heading's
    test id is on the `summary`: `summaryTestID`), `common/PanelScroller.tsx` (two boxes
    on the web, `ScrollArea` on React Native), `aiwizard/SlideLayer.tsx`
    (transform classes over 300ms; `motion-reduce:` for reduced motion),
    `common/KeyShortcut.tsx` (`useKeyboardShortcut`; a React Native app
    wraps its root in `KeyboardShortcutRoot` for macOS and Windows),
    `aiscene/TensionChart.tsx` (`Svg*` with an `SvgPolyline` curve and a
    `title` on each point; React Native shapes take `currentColor` of a
    text colour class), `images/sheet-parts.tsx`
    `TextLink` (an inline `Pressable` on the web, a pressed `Text` on React
    Native) and pictures (the contract's `Image`; "Download" is a real link on the
    web, `Button variant='link' href download`: the variant brings the
    theme's colour, size and focus ring, its classes only keep the old
    plain link: no button height, normal weight, always underlined, no
    grow on hover), `images/image-bytes.ts`.
  - Files: `saveFile` / `canSaveFile` (the export menu, a picture's
    "Download" on React Native), `pickFile` (the image upload on the web), `DropZone` (the
    import page), `PasteArea` (Smart Paste), `bytesToUri` (pictures from
    bytes). On React Native they do what the app registered with
    `setFileServices`; the seams (`onDownload`, `pickTextFile`, `pickImage`,
    `downloadImage`) still win when passed.
- **Shared components that were pairs before that** (keep them single):
  `common/PanelParts.tsx` (`PanelBar`: Back, title, subtitle, Close;
  `PanelScreen`: a bar over the scrolling body) under `PanelFrame` and
  `aiwizard/WizardStack.tsx` (the web stacks a sliding layer per screen, the
  list staying mounted; React Native shows one screen under one bar: a
  `UI_PLATFORM` branch); `common/MenuSelect.tsx` (through
  `common/ChipSelect as='menu'`: the contract's `Select` with the test id
  and accessible name on its trigger and a test id / `disabled` / `title` on
  each option; a box carries the test id on React Native);
  `catalog/parts.tsx` `CatalogButton` (over the contract's `Pressable`;
  it stops the press from reaching a pressed row around it; `hitSlop` is
  the contract's).
  `tests/panel-markup.test.tsx` holds the web markup of the panel chrome
  element by element (a snapshot taken from the markup the Playwright suite
  ran against), `tests/shared-leaves.test.tsx` that of `CatalogButton` and
  the field surface: a failure there is a change the e2e suite may see.
- **Each platform keeps what its old library had** (owner's ruling: a merge
  never removes behaviour). The web keeps the old web library's elements,
  test ids, `data-*` and `title` attributes (the Playwright suite reads
  them); React Native keeps the old RN library's layouts (chips, stacked
  full-width buttons, inline confirms), sizes and wording. Where they differ
  inside one component: a `UI_PLATFORM === 'web' ? … : …` branch (static
  class strings), `byPlatform(web, native)` for an English default
  (`src/texts/platform.ts`), or a pair. A whole component for one platform
  only goes to `src/native/` or `src/web/` (none today).
- **Areas** (`src/<area>/`): `common` (IconButton, PanelFrame, ChipSelect,
  AI notices, paywall seam), `toolbar`, `search` (find/replace + providers),
  `panels` (comments, snapshots, revisions), `setup` (title page, page setup,
  locking, project style), `aitext`, `aiscene`, `aiwizard`, `images`
  (sheets, storyboards, production images), `catalog` (EditorSidebar,
  EntityDetailView), `beats`. Props follow the old web names (`onClick`,
  `testId`); what only one platform can do is an optional prop (seam) the
  app passes: `pickImage`, `loadLooks`, `readClipboard`, `onCopy`,
  `onDownload`, `pickTextFile`, `onPrintItem`, `confirm`. Without
  `onDownload` / `pickTextFile` a React Native app's `setFileServices`
  registration is used.
- The web Playwright suite (`screenwriter_app/e2e`) reads the `data-testid`
  and `data-*` attributes these components render, and `SearchLocator`
  queries some of them. Keep them when editing.
- **Host services come through `ScreenwriterUiProvider`** (`src/host.tsx`):
  `texts` (English defaults in `src/texts.ts`, the app maps its i18n onto
  them), `icons` (names in `src/icons.tsx`, defaults from the contract),
  `href`/`navigate`, and `notify` (shaped like `getInfoService().show`).
  Domain actions are ordinary props (`onDelete`, `onSave`).
- Components read `useTexts()`, `useIcon()`/`<Icon>`, `useNavigation()` and
  `useNotify()`; never hard-code a user-facing string.
- Device differences branch on `UI_PLATFORM` or a capability from
  `@sudobility/ui/components` in the same file. A piece that cannot be
  written once would be a platform pair under `src/platform/`; today only
  `SearchLocator` is.
- Colours are the theme's tokens, light and dark, on both platforms:
  semantic classes (`text-foreground`, `text-muted-foreground`, `bg-muted`,
  `bg-card`, `border-border`, `text-primary`, `text-destructive`,
  `bg-warning`, `text-success`, `text-info`, …) or component
  `variant`/`color` props. No palette class (`bg-violet-700`) and no colour
  value (`#6b7280`) anywhere in `src`; `tests/web-parity.test.tsx` fails on
  one. Drawings use the same tokens: `stroke-*` / `fill-*` classes on the web,
  and on React Native `currentColor` of a text colour class (the tension
  chart, the beat board's arrows). Surfaces follow
  the convention of `@sudobility/components`: a selected / on state is the
  accent pair (`bg-accent` with `text-accent-foreground` on its label: the
  sidebar's selected rows, dual dialogue's on state); a hovered or pressed
  one is muted (`hover:bg-muted`, `active:bg-muted`; `hover:bg-foreground/10`
  on a surface that is itself muted), so a selected row is told apart from
  a hovered one, the same on both platforms. The toggles and chips that the
  old libraries drew filled keep the filled look (`bg-primary` /
  `bg-foreground` with the matching foreground). A warning is `warning`
  (the omit toggle's on state, the fix-formatting count, the notices),
  never `primary`. `tests/web-parity.test.tsx` checks the pairing. The one literal
  is `ON_REVISION_COLOR` (`panels/RevisionsPanel.tsx`): white text on a
  revision set's own colour, which is document data, not a theme colour.
- Source lives in `src/<area>/` folders (each with an `index.ts` barrel),
  re-exported from `src/index.ts`. Each area keeps its text groups in
  `src/texts/<area>.ts` (flat groups; `src/texts.ts` merges them). Tests live
  in `tests/<area>*.test.tsx` and render through `tests/render.tsx`'s
  `renderWithHost`; `tests/memory-host.ts` is an in-memory `ScriptEditorHost`
  over a real `writing_core` document. `tests/*-native*.test.tsx` run the
  React Native branches (`UI_PLATFORM` mocked, over the web side of the
  contract); `tests/menu-select-stub.tsx` is a
  native `select` standing in for `MenuSelect` (Radix cannot open in jsdom).
- Build is plain `tsc`; styling is Tailwind class names the host compiles
  (web apps scan `dist`, React Native apps scan `src` through the
  `react-native` export condition).
- Before a release, test against sibling working trees with
  `~/projects/ui/scripts/dev-sync.sh . ../<app>`. Never copy a dev-sync
  script into this repo.

  bun run test:unit # vitest (never `bun test`)
  bun run verify
