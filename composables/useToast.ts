export function useToast() {
  const toast = useState<{ title: string; message: string; kind: 'ok' | 'err'; id: number } | null>('toast', () => null)
  let t: any
  return {
    toast,
    show(title: string, message: string, kind: 'ok' | 'err' = 'ok') {
      toast.value = { title, message, kind, id: Date.now() }
      clearTimeout(t); t = setTimeout(() => (toast.value = null), 5200)
    }
  }
}
