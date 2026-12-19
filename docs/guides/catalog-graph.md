# Navigation graph page

`basekit-catalog-codegen graph` turns a [`catalog.yaml`](catalog.md) into a single HTML file. The
file contains its own CSS, JavaScript and catalog data. You can open it offline.

## Layouts

The graph has a box for each screen and for each top-level component with navigation events.
Use the buttons above the graph to switch layouts.

| Layout | What it shows |
| --- | --- |
| **Map** | Screen names and a minimal set of connections. It keeps shortest paths from the entry screen and connects separate flows wherever the catalog links them. **All edges** reveals the other events, including return paths and self-links. |
| **Balanced** | Every event row, with crowded layers split across columns to fit the window. |
| **Layers** | Every event row, with one column per tap distance from the entry screen (route `/`). |

Graphs with 12 or more boxes open in Map. Smaller graphs open in Layers. To choose a layout
in a link, use `?layout=map`, `?layout=balanced` or `?layout=layers` before any fragment.
For example, `catalog.html?layout=balanced#focus=Room` opens Room and returns to Balanced on reset.
Resizing the window refits the graph and recalculates column splits in Map and Balanced.

## Reading the graph

- **Events.** Balanced and Layers list the navigation events declared by a screen and its embedded
  components (`RoomItem` · `onItemTapped() → Room`). Each event has an edge to its destination.
  - Solid lines represent actions.
  - Dashed lines represent mutations (one-argument functions with `@NavigateTo`).
  - Purple dash-dot lines represent redirects (`redirects_to`) that happen without a tap.
  - A component that no navigator reaches has a dashed box and dotted lines.
    A `hosted: true` component has its own navigator, so its box and lines look like a screen's.
- **Focus view.** Click a box, event or stub to see all events involving that screen in any layout.
  The left column summarizes each source and keeps a line for each incoming event. **Source events**
  expands the summaries into individual rows. The middle box lists every outgoing event, and the
  right column shows the destinations.

  Click a source or destination to focus on it. **Reset view** (or Esc) restores the previous
  position unless the window changed size. Each focus adds `#focus=Name` to the URL, so you can
  share a direct link or use the browser's back button to retrace your steps.
- **Screen details.** Click **Details** or the focused box to see the screen's route, route args,
  args, response, redirects, full state, actions, mutations and bindings, lists, children and identity.

  Each `→ Screen` chip opens that screen. Rows and children expand in place. Every entry links to
  where it is declared.

**Busy screens.** In Balanced and Layers, graphs with 12 or more boxes show an incoming count
(`← 21`) on screens opened by at least six events. Hover over a short `→ Name` stub or its event
row to trace that connection. **All edges** draws every line in full. Hovering a box highlights
its connections only when fewer than six are visible. Other boxes stay at normal brightness.

Pan by dragging or scrolling. Zoom with pinch, Ctrl/⌘ + scroll, or a mouse wheel. **Fit** shows the
whole graph. `/` focuses the search box; Enter focuses the first match. Opening the page with
`#screen=Home` shows that screen's details.

## From the code

With the catalog plugin applied, `assemble` writes `build/generated/basekit-catalog/catalog.html`
next to `catalog.yaml`. `./gradlew generateBasekitCatalogGraph` writes only the page.

```kotlin
basekitCatalogCodegen {
    graphCatalog.set(file("docs/catalog.yaml"))                   // default: the catalog from the code
    sourceLink.set("https://github.com/acme/app/blob/main/{path}#L{line}") // default: IntelliJ
}
```

The same settings as properties: `-Pbasekit.catalog.graphInput=docs/catalog.yaml` and
`-Pbasekit.catalog.sourceLink=…`.

## From a YAML file

```
basekit-catalog-codegen graph --catalog catalog.yaml --out catalog.html \
    [--sources catalog.sources.yaml] [--source-root DIR] [--source-link TEMPLATE] [--title TEXT]
```

`--sources` defaults to the `catalog.sources.yaml` beside the catalog. Without one, for example for a
hand-written catalog, the page has no source links. Keys the tool doesn't know are ignored and listed
as warnings, so a schema addition that isn't drawn is visible.

## Source links

basekit-catalog-ksp writes `catalog.sources.yaml` next to `catalog.yaml`. For each catalog entry it
records the file and line of the declaration:

```yaml
root: "/Users/me/app"
sources:
  "Home": "core/src/commonMain/kotlin/com/example/IHomeViewModel.kt:27"
  "Home.state.title": "core/src/commonMain/kotlin/com/example/IHomeViewModel.kt:31"
  "Home.actions.onRefresh": "core/src/commonMain/kotlin/com/example/IHomeViewModel.kt:45"
  "types.PickResult": "core/src/commonMain/kotlin/com/example/PickResult.kt:3"
```

- **Keys** follow the catalog: `<Name>`, `<Name>.navigation.args.<arg>`, `<Name>.state.<field>`,
  `<Name>.identity`, `<Name>.actions.<name>`, `<Name>.mutations.<name>`, `<Name>.lists.<name>`,
  `<Name>.children.<name>`, `types.<Type>`.
- **Paths** are relative to `root`, the root project, which the plugin passes to KSP as
  `basekit.catalog.sourceRoot`.
- **The file is machine-specific.** It is build output; keep it out of version control.

A link template may use `{path}` (as recorded), `{absolutePath}` (`root` + path, or `--source-root`
+ path) and `{line}`:

| Opens in                  | Template                                                  |
| ------------------------- | --------------------------------------------------------- |
| IntelliJ / Android Studio | `idea://open?file={absolutePath}&line={line}` (default)   |
| VS Code                   | `vscode://file{absolutePath}:{line}`                      |
| GitHub                    | `https://github.com/<org>/<repo>/blob/<ref>/{path}#L{line}` |
