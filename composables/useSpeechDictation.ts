/**
 * Live dictation.
 *
 * The browser streams 16 kHz PCM audio over an authenticated WebSocket to the
 * NestJS API. The API relays it to Deepgram and streams interim/results back.
 * The Deepgram key never leaves the server.
 */
interface VoiceMessage {
  type?: string;
  is_final?: boolean;
  channel?: { alternatives?: Array<{ transcript?: string }> };
  err_msg?: string;
}

export function useSpeechDictation(options: { onFinal?: (text: string) => void } = {}) {
  const config = useRuntimeConfig();
  const auth = useAuthStore();
  const supported = ref(false);
  const listening = ref(false);
  const transcribing = ref(false);
  const interim = ref('');
  const error = ref<string | null>(null);
  let socket: WebSocket | null = null;
  let stream: MediaStream | null = null;
  let context: AudioContext | null = null;
  let source: MediaStreamAudioSourceNode | null = null;
  let worklet: AudioWorkletNode | null = null;
  let manualStop = false;

  function checkSupport(): boolean {
    return (
      typeof window !== 'undefined' &&
      typeof WebSocket !== 'undefined' &&
      typeof AudioContext !== 'undefined' &&
      typeof AudioWorkletNode !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia)
    );
  }

  function wsUrl(): string {
    const base = String(config.public.apiBase).replace(/\/$/, '');
    return `${base.replace(/^http/i, 'ws')}/speech/stream`;
  }

  function cleanupAudio(): void {
    worklet?.port.close();
    worklet?.disconnect();
    source?.disconnect();
    worklet = null;
    source = null;
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
    if (context) {
      void context.close().catch(() => undefined);
      context = null;
    }
  }

  function closeSocket(code = 1000): void {
    if (socket && socket.readyState <= WebSocket.OPEN) {
      try {
        socket.send(JSON.stringify({ type: 'CloseStream' }));
      } catch {
        // Socket may already be closing.
      }
      window.setTimeout(() => socket?.close(code), 700);
    }
  }

  function handleMessage(raw: string): void {
    let message: VoiceMessage;
    try {
      message = JSON.parse(raw) as VoiceMessage;
    } catch {
      return;
    }
    if (message.type === 'Error') {
      error.value = message.err_msg ?? 'Speech recognition failed.';
      listening.value = false;
      transcribing.value = false;
      cleanupAudio();
      socket?.close();
      return;
    }
    const text = message.channel?.alternatives?.[0]?.transcript?.trim();
    if (!text) return;
    if (message.is_final) {
      interim.value = '';
      options.onFinal?.(text);
    } else {
      interim.value = text;
    }
  }

  async function start(): Promise<void> {
    error.value = null;
    interim.value = '';
    if (!checkSupport()) {
      supported.value = false;
      error.value = 'Live dictation needs Chrome or Edge over HTTPS with microphone support.';
      return;
    }
    supported.value = true;
    if (listening.value || transcribing.value) return;
    if (!auth.accessToken) {
      error.value = 'Your session has expired. Sign in again to dictate.';
      return;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      context = new AudioContext({ sampleRate: 16_000 });
      await context.audioWorklet.addModule(
        URL.createObjectURL(
          new Blob(
            [
              `class LmisPcmProcessor extends AudioWorkletProcessor {
                process(inputs) {
                  const input = inputs[0] && inputs[0][0];
                  if (!input) return true;
                  const pcm = new Int16Array(input.length);
                  for (let i = 0; i < input.length; i += 1) {
                    const s = Math.max(-1, Math.min(1, input[i]));
                    pcm[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
                  }
                  this.port.postMessage(pcm.buffer, [pcm.buffer]);
                  return true;
                }
              }
              registerProcessor('lmis-pcm', LmisPcmProcessor);`,
            ],
            { type: 'application/javascript' },
          ),
        ),
      );
      source = context.createMediaStreamSource(stream);
      worklet = new AudioWorkletNode(context, 'lmis-pcm');
      const silentGain = context.createGain();
      silentGain.gain.value = 0;
      source.connect(worklet);
      worklet.connect(silentGain);
      silentGain.connect(context.destination);

      socket = new WebSocket(wsUrl(), ['bearer', auth.accessToken]);
      socket.binaryType = 'arraybuffer';
      socket.onmessage = (event) => handleMessage(String(event.data));
      socket.onerror = () => {
        if (!manualStop && !transcribing.value) error.value = 'The live transcription connection failed. Check the network and try again.';
      };
      socket.onclose = () => {
        cleanupAudio();
        listening.value = false;
        transcribing.value = false;
        interim.value = '';
        if (!manualStop && !error.value) error.value = 'The live transcription connection closed.';
        socket = null;
      };
      await new Promise<void>((resolve, reject) => {
        socket!.onopen = () => resolve();
        socket!.onerror = () => reject(new Error('Speech socket failed to open.'));
      });
      worklet.port.onmessage = (event) => {
        if (socket?.readyState === WebSocket.OPEN) socket.send(event.data as ArrayBuffer);
      };
      await context.resume();
      manualStop = false;
      listening.value = true;
      interim.value = '';
    } catch (caught) {
      cleanupAudio();
      socket?.close();
      socket = null;
      listening.value = false;
      error.value =
        caught instanceof DOMException && caught.name === 'NotAllowedError'
          ? 'Microphone permission was denied. Allow microphone access in the browser.'
          : 'Live dictation could not start. Check the microphone and network.';
    }
  }

  function stop(): void {
    if (!listening.value) return;
    manualStop = true;
    listening.value = false;
    transcribing.value = true;
    interim.value = 'Finishing transcription…';
    closeSocket(1000);
    window.setTimeout(() => {
      cleanupAudio();
      if (transcribing.value && !socket) transcribing.value = false;
    }, 1_200);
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
    manualStop = true;
    cleanupAudio();
    try {
      socket?.close();
    } catch {
      // Ignore.
    }
    socket = null;
  });

  return { supported, listening, transcribing, interim, error, start, stop, toggle };
}
