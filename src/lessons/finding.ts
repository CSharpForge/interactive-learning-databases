import type { FleetServer, Lesson, Params, StackLayer, Status, Step } from '../story/types'
import { chip, m } from './helpers'

const QUERY = { id: 'query', icon: 'terminal', hue: 'violet' as const }

/* ---------- 1: index or full scan ---------- */

function scanStory(p: Params): Step[] {
  const rows = Number(p.rows)
  const indexed = p.index === true
  const levels = Math.max(2, Math.ceil(Math.log(rows) / Math.log(100)))
  const steps: Step[] = []
  const FOUND = 3 // the matching row lives on page 3

  const push = (key: string, tag: Step['tag'], o: { pages: (i: number) => Status; chips: (i: number) => string; read: number | null; time: number | null; touched: number | null; hub: Status; hubChip?: string; text?: string }) => {
    const servers: FleetServer[] = [1, 2, 3, 4].map((n, i) => ({
      id: `page${n}`, icon: 'doc', hue: 'butter', status: o.pages(i), traffic: o.pages(i) === 'idle' || o.pages(i) === 'skipped' ? 0 : 1,
      stack: o.pages(i) === 'idle' || o.pages(i) === 'skipped' ? 0 : 6, chip: chip(o.chips(i)),
    }))
    steps.push({
      key, tag, text: o.text,
      scene: { kind: 'fleet', lb: { ...QUERY, status: o.hub, chip: o.hubChip ? chip(o.hubChip) : undefined }, servers },
      metrics: [m('rowsRead', o.read, 'num', o.read === null ? 'idle' : o.read > 100000 ? 'fail' : 'ok'), m('time', o.time, 'ms', o.time === null ? 'idle' : o.time > 100 ? 'fail' : 'ok'), m('pagesTouched', o.touched, 'count', o.touched === null ? 'idle' : 'ok')],
      params: { rows, rowsFmt: rows.toLocaleString('en-US'), levels, ms: Math.round(rows / 1000) },
    })
  }

  push('ask', 'trigger', { pages: () => 'idle', chips: () => 'chips.pageIdle', read: null, time: null, touched: null, hub: 'running', hubChip: 'chips.where' })
  if (indexed) {
    push('lookup', 'build', { pages: () => 'skipped', chips: () => 'chips.pageIdle', read: levels, time: 1, touched: levels, hub: 'running', hubChip: 'chips.useIndex', text: 'lookupIndex' })
    push('jump', 'build', { pages: (i) => (i === FOUND - 1 ? 'running' : 'skipped'), chips: (i) => (i === FOUND - 1 ? 'chips.readThis' : 'chips.skipped'), read: levels + 1, time: 1, touched: levels + 1, hub: 'running', text: 'jumpPage' })
    push('resultIdx', 'result', { pages: (i) => (i === FOUND - 1 ? 'ok' : 'skipped'), chips: (i) => (i === FOUND - 1 ? 'chips.found' : 'chips.skipped'), read: levels + 1, time: 1, touched: levels + 1, hub: 'ok' })
    push('whyIdx', 'idea', { pages: (i) => (i === FOUND - 1 ? 'ok' : 'skipped'), chips: (i) => (i === FOUND - 1 ? 'chips.found' : 'chips.skipped'), read: levels + 1, time: 1, touched: levels + 1, hub: 'ok' })
  } else {
    push('scan', 'build', { pages: (i) => (i === 0 ? 'running' : 'idle'), chips: (i) => (i === 0 ? 'chips.reading' : 'chips.pageIdle'), read: Math.round(rows / 4), time: Math.round(rows / 4000), touched: 1, hub: 'running', text: 'scanPages' })
    push('scanDone', 'build', { pages: (i) => (i < FOUND ? 'ok' : 'idle'), chips: (i) => (i === FOUND - 1 ? 'chips.found' : i < FOUND ? 'chips.read' : 'chips.pageIdle'), read: Math.round((rows / 4) * FOUND), time: Math.round((rows / 4000) * FOUND), touched: FOUND, hub: 'running', text: 'scanFound' })
    push('resultScan', 'problem', { pages: (i) => (i < FOUND ? 'ok' : 'idle'), chips: (i) => (i === FOUND - 1 ? 'chips.found' : i < FOUND ? 'chips.read' : 'chips.pageIdle'), read: Math.round((rows / 4) * FOUND), time: Math.round((rows / 4000) * FOUND), touched: FOUND, hub: 'fail' })
    push('whyScan', 'idea', { pages: (i) => (i < FOUND ? 'ok' : 'idle'), chips: (i) => (i === FOUND - 1 ? 'chips.found' : i < FOUND ? 'chips.read' : 'chips.pageIdle'), read: Math.round((rows / 4) * FOUND), time: Math.round((rows / 4000) * FOUND), touched: FOUND, hub: 'fail' })
  }
  return steps
}

export const indexScan: Lesson = {
  id: 'index-scan',
  minutes: 3,
  controls: [{ id: 'rows', kind: 'select', options: ['1000', '100000', '10000000'] }, { id: 'index', kind: 'toggle' }],
  defaults: { rows: '100000', index: false },
  story: scanStory,
}

/* ---------- 2: B-tree ---------- */

function btreeStory(p: Params): Step[] {
  const rows = Number(p.rows)
  const levels = Math.max(2, Math.ceil(Math.log(rows) / Math.log(100)))
  const mids = levels - 2
  const ids = ['root', ...Array.from({ length: mids }, (_, i) => `b${i + 1}`), 'leaf']
  const hues = ['violet', 'sky', 'butter', 'peach', 'mint'] as const
  const steps: Step[] = []

  const push = (key: string, tag: Step['tag'], current: number | null, text?: string, params: Record<string, number> = {}) => {
    const layers: StackLayer[] = ids.map((id, i) => ({
      id, hue: hues[i % hues.length],
      status: current === null ? 'ok' : i === current ? 'running' : i < current ? 'ok' : 'skipped',
      chip: id === 'leaf' ? chip('chips.rowsLeaf') : chip('chips.children', { n: 100 }),
    }))
    const reads = current === null ? (key === 'tree' ? null : levels) : current + 1
    steps.push({
      key, tag, text,
      scene: { kind: 'stack', layers },
      metrics: [m('levels', levels, 'count', 'ok'), m('reads', reads, 'count', reads === null ? 'idle' : 'ok'), m('rows', rows, 'num', 'ok')],
      params: { levels, rows, rowsFmt: rows.toLocaleString('en-US'), ...params },
    })
  }

  push('tree', 'trigger', null)
  push('root', 'build', 0)
  for (let i = 1; i <= mids; i++) push(`down${i}`, 'build', i, 'descend', { n: i + 1, of: levels })
  push('leaf', 'result', levels - 1)
  push('result', 'idea', null, 'result')
  return steps
}

export const btree: Lesson = {
  id: 'btree',
  minutes: 3,
  controls: [{ id: 'rows', kind: 'select', options: ['1000', '1000000', '1000000000'] }],
  defaults: { rows: '1000000' },
  story: btreeStory,
}

/* ---------- 3: normalization ---------- */

function normalizationStory(p: Params): Step[] {
  const normalized = p.normalized === true
  const steps: Step[] = []

  const push = (key: string, tag: Step['tag'], o: { rows: [Status, string][]; hubChip?: string; changed: number; stale: number; copies: number; hub: Status; text?: string }) => {
    const servers: FleetServer[] = o.rows.map(([status, c], i) => ({ id: `row${i + 1}`, icon: 'doc', hue: 'sky', status, traffic: normalized ? 1 : 0, chip: chip(c) }))
    steps.push({
      key, tag, text: key === 'start' ? (normalized ? 'startOne' : 'startWide') : o.text,
      scene: { kind: 'fleet', lb: { id: normalized ? 'customers' : 'orders', icon: normalized ? 'users' : 'cache', hue: normalized ? 'violet' : 'butter', status: o.hub, chip: o.hubChip ? chip(o.hubChip) : undefined }, servers },
      metrics: [m('rowsChanged', o.changed, 'count', o.changed > 0 ? 'ok' : 'idle'), m('stale', o.stale, 'count', o.stale > 0 ? 'fail' : 'ok'), m('copies', o.copies, 'count', o.copies > 1 ? 'running' : 'ok')],
      params: {},
    })
  }
  const old = 'chips.oldAddr', fresh = 'chips.newAddr', ref = 'chips.ref'

  push('start', 'trigger', normalized
    ? { rows: [['ok', ref], ['ok', ref], ['ok', ref]], hubChip: old, changed: 0, stale: 0, copies: 1, hub: 'ok' }
    : { rows: [['ok', old], ['ok', old], ['ok', old]], changed: 0, stale: 0, copies: 3, hub: 'ok' })
  push('move', 'build', normalized
    ? { rows: [['ok', ref], ['ok', ref], ['ok', ref]], hubChip: old, changed: 0, stale: 0, copies: 1, hub: 'running' }
    : { rows: [['running', old], ['running', old], ['running', old]], changed: 0, stale: 0, copies: 3, hub: 'running' })
  if (normalized) {
    push('updateOne', 'deploy', { rows: [['ok', ref], ['ok', ref], ['ok', ref]], hubChip: fresh, changed: 1, stale: 0, copies: 1, hub: 'ok' })
    push('resultOne', 'result', { rows: [['ok', ref], ['ok', ref], ['ok', ref]], hubChip: fresh, changed: 1, stale: 0, copies: 1, hub: 'ok' })
  } else {
    push('updateWide', 'problem', { rows: [['ok', fresh], ['ok', fresh], ['fail', old]], changed: 2, stale: 1, copies: 3, hub: 'fail' })
    push('resultWide', 'problem', { rows: [['ok', fresh], ['ok', fresh], ['fail', old]], changed: 2, stale: 1, copies: 3, hub: 'fail' })
  }
  push('why', 'idea', normalized ? { rows: [['ok', ref], ['ok', ref], ['ok', ref]], hubChip: fresh, changed: 1, stale: 0, copies: 1, hub: 'ok' } : { rows: [['ok', fresh], ['ok', fresh], ['fail', old]], changed: 2, stale: 1, copies: 3, hub: 'fail' })
  return steps
}

export const normalization: Lesson = {
  id: 'normalization',
  minutes: 3,
  controls: [{ id: 'normalized', kind: 'toggle' }],
  defaults: { normalized: false },
  story: normalizationStory,
}
