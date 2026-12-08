import { Info } from 'lucide-react';
import { formatDateForLocale, localizeDataSourceLabel } from '../i18n/formatters';
import { TRANSLATIONS } from '../i18n/translations';
import { LanguageCode } from '../types/vilaipath';

interface SampleDataBannerProps {
  language: LanguageCode;
  isDemoData?: boolean;
  dataMode?: 'LIVE' | 'SAMPLE_FALLBACK' | 'UNAVAILABLE';
  sourceLabel?: string;
  backendConnected?: boolean;
  latestArrivalDate?: string | null;
  lastSyncedAt?: string | null;
}

export function SampleDataBanner({
  language,
  isDemoData = true,
  dataMode,
  sourceLabel,
  backendConnected = false,
  latestArrivalDate,
  lastSyncedAt,
}: SampleDataBannerProps) {
  const t = TRANSLATIONS[language].common;
  const lm = TRANSLATIONS[language].liveMarket;
  const resolvedMode = dataMode || (isDemoData ? 'SAMPLE_FALLBACK' : 'LIVE');
  const localizedSource = sourceLabel
    ? localizeDataSourceLabel(sourceLabel, isDemoData, backendConnected, language)
    : undefined;

  const badgeLabel =
    resolvedMode === 'LIVE'
      ? lm.liveBadge
      : resolvedMode === 'UNAVAILABLE'
        ? lm.unavailableBadge
        : lm.sampleBadge;

  const badgeClass =
    resolvedMode === 'LIVE'
      ? 'bg-[#14532D] text-white'
      : resolvedMode === 'UNAVAILABLE'
        ? 'bg-[#92400E] text-white'
        : 'bg-[#FFFBEB] text-[#92400E] border border-[#FCD34D]';

  return (
    <div
      role="note"
      className="bg-[#ECF5EE] border border-[#CBE0D0] rounded-xl px-4 py-3 flex items-start gap-3 text-sm text-[#122319]"
    >
      <Info className="w-4 h-4 text-[#14532D] mt-0.5 shrink-0" aria-hidden="true" />
      <div className="leading-relaxed flex-1">
        <span
          className={`inline-block align-middle mr-2 px-2 py-0.5 rounded text-[11px] font-bold tracking-wide ${badgeClass}`}
        >
          {badgeLabel}
        </span>
        {resolvedMode !== 'LIVE' ? (
          <>
            <span className="font-semibold text-[#14532D]">{t.sampleBannerTitle}: </span>
            <span className="text-[#2E4939]">
              {t.sampleBannerDesc}
              {localizedSource ? ` (${localizedSource})` : ''}
            </span>
          </>
        ) : (
          <>
            <span className="font-semibold text-[#14532D]">
              {t.officialAgmarknetTitle}:{' '}
            </span>
            <span className="text-[#2E4939]">
              {localizedSource || t.officialAgmarknetDesc}
            </span>
            {(latestArrivalDate || lastSyncedAt) && (
              <span className="block text-xs text-[#375242] mt-1 font-mono-num">
                {latestArrivalDate
                  ? `${lm.arrivalDateLabel}: ${formatDateForLocale(latestArrivalDate, language)}`
                  : ''}
                {latestArrivalDate && lastSyncedAt ? ' · ' : ''}
                {lastSyncedAt ? `${lm.lastSyncedLabel}: ${lastSyncedAt}` : ''}
              </span>
            )}
          </>
        )}
      </div>
    </div>
  );
}
