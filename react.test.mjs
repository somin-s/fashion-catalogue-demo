import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { changeQuantity, isCart } from './.build/cart.js'
import { CartProvider, useCart } from './.build/CartContext.js'

const red = { sku: 'top', size: 'M', colour: 'red', qty: 1 }
const blue = { ...red, colour: 'blue' }

test('quantity and removal affect only the selected colour', () => {
  const next = changeQuantity([red, blue], red, 3)
  assert.deepEqual(next.map(item => item.qty), [3, 1])
  assert.deepEqual(changeQuantity(next, red, 0), [blue])
  assert.equal(red.qty, 1)
})

test('rejects malformed persisted data', () => {
  assert.equal(isCart([null]), false)
  assert.equal(isCart([{ ...red, qty: -1 }]), false)
  assert.equal(isCart([red, blue]), true)
})

test('server render starts empty before browser hydration', () => {
  function Count() { return h('span', null, useCart().count) }
  assert.equal(renderToStaticMarkup(h(CartProvider, null, h(Count))), '<span>0</span>')
})
