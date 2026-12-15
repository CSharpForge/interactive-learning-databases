import { describe, expect, it } from 'vitest'
import i18n from '../i18n'
import type { Lesson, Params, Step } from '../story/types'
import { chapters, lessons } from './index'
import { BOOKS, READING, SOURCES, WITHOUT_BOOK } from './sources'
import { JOIN_MS, ROUND_TRIP_MS, TOTAL_USERS } from './more'

function combos(l: Lesson): Params[] {
  let out: Params[] = [{ ...l.defaults }]
  for (const c of l.controls) {
    const values: (string | number | boolean)[] =
      c.kind === 'select' ? c.options : c.kind === 'toggle' ? [true, false] : [c.min, Math.round((c.min + c.max) / 2 / c.step) * c.step, c.max]
    out = out.flatMap((p) => values.map((v) => ({ ...p, [c.id]: v })))
  }
  return out
}

const has = (key: string) => i18n.exists(key, { lng: 'en' })

describe('lesson registry', () => {
  it('has unique ids, sequential numbers and 16 lessons in 5 chapters', () => {
    expect(new Set(lessons.map((l) => l.id)).size).toBe(lessons.length)
    expect(lessons.map((l) => l.number)).toEqual(lessons.map((_, i) => i + 1))
    expect(lessons).toHaveLength(16)
    expect(chapters).toHaveLength(5)
  })

  it('has English text for every chapter and lesson header', () => {
    for (const c of chapters) {
      expect(has(`chapters.${c.id}.title`), c.id).toBe(true)
      expect(has(`chapters.${c.id}.blurb`), c.id).toBe(true)
    }
    for (const l of lessons) {
      for (const f of ['title', 'body', 'notice']) expect(has(`lessons.${l.id}.${f}`), `${l.id}.${f}`).toBe(true)
      for (const c of l.controls) {
        expect(has(`lessons.${l.id}.controls.${c.id}.label`), `${l.id} control ${c.id}`).toBe(true)
        if (c.kind === 'select') for (const o of c.options) expect(has(`lessons.${l.id}.controls.${c.id}.options.${o}`), `${l.id} option ${o}`).toBe(true)
      }
    }
  })
})

describe.each(lessons.map((l) => [l.id, l] as const))('story: %s', (_id, lesson) => {
  const base = lesson.textBase ?? `lessons.${lesson.id}.steps`

  it('plays under every control combination with complete text', () => {
    for (const p of combos(lesson)) {
      const steps: Step[] = lesson.story(p)
      const where = JSON.stringify(p)
      expect(steps.length, where).toBeGreaterThanOrEqual(3)
      expect(new Set(steps.map((s) => s.key)).size, `unique keys ${where}`).toBe(steps.length)
      for (const s of steps) {
        for (const f of ['short', 'title', 'body', 'changed']) expect(has(`${base}.${s.text ?? s.key}.${f}`), `${where} ${s.key}.${f}`).toBe(true)
        expect(has(`tags.${s.tag}`), s.tag).toBe(true)
        for (const mt of s.metrics) {
          expect(has(`metrics.${mt.id}`), `metric ${mt.id}`).toBe(true)
          expect(has(`units.${mt.unit}`), `unit ${mt.unit}`).toBe(true)
        }
        const sc = s.scene
        const named = sc.kind === 'route' ? sc.nodes : sc.kind === 'fleet' ? [sc.lb, ...sc.servers] : sc.kind === 'sequence' ? sc.actors : sc.kind === 'stack' ? sc.layers : sc.kind === 'tree' ? sc.nodes : []
        for (const n of named) {
          expect(has(n.labelKey ?? `nodes.${n.id}`), `label ${n.id}`).toBe(true)
          if (n.chip) expect(has(n.chip.key), n.chip.key).toBe(true)
        }
        if (sc.kind === 'route') expect(sc.at).toBeLessThan(sc.nodes.length)
        if (sc.kind === 'fleet') expect(sc.servers.length).toBeLessThanOrEqual(4)
        if (sc.kind === 'sequence') {
          expect(sc.actors.length).toBeLessThanOrEqual(3)
          expect(sc.messages.length).toBeLessThanOrEqual(sc.rows)
          for (const msg of sc.messages) {
            expect(msg.from).toBeLessThan(sc.actors.length)
            expect(msg.to).toBeLessThan(sc.actors.length)
          }
        }
        if (sc.kind === 'stack') expect(sc.layers.length).toBeLessThanOrEqual(5)
        for (const v of Object.values(s.params ?? {})) if (typeof v === 'string' && v.startsWith('t:')) expect(has(v.slice(2)), v).toBe(true)
      }
    }
  })
})

describe('what the lessons teach', () => {
  const story = (id: string, p: Params) => lessons.find((l) => l.id === id)!.story(p)
  const lastMetric = (steps: Step[], id: string) => steps.at(-1)!.metrics.find((x) => x.id === id)?.n
  const metricAt = (steps: Step[], key: string, id: string) => steps.find((s) => s.key === key)!.metrics.find((x) => x.id === id)?.n

  it('an index reads a handful of rows however big the table, a scan reads them all', () => {
    const scan = story('index-scan', { rows: '10000000', index: false }), idx = story('index-scan', { rows: '10000000', index: true })
    expect(lastMetric(idx, 'rowsRead')!).toBeLessThan(10)
    expect(lastMetric(scan, 'rowsRead')!).toBeGreaterThan(1000000)
    expect(lastMetric(scan, 'time')!).toBeGreaterThan(lastMetric(idx, 'time')!)
  })

  it('a B-tree stays shallow: five levels hold a billion rows', () => {
    expect(lastMetric(story('btree', { rows: '1000' }), 'levels')).toBe(2)
    expect(lastMetric(story('btree', { rows: '1000000' }), 'levels')).toBe(3)
    expect(lastMetric(story('btree', { rows: '1000000000' }), 'levels')).toBe(5)
  })

  it('storing the address once leaves nothing stale', () => {
    expect(lastMetric(story('normalization', { normalized: true }), 'stale')).toBe(0)
    expect(lastMetric(story('normalization', { normalized: true }), 'copies')).toBe(1)
    expect(lastMetric(story('normalization', { normalized: false }), 'stale')).toBe(1)
  })

  it('a transaction keeps the total at 200, a crash without one loses 100', () => {
    expect(lastMetric(story('transfer', { transaction: true }), 'total')).toBe(200)
    expect(lastMetric(story('transfer', { transaction: false }), 'total')).toBe(100)
  })

  it('a row lock prevents the double booking', () => {
    expect(lastMetric(story('concurrency', { locking: 'none' }), 'oversold')).toBe(1)
    expect(lastMetric(story('concurrency', { locking: 'lock' }), 'oversold')).toBe(0)
  })

  it('the write-ahead log makes a committed write survive the crash', () => {
    expect(lastMetric(story('wal', { wal: true }), 'lostWrites')).toBe(0)
    expect(lastMetric(story('wal', { wal: false }), 'lostWrites')).toBe(1)
  })

  it('documents read faster but need far more updates than tables', () => {
    const rel = story('model', { model: 'relational' }), doc = story('model', { model: 'document' })
    expect(lastMetric(doc, 'readMs')!).toBeLessThan(lastMetric(rel, 'readMs')!)
    expect(lastMetric(rel, 'rowsUpdated')).toBe(1)
    expect(lastMetric(doc, 'rowsUpdated')!).toBeGreaterThan(100)
  })

  it('staying consistent refuses writes, staying available lets nodes disagree', () => {
    expect(metricAt(story('consistency', { choice: 'consistency' }), 'writeCp', 'writesAccepted')).toBe(0)
    expect(metricAt(story('consistency', { choice: 'availability' }), 'writeAp', 'diverged')).toBe(1)
    expect(metricAt(story('consistency', { choice: 'availability' }), 'readAp', 'readsCorrect')).toBe(50)
    expect(lastMetric(story('consistency', { choice: 'availability' }), 'diverged')).toBe(0)
  })

  it('a column store reads a quarter of the data for a one-column query', () => {
    expect(lastMetric(story('row-column', { store: 'column' }), 'dataRead')).toBe(100)
    expect(lastMetric(story('row-column', { store: 'row' }), 'dataRead')).toBe(400)
  })

  it('without a pool the clients beyond the limit are refused', () => {
    expect(lastMetric(story('pooling', { clients: 8, pool: false }), 'refused')).toBe(4)
    expect(lastMetric(story('pooling', { clients: 8, pool: true }), 'refused')).toBe(0)
    expect(lastMetric(story('pooling', { clients: 3, pool: false }), 'refused')).toBe(0)
  })

  it('point-in-time recovery loses a minute, a nightly backup loses twelve hours', () => {
    expect(lastMetric(story('backups', { backup: 'nightly' }), 'lostMin')).toBe(720)
    expect(lastMetric(story('backups', { backup: 'pitr' }), 'lostMin')).toBe(1)
  })

  it('the schema sandbox needs all three right choices to meet every goal', () => {
    expect(story('schema', { index: true, normalized: true, store: 'column' }).at(-1)!.key).toBe('verdictPerfect')
    expect(story('schema', { index: true, normalized: true, store: 'row' }).at(-1)!.key).toBe('verdictClose')
    expect(story('schema', { index: false, normalized: false, store: 'row' }).at(-1)!.key).toBe('verdictBad')
  })
})

describe('lesson depth', () => {
  it.each(lessons.map((l) => [l.id] as const))('%s has notes, a quiz and official sources', (id) => {
    for (const lng of ['en', 'ar']) {
      const deeper = i18n.getResource(lng, 'translation', `lessons.${id}.deeper`) as Record<string, { title: string; body: string }>
      expect(Object.keys(deeper ?? {}).length, `${lng} deeper`).toBeGreaterThanOrEqual(2)
      const quiz = i18n.getResource(lng, 'translation', `lessons.${id}.quiz`) as Record<string, string>
      for (const f of ['q', 'a', 'b', 'c', 'answer', 'why']) expect(quiz?.[f]?.trim(), `${lng} quiz.${f}`).toBeTruthy()
      expect(['a', 'b', 'c']).toContain(quiz.answer)
    }
    const en = i18n.getResource('en', 'translation', `lessons.${id}.quiz`) as Record<string, string>
    const ar = i18n.getResource('ar', 'translation', `lessons.${id}.quiz`) as Record<string, string>
    expect(ar.answer, 'same answer in every language').toBe(en.answer)
    // Every lesson is based on at least one book chapter that exists, with a note saying what the book adds,
    // unless it is listed in WITHOUT_BOOK (no book on the list covers it), when its official page must be there.
    const reading = READING[id] ?? []
    const sources = SOURCES[id] ?? []
    if (WITHOUT_BOOK[id]) {
      expect(reading.length, 'listed as without a book').toBe(0)
      expect(sources.length, 'official page').toBe(1)
    } else {
      expect(reading.length, 'book chapters').toBeGreaterThanOrEqual(1)
      for (const lng of ['en', 'ar']) {
        const note = i18n.getResource(lng, 'translation', `lessons.${id}.deeper.book`) as { title: string; body: string } | undefined
        expect(note?.body?.trim(), `${lng} book note`).toBeTruthy()
      }
    }
    for (const r of reading) {
      const book: { chapters: Record<number, string> } = BOOKS[r.book]
      expect(book.chapters[r.chapter], `${r.book} chapter ${r.chapter}`).toBeTruthy()
      if (r.url) expect(r.url).toMatch(/^https:\/\//)
    }
    // At most one official page to check it online.
    expect(sources.length).toBeLessThanOrEqual(1)
    for (const s of sources) expect(s.url).toMatch(/^https:\/\//)
  })
})





describe('new lesson outcomes', () => {
  const story = (id: string, p: Params) => lessons.find((l) => l.id === id)!.story(p)
  const metric = (s: Step, id: string) => s.metrics.find((x) => x.id === id)!.n

  it('Read Committed sees the change on the second read, Repeatable Read does not', () => {
    const last = (level: string) => story('isolation', { level }).find((s) => s.key === 'changed' || s.key === 'snapshot')!
    expect(metric(last('committed'), 'secondRead')).toBe(12)
    expect(metric(last('repeatable'), 'secondRead')).toBe(10)
    expect(metric(last('repeatable'), 'firstRead')).toBe(10)
  })

  it('opposite lock orders deadlock and abort one, the same order never does', () => {
    const peak = (order: string, id: string) => Math.max(...story('deadlock', { order }).map((s) => metric(s, id) ?? 0))
    expect(peak('opposite', 'waitingTx')).toBe(2)
    expect(peak('opposite', 'abortedTx')).toBe(1)
    expect(peak('same', 'waitingTx')).toBe(1)
    expect(peak('same', 'abortedTx')).toBe(0)
  })

  it('N+1 grows with the page size, a JOIN does not', () => {
    const time = (items: number, fixed: boolean) => metric(story('n-plus-one', { items, fixed }).at(-1)!, 'time')
    expect(time(50, false)).toBe(51 * ROUND_TRIP_MS)
    expect(time(5, false)).toBeLessThan(time(50, false)!)
    expect(time(5, true)).toBe(JOIN_MS)
    expect(time(50, true)).toBe(JOIN_MS)
  })

  it('injection returns every user, a parameterised query returns none', () => {
    expect(metric(story('sql-injection', { safe: false }).find((s) => s.key === 'leak')!, 'rowsReturned')).toBe(TOTAL_USERS)
    expect(metric(story('sql-injection', { safe: true }).at(-1)!, 'rowsReturned')).toBe(0)
  })
})
