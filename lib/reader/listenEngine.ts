export type SpeechCallbacks = {
  onEnd?: () => void;
  onError?: (error: SpeechSynthesisErrorEvent) => void;
};

export interface SpeechEngine {
  speak(text: string, callbacks?: SpeechCallbacks): void;
  pause(): void;
  resume(): void;
  stop(): void;
  setRate(rate: number): void;
  setNaturalPacing(enabled: boolean): void;
}

export function prepareTextForSpeech(value: string): string {
  return value
    .replace(/```[\s\S]*?```/g, ' Code example displayed on screen. ')
    .replace(/^CHECK:.*(?:\r?\n|$)/gim, '')
    .replace(/₦\s*([\d,]+(?:\.\d+)?)/g, (_, amount: string) => `${amount.replace(/,/g, '')} naira`)
    .replace(/sqrt\(([^)]+)\)/gi, 'square root of $1')
    .replace(/d\/dx/gi, 'the derivative with respect to x')
    .replace(/\^2\b/g, ' squared ')
    .replace(/\^/g, ' to the power of ')
    .replace(/\b([A-Za-z0-9.]+)\/([A-Za-z0-9.]+)\b/g, '$1 over $2')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s*(?:[-*+]|\d+\.)\s+/gm, '')
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_~`>#]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitIntoChunks(value: string, naturalPacing: boolean): string[] {
  const sentences = value.match(
    naturalPacing ? /[^,;.!?]+[,;.!?]?/g : /[^.!?]+[.!?]+|[^.!?]+$/g
  ) ?? [value];
  const chunks: string[] = [];
  let current = '';

  for (const sentence of sentences) {
    const trimmed = sentence.trim();
    if (trimmed.length > 149) {
      const words = trimmed.split(/\s+/);
      for (const word of words) {
        if (word.length > 149) {
          if (current) chunks.push(current);
          current = '';
          for (let offset = 0; offset < word.length; offset += 149) {
            chunks.push(word.slice(offset, offset + 149));
          }
          continue;
        }
        if (current && `${current} ${word}`.length > 149) {
          chunks.push(current);
          current = '';
        }
        current = current ? `${current} ${word}` : word;
      }
      continue;
    }
    if (current && `${current} ${trimmed}`.length > 149) {
      chunks.push(current);
      current = trimmed;
    } else {
      current = current ? `${current} ${trimmed}` : trimmed;
    }
  }

  if (current) chunks.push(current);
  return chunks.filter(Boolean);
}

export function initSpeechEngine(): SpeechEngine | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;

  const synthesis = window.speechSynthesis;
  let rate = 1;
  let activeUtterance: SpeechSynthesisUtterance | null = null;
  let playbackToken = 0;
  let naturalPacing = false;
  let pauseTimer: ReturnType<typeof setTimeout> | null = null;

  const chooseVoice = (): SpeechSynthesisVoice | null => {
    const voices = synthesis.getVoices();
    for (const language of ['en-NG', 'en-GB', 'en-US']) {
      const match = voices.find((voice) => voice.lang.toLowerCase() === language.toLowerCase());
      if (match) return match;
    }
    return voices.find((voice) => voice.lang.toLowerCase().startsWith('en-')) ?? null;
  };

  return {
    speak(text, callbacks = {}) {
      const currentToken = ++playbackToken;
      synthesis.cancel();
      if (pauseTimer) clearTimeout(pauseTimer);
      const chunks = splitIntoChunks(prepareTextForSpeech(text), naturalPacing);
      if (!chunks.length) {
        callbacks.onEnd?.();
        return;
      }

      let index = 0;
      const speakNext = () => {
        if (currentToken !== playbackToken) return;
        if (index >= chunks.length) {
          activeUtterance = null;
          callbacks.onEnd?.();
          return;
        }
        const utterance = new SpeechSynthesisUtterance(chunks[index]);
        const voice = chooseVoice();
        if (voice) utterance.voice = voice;
        utterance.rate = rate;
        utterance.pitch = Math.max(0.9, Math.min(1.1, 1 + (rate - 1) * 0.1));
        utterance.onend = () => {
          if (currentToken !== playbackToken) return;
          const ending = chunks[index].trimEnd().slice(-1);
          index += 1;
          const delay = naturalPacing
            ? ending === ',' || ending === ';' || ending === ':'
              ? 150
              : ending === '.' || ending === '!' || ending === '?'
                ? 320
                : 0
            : 0;
          if (delay) {
            pauseTimer = setTimeout(speakNext, delay);
          } else {
            speakNext();
          }
        };
        utterance.onerror = (event) => {
          if (currentToken !== playbackToken) return;
          activeUtterance = null;
          callbacks.onError?.(event);
        };
        activeUtterance = utterance;
        synthesis.speak(utterance);
      };

      speakNext();
    },
    pause() {
      if (synthesis.speaking) synthesis.pause();
    },
    resume() {
      if (synthesis.paused) synthesis.resume();
    },
    stop() {
      playbackToken += 1;
      synthesis.cancel();
      if (pauseTimer) clearTimeout(pauseTimer);
      pauseTimer = null;
      activeUtterance = null;
    },
    setRate(value) {
      rate = Math.min(1.5, Math.max(0.8, value));
      if (activeUtterance) activeUtterance.rate = rate;
    },
    setNaturalPacing(enabled) {
      naturalPacing = enabled;
    },
  };
}
