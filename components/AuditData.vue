<script setup lang="ts">
const props = defineProps<{ value: Record<string, unknown> | null; tone?: 'before' | 'after' }>();
const entries = computed(() => Object.entries(props.value ?? {}).filter(([, value]) => value !== undefined));
function label(key: string): string {
  return key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}
function display(value: unknown): string {
  if (value === null || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (Array.isArray(value)) return value.length ? value.map((item) => typeof item === 'object' ? 'Record' : String(item)).join(' · ') : 'None';
  if (typeof value === 'object') {
    const keys = Object.keys(value as Record<string, unknown>);
    return keys.length ? keys.map((key) => label(key)).join(' · ') : 'Empty record';
  }
  return String(value);
}
</script>
<template>
  <div v-if="!entries.length" class="rounded-lg border border-line bg-canvas p-4 text-xs text-muted">No values recorded.</div>
  <dl v-else class="overflow-hidden rounded-lg border border-line">
    <div v-for="[key, value] in entries" :key="key" class="grid grid-cols-[minmax(110px,38%)_1fr] gap-3 border-b border-line px-3 py-2 last:border-b-0" :class="tone === 'after' ? 'bg-surface' : 'bg-canvas'">
      <dt class="text-[10px] uppercase tracking-wide2 text-muted">{{ label(key) }}</dt>
      <dd class="break-words text-xs text-ink">{{ display(value) }}</dd>
    </div>
  </dl>
</template>
