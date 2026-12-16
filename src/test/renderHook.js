// Minimal hook test helper: renders hooks with react-dom/client into a tiny fake DOM,
// so hook tests run in the default node environment without jsdom.
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'

class FakeNode {
  constructor(type) { this.nodeType = type; this.childNodes = []; this.parentNode = null }
  appendChild(c) { c.parentNode = this; this.childNodes.push(c); return c }
  insertBefore(c, ref) {
    c.parentNode = this
    const i = this.childNodes.indexOf(ref)
    this.childNodes.splice(i < 0 ? this.childNodes.length : i, 0, c)
    return c
  }
  removeChild(c) { this.childNodes.splice(this.childNodes.indexOf(c), 1); c.parentNode = null; return c }
  get firstChild() { return this.childNodes[0] || null }
  get lastChild() { return this.childNodes[this.childNodes.length - 1] || null }
}

class FakeElement extends FakeNode {
  constructor(tag) {
    super(1)
    this.tagName = tag.toUpperCase()
    this.nodeName = this.tagName
    this.attributes = {}
    this.style = {}
    this.namespaceURI = 'http://www.w3.org/1999/xhtml'
  }
  setAttribute(k, v) { this.attributes[k] = v }
  removeAttribute(k) { delete this.attributes[k] }
  addEventListener() {}
  removeEventListener() {}
}

export function installFakeDom() {
  if (globalThis.document?.__fake && globalThis.document.createElement) return globalThis.document
  const doc = {
    __fake: true,
    nodeType: 9,
    createElement: tag => Object.assign(new FakeElement(tag), { ownerDocument: doc }),
    createElementNS: (ns, tag) => Object.assign(new FakeElement(tag), { ownerDocument: doc }),
    createTextNode: t => Object.assign(new FakeNode(3), { nodeValue: t, ownerDocument: doc }),
    createComment: t => Object.assign(new FakeNode(8), { nodeValue: t, ownerDocument: doc }),
    addEventListener() {},
    removeEventListener() {}
  }
  doc.documentElement = doc.createElement('html')
  doc.body = doc.createElement('body')
  globalThis.document = doc
  globalThis.window = globalThis
  globalThis.HTMLIFrameElement = class {}
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  return doc
}

/**
 * Renders `hook(props)` in a component and exposes its latest return value.
 * Returns { result: { current }, rerender(props), unmount() }.
 */
export function renderHook(hook, initialProps) {
  const doc = installFakeDom()
  const container = doc.createElement('div')
  const result = { current: null }
  function TestComponent(props) {
    result.current = hook(props)
    return null
  }
  const root = createRoot(container)
  act(() => root.render(React.createElement(TestComponent, initialProps)))
  return {
    result,
    rerender: props => act(() => root.render(React.createElement(TestComponent, props))),
    unmount: () => act(() => root.unmount())
  }
}

export { act }

/** In-memory Storage implementation. */
export function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial))
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k),
    clear: () => map.clear()
  }
}
