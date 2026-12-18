<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    label?: string;
    hint?: string;
    disabled?: boolean;
    prominent?: boolean;
    autoStart?: boolean;
  }>(),
  {
    label: 'Tap to dictate',
    hint: 'Speak naturally. Your recording is transcribed securely by the laboratory speech service; review the text before saving.',
    disabled: false,
    prominent: false,
    autoStart: false,
  },
);
const emit = defineEmits<{ append: [text: string] }>();
const { supported, listening, transcribing, interim, error, start, toggle } = useSpeechDictation({
  onFinal: (text) => emit('append', text),
});

onMounted(() => {
  if (props.autoStart && supported.value && !props.disabled) {
    window.setTimeout(() => {
      if (!listening.value && !transcribing.value) void start();
    }, 350);
  }
});
</script>

<template>
  <div class="min-w-0">
    <div :class="prominent ? 'rounded-xl border border-accent/30 bg-accent-soft/40 p-3' : ''">
      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="btn"
          :class="[
            prominent ? 'btn-primary w-full justify-center py-3 text-sm' : 'btn-secondary btn-sm',
            listening ? 'border-accent bg-accent text-white' : '',
          ]"
          :disabled="disabled || !supported || transcribing"
          :aria-pressed="listening"
          :title="supported ? 'Start or stop dictation' : 'Audio recording is not supported in this browser'"
          @click="toggle"
        >
          <AppIcon :name="listening ? 'mic-off' : 'mic'" :size="prominent ? 17 : 13" />
          {{ listening ? 'Stop and transcribe' : transcribing ? 'Transcribing with Deepgram…' : props.label }}
        </button>
        <span v-if="listening" class="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-caps text-accent">
          <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" /> Listening — speak now
        </span>
        <span v-else-if="!supported" class="text-[10px] text-muted">Use Chrome or Edge over HTTPS to dictate.</span>
      </div>
      <p v-if="listening && interim" class="mt-2 rounded-lg border border-dashed border-accent/40 bg-white px-3 py-2 text-xs text-ink">
        {{ interim }}
      </p>
      <p v-else-if="transcribing && interim" class="mt-2 text-[10px] text-accent">{{ interim }}</p>
      <p v-if="error" class="mt-2 text-[10px] text-danger">{{ error }}</p>
      <p v-else-if="hint" class="mt-2 text-[10px] leading-relaxed text-muted">{{ hint }}</p>
    </div>
  </div>
</template>
