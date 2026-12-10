<script setup lang="ts">
const { toast } = useToast()
</script>
<template>
  <Transition enter-active-class="transition duration-300" enter-from-class="translate-y-4 opacity-0" leave-active-class="transition duration-200" leave-to-class="opacity-0">
    <div v-if="toast" class="glass-obsidian fixed bottom-14 right-4 z-[80] max-w-sm rounded-xl border p-4 sm:right-6" :class="toast.kind === 'ok' ? 'hairline-crimson' : 'border-yellow-500/50'" role="status" aria-live="polite">
      <p class="font-mono text-xs uppercase tracking-wider text-alabaster">{{ toast.title }}</p>
      <p class="mt-0.5 text-xs text-techgray">{{ toast.message }}</p>
    </div>
  </Transition>
</template>
