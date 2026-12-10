import type { Catalog } from '~/server/utils/cms'
export function useCatalog() {
  return useAsyncData<Catalog>('catalog', () => $fetch('/api/projects'), { default: () => ({ categories: [], projects: [] }) })
}
