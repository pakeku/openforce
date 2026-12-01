const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"

export async function api(token: string, method: string, path: string, body?: unknown) {
  const headers: Record<string, string> = {}
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers["Content-Type"] = "application/json"
  const response = await fetch(base + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await response.text()
  const data = text ? JSON.parse(text) as { error?: string; token?: string; organization?: string } : null
  if (!response.ok) throw new Error(data?.error || "request failed")
  return data
}
