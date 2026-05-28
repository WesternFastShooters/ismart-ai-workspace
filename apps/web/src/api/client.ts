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
