// Tiny schema engine shared by the server (validation / sanitising) and the admin UI (form rendering).
export type Field =
  | { type: 'text'; label: string; max?: number; help?: string; placeholder?: string; required?: boolean; secret?: boolean; pattern?: string; patternHint?: string; url?: boolean }
  | { type: 'textarea'; label: string; max?: number; rows?: number; help?: string; required?: boolean }
  | { type: 'number'; label: string; min?: number; max?: number; help?: string }
  | { type: 'boolean'; label: string; help?: string }
  | { type: 'select'; label: string; options: string[]; help?: string }
  | { type: 'strings'; label: string; max?: number; itemMax?: number; help?: string }
  | { type: 'list'; label: string; item: Field; max?: number; titleKey?: string; help?: string }
  | { type: 'object'; label: string; fields: Record<string, Field>; help?: string }

// eslint-disable-next-line no-control-regex
const clean = (s: unknown, max: number) => String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max)

export function sanitize(f: Field, v: unknown, path: string, errs: Record<string, string>): any {
  switch (f.type) {
    case 'text': {
      const s = clean(v, f.max ?? 200).replace(/\s*\n+\s*/g, ' ')
      if (f.required && !s) errs[path] = `${f.label} is required.`
      else if (s && f.url && !/^https?:\/\/[^\s]+$/.test(s)) errs[path] = `${f.label} must start with http:// or https://`
      else if (s && f.pattern && !new RegExp(f.pattern).test(s)) errs[path] = f.patternHint || `${f.label} has an invalid format.`
      return s
    }
    case 'textarea': { const s = clean(v, f.max ?? 2000); if (f.required && !s) errs[path] = `${f.label} is required.`; return s }
    case 'number': { const n = Number(v); if (!Number.isFinite(n)) { errs[path] = `${f.label} must be a number.`; return f.min ?? 0 } return Math.min(f.max ?? 1e9, Math.max(f.min ?? -1e9, n)) }
    case 'boolean': return v === true || v === 'true'
    case 'select': return f.options.includes(String(v)) ? String(v) : f.options[0]
    case 'strings': return (Array.isArray(v) ? v : []).map((x) => clean(x, f.itemMax ?? 120)).filter(Boolean).slice(0, f.max ?? 30)
    case 'list': return (Array.isArray(v) ? v : []).slice(0, f.max ?? 30).map((x, i) => sanitize(f.item, x, `${path}[${i}]`, errs))
    case 'object': {
      const o: Record<string, any> = {}; const src = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>
      for (const [k, sub] of Object.entries(f.fields)) o[k] = sanitize(sub, src[k], path ? `${path}.${k}` : k, errs)
      return o
    }
  }
}
export function sanitizeRoot(f: Field, v: unknown) { const errors: Record<string, string> = {}; const value = sanitize(f, v, '', errors); return { value, errors, ok: !Object.keys(errors).length } }

/** Empty value for a field (used when the admin clicks “Add item”). */
export function blankValue(f: Field): any {
  switch (f.type) {
    case 'text': case 'textarea': return ''
    case 'number': return f.min ?? 0
    case 'boolean': return false
    case 'select': return f.options[0]
    case 'strings': case 'list': return []
    case 'object': return Object.fromEntries(Object.entries(f.fields).map(([k, s]) => [k, blankValue(s)]))
  }
}
