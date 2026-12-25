// Only use from server components. Keep private credentials in FastAPI.
export const apiOrigin = process.env.API_BASE_URL ?? "http://127.0.0.1:8000";
export const sessionCookie = process.env.SESSION_COOKIE_NAME ?? "rw_session";
if (!/^http:\/\/127\.0\.0\.1:\d{4,5}$/.test(apiOrigin)) {
  throw new Error("Expected local Rolewise API");
}
