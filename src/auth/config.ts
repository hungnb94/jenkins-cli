import Conf from 'conf'
import os from 'os'
import path from 'path'
import fs from 'fs'

export function buildBasicAuth(username: string, apiToken: string): string {
  return 'Basic ' + Buffer.from(`${username}:${apiToken}`).toString('base64')
}

export type Credentials = {
  baseUrl: string
  username: string
  apiToken: string
}

export type AuthState =
  | { source: 'env'; credentials: Credentials }
  | { source: 'file'; credentials: Credentials }
  | { source: 'none' }

type Schema = Credentials

const store = new Conf<Schema>({
  projectName: 'jenkins-cli',
  cwd: path.join(os.homedir(), '.config', 'jenkins-cli'),
})

export function getAuthState(): AuthState {
  const envBaseUrl = process.env.JENKINS_URL
  const envUsername = process.env.JENKINS_USERNAME
  const envToken = process.env.JENKINS_API_TOKEN
  if (envBaseUrl && envUsername && envToken) {
    return {
      source: 'env',
      credentials: {
        baseUrl: normalizeBaseUrl(envBaseUrl),
        username: envUsername,
        apiToken: envToken,
      },
    }
  }
  const fileBaseUrl = store.get('baseUrl') as string | undefined
  const fileUsername = store.get('username') as string | undefined
  const fileToken = store.get('apiToken') as string | undefined
  if (fileBaseUrl && fileUsername && fileToken) {
    return {
      source: 'file',
      credentials: {
        baseUrl: normalizeBaseUrl(fileBaseUrl),
        username: fileUsername,
        apiToken: fileToken,
      },
    }
  }
  return { source: 'none' }
}

export function getCredentials(): Credentials | null {
  const state = getAuthState()
  return state.source === 'none' ? null : state.credentials
}

export function saveCredentials(creds: Credentials): void {
  store.set('baseUrl', normalizeBaseUrl(creds.baseUrl))
  store.set('username', creds.username)
  store.set('apiToken', creds.apiToken)
  try {
    fs.chmodSync(store.path, 0o600)
  } catch {
    // chmod not supported on all platforms (e.g. Windows)
  }
}

export function clearCredentials(): void {
  const filePath = store.path
  store.clear()
  try {
    fs.unlinkSync(filePath)
  } catch {
    // file may not exist
  }
}

export function getConfigPath(): string {
  return store.path
}

/**
 * Normalize a Jenkins base URL by trimming whitespace and removing trailing slashes.
 * Example: "https://ci.example.com/jenkins/" -> "https://ci.example.com/jenkins"
 */
export function normalizeBaseUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, '')
}
