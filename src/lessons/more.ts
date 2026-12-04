import type { Lesson, Params, SeqMessage, Status, Step } from '../story/types'
import { actor, chip, m, route, sequence } from './helpers'

/* ---------- 13: what can a transaction see? ---------- */

function isolationStory(p: Params): Step[] {
  const repeatable = p.level === 'repeatable'
  const sent: SeqMessage[] = []
  const steps: Step[] = []
  let first: number | null = null
  let second: number | null = null
  const push = (key: string, tag: Step['tag'], a: [Status, string | undefined], db: [Status, string | undefined], b: [Status, string | undefined]) =>
    steps.push({
      key,
      tag,
      scene: sequence([actor('user1', a[0], a[1] ? chip(a[1]) : undefined), actor('db', db[0], db[1] ? chip(db[1]) : undefined), actor('user2', b[0], b[1] ? chip(b[1]) : undefined)], sent, 5),
      metrics: [m('firstRead', first, 'count', first === null ? 'idle' : 'ok'), m('secondRead', second, 'count', second === null ? 'idle' : second === first ? 'ok' : 'fail')],
    })

  push('start', 'trigger', ['running', 'chips.txOpen'], ['idle', 'chips.price10'], ['idle', undefined])
  first = 10
  sent.push({ from: 0, to: 1, label: 'SELECT price', kind: 'ok' })
  sent.push({ from: 1, to: 0, label: '10', kind: 'ok' })
  push('read1', 'build', ['running', 'chips.saw10'], ['ok', 'chips.price10'], ['idle', undefined])
  sent.push({ from: 2, to: 1, label: 'UPDATE 12 + COMMIT', kind: 'ok' })
  push('update', 'deploy', ['running', 'chips.saw10'], ['ok', 'chips.price12'], ['ok', 'chips.committed'])
  sent.push({ from: 0, to: 1, label: 'SELECT price', kind: 'ok' })
  second = repeatable ? 10 : 12
  sent.push({ from: 1, to: 0, label: String(second), kind: repeatable ? 'ok' : 'warn' })
  push(repeatable ? 'snapshot' : 'changed', repeatable ? 'result' : 'problem', ['ok', repeatable ? 'chips.saw10' : 'chips.saw12'], ['ok', 'chips.price12'], ['ok', 'chips.committed'])
  push(repeatable ? 'whySnapshot' : 'whyChanged', 'idea', ['ok', repeatable ? 'chips.saw10' : 'chips.saw12'], ['ok', 'chips.price12'], ['ok', 'chips.committed'])
  return steps
}

export const isolation: Lesson = {
  id: 'isolation',
  minutes: 3,
  controls: [{ id: 'level', kind: 'select', options: ['committed', 'repeatable'] }],
  defaults: { level: 'committed' },
  story: isolationStory,
}

/* ---------- 14: deadlocks ---------- */

function deadlockStory(p: Params): Step[] {
  const opposite = p.order !== 'same'
  const sent: SeqMessage[] = []
  const steps: Step[] = []
  let waiting = 0
  let aborted = 0
  const push = (key: string, tag: Step['tag'], a: [Status, string | undefined], b: [Status, string | undefined], db: Status = 'ok') =>
    steps.push({
      key,
      tag,
      scene: sequence([actor('user1', a[0], a[1] ? chip(a[1]) : undefined), actor('db', db), actor('user2', b[0], b[1] ? chip(b[1]) : undefined)], sent, 5),
      metrics: [m('waitingTx', waiting, 'count', waiting > 0 ? 'running' : 'ok'), m('abortedTx', aborted, 'count', aborted > 0 ? 'fail' : 'ok')],
    })

  push('start', 'trigger', ['running', 'chips.needsAB'], ['running', opposite ? 'chips.needsBA' : 'chips.needsAB'], 'idle')
  sent.push({ from: 0, to: 1, label: 'LOCK A', kind: 'ok' })
  if (opposite) sent.push({ from: 2, to: 1, label: 'LOCK B', kind: 'ok' })
  push('lock', 'build', ['running', 'chips.holdsA'], ['running', opposite ? 'chips.holdsB' : 'chips.idle'])
  if (!opposite) {
    sent.push({ from: 2, to: 1, label: 'LOCK A', kind: 'warn' })
    waiting = 1
    push('wait', 'build', ['running', 'chips.holdsA'], ['running', 'chips.waiting'])
    sent.push({ from: 0, to: 1, label: 'LOCK B + COMMIT', kind: 'ok' })
    waiting = 0
    push('proceed', 'result', ['ok', 'chips.done'], ['running', 'chips.holdsA2'])
    return steps
  }
  sent.push({ from: 0, to: 1, label: 'LOCK B', kind: 'warn' })
  waiting = 1
  push('wait1', 'problem', ['running', 'chips.waiting'], ['running', 'chips.holdsB'])
  sent.push({ from: 2, to: 1, label: 'LOCK A', kind: 'warn' })
  waiting = 2
  push('deadlock', 'problem', ['fail', 'chips.waiting'], ['fail', 'chips.waiting'], 'fail')
  aborted = 1; waiting = 0
  push('detected', 'result', ['ok', 'chips.proceeds'], ['fail', 'chips.aborted'])
  return steps
}

export const deadlock: Lesson = {
  id: 'deadlock',
  minutes: 3,
  controls: [{ id: 'order', kind: 'select', options: ['opposite', 'same'] }],
  defaults: { order: 'opposite' },
  story: deadlockStory,
}

/* ---------- 15: N+1 queries ---------- */

export const ROUND_TRIP_MS = 2
export const JOIN_MS = 3

function nPlusOneStory(p: Params): Step[] {
  const items = Number(p.items)
  const fixed = p.fixed === true
  const ids = ['app', 'db']
  const st: Record<string, Status> = {}
  const steps: Step[] = []
  const slow = (items + 1) * ROUND_TRIP_MS
  let queries = 0
  let time: number | null = null
  const push = (key: string, at: string, tag: Step['tag'], chips = {}) =>
    steps.push({
      key,
      tag,
      scene: route(ids, st, at, fixed && queries > 0 ? 'JOIN' : 'query', chips),
      metrics: [m('queries', queries, 'count', queries > 5 ? 'fail' : queries > 0 ? 'ok' : 'idle'), m('time', time, 'ms', time === null ? 'idle' : time > 20 ? 'fail' : 'ok')],
      params: { items, queries: items + 1, slow, join: JOIN_MS, rt: ROUND_TRIP_MS },
    })

  st.app = 'running'
  push('ask', 'app', 'trigger')
  st.app = 'ok'; st.db = 'running'
  if (fixed) {
    queries = 1; time = JOIN_MS
    push('join', 'db', 'build', { db: chip('chips.oneQuery') })
    st.db = 'ok'
    push('fixedResult', 'app', 'result', { db: chip('chips.oneQuery') })
    return steps
  }
  queries = 1; time = ROUND_TRIP_MS
  push('list', 'db', 'build', { db: chip('chips.queries', { n: 1 }) })
  queries = items + 1; time = slow
  push('loop', 'db', 'problem', { db: chip('chips.queries', { n: items + 1 }) })
  st.db = 'ok'
  push('cost', 'app', 'idea', { db: chip('chips.queries', { n: items + 1 }) })
  return steps
}

export const nPlusOne: Lesson = {
  id: 'n-plus-one',
  minutes: 3,
  controls: [{ id: 'items', kind: 'slider', min: 5, max: 50, step: 5, unit: 'count' }, { id: 'fixed', kind: 'toggle' }],
  defaults: { items: 20, fixed: false },
  story: nPlusOneStory,
}

/* ---------- 16: SQL injection ---------- */

export const TOTAL_USERS = 3

function injectionStory(p: Params): Step[] {
  const safe = p.safe === true
  const ids = ['client', 'app', 'db']
  const st: Record<string, Status> = {}
  const steps: Step[] = []
  let rows: number | null = null
  const push = (key: string, at: string, tag: Step['tag'], chips = {}) =>
    steps.push({
      key,
      tag,
      scene: route(ids, st, at, safe ? 'data' : 'text', chips),
      metrics: [m('rowsReturned', rows, 'count', rows === null ? 'idle' : rows > 0 && !safe ? 'fail' : 'ok')],
      params: { total: TOTAL_USERS },
    })

  st.client = 'running'
  push('input', 'client', 'trigger', { client: chip('chips.oddInput') })
  st.client = 'ok'; st.app = 'running'
  if (safe) {
    push('param', 'app', 'build', { app: chip('chips.separate') })
    st.app = 'ok'; st.db = 'ok'; rows = 0
    push('safeResult', 'db', 'result', { db: chip('chips.noMatch') })
    return steps
  }
  push('concat', 'app', 'build', { app: chip('chips.glued') })
  st.app = 'ok'; st.db = 'fail'; rows = TOTAL_USERS
  push('leak', 'db', 'problem', { db: chip('chips.allRows') })
  push('whyLeak', 'client', 'idea', { db: chip('chips.allRows') })
  return steps
}

export const sqlInjection: Lesson = {
  id: 'sql-injection',
  minutes: 3,
  controls: [{ id: 'safe', kind: 'toggle' }],
  defaults: { safe: false },
  story: injectionStory,
}
