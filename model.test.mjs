import test from 'node:test'
import assert from 'node:assert/strict'
import * as model from './model.ts'

const item = {
  name: 'Shirt', category: 'Tops', priceEur: 150, inStock: true,
  sizes: [{ name: 'M', inStock: false }, { name: 'S', inStock: true }],
  fabric: { composition: 'Linen' }, colours: [{ name: 'Ink' }]
}

test('checks stock for the requested size', () => {
  assert.deepEqual(model.filterProducts([item], { size: 'M' }), [])
  assert.deepEqual(model.filterProducts([item], { size: 'S', fabric: 'linen' }), [item])
})

test('price boundary appears once', () => {
  assert.equal(model.filterProducts([item], { priceBucket: 'Under €150' }).length, 0)
  assert.equal(model.filterProducts([item], { priceBucket: '€150 – €300' }).length, 1)
})

test('stock filter excludes sold-out items', () => {
  assert.deepEqual(model.filterProducts([{ ...item, inStock: false }], { inStock: true }), [])
})
