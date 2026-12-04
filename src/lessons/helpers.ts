import type { Chip, Hue, Metric, RouteState, SeqActor, SeqMessage, SequenceState, Status, Unit } from '../story/types'

export const m = (id: string, n: number | null, unit: Unit, state: Status = 'idle'): Metric => ({ id, n, unit, state })
export const chip = (key: string, params?: Chip['params']): Chip => ({ key, params })

const STYLE: Record<string, { icon: string; hue: Hue }> = {
  app: { icon: 'server', hue: 'sky' },
  mem: { icon: 'zap', hue: 'peach' },
  log: { icon: 'doc', hue: 'butter' },
  disk: { icon: 'cache', hue: 'mint' },
  backup: { icon: 'cloud', hue: 'sky' },
  logs: { icon: 'doc', hue: 'butter' },
  db: { icon: 'cache', hue: 'peach' },
  a: { icon: 'card', hue: 'mint' },
  b: { icon: 'card', hue: 'peach' },
  user1: { icon: 'laptop', hue: 'violet' },
  user2: { icon: 'laptop', hue: 'butter' },
  client: { icon: 'laptop', hue: 'violet' },
}

/** A route scene: node ids in order, a status per node, where the marker is, and what it carries. */
export function route(ids: string[], st: Record<string, Status>, at: string, packet: string, chips: Record<string, Chip | undefined> = {}): RouteState {
  return {
    kind: 'route',
    commit: packet,
    at: Math.max(0, ids.indexOf(at)),
    nodes: ids.map((id) => ({ id, ...STYLE[id], status: st[id] ?? 'idle', chip: chips[id] })),
  }
}

export function actor(id: string, status: Status, chipSpec?: Chip): SeqActor {
  return { id, ...STYLE[id], status, chip: chipSpec }
}

export function sequence(actors: SeqActor[], messages: SeqMessage[], rows: number): SequenceState {
  return { kind: 'sequence', actors, messages: [...messages], rows }
}
