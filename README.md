# Plandalf for TinaCMS

Place a Buy button, a Checkout on the page or a Deadline timer in MDX. Sellers need a [Plandalf account](https://plandalf.com). Free for your first $2k in sales.

Tested with TinaCMS 3.15.4, its CLI 4.0.7, React and React DOM 19.3.1, Next.js 16.5.3 Pages Router and Node 24.15.0. MIT.

## Install

```sh
npm install https://github.com/plandalf/tinacms-plandalf/releases/download/v1.0.0/tinacms-plandalf-1.0.0.tgz
```

Alternatively, download the package from [GitHub release v1.0.0](https://github.com/plandalf/tinacms-plandalf/releases/tag/v1.0.0) and run `npm install ./tinacms-plandalf-1.0.0.tgz`.

In your Tina config, use an MDX collection and add the templates to its [rich-text field](https://tina.io/docs/reference/types/rich-text). Keep any existing templates alongside them.

```ts
import { plandalfTemplates } from 'tinacms-plandalf/schema'

const body = {
  type: 'rich-text' as const,
  name: 'body',
  label: 'Page',
  isBody: true,
  templates: [...plandalfTemplates],
}
```

In the React page, pass the body from your existing Tina query or `useTina` result to [TinaMarkdown](https://tina.io/docs/reference/types/rendering-markdown). Use the same renderer for visual editing. The page renders a real button. The sidebar only uses schema fields.

```jsx
import { TinaMarkdown } from 'tinacms/dist/rich-text'
import { PlandalfProvider, plandalfComponents } from 'tinacms-plandalf'

export function PageBody({ body }) {
  return (
    <PlandalfProvider host="your-shop.plandalf.dev" mode="live" sitewide={false}>
      <TinaMarkdown content={body} components={plandalfComponents} />
    </PlandalfProvider>
  )
}
```

Replace the example host with the hostname from your Checkout share script. Use one host per document. The default is `admin.plandalf.dev`. Only subdomains of plandalf.dev work. Deadline timers need your shop's own host. To load on every page, move the provider to your shared layout and set `sitewide` to true. No API key is needed.

## Edit a page

- **Buy button** opens a Checkout. Paste the Checkout link or slug, enter the button text and choose the frame, size and alignment. A theme CSS class replaces the starter styling. Add a timer slug to apply a deadline.
- **Checkout on the page** displays the Checkout in the page. Paste its link or slug. Links use the final path segment.
- **Deadline timer** shows a countdown in the page, in a floating bar or at the top. Enter the timer slug.

Mode uses the site default unless you choose Live or Test. The default is live. Add your site's address in Plandalf under Settings > Advanced > Test domains and connect a Stripe test account. Without both the checkout is live even when you choose Test.

For an object list, use `type: 'object', list: true, templates: [...plandalfTemplates]` and render each block with the component selected by its saved `_template` name. Plain React MDX can use the same component names and props with a hydrated provider. Astro would need a hydrated React island around that tree. Plain MDX and Astro were not tested.

## What loads

React renders the elements on the server. After hydration the first valid element adds one async script from `https://<host>/js/plandalf-sdk.js`. It stays loaded across client navigation. A fresh page without elements skips it unless sitewide loading is on. This also applies to the visual preview. The SDK can contact Plandalf and payment services. The package makes no server requests. See [content security policy requirements](https://plandalf.com/docs/help/troubleshooting#csp).

To remove, delete the elements in Tina first, remove the templates, renderer and provider imports, then run `npm uninstall tinacms-plandalf` and rebuild.
