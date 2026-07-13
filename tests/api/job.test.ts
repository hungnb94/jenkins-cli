import { describe, it, expect } from 'vitest'
import { jobPathToUrl, urlToJobPath, normalizeColorToStatus } from '../../src/api/job.js'

describe('jobPathToUrl', () => {
  it('converts a single-segment path', () => {
    expect(jobPathToUrl('api-test')).toBe('/job/api-test')
  })

  it('converts a nested path', () => {
    expect(jobPathToUrl('team-a/backend/api-test')).toBe('/job/team-a/job/backend/job/api-test')
  })

  it('trims leading and trailing slashes', () => {
    expect(jobPathToUrl('/team-a/api-test/')).toBe('/job/team-a/job/api-test')
  })

  it('returns empty string for empty input', () => {
    expect(jobPathToUrl('')).toBe('')
    expect(jobPathToUrl('   ')).toBe('')
  })

  it('URL-encodes special characters', () => {
    expect(jobPathToUrl('team a/api test')).toBe('/job/team%20a/job/api%20test')
  })
})

describe('urlToJobPath', () => {
  it('converts a Jenkins URL segment back to user-friendly path', () => {
    expect(urlToJobPath('/job/team-a/job/backend/job/api-test')).toBe('team-a/backend/api-test')
  })

  it('round-trips with jobPathToUrl', () => {
    const original = 'team-a/backend/api-test'
    expect(urlToJobPath(jobPathToUrl(original))).toBe(original)
  })
})

describe('normalizeColorToStatus', () => {
  it('maps blue to SUCCESS', () => {
    expect(normalizeColorToStatus('blue')).toBe('SUCCESS')
    expect(normalizeColorToStatus('blue_anime')).toBe('IN_PROGRESS')
  })
  it('maps red to FAILURE', () => {
    expect(normalizeColorToStatus('red')).toBe('FAILURE')
    expect(normalizeColorToStatus('red_anime')).toBe('IN_PROGRESS')
  })
  it('maps yellow to UNSTABLE', () => {
    expect(normalizeColorToStatus('yellow')).toBe('UNSTABLE')
  })
  it('maps disabled to null', () => {
    expect(normalizeColorToStatus('disabled')).toBe(null)
  })
  it('maps notbuilt to NOT_BUILT', () => {
    expect(normalizeColorToStatus('notbuilt')).toBe('NOT_BUILT')
  })
  it('returns UNKNOWN for unrecognized color', () => {
    expect(normalizeColorToStatus('weirdcolor')).toBe('UNKNOWN')
  })
})
