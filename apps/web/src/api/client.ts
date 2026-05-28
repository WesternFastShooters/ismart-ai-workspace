const metaEnv = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env ?? {}
const API_BASE_URL =
  metaEnv.UMI_APP_API_BASE_URL ||
  process.env.UMI_APP_API_BASE_URL ||
  metaEnv.VITE_API_BASE_URL ||
  process.env.VITE_API_BASE_URL ||
  'http://127.0.0.1:3001'

export class ApiError extends Error {
  status: number
  payload?: unknown

  constructor(params: { message: string; status: number; payload?: unknown }) {
    super(params.message)
    this.name = 'ApiError'
    this.status = params.status
    this.payload = params.payload
  }
}

export const apiRequest = async <T>(path: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  })

  if (!response.ok) {
    const detail = await response.text()
    let payload: unknown
    let message = detail || `API request failed: ${response.status}`

    try {
      payload = detail ? JSON.parse(detail) : undefined
      if (payload && typeof payload === 'object' && 'error' in payload) {
        const errorPayload = (payload as { error?: unknown }).error
        if (typeof errorPayload === 'string') {
          message = errorPayload
        } else if (
          errorPayload &&
          typeof errorPayload === 'object' &&
          'message' in errorPayload &&
          typeof (errorPayload as { message?: unknown }).message === 'string'
        ) {
          message = String((errorPayload as { message: string }).message)
        }
      }
    } catch {
      payload = undefined
    }

    throw new ApiError({ message, status: response.status, payload })
  }

  return (await response.json()) as T
}

export const apiStream = async <T>(
  path: string,
  init: RequestInit,
  onEvent: (eventName: string, payload: T) => void,
) => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      ...(init.headers ?? {}),
    },
  })

  if (!response.ok) {
    const detail = await response.text()
    throw new ApiError({
      message: detail || `API stream failed: ${response.status}`,
      status: response.status,
    })
  }

  if (!response.body) {
    throw new ApiError({
      message: 'stream response body is unavailable',
      status: response.status,
    })
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  const flushEvent = (chunk: string) => {
    const lines = chunk.split('\n')
    let eventName = 'message'
    const dataLines: string[] = []
    for (const rawLine of lines) {
      const line = rawLine.trimEnd()
      if (line.startsWith('event:')) {
        eventName = line.slice('event:'.length).trim()
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice('data:'.length).trim())
      }
    }
    if (!dataLines.length) {
      return
    }
    onEvent(eventName, JSON.parse(dataLines.join('\n')) as T)
  }

  while (true) {
    const { done, value } = await reader.read()
    buffer += decoder.decode(value ?? new Uint8Array(), { stream: !done })

    let boundaryIndex = buffer.indexOf('\n\n')
    while (boundaryIndex >= 0) {
      const eventChunk = buffer.slice(0, boundaryIndex)
      buffer = buffer.slice(boundaryIndex + 2)
      if (eventChunk.trim()) {
        flushEvent(eventChunk)
      }
      boundaryIndex = buffer.indexOf('\n\n')
    }

    if (done) {
      if (buffer.trim()) {
        flushEvent(buffer)
      }
      break
    }
  }
}
