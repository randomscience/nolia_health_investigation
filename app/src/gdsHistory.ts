const HISTORY_COOKIE_NAME = 'gds_result_history'
const HISTORY_MAX_AGE_SECONDS = 60 * 60 * 24 * 365
export const MAX_GDS_HISTORY_RECORDS = 30

export interface GDSResultRecord {
  score: number
  timestamp: string
}

function isGDSResultRecord(value: unknown): value is GDSResultRecord {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('score' in value) ||
    !('timestamp' in value)
  ) {
    return false
  }

  return (
    typeof value.score === 'number' &&
    Number.isInteger(value.score) &&
    value.score >= 0 &&
    value.score <= 30 &&
    typeof value.timestamp === 'string' &&
    Number.isFinite(Date.parse(value.timestamp))
  )
}

export function parseGDSResultRecords(value: unknown): GDSResultRecord[] {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    value.length > MAX_GDS_HISTORY_RECORDS ||
    !value.every(isGDSResultRecord)
  ) {
    throw new Error('Imported GDS result history has an unexpected format.')
  }

  return value.map(({ score, timestamp }) => ({ score, timestamp }))
}

export function loadGDSResultHistory(): GDSResultRecord[] {
  const cookie = document.cookie
    .split(';')
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${HISTORY_COOKIE_NAME}=`))

  if (!cookie) {
    return []
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(decodeURIComponent(cookie.slice(HISTORY_COOKIE_NAME.length + 1)))
  } catch {
    throw new Error('Saved result history cookie is invalid.')
  }

  if (!Array.isArray(parsed) || !parsed.every(isGDSResultRecord)) {
    throw new Error('Saved result history cookie has an unexpected format.')
  }

  return parsed.slice(-MAX_GDS_HISTORY_RECORDS)
}

function saveGDSResultHistory(history: GDSResultRecord[]): GDSResultRecord[] {
  const secureAttribute = window.location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${HISTORY_COOKIE_NAME}=${encodeURIComponent(JSON.stringify(history))}; Max-Age=${HISTORY_MAX_AGE_SECONDS}; Path=/; SameSite=Lax${secureAttribute}`

  if (!document.cookie.split(';').some((item) => item.trim().startsWith(`${HISTORY_COOKIE_NAME}=`))) {
    throw new Error('The browser did not save the result history cookie.')
  }

  return history
}

export function appendGDSResult(record: GDSResultRecord): GDSResultRecord[] {
  if (!isGDSResultRecord(record)) {
    throw new Error('Cannot save an invalid GDS result.')
  }

  const history = [...loadGDSResultHistory(), record].slice(-MAX_GDS_HISTORY_RECORDS)
  return saveGDSResultHistory(history)
}

export function mergeGDSResultHistory(records: GDSResultRecord[]): GDSResultRecord[] {
  if (!records.every(isGDSResultRecord)) {
    throw new Error('Cannot import an invalid GDS result.')
  }

  const uniqueRecords = new Map<string, GDSResultRecord>()
  for (const record of [...loadGDSResultHistory(), ...records]) {
    uniqueRecords.set(`${record.timestamp}:${record.score}`, record)
  }

  const history = [...uniqueRecords.values()]
    .sort((first, second) => Date.parse(first.timestamp) - Date.parse(second.timestamp))
    .slice(-MAX_GDS_HISTORY_RECORDS)

  return saveGDSResultHistory(history)
}

export function clearGDSResultHistory(): void {
  const secureAttribute = window.location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${HISTORY_COOKIE_NAME}=; Max-Age=0; Path=/; SameSite=Lax${secureAttribute}`

  if (document.cookie.split(';').some((item) => item.trim().startsWith(`${HISTORY_COOKIE_NAME}=`))) {
    throw new Error('The browser did not clear the result history cookie.')
  }
}
