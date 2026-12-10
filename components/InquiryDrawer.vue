<script setup lang="ts">
// Interactive Project Inquiry Form (TDD §4.4) → POST /api/inquiry (validated server-side, webhook relay).
import { SERVICES, BUDGETS } from '~/server/utils/inquiry'
const inq = useInquiry()
const { show } = useToast()
const cfg = useRuntimeConfig()

type State = 'idle' | 'sending' | 'done'
const state = ref<State>('idle')
const errors = reactive<Record<string, string>>({})
const form = reactive({ name: '', email: '', company: '', services: [] as string[], budget: '', message: '', website: '' })
const openedAt = ref(0)
const panel = ref<HTMLElement | null>(null)
let lastFocus: HTMLElement | null = null

watch(() => inq.isOpen.value, async (o) => {
  if (!import.meta.client) return
  document.body.classList.toggle('labs-lock', o || document.body.dataset.labs === '1')
  if (o) {
    lastFocus = document.activeElement as HTMLElement
    openedAt.value = Date.now(); state.value = 'idle'
    Object.keys(errors).forEach((k) => delete errors[k])
    if (inq.preset.value.service && !form.services.includes(inq.preset.value.service)) form.services = [inq.preset.value.service]
    if (inq.preset.value.project && !form.message) form.message = `Re: ${inq.preset.value.project} — `
    await nextTick(); panel.value?.querySelector<HTMLElement>('input,button')?.focus()
  } else lastFocus?.focus?.()
})

function toggleService(s: string) { form.services = form.services.includes(s) ? form.services.filter((x) => x !== s) : [...form.services, s]; delete errors.services }
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') return inq.close()
  if (e.key !== 'Tab' || !panel.value) return // focus trap
  const f = [...panel.value.querySelectorAll<HTMLElement>('button,input,textarea,a[href]')].filter((el) => !el.hasAttribute('disabled') && el.offsetParent !== null)
  if (!f.length) return
  const first = f[0], last = f[f.length - 1]
  if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault() }
  else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault() }
}

const preview = computed(() => {
  const s = form.services.length ? form.services.join(' + ') : '…'
  return `${form.name || 'You'} · ${form.company || 'your company'} → ${s} · budget ${form.budget || '…'}`
})

async function submit() {
  Object.keys(errors).forEach((k) => delete errors[k])
  if (form.name.trim().length < 2) errors.name = 'Please enter your name.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) errors.email = 'Please enter a valid email.'
  if (!form.services.length) errors.services = 'Pick at least one service.'
  if (!form.budget) errors.budget = 'Pick a budget range.'
  if (form.message.trim().length < 10) errors.message = 'Tell us a little more (min. 10 characters).'
  if (Object.keys(errors).length) { await nextTick(); panel.value?.querySelector<HTMLElement>('[data-invalid="true"]')?.focus(); return }
  state.value = 'sending'
  try {
    await $fetch('/api/inquiry', { method: 'POST', body: { ...form, source: inq.preset.value.source || 'contact', page: location.pathname, elapsedMs: Date.now() - openedAt.value } })
    state.value = 'done'
    show('Brief received!', 'It landed safely with the Dijiwa team. We will reply soon.')
    Object.assign(form, { name: '', email: '', company: '', services: [], budget: '', message: '', website: '' })
  } catch (e: any) {
    state.value = 'idle'
    const fe = e?.data?.data?.errors
    if (fe) Object.assign(errors, fe)
    else show('Could not send', e?.statusMessage || `Please email ${cfg.public.contactEmail} directly.`, 'err')
  }
}
</script>

<template>
  <Transition name="drawer">
    <div v-if="inq.isOpen.value" class="fixed inset-0 z-[55]" role="dialog" aria-modal="true" aria-labelledby="inq-title" @keydown="onKey">
      <div class="absolute inset-0 bg-obsidian-950/80 backdrop-blur-md" @click="inq.close()" />
      <aside ref="panel" class="drawer-panel glass-obsidian hairline-crimson absolute right-0 top-0 flex h-[100dvh] w-full max-w-xl flex-col border-l">
        <div class="flex shrink-0 items-start justify-between gap-4 px-6 pb-4 pt-6 sm:px-10 sm:pt-10">
          <div><p class="eyebrow">Start a project</p><h2 id="inq-title" class="mt-2 font-display text-4xl leading-none sm:text-5xl">Let's make <span class="font-serif font-normal italic text-crimson-600">something</span>.</h2></div>
          <button type="button" class="rounded-full border hairline px-3 py-2 text-xs hover:border-crimson-600" aria-label="Close form" @click="inq.close()">✕</button>
        </div>

        <!-- scrollable body: data-lenis-prevent lets the wheel scroll this panel while the page behind is locked -->
        <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-6 sm:px-10" data-lenis-prevent>
        <div v-if="state === 'done'" class="mt-8 space-y-4" role="status">
          <p class="font-display text-3xl">You're in<span class="text-crimson-600">!</span></p>
          <p class="text-techgray">Thank you! The Dijiwa team will be in touch very soon. Prefer to chat? Ping us on WhatsApp at <a class="text-crimson-500 underline" href="https://wa.me/6287832005669">{{ cfg.public.contactPhone }}</a>.</p>
          <button type="button" class="btn-ghost" @click="inq.close()">Close</button>
        </div>

        <form v-else id="inq-form" class="mt-4 space-y-7" novalidate @submit.prevent="submit">
          <!-- honeypot: hidden from humans & AT -->
          <div class="absolute -left-[9999px]" aria-hidden="true"><label>Website<input v-model="form.website" type="text" tabindex="-1" autocomplete="off" name="website"></label></div>

          <fieldset>
            <legend class="text-[11px] uppercase  text-techgray">01 — What do you need?</legend>
            <div class="mt-3 flex flex-wrap gap-2" role="group" :aria-describedby="errors.services ? 'e-services' : undefined">
              <button v-for="s in SERVICES" :key="s" type="button" class="chip" :aria-pressed="form.services.includes(s)" :data-invalid="!!errors.services" @click="toggleService(s)">{{ s }}</button>
            </div>
            <p v-if="errors.services" id="e-services" class="mt-2 text-xs text-crimson-400" role="alert">{{ errors.services }}</p>
          </fieldset>

          <fieldset>
            <legend class="text-[11px] uppercase  text-techgray">02 — Budget range</legend>
            <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup">
              <button v-for="b in BUDGETS" :key="b" type="button" role="radio" class="chip text-center" :aria-checked="form.budget === b" :data-invalid="!!errors.budget" @click="form.budget = b; delete errors.budget">{{ b }}</button>
            </div>
            <p v-if="errors.budget" class="mt-2 text-xs text-crimson-400" role="alert">{{ errors.budget }}</p>
          </fieldset>

          <div class="grid gap-5 sm:grid-cols-2">
            <label class="block"><span class="text-[11px] uppercase  text-techgray">Name</span>
              <input v-model="form.name" name="name" autocomplete="name" required :data-invalid="!!errors.name" :aria-invalid="!!errors.name" class="mt-2 w-full border-b border-wire bg-transparent py-2.5 outline-none transition-colors placeholder:text-wire focus:border-crimson-600" placeholder="Arya Pratama">
              <span v-if="errors.name" class="mt-1 block text-xs text-crimson-400" role="alert">{{ errors.name }}</span></label>
            <label class="block"><span class="text-[11px] uppercase  text-techgray">Email</span>
              <input v-model="form.email" name="email" type="email" autocomplete="email" required :data-invalid="!!errors.email" :aria-invalid="!!errors.email" class="mt-2 w-full border-b border-wire bg-transparent py-2.5 outline-none transition-colors placeholder:text-wire focus:border-crimson-600" placeholder="arya@company.com">
              <span v-if="errors.email" class="mt-1 block text-xs text-crimson-400" role="alert">{{ errors.email }}</span></label>
          </div>
          <label class="block"><span class="text-[11px] uppercase  text-techgray">Company (optional)</span>
            <input v-model="form.company" name="organization" autocomplete="organization" class="mt-2 w-full border-b border-wire bg-transparent py-2.5 outline-none transition-colors focus:border-crimson-600"></label>
          <label class="block"><span class="text-[11px] uppercase  text-techgray">03 — Tell us about it</span>
            <textarea v-model="form.message" name="message" rows="4" required :data-invalid="!!errors.message" :aria-invalid="!!errors.message" class="mt-2 w-full resize-none rounded-lg border border-wire bg-obsidian-950/60 p-3 outline-none transition-colors placeholder:text-wire focus:border-crimson-600" placeholder="Tell us about your product, your timeline, or the challenge keeping you up at night…" />
            <span v-if="errors.message" class="mt-1 block text-xs text-crimson-400" role="alert">{{ errors.message }}</span></label>

          <p class="hairline rounded-lg border bg-obsidian-950/50 p-3 text-[11px] leading-relaxed text-techgray" aria-live="polite"><span class="text-crimson-500">BRIEF //</span> {{ preview }}</p>

        </form>
        </div>
        <!-- footer always visible: the send button can never be clipped or scrolled away -->
        <div v-if="state !== 'done'" class="shrink-0 border-t border-wire/60 bg-obsidian-950/60 px-6 pt-4 sm:px-10" style="padding-bottom: max(1rem, env(safe-area-inset-bottom))">
          <button type="submit" form="inq-form" class="btn-primary w-full justify-center py-4 disabled:opacity-60" :disabled="state === 'sending'">{{ state === 'sending' ? 'Sending…' : 'Send brief ↗' }}</button>
          <p class="mt-3 text-center text-xs text-techgray">Or email <a class="text-alabaster underline" :href="`mailto:${cfg.public.contactEmail}`">{{ cfg.public.contactEmail }}</a></p>
        </div>
      </aside>
    </div>
  </Transition>
</template>
