# Changelog

All notable changes to basekit are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project adheres to
[Semantic Versioning](https://semver.org/) (pre-1.0: minor versions may break API).

## [0.9.2] — 2026-12-19

- Catalog graph: add Map, Balanced and Layers layouts with automatic reflow on resize.
  Map preserves shortest paths from the entry screen and connects separate flows.
- Use gentler hover highlighting and compact incoming source summaries in focus view,
  with a Source events toggle to expand every incoming event.

## [0.9.1] — 2026-11-24

- Swift: `BasekitNavigationPostHog` depends on `posthog-ios` `from: "3.98.1"` (3.98.1 up to, not
  including, 4.0.0) instead of exactly 3.91.0.

## [0.9.0] — 2026-11-14

- Observation: an action observer (`observingActions`, or the router's `actionObserver` alone) now
  reaches a destination's child and row view models, so their actions are reported too. Before, only
  the destination's own actions were. `viewModelObserver()` returns the action observer instead of
  null; its bindings still report nothing.
- Swift: the `Observing{Spec}` and `Observing{X}Navigator` decorators, `observing` and
  `observingActions` are hidden from Objective-C, which drops their bridges from the framework. The
  `GeneratedViewModelFactories` members are hidden from the header too, though Kotlin/Native still
  bridges an exported protocol's members, and the interface itself stays exported: a hidden interface
  requires every implementation, kotlin-inject's generated component included, to be hidden. Swift builds view models through the new `BasekitAppleViewModels.shared`
  (`make{Destination}(…)`, and `make{Component}(…)` for a `@HostedComponent`) and decorates them with
  `basekitObserving(observer:)`. Swift can no longer implement `GeneratedViewModelFactories`;
  implement it in Kotlin and pass it to Swift.
- Codegen options, as KSP arguments or `basekitViewModel { … }` in Gradle:
  `basekit.viewmodel.swiftui`, `kvo`, `androidView` and `reactHooks` switch their bindings off
  (`compose` stays opt-in), and `@ViewModelBindings(ViewModelBinding.KVO, …)` switches one back on for a
  spec with its rows and children. `basekit.viewmodel.stateDiff=false` leaves the changed property
  names out of the decorators (`StateChanged.changedProperties` is now nullable), and
  `basekit.viewmodel.failureForwarding=false` leaves out their `ViewModelFailureHandler`: bindings find
  the handler under the decorators either way.
- Navigation: each host navigator maps a source to its `NavigationEdge` through one shared
  `{Target}Source.navigationEdge` per target, instead of repeating the target's whole table.

## [0.8.7] — 2026-11-01

- deltalist 0.4.10: SwiftUI rows keep their child view models while hidden (another tab, a pushed
  screen) instead of rebuilding them on every show, and a delta no longer builds every row.
- Build: `-Platenighthack.mavenLocal=true` opts a build into resolving com.latenighthack artifacts
  from Maven Local. Off by default; release builds never set it.

## [0.8.6] — 2026-10-30

- Gradle plugins: `collectBasekitAppleSwift` runs only the Apple main KSP passes, not every KSP task
  in the module. Before, it also ran the JVM, Android, JS and test passes, and Kotlin 2.4's Swift
  Export pass, each of which compiles the upstream modules for its own target.
- Gradle plugins: `collectBasekitAppleSwift` runs only the Apple target being built. From an Xcode
  build phase it reads `SDK_NAME` and `ARCHS`; `-Pbasekit.appleTargets=iosArm64[,…]` names the targets
  and takes precedence. With neither it runs every Apple target's main pass. It fails when the
  requested targets are not declared in the module.
- Gradle plugins: `collectBasekitAppleSwift` no longer runs `verifyBasekitAppleSwiftIsUniversal`.
  Run the verify task in CI; it runs every Apple main pass and checks only their output.
  `verifyBasekitViewModelSwiftIsUniversal` remains as an alias.
- Gradle plugins: the per-target KSP passes are found from the Kotlin compilations, not by
  task-name prefix.

## [0.8.4] — 2026-10-29

- Web navigation: browser forward reopens the entries browser back closed, instead of being undone.
  `BasekitBrowserHistory` keeps each entry back closes, and forward pushes a new entry with the same
  route, args, edge, context and decision, with a new id, owner and view model. This works for
  entries without a `@Route`. Back still answers responders with null; a reopened responding
  destination gets a responder that discards its result, as a deep link does. Pushing an entry after
  back drops the entries forward could reopen, and forward to entries the router closed itself is
  still undone. The generated router has a new `reopen(entries)` for this.
- Web navigation: browser back over a responding entry with another entry under it no longer pushes
  and pops a stray history entry, which dropped the browser's forward entries.

## [0.8.3] — 2026-10-28

Requires deltalist 0.4.8. There is no 0.8.2.

- Navigation: a screen can have one address for each way it opens. A `@RouteArg` can be a `String?`,
  and each `@Route` template (the path and each alias) gets its own args factory. A factory binds the
  route args its template captures and sets a `String?` one it doesn't capture to null. Every template
  must still capture each non-null `@RouteArg`, but aliases no longer need to capture the same
  parameters as the path.

  ```kotlin
  @Route("/burners", aliases = ["/burners/{burnerSessionId}"])
  class Args : NavigatorArgs() {
      @RouteArg var burnerSessionId: String? by storedProperty()
  }
  ```

  The catalog's `route_aliases` and `route_args` follow the same rule.
- Navigation: a query capture can be optional, written `key={name?}`. The template also matches a URL
  without the key, and the `String?` argument is null. Only a query capture can be optional. Optional
  captures don't make a template more specific, and they aren't part of the shape the build compares,
  so `/burners` and `/burners?burner={id?}` on two destinations are reported as the same shape.
- Navigation: `Route.match` and `RouteTable.match` decode each path segment after splitting the path at
  `/` (`%XX` is an escaped byte; `+` stays a `+`), so a path capture can hold an escaped `/`, `?` or
  `#`. Pass the address as it appears in a URL. A path that was decoded before it was passed in is
  decoded again, which changes only a value holding a `%` followed by two hex digits. A literal
  segment is compared with the decoded segment.
- Navigation: `Route.address(values)` builds a template's address from capture values, escaping each
  as `encodeURIComponent` does. It is null when a path or required query capture has no value, and
  leaves out an optional query capture without one.
- Navigation: a `@Route` capture that is not a `@RouteArg` of its `Args` is a build error. The route
  table dropped its value, and the web router read it from `Args` to build the address.
- Navigation (web): an entry's address comes from the template requiring the most captures whose
  required captures all have a value in its args; the path comes before an alias requiring as many.
  An entry no template fits has no address and keeps the current one, as one without a `@Route` does.
  A `String?` route arg that was never set counts as having no value, so `Args()` built without it
  still gets an address.
- Navigation (web): `BasekitWebAddresses` (Kotlin only) holds what the web router matches and builds
  addresses with. `BasekitWebAddresses.routes` is the `RouteTable` that `open`, `root` and
  `BasekitBrowserHistory` match against; it holds `GeneratedRoutes`, and an app can register addresses
  in it that its `@Route`s don't declare. `BasekitWebAddresses.url` is an optional function that gives
  a route its address before its `@Route` templates do. The web router no longer decodes an address's
  path before matching it; `Route` does.

## [0.8.1] — 2026-10-27

Requires deltalist 0.4.8.

- ViewModel (web): each generated `{Vm}ReactHook.kt` is now a `ReactDescriptor`. It holds what
  differs per view model as compiled lambdas: State reads, actions and mutators as function
  references, lists, and children. The runtime's `useReactViewModel` does the rest: the shared
  binding, the external-store reads, the action functions, the row handles and the result object.
  - Lists with the same row types share one `ReactRows`.
  - Enum mutators look their value up with `reactEnumValue`.
  - The generated files have no top-level properties, so Kotlin/JS adds no initialization check to
    each function in them.
  - The hooks behave as before. The JavaScript they return, `basekit-react.js` and
    `basekit-react.d.ts` are unchanged.
  - In the demo, minified, the hooks are 51% smaller (26.2 KB to 12.9 KB for ten view models).
    `basekit-viewmodel` grows by 5.9 KB, once.
- Breaking (navigation): the generated host-navigation types no longer start with `Apple`. The
  Swift, Compose and web routers all use them.

  | 0.8.0 | Now |
  |---|---|
  | `AppleNavigationHost` | `BasekitNavigationHost` |
  | `AppleNavigationEdge` | `NavigationEdge` |
  | `AppleCloseNavigator` | `HostCloseNavigator` |
  | `Apple<X>Navigator` | `Host<X>Navigator` |

  The host keeps a `Basekit` prefix because the generated Swift is compiled into the app's module, where
  an app type of the same name, such as a `NavigationHost` view, would hide it. Code that names these
  types, in Kotlin or Swift, must use the new names. No aliases are generated. Names
  that are only for Apple keep the prefix: `BasekitAppleNavigation.swift` and the
  `collectBasekitAppleSwift` tasks.

## [0.8.0] — 2026-10-27

Requires deltalist 0.4.8.

- Fakes: a new slice, `basekit-fake-annotations`, `basekit-fake` and `basekit-fake-ksp`, with the
  plugin `com.latenighthack.basekit.fakes`. With `-Pbasekit.fakes=true` the processor writes a fake of
  every `@ViewModelSpec`: generated State, list rows and children, bound mutators, and actions that open
  the fakes of their `@NavigateTo` targets with fake Args. A fake replaces the spec's
  `@ViewModelInject` implementation in `GeneratedViewModelFactories`, `GeneratedViewModelModule` and the
  TUI component, so the generated routers show fakes with no app change. The data is set with
  annotations (`@FakeText`, `@FakeNumber`, `@FakeList`, `@FakeRows`, `@FakeNull`, `@FakeCase`,
  `@FakeDefaults`, `@FakeResponds`), `@FakeProvider` functions, property names, named data sets
  (`empty`, `typical`, `large`) and a seed. `FakeNavigator`, `FakeArgs`, `FakeViewModels` and
  `walkFakeGraph` run the fakes without a UI. See `docs/guides/fakes.md`.
- Fakes: the fake of a destination with `@RedirectsTo` redirects to its first target when its `state`
  is collected, with the target's fake Args and the redirect's `<X>Source`, so a fake build gets past a
  splash or gate screen. `@FakeRedirect(target, dataSet)` picks another target, or the destination itself
  to stay. The `@Inject` constructor passes the navigator on for redirect targets, and `FakeNavigator`
  (and so `walkFakeGraph`) replaces the redirecting screen with its target instead of adding one.
- Fakes: a list no annotation sizes gets one row (`FakeConfig.listMin` and `listMax` are now 1), so
  shown-or-hidden sections and nested lists no longer repeat. `large` gives 10 rows and `empty` none.
  `basekitFakes { listMin; listMax }` (or `-Pbasekit.fakes.listMin` / `listMax`) writes another default
  into the generated fakes.
- Fakes: `@FakePlaceholder(type)` on a `@ViewModelList` names the row its implementation inserts with
  `ifEmpty`. Fakes never choose it among the other rows, and show it alone when the list comes out empty.
- Catalog: lists and State fields take a `fake:` key, which `basekit-catalog-codegen` writes as fake
  annotations (`@FakeList`, `@FakeRows`, `@FakePlaceholder`, `@FakeText`, `@FakeNumber`, `@FakeNull`,
  `@FakeCase`, `@FakeValue`) and `basekit-catalog-ksp` writes back. A State field with one is written
  as `name: { type: …, fake: { … } }`.
- ViewModel: an implementation marked `@GeneratedFake` replaces the other implementation of its spec
  in `GeneratedViewModelFactories` and `GeneratedViewModelModule`, without a collision warning.
- TUI: the component reads `@Assisted` parameters from the `@Inject` constructor when there is one.
- Navigation (web): with `basekit.viewmodel.react=true`, the JS pass generates the web router,
  `BasekitReactNavigation.kt`. It is the Compose `BasekitNavigationRouter` in Kotlin/JS, with the same
  routes, policy, handlers, child routers and observers, and it implements `AppleNavigationHost` for
  the generated navigators. `BasekitWebRouter` (`router.web`) exports it to JavaScript with
  `subscribe`/`getSnapshot` for `useSyncExternalStore`, `open(url)`, `root(url)`, `back`, `dismiss`
  and `register`. `BasekitBrowserHistory` mirrors the path in `window.history`, at each entry's
  `@Route` address. `createBasekitNavigationRouter(policy)` builds a router from JavaScript.
- ViewModel (web): with the same option, `BasekitDestinationModels.kt` gives `basekitViewModel(entry,
  host, factories)`, `basekitWebDestinations(factories)` and the React `BasekitNavigationStack` and
  `useBasekitNavigation`. The typed React package adds `BasekitDestination`, whose `kind` narrows
  `ref` to the destination's `{Spec}Ref`, and `BasekitNavigationStackProps`.
- Build: the navigation plugin adds its processor to the `js` target. It generates nothing new there
  unless `basekit.viewmodel.react` is set.
- Breaking (navigation): `RouteTable.match` opens the most specific matching template, whatever the
  registration order. At the first path segment where two templates differ, a literal wins over a
  parameter, so `/agents/add` opens its own destination rather than `/agents/{agentId}` with the id
  `add`; with the same path shape, more query captures win as before. Previously a literal won only
  when registered first, and `GeneratedRoutes` registered in the order KSP read the source files,
  the file system's directory order, so which screen opened depended on the machine that built the
  app. An app that sorted `GeneratedRoutes.kt` to work around this can drop that step.
- Navigation: `@Route` templates that can match one address with neither more specific are a build
  error: two of the same shape (`/agents/{agentId}` and `/agents/{id}`), and two whose paths cross,
  each literal where the other has a parameter (`/teams/new/{section}` and
  `/teams/{teamId}/settings`). Templates on one path capturing different query keys stay allowed; a
  URL with both keys opens the destination first by name.
- Navigation, ViewModel: the processors read destinations, hosted components, view models and
  `@ViewModelInject` implementations sorted by qualified name instead of in file order, so every
  machine generates the same code. The order of entries in generated enums and registrations may
  change once; the `GeneratedViewModelModule` package no longer depends on which implementation KSP
  read first.
- Internal: the Compose and web routers render from one body, `KotlinRouterRenderer.kt`; the Compose
  output is unchanged.

## [0.7.0] — 2026-10-23

Requires deltalist 0.4.8.

- ViewModel: an optional `ViewModelObserver` receives actions and mutators (started, completed,
  failed, cancelled, with duration and operation id), state and list collection (attached, attempts,
  first emission, completion, failure, cancellation, detached), state emissions with the generated
  property names that changed, flat and sectioned list deltas with apply duration and failure, and
  paging. Install it with the generated `observing(observer)`, `router.viewModelObserver`,
  `{Spec}Host(observer = …)`, `Observable{Spec}(_:observer:)` / `Kvo{Spec}(_:observer:)`, or
  `reactReference(observer)`. Children and rows report to the same observer. Without one, bindings run
  as before. See `docs/guides/observation.md`.
- ViewModel: `observedWork(name) { … }` reports a block as an operation under the running action.
- ViewModel: a throw from a `ViewModelActionObserver` is now discarded instead of failing the action.
- ViewModel: the processor generates `Observing{Spec}` on every pass, so a spec declared in a platform
  source set also has one.
- Navigation: a `NavigationObserver` that also implements `NavigationPresentationObserver` receives
  `Presented` and `Dismissed` for what the generated routers actually show, apart from the
  `NavigatedTo` / `Closed` requests.
- Build: `-PdeltalistCompositePath=…` selects the checkout `-PdeltalistComposite=true` includes.

## [0.6.2] — 2026-10-22

- Breaking (navigation metrics): `PostHogMetricsCollector` sends nothing named `basekit`. Events
  `basekit action invoked`, `basekit navigation closed` and `basekit navigation responded` are now
  `action_invoked`, `navigation_closed` and `navigation_responded` (`$screen` is unchanged). The
  properties `basekit_viewmodel`, `basekit_action`, `basekit_screen`, `basekit_navigation_operation`
  and `basekit_source` are now `view_model`, `action`, `screen`, `navigation_operation` and `source`.
  Static properties and providers can no longer set exactly those names or `$screen_name`; other
  names, including `basekit_…` ones, now pass through. Update PostHog insights, actions and cohorts
  that use the old names, or map them back with `eventName`.
- Navigation: the generated `BasekitNavigationRouter` takes a `NavigationObserver` and a
  `ViewModelActionObserver`, `NoOp` by default. Swift:
  `BasekitNavigationRouter(policy:navigationObserver:actionObserver:)`, with both new parameters
  defaulted. Kotlin: a new `BasekitNavigationRouter(policy, navigationObserver, actionObserver)`
  constructor; `BasekitNavigationRouter()`, `(policy)` and `{ request -> … }` are unchanged. Routers
  made by `host(for:)` / `host(entry)` and the `parent` initializer use their parent's observers. The
  `actionObserver` exists when basekit-viewmodel is on the classpath.
- `basekitViewModel` and `BasekitDestinationView` (Swift and Compose) wrap each destination's
  `Apple<X>Navigator` in `Observing<X>Navigator` reporting to the router's `navigationObserver`, and its
  view model in `Observing<Spec>` reporting to the router's `actionObserver`. With `NoOp` observers the
  view model is the factory's own instance, as before.
- The router reports the screens no navigator reports: `didShow(entry)` reports a root or other
  entry without an edge the first time it shows (`BasekitDestinationView`, the stack hosts and
  `BasekitNavigationControllerHost` call it), `open` reports a deep link before presenting it, and
  `reconcilePath` (Back, swipes), the sheet and cover bindings, `updateSheet` /
  `updateFullScreenCover` and `finish` / `dismiss(entryID)` report each entry they remove as `Closed`.
  A navigator's own `navigateTo…` and `close` are not reported again. The generated
  `HostNavigationEvents` builds these events from a `NavigationScreen`.

## Next

- Android: a nullable navigation argument (`String?`, `ByteArray?`, `Int?`, `Boolean?`) set to null
  reads back null. Before, `String?` and `ByteArray?` threw a `NullPointerException`, and `Int?` and
  `Boolean?` read back `0` and `false`.
- Android: reading a navigation argument that was never set fails with "Navigation argument … was
  never set", as on Apple, JVM and JS. Before, an unset `Int` or `Boolean` read back `0` or `false`,
  and an unset `String` or `ByteArray` threw a `NullPointerException`.
- Navigation: a route sets every argument of its `Args`. An argument it does not capture is set to
  `false` for a `Boolean` and `null` for a nullable type. Before, the route left those arguments
  unset, so opening the destination from its address crashed on Apple when it read one, and read
  `false` on Android. Any other argument the route does not capture is now a build error.
- Compose: a generated binding of a view model with a `@ViewModelIdentity` has `basekitIdentity`, as
  the Swift wrappers do. A list slot can tell which item each row is, for example to map a pager page
  back to its ID.

- React: the generated hooks read state and lists with `useSyncExternalStore` (React 18 or later),
  from one store per view model instance shared by every component bound to it. Collection starts on
  `Dispatchers.Unconfined` during the first render, so when `state` emits on subscription (a
  `StateFlow`, or a `combine` of them) the first render shows that state, not `initialState`, and a
  list whose source emits on subscription has its rows in the first render. Before, the first render
  always showed `initialState` and no rows, and real values arrived with a second render one task
  later. StrictMode's unmount and remount reuse one collection. When no component is mounted, the
  collection stops after `ReactFlowStore.defaultGraceMillis` (1000 ms), which also stops a
  collection started by a render React discards. A remount no longer resets to `initialState`; it
  starts from the last state shown.
- React: the object a hook returns keeps its identity while the state, each list's revision and each
  child's object are unchanged, and action and mutator functions keep theirs for the view model's
  lifetime. Converted lists and adapter values are reused while their Kotlin value is the same
  instance. Before, every render built a new object and new functions.
- React: in-flight actions are cancelled when the state collection stops, that is one grace period
  after the last component unmounts, not at each unmount. An action called while no component is
  mounted runs instead of rejecting.
- React: the `basekit.viewmodel.reactEnumNames` KSP option spells enum entries in the bindings:
  `name` (default, unchanged) or `lowerCamel` (`SIGNED_IN` is `signedIn`). `@ReactEnumName("…")` on
  an entry overrides it. The TypeScript union, state values, mutator arguments and sectioned-list
  enum headers all use the spelling; a mutator maps it back with a generated `when`, and an unknown
  string throws `IllegalArgumentException`. Two entries with one spelling fail the build. Swift and
  Compose keep the Kotlin names.
- React: the `.d.ts` types `ViewModelList.keyAt(index)` and the `id` on rows whose key comes from
  `State.id`.
- Breaking (Kotlin/JS runtime): `bindFlow` and `ReactActionScope` are removed; the generated hooks
  no longer use them. `ReactViewModelBinding`, `ReactBindingCache` and `ReactConversion` replace them.
- Requires deltalist 0.4.7, whose React hooks and new `ReactFlowStore`, `ReactDeltaListStore` and
  `ReactSectionedDeltaListStore` work the same way.

- Navigation: route templates capture query parameters. Before, `RouteTable` dropped the query before
  matching, so an address such as `/requests?request=r1` could not open a destination. Each
  `key={name}` part after `?` in a `@Route` template (or alias) binds the URL's `key` parameter to the
  `@RouteArg` named `name`; for example, `@Route("/requests?request={requestId}")`. The value is
  form-decoded. The template matches only when every captured key has a non-empty value, and
  query parameters it does not name are ignored. When several templates match, the one capturing
  more query parameters wins over registration order, so `/requests` and
  `/requests?task={taskId}` open different destinations. Path-only tables resolve as before. A query
  part that is not `key={name}`, a name captured twice, or a `@RouteArg` its route does not capture is
  now a build error. The last one was a crash at match time before.

- Generated navigation: sheets stack. The generated `BasekitNavigationRouter` (Swift and Compose) now
  makes a router of its own for every entry it presents other than by push: a sheet, a full-screen
  cover or a custom presentation. `router.host(for: entry)` (Compose: `router.host(entry)`) returns the
  router an entry's navigator reports to. For a presented entry that is the router made for it, so a
  sheet that opens another sheet presents it over itself instead of replacing itself. That router
  uses the presenter's policy, and the presenter's platform presenter and dismisser as they are when
  it uses them, so which presentation to use is still the app's choice. A router made with
  `BasekitNavigationRouter(parent:)` that has no platform presenter or dismisser of its own also uses
  its parent's. A presented entry that leaves takes everything presented over it, and the responders
  of those entries answer `null`; this includes a lower router presenting a new sheet in its one
  sheet slot. Once a presented entry has gone, its router presents nothing more: whatever the
  entry's view model still opens is dropped, and a responding destination answers `null`.
  `host(for:)` searches the routers below it, so a platform presenter that holds the root router can
  find the router for a custom entry presented deep in the stack.
- Breaking: `BasekitNavigationStackHost`'s `root` and `destination` closures also get the router the
  entry reports to: `{ entry, host, namespace in … }` on Apple and `{ entry, host -> … }` in Compose.
  Build the entry's view model with that `host`. The stack host shows each sheet and cover as a stack
  of its own, for the router made for it, so the sheets it opens stack. In Compose, a presented stack
  takes the size of its entries' content, so the default dialog keeps the size of what it shows.

- A throw from a view model's `state` or one of its `@ViewModelList` flows no longer crashes the
  app. On iOS it aborted the process inside SKIE's collector, before any Swift code ran; on Android
  and Compose it crashed the Activity or the composition. Every generated binding (Observable and Kvo
  wrappers, the Apple list bindings and binders, Compose `bind{Vm}` and its rows, the React hook and
  its lists, `BaseActivity` and the RecyclerView helpers) now collects `boundState` and `boundList`.
  These catch the throw in Kotlin and keep the last state and rows on screen. Cancellation still
  propagates. The throw goes to the implementation's new `ViewModelFailureHandler`: `onStateFailed`
  gets the error and the last state and returns the flow to continue with (an error state, nothing,
  or `state` to retry), and `onListFailed` gets the error and the list's name. Without a handler, it
  goes to `ViewModelFailures.unhandled`, which apps set at startup and which prints by default. The
  Apple pass emits `{Vm}BoundLists.kt` with one typed `bound{List}()` extension per list for the Swift
  wrappers. The generated `Observing{Vm}` forwards the handler. A `@ViewModelSpec` that extends
  `ViewModelFailureHandler` is a build error.
- Breaking: the deprecated `onError` property on generated `Observable{Vm}` wrappers is removed. It
  was never called; failures now go to the view model's handler or `ViewModelFailures.unhandled`.

- Apple navigation: `BasekitNavigationControllerHost` shows whatever path the router holds. Before, it
  only followed changes in the path's length, so a path that replaced its top entry kept showing the
  old screen. A path that adds one entry pushes it; one that drops entries from the top pops back to
  the screen that stays; any other change pushes or pops to its top screen and then sets the screens
  under it without animation, since UIKit's animated stack change misplaces screens after a transition
  that ended early. Screens that stay keep their controllers instead of being rebuilt, and a change
  during a transition waits for it, then shows the router's path as it is by then.
- Navigation args on JVM, Apple and JS: a nullable argument set to `null` reads back `null` instead of
  crashing, and reading an argument that was never set fails naming it.
- Sectioned lists bind on every platform. `@ViewModelList(rows...)` accepts a
  `SectionedDeltaList<Header, Row>` or `Flow<SectionedDelta<Header, Row>>` whose header is an enum or a
  sealed type. UIKit gets `bind<List>(_:cellProvider:headerProvider:)` on the Kvo wrapper over
  `SectionedDeltaCollectionDataSource`, with typed rows and a header enum spelled as in Kotlin;
  Compose gets a header slot over the new `DeltaSections`; React gets `SectionedViewModelList` with
  string-union (enum) or `kind`-union (sealed) headers. SwiftUI and the RecyclerView helpers stay flat.
  The catalog code generator declares a sectioned list's rows with `@ViewModelList`.
- Requires deltalist 0.4.2.
- Compose `DeltaRows` and `DeltaSections` never read a lazily mapped row (`lazyMap`, `lazyMapItems`)
  to compute its key: those rows are keyed by position IDs that follow inserts, removes and moves
  (`SectionedStableIds`) and are regenerated on a reload. Lists that hold their rows keep identity or
  object keys. A row renders the cached row from deltalist's `rememberItem`, keeps its `remember`
  state while that object stays the same, and resets it when an `Update` rebuilds the row. Before, every key read built
  a new row, so rows without `@ViewModelIdentity` lost their state on every change.
- Apple navigation: `AppleCloseNavigator(ownerId:host:)` is generated beside the other Apple
  navigators; `onCloseRoot` and `BasekitNavigationControllerHost`'s animator and interaction providers
  are `@MainActor`; `BasekitNavigationRouter(parent:)` forwards closing its root to the router that
  presented it.
- `basekitViewModel(for:host:factories:)` builds a destination's `Observable{Spec}` from a navigation
  entry as a `BasekitDestinationModel`, with the navigator under `entry.ownerID`. It does not throw:
  a destination without a `@ViewModelInject` implementation (or whose implementation takes an
  `@Assisted` parameter an entry cannot supply) fails the build, naming the destination and where it
  is declared, and an entry built by hand for a responding destination without a responder stops at
  a `preconditionFailure`. `BasekitDestinationModelError` is removed.
- `BasekitDestinationView(for:host:factories:content:)` builds a destination's model once per view
  identity, observes it while shown, and hands it to `content`. It makes no presentation decisions.
- `BasekitNavigationRouter.open` (and `open(args:)`, `open(match:)`) gives a responding destination
  opened without a responder, as from a deep link, a responder that discards its result; the
  destination responds and closes as when a navigator opens it.
- `Observable{Vm}` gets the UIKit list binders `Kvo{Vm}` has: `bind<List>(_:cellProvider:)` over
  `DeltaCollectionDataSource` for flat lists and `bind<List>(_:cellProvider:headerProvider:)` over
  `SectionedDeltaCollectionDataSource` for sectioned ones, with `Observable{Row}` rows, element enums
  and header enums prefixed `Observable`. Each row is observed while its cell shows it
  (`UICollectionViewCell.basekitObserve`), so a SwiftUI row in a `UIHostingConfiguration` redraws.
- `BasekitModelView` owns a generated SwiftUI view model and observes it while shown; Observable
  wrappers conform to `BasekitObservableViewModel`.
- Generated bindings expose `ActionIds`, one identifier per action and mutation
  (`sidebar.onAccountTapped`), identical in Swift, Compose and React.
- Added `@Route(aliases = [...])` and catalog `route_aliases` for a screen with more than one URL.
  `GeneratedRoutes` registers each alias with the destination's args factory; an alias must capture
  the same `{params}` as the path. The catalog tools read and write `route_aliases` (they warned it
  was unknown), the code generator emits the annotation argument, and the graph page lists aliases
  in the screen details.
- Added `@HostedComponent` (catalog: `hosted: true`) for a component every screen hosts without
  listing it, such as app chrome around every screen. The app creates one instance. The `@NavigateTo`
  edges of the component and everything it embeds get the component's own `<Name>Navigator`,
  without `close()`, plus its `Observing`, `Apple` and test navigators; they no longer warn as
  unreachable. Each edge keeps its call site as its `<Target>Source` entry. The catalog code generator
  annotates the spec and gives the implementation and its `create<Name>ViewModel` the navigator; the
  graph page draws the component like a screen.
- Swift wrappers read a State, child, list or identity property by its Swift name in the SKIE-built
  framework. SKIE exports a property named `description` or `hash` with a trailing `_`, because it
  would collide with `description()`/`hash()` (from `toString`/`hashCode`). The wrappers declared
  `description_` but read `description`, which compiled, resolved to `NSObject.description`, and held
  the State's `toString()`. A `@property:ObjCName` swiftName is honored.
- Swift wrappers collect `state` with `for await`: SKIE bridges it to a non-throwing sequence, so the
  `do`/`catch` was unreachable and Swift warned on every wrapper. `Observable{Vm}.onError` is
  deprecated, since nothing calls it. A State without fields no longer declares `initial`, the
  `state` cast or the `self` rebind, which Swift warned were unused; `state` is still collected.
- The React hook backticks a State property, action, list or child named after a Kotlin keyword
  (`` result.`in` = state.`in` ``); it emitted `result.in`, which did not compile.
- `collectBasekitAppleSwift` and `collectBasekitViewModelSwift` sync their output directories instead
  of copying into them, so Swift generated for a removed spec no longer stays behind.
- Compose bindings for a list whose only row type is its element type call the row directly, instead
  of a `when` with an always-true `is` check and a redundant `else`.

- The catalog code generator writes a screen's spec and implementation into one file
  (`IHomeViewModel.kt`), as two regions, `basekit:spec` and `basekit:impl`. Each region records a
  hash of its imports and declarations, and a rerun rewrites only regions that still match it: an
  edited region is kept (`--force` rewrites it), and code outside the regions is never touched. A
  0.4.0 spec file is replaced, and the separate implementation file 0.4.0 wrote is moved into the
  `impl` region and deleted.
- The catalog code generator declares a type that only one screen's spec file uses in that file,
  after the specs, instead of in `CatalogTypes.kt`. Use through other types counts: a type that is
  only a field of a shared type stays in `CatalogTypes.kt`. Dotted names (`Button.Style`) and sealed
  families stay with their top-level type. `CatalogTypes.kt` now holds only types several files use
  and is not written when there are none; a stale generated one is deleted.
- Added `@RedirectsTo(targets)` for a `@Destination` that replaces itself with another screen without
  a user action, such as an entry screen sending the user to the right first step. Each target joins
  the destination's generated navigator like a `@NavigateTo` edge, with source entry
  `<SCREEN>_REDIRECT`. The catalog writes it as `redirects_to`; the code generator emits the
  annotation and a `redirectTo<Target>()` function per target; the navigation graph page draws each
  redirect as its own edge and lists them in the screen details.
- The catalog tools warn about keys they don't know instead of ignoring them silently.
- The navigation graph page places screens by tap distance from the entry screen instead of by
  longest path. On Picnic's catalog this cuts 36 mostly single-screen columns to 17, and the canvas
  goes from about 10,700 × 1,200 to about 3,400 × 3,200. In graphs of 12 or more boxes, edges into
  a screen opened by 6 or more events become short `→ Name` stubs; the full lines show on hover or
  with **All edges**.
- Clicking a screen in the navigation graph page redraws the graph around it: the screens that open it
  on the left (only their relevant rows), the screen in the middle, the screens it opens on the right.
  **Reset view** returns to the whole graph and **Details** opens the screen's details; each focus is
  a `#focus=Name` URL, so the back button and links work.

## [0.4.0] — 2026-10-12

- Added the navigation graph page. `basekit-catalog-codegen graph` turns a catalog into one
  self-contained HTML file: every screen, the components in it that navigate, and one edge per event
  (actions, mutations, rows and children). Clicking a screen shows its route, args, full state with
  types expanded, actions, mutations, lists and children, each linked to its declaration. The catalog
  processor now also writes `catalog.sources.yaml` (file and line per catalog entry), and the catalog
  plugin's `assemble` writes `build/generated/basekit-catalog/catalog.html`. Links open IntelliJ /
  Android Studio by default; `sourceLink` takes any template. See [the guide](docs/guides/catalog-graph.md).
- `basekit-viewmodel-ksp` generates `GeneratedViewModelFactories` in commonMain: one kotlin-inject
  factory per `@ViewModelInject` implementation, named after its destination and taking its
  `@Assisted` parameters (`val homeFactory: (HomeNavigator) -> HomeViewModel`). An app component
  extends it instead of listing every factory: `@Component abstract class ViewModelComponent(@Component
  val core: Core) : GeneratedViewModelFactories`. The demo's test component now does.
- Added `basekit-catalog-codegen`, a JVM command-line tool that reads a `catalog.yaml` and writes a
  Kotlin tree: one spec file per screen (with its rows, child panes, section headers and list
  markers), a starting-point `@ViewModelInject` implementation per screen with rows and children as
  inner classes, static lists holding one instance of each row type, navigating actions that call the
  generated navigator, the catalog's types, and a kotlin-inject `ViewModelComponent` that extends
  `GeneratedViewModelFactories` and adds a `create…` function per screen. Screens that don't navigate
  take a `CloseNavigationTarget`. Spec, type and component files are rewritten on every run;
  implementation files are kept once they exist. The catalog plugin runs it as
  `generateFromBasekitCatalog`. See [the guide](docs/guides/catalog-codegen.md).
- Added `demo-catalog`, which generates code from a catalog, compiles it with the basekit processors
  and kotlin-inject, and checks the catalog written back is identical.
- Added the `com.latenighthack.basekit.catalog` plugin and the `basekit-catalog-ksp` processor.
  `assemble` writes `build/generated/basekit-catalog/catalog.yaml` (schema `catalog/v1`): every
  screen, component, list, child, navigation edge and referenced type, read from the
  `@ViewModelSpec` and `@Destination` declarations. Code that catalog/v1 does not allow, such as a
  mutator with `@NavigateTo`, is written as declared and logged as a warning. See
  [the catalog guide](docs/guides/catalog.md).
- `basekit-viewmodel-ksp` and `basekit-ksp` expose `ViewModelExtractor` and `NavigationExtractor`,
  which build the models their processors generate from. The generated code is unchanged.
- State and Args classes are always nested in their owning specification interface;
  examples, tests and guides use interface-qualified types such as `SearchViewModel.State`.
- Viewmodels are explicitly state driven: use pure `StatefulViewModel.update` calls or
  expose `Flow<State>` directly. Cold upstream work belongs to the binding collector;
  the interface does not require a hot StateFlow or a viewmodel-owned coroutine scope.
- Removed the state-update mutex. **Breaking:** `update` remains declared `suspend`,
  but its reducer is now a regular, non-suspending function and may be retried by StateFlow's
  atomic update. Move effects/suspension outside reducers and recompile subclasses.
  This supersedes the earlier mutex/exactly-once updater behavior described below.
- Added complete stateful and direct-Flow search/filter examples following Fullhouse's
  DeltaList pipelines, with scalar input state and typed item/empty children. Executable
  tests cover list mutations, child actions, source changes and binding cancellation/recollection. Aligned
  architecture, lifecycle, child and mutation guides: no application locks, mutexes or semaphores.
- Collection guidance rejects viewmodel list snapshots and copy/rediff caches; observable
  collections remain DeltaList streams throughout filtering, mapping and binding.

## [0.3.2] — 2026-10-11

- Map SwiftUI enum lists to their enhanced Swift element types.
- Navigation edges belong to the row that triggers them. `@NavigateTo` on a list row or child spec
  is collected from the destination's `@ChildViewModel`, `@ViewModelList`, `DeltaList` and
  `SectionedDeltaList` properties, including specs that extend a marker element type. The target
  joins the destination's navigator. **Breaking:** a row's call site is now named after the row spec
  (`FEED_ITEM_ON_SELECTED`) instead of the hosting destination (`HOME_ON_SELECTED`). This renames
  `<Target>Source` entries and `AppleNavigationEdge` / Swift `BasekitNavigationEdge` cases for edges
  declared on rows; exhaustive Swift switches over the edge must handle the new cases.
- A `@NavigateTo` on a spec that no destination embeds now produces a build warning.

## [0.3.1] — 2026-10-09

- Add optional navigation metrics and PostHog adapters for Kotlin, Swift and React consumers.
- Generate observing ViewModel wrappers and validate action observation across platform bindings.
- Align DeltaList on 0.3.3 and verify all published processor/plugin coordinates.

## [0.3.0] — 2026-10-02

- Typed generated React package, opaque typed references, exhaustive child unions, and explicit
  custom-value adapters. The raw hook entrypoint remains a migration surface.
- Optional generated Compose hosts with retained asynchronous preparation, retry, resource cleanup,
  typed actions and lifecycle-aware state/list bindings.
- Explicit shared `@ViewModelIdentity` keys across Apple, React and Compose.
- Concrete Swift custom state and enum types; preserve nullable and generic mutator types.
- Swift 6 executable-consumer fixes: main-actor KVO runtime, isolated responder completion capture,
  and caller-isolated SKIE async extensions (Swift 6.2+).
- Unsupported public suspend binding signatures now fail KSP; use `@CodegenIgnore` intentionally.
- Real KSP, TypeScript/browser, Android host and iOS consumer regression fixtures; acknowledged
  text-input example. Adopt DeltaList 0.3.2 and its container-owned `Form`/`List` collection path.

## [0.2.3] — 2026

### Added
- Polymorphic `@ViewModelList` binding on Android. A list declaring more than one `possibleTypes`
  entry now generates one named `ViewModelRowSpec` parameter per declared type instead of a single
  view factory, so heterogeneous lists render on Android the way they already do on Apple (closed
  Swift enum), React (`kind` handles) and the TUI (per-type rows). Named parameters make the set
  exhaustive: adding a row type to the annotation breaks every call site until it is handled. New
  runtime API in `basekit-viewmodel` androidMain: `ViewModelRowSpec`, `viewModelRow(...)`,
  `MultiTypeViewModelDeltaAdapter` and `RecyclerView.bindViewModelRows(...)`.
- `demo-core`'s picker list is now polymorphic (option rows + a placeholder row), so CI exercises
  `possibleTypes` generation on all four platform generators.
- Swift identifier safety in the Apple generators: a State property, action, mutator or parameter whose
  name collides with a Swift keyword or an inherited/already-declared wrapper member (`description`,
  `hash`, `objectWillChange`, `viewModel`, `observe`, ...) is declared with a trailing `_`
  (`swiftDeclName`), while references to Kotlin-exported members are backtick-escaped only when the name
  is a keyword (`swiftSourceRef`). Keywords cannot be backtick-escaped into a valid declaration, and
  inherited-member collisions cannot be escaped at all — both previously emitted uncompilable Swift.

### Fixed
- A polymorphic `@ViewModelList` made the Android target **fail to compile**, whether or not the
  generated helper was called: `AndroidBindingGenerator` always emitted a `bindViewModels` call,
  whose `T : ViewModel<S>` bound the list's marker element type cannot satisfy. Declaring a second
  `possibleTypes` entry therefore made the annotation unusable on Android.
- Each row of a polymorphic list now binds against its own child State type. Previously a list whose
  element type was a marker interface erased its `stateBinder` state parameter to `kotlin.Any`,
  because the element type has no `ViewModel<State>` supertype of its own.

## [Unreleased] — 0.2.0

### Added
- Generated Apple navigation bridge: scoped per-screen navigators, typed native routes and edge
  identities, local interception, policy-driven SwiftUI presentation, an iOS `UINavigationController`
  renderer, AppKit custom-presentation hooks, and deep-link args-to-route mapping.
- Shared `awaitNavigationResult` lifecycle so Kotlin owns responding-destination completion,
  dismissal, exactly-once behavior, and caller cancellation across native hosts.
- TUI render hints — `@TuiField`, `@TuiAction`, `@TuiToggle`, `@TuiList` — that steer how the tui
  processor draws each element: relabel/pin-key/hide actions, rename or hide state rows, transform a
  value's text, draw a number as a gauge (`BAR`) or a `Boolean` as a checkbox (`TOGGLE`), and merge a
  `Boolean` mutation with the state property it sets into a single interactive toggle. Routed end-to-end
  (annotation → `TuiProcessor` → generated `<Vm>Screen` → `TuiRender`); the TUI infers sensible defaults
  when no hint is present.
- macOS targets (`macosArm64`, `macosX64`) across the KMP modules; the Apple ViewModel codegen is
  now one universal Swift file per ViewModel (UIKit vs AppKit selected with `#if canImport`).
- `build.yml` CI: builds every target, links the Apple frameworks, and type-checks the generated
  Swift against them on `push`/`pull_request` — a broken target now fails a PR instead of a release.
- `LICENSE` (Apache-2.0) and this changelog; committed the `kotlin-js-store` npm lockfile.
- Unit tests for `Route`/`RouteTable`, `NavigatorArgs`, `StatefulViewModel`, the navigation
  response/close harness, and the codegen naming helpers.
- `@Destination(navName = "…")` to disambiguate destinations that would otherwise derive the same
  generated navigation name.
- Android `BaseActivity` retains its ViewModel across configuration changes.

### Changed
- Apple artifacts now require iOS 18 or macOS 15. Generated Swift is collected through the unified
  `collectBasekitAppleSwift` task; the previous viewmodel-named task remains compatible.
- `StatefulViewModel.update` now serializes via a `Mutex`, so a suspending updater body runs exactly
  once (the previous `getAndUpdate` CAS loop could re-run it under contention).
  Historical behavior, superseded by the pure reducer API in **Next** above.
- `BaseActivity` collects state under `repeatOnLifecycle(STARTED)` instead of a bare `lifecycleScope`.
- Described `ViewModel.state` as a hot, conflated `MutableStateFlow`. **Next** above corrects
  that description: only `StatefulViewModel` guarantees this; the interface also accepts cold flows.

### Fixed
- The generated `TestClientNavigator.close()` no longer hangs a suspended responding-destination
  caller when a later navigation happened before the close: `NavigationRecorder` now tracks a stack
  of unresolved responders and dismisses the top one.
- The navigation processor now reports a clear error (instead of a bare `FileAlreadyExistsException`)
  when two destinations collide on a navigation name, and errors on a non-String `@RouteArg` at its
  source location instead of emitting uncompilable code. The TUI processor reports colliding
  `<Name>Screen` classes.

## [0.1.5] — 2026
- Wired the KSP metadata output into `sourcesJar` for Gradle 9 strict validation; deltalist 0.1.3.

## [0.1.4] — 2026
- Published `basekit-tui-annotations` and `basekit-tui-ksp` to Maven Central.

## [0.1.3] — 2026
- Maintenance release.

## [0.1.2] — 2026
- Bumped Kotlin 2.3.10 / KSP 2.3.10 / SKIE 0.10.14, Gradle 9.5.1, AGP 8.13.2.

## [0.1.1] — 2026
- Kotlin 2.2.21 / KSP 2.0.5 / SKIE 0.10.13; deltalist 0.1.2 pin; CI-safe composite include; TUI and
  ViewModel codegen updates; the release workflow.
