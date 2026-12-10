export default defineEventHandler(() => { const db = useDb(); return { categories: listCategories(db), projects: listProjects(db, { drafts: true }) } })
