import { useState } from 'react';
import {
  CheckSquare,
  Square,
  Volume2,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { SampleDataBanner } from '../components/SampleDataBanner';
import { TRANSLATIONS } from '../i18n/translations';
import { formatInr } from '../services/marketEngine';
import {
  AppPage,
  CropSubmission,
  LanguageCode,
  MarketEvaluation,
} from '../types/vilaipath';

interface MarketRecommendationPageProps {
  activeCrop: CropSubmission;
  evaluations: MarketEvaluation[];
  onNavigate: (page: AppPage) => void;
  language: LanguageCode;
}

export function MarketRecommendationPage({
  activeCrop,
  evaluations,
  onNavigate,
  language,
}: MarketRecommendationPageProps) {
  const defaultSelected = evaluations.slice(0, 3).map((e) => e.market.id);
  const [selectedIds, setSelectedIds] = useState<string[]>(defaultSelected);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  const t = TRANSLATIONS[language];
  const topThree = evaluations.slice(0, 3);
  const lowestNet = Math.min(...evaluations.map((e) => e.estimatedNetInr));

  const comparedMarkets = evaluations.filter((e) =>
    selectedIds.includes(e.market.id)
  );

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

  const speakTopRecommendation = () => {
    const top = topThree[0];
    if (!top) return;

    if (
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      typeof SpeechSynthesisUtterance === 'undefined'
    ) {
      setSpeechNotice(t.common.speechUnsupported);
      return;
    }

    setSpeechNotice(null);
    window.speechSynthesis.cancel();
    const message = `Recommended sample market for ${activeCrop.quantity} ${
      activeCrop.unit
    } of ${activeCrop.cropName} from ${activeCrop.farmerLocation}: ${top.market.name.replace(
      ' (Sample)',
      ''
    )}. Sample price is ${top.samplePricePerKg} rupees per kilogram. After deducting ${
      top.totalLogisticsInr
    } rupees for transport and loading, your estimated net return is ${
      top.estimatedNetInr
    } rupees. Demand is ${top.market.demandLevel}.`;

    const utterance = new SpeechSynthesisUtterance(message);
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#15803D]">
            Step 03 · Explainable Decision Support
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#122319] tracking-tight">
            {t.pages.recommendationTitle}
          </h1>
          <p className="mt-1 text-sm text-[#466151]">
            Transparent recommendations weighing net return after transport (65%), buyer demand strength (23%), and haul proximity (12%).
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={speakTopRecommendation}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#BBD6C2] bg-white text-sm font-semibold text-[#14532D] hover:bg-[#ECF5EE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Volume2 className="w-4 h-4" aria-hidden="true" />
            <span>Read Top Pick Aloud</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('comparison')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#14532D] text-white text-sm font-semibold hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Full Market Table</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <SampleDataBanner language={language} />

      {speechNotice && (
        <p className="text-xs text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-3 py-2">
          {speechNotice}
        </p>
      )}

      {/* Top 3 Recommended Markets with Explanations */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#122319]">
          Top Recommended Sample Markets for {activeCrop.cropName}
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {topThree.map((item, idx) => (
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
                  <span>
                    Rank 0{idx + 1} · {item.recommendationTag}
                  </span>
                  <span className="font-mono-num text-[#54705F]">
                    {item.distanceKm} km
                  </span>
                </div>

                <h3 className="mt-2 font-display text-xl font-semibold text-[#122319]">
                  {item.market.name}
                </h3>
                <p className="text-xs text-[#54705F] mt-0.5">
                  {item.market.district} · {item.market.marketType}
                </p>

                <div className="mt-4 py-3 border-y border-[#E2EFE5] grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs text-[#54705F]">Net After Transport</p>
                    <p className="font-mono-num text-xl font-bold text-[#14532D] mt-0.5">
                      {formatInr(item.estimatedNetInr)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#54705F]">Sample Price</p>
                    <p className="font-mono-num text-base font-semibold text-[#122319] mt-0.5">
                      ₹{item.samplePricePerKg.toFixed(2)}/kg
                    </p>
                    <p className="text-xs text-[#B45309] font-mono-num">
                      Transport: −{formatInr(item.totalLogisticsInr)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-2.5">
                  <p className="text-xs font-semibold text-[#122319]">
                    Why this market is recommended:
                  </p>
                  <ul className="space-y-2 text-xs sm:text-sm text-[#375242]">
                    {item.reasons.map((reason) => (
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
                <span>{item.tradeoffNote}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Interactive Side-by-Side Comparison Selector */}
      <section className="bg-white border border-[#D8E7DC] rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#122319]">
              Compare Selected Markets Side by Side
            </h2>
            <p className="text-sm text-[#466151]">
              Select 2 or 3 sample markets below to compare payout, logistics, and buyer factors directly.
            </p>
          </div>
          <span className="text-xs text-[#54705F] font-mono-num">
            {comparedMarkets.length} markets selected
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
                    {item.market.name.replace(' (Sample)', '')}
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
                  Decision Factor
                </th>
                {comparedMarkets.map((item) => (
                  <th
                    key={item.market.id}
                    className="py-3 px-4 font-display font-semibold text-[#122319]"
                  >
                    {item.market.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9F2EB]">
              <tr>
                <td className="py-3 px-4 text-xs font-medium text-[#54705F]">
                  Market Category
                </td>
                {comparedMarkets.map((item) => (
                  <td key={item.market.id} className="py-3 px-4 text-[#375242]">
                    {item.market.marketType}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 text-xs font-medium text-[#54705F]">
                  Distance from {activeCrop.farmerLocation}
                </td>
                {comparedMarkets.map((item) => (
                  <td key={item.market.id} className="py-3 px-4 font-mono-num text-[#122319]">
                    {item.distanceKm} km
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 text-xs font-medium text-[#54705F]">
                  Sample Crop Price
                </td>
                {comparedMarkets.map((item) => (
                  <td key={item.market.id} className="py-3 px-4 font-mono-num font-semibold text-[#122319]">
                    ₹{item.samplePricePerKg.toFixed(2)}/kg (₹{item.samplePricePerQuintal.toLocaleString('en-IN')}/qtl)
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 text-xs font-medium text-[#54705F]">
                  Buyer Demand &amp; Buyers
                </td>
                {comparedMarkets.map((item) => (
                  <td key={item.market.id} className="py-3 px-4 text-[#122319]">
                    {item.market.demandLevel} ({item.market.activeSampleBuyers} buyers)
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 text-xs font-medium text-[#54705F]">
                  Gross Harvest Value
                </td>
                {comparedMarkets.map((item) => (
                  <td key={item.market.id} className="py-3 px-4 font-mono-num text-[#122319]">
                    {formatInr(item.grossValueInr)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 text-xs font-medium text-[#54705F]">
                  Estimated Transport &amp; Loading
                </td>
                {comparedMarkets.map((item) => (
                  <td key={item.market.id} className="py-3 px-4 font-mono-num text-[#B45309]">
                    −{formatInr(item.totalLogisticsInr)}
                  </td>
                ))}
              </tr>
              <tr className="bg-[#F6FAF7]">
                <td className="py-3.5 px-4 text-xs font-bold text-[#14532D]">
                  Estimated Net After Transport
                </td>
                {comparedMarkets.map((item) => (
                  <td key={item.market.id} className="py-3.5 px-4 font-mono-num font-bold text-[#14532D] text-base">
                    {formatInr(item.estimatedNetInr)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 text-xs font-medium text-[#54705F]">
                  Extra Gain vs Lowest Sample Option
                </td>
                {comparedMarkets.map((item) => (
                  <td key={item.market.id} className="py-3 px-4 font-mono-num text-[#15803D] font-semibold">
                    +{formatInr(item.estimatedNetInr - lowestNet)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 text-xs font-medium text-[#54705F]">
                  Settlement Note (Sample)
                </td>
                {comparedMarkets.map((item) => (
                  <td key={item.market.id} className="py-3 px-4 text-xs text-[#466151]">
                    {item.market.paymentCycle}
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
