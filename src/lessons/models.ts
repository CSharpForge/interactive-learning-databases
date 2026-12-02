import type { FleetServer, Hue, Lesson, Params, SeqMessage, Status, Step } from '../story/types'
import { actor, chip, m, sequence } from './helpers'

/* ---------- 7: relational tables or documents ---------- */

function modelStory(p: Params): Step[] {
  const doc = p.model === 'document'
  const sent: SeqMessage[] = []
  const steps: Step[] = []
  let readMs: number | null = null
  let tables: number | null = null
  let updates: number | null = null

  const push = (key: string, tag: Step['tag'], app: Status, db: Status, text?: string) =>
    steps.push({
      key, tag, text,
      scene: sequence([actor('app', app), actor('db', db, chip(doc ? 'chips.oneCollection' : 'chips.threeTables'))], sent, 4),
      metrics: [m('readMs', readMs, 'ms', readMs === null ? 'idle' : 'ok'), m('tables', tables, 'count', tables === null ? 'idle' : 'ok'), m('rowsUpdated', updates, 'count', updates === null ? 'idle' : updates > 10 ? 'fail' : 'ok')],
      params: { copies: 500 },
    })

  push('ask', 'trigger', 'running', 'idle')
  if (doc) {
    sent.push({ from: 0, to: 1, label: 'GET', kind: 'ok' }, { from: 1, to: 0, label: 'DOC', kind: 'ok' })
    readMs = 3; tables = 1
    push('readDoc', 'result', 'ok', 'ok')
  } else {
    sent.push({ from: 0, to: 1, label: 'JOIN', kind: 'ok' }, { from: 1, to: 0, label: 'ROWS', kind: 'ok' })
    readMs = 12; tables = 3
    push('readRel', 'result', 'ok', 'ok')
  }
  push('rename', 'build', 'running', 'idle')
  if (doc) {
    sent.push({ from: 0, to: 1, label: 'UPDATE×500', kind: 'warn' })
    updates = 500
    push('updateDoc', 'problem', 'running', 'fail')
  } else {
    sent.push({ from: 0, to: 1, label: 'UPDATE', kind: 'ok' })
    updates = 1
    push('updateRel', 'result', 'ok', 'ok')
  }
  push('why', 'idea', doc ? 'running' : 'ok', doc ? 'fail' : 'ok', doc ? 'whyDoc' : 'whyRel')
  return steps
}

export const model: Lesson = {
  id: 'model',
  minutes: 3,
  controls: [{ id: 'model', kind: 'select', options: ['relational', 'document'] }],
  defaults: { model: 'relational' },
  story: modelStory,
}

/* ---------- 8: consistency or availability ---------- */

const CLIENT = { id: 'client', icon: 'users', hue: 'violet' as Hue }

function consistencyStory(p: Params): Step[] {
  const cp = p.choice !== 'availability'
  const steps: Step[] = []

  const push = (key: string, tag: Step['tag'], nodes: [Status, string][], avail: number, correct: number, diverged: number, hub: Status, text?: string) => {
    const servers: FleetServer[] = nodes.map(([status, c], i) => ({ id: `node${i + 1}`, icon: 'cache', hue: 'butter', status, traffic: status === 'fail' || status === 'skipped' ? 0 : 1, chip: chip(c, { n: key.includes('rite') ? 2 : 1 }) }))
    steps.push({
      key, tag, text,
      scene: { kind: 'fleet', lb: { ...CLIENT, status: hub }, servers },
      metrics: [m('writesAccepted', avail, 'pct', avail === 100 ? 'ok' : 'fail'), m('readsCorrect', correct, 'pct', correct === 100 ? 'ok' : 'fail'), m('diverged', diverged, 'count', diverged > 0 ? 'fail' : 'ok')],
      params: {},
    })
  }
  const v1: [Status, string] = ['ok', 'chips.v1']
  push('normal', 'trigger', [v1, v1, v1], 100, 100, 0, 'ok')
  push('partition', 'problem', [v1, v1, ['fail', 'chips.cutOff']], 100, 100, 0, 'running')
  if (cp) {
    push('writeCp', 'build', [v1, v1, ['fail', 'chips.refused']], 0, 100, 0, 'fail')
    push('readCp', 'result', [v1, v1, ['fail', 'chips.refused']], 0, 100, 0, 'ok')
    push('healCp', 'result', [v1, v1, v1], 100, 100, 0, 'ok')
  } else {
    push('writeAp', 'build', [v1, v1, ['running', 'chips.v2']], 100, 100, 1, 'running')
    push('readAp', 'problem', [v1, v1, ['running', 'chips.v2']], 100, 50, 1, 'fail')
    push('healAp', 'result', [['ok', 'chips.v2'], ['ok', 'chips.v2'], ['ok', 'chips.v2']], 100, 100, 0, 'ok')
  }
  push('why', 'idea', cp ? [v1, v1, v1] : [['ok', 'chips.v2'], ['ok', 'chips.v2'], ['ok', 'chips.v2']], 100, 100, 0, 'ok', cp ? 'whyCp' : 'whyAp')
  return steps
}

export const consistency: Lesson = {
  id: 'consistency',
  minutes: 3,
  controls: [{ id: 'choice', kind: 'select', options: ['consistency', 'availability'] }],
  defaults: { choice: 'consistency' },
  story: consistencyStory,
}

/* ---------- 9: row store or column store ---------- */

const COLUMNS = ['id', 'name', 'city', 'price']

function storeStory(p: Params): Step[] {
  const column = p.store === 'column'
  const steps: Step[] = []

  const push = (key: string, tag: Step['tag'], reading: (i: number) => boolean, read: number | null, secs: number | null, text?: string) => {
    const servers: FleetServer[] = COLUMNS.map((c, i) => ({ id: `col${c}`, icon: 'doc', hue: i === 3 ? 'mint' : 'butter', status: reading(i) ? 'running' : read === null ? 'idle' : 'skipped', stack: reading(i) ? 6 : 0, traffic: reading(i) ? 1 : 0, chip: chip(reading(i) ? 'chips.readAll' : read === null ? 'chips.mb100' : 'chips.skipped') }))
    steps.push({
      key, tag, text,
      scene: { kind: 'fleet', lb: { id: 'query', icon: 'terminal', hue: 'violet', status: read === null ? 'idle' : 'running', chip: chip('chips.avgPrice') }, servers },
      metrics: [m('dataRead', read, 'MB', read === null ? 'idle' : read > 100 ? 'fail' : 'ok'), m('time', secs, 's', secs === null ? 'idle' : secs > 1 ? 'fail' : 'ok'), m('columnsRead', read === null ? null : column ? 1 : 4, 'count', read === null ? 'idle' : 'ok')],
      params: {},
    })
  }

  push('table', 'trigger', () => false, null, null)
  push('query', 'build', () => false, null, null)
  if (column) {
    push('readCol', 'build', (i) => i === 3, 100, 1)
    push('resultCol', 'result', (i) => i === 3, 100, 1)
  } else {
    push('readRow', 'build', () => true, 400, 4)
    push('resultRow', 'problem', () => true, 400, 4)
  }
  push('why', 'idea', column ? (i) => i === 3 : () => true, column ? 100 : 400, column ? 1 : 4, column ? 'whyCol' : 'whyRow')
  return steps
}

export const rowColumn: Lesson = {
  id: 'row-column',
  minutes: 3,
  controls: [{ id: 'store', kind: 'select', options: ['row', 'column'] }],
  defaults: { store: 'row' },
  story: storeStory,
}
