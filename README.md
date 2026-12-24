# Fashion catalogue

Find available pieces by size, fabric and price. A garment can be available in one size and sold out in another.

**[Download the standalone demo](https://raw.githubusercontent.com/somin-s/fashion-catalogue-demo/main/index.html)** · [TypeScript source](model.ts) · [Tests](model.test.mjs)

Save the linked file as `index.html` and open it in a browser. Alternatively, download the repository ZIP and open `index.html`. Everything runs locally using synthetic examples.

## Application source

[CartContext.tsx](src/CartContext.tsx) · [cart.ts](src/cart.ts)

The cart provider retains the original React hooks and browser persistence pattern. The public version validates stored items and matches SKU, size and colour when updating or removing a variant.

The React source is independent of the standalone HTML demo. Run **npm install** and **npm run test:react** for strict type checks and rendering tests.

## What to try

Choose M, then choose Linen. Switch to S and compare the matching pieces. A sold-out size never matches a size filter.

## Engineering notes

The catalogue filter is adapted from the commerce application. This edition uses non-overlapping price bands, a reduced product type and synthetic inventory. Filtering leaves the input catalogue intact.

This is a selected, sanitised example from Eager-Tech’s E-com-fashion project. The public edition has a new standalone interface. It omits the private application, deployment history, assets and live service connections.

## Development

With Node.js 24 or later, run:

```sh
npm test
npm run build
```

Edit `model.ts` for the domain logic and `view.html` for the browser controls. The build embeds the model in `index.html`. No install or API key is required.
