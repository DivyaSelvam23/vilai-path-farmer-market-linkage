import { useEffect, useState } from 'react';
import {
  CheckSquare,
  Square,
  Volume2,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import { SampleDataBanner } from '../components/SampleDataBanner';
import {
  formatNumberForLocale,
  localizeApiNotice,
  localizeCropName,
  localizeDemandLevel,
  localizeEvaluationReasons,
  localizeLocationName,
  localizeMarketDataSource,
  localizeMarketDistrict,
  localizeMarketName,
  localizeMarketType,
  localizePaymentCycle,
  localizeRecommendationTag,
  localizeTradeoffNote,
  localizeUnitLabel,
} from '../i18n/formatters';
import { TRANSLATIONS } from '../i18n/translations';
import { formatInr } from '../services/marketEngine';
import { speakInLanguage, stopSpeaking } from '../services/voiceService';
import {
  AgmarknetStatus,
  AppPage,
  CropSubmission,
  LanguageCode,
  MarketEvaluation,
} from '../types/vilaipath';

interface MarketRecommendationPageProps {
  activeCrop: CropSubmission;
  evaluations: MarketEvaluation[];
  isLoadingMarkets: boolean;
  backendConnected: boolean;
  isDemoData?: boolean;
  dataMode?: 'LIVE' | 'SAMPLE_FALLBACK' | 'UNAVAILABLE';
  dataSourceLabel?: string;
  agmarknetStatus?: AgmarknetStatus;
  marketApiNotice: string | null;
  onNavigate: (page: AppPage) => void;
  language: LanguageCode;
}

export function MarketRecommendationPage({
  activeCrop,
  evaluations,
  isLoadingMarkets,
  backendConnected,
  isDemoData = true,
  dataMode,
  dataSourceLabel,
  agmarknetStatus,
  marketApiNotice,
  onNavigate,
  language,
}: MarketRecommendationPageProps) {
  const safeEvaluations = Array.isArray(evaluations) ? evaluations : [];
  const defaultSelected = safeEvaluations.slice(0, 3).map((e) => e.market.id);
  const [selectedIds, setSelectedIds] = useState<string[]>(defaultSelected);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  const bundle = TRANSLATIONS[language];
  const r = bundle.recommendation;
  const c = bundle.common;
  const lm = bundle.liveMarket;
  const pages = bundle.pages;

  useEffect(() => {
    stopSpeaking();
    setSpeechNotice(null);
  }, [language]);

  useEffect(() => {
    setSelectedIds((prev) => {
      const validIds = new Set(safeEvaluations.map((e) => e.market.id));
      const kept = prev.filter((id) => validIds.has(id));
      if (kept.length >= Math.min(2, safeEvaluations.length)) {
        return kept;
      }
      return safeEvaluations.slice(0, 3).map((e) => e.market.id);
    });
  }, [safeEvaluations]);

  const topThree = safeEvaluations.slice(0, 3);
  const lowestNet =
    safeEvaluations.length > 0
      ? Math.min(...safeEvaluations.map((e) => e.estimatedNetInr))
      : 0;

  const comparedMarkets = safeEvaluations.filter((e) =>
    selectedIds.includes(e.market.id)
  );

  const localizedCrop = localizeCropName(activeCrop.cropName, language);
  const localizedOrigin = localizeLocationName(activeCrop.farmerLocation, language);
  const localizedNotice = localizeApiNotice(marketApiNotice, language);

  const toggleMarketCompare = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 2) return prev; // Keep at least 2 markets for comparison
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const speakTopRecommendation = async () => {
    const top = topThree[0];
    if (!top) return;

    setSpeechNotice(null);
    const message = bundle.domain.buildTopRecommendationSpeech({
      quantity: activeCrop.quantity,
      unitLabel: localizeUnitLabel(activeCrop.unit, language, activeCrop.quantity !== 1),
      cropName: localizedCrop,
      location: localizedOrigin,
      marketName: localizeMarketName(top.market, language, true),
      pricePerKg: top.samplePricePerKg,
      logisticsInr: top.totalLogisticsInr,
      netInr: top.estimatedNetInr,
      demandLabel: localizeDemandLevel(top.market.demandLevel, language),
    });

    await speakInLanguage({
      text: message,
      language,
      unsupportedMessage: c.speechUnsupported,
      missingVoiceMessage: c.missingVoiceForLang(bundle.langDisplayNames[language]),
      playbackErrorMessage: c.speechPlaybackError,
      onNotice: (msg) => setSpeechNotice(msg),
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#15803D]">
            {backendConnected ? r.stepFlask : r.stepFallback}
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#122319] tracking-tight">
            {pages.recommendationTitle}
          </h1>
          <p className="mt-1 text-sm text-[#466151]">{r.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isLoadingMarkets && (
            <span className="inline-flex items-center gap-1.5 text-xs text-[#466151]">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#14532D]" aria-hidden="true" />
              <span>{c.updating}</span>
            </span>
          )}
          <button
            type="button"
            onClick={speakTopRecommendation}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#BBD6C2] bg-white text-sm font-semibold text-[#14532D] hover:bg-[#ECF5EE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Volume2 className="w-4 h-4" aria-hidden="true" />
            <span>{r.readTopPickBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('comparison')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#14532D] text-white text-sm font-semibold hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{r.fullTableBtn}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <SampleDataBanner
        language={language}
        isDemoData={isDemoData}
        dataMode={dataMode}
        sourceLabel={dataSourceLabel}
        backendConnected={backendConnected}
        latestArrivalDate={agmarknetStatus?.latestArrivalDate}
        lastSyncedAt={agmarknetStatus?.lastSyncedAt}
      />

      {localizedNotice && (
        <p className="text-xs text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] rounded-xl px-4 py-2.5">
          {localizedNotice}
        </p>
      )}

      {backendConnected && isDemoData && agmarknetStatus?.reason && (
        <p className="text-xs text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] rounded-xl px-4 py-2.5">
          {c.agmarknetUnavailableNotice(agmarknetStatus.reason)}
        </p>
      )}

      {speechNotice && (
        <p className="text-xs text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-3 py-2">
          {speechNotice}
        </p>
      )}

      {/* Top 3 Recommended Markets with Explanations */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-semibold text-[#122319]">
            {r.topRecommendedHeading(localizedCrop)}
          </h2>
          <p className="text-xs text-[#54705F]">{lm.notGuaranteedNote}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {topThree.map((item, idx) => {
            const localizedReasons = localizeEvaluationReasons(
              item,
              activeCrop.farmerLocation,
              lowestNet,
              language
            );
            const localizedTradeoff = localizeTradeoffNote(item, language);
            const isItemLive = item.market.isSampleData === false;
            return (
              <article
                key={item.market.id}
                className={`rounded-2xl p-6 border flex flex-col justify-between ${
                  idx === 0
                    ? 'bg-[#F6FAF7] border-[#86EFAC]'
                    : 'bg-white border-[#D8E7DC]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#15803D]">
                    <span className="flex items-center gap-1.5">
                      <span>
                        {r.rankLabel(idx + 1)} ·{' '}
                        {localizeRecommendationTag(item.recommendationTag, language)}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          isItemLive
                            ? 'bg-[#14532D] text-white'
                            : 'bg-[#FFFBEB] text-[#92400E] border border-[#FCD34D]'
                        }`}
                      >
                        {isItemLive ? lm.liveBadge : lm.sampleBadge}
                      </span>
                    </span>
                    <span className="font-mono-num text-[#54705F]">
                      {item.distanceKm} {c.kmUnit}
                      {item.distanceEstimated ? ` (${lm.distanceEstimatedTag})` : ''}
                    </span>
                  </div>

                  <h3 className="mt-2 font-display text-xl font-semibold text-[#122319]">
                    {localizeMarketName(item.market, language)}
                  </h3>
                  <p className="text-xs text-[#54705F] mt-0.5">
                    {localizeMarketDistrict(item.market, language)}
                    {item.market.state ? `, ${item.market.state}` : ''} ·{' '}
                    {localizeMarketType(item.market.marketType, language)}
                    {item.market.variety ? ` · ${lm.varietyLabel}: ${item.market.variety}` : ''}
                  </p>
                  <p className="text-[11px] font-medium text-[#15803D] mt-0.5">
                    {r.priceSourcePrefix}: {localizeMarketDataSource(item.market, language)}
                  </p>

                  <div className="mt-4 py-3 border-y border-[#E2EFE5] grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-xs text-[#54705F]">{r.netAfterTransportLabel}</p>
                      <p className="font-mono-num text-xl font-bold text-[#14532D] mt-0.5">
                        {formatInr(item.estimatedNetInr)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#54705F]">
                        {item.market.isSampleData === false ? r.priceLiveLabel : r.priceSampleLabel}
                      </p>
                      <p className="font-mono-num text-base font-semibold text-[#122319] mt-0.5">
                        ₹{item.samplePricePerKg.toFixed(2)}
                        {c.perKg}
                      </p>
                      <p className="text-xs text-[#B45309] font-mono-num">
                        {r.transportPrefix}: −{formatInr(item.totalLogisticsInr)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2.5">
                    <p className="text-xs font-semibold text-[#122319]">
                      {r.whyRecommendedLabel}
                    </p>
                    <ul className="space-y-2 text-xs sm:text-sm text-[#375242]">
                      {localizedReasons.map((reason) => (
                        <li key={reason} className="flex items-start gap-2 leading-relaxed">
                          <CheckCircle2
                            className="w-4 h-4 text-[#15803D] mt-0.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{reason}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-[#E2EFE5] flex items-start gap-2 text-xs text-[#54705F]">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#B45309] mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{localizedTradeoff}</span>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Interactive Side-by-Side Comparison Selector */}
      <section className="bg-white border border-[#D8E7DC] rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#122319]">
              {r.compareSelectedTitle}
            </h2>
            <p className="text-sm text-[#466151]">{r.compareSelectedSubtitle}</p>
          </div>
          <span className="text-xs text-[#54705F] font-mono-num">
            {r.selectedMarketsCount(comparedMarkets.length)}
          </span>
        </div>

        {/* Market Checkboxes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {evaluations.map((item) => {
            const checked = selectedIds.includes(item.market.id);
            return (
              <button
                key={item.market.id}
                type="button"
                onClick={() => toggleMarketCompare(item.market.id)}
                className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-left text-xs sm:text-sm transition-colors cursor-pointer ${
                  checked
                    ? 'bg-[#ECF5EE] border-[#14532D] text-[#122319] font-semibold'
                    : 'bg-white border-[#DCEAE0] text-[#466151] hover:bg-[#F6FAF7]'
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  {checked ? (
                    <CheckSquare className="w-4 h-4 text-[#14532D] shrink-0" aria-hidden="true" />
                  ) : (
                    <Square className="w-4 h-4 text-[#7E9988] shrink-0" aria-hidden="true" />
                  )}
                  <span className="truncate">
                    {localizeMarketName(item.market, language, true)}
                  </span>
                </span>
                <span className="font-mono-num text-xs text-[#14532D] shrink-0">
                  {formatInr(item.estimatedNetInr)}
                </span>
              </button>
            );
          })}
        </div>

        {/* Comparison Matrix */}
        <div className="overflow-x-auto border border-[#E2EFE5] rounded-xl">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#F6FAF7] border-b border-[#E2EFE5]">
                <th className="py-3 px-4 text-xs font-semibold text-[#375242] w-48">
                  {r.factorColumn}
                </th>
                {comparedMarkets.map((item) => (
                  <th
                    key={item.market.id}
                    className="py-3 px-4 font-display font-semibold text-[#122319]"
                  >
                    {localizeMarketName(item.market, language)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9F2EB]">
              <tr>
                <td className="py-3 px-4 text-xs font-medium text-[#54705F]">
                  {r.marketCategoryRow}
                </td>
                {comparedMarkets.map((item) => (
                  <td key={item.market.id} className="py-3 px-4 text-[#375242]">
                    {localizeMarketType(item.market.marketType, language)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 text-xs font-medium text-[#54705F]">
                  {r.distanceFromRow(localizedOrigin)}
                </td>
                {comparedMarkets.map((item) => (
                  <td key={item.market.id} className="py-3 px-4 font-mono-num text-[#122319]">
                    {item.distanceKm} {c.kmUnit}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 text-xs font-medium text-[#54705F]">
                  {r.priceSourceRow}
                </td>
                {comparedMarkets.map((item) => (
                  <td key={item.market.id} className="py-3 px-4 font-mono-num font-semibold text-[#122319]">
                    <div>
                      ₹{item.samplePricePerKg.toFixed(2)}
                      {c.perKg} (₹
                      {formatNumberForLocale(item.samplePricePerQuintal, language)}
                      {c.perQtl})
                    </div>
                    <div className="text-[11px] font-sans font-medium text-[#15803D]">
                      {localizeMarketDataSource(item.market, language)}
                    </div>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 text-xs font-medium text-[#54705F]">
                  {r.sampleBuyerDemandRow}
                </td>
                {comparedMarkets.map((item) => (
                  <td key={item.market.id} className="py-3 px-4 text-[#122319]">
                    {item.market.demandVerified === false ||
                    item.market.activeSampleBuyers === null
                      ? localizeDemandLevel('Unavailable', language)
                      : `${localizeDemandLevel(item.market.demandLevel, language)} ${r.buyersParen(
                          item.market.activeSampleBuyers
                        )}`}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 text-xs font-medium text-[#54705F]">
                  {r.grossHarvestValueRow}
                </td>
                {comparedMarkets.map((item) => (
                  <td key={item.market.id} className="py-3 px-4 font-mono-num text-[#122319]">
                    {formatInr(item.grossValueInr)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 text-xs font-medium text-[#54705F]">
                  {r.estTransportLoadingRow}
                </td>
                {comparedMarkets.map((item) => (
                  <td key={item.market.id} className="py-3 px-4 font-mono-num text-[#B45309]">
                    −{formatInr(item.totalLogisticsInr)}
                  </td>
                ))}
              </tr>
              <tr className="bg-[#F6FAF7]">
                <td className="py-3.5 px-4 text-xs font-bold text-[#14532D]">
                  {r.estNetAfterTransportRow}
                </td>
                {comparedMarkets.map((item) => (
                  <td key={item.market.id} className="py-3.5 px-4 font-mono-num font-bold text-[#14532D] text-base">
                    {formatInr(item.estimatedNetInr)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 text-xs font-medium text-[#54705F]">
                  {r.extraGainRow}
                </td>
                {comparedMarkets.map((item) => (
                  <td key={item.market.id} className="py-3 px-4 font-mono-num text-[#15803D] font-semibold">
                    +{formatInr(item.estimatedNetInr - lowestNet)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 text-xs font-medium text-[#54705F]">
                  {r.settlementNoteRow}
                </td>
                {comparedMarkets.map((item) => (
                  <td key={item.market.id} className="py-3 px-4 text-xs text-[#466151]">
                    {localizePaymentCycle(item.market, language)}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
