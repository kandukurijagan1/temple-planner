import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Sparkles,
  Send,
  Mic,
  MicOff,
  Trash2,
  CheckCircle2,
  Volume2,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';
import { useDiagnosticsStore } from '@/stores/useDiagnosticsStore';
import { useVoiceInput } from '@/hooks/useVoiceInput';
import { useTemples, useBackendHealth } from '@/features/temples/hooks/useTemples';
import { aiApi } from '@/services';
import { ApiError } from '@/services/apiClient';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { cn } from '@/utils/format';

const SUGGESTED_QUESTIONS = [
  'Find Shiva temples within 30 km.',
  'Plan a one-day pilgrimage from Chidambaram.',
  'Show ancient temples near my location.',
  'Find temples dedicated to Lord Vishnu.',
  'Which temples can I visit within four hours?',
  'Explain the history of Nataraja Temple.',
  'Suggest a route covering five nearby temples.',
];

export function AssistantPage() {
  const { t } = useTranslation();
  const language = useAppStore((s) => s.language);
  const location = useAppStore((s) => s.location);
  const chatHistory = useAppStore((s) => s.chatHistory);
  const appendChatMessage = useAppStore((s) => s.appendChatMessage);
  const clearChatHistory = useAppStore((s) => s.clearChatHistory);
  const recordDiagnostic = useDiagnosticsStore((s) => s.record);
  const { temples } = useTemples();
  const { data: health } = useBackendHealth();

  const [prompt, setPrompt] = useState('');
  const [sending, setSending] = useState(false);
  const [backendError, setBackendError] = useState<string | null>(null);

  const voice = useVoiceInput(language, (transcript) => {
    setPrompt((prev) => (prev ? `${prev} ${transcript}` : transcript));
  });

  const submitMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setBackendError(null);
    appendChatMessage({
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      language,
      timestamp: new Date().toISOString(),
    });
    setPrompt('');
    setSending(true);

    try {
      const reply = await aiApi.chat({
        message: trimmed,
        language,
        currentLocation: location
          ? { latitude: location.latitude, longitude: location.longitude }
          : null,
      });
      appendChatMessage(reply);
      recordDiagnostic({
        apiProvider: 'Google Gemini API',
        endpoint: 'POST /api/v1/ai/chat',
        requestStatus: 'success',
        httpStatus: 200,
        apiStatus: 'OK',
        origin: location ? { latitude: location.latitude, longitude: location.longitude } : null,
        cached: false,
      });
    } catch (err) {
      const detail =
        err instanceof ApiError
          ? err.detail || err.message
          : 'Live data unavailable: AI service is currently unreachable.';
      setBackendError(detail);
      recordDiagnostic({
        apiProvider: 'Google Gemini API',
        endpoint: 'POST /api/v1/ai/chat',
        requestStatus: 'error',
        httpStatus: err instanceof ApiError ? err.status : 0,
        apiStatus: 'ERROR',
        errorMessage: detail,
      });
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitMessage(prompt);
  };

  const geminiReady = Boolean(health?.integrations.geminiConfigured);

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-emerald-950 flex items-center gap-2">
            <Sparkles className="h-7 w-7 text-gold-600" aria-hidden="true" />
            {t('assistant.title')}
          </h1>
          <p className="mt-1 text-sm text-ink-500">{t('assistant.subtitle')}</p>
        </div>
        <div className="flex items-center gap-2">
          <LanguageSwitcher compact />
          {chatHistory.length > 0 && (
            <button
              type="button"
              onClick={() => {
                clearChatHistory();
                setBackendError(null);
              }}
              aria-label="Clear conversation"
              className="rounded-full border border-ivory-300 bg-ivory-50 p-2 text-ink-500 hover:text-temple-vermilion transition-colors"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </header>

      {/* Honest Gemini Connection Status Card */}
      <div
        className={cn(
          'rounded-2xl border p-4 flex items-start gap-3 text-xs leading-relaxed',
          geminiReady
            ? 'border-emerald-500/35 bg-emerald-50 text-emerald-950'
            : 'border-gold-400/45 bg-gold-100/55 text-ink-700'
        )}
      >
        <CheckCircle2
          className={cn(
            'h-4 w-4 shrink-0 mt-0.5',
            geminiReady ? 'text-emerald-700' : 'text-gold-700'
          )}
          aria-hidden="true"
        />
        <div>
          <div className="font-bold text-emerald-950">
            {geminiReady
              ? `Google Gemini AI Ready (${health?.integrations.geminiModel})`
              : t('assistant.backendUnavailableTitle')}
          </div>
          <p className="mt-0.5">
            {geminiReady
              ? 'Server-side Gemini API key is configured. Responses are grounded strictly in verified database temple records (never exposing secrets to the browser).'
              : t('assistant.backendUnavailableBody')}
          </p>
        </div>
      </div>

      {/* Conversation Area */}
      <section className="temple-card-surface min-h-[340px] flex flex-col overflow-hidden">
        <div className="flex-1 p-4 sm:p-6 space-y-4 overflow-y-auto max-h-[500px]">
          {chatHistory.length === 0 ? (
            <div className="space-y-4 py-4">
              <div className="text-xs font-bold uppercase tracking-[0.14em] text-gold-700">
                {t('assistant.suggestedTitle')}
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void submitMessage(q)}
                    className="text-left rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-950 hover:border-gold-500 hover:bg-gold-100/40 transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            chatHistory.map((msg) => {
              const mentionedTemples =
                msg.role === 'assistant' && msg.recommendedTempleIds?.length
                  ? msg.recommendedTempleIds
                      .map((id) => temples.find((t) => t.id === id))
                      .filter((t): t is NonNullable<typeof t> => Boolean(t))
                  : [];

              return (
                <div
                  key={msg.id}
                  className={cn(
                    'max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed space-y-2',
                    msg.role === 'user'
                      ? 'ml-auto bg-emerald-900 text-ivory-50'
                      : 'bg-ivory-200/70 text-ink-900 border border-ivory-300'
                  )}
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>

                  {mentionedTemples.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-ivory-300/80">
                      {mentionedTemples.map((item) => (
                        <Link
                          key={item.id}
                          to={`/temples/${item.slug}`}
                          className="inline-flex items-center gap-1 rounded-full bg-emerald-900 px-3 py-1 text-[11px] font-semibold text-ivory-50 hover:bg-emerald-800 transition-colors"
                        >
                          {item.translations[language]?.name || item.name}
                          <ArrowRight className="h-3 w-3 text-gold-400" aria-hidden="true" />
                        </Link>
                      ))}
                    </div>
                  )}

                  {msg.role === 'assistant' && (
                    <button
                      type="button"
                      onClick={() => voice.speak(msg.content)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 hover:underline"
                    >
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Listen
                    </button>
                  )}
                </div>
              );
            })
          )}

          {sending && (
            <div className="inline-flex items-center gap-2 rounded-2xl bg-ivory-200/60 border border-ivory-300 px-4 py-2.5 text-xs font-semibold text-emerald-900">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-gold-700" />
              Consulting Google Gemini with verified temple records…
            </div>
          )}

          {backendError && (
            <div
              role="alert"
              className="rounded-xl bg-amber-50 border border-amber-300 px-3.5 py-2.5 text-xs text-amber-950"
            >
              <strong>No AI response generated:</strong> {backendError}
            </div>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="border-t border-ivory-300 bg-ivory-50 p-3 sm:p-4 flex items-center gap-2"
        >
          <button
            type="button"
            onClick={() => (voice.isListening ? voice.stopListening() : voice.startListening())}
            disabled={!voice.isSupported}
            title={
              !voice.isSupported
                ? 'Speech recognition not supported in this browser'
                : voice.isListening
                  ? t('assistant.voiceStop')
                  : t('assistant.voiceStart')
            }
            aria-label={voice.isListening ? t('assistant.voiceStop') : t('assistant.voiceStart')}
            className={cn(
              'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-all disabled:opacity-40',
              voice.isListening
                ? 'bg-temple-vermilion border-temple-vermilion text-white animate-pulse'
                : 'bg-ivory-100 border-ivory-300 text-emerald-900 hover:border-gold-500'
            )}
          >
            {voice.isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>

          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={t('assistant.placeholder')}
            aria-label={t('assistant.placeholder')}
            className="flex-1 rounded-xl border border-ivory-300 bg-white px-3.5 py-2.5 text-sm focus:border-gold-500 focus:outline-none"
          />

          <button
            type="submit"
            disabled={!prompt.trim() || sending}
            className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-emerald-900 px-4 text-sm font-semibold text-ivory-50 hover:bg-emerald-800 disabled:opacity-40 transition-colors"
          >
            <Send className="h-4 w-4 text-gold-400" aria-hidden="true" />
            <span className="hidden sm:inline">{t('assistant.send')}</span>
          </button>
        </form>

        {voice.errorMessage && (
          <div className="px-4 pb-3 text-[11px] text-temple-vermilion" role="alert">
            {voice.errorMessage}
          </div>
        )}
      </section>
    </div>
  );
}
