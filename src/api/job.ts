import axios from 'axios'
import type { Job } from '../job/types.js'
import { buildClient, withRetry } from './client.js'

type JenkinsJobResponse = {
  _class: string
  name: string
  fullName: string
  displayName: string
  url: string
  description: string | null
  buildable: boolean
  inQueue: boolean
  color: string
  lastBuild: {
    number: number
    result: 'SUCCESS' | 'FAILURE' | 'UNSTABLE' | 'ABORTED' | 'NOT_BUILT' | null
    timestamp: number
  } | null
  lastCompletedBuild: {
    number: number
    result: 'SUCCESS' | 'FAILURE' | 'UNSTABLE' | 'ABORTED' | 'NOT_BUILT' | null
    timestamp: number
  } | null
}

export function normalizeColorToStatus(
  color: string
): 'SUCCESS' | 'FAILURE' | 'UNSTABLE' | 'ABORTED' | 'IN_PROGRESS' | 'NOT_BUILT' | 'UNKNOWN' | null {
  if (!color) return null
  if (color === 'disabled') return null
  if (color === 'notbuilt' || color === 'nobuilt') return 'NOT_BUILT'
  // Anime suffix means the build is currently in progress (Jenkins blinks the status).
  if (color.endsWith('_anime')) return 'IN_PROGRESS'
  // Jenkins color convention: <status> (e.g. "blue", "red", "yellow", "aborted")
  if (color === 'blue') return 'SUCCESS'
  if (color === 'red') return 'FAILURE'
  if (color === 'yellow') return 'UNSTABLE'
  if (color === 'aborted') return 'ABORTED'
  return 'UNKNOWN'
}

function toJob(data: JenkinsJobResponse): Job {
  // Handle cases where color might be undefined (folder without builds, etc.)
  const color = data.color ?? ''
  const isAnime = color.endsWith('_anime')
  // For lastBuild status, prefer the explicit lastBuild result if present; fall back to lastCompletedBuild.
  const buildSource = data.lastBuild ?? data.lastCompletedBuild
  let resultStatus: Job['lastBuildStatus'] = null
  if (buildSource?.result) {
    resultStatus = buildSource.result as Job['lastBuildStatus']
  } else if (isAnime) {
    resultStatus = 'IN_PROGRESS'
  } else {
    resultStatus = normalizeColorToStatus(color)
  }
  return {
    name: data.name,
    fullName: data.fullName,
    url: data.url,
    description: data.description ?? '',
    displayName: data.displayName,
    buildable: data.buildable,
    inQueue: data.inQueue,
    lastBuildNumber: buildSource?.number ?? null,
    lastBuildStatus: resultStatus,
    lastBuildTimestamp: buildSource?.timestamp ?? null,
    color: data.color,
  }
}

/**
 * Convert a user-friendly job path ("team-a/backend/api-test") to the Jenkins URL segment
 * used by the REST API: "/job/team-a/job/backend/job/api-test".
 * The first segment "" then "/job/" + segments joined by "/job/".
 */
export function jobPathToUrl(jobPath: string): string {
  if (!jobPath || jobPath.trim() === '') return ''
  const parts = jobPath.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean)
  return '/job/' + parts.map(encodeURIComponent).join('/job/')
}

/**
 * Convert a Jenkins URL segment back to a slash-separated user path.
 * "/job/team-a/job/backend/job/api-test" -> "team-a/backend/api-test"
 */
export function urlToJobPath(urlSegment: string): string {
  if (!urlSegment) return ''
  return urlSegment
    .split('/job/')
    .map((s) => decodeURIComponent(s))
    .filter(Boolean)
    .join('/')
}

export async function listJobs(folderPath = ''): Promise<Job[]> {
  return withRetry(async () => {
    const client = buildClient()
    const url = jobPathToUrl(folderPath) + '/api/json?tree=jobs[name,fullName,displayName,url,description,buildable,inQueue,color,lastBuild[number,result,timestamp],lastCompletedBuild[number,result,timestamp]]'
    const response = await client.get<{ jobs: JenkinsJobResponse[] }>(url)
    return (response.data.jobs ?? []).map(toJob)
  })
}

export async function getJob(jobPath: string): Promise<Job> {
  return withRetry(
    async () => {
      const client = buildClient()
      const url = jobPathToUrl(jobPath) + '/api/json?tree=name,fullName,displayName,url,description,buildable,inQueue,color,lastBuild[number,result,timestamp],lastCompletedBuild[number,result,timestamp]'
      const response = await client.get<JenkinsJobResponse>(url)
      return toJob(response.data)
    },
    { jobPath }
  )
}
