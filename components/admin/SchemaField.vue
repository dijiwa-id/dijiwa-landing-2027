<script setup lang="ts">
// Recursive, schema-driven form control. Immutable updates: every change emits a new value for its parent.
import { blankValue, type Field } from '~/data/schema'
const props = defineProps<{ field: Field; modelValue: any; path: string; errors: Record<string, string>; readonly?: boolean; bare?: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [v: any] }>()
const set = (v: any) => emit('update:modelValue', v)
const err = computed(() => props.errors[props.path])
const open = ref<Record<number, boolean>>({})
const arr = computed<any[]>(() => (Array.isArray(props.modelValue) ? props.modelValue : []))
const setAt = (i: number, v: any) => set(arr.value.map((x, j) => (j === i ? v : x)))
const move = (i: number, d: number) => { const a = [...arr.value], j = i + d; if (j < 0 || j >= a.length) return;[a[i], a[j]] = [a[j], a[i]]; set(a) }
const remove = (i: number) => set(arr.value.filter((_, j) => j !== i))
const add = () => { const f = props.field as any; const n = arr.value.length; set([...arr.value, f.type === 'list' ? blankValue(f.item) : '']); if (f.type === 'list') open.value = { ...open.value, [n]: true } }
const title = (f: any, it: any, i: number) => (f.titleKey && it?.[f.titleKey] ? String(it[f.titleKey]) : '') || `${f.item.label || 'Item'} ${i + 1}`
const inp = 'adm-input'
const full = computed(() => ['textarea', 'strings', 'list', 'object'].includes(props.field.type))
</script>
<template>
  <div class="adm-field" :class="{ 'adm-full': full && !bare }">
    <template v-if="field.type === 'object'">
      <p v-if="field.label && !bare" class="adm-sub">{{ field.label }}</p>
      <div class="adm-grid">
        <SchemaField v-for="(sub, k) in field.fields" :key="k" :field="sub" :model-value="modelValue?.[k]" :path="path ? `${path}.${k}` : String(k)" :errors="errors" :readonly="readonly" @update:model-value="set({ ...modelValue, [k]: $event })" />
      </div>
    </template>
    <label v-else-if="field.type === 'text'" class="adm-lbl">{{ field.label }}<span v-if="field.required" class="adm-req"> *</span>
      <input :class="inp" :value="modelValue" :placeholder="field.placeholder" :maxlength="field.max" :readonly="readonly" autocomplete="off" @input="set(($event.target as HTMLInputElement).value)">
      <small v-if="field.help && !err" class="adm-help">{{ field.help }}</small></label>
    <label v-else-if="field.type === 'textarea'" class="adm-lbl">{{ field.label }}<span v-if="field.required" class="adm-req"> *</span>
      <textarea :class="inp" :value="modelValue" :rows="field.rows || 3" :maxlength="field.max" :readonly="readonly" @input="set(($event.target as HTMLTextAreaElement).value)" />
      <small class="adm-help">{{ field.help }}<span v-if="field.max" class="adm-count"> {{ String(modelValue || '').length }}/{{ field.max }}</span></small></label>
    <label v-else-if="field.type === 'number'" class="adm-lbl">{{ field.label }}
      <input :class="inp" type="number" :value="modelValue" :min="field.min" :max="field.max" :readonly="readonly" @input="set(Number(($event.target as HTMLInputElement).value))"></label>
    <label v-else-if="field.type === 'select'" class="adm-lbl">{{ field.label }}
      <select :class="inp" :value="modelValue" :disabled="readonly" @change="set(($event.target as HTMLSelectElement).value)"><option v-for="o in field.options" :key="o" :value="o">{{ o }}</option></select></label>
    <label v-else-if="field.type === 'boolean'" class="adm-switch"><input type="checkbox" :checked="!!modelValue" :disabled="readonly" @change="set(($event.target as HTMLInputElement).checked)"><span class="adm-track" /><span>{{ field.label }}<small v-if="field.help" class="adm-help block">{{ field.help }}</small></span></label>
    <div v-else-if="field.type === 'strings'">
      <p class="adm-lbl">{{ field.label }}</p>
      <div v-for="(s, i) in arr" :key="i" class="adm-row">
        <input :class="inp" :value="s" :maxlength="field.itemMax" :readonly="readonly" @input="setAt(i, ($event.target as HTMLInputElement).value)">
        <template v-if="!readonly"><button type="button" class="adm-ico" aria-label="Move up" @click="move(i, -1)"><AdminIcon n="up" :size="14" /></button><button type="button" class="adm-ico" aria-label="Move down" @click="move(i, 1)"><AdminIcon n="down" :size="14" /></button><button type="button" class="adm-ico" aria-label="Remove" @click="remove(i)"><AdminIcon n="x" :size="14" /></button></template>
      </div>
      <button v-if="!readonly && arr.length < (field.max ?? 30)" type="button" class="adm-btn adm-sm" @click="add"><AdminIcon n="plus" :size="14" /> Add</button>
      <small v-if="field.help" class="adm-help">{{ field.help }}</small>
    </div>
    <div v-else-if="field.type === 'list'">
      <p class="adm-lbl">{{ field.label }} <span class="adm-count">({{ arr.length }}{{ field.max ? '/' + field.max : '' }})</span></p>
      <div v-for="(it, i) in arr" :key="i" class="adm-item">
        <div class="adm-item-h">
          <button type="button" class="adm-item-t" :aria-expanded="!!open[i]" @click="open = { ...open, [i]: !open[i] }"><AdminIcon :n="open[i] ? 'down' : 'up'" :size="14" style="transform:rotate(90deg)" /> <span>{{ title(field, it, i) }}</span></button>
          <span v-if="!readonly" class="adm-acts"><button type="button" class="adm-ico" aria-label="Move up" @click="move(i, -1)"><AdminIcon n="up" :size="14" /></button><button type="button" class="adm-ico" aria-label="Move down" @click="move(i, 1)"><AdminIcon n="down" :size="14" /></button><button type="button" class="adm-ico" aria-label="Remove item" @click="remove(i)"><AdminIcon n="trash" :size="14" /></button></span>
        </div>
        <div v-show="open[i]" class="adm-item-b"><SchemaField :field="field.item" :model-value="it" :path="`${path}[${i}]`" :errors="errors" :readonly="readonly" bare @update:model-value="setAt(i, $event)" /></div>
      </div>
      <button v-if="!readonly && arr.length < (field.max ?? 30)" type="button" class="adm-btn adm-sm" @click="add"><AdminIcon n="plus" :size="14" /> Add {{ (field.item.label || 'item').toLowerCase() }}</button>
    </div>
    <p v-if="err" class="adm-err" role="alert">{{ err }}</p>
  </div>
</template>
