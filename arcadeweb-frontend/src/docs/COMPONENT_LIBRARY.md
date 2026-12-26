# Component library

A product-neutral React component library with design tokens, CSS, icons, and Google Sans Flex loaded from Google Fonts. Examples use generic content. There are no application screens, business data, logos, permissions, routing, or backend dependencies.

## Use the source in another React project

Copy `src/design-system/` into your project's `src/` directory. Load Google Sans Flex weights 400, 500 and 600 from Google Fonts in the HTML head, as shown in `index.html`. The library requires React, React DOM, and a bundler that supports TSX and CSS imports. The included package manifest records the dependency versions used for verification.

```tsx
import { Button, Input } from '@ds/index';

export function Example() {
  return (
    <section>
      <Input label="Project name" placeholder="Enter a project name" />
      <Button icon="plus">Create project</Button>
    </section>
  );
}
```

The entry point imports tokens and global styles. The application HTML entry point loads Google Sans Flex from Google Fonts with `display=swap`; system fonts are used while loading or when unavailable. The global reset changes body defaults, headings, and native form controls; review its effect when integrating into an established app.

## Icons

Lucide icons are loaded from the unpkg CDN. Include the pinned script before rendering the application:

```html
<script src="https://unpkg.com/lucide@1.66.0/dist/umd/lucide.min.js"></script>
```

The icon component reads `window.lucide.icons`. Without that data, icon paths are empty. The default icon size is 18 × 18px with a 1.5px stroke; individual components can use other sizes. Host the pinned script locally if offline operation is required. In server-rendered frameworks, configure script loading and client-component boundaries for the framework.

## Styling

CSS classes and custom properties use the generic `ui-` namespace, for example `ui-btn`, `ui-text-body-label`, and `--ui-primary`. Use semantic color, spacing, typography, and radius tokens for new layouts. The default theme is `blue`; use `data-theme="indigo"` on the root element to select the Indigo alternative. Use the appropriate touch-size component variants on mobile. Meaningful labels and validation messages should remain readable rather than being replaced with filler text.

Existing visible borders and dividers are at least 1 CSS pixel. Some outlines are drawn using inset shadows rather than the CSS border property. Browser zoom, transforms, contrast, and device pixel density can affect perceived thickness.

## Working in Arcade

Import native components from `@ds/index`. The application build bundles components directly; this repository does not publish a separate library package.

Run `npm run tokens` to regenerate token output from `src/design-system/tokens/source/`. Keep application-specific overrides outside the library directory. Run `npm test` for the supplied component tests and `npm run build` for the application build and source typecheck.

Google Sans Flex is served by Google Fonts; no font binaries are bundled. The sample showcase has been removed; inspect component source and tests for available props and usage.
