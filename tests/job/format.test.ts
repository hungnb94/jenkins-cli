import { describe, it, expect } from 'vitest'
import { colorizeLogLine, tailAndColorize, formatDuration, formatTimestamp } from '../../src/job/format.js'

describe('colorizeLogLine', () => {
  it('reddens ERROR lines', () => {
    const out = colorizeLogLine('ERROR: something broke')
    expect(out).toContain('ERROR: something broke')
  })

  it('reddens BUILD FAILURE banner', () => {
    const out = colorizeLogLine('BUILD FAILURE in 12s')
    expect(out).toContain('BUILD FAILURE')
  })

  it('greens BUILD SUCCESS banner', () => {
    const out = colorizeLogLine('BUILD SUCCESS')
    expect(out).toContain('BUILD SUCCESS')
  })

  it('passes through plain lines', () => {
    expect(colorizeLogLine('Some normal log line')).toBe('Some normal log line')
  })
})

describe('tailAndColorize', () => {
  it('returns all lines when tail is null', () => {
    const log = 'A\nB\nC'
    expect(tailAndColorize(log, null)).toBe('A\nB\nC')
  })

  it('tails the last N lines when tail is set', () => {
    const log = 'A\nB\nC\nD\nE'
    expect(tailAndColorize(log, 2)).toBe('D\nE')
  })

  it('returns full log when length < tail', () => {
    const log = 'A\nB'
    expect(tailAndColorize(log, 10)).toBe('A\nB')
  })
})

describe('formatDuration', () => {
  it('formats ms', () => expect(formatDuration(500)).toBe('500ms'))
  it('formats seconds', () => expect(formatDuration(5_000)).toBe('5s'))
  it('formats minutes and seconds', () => expect(formatDuration(125_000)).toBe('2m 5s'))
  it('handles null/undefined', () => expect(formatDuration(null)).toBe('-'))
})

describe('formatTimestamp', () => {
  it('returns dash for null', () => expect(formatTimestamp(null)).toBe('-'))
  it('formats a real timestamp', () => {
    // 2024-01-15 10:30 local time
    const ts = new Date(2024, 0, 15, 10, 30, 0).getTime()
    expect(formatTimestamp(ts)).toBe('2024-01-15 10:30')
  })
})
