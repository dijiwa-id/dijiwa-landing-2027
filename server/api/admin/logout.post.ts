export default defineEventHandler((event) => {
  audit(event, 'logout'); endSession(useDb(), getCookie(event, COOKIE)); clearSessionCookie(event); return { ok: true }
})
