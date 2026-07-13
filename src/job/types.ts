export type Job = {
  name: string
  fullName: string       // slash-separated path, e.g. "team-a/backend/api-test"
  url: string
  description: string
  displayName: string
  buildable: boolean
  inQueue: boolean
  lastBuildNumber: number | null
  lastBuildStatus: 'SUCCESS' | 'FAILURE' | 'UNSTABLE' | 'ABORTED' | 'IN_PROGRESS' | 'NOT_BUILT' | 'UNKNOWN' | null
  lastBuildTimestamp: number | null
  color: string          // raw Jenkins color e.g. "blue", "red", "disabled", "notbuilt"
}

export type Build = {
  number: number
  url: string
  fullDisplayName: string
  timestamp: number         // epoch ms
  duration: number          // ms
  result: 'SUCCESS' | 'FAILURE' | 'UNSTABLE' | 'ABORTED' | 'NOT_BUILT' | null
  building: boolean
  queueId: number | null
  whoStarted: string | null
}
