const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"

export async function api<T = Record<string, unknown>>(token: string, method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {}
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers["Content-Type"] = "application/json"
  const response = await fetch(base + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await response.text()
  const data = (text ? JSON.parse(text) : {}) as T & { error?: string }
  if (!response.ok) throw new Error(data.error || "request failed")
  return data
}
