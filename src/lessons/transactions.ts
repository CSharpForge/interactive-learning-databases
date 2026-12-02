import type { Lesson, Params, SeqMessage, Status, Step } from '../story/types'
import { actor, chip, m, route, sequence } from './helpers'

/* ---------- 4: a transaction survives a crash ---------- */

function transferStory(p: Params): Step[] {
  const tx = p.transaction === true
  const sent: SeqMessage[] = []
  const steps: Step[] = []
  let a = 100
  const b = 100

  const push = (key: string, tag: Step['tag'], app: Status, sa: Status, sb: Status, text?: string) =>
    steps.push({
      key, tag, text,
      scene: sequence([actor('app', app), actor('a', sa, chip('chips.balance', { n: a })), actor('b', sb, chip('chips.balance', { n: b }))], sent, tx ? 3 : 2),
      metrics: [m('balanceA', a, 'count', 'ok'), m('balanceB', b, 'count', 'ok'), m('total', a + b, 'count', a + b === 200 ? 'ok' : 'fail')],
      params: { amount: 100 },
    })

  push('start', 'trigger', 'idle', 'ok', 'ok')
  sent.push({ from: 0, to: 1, label: 'DEBIT', kind: 'ok' })
  a = 0
  push('debit', 'build', 'running', 'running', 'idle', tx ? 'debitTx' : 'debit')
  sent.push({ from: 0, to: 2, label: 'CREDIT', kind: 'lost' })
  push('crash', 'problem', 'fail', 'ok', 'fail')
  if (tx) {
    sent.push({ from: 0, to: 1, label: 'ROLLBACK', kind: 'ok' })
    a = 100
    push('rollback', 'result', 'ok', 'ok', 'ok')
    push('why', 'idea', 'ok', 'ok', 'ok', 'whyTx')
  } else {
    push('lost', 'problem', 'fail', 'ok', 'fail', 'lostMoney')
    push('why', 'idea', 'fail', 'ok', 'fail', 'whyNoTx')
  }
  return steps
}

export const transfer: Lesson = {
  id: 'transfer',
  minutes: 3,
  controls: [{ id: 'transaction', kind: 'toggle' }],
  defaults: { transaction: true },
  story: transferStory,
}

/* ---------- 5: two people, one seat ---------- */

function concurrencyStory(p: Params): Step[] {
  const lock = p.locking === 'lock'
  const sent: SeqMessage[] = []
  const steps: Step[] = []
  let seats: number | null = null
  let bookings = 0

  const push = (key: string, tag: Step['tag'], u1: Status, db: Status, u2: Status, text?: string) =>
    steps.push({
      key, tag, text,
      scene: sequence([actor('user1', u1, chip('chips.alice')), actor('db', db, chip('chips.seats', { n: seats ?? 1 })), actor('user2', u2, chip('chips.bob'))], sent, 4),
      metrics: [m('seats', seats ?? 1, 'count', seats !== null && seats < 0 ? 'fail' : 'ok'), m('bookings', bookings, 'count', bookings > 1 ? 'fail' : bookings > 0 ? 'ok' : 'idle'), m('oversold', Math.max(0, bookings - 1), 'count', bookings > 1 ? 'fail' : 'ok')],
      params: {},
    })

  push('start', 'trigger', 'idle', 'ok', 'idle')
  if (!lock) {
    sent.push({ from: 0, to: 1, label: 'READ', kind: 'ok' }, { from: 2, to: 1, label: 'READ', kind: 'ok' })
    push('readBoth', 'build', 'running', 'running', 'running')
    sent.push({ from: 0, to: 1, label: 'BOOK', kind: 'ok' }, { from: 2, to: 1, label: 'BOOK', kind: 'ok' })
    bookings = 2; seats = -1
    push('bookBoth', 'problem', 'ok', 'fail', 'ok')
    push('why', 'idea', 'ok', 'fail', 'ok', 'whyNone')
  } else {
    sent.push({ from: 0, to: 1, label: 'LOCK', kind: 'ok' })
    push('lockA', 'build', 'running', 'running', 'idle')
    sent.push({ from: 2, to: 1, label: 'WAIT', kind: 'warn' })
    push('waitB', 'build', 'running', 'running', 'running')
    sent.push({ from: 0, to: 1, label: 'BOOK', kind: 'ok' })
    bookings = 1; seats = 0
    push('commitA', 'result', 'ok', 'ok', 'running')
    sent.push({ from: 1, to: 2, label: 'FULL', kind: 'ok' })
    push('fullB', 'result', 'ok', 'ok', 'ok')
    push('why', 'idea', 'ok', 'ok', 'ok', 'whyLock')
  }
  return steps
}

export const concurrency: Lesson = {
  id: 'concurrency',
  minutes: 3,
  controls: [{ id: 'locking', kind: 'select', options: ['none', 'lock'] }],
  defaults: { locking: 'none' },
  story: concurrencyStory,
}

/* ---------- 6: the write-ahead log ---------- */

function walStory(p: Params): Step[] {
  const wal = p.wal === true
  const ids = ['app', 'mem', 'log', 'disk']
  const st: Record<string, Status> = {}
  const steps: Step[] = []
  let recovered: number | null = null
  let lost: number | null = null

  const push = (key: string, tag: Step['tag'], at: string, packet: string, chips = {}, text?: string) =>
    steps.push({
      key, tag, text,
      scene: route(ids, st, at, packet, chips),
      metrics: [m('committed', key === 'write' || key === 'start' ? 0 : 1, 'count', key === 'write' || key === 'start' ? 'idle' : 'ok'), m('recovered', recovered, 'count', recovered === null ? 'idle' : recovered ? 'ok' : 'fail'), m('lostWrites', lost, 'count', lost === null ? 'idle' : lost ? 'fail' : 'ok')],
      params: {},
    })

  st.app = 'ok'; st.mem = 'ok'; st.log = wal ? 'ok' : 'skipped'; st.disk = 'ok'
  push('start', 'trigger', 'app', 'x=1', { mem: chip('chips.value', { n: 1 }), disk: chip('chips.value', { n: 1 }), log: chip(wal ? 'chips.empty' : 'chips.off') })
  st.mem = 'running'
  push('write', 'build', 'mem', 'x=2', { mem: chip('chips.value', { n: 2 }), disk: chip('chips.value', { n: 1 }), log: chip(wal ? 'chips.empty' : 'chips.off') })
  if (wal) {
    st.log = 'running'
    push('logged', 'deploy', 'log', 'x=2', { mem: chip('chips.value', { n: 2 }), log: chip('chips.hasRecord'), disk: chip('chips.value', { n: 1 }) })
    st.log = 'ok'; st.app = 'ok'
    push('ackWal', 'result', 'app', 'OK', { log: chip('chips.hasRecord'), mem: chip('chips.value', { n: 2 }) })
  } else {
    st.app = 'ok'
    push('ackNoWal', 'result', 'app', 'OK', { mem: chip('chips.value', { n: 2 }), disk: chip('chips.value', { n: 1 }) })
  }
  st.mem = 'fail'
  push('crash', 'problem', 'mem', 'x=?', { mem: chip('chips.wiped'), disk: chip('chips.value', { n: 1 }), log: wal ? chip('chips.hasRecord') : chip('chips.off') })
  if (wal) {
    st.mem = 'running'; recovered = 1; lost = 0
    push('replay', 'build', 'log', 'x=2', { log: chip('chips.replay'), mem: chip('chips.value', { n: 2 }) })
    st.mem = 'ok'; st.disk = 'ok'
    push('recovered', 'result', 'disk', 'x=2', { disk: chip('chips.value', { n: 2 }), log: chip('chips.hasRecord') })
  } else {
    st.disk = 'fail'; recovered = 0; lost = 1
    push('lost', 'problem', 'disk', 'x=1', { disk: chip('chips.value', { n: 1 }), mem: chip('chips.wiped') })
  }
  push('why', 'idea', 'app', wal ? 'x=2' : 'x=1', {}, wal ? 'whyWal' : 'whyNoWal')
  return steps
}

export const wal: Lesson = {
  id: 'wal',
  minutes: 3,
  controls: [{ id: 'wal', kind: 'toggle' }],
  defaults: { wal: true },
  story: walStory,
}
