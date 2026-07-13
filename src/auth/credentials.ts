import axios, { type AxiosError } from 'axios'
import { buildBasicAuth } from './config.js'

export type UserInfo = {
  username: string
  fullName: string
  description: string
  absoluteUrl: string
}

type JenkinsWhoAmIResponse = {
  _class?: string
  name: string
  fullName: string
  description: string | null
  absoluteUrl: string
}

function toUserInfo(data: JenkinsWhoAmIResponse): UserInfo {
  // Jenkins sometimes returns "-" for fullName or null/undefined for absoluteUrl
  const fullName = data.fullName && data.fullName !== '-' ? data.fullName : ''
  const absoluteUrl = data.absoluteUrl && data.absoluteUrl !== '-' ? data.absoluteUrl : ''
  return {
    username: data.name,
    fullName,
    description: data.description ?? '',
    absoluteUrl,
  }
}

function buildWhoAmIUrl(baseUrl: string): string {
  return `${baseUrl}/whoAmI/api/json?tree=name,fullName,description,absoluteUrl`
}

async function fetchUser(baseUrl: string, username: string, apiToken: string): Promise<JenkinsWhoAmIResponse> {
  const response = await axios.get<JenkinsWhoAmIResponse>(buildWhoAmIUrl(baseUrl), {
    headers: { Authorization: buildBasicAuth(username, apiToken) },
    timeout: 10000,
  })
  return response.data
}

function throwFriendlyAxiosError(error: AxiosError, afterRetry = false): never {
  if (error.response?.status === 401) throw new Error('401 Unauthorized')
  if (error.response?.status === 403) {
    throw new Error('403 Forbidden: token missing required permissions')
  }
  if (error.response?.status === 404) {
    throw new Error(`404 Not Found: endpoint not available on this Jenkins (check --url).`)
  }
  if (error.response) {
    throw new Error(`Request failed with status ${error.response.status}`)
  }
  const suffix = afterRetry ? ' after retry' : ''
  throw new Error(`Connection failed${suffix}. Check your network connection or --url.`)
}

export async function validateCredentials(creds: {
  baseUrl: string
  username: string
  apiToken: string
}): Promise<UserInfo> {
  try {
    return toUserInfo(await fetchUser(creds.baseUrl, creds.username, creds.apiToken))
  } catch (error) {
    if (!axios.isAxiosError(error)) throw error

    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      try {
        return toUserInfo(await fetchUser(creds.baseUrl, creds.username, creds.apiToken))
      } catch (retryError) {
        if (!axios.isAxiosError(retryError)) throw retryError
        throwFriendlyAxiosError(retryError, true)
      }
    }

    throwFriendlyAxiosError(error)
  }
}
