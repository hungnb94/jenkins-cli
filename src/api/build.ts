import axios from 'axios'
import type { Build } from '../job/types.js'
import { buildClient, withRetry } from './client.js'
import { jobPathToUrl } from './job.js'

type JenkinsBuildResponse = {
  _class: string
  number: number
  url: string
  fullDisplayName: string
  timestamp: number
  duration: number
  result: 'SUCCESS' | 'FAILURE' | 'UNSTABLE' | 'ABORTED' | 'NOT_BUILT' | null
  building: boolean
  queueId: number | null
  actions: Array<{
    _class?: string
    causes?: Array<{ shortDescription?: string; userName?: string; userId?: string }>
  }>
}

function extractStarter(actions: JenkinsBuildResponse['actions']): string | null {
  for (const a of actions ?? []) {
    if (a._class?.endsWith('CauseAction')) {
      for (const c of a.causes ?? []) {
        if (c.userName) return c.userName
        if (c.shortDescription) return c.shortDescription
      }
    }
  }
  return null
}

function toBuild(data: JenkinsBuildResponse): Build {
  return {
    number: data.number,
    url: data.url,
    fullDisplayName: data.fullDisplayName,
    timestamp: data.timestamp,
    duration: data.duration,
    result: data.result,
    building: data.building,
    queueId: data.queueId,
    whoStarted: extractStarter(data.actions),
  }
}

const BUILD_TREE =
  'tree=number,url,fullDisplayName,timestamp,duration,result,building,queueId,actions[causes[userName,shortDescription]]'

export async function listBuilds(jobPath: string, limit = 20): Promise<Build[]> {
  return withRetry(
    async () => {
      const client = buildClient()
      const url = `${jobPathToUrl(jobPath)}/api/json?${BUILD_TREE}`
      const response = await client.get<{ builds: JenkinsBuildResponse[] }>(url)
      // Jenkins returns all builds via this endpoint; slice in memory.
      const all = (response.data.builds ?? []).map(toBuild)
      return all.slice(0, limit)
    },
    { jobPath }
  )
}

export async function getBuild(jobPath: string, buildNumber: number): Promise<Build> {
  return withRetry(
    async () => {
      const client = buildClient()
      const url = `${jobPathToUrl(jobPath)}/${buildNumber}/api/json?${BUILD_TREE}`
      const response = await client.get<JenkinsBuildResponse>(url)
      return toBuild(response.data)
    },
    { jobPath, buildNumber }
  )
}

/**
 * Get the console log text for a build.
 * Returns raw text. Caller decides how to render (full vs tail, colorize).
 */
export async function getBuildLog(jobPath: string, buildNumber: number): Promise<string> {
  return withRetry(
    async () => {
      const client = buildClient()
      const url = `${jobPathToUrl(jobPath)}/${buildNumber}/logText/progressiveText`
      const response = await client.get<string>(url, { responseType: 'text', transformResponse: [(d) => d] })
      return response.data ?? ''
    },
    { jobPath, buildNumber }
  )
}

/**
 * Trigger a new build of a job. Fire-and-forget: returns the queue URL when Jenkins enqueued
 * successfully, throws otherwise (e.g. 403 if job is disabled, 404 if job missing, 405 if CSRF).
 */
export async function triggerBuild(jobPath: string): Promise<{ queueUrl: string }> {
  return withRetry(
    async () => {
      const client = buildClient()
      const url = `${jobPathToUrl(jobPath)}/build`
      const response = await client.post<unknown>(url, undefined, {
        // Jenkins returns 201 + Location header pointing to the queue item.
        maxRedirects: 0,
        validateStatus: (s) => s === 200 || s === 201 || s === 302,
      })
      const queueUrl =
        (response.headers as Record<string, string | undefined>)['location'] ??
        (response.headers as Record<string, string | undefined>)['Location'] ??
        ''
      return { queueUrl }
    },
    { jobPath }
  )
}
