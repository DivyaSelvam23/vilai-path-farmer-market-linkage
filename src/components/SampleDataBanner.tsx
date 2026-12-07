import { Info } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import { LanguageCode } from '../types/vilaipath';

interface SampleDataBannerProps {
  language: LanguageCode;
}

export function SampleDataBanner({ language }: SampleDataBannerProps) {
  const t = TRANSLATIONS[language].common;

  return (
    <div
      role="note"
      className="bg-[#ECF5EE] border border-[#CBE0D0] rounded-xl px-4 py-3 flex items-start gap-3 text-sm text-[#122319]"
    >
      <Info className="w-4 h-4 text-[#14532D] mt-0.5 shrink-0" aria-hidden="true" />
      <div className="leading-relaxed">
        <span className="font-semibold text-[#14532D]">{t.sampleBannerTitle}: </span>
        <span className="text-[#2E4939]">{t.sampleBannerDesc}</span>
      </div>
    </div>
  );
}
