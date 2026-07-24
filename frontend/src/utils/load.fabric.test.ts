// @vitest-environment node
import { describe, it, expect, beforeAll } from 'vitest'
import { getElementPolygon, getElementFootprint, calculateLoadAnalysis } from '@/utils/load'
import type { CanvasElement, BalconyConfig, Season } from '@/types'

// fabric's node branch requires jsdom and assigns a global DOMParser; under Vite's
// transform this global doesn't stick. Pre-create a jsdom window/document so fabric
// takes the browser branch instead (line 13 of fabric.js), avoiding the node shim.
let fabric: any
beforeAll(async () => {
  const { JSDOM } = await import('jsdom')
  const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', { pretendToBeVisual: true })
  const w = dom.window
  const globals = [
    'window', 'document', 'DOMParser', 'HTMLElement', 'HTMLDocument',
    'Document', 'Element', 'Node', 'Image', 'XMLSerializer', 'CSSStyleDeclaration',
    'Event', 'CustomEvent', 'MouseEvent', 'PointerEvent', 'TouchEvent', 'WheelEvent',
    'getComputedStyle'
  ]
  for (const key of globals) {
    // @ts-expect-error - polyfilling globals for fabric
    globalThis[key] = (w as any)[key]
  }
  const mod = await import('fabric')
  fabric = mod.fabric
})

const spring: Season = 'spring'

function makeEl(overrides: Partial<CanvasElement>): CanvasElement {
  return {
    id: 'e1', type: 'plant', plantId: 'p1',
    x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1,
    width: 50, height: 50, season: spring,
    name: 'probe', icon: 'X', price: 0, weightKg: 100, ...overrides
  }
}

function makeFabricGroup(el: CanvasElement) {
  // strokeWidth:0 so the group's logical size matches element.width/height exactly;
  // we are calibrating the rotation/scale/position transform, not stroke padding.
  const rect = new fabric.Rect({
    left: 0, top: 0, width: el.width, height: el.height,
    fill: 'red', strokeWidth: 0, selectable: false, evented: false
  })
  const text = new fabric.Text(el.icon, {
    left: el.width / 2, top: el.height / 2,
    fontSize: Math.min(el.width, el.height) * 0.4,
    originX: 'center', originY: 'center',
    selectable: false, evented: false
  })
  return new fabric.Group([rect, text], {
    left: el.x, top: el.y,
    angle: el.rotation,
    scaleX: el.scaleX, scaleY: el.scaleY
  })
}

function cornersFromFabric(g: any): Array<[number, number]> {
  g.setCoords()
  const o = g.oCoords
  return [
    [o.tl.x, o.tl.y],
    [o.tr.x, o.tr.y],
    [o.br.x, o.br.y],
    [o.bl.x, o.bl.y]
  ]
}

describe('getElementPolygon vs fabric oCoords (real canvas coordinate calibration)', () => {
  const cases: Array<{ name: string; el: CanvasElement }> = [
    { name: 'unrotated 50x50 at origin', el: makeEl({ x: 0, y: 0 }) },
    { name: 'unrotated 50x50 at (100,200)', el: makeEl({ x: 100, y: 200 }) },
    { name: 'rotated 15° at (50,50)', el: makeEl({ x: 50, y: 50, rotation: 15 }) },
    { name: 'rotated 30° at (0,0)', el: makeEl({ x: 0, y: 0, rotation: 30 }) },
    { name: 'rotated 45° at (0,0)', el: makeEl({ x: 0, y: 0, rotation: 45 }) },
    { name: 'rotated 90° at (25,25)', el: makeEl({ x: 25, y: 25, rotation: 90 }) },
    { name: 'rotated -30° at (80,80)', el: makeEl({ x: 80, y: 80, rotation: -30 }) },
    { name: 'rotated -45° at (0,0)', el: makeEl({ x: 0, y: 0, rotation: -45 }) },
    { name: 'scaled 2x1 at (0,0)', el: makeEl({ x: 0, y: 0, scaleX: 2, scaleY: 1 }) },
    { name: 'scaled 1x2 at (10,10)', el: makeEl({ x: 10, y: 10, scaleX: 1, scaleY: 2 }) },
    { name: 'scaled 1.5x + rotated 30°', el: makeEl({ x: 30, y: 30, scaleX: 1.5, scaleY: 1.5, rotation: 30 }) },
    { name: 'non-square 80x30 rotated 60°', el: makeEl({ x: 290, y: 90, width: 80, height: 30, rotation: 60 }) }
  ]

  for (const { name, el } of cases) {
    it(`matches fabric oCoords: ${name}`, () => {
      const g = makeFabricGroup(el)
      const expected = cornersFromFabric(g)
      const actual = getElementPolygon(el).map(p => [p.x, p.y] as [number, number])
      for (let i = 0; i < 4; i++) {
        expect(actual[i][0], `corner ${i} x`).toBeCloseTo(expected[i][0], 1)
        expect(actual[i][1], `corner ${i} y`).toBeCloseTo(expected[i][1], 1)
      }
    })
  }

  it('matches fabric after interactive centered rotation (fabric re-positions anchor)', () => {
    // Simulate what fabric does when a user rotates around the center: it keeps
    // the center fixed and updates left/top. We replicate by building a group
    // at (0,0), rotating it centered, and reading back the resulting left/top/angle.
    const g = makeFabricGroup(makeEl({ x: 0, y: 0 }))
    g.centeredRotation = true
    g.rotate(45)
    g.setCoords()
    const after: CanvasElement = {
      ...makeEl({ x: g.left, y: g.top, rotation: g.angle, scaleX: g.scaleX, scaleY: g.scaleY })
    }
    const expected = cornersFromFabric(g)
    const actual = getElementPolygon(after).map(p => [p.x, p.y] as [number, number])
    for (let i = 0; i < 4; i++) {
      expect(actual[i][0]).toBeCloseTo(expected[i][0], 1)
      expect(actual[i][1]).toBeCloseTo(expected[i][1], 1)
    }
  })

  it('footprint AABB matches getBoundingRect for a rotated element', () => {
    const el = makeEl({ x: 10, y: 20, width: 60, height: 40, rotation: 35 })
    const g = makeFabricGroup(el)
    const br = g.getBoundingRect()
    const fp = getElementFootprint(el)
    expect(fp.x).toBeCloseTo(br.left, 1)
    expect(fp.y).toBeCloseTo(br.top, 1)
    expect(fp.width).toBeCloseTo(br.width, 1)
    expect(fp.height).toBeCloseTo(br.height, 1)
  })

  it('distributed cell weights sum to total weight for a rotated non-square on canvas', () => {
    const config: BalconyConfig = {
      length: 4, width: 2, orientation: 'south', floor: 5, gridSize: 20, allowedLoad: 250
    }
    const el = makeEl({ x: 290, y: 90, width: 80, height: 30, rotation: 60, weightKg: 50 })
    // Verify all 4 corners are on the canvas (0..400 x 0..200).
    const poly = getElementPolygon(el)
    for (const p of poly) {
      expect(p.x).toBeGreaterThanOrEqual(-0.01)
      expect(p.x).toBeLessThanOrEqual(400 + 0.01)
      expect(p.y).toBeGreaterThanOrEqual(-0.01)
      expect(p.y).toBeLessThanOrEqual(200 + 0.01)
    }
    const r = calculateLoadAnalysis([el], config)
    const sumCells = r.cells.reduce((s, c) => s + c.weightKg, 0)
    expect(sumCells).toBeCloseTo(50, 2)
  })
})
