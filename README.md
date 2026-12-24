# Fashion storefront and shopping assistant

Browse 42 catalogue items, build an outfit, manage a shopping cart and explore the checkout flow. The Next.js source also includes product recommendations, voice features and document-handling routes.

**[Browse the full application](application/src)** · [Setup and configuration](application/README.md) · [Standalone demo](#standalone-demo)

### Code walkthrough

[Product search](application/src/lib/data/search.ts) · [Shopping cart](application/src/contexts/CartContext.tsx) · [Outfit recommendations](application/src/app/api/outfit/route.ts) · [Checkout](application/src/components/shop/CheckoutFlow.tsx)

### Run the application

Use Node.js 24 and pnpm 10. From the repository root run:

```sh
cd application
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). Run `pnpm build` for a production build.

Start at /shop or /lookbook. The catalogue and cart use local fixtures. AI tools expect a local Ollama server. Speech services require Deepgram and ElevenLabs credentials. Video sections use a still placeholder.

### Public edition

This source comes from Eager-Tech’s E-com-fashion project. Customer details and order identifiers have been replaced. The checkout is a demonstration. Use fictional inputs only. Client media, private settings, historical commits and internal documents are excluded. System fonts and neutral graphics replace original brand assets. The app is intended for local evaluation.

## Standalone demo


Find available pieces by size, fabric and price. A garment can be available in one size and sold out in another.

**[Download the standalone demo](https://raw.githubusercontent.com/somin-s/fashion-catalogue-demo/main/index.html)** · [TypeScript source](model.ts) · [Tests](model.test.mjs)

Save the linked file as `index.html` and open it in a browser. Alternatively, download the repository ZIP and open `index.html`. Everything runs locally using synthetic examples.

## Standalone sample source

[CartContext.tsx](src/CartContext.tsx) · [cart.ts](src/cart.ts)

The cart provider retains the original React hooks and browser persistence pattern. The public version validates stored items and matches SKU, size and colour when updating or removing a variant.

The React source is independent of the standalone HTML demo. Run **npm install** and **npm run test:react** for strict type checks and rendering tests.

## What to try

Choose M, then choose Linen. Switch to S and compare the matching pieces. A sold-out size never matches a size filter.

## Engineering notes

The catalogue filter is adapted from the commerce application. This edition uses non-overlapping price bands, a reduced product type and synthetic inventory. Filtering leaves the input catalogue intact.

This standalone demo is a selected, sanitised example from Eager-Tech’s E-com-fashion project. The public edition has a new standalone interface. It omits the private application, deployment history, assets and live service connections.

## Standalone sample development

With Node.js 24 or later, run:

```sh
npm test
npm run build
```

Edit `model.ts` for the domain logic and `view.html` for the browser controls. The build embeds the model in `index.html`. No install or API key is required.
