import type { FleetServer, Lesson, Params, Status, Step } from '../story/types'
import { chip, m, route } from './helpers'

/* ---------- 10: connection pooling ---------- */

const MAX_CONN = 4

function poolStory(p: Params): Step[] {
  const pool = p.pool === true
  const clients = Number(p.clients)
  const served = pool ? clients : Math.min(clients, MAX_CONN)
  const refused = pool ? 0 : Math.max(0, clients - MAX_CONN)
  const steps: Step[] = []

  const push = (key: string, tag: Step['tag'], o: { open: number; busy: boolean; waiting: number; refused: number; served: number; hub: Status; text?: string }) => {
    const servers: FleetServer[] = Array.from({ length: MAX_CONN }, (_, i) => ({ id: `conn${i + 1}`, icon: 'cpu', hue: 'sky', status: i < o.open ? (o.busy ? 'running' : 'ok') : 'idle', traffic: i < o.open ? 1 : 0, chip: chip(i < o.open ? 'chips.open' : 'chips.free') }))
    steps.push({
      key, tag, text: o.text,
      scene: { kind: 'fleet', lb: { id: 'db', icon: 'cache', hue: 'peach', status: o.hub, stack: Math.min(o.waiting, 6), chip: chip('chips.maxConn', { n: MAX_CONN }) }, servers },
      metrics: [m('clients', clients, 'count', 'ok'), m('served', o.served, 'count', o.served === clients ? 'ok' : 'running'), m('refused', o.refused, 'count', o.refused > 0 ? 'fail' : 'ok'), m('connectMs', pool ? 0 : 20, 'ms', pool ? 'ok' : 'running')],
      params: { clients, max: MAX_CONN, refused, waiting: Math.max(0, clients - MAX_CONN) },
    })
  }

  push('limit', 'trigger', { open: 0, busy: false, waiting: 0, refused: 0, served: 0, hub: 'idle' })
  push('burst', 'build', { open: 0, busy: false, waiting: clients, refused: 0, served: 0, hub: 'running' })
  if (pool) {
    push('shared', 'build', { open: MAX_CONN, busy: true, waiting: Math.max(0, clients - MAX_CONN), refused: 0, served: Math.min(clients, MAX_CONN), hub: 'running' })
    push('resultPool', 'result', { open: MAX_CONN, busy: false, waiting: 0, refused: 0, served: clients, hub: 'ok' })
  } else {
    push('openEach', 'build', { open: Math.min(clients, MAX_CONN), busy: true, waiting: 0, refused: 0, served: Math.min(clients, MAX_CONN), hub: 'running' })
    push(refused > 0 ? 'refused' : 'allFit', refused > 0 ? 'problem' : 'result', { open: Math.min(clients, MAX_CONN), busy: false, waiting: 0, refused, served, hub: refused > 0 ? 'fail' : 'ok' })
  }
  push('why', 'idea', { open: Math.min(clients, MAX_CONN), busy: false, waiting: 0, refused, served, hub: refused > 0 ? 'fail' : 'ok' }, )
  return steps
}

export const pooling: Lesson = {
  id: 'pooling',
  minutes: 3,
  controls: [{ id: 'clients', kind: 'slider', min: 2, max: 10, step: 1, unit: 'count' }, { id: 'pool', kind: 'toggle' }],
  defaults: { clients: 8, pool: false },
  story: poolStory,
}

/* ---------- 11: backups and point-in-time recovery ---------- */

function backupStory(p: Params): Step[] {
  const pitr = p.backup === 'pitr'
  const ids = ['backup', 'logs', 'db']
  const st: Record<string, Status> = {}
  const steps: Step[] = []
  let lostMin: number | null = null
  let restore: number | null = null

  const push = (key: string, tag: Step['tag'], at: string, packet: string, chips = {}, text?: string) =>
    steps.push({
      key, tag, text,
      scene: route(ids, st, at, packet, chips),
      metrics: [m('lostMin', lostMin, 'min', lostMin === null ? 'idle' : lostMin > 60 ? 'fail' : 'ok'), m('restoreMin', restore, 'min', restore === null ? 'idle' : 'ok'), m('logsKept', pitr ? 1 : 0, 'count', pitr ? 'ok' : 'idle')],
      params: { hours: 12 },
    })

  st.backup = 'ok'; st.db = 'ok'; st.logs = pitr ? 'ok' : 'skipped'
  push('normal', 'trigger', 'db', 'WRITE', { backup: chip('chips.at0200'), logs: chip(pitr ? 'chips.streaming' : 'chips.off') })
  st.db = 'fail'
  push('mistake', 'problem', 'db', 'DELETE', { db: chip('chips.at1400') })
  st.db = 'running'
  if (pitr) {
    restore = 35
    push('restorePitr', 'build', 'logs', 'replay', { backup: chip('chips.at0200'), logs: chip('chips.replayTo'), db: chip('chips.restoring') })
    st.db = 'ok'; lostMin = 1
    push('resultPitr', 'result', 'db', 'OK', { db: chip('chips.at1359') })
  } else {
    restore = 20
    push('restoreNightly', 'build', 'backup', 'restore', { backup: chip('chips.at0200'), db: chip('chips.restoring') })
    st.db = 'ok'; lostMin = 720
    push('resultNightly', 'problem', 'db', 'OK', { db: chip('chips.at0200') })
  }
  push('why', 'idea', 'db', 'OK', {}, pitr ? 'whyPitr' : 'whyNightly')
  return steps
}

export const backups: Lesson = {
  id: 'backups',
  minutes: 3,
  controls: [{ id: 'backup', kind: 'select', options: ['nightly', 'pitr'] }],
  defaults: { backup: 'nightly' },
  story: backupStory,
}

/* ---------- 12: design the schema (sandbox) ---------- */

function schemaStory(p: Params): Step[] {
  const index = p.index === true, normalized = p.normalized === true
  const column = p.store === 'column'
  const checkout = (normalized ? 10 : 40) * (column ? 4 : 1)
  const search = index ? 5 : 800
  const report = column ? 3 : 60
  const okCheckout = checkout <= 50, okSearch = search <= 100, okReport = report <= 10
  const steps: Step[] = []
  let shown = 0

  const push = (key: string, tag: Step['tag'], state: [Status, Status, Status], text?: string, extra: Record<string, number> = {}) => {
    const w = [
      { id: 'checkout', icon: 'card', v: checkout },
      { id: 'search', icon: 'globe', v: search },
      { id: 'report', icon: 'doc', v: report },
    ]
    const servers: FleetServer[] = w.map((x, i) => ({ id: x.id, icon: x.icon, hue: 'butter', status: state[i], traffic: state[i] === 'idle' ? 0 : 1, chip: i < shown ? chip(i === 2 ? 'chips.secs' : 'chips.ms', { n: x.v }) : chip('chips.waiting') }))
    steps.push({
      key, tag, text,
      scene: { kind: 'fleet', lb: { id: 'db', icon: 'cache', hue: 'peach', status: 'idle' }, servers },
      metrics: [m('checkoutMs', shown > 0 ? checkout : null, 'ms', shown > 0 ? (okCheckout ? 'ok' : 'fail') : 'idle'), m('searchMs', shown > 1 ? search : null, 'ms', shown > 1 ? (okSearch ? 'ok' : 'fail') : 'idle'), m('reportS', shown > 2 ? report : null, 's', shown > 2 ? (okReport ? 'ok' : 'fail') : 'idle'), m('passing', shown > 2 ? [okCheckout, okSearch, okReport].filter(Boolean).length : null, 'count', shown > 2 ? 'ok' : 'idle')],
      params: { checkout, search, report, ...extra },
    })
  }

  push('shop', 'trigger', ['idle', 'idle', 'idle'])
  shown = 1
  push(okCheckout ? 'checkoutOk' : 'checkoutSlow', okCheckout ? 'build' : 'problem', [okCheckout ? 'ok' : 'fail', 'idle', 'idle'])
  shown = 2
  push(okSearch ? 'searchOk' : 'searchSlow', okSearch ? 'build' : 'problem', [okCheckout ? 'ok' : 'fail', okSearch ? 'ok' : 'fail', 'idle'])
  shown = 3
  push(okReport ? 'reportOk' : 'reportSlow', okReport ? 'build' : 'problem', [okCheckout ? 'ok' : 'fail', okSearch ? 'ok' : 'fail', okReport ? 'ok' : 'fail'])
  const pass = [okCheckout, okSearch, okReport].filter(Boolean).length
  const key = pass === 3 ? 'verdictPerfect' : pass === 2 ? 'verdictClose' : 'verdictBad'
  push(key, pass === 3 ? 'result' : 'idea', [okCheckout ? 'ok' : 'fail', okSearch ? 'ok' : 'fail', okReport ? 'ok' : 'fail'], key, { pass })
  return steps
}

export const schema: Lesson = {
  id: 'schema',
  minutes: 4,
  controls: [{ id: 'index', kind: 'toggle' }, { id: 'normalized', kind: 'toggle' }, { id: 'store', kind: 'select', options: ['row', 'column'] }],
  defaults: { index: false, normalized: false, store: 'row' },
  story: schemaStory,
}
