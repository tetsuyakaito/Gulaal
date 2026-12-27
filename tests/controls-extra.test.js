import assert from 'node:assert/strict'
import test from 'node:test'
import {bindings, defaults} from '../src/controls.js'

function useControlsDocument(t) {
  const guide = {innerHTML:'', querySelectorAll:()=>[]}
  const resetKeys = {onclick:null}
  const previous = globalThis.document
  globalThis.document = {
    querySelector(selector) {
      if (selector === '#guide') return guide
      if (selector === '#resetKeys') return resetKeys
      throw new Error(`Unexpected selector: ${selector}`)
    }
  }
  t.after(() => {
    if (previous === undefined) delete globalThis.document
    else globalThis.document = previous
  })
}

test('Non-string persisted bindings fall back to defaults instead of crashing', t => {
  useControlsDocument(t)
  const saved = Object.fromEntries(Object.entries(defaults).map(([action, code]) => [action, [code]]))
  const storage = {read:()=>JSON.stringify(saved), set() {}}
  const controls = bindings(storage)
  assert.deepEqual(controls.map, defaults)
})

test('Valid persisted bindings survive a reload', t => {
  useControlsDocument(t)
  const saved = {...defaults, left:'KeyZ', attack:'KeyL'}
  const storage = {read:()=>JSON.stringify(saved), set() {}}
  const controls = bindings(storage)
  assert.deepEqual(controls.map, saved)
})
