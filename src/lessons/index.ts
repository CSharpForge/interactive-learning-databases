import type { Chapter, Lesson } from '../story/types'
import { btree, indexScan, normalization } from './finding'
import { consistency, model, rowColumn } from './models'
import { backups, pooling, schema } from './operating'
import { concurrency, transfer, wal } from './transactions'
import { deadlock, isolation, nPlusOne, sqlInjection } from './more'

export { TOPIC } from './topic'

export const chapters: Chapter[] = [
  { id: 'finding', lessons: [indexScan, btree, normalization] },
  { id: 'transactions', lessons: [transfer, concurrency, wal] },
  { id: 'choosing', lessons: [model, consistency, rowColumn] },
  { id: 'operating', lessons: [pooling, backups, schema] },
  { id: 'more', lessons: [isolation, deadlock, nPlusOne, sqlInjection] },
]

export interface NumberedLesson extends Lesson {
  number: number
  chapterId: string
}

/** All lessons in reading order, numbered from 1. */
export const lessons: NumberedLesson[] = chapters
  .flatMap((c) => c.lessons.map((l) => ({ ...l, chapterId: c.id })))
  .map((l, i) => ({ ...l, number: i + 1 }))
