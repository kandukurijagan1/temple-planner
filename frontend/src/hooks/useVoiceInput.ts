import { useCallback, useEffect, useRef, useState } from 'react';
import type { SupportedLanguage } from '@/types/temple';

type SpeechStatus = 'idle' | 'listening' | 'unsupported' | 'denied' | 'error';

interface MinimalSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

function getSpeechRecognitionConstructor(): (new () => MinimalSpeechRecognition) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => MinimalSpeechRecognition;
    webkitSpeechRecognition?: new () => MinimalSpeechRecognition;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function mapLanguageToBcp47(lang: SupportedLanguage): string {
  switch (lang) {
    case 'ta':
      return 'ta-IN';
    case 'te':
      return 'te-IN';
    default:
      return 'en-IN';
  }
}

export function useVoiceInput(language: SupportedLanguage, onTranscript: (text: string) => void) {
  const [status, setStatus] = useState<SpeechStatus>(() =>
    getSpeechRecognitionConstructor() ? 'idle' : 'unsupported'
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const recognitionRef = useRef<MinimalSpeechRecognition | null>(null);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
    };
  }, []);

  const startListening = useCallback(() => {
    const Ctor = getSpeechRecognitionConstructor();
    if (!Ctor) {
      setStatus('unsupported');
      setErrorMessage('Speech recognition is not supported in this browser.');
      return;
    }

    setErrorMessage(null);
    try {
      const recognition = new Ctor();
      recognition.lang = mapLanguageToBcp47(language);
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          onTranscript(transcript);
        }
      };

      recognition.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setStatus('denied');
          setErrorMessage('Microphone permission denied. Allow access in browser settings.');
        } else {
          setStatus('error');
          setErrorMessage(`Voice recognition error: ${event.error}`);
        }
      };

      recognition.onend = () => {
        setStatus((prev) => (prev === 'listening' ? 'idle' : prev));
      };

      recognitionRef.current = recognition;
      setStatus('listening');
      recognition.start();
    } catch (err) {
      setStatus('error');
      setErrorMessage(err instanceof Error ? err.message : 'Unable to start voice recognition.');
    }
  }, [language, onTranscript]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setStatus('idle');
  }, []);

  const speak = useCallback(
    (text: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = mapLanguageToBcp47(language);
        window.speechSynthesis.speak(utterance);
        return true;
      } catch {
        return false;
      }
    },
    [language]
  );

  return {
    status,
    isListening: status === 'listening',
    isSupported: status !== 'unsupported',
    errorMessage,
    startListening,
    stopListening,
    speak,
  };
}
