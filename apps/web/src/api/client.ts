const metaEnv = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env ?? {}
const API_BASE_URL =
  metaEnv.UMI_APP_API_BASE_URL ||
  process.env.UMI_APP_API_BASE_URL ||
  metaEnv.VITE_API_BASE_URL ||
  process.env.VITE_API_BASE_URL ||
  'http://127.0.0.1:3001'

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
    throw new Error(detail || `API request failed: ${response.status}`)
  }

  return (await response.json()) as T
}
