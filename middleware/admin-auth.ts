export default defineNuxtRouteMiddleware(async (to) => {
  const { me, load, can } = useAdmin()
  if (!me.value && !(await load())) return navigateTo('/admin/login')
  const perm = to.meta.perm as any
  if (perm && !can(perm)) return navigateTo('/admin')
})
