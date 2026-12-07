import { useState } from 'react';
import { Volume2, Square, Globe } from 'lucide-react';
import { LANGUAGE_OPTIONS, TRANSLATIONS } from '../i18n/translations';
import { LanguageCode } from '../types/vilaipath';

interface UtilityBarProps {
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  speechSummaryText: string;
}

export function UtilityBar({
  language,
  onLanguageChange,
  speechSummaryText,
}: UtilityBarProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const t = TRANSLATIONS[language].common;

  const speechSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  const handleToggleSpeech = () => {
    if (!speechSupported) {
      setSpeechNotice(t.speechUnsupported);
      return;
    }

    setSpeechNotice(null);
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(speechSummaryText);
    const langMap: Record<LanguageCode, string> = {
      en: 'en-IN',
      ta: 'ta-IN',
      hi: 'hi-IN',
      te: 'te-IN',
      kn: 'kn-IN',
    };
    utterance.lang = langMap[language];
    utterance.rate = 0.95;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="bg-[#F6FAF7] border-b border-[#E2EFE5] no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs sm:text-sm text-[#3E5949] leading-snug">
          {t.notMarketplaceNote}
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-[#14532D] shrink-0" aria-hidden="true" />
            <label htmlFor="regional-lang-select" className="sr-only">
              {t.languageLabel}
            </label>
            <select
              id="regional-lang-select"
              value={language}
              onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
              className="text-xs sm:text-sm font-medium bg-white text-[#122319] border border-[#CBE0D0] rounded-lg px-2.5 py-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D] cursor-pointer"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.nativeName} ({opt.label})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleToggleSpeech}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D] ${
              isSpeaking
                ? 'bg-[#14532D] text-white border-[#14532D]'
                : 'bg-white text-[#14532D] border-[#CBE0D0] hover:bg-[#ECF5EE]'
            }`}
          >
            {isSpeaking ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>{t.stopListening}</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4" aria-hidden="true" />
                <span>{t.listenSummary}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {speechNotice && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-2">
          <p className="text-xs text-[#92400E]">{speechNotice}</p>
        </div>
      )}
    </div>
  );
}
