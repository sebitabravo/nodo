# NODO design direction: "Banco de prueba"

Art direction for NODO, a Chilean online shop for Mac and desk accessories. The hero product is the
TP-Link UH6120C USB-C 6-in-1 hub at **$34.990 IVA incluido**. Tokens live in
[`styles/tokens.css`](styles/tokens.css). This file explains them and sets the rules.

Status: approved. Applied to the home (`/`), the catalog (`/productos`, `/productos/[slug]`), the
compatibility page (`/compatibilidad`), the hub's product page (`/productos/tp-link-uh6120c`), checkout
(`/checkout`), order tracking and operations (`/pedidos`, `/operacion`), the two buying guides
(`/guias/*`), the legal pages (`/envios`, `/cambios-y-garantia`, `/terminos-y-privacidad`) and the
custom 404 page (`app/not-found.tsx`).

## 1. Concept

**Banco de prueba** (test bench). A buyer doubts whether a hub will work with their Mac. NODO's whole
value is answering that honestly, so the store looks and reads like a test bench:

- **The desk is the ground.** A warm putty surface (`#dedad3`), the colour of a desk mat or a bench
  top. Product photographs are shot on the same kind of surface, so the photo and the page are one
  material instead of white boxes on a coloured page.
- **The label is the voice.** Every compatibility claim carries a printed test label in Martian Mono:
  `PROBADO`, `SEGÚN FICHA`, `CON CONDICIÓN` or `POR VERIFICAR`, with its source and date. That label
  system is the brand's signature element. No competitor can copy it without doing the work behind it.
- **Teal means it fits.** One accent (`#256f82`) is reserved for "this works" and for the main action.
  It is never decoration.

Tone: clear, technical and truthful. No hype words, no fake urgency, no "compatible con todo".

## 2. Brand intake and what the design does with it

| Input | Design answer |
| --- | --- |
| Promise «Tecnología que encaja contigo» | The "encaje" signature motion (section 8) and teal reserved for "it fits". |
| Differentiator: verified Mac compatibility, not price | The compatibility selector and its test labels sit above the fold on the product page, beside the price. |
| Buyer: Mac users in Chile who work at a desk | Desk-surface palette, photographs of the hub plugged into a real Mac on a desk. |
| Objection: "will it work with my Mac?" | Selector first answer, per-port limits with source, a 9:16 test video slot. |
| Objection: price vs $35.690 at Items Digital | Truthful anchor (Informe, point 8): on the product page, the public reference price with store, payment method and date consulted, and a plain note that shipping is not compared. Never claim savings the data does not support. |
| Objection: a shop with no history | A visible "Quién vende" block (name, RUT, comuna, contact), policies one click away, honest empty reviews state ("solo compradores verificados"). |
| Traffic: organic guides, Shorts, Reels, TikTok, free Google listings | Every product page stands alone for a visitor landing from a video or a Google listing; share images use the test-label style; product structured data with CLP price, availability and shipping. |
| No ads until G4 (each sale leaves $5.000 or more after ads) | No ad slots, retargeting pixels or promo banners in the design. |

## 3. References from 21st.dev

Pulled with the 21st.dev MCP (`get_inspiration`, metadata only; no paid component code was retrieved,
and the preview images were not inspected). These are pattern references, not code or looks to copy.

| Need | Reference | Why it was chosen |
| --- | --- | --- |
| Mac selector | [Comparing Radio Cards](https://21st.dev/@dhxwhy/components/comparing-radio-cards) | Real radio inputs, a live summary, instant under reduced motion, and cards that show **what changes** against the current pick. That maps directly to "segundo monitor: solo con tapa cerrada" on one Mac and "sí, hasta 2" on another. |
| Product page | [Product Detail Page](https://21st.dev/@kavikatiyar/components/product-detail-page) | Gallery, price and a **seller information** block in one component. The seller block answers the "shop with no history" objection. |
| Cart drawer | [Drawer](https://21st.dev/@wensity/components/drawer) | Bottom sheet with drag-to-dismiss on mobile, side drawer on desktop: the cart behaviour NODO needs on both (built with the Base UI Drawer). For the totals inside it, the [Checkout Summary](https://21st.dev/@astralyxdev/components/checkout-summary) pattern of showing unknown charges as pending instead of a false $0. |

Discarded: "Featured Product Showcase" (discount badge and star rating: NODO has neither), "Sneaker
Product Page Hero" (floating reflection and like burst: hype) and "Flipboard Checkout Counter" (theatre
in the one step that must feel calm).

## 4. Palette

Hardware palette (`putty-black-teal`), extended with text-safe variants for WCAG 2.x contrast.

| Token | Hex | Role | Contrast |
| --- | --- | --- | --- |
| `--p-bg` | `#dedad3` | Page ground (desk putty) | ink 14.21:1 |
| `--p-surface` | `#d3cec6` | Raised areas, pending tags | ink 12.65:1 |
| `--p-ink` | `#0a0a0a` | Text | |
| `--p-muted` | `#55514c` | Secondary text | 5.65:1 on bg, 5.03:1 on surface |
| `--p-accent` / `--p-action` | `#256f82` | "It fits", main button fill | white on it 5.71:1 |
| `--n-accent-text` | `#1d5a69` | Accent as small text and links | 5.54:1 on bg |
| `--p-inv-bg` | `#0a0a0a` | The one dark band | inv-ink 14.21:1 |
| `--p-inv-ink` | `#dedad3` | Text on the dark band | |
| `--p-inv-muted` | `#84827e` | Secondary text on the dark band | 5.16:1 |
| `--n-accent-text` inside `[data-band="dark"]` | `#5fa3b5` | Accent text on the dark band (same token, redefined by context) | 6.97:1 |
| `--n-paper` | `#f4f2ee` | Form fields, photo lightbox | ink 17.71:1 |
| `--n-field-line` | `#86817a` | Field borders on paper | 3.46:1 |
| `--n-line` | `#c4beb4` | Decorative dividers only | |

Rules:

- `#256f82` as text is allowed only at 24px and up (it reaches 4.10:1 on the ground). Smaller accent
  text uses `--n-accent-text`.
- Grounds are flat. No gradients of any kind, and never violet, lavender or purple-to-blue.
- One dark band per page (dealt rhythm: `dark-band`), used for the test bench section. Mark it with
  `data-band="dark"`; accent text inside it switches automatically.

## 5. The test label ("etiqueta de prueba")

The signature element. A small rectangular label (`--r-tag: 4px`, never a pill) in Martian Mono 500,
`--fs-label`, uppercase, `--label-tracking`.

| State | Label | Colours | When |
| --- | --- | --- | --- |
| Tested | `PROBADO` | white on `#256f82` | NODO tested it on a real Mac. Shows the Mac, the date and a link to the video. |
| Per spec | `SEGÚN FICHA` | `#1d5a69` on `#c6d3d2` | The figure comes from TP-Link or Apple. Shows the source and the date consulted. |
| Conditional | `CON CONDICIÓN` | `#6b4500` on `#e8d6b0` | It works only under a stated condition (e.g. M3 Air second display: lid closed). |
| Unverified | `POR VERIFICAR` | `#55514c` on `#d3cec6` | No source or test yet. Never shown as compatible. |

The state is always carried by the word, never by colour alone. A row without a source or a test does
not ship (rule from the project proposal).

**Selector «¿funciona con mi Mac?».** One component (`components/store/MacPicker.tsx`) on the home, the
compatibility page and the product page, built on the Base UI Combobox: typed search where every word must match («air m2»), models grouped by family, a «sin
resultados» state, visible focus and keyboard navigation from Base UI, and a popup that scales from the
field (`transform-origin: var(--transform-origin)`, 200ms in, 120ms out, no scale under reduced motion).
Highlighting an option is not animated. After a choice it shows one of three verdicts, computed in
`lib/compat.ts`:

| Verdict | Label colours | Rule |
| --- | --- | --- |
| «Funciona» | per-spec teal | every field confirmed |
| «Funciona con límites» | conditional amber | any field has a real condition (slower charging, lid-closed display) |
| «Aún no verificado» | unverified stone | no evidence, or any field pending |

Each row says whether it was «Probado por nosotros (fecha)» or «Según ficha (consultada el …)», with
the Apple spec page and the TP-Link datasheet as sources. Today every row is «según ficha».

## 6. Typography

| Role | Face | Weight | Notes |
| --- | --- | --- | --- |
| Display (hero, h1, h2, price) | **Sora** | 400 (500 for price) | Tracking `-0.035em`, `-0.045em` at hero size. Sentence case. |
| Text, UI, buttons | **Figtree** | 400 text, 500 buttons and labels | 17px body, 1.55 line height. |
| Labels, specs, tables | **Martian Mono** | 500 | Test labels, port specs, the compatibility table, spec figures. |

Inter is not used anywhere. All three faces are on Google Fonts and verified in this repo's
`next/font` data (Sora, Figtree and Martian Mono, all variable).

**Served locally.** Load them with `next/font/google`, which downloads the files at build time and
serves them from NODO's own origin, so the browser never calls Google:

```ts
// app/fonts.ts
import { Figtree, Martian_Mono, Sora } from "next/font/google";

export const sora = Sora({ subsets: ["latin"], variable: "--font-sora", display: "swap" });
export const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree", display: "swap" });
export const martianMono = Martian_Mono({ subsets: ["latin"], variable: "--font-martian-mono", display: "swap" });

// app/layout.tsx: <html lang="es-CL" className={`${sora.variable} ${figtree.variable} ${martianMono.variable}`}>
```

`styles/tokens.css` already reads those variables (`--font-display: var(--font-sora, "Sora"), …`).
If the files must live in the repo instead, switch to `next/font/local` with the woff2 files in
`public/fonts/`; downloading them is a separate, approved step.

Scale (`--fs-*`): hero 44–88px, h1 32–56px, h2 26–40px, h3 22px, body 17px, small 14px, label 12px.

**Named text styles.** Product and content pages use the named styles in
[`styles/text.css`](styles/text.css) (`heading-1` to `heading-6`, `title-*`, `body-*`, `button-md`,
`caption-*`), built on a consistent type scale with NODO's faces
and display weight. The home hero, the tagline and the closing word keep the fluid display sizes above.

## 7. Layout

- **Grid:** 12 columns, `--wrap: 1200px`, `--gutter: 24px`, equal left and right edges (`--edge`).
  One column at 390px with full-width buttons.
- **Product page (the money page).** Left 7 columns: the gallery, then the reserved slots for the test
  video and the phase-2 3D viewer, and the disabled «Ver en mi escritorio» button. Right 5 columns, in
  this order: exact model in the title, price with IVA and "despacho aparte", the truthful reference
  price, the Mac selector with every check and its source, the one primary button, then stock (from the
  cash guard), shipping and warranty, and the benefits. Below: each port with its use, limit and
  source; what is in the box and what is not; "comprados juntos" from hand-assigned compatibility
  rules; verified-buyer reviews (empty and marked `pendiente` until real orders exist); compatibility
  FAQ. On mobile the buy column comes right after the gallery and the slots move below it.
- **Compatibility page (`/compatibilidad`).** The selector first, then the full table grouped by family
  (MacBook Air, MacBook Pro, Mac mini, iMac) with these columns: model, chip, video output with the hub,
  monitors, PD charging, Ethernet, source and date, verdict. Each row links to the product page with
  that Mac preselected (`?mac=<id>`). On mobile each row becomes a card with its labels on the left.
- **Home.** Hero with the hub plugged into a Mac on a desk and the selector inline, so a visitor can
  check their Mac without leaving the first screen. One section per screen.
- **System parts:** navigation cards, multi-column footer, closing statement word set in Sora
  («Encaja.»), dark-band rhythm, solid buttons.
- **Cart drawer** (`components/store/CartDrawer.tsx`, Base UI Drawer, so no extra dependency). Right
  side, 420px wide on desktop; bottom sheet with swipe-down to dismiss at 640px and below. Line item
  with a quantity stepper (1 to 99, typed values corrected on blur), "Quitar", products subtotal,
  "Despacho: según tu comuna · tarifa pendiente" (never a false $0), one solid button "Ir a pagar". The
  empty cart points to the compatibility page and the product page.
- **Checkout** (`/checkout`). Contact, boleta (RUT accepted with or without dots, formatted on blur and
  on submit, validated with modulo 11), shipping (one of the 16 regions, comuna, street and number,
  optional unit). Errors appear under each field and in a summary at the top that takes focus and links
  to each field; every message says what to fix. Before the pay button, the retracto (10 days from
  delivery, 90 without the confirmation email with the full contract), the 6-month legal warranty, the
  SII boleta and "solo despachamos pedidos pagados" are stated plainly. Flow is not connected, so the
  last step is simulated and labelled `pendiente`; if stock runs out during payment the page says no
  charge was made and offers to keep the units that remain.
- **Worst-case data.** In development only, a toggle at the bottom of the page switches the
  cart and the checkout between Demo, Worst case (99 units, long names, long email, long region and
  address), Borde / i18n (single-letter name, non-Latin text, emoji, 99 units), Vacío and Sin stock
  through `?data=`. The production build excludes both the toggle and the fixtures.
- **Mobile navigation & one-hand reach.** At `860px` and below, the header keeps two compact 44px links
  (`Hub` and `Mi Mac`) alongside `NODO` and `Carro`, never collapsing navigation to zero links. On the
  product page (`<= 959px`), a sticky bottom `BuyBar` (`components/product/BuyBar.tsx`) appears only
  while `#ficha-cta` is off-screen so two primary buttons never appear simultaneously, and yields when
  an input is focused.
- **Depth:** two boxes deep at most. No card inside a card.

## 8. Motion

Tokens: `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` for anything entering, `--ease-in-out` for
on-screen movement, `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)` for the cart.

### Signature gesture: "El encaje"

How the hero enters when the page loads:

1. **Lead.** The hub photograph fades in and translates from the left, `translateX(-24px)` to `0`,
   over `--dur-hero` (520ms) on `--ease-out`, like a cable being seated in a port.
2. **Overlap.** At `--print-delay` (400ms, 120ms before the photo lands) the first test label
   prints itself left to right, a clip-path reveal from `inset(0 100% 0 0)` to `inset(0 0 0 0)`
   over `--dur-ui` (200ms), `--ease-out`. Starting before the photo settles makes the two read as
   one gesture rather than a queue.
3. **Static.** The headline, selector, price and button do not move. They are readable and
   clickable from the first frame.

It runs on mount, not on scroll. A client-side navigation that mounts the gallery again replays it.
520ms is above the 300ms UI limit on purpose: it is an entrance, not an interaction.

### Choreography of the other moments

| Moment | Lead | Support | Static |
| --- | --- | --- | --- |
| Product page entrance | Gallery frame, "El encaje" at 0ms | Buy column stagger: title and summary 80ms, price and anchor 120ms, selector 170ms, button 210ms. Fade in + 6px translate over `--dur-rise` (260ms). Stock, despacho, garantía and benefits arrive with the button, so nothing below appears before what is above it | Thumbnails, video and 3D slots |
| Cart drawer opens | The panel slides in from its edge (right on desktop, bottom under 640px), `--dur-drawer-in` (360ms) on `--ease-drawer` | Backdrop fades in at the same time and on the same curve | The panel's content: one entrance per container |
| Checkout close | Order number prints with the clip-path reveal, 260ms at 80ms | Notice and the five steps stagger at 140, 180, 215, 245 and 270ms, with gaps that shorten; 240ms each. "Volver al inicio" arrives with the last step | The page container |

The stagger is offset by `--rise-delay` on each element, so every element is clickable as soon as it
is visible and no entrance holds back a button.

### Dealt moment: `counter-rolls`

In the dark test bench band, the four spec figures (4K a 60 Hz, 1 Gbps, 100 W, 5 Gbps) roll once
like an odometer when the row comes on screen, resting on the real figures before and after. They
keep their `SEGÚN FICHA` label; when NODO measures them, the figures switch to measured values with
`PROBADO`. Static under reduced motion.

### Interaction rules

| Element | Motion |
| --- | --- |
| Buttons and pressable cards | `scale(0.97)` on `:active`, `--dur-press` (140ms) |
| Hover | Only behind `@media (hover: hover) and (pointer: fine)`; colour steps, photo zoom 1.02 inside its frame |
| Selector answer | The first verdict prints with the clip-path reveal, `--dur-ui` (200ms). Changing Mac fades the new verdict in over 150ms. A verdict preselected from the URL does not animate: the product page stagger already carries it |
| Add to cart | Crossfade with a 2px blur between "Agregar al carro" and "Agregado al carro", `--dur-ui` on `ease`. Both labels share one grid cell, so the button keeps its width, and as transitions a second click retargets mid-flight |
| Cart count | When the count goes up from an action, the new figure slides in from above with a fade, `translateY(-30%)` to `0` over 180ms on `--ease-out`, no bounce. Restoring a saved cart on load does not animate |
| Cart drawer close | Swipe to dismiss with momentum: the release lasts `--drawer-swipe-strength` (0.1 to 1, from base-ui) times `--dur-drawer-out` (240ms), so a hard flick finishes sooner. The backdrop always fades over the full 240ms, because base-ui only passes the strength to the panel. Closing with the button or Escape takes the full 240ms. While dragging, panel and backdrop follow the finger 1:1. A short swipe snaps back over 360ms. Same edge in and out |
| FAQ | Accordion: the answer's height and opacity open over `--dur-ui` together with the plus turning into a minus. Needs `interpolate-size`; without it the `<details>` opens instantly |
| Keyboard-repeated actions, gallery thumbnails, combobox highlight, top nav links | No animation |
| Sections on scroll | No fade-ins, no word-by-word color reveals, no parallax, no scroll-jacking |

### Reduced motion

Under `prefers-reduced-motion: reduce` only final states are shown. Every entrance, reveal,
stagger, crossfade, accordion and drawer slide is set to `animation: none` or `transition: none`,
and each element renders where it ends up. Dragging the drawer still tracks the finger, because that
is direct manipulation rather than an animation. The press scale snaps with no transition.
`counter-rolls` rests on its final figures (`Tagline` is always static at 100% contrast).

## 9. Photography

- **Own photographs are the target** (project proposal: "fotos propias y un video corto de la
  prueba"): the hub plugged into a real Mac on a putty or stone desk mat, side daylight, no props,
  cables real and visible. Formats: 4:5 for the product column, 1:1 for listings and Google, 9:16 for
  the test video.
- Shots needed: hub whole; each port close up with its cable in; the hub driving a monitor; the box
  with its contents laid out; the test bench (Mac, monitor, Ethernet, charger) for the video.
- **Until then** the TP-Link reference images 01, 02, 03 and 11 stand in, credited in one footer line.
  TP-Link's marketing banners with English text and the lifestyle shot with a non-Mac laptop are not
  used.
- No captions under images.

## 10. Components and prohibitions

- **Buttons:** solid, `--r-btn: 8px`, `--btn-h: 52px`. One primary (teal fill) and one secondary
  (outlined ink) per screen. No pill buttons.
- **Tags:** the test label only, `--r-tag: 4px`.
- **Other radii:** `--r-md` (12px) for form fields, panels and the cart drawer's inner panels,
  `--r-lg` (16px) for photograph frames and the drawer itself.
- **Icons:** authored geometric SVG strokes (check, exclamation, question).
- **Forbidden:** purple-to-blue gradients (any gradient), nested cards, an icon in a box above every
  heading, pill buttons everywhere, shader effects or 3D scenes, fake scarcity or countdowns,
  invented reviews, stock photographs presented as NODO's own.
- Tap targets 44px minimum. Visible focus ring in `--n-accent-text`.

## 11. Pending data

| Data | Status |
| --- | --- |
| Logo | `pendiente`. Direction: "NODO" wordmark in Sora 500 with the dealt `arc` mark. |
| RUT | `pendiente` |
| Comuna | Temuco according to the project docs; street address `pendiente` (the site shows the comuna only). |
| Contact email | `pendiente`. Mockups use `hola@nodo.example`. |
| Own photographs and test video | `pendiente` (section 9) |
| Real shipping times and rates per comuna | `pendiente` |
| Stock from the cash guard (n8n) | `pendiente`: the product page reports "unknown" until it is connected |
| TP-Link manufacturer warranty (2 years, generic) | `pendiente` of written confirmation from the supplier |
| Physical mobile device test (`390×844` iOS/Android hardware) | `pendiente` (verified in Playwright Chromium at `390×844` and `320×568`; physical touch, keyboard & notch check pending real hardware) |

## 12. Engineering & QA rules

Concrete rules extracted during QA so future changes do not re-introduce fixed issues:

- **Header navigation never collapses to zero links on mobile (`<= 860px`) and wraps cleanly at `<= 375px`.**
  Keep compact 44px links visible in the header bar (`Tienda`, `Mi Mac`, `Entrar`/`Cuenta`).
- **Dev-only overlays stay at `z-index <= 25` at the bottom, never over the top header.** On narrow
  viewports where `[data-buybar]` exists, lift the dev toggle above the bar and allow horizontal scroll.
- **Every CSS module uses tokens from `styles/tokens.css` only — never raw rem/px spacing or single-sided card borders.**
- **Global mobile baseline in `app/globals.css`: `input, select, textarea { font-size: 1rem; }` and `accent-color: var(--p-accent)`.**
  Prevents iOS Safari zoom on unstyled inputs and themes native browser form controls with NODO's teal.
- **Every `CartDrawer` line renders a 64×64 media cell and `.content` declares `contain: layout style`.**
- **`CartCount` animates via interruptible WAAPI (`element.animate`) with `prefers-reduced-motion` guard, never React `key` remounts or `setState` during render.**

