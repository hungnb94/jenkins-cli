import { describe, it, expect } from 'vitest'
import { normalizeBaseUrl, buildBasicAuth } from '../../src/auth/config.js'

describe('normalizeBaseUrl', () => {
  it('trims whitespace', () => {
    expect(normalizeBaseUrl('  https://ci.example.com  ')).toBe('https://ci.example.com')
  })
  it('removes trailing slashes', () => {
    expect(normalizeBaseUrl('https://ci.example.com/')).toBe('https://ci.example.com')
    expect(normalizeBaseUrl('https://ci.example.com/jenkins/')).toBe('https://ci.example.com/jenkins')
  })
  it('keeps path segments', () => {
    expect(normalizeBaseUrl('https://ci.example.com/jenkins')).toBe('https://ci.example.com/jenkins')
  })
})

describe('buildBasicAuth', () => {
  it('produces valid base64 of user:token', () => {
    const header = buildBasicAuth('alice', 's3cret')
    const decoded = Buffer.from(header.replace('Basic ', ''), 'base64').toString('utf-8')
    expect(decoded).toBe('alice:s3cret')
  })
})
