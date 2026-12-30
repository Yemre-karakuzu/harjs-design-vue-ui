/**
 * HARJS Vue coding conventions — CodeGraph index source.
 *
 * Query this file via `codegraph_explore "CodingConventions"` or
 * `"component body order refs states"`. Do not re-ask the user.
 *
 * Canonical implementations: Button, Spinner, Notification, PopupConfirm.
 * The binding rule set is `CLAUDE.md` in the repository root.
 */

/** Component setup body section order. Omit a section if it is empty. */
export const COMPONENT_SECTION_ORDER = ["refs", "states", "hooks", "variables", "methods", "effects"] as const;

export type ComponentSection = (typeof COMPONENT_SECTION_ORDER)[number];

/** Section comment labels that MUST appear above each present block. */
export const COMPONENT_SECTION_COMMENTS: Record<ComponentSection, string> = {
  refs: "// refs",
  states: "// states",
  hooks: "// hooks",
  variables: "// variables",
  methods: "// methods",
  effects: "// effects",
};

/**
 * What belongs in each section.
 *
 * - refs: template refs, non-reactive instance values (`let _timer`) and className arrays. Underscore prefix.
 * - states: `ref` / `shallowRef` / `reactive`.
 * - hooks: `useId`, `inject`, `useTranslation`, custom composables.
 * - variables: `computed` and other derived values. Values read from props without
 *   `computed` belong inside the render function; setup runs only once.
 * - methods: handlers (`handleKeys`, `handleClick`).
 * - effects: `watch`, `watchEffect`, `onMounted`, `onBeforeUnmount`.
 *
 * Helpers that are not composables live above the component.
 * Set `name` in the `defineComponent` options of every component.
 */
export const COMPONENT_SECTION_RULES = COMPONENT_SECTION_COMMENTS;

/**
 * CSS nesting rules for `src/assets/css`.
 *
 * - One root per file: `.har-<component>` or `.har-<component>-wrapper`.
 * - Direct children: `> .header`, `> .content`.
 * - Self modifiers: `&.opened`, `&.filled`, `&.is-ready`.
 * - Nest descendants under the parent they belong to.
 * - `styles.css` only `@import`s siblings then the root. No flat selectors
 *   next to the root.
 * - Tokens: `var(--space-*)`, `var(--radius-*)`, `var(--color-*)` (semantic), `var(--stroke-*)`.
 * - Do not nest `src/assets/css/core/*` token files.
 * - Do not hand-edit `css.cjs` generated color/size/radius output except
 *   to keep the generator templates nested.
 */
export const CSS_NESTING_RULES = {
  root: ".har-<component>",
  child: ">",
  modifier: "&",
} as const;

/** Shared prop mixins. Do not invent parallel variant types. */
export const SHARED_PROP_MIXINS = [
  "IVariantProps",
  "IIconProps",
  "IStatusProps",
  "IBorderProps",
  "IColorProps",
  "ISizeProps",
] as const;
