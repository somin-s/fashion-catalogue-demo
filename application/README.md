# Fashion storefront and shopping assistant

Browse 42 catalogue items, build an outfit, manage a shopping cart and explore the checkout flow. The Next.js source also includes product recommendations, voice features and document-handling routes.

**[Browse the full application](src)**

### Code walkthrough

[Product search](src/lib/data/search.ts) · [Shopping cart](src/contexts/CartContext.tsx) · [Outfit recommendations](src/app/api/outfit/route.ts) · [Checkout](src/components/shop/CheckoutFlow.tsx)

### Run the application

Use Node.js 24 and pnpm 10. From this directory run:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). Run `pnpm build` for a production build.

Start at /shop or /lookbook. The catalogue and cart use local fixtures. AI tools expect a local Ollama server. Speech services require Deepgram and ElevenLabs credentials. Video sections use a still placeholder.

### Public edition

This source comes from Eager-Tech’s E-com-fashion project. Customer details and order identifiers have been replaced. The checkout is a demonstration. Use fictional inputs only. Client media, private settings, historical commits and internal documents are excluded. System fonts and neutral graphics replace original brand assets. The app is intended for local evaluation.

