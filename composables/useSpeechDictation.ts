interface SpeechResultAlternative { transcript: string }
interface SpeechResult { isFinal: boolean; 0: SpeechResultAlternative }
interface SpeechResultList { length: number; [index: number]: SpeechResult }
interface SpeechEvent { resultIndex: number; results: SpeechResultList }
interface SpeechErrorEvent { error: string }
interface SpeechRecognizer {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechEvent) => void) | null;
  onerror: ((event: SpeechErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechConstructor = new () => SpeechRecognizer;

export function useSpeechDictation(options: { onFinal?: (text: string) => void; lang?: string } = {}) {
  const supported = ref(false);
  const listening = ref(false);
  const interim = ref('');
  const error = ref<string | null>(null);
  let recognition: SpeechRecognizer | null = null;
  let manualStop = false;

  function getConstructor(): SpeechConstructor | null {
    if (typeof window === 'undefined') return null;
    const candidate = window as unknown as {
      SpeechRecognition?: SpeechConstructor;
      webkitSpeechRecognition?: SpeechConstructor;
    };
    return candidate.SpeechRecognition ?? candidate.webkitSpeechRecognition ?? null;
  }

  function build(): SpeechRecognizer | null {
    const Constructor = getConstructor();
    if (!Constructor) return null;
    const instance = new Constructor();
    instance.lang = options.lang ?? 'en-NG';
    instance.continuous = true;
    instance.interimResults = true;
    instance.maxAlternatives = 1;
    instance.onresult = (event) => {
      let interimText = '';
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const text = result[0]?.transcript ?? '';
        if (result.isFinal) {
          const clean = text.trim();
          if (clean) options.onFinal?.(clean);
        } else {
          interimText += text;
        }
      }
      interim.value = interimText;
    };
    instance.onerror = (event) => {
      const messages: Record<string, string> = {
        'not-allowed': 'Microphone permission was denied. Allow microphone access in the browser.',
        'service-not-allowed': 'Speech recognition is blocked by this browser or network.',
        'no-speech': 'No speech was detected. Try again and speak clearly.',
        'audio-capture': 'No microphone was found. Check your device.',
        network: 'Speech recognition needs a network connection in this browser.',
      };
      error.value = messages[event.error] ?? `Speech recognition error: ${event.error}`;
      listening.value = false;
    };
    instance.onend = () => {
      listening.value = false;
      interim.value = '';
      if (!manualStop && error.value) recognition = null;
    };
    return instance;
  }

  function start(): void {
    error.value = null;
    interim.value = '';
    if (!getConstructor()) {
      supported.value = false;
      error.value = 'Speech recognition is not supported in this browser. Use Chrome or Edge over HTTPS.';
      return;
    }
    supported.value = true;
    try {
      recognition ??= build();
      if (!recognition) return;
      manualStop = false;
      recognition.start();
      listening.value = true;
    } catch {
      error.value = 'The microphone is already active. Stop the current dictation first.';
    }
  }

  function stop(): void {
    manualStop = true;
    recognition?.stop();
    listening.value = false;
    interim.value = '';
  }

  function toggle(): void {
    if (listening.value) stop();
    else start();
  }

  onMounted(() => {
    supported.value = Boolean(getConstructor());
  });

  onBeforeUnmount(() => {
    manualStop = true;
    recognition?.abort();
    recognition = null;
  });

  return { supported, listening, interim, error, start, stop, toggle };
}
