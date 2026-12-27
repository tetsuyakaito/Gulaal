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

test('Arrow layout retires legacy shortcuts and preserves deliberate remapping',t=>{
  useControlsDocument(t)
  const saved={...defaults,jump:'Space',left:'KeyV'}
  const store={read:k=>k==='bindings'?JSON.stringify(saved):null}
  const keys=bindings(store)
  assert.equal(keys.map.left,'KeyV')
  assert.ok(keys.matches('jump','ArrowUp'))
  for(const code of ['KeyJ','KeyA','KeyS','KeyD','KeyW','KeyE','KeyK','KeyQ','ShiftLeft','ShiftRight','Space']){
    for(const action of Object.keys(defaults)){
      assert.equal(keys.pressed(new Set([code]),action),false)
      assert.equal(keys.matches(action,code),false)
    }
  }
  assert.equal(bindings({read:k=>k==='arrowLayout'?'1':store.read(k)}).map.jump,'Space')
})

test('Previous ASD defaults migrate while deliberate bindings keep priority',t=>{
  useControlsDocument(t)
  const old={...defaults,attack:'KeyA',turn:'KeyS',dash:'KeyD'}
  const load=map=>bindings({read:k=>k==='bindings'?JSON.stringify(map):null}).map
  assert.deepEqual(load(old),defaults)
  assert.deepEqual(load({...old,left:'KeyZ',dash:'KeyP'}),{...defaults,left:'KeyZ',attack:'KeyA',dash:'KeyP'})
})
