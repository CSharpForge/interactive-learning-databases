import { describe, expect, it } from 'vitest'
import { lessonHref, parseHash } from './router'

describe('router', () => {
  it('parses a lesson number', () => expect(parseHash('#/databases/2')).toEqual({ lesson: 2 }))
  it('treats an empty hash as no lesson', () => expect(parseHash('')).toEqual({ lesson: null }))
  it('rejects junk', () => {
    expect(parseHash('#/databases/abc').lesson).toBeNull()
    expect(parseHash('#/databases/0').lesson).toBeNull()
    expect(parseHash('#/databases/1.5').lesson).toBeNull()
  })
  it('builds hrefs', () => expect(lessonHref('databases', 3)).toBe('#/databases/3'))
})
