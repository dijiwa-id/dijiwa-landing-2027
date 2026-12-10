export function useInquiry() {
  const isOpen = useState('inquiry-open', () => false)
  const preset = useState<{ service?: string; project?: string; source?: 'lets-connect' | 'contact' }>('inquiry-preset', () => ({}))
  return {
    isOpen, preset,
    open(p: { service?: string; project?: string; source?: 'lets-connect' | 'contact' } = {}) { preset.value = p; isOpen.value = true },
    close() { isOpen.value = false }
  }
}
