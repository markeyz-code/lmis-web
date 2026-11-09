<script setup lang="ts">
const props = withDefaults(
  defineProps<{ label?: string; hint?: string; disabled?: boolean; prominent?: boolean }>(),
  { label: 'Dictate', hint: 'Uses your browser microphone. Audio is processed by the browser speech service.', disabled: false, prominent: false },
);
const emit = defineEmits<{ append: [text: string] }>();
const { supported, listening, interim, error, toggle } = useSpeechDictation({
  onFinal: (text) => emit('append', text),
});
</script>

<template>
  <div class="min-w-0">
    <div class="flex flex-wrap items-center gap-2">
      <button
        type="button"
        class="btn btn-secondary btn-sm"
        :class="listening ? 'border-accent bg-accent-soft text-accent' : ''"
        :disabled="disabled || !supported"
        :aria-pressed="listening"
        :title="supported ? 'Start or stop dictation' : 'Speech recognition is not supported in this browser'"
        @click="toggle"
      >
        <AppIcon :name="listening ? 'mic-off' : 'mic'" :size="13" />
        {{ listening ? 'Stop dictation' : props.label }}
      </button>
      <span v-if="listening" class="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-caps text-accent">
        <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" /> Listening
      </span>
      <span v-else-if="!supported" class="text-[10px] text-muted">Use Chrome/Edge over HTTPS to dictate.</span>
    </div>
    <p v-if="listening && interim" class="mt-2 rounded-lg border border-dashed border-accent/40 bg-accent-soft/40 px-3 py-2 text-xs text-ink">
      {{ interim }}
    </p>
    <p v-if="error" class="mt-2 text-[10px] text-danger">{{ error }}</p>
    <p v-else-if="hint" class="mt-1 text-[9px] text-muted">{{ hint }}</p>
  </div>
</template>
