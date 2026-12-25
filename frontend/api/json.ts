export function sendJson(path: string, method: "POST" | "PUT" | "PATCH", payload: object, options?: RequestInit) {
  return fetch(path, {
    ...options,
    method,
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify(payload),
  });
}
