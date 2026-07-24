import { describe, it, expect } from 'vitest'
import {
  getElementWeight,
  classifyLoad,
  calculateLoadAnalysis,
  normalizeBalconyConfig,
  normalizeElement,
  getElementPolygon,
  getElementFootprint,
  polygonArea,
  polygonRectIntersectionArea
} from '@/utils/load'
import { generateShoppingList } from '@/utils/space'
import { DEFAULT_ALLOWED_LOAD } from '@/types'
import type { CanvasElement, BalconyConfig, Season } from '@/types'

const spring: Season = 'spring'

function makeElement(overrides: Partial<CanvasElement> = {}): CanvasElement {
  return {
    id: 'e1',
    type: 'plant',
    plantId: 'p1',
    x: 0,
    y: 0,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    width: 25,
    height: 25,
    season: spring,
    name: '月季',
    icon: '🌱',
    price: 58,
    weightKg: 8,
    ...overrides
  }
}

describe('getElementWeight', () => {
  it('returns element.weightKg when present', () => {
    expect(getElementWeight(makeElement({ weightKg: 42 }))).toBe(42)
  })

  it('falls back to plant catalog weight for plants without weightKg', () => {
    const el = makeElement({ weightKg: undefined, plantId: 'p6' })
    expect(getElementWeight(el)).toBe(20)
  })

  it('falls back to furniture weight for non-plant elements by name+type', () => {
    const el = makeElement({
      type: 'table',
      plantId: undefined,
      name: '小方桌',
      weightKg: undefined
    })
    expect(getElementWeight(el)).toBe(10)
  })

  it('returns 0 for unknown elements', () => {
    const el = makeElement({ plantId: 'nope', name: '不存在', weightKg: undefined })
    expect(getElementWeight(el)).toBe(0)
  })

  it('treats NaN as missing and clamps negative weights to zero', () => {
    expect(getElementWeight(makeElement({ weightKg: NaN }))).toBe(8)
    expect(getElementWeight(makeElement({ weightKg: -5 }))).toBe(0)
  })
})

describe('classifyLoad boundary semantics', () => {
  it('classifies safe strictly below 80%', () => {
    expect(classifyLoad(199, 250)).toBe('safe')
    expect(classifyLoad(0, 250)).toBe('safe')
  })

  it('classifies warning at exactly 80% (boundary inclusive)', () => {
    expect(classifyLoad(200, 250)).toBe('warning')
  })

  it('classifies warning between 80% (inclusive) and 100% (exclusive)', () => {
    expect(classifyLoad(201, 250)).toBe('warning')
    expect(classifyLoad(249, 250)).toBe('warning')
  })

  it('classifies danger at exactly 100% (boundary inclusive)', () => {
    expect(classifyLoad(250, 250)).toBe('danger')
  })

  it('classifies danger above 100%', () => {
    expect(classifyLoad(251, 250)).toBe('danger')
  })

  it('returns danger for non-positive allowedLoad', () => {
    expect(classifyLoad(0, 0)).toBe('danger')
    expect(classifyLoad(10, -1)).toBe('danger')
  })
})

describe('polygon footprint geometry', () => {
  it('returns 4 corners forming a w*h rect for unrotated elements', () => {
    const el = makeElement({ x: 10, y: 20, width: 60, height: 40 })
    const poly = getElementPolygon(el)
    expect(poly.length).toBe(4)
    expect(poly[0]).toEqual({ x: 10, y: 20 })
    expect(poly[1]).toEqual({ x: 70, y: 20 })
    expect(poly[2]).toEqual({ x: 70, y: 60 })
    expect(poly[3]).toEqual({ x: 10, y: 60 })
    expect(polygonArea(poly)).toBeCloseTo(2400, 5)
  })

  it('applies scaleX/scaleY to polygon dimensions', () => {
    const el = makeElement({ x: 0, y: 0, width: 50, height: 30, scaleX: 2, scaleY: 1.5 })
    const poly = getElementPolygon(el)
    expect(poly[1].x - poly[0].x).toBeCloseTo(100, 5)
    expect(poly[2].y - poly[1].y).toBeCloseTo(45, 5)
    expect(polygonArea(poly)).toBeCloseTo(4500, 5)
  })

  it('preserves polygon area under 45° rotation (area conservation)', () => {
    const el = makeElement({ x: 25, y: 25, width: 50, height: 50, rotation: 45 })
    const poly = getElementPolygon(el)
    expect(polygonArea(poly)).toBeCloseTo(2500, 5)
  })

  it('expands axis-aligned bounding box under 45° rotation', () => {
    const unrotated = makeElement({ x: 25, y: 25, width: 50, height: 50, rotation: 0 })
    const rotated = makeElement({ x: 0, y: 0, width: 50, height: 50, rotation: 45 })
    const fpU = getElementFootprint(unrotated)
    const fpR = getElementFootprint(rotated)
    expect(fpU.width).toBeCloseTo(50, 5)
    expect(fpU.height).toBeCloseTo(50, 5)
    // A 50x50 square rotated 45° has bbox = 50*sqrt(2) ≈ 70.71
    expect(fpR.width).toBeCloseTo(50 * Math.SQRT2, 2)
    expect(fpR.height).toBeCloseTo(50 * Math.SQRT2, 2)
  })

  it('polygonRectIntersectionArea matches AABB for unrotated rect fully inside cell', () => {
    const el = makeElement({ x: 10, y: 10, width: 30, height: 30 })
    const poly = getElementPolygon(el)
    const area = polygonRectIntersectionArea(poly, 0, 0, 50, 50)
    expect(area).toBeCloseTo(900, 5)
  })

  it('polygonRectIntersectionArea clips rect partially outside cell', () => {
    const el = makeElement({ x: 25, y: 25, width: 50, height: 50 })
    const poly = getElementPolygon(el)
    // Cell 0,0 is [0,50]x[0,50]; rect [25,75]x[25,75] intersects in a 25x25 corner
    const area = polygonRectIntersectionArea(poly, 0, 0, 50, 50)
    expect(area).toBeCloseTo(625, 5)
  })

  it('polygonRectIntersectionArea returns 0 for disjoint rect', () => {
    const el = makeElement({ x: 200, y: 200, width: 50, height: 50 })
    const poly = getElementPolygon(el)
    expect(polygonRectIntersectionArea(poly, 0, 0, 50, 50)).toBe(0)
  })

  it('polygonRectIntersectionArea correctly clips a 45° rotated square to a cell', () => {
    // 50x50 anchor at (0,0), rotated 45° (clockwise in y-down screen space).
    // Corners: tl=(0,0), tr=(35.36,35.36), br=(0,70.71), bl=(-35.36,35.36).
    // Clipping to cell [0,50]x[0,50] yields polygon:
    //   (0,0),(35.36,35.36),(20.71,50),(0,50),(0,35.36)
    // Shoelace area = |2803.5 - 732.3|/2 ≈ 1035.5 cm².
    const el = makeElement({ x: 0, y: 0, width: 50, height: 50, rotation: 45 })
    const poly = getElementPolygon(el)
    const area = polygonRectIntersectionArea(poly, 0, 0, 50, 50)
    expect(area).toBeCloseTo(1035.5, 0)
  })
})

describe('calculateLoadAnalysis', () => {
  const baseConfig: BalconyConfig = {
    length: 4,
    width: 2,
    orientation: 'south',
    floor: 5,
    gridSize: 20,
    allowedLoad: 250
  }

  it('returns zero and safe for empty layout', () => {
    const r = calculateLoadAnalysis([], baseConfig)
    expect(r.totalWeight).toBe(0)
    expect(r.averageLoad).toBe(0)
    expect(r.maxLocalLoad).toBe(0)
    expect(r.overallStatus).toBe('safe')
    expect(r.dangerCount).toBe(0)
    expect(r.warningCount).toBe(0)
    expect(r.totalArea).toBeCloseTo(8, 5)
  })

  it('uses default allowed load when missing in config', () => {
    const legacyConfig = { ...baseConfig, allowedLoad: undefined as unknown as number }
    const r = calculateLoadAnalysis([], legacyConfig)
    expect(r.allowedLoad).toBe(DEFAULT_ALLOWED_LOAD)
  })

  it('sums total weight from elements', () => {
    const elements = [
      makeElement({ weightKg: 10, id: 'a' }),
      makeElement({ weightKg: 15, id: 'b' })
    ]
    const r = calculateLoadAnalysis(elements, baseConfig)
    expect(r.totalWeight).toBe(25)
    expect(r.averageLoad).toBeCloseTo(25 / 8, 5)
  })

  it('flags a concentrated heavy element as a danger cell', () => {
    const heavy = makeElement({
      weightKg: 100,
      width: 50,
      height: 50,
      x: 0,
      y: 0
    })
    const r = calculateLoadAnalysis([heavy], baseConfig)
    expect(r.totalWeight).toBe(100)
    expect(r.maxLocalLoad).toBeCloseTo(100 / 0.25, 5)
    const dangerCells = r.cells.filter(c => c.status === 'danger')
    expect(dangerCells.length).toBe(1)
    expect(dangerCells[0].col).toBe(0)
    expect(dangerCells[0].row).toBe(0)
    expect(r.overallStatus).toBe('danger')
    expect(r.dangerCount).toBe(1)
  })

  it('flags warning for concentrated element between 80% and 100%', () => {
    const medium = makeElement({
      weightKg: 55,
      width: 50,
      height: 50,
      x: 0,
      y: 0
    })
    const r = calculateLoadAnalysis([medium], baseConfig)
    expect(r.maxLocalLoad).toBeCloseTo(220, 5)
    expect(r.cells.find(c => c.col === 0 && c.row === 0)?.status).toBe('warning')
    expect(r.overallStatus).toBe('warning')
  })

  it('flags danger when a cell reaches exactly 100% of allowed load', () => {
    // 62.5 kg on 0.25 m² = 250 kg/㎡ = exactly allowedLoad
    const exact = makeElement({
      weightKg: 62.5,
      width: 50,
      height: 50,
      x: 0,
      y: 0
    })
    const r = calculateLoadAnalysis([exact], baseConfig)
    expect(r.maxLocalLoad).toBeCloseTo(250, 5)
    expect(r.cells.find(c => c.col === 0 && c.row === 0)?.status).toBe('danger')
  })

  it('distributes weight of an element spanning multiple cells', () => {
    const wide = makeElement({
      weightKg: 100,
      width: 100,
      height: 50,
      x: 0,
      y: 0
    })
    const r = calculateLoadAnalysis([wide], baseConfig)
    expect(r.totalWeight).toBe(100)
    const col0 = r.cells.find(c => c.col === 0 && c.row === 0)
    const col1 = r.cells.find(c => c.col === 1 && c.row === 0)
    expect(col0?.weightKg).toBeCloseTo(50, 5)
    expect(col1?.weightKg).toBeCloseTo(50, 5)
    expect(col0?.loadKgPerM2).toBeCloseTo(200, 5)
    expect(col1?.loadKgPerM2).toBeCloseTo(200, 5)
  })

  it('respects scaleX/scaleY for footprint', () => {
    const el = makeElement({
      weightKg: 100,
      width: 50,
      height: 50,
      scaleX: 2,
      scaleY: 1,
      x: 0,
      y: 0
    })
    const r = calculateLoadAnalysis([el], baseConfig)
    const col0 = r.cells.find(c => c.col === 0 && c.row === 0)
    const col1 = r.cells.find(c => c.col === 1 && c.row === 0)
    expect(col0?.weightKg).toBeCloseTo(50, 5)
    expect(col1?.weightKg).toBeCloseTo(50, 5)
  })

  it('rotated 45° square distributes weight over the real rotated footprint, not AABB', () => {
    // 100 kg on 50x50 (0.25 m²). Anchor at (50,0), rotated 45° clockwise.
    // Corners: tl=(50,0), tr=(85.36,35.36), br=(50,70.71), bl=(14.64,35.36).
    // Fully on-canvas (x 14.6–85.4, y 0–70.7), spanning cols 0–1, rows 0–1.
    const rotated = makeElement({
      weightKg: 100,
      width: 50,
      height: 50,
      rotation: 45,
      x: 50,
      y: 0
    })
    const r = calculateLoadAnalysis([rotated], baseConfig)
    expect(r.totalWeight).toBe(100)
    // Weight touches more than one cell (diamond spreads across neighbors).
    const cellsWithWeight = r.cells.filter(c => c.weightKg > 0.01)
    expect(cellsWithWeight.length).toBeGreaterThan(1)
    // Sum of all cell weights must equal total weight (area conservation, fully on-canvas).
    const sumAll = r.cells.reduce((s, c) => s + c.weightKg, 0)
    expect(sumAll).toBeCloseTo(100, 2)
    // The rotated footprint is a diamond, so corner cells receive partial weight,
    // not the full 100 kg that an (incorrect) AABB model would put in one cell.
    for (const c of r.cells) {
      expect(c.weightKg).toBeLessThan(100)
    }
  })

  it('handles element placed at canvas edge (x=0,y=0) without negative indices', () => {
    const el = makeElement({ weightKg: 50, width: 50, height: 50, x: 0, y: 0 })
    const r = calculateLoadAnalysis([el], baseConfig)
    expect(r.cells.every(c => c.col >= 0 && c.row >= 0)).toBe(true)
    const cell00 = r.cells.find(c => c.col === 0 && c.row === 0)
    expect(cell00?.weightKg).toBeCloseTo(50, 5)
    // Cells beyond the footprint receive no weight.
    const farCell = r.cells.find(c => c.col >= 2 && c.row === 0)
    expect(farCell?.weightKg).toBe(0)
  })

  it('handles element partially extending beyond canvas right/bottom edge', () => {
    // 100x50 element placed at x=375 (canvas width = 400), so 25cm extends off-canvas.
    const el = makeElement({ weightKg: 100, width: 100, height: 50, x: 375, y: 0 })
    const r = calculateLoadAnalysis([el], baseConfig)
    // On-canvas footprint area = 25*50 = 1250 cm². Weight per cm² = 100/5000 = 0.02.
    // Last cell (col=7, covers 350-400) overlap: [375,475]∩[350,400] = [375,400] = 25cm.
    // Cell area = 50*50=2500, overlap = 25*50=1250 → weight = 25kg.
    const lastCell = r.cells.find(c => c.col === 7 && c.row === 0)
    expect(lastCell?.weightKg).toBeCloseTo(25, 5)
    // No weight on non-existent cells beyond canvas.
    const allWeights = r.cells.reduce((s, c) => s + c.weightKg, 0)
    // Only partial weight registered (25 kg on-canvas; rest is off-canvas).
    expect(allWeights).toBeCloseTo(25, 5)
  })

  it('overlapping elements sum weights on shared cells', () => {
    // Two 50x50 elements stacked at same position, each 50kg → 100kg on that cell.
    const a = makeElement({ id: 'a', weightKg: 50, width: 50, height: 50, x: 0, y: 0 })
    const b = makeElement({ id: 'b', weightKg: 50, width: 50, height: 50, x: 0, y: 0 })
    const r = calculateLoadAnalysis([a, b], baseConfig)
    expect(r.totalWeight).toBe(100)
    const cell00 = r.cells.find(c => c.col === 0 && c.row === 0)
    expect(cell00?.weightKg).toBeCloseTo(100, 5)
    expect(cell00?.loadKgPerM2).toBeCloseTo(400, 5)
    expect(r.overallStatus).toBe('danger')
  })

  it('conserves total distributed weight across cells (equals totalWeight)', () => {
    const elements = [
      makeElement({ id: 'a', weightKg: 30, x: 20, y: 10, width: 40, height: 40, rotation: 30 }),
      makeElement({ id: 'b', weightKg: 20, x: 100, y: 50, width: 60, height: 30, rotation: 15 }),
      // 80x80 @ 60° has bbox ≈ 109.3x109.3; placed at (290,90) keeps it within 400x200.
      makeElement({ id: 'c', weightKg: 50, x: 290, y: 90, width: 80, height: 80, rotation: 60 })
    ]
    const r = calculateLoadAnalysis(elements, baseConfig)
    const sumCells = r.cells.reduce((s, c) => s + c.weightKg, 0)
    // All elements are within canvas bounds, so sum of cell weights ≈ totalWeight.
    expect(sumCells).toBeCloseTo(r.totalWeight, 2)
  })

  it('marks overall warning when average load reaches 80% with no local danger', () => {
    // 32 cells (8 cols x 4 rows), place 2 elements per cell at 25 kg each = 50 kg/cell
    // = 200 kg/㎡ per cell = exactly 80% of 250 → warning, no cell reaches danger.
    const many: CanvasElement[] = []
    for (let i = 0; i < 64; i++) {
      many.push(makeElement({
        id: `e${i}`,
        weightKg: 25,
        x: (i % 8) * 50 + 5,
        y: Math.floor((i % 32) / 8) * 50 + 5,
        width: 40,
        height: 40
      }))
    }
    const r = calculateLoadAnalysis(many, baseConfig)
    expect(r.totalWeight).toBe(1600)
    expect(r.averageLoad).toBeCloseTo(200, 2)
    expect(r.dangerCount).toBe(0)
    expect(r.warningCount).toBeGreaterThan(0)
    expect(r.overallStatus).toBe('warning')
  })
})

describe('normalizeBalconyConfig', () => {
  it('applies defaults for legacy config missing allowedLoad', () => {
    const legacy = {
      length: 3,
      width: 1.5,
      orientation: 'north' as const,
      floor: 10,
      gridSize: 10
    }
    const n = normalizeBalconyConfig(legacy)
    expect(n.allowedLoad).toBe(DEFAULT_ALLOWED_LOAD)
    expect(n.length).toBe(3)
    expect(n.width).toBe(1.5)
    expect(n.orientation).toBe('north')
    expect(n.floor).toBe(10)
    expect(n.gridSize).toBe(10)
  })

  it('preserves provided allowedLoad', () => {
    const n = normalizeBalconyConfig({ allowedLoad: 350 } as Partial<BalconyConfig>)
    expect(n.allowedLoad).toBe(350)
  })

  it('falls back to defaults for invalid dimensions', () => {
    const n = normalizeBalconyConfig({ length: 0, allowedLoad: -5 } as any)
    expect(n.length).toBe(4)
    expect(n.allowedLoad).toBe(DEFAULT_ALLOWED_LOAD)
  })

  it('handles undefined input gracefully', () => {
    const n = normalizeBalconyConfig(undefined)
    expect(n.length).toBe(4)
    expect(n.width).toBe(2)
    expect(n.allowedLoad).toBe(DEFAULT_ALLOWED_LOAD)
  })
})

describe('normalizeElement (legacy compatibility)', () => {
  it('backfills weightKg from catalog when missing on legacy element', () => {
    const legacy = {
      id: 'x1',
      type: 'plant' as const,
      plantId: 'p5',
      x: 10,
      y: 20,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      width: 30,
      height: 30,
      season: spring,
      name: '龟背竹',
      icon: '🌿',
      price: 88
    }
    const n = normalizeElement(legacy)
    expect(n.weightKg).toBe(12)
  })

  it('preserves an existing explicit weightKg', () => {
    const el = makeElement({ weightKg: 99 })
    const n = normalizeElement(el)
    expect(n.weightKg).toBe(99)
  })

  it('backfills furniture weight for non-plant legacy elements', () => {
    const legacy = {
      id: 'x2',
      type: 'chair' as const,
      x: 0,
      y: 0,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      width: 50,
      height: 50,
      season: spring,
      name: '休闲椅',
      icon: '💺',
      price: 158
    }
    const n = normalizeElement(legacy)
    expect(n.weightKg).toBe(8)
  })

  it('preserves rotation/scale fields through normalization', () => {
    const legacy = {
      id: 'x3',
      type: 'plant' as const,
      plantId: 'p1',
      x: 10,
      y: 20,
      rotation: 45,
      scaleX: 1.5,
      scaleY: 0.8,
      width: 30,
      height: 30,
      season: spring,
      name: '月季',
      icon: '🌱',
      price: 58
    }
    const n = normalizeElement(legacy)
    expect(n.rotation).toBe(45)
    expect(n.scaleX).toBe(1.5)
    expect(n.scaleY).toBe(0.8)
    expect(n.weightKg).toBe(8)
  })
})

describe('generateShoppingList weight aggregation', () => {
  it('includes unitWeight and totalWeight per item', () => {
    const elements = [
      makeElement({ id: 'a', plantId: 'p1', weightKg: 8, name: '月季', type: 'plant' }),
      makeElement({ id: 'b', plantId: 'p1', weightKg: 8, name: '月季', type: 'plant' }),
      makeElement({ id: 'c', type: 'table', plantId: undefined, name: '小方桌', weightKg: 10, icon: '🪑', width: 60, height: 60 })
    ]
    const list = generateShoppingList(elements)
    const plantItem = list.find(i => i.plantId === 'p1')
    expect(plantItem?.unitWeight).toBe(8)
    expect(plantItem?.quantity).toBe(2)
    expect(plantItem?.totalWeight).toBe(16)

    const tableItem = list.find(i => i.name === '小方桌')
    expect(tableItem?.unitWeight).toBe(10)
    expect(tableItem?.totalWeight).toBe(10)
  })
})
