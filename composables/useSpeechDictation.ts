/**
 * Server-side dictation.
 *
 * Audio is captured with MediaRecorder and sent to the authenticated LMIS API,
 * which forwards it to Deepgram using the server-held API key. The browser never
 * receives the provider key. Transcripts are returned as text and are never
 * automatically signed or submitted.
 */
export function useSpeechDictation(options: { onFinal?: (text: string) => void } = {}) {
  const api = useApi();
  const supported = ref(false);
  const listening = ref(false);
  const transcribing = ref(false);
  const interim = ref('');
  const error = ref<string | null>(null);
  let recorder: MediaRecorder | null = null;
  let stream: MediaStream | null = null;
  let chunks: Blob[] = [];

  function checkSupport(): boolean {
    return (
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== 'undefined'
    );
  }

  function releaseStream(): void {
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
  }

  async function blobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result ?? '');
        resolve(result.includes(',') ? result.slice(result.indexOf(',') + 1) : result);
      };
      reader.onerror = () => reject(new Error('The recording could not be read.'));
      reader.readAsDataURL(blob);
    });
  }

  async function transcribe(blob: Blob, mimeType: string): Promise<void> {
    if (blob.size < 1_000) {
      error.value = 'The recording was too short. Tap dictation and speak for a few seconds.';
      return;
    }
    transcribing.value = true;
    interim.value = 'Transcribing with Deepgram…';
    try {
      const audioBase64 = await blobToBase64(blob);
      const result = await api.post<{ transcript: string; confidence: number | null }>(
        '/speech/transcribe',
        { audioBase64, mimeType },
      );
      const text = result.transcript?.trim();
      if (!text) {
        error.value = 'No speech was recognised. Try again closer to the microphone.';
        return;
      }
      options.onFinal?.(text);
    } catch (caught) {
      error.value = apiErrorMessage(caught);
    } finally {
      transcribing.value = false;
      interim.value = '';
    }
  }

  async function start(): Promise<void> {
    error.value = null;
    interim.value = '';
    if (!checkSupport()) {
      supported.value = false;
      error.value = 'Audio recording is not supported in this browser. Use Chrome or Edge over HTTPS.';
      return;
    }
    supported.value = true;
    if (listening.value || transcribing.value) return;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      chunks = [];
      const preferred = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
      const mimeType = preferred.find((type) => MediaRecorder.isTypeSupported(type)) ?? '';
      recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };
      recorder.onerror = () => {
        error.value = 'The recording failed. Check the microphone and try again.';
        listening.value = false;
        releaseStream();
      };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: recorder?.mimeType || 'audio/webm' });
        const type = recorder?.mimeType || 'audio/webm';
        releaseStream();
        recorder = null;
        void transcribe(blob, type);
      };
      recorder.start(250);
      listening.value = true;
      interim.value = 'Recording — speak now. Click stop when you are finished.';
    } catch (caught) {
      releaseStream();
      listening.value = false;
      error.value =
        caught instanceof DOMException && caught.name === 'NotAllowedError'
          ? 'Microphone permission was denied. Allow microphone access in the browser.'
          : 'The microphone could not be opened. Check the device and browser permission.';
    }
  }

  function stop(): void {
    if (recorder && recorder.state !== 'inactive') {
      listening.value = false;
      interim.value = 'Transcribing with Deepgram…';
      recorder.stop();
    }
  }

  function toggle(): void {
    if (transcribing.value) return;
    if (listening.value) stop();
    else void start();
  }

  onMounted(() => {
    supported.value = checkSupport();
  });

  onBeforeUnmount(() => {
    if (recorder && recorder.state !== 'inactive') recorder.stop();
    releaseStream();
  });

  return { supported, listening, transcribing, interim, error, start, stop, toggle };
}
