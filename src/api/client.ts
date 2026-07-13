import axios, { type AxiosInstance, type AxiosError } from 'axios'
import { getCredentials, buildBasicAuth } from '../auth/index.js'

export function buildClient(): AxiosInstance {
  const creds = getCredentials()
  if (!creds) {
    throw new Error('Not authenticated. Run: jenkins auth login')
  }
  const client = axios.create({
    baseURL: creds.baseUrl,
    headers: { Authorization: buildBasicAuth(creds.username, creds.apiToken) },
    timeout: 15000,
  })

  // Jenkins returns 405 for POST with auth; we don't need CSRF crumb for token-based Basic Auth,
  // but if the server enforces crumb, the request will fail and throwApiError will surface the message.
  return client
}

function throwApiError(error: AxiosError, context?: { jobPath?: string; buildNumber?: number }): never {
  if (error.response?.status === 401) throw new Error('401 Unauthorized: check your API token')
  if (error.response?.status === 403) {
    throw new Error('403 Forbidden: token missing required permissions (need Job/Build/RW).')
  }
  if (error.response?.status === 404) {
    const where = context?.buildNumber !== undefined
      ? `build #${context.buildNumber} of job "${context.jobPath ?? '?'}"`
      : context?.jobPath
        ? `job "${context.jobPath}"`
        : 'resource'
    throw new Error(`404 Not Found: ${where} not found.`)
  }
  if (error.response?.status === 405) {
    throw new Error(
      '405 Method Not Allowed: Jenkins CSRF protection is enabled. Use an API token (not password), ' +
        'or ask your admin to disable crumb on this endpoint.'
    )
  }
  if (error.response) {
    const data = error.response.data as { message?: string; error?: string } | undefined
    const detail = data?.message ?? data?.error
    throw new Error(
      detail ? `${error.response.status}: ${detail}` : `Request failed with status ${error.response.status}`
    )
  }
  throw new Error('Connection failed. Check your network connection or --url.')
}

function throwRetryError(error: AxiosError, context?: { jobPath?: string; buildNumber?: number }): never {
  if (error.response) return throwApiError(error, context)
  throw new Error('Connection failed after retry.')
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  context?: { jobPath?: string; buildNumber?: number }
): Promise<T> {
  try {
    return await fn()
  } catch (error) {
    if (
      axios.isAxiosError(error) &&
      (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT')
    ) {
      try {
        return await fn()
      } catch (retryError) {
        if (axios.isAxiosError(retryError)) throwRetryError(retryError, context)
        throw retryError
      }
    }
    if (axios.isAxiosError(error)) throwApiError(error, context)
    throw error
  }
}
