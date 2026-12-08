import { useEffect, useState } from 'react';
import {
  Printer,
  UserPlus,
  Volume2,
  Database,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { SampleDataBanner } from '../components/SampleDataBanner';
import {
  FARMER_LOCATIONS,
  SAMPLE_IMAGES,
  SUPPORTED_CROPS,
} from '../data/sampleMarkets';
import {
  formatDateForLocale,
  formatNumberForLocale,
  localizeAssistedAt,
  localizeCropName,
  localizeDemandLevel,
  localizeEvaluationReasons,
  localizeLocationName,
  localizeMarketName,
  localizePaymentCycle,
  localizeRecommendedMarketTitle,
} from '../i18n/formatters';
import { TRANSLATIONS } from '../i18n/translations';
import { FUTURE_FLASK_ENDPOINTS, recommendMarketsApi } from '../services/apiContract';
import { evaluateMarkets, formatInr } from '../services/marketEngine';
import { speakInLanguage, stopSpeaking } from '../services/voiceService';
import {
  CropSubmission,
  FacilitatorSessionEntry,
  LanguageCode,
  MarketEvaluation,
} from '../types/vilaipath';

interface FacilitatorPortalPageProps {
  logs: FacilitatorSessionEntry[];
  backendConnected: boolean;
  onAddLog: (
    entry: Omit<FacilitatorSessionEntry, 'id' | 'assistedAt'>
  ) => Promise<{
    savedToBackend: boolean;
    entry: FacilitatorSessionEntry;
    notice?: string;
  }>;
  language: LanguageCode;
}

type FacFormError = { kind: 'name' | 'weight' } | { kind: 'custom'; message: string } | null;
type FacSavedToast = {
  savedToBackend: boolean;
  name: string;
  crop: string;
  qtyKg: number;
} | null;

export function FacilitatorPortalPage({
  logs,
  backendConnected,
  onAddLog,
  language,
}: FacilitatorPortalPageProps) {
  const [farmerName, setFarmerName] = useState('');
  const [village, setVillage] = useState<string>(FARMER_LOCATIONS[0]);
  const [cropName, setCropName] = useState<string>(SUPPORTED_CROPS[0]);
  const [quantityKgStr, setQuantityKgStr] = useState('1500');
  const [formError, setFormError] = useState<FacFormError>(null);
  const [savedToast, setSavedToast] = useState<FacSavedToast>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  const bundle = TRANSLATIONS[language];
  const f = bundle.facilitator;
  const c = bundle.common;
  const pages = bundle.pages;

  useEffect(() => {
    stopSpeaking();
    setSpeechNotice(null);
  }, [language]);

  const [previewEvaluation, setPreviewEvaluation] = useState<MarketEvaluation>(() => {
    const qty = 1500;
    const virtualCrop: CropSubmission = {
      id: 'facilitator-preview',
      cropName: SUPPORTED_CROPS[0],
      variety: '',
      quantity: qty,
      unit: 'kg',
      quantityKg: qty,
      farmerLocation: FARMER_LOCATIONS[0],
      harvestDate: new Date().toISOString().slice(0, 10),
      photoUrl: '',
      photoName: '',
    };
    return evaluateMarkets(virtualCrop, 'mini-truck')[0];
  });
  const [previewIsDemo, setPreviewIsDemo] = useState(true);
  const [previewSourceLabel, setPreviewSourceLabel] = useState('Sample / Demo Data');
  const [loadingPreview, setLoadingPreview] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const qty = Math.max(1, Number(quantityKgStr) || 1000);
    setLoadingPreview(true);

    recommendMarketsApi(
      { cropName, quantityKg: qty, farmerLocation: village },
      'mini-truck'
    ).then((res) => {
      if (cancelled) return;
      if (Array.isArray(res.evaluations) && res.evaluations.length > 0) {
        setPreviewEvaluation(res.evaluations[0]);
      }
      setPreviewIsDemo(res.isDemoData);
      setPreviewSourceLabel(res.sourceLabel);
      setLoadingPreview(false);
    });

    return () => {
      cancelled = true;
    };
  }, [cropName, quantityKgStr, village]);

  const formErrorText = (() => {
    if (!formError) return null;
    switch (formError.kind) {
      case 'name':
        return f.farmerNameRequired;
      case 'weight':
        return f.validWeightRequired;
      case 'custom':
        return formError.message;
    }
  })();

  const savedToastText = savedToast
    ? savedToast.savedToBackend
      ? f.savedBackendToast(
          savedToast.name,
          localizeCropName(savedToast.crop, language),
          formatNumberForLocale(savedToast.qtyKg, language)
        )
      : f.savedLocalToast(
          savedToast.name,
          localizeCropName(savedToast.crop, language),
          formatNumberForLocale(savedToast.qtyKg, language)
        )
    : null;

  const handleLogAssistance = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(quantityKgStr);

    if (!farmerName.trim()) {
      setFormError({ kind: 'name' });
      return;
    }
    if (!qty || Number.isNaN(qty) || qty <= 0) {
      setFormError({ kind: 'weight' });
      return;
    }

    setFormError(null);
    setSavedToast(null);
    setIsSaving(true);
    try {
      const res = await onAddLog({
        farmerName: farmerName.trim(),
        village,
        cropName,
        quantityKg: qty,
        recommendedMarket: previewEvaluation.market.name,
        estimatedNetInr: previewEvaluation.estimatedNetInr,
      });
      setSavedToast({
        savedToBackend: res.savedToBackend,
        name: res.entry.farmerName,
        crop: res.entry.cropName,
        qtyKg: res.entry.quantityKg,
      });
      setFarmerName('');
    } catch (err) {
      setFormError({
        kind: 'custom',
        message: err instanceof Error ? err.message : f.saveErrorFallback,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleReadSlip = async () => {
    setSpeechNotice(null);
    const text = bundle.domain.buildFacilitatorSpeech({
      farmerName: farmerName.trim(),
      village: localizeLocationName(village, language),
      quantityKg: Number(quantityKgStr) || 0,
      cropName: localizeCropName(cropName, language),
      marketName: localizeMarketName(previewEvaluation.market, language, true),
      pricePerKg: previewEvaluation.samplePricePerKg,
      netInr: previewEvaluation.estimatedNetInr,
    });

    await speakInLanguage({
      text,
      language,
      unsupportedMessage: c.speechUnsupported,
      missingVoiceMessage: c.missingVoiceForLang(bundle.langDisplayNames[language]),
      playbackErrorMessage: c.speechPlaybackError,
      onNotice: (msg) => setSpeechNotice(msg),
    });
  };

  const localizedPreviewReasons = localizeEvaluationReasons(
    previewEvaluation,
    village,
    previewEvaluation.estimatedNetInr,
    language
  );
  // Keep reason[1] clear with localized demand & payment cycle even when single-market preview has no extraGain comparison
  const previewReasonSummary = `${localizedPreviewReasons[0]} ${bundle.domain.buildReasons({
    estimatedNetFmt: formatInr(previewEvaluation.estimatedNetInr),
    logisticsFmt: formatInr(previewEvaluation.totalLogisticsInr),
    demandLabel: localizeDemandLevel(previewEvaluation.market.demandLevel, language),
    activeBuyers: previewEvaluation.market.activeSampleBuyers,
    paymentCycle: localizePaymentCycle(previewEvaluation.market, language),
    extraGainFmt: null,
    distanceKm: previewEvaluation.distanceKm,
    originLocation: localizeLocationName(village, language),
    isSampleData: previewEvaluation.market.isSampleData,
    demandVerified: previewEvaluation.market.demandVerified,
    arrivalDate: previewEvaluation.market.arrivalDate
      ? formatDateForLocale(previewEvaluation.market.arrivalDate, language)
      : null,
    variety: previewEvaluation.market.variety,
  })[1]}`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 no-print">
        <div>
          <p className="text-xs font-medium text-[#15803D]">{f.eyebrow}</p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#122319] tracking-tight">
            {pages.facilitatorTitle}
          </h1>
          <p className="mt-1 text-sm text-[#466151] max-w-2xl">{f.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#BBD6C2] bg-white text-sm font-semibold text-[#14532D] hover:bg-[#ECF5EE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Printer className="w-4 h-4" aria-hidden="true" />
          <span>{f.printBtn}</span>
        </button>
      </div>

      <SampleDataBanner
        language={language}
        isDemoData={previewIsDemo}
        sourceLabel={previewSourceLabel}
        backendConnected={backendConnected}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Assisted Lookup Form */}
        <section className="lg:col-span-6 bg-white border border-[#D8E7DC] rounded-2xl p-6 space-y-5 no-print">
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-[#14532D]" aria-hidden="true" />
            <h2 className="font-display text-xl font-semibold text-[#122319]">
              {f.lookupTitle}
            </h2>
          </div>

          {formErrorText && (
            <p className="text-xs text-[#DC2626] flex items-center gap-1.5 bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{formErrorText}</span>
            </p>
          )}

          {savedToastText && (
            <p className="text-xs text-[#14532D] flex items-center gap-1.5 bg-[#ECF5EE] border border-[#86EFAC] rounded-lg px-3 py-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{savedToastText}</span>
            </p>
          )}

          <form onSubmit={handleLogAssistance} className="space-y-4">
            <div>
              <label htmlFor="fac-farmer-name" className="block text-xs font-semibold text-[#375242] mb-1">
                {f.farmerNameLabel}
              </label>
              <input
                id="fac-farmer-name"
                type="text"
                value={farmerName}
                onChange={(e) => setFarmerName(e.target.value)}
                placeholder={f.farmerNamePlaceholder}
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBE0D0] rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="fac-village" className="block text-xs font-semibold text-[#375242] mb-1">
                  {f.villageLabel}
                </label>
                <select
                  id="fac-village"
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBE0D0] rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
                >
                  {FARMER_LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>
                      {localizeLocationName(loc, language)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="fac-crop" className="block text-xs font-semibold text-[#375242] mb-1">
                  {f.cropLabel}
                </label>
                <select
                  id="fac-crop"
                  value={cropName}
                  onChange={(e) => setCropName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBE0D0] rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
                >
                  {SUPPORTED_CROPS.map((crop) => (
                    <option key={crop} value={crop}>
                      {localizeCropName(crop, language)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="fac-qty" className="block text-xs font-semibold text-[#375242] mb-1">
                {f.qtyKgLabel}
              </label>
              <input
                id="fac-qty"
                type="number"
                min="10"
                value={quantityKgStr}
                onChange={(e) => setQuantityKgStr(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono-num border border-[#CBE0D0] rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
              />
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#14532D] text-white text-sm font-semibold hover:bg-[#166534] transition-colors cursor-pointer disabled:opacity-60"
            >
              {isSaving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{f.saveBtn}</span>
            </button>
          </form>
        </section>

        {/* Right: Printable Farmer Slip + Desk Visual */}
        <section className="lg:col-span-6 space-y-5">
          <div className="bg-[#F6FAF7] border border-[#86EFAC] rounded-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#15803D] flex items-center gap-1.5">
                  <span>
                    {previewEvaluation.market.isSampleData === false
                      ? f.slipHeadingLive
                      : f.slipHeadingSample}
                  </span>
                  {loadingPreview && <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />}
                </p>
                <h2 className="font-display text-xl font-bold text-[#122319] mt-0.5">
                  {localizeMarketName(previewEvaluation.market, language)}
                </h2>
                <p className="text-xs text-[#466151]">
                  {f.slipOriginLine(
                    localizeLocationName(village, language),
                    localizeCropName(cropName, language),
                    formatNumberForLocale(Number(quantityKgStr) || 0, language),
                    previewEvaluation.market.arrivalDate
                      ? formatDateForLocale(previewEvaluation.market.arrivalDate, language)
                      : null
                  )}
                </p>
              </div>

              <button
                type="button"
                onClick={handleReadSlip}
                className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#CBE0D0] text-xs font-semibold text-[#14532D] hover:bg-[#ECF5EE] cursor-pointer shrink-0"
              >
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{f.readAloudBtn}</span>
              </button>
            </div>

            {speechNotice && (
              <p className="text-xs text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-3 py-2">
                {speechNotice}
              </p>
            )}

            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-[#DCEAE0] text-sm">
              <div>
                <dt className="text-xs text-[#54705F]">
                  {previewEvaluation.market.isSampleData === false
                    ? f.priceLiveLabel
                    : f.priceSampleLabel}
                </dt>
                <dd className="font-mono-num font-semibold text-[#122319] mt-0.5">
                  ₹{previewEvaluation.samplePricePerKg.toFixed(2)}
                  {c.perKg}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#54705F]">{f.distanceLabel}</dt>
                <dd className="font-mono-num font-semibold text-[#122319] mt-0.5">
                  {previewEvaluation.distanceKm} {c.kmUnit}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#54705F]">{f.estTransportLabel}</dt>
                <dd className="font-mono-num font-semibold text-[#B45309] mt-0.5">
                  −{formatInr(previewEvaluation.totalLogisticsInr)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#14532D] font-semibold">{f.estNetLabel}</dt>
                <dd className="font-mono-num font-bold text-[#14532D] text-base mt-0.5">
                  {formatInr(previewEvaluation.estimatedNetInr)}
                </dd>
              </div>
            </dl>

            <p className="text-xs text-[#375242] leading-relaxed">
              {previewReasonSummary}
            </p>
          </div>

          <div className="bg-white border border-[#D8E7DC] rounded-2xl overflow-hidden grid grid-cols-1 sm:grid-cols-12 no-print">
            <div className="sm:col-span-5 h-44 sm:h-auto">
              <SafeImage
                src={SAMPLE_IMAGES.facilitatorDesk}
                alt={f.deskImageAlt}
                className="w-full h-full object-cover"
                fallbackTitle={f.deskFallbackTitle}
              />
            </div>
            <div className="sm:col-span-7 p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#14532D]">
                <Database className="w-4 h-4" aria-hidden="true" />
                <span>
                  {f.backendCardTitle} (
                  {backendConnected ? f.backendConnectedTag : f.backendOfflineTag})
                </span>
              </div>
              <p className="text-xs text-[#466151] leading-relaxed">{f.backendCardDesc}</p>
              <ul className="text-xs font-mono-num text-[#375242] space-y-1">
                <li>{FUTURE_FLASK_ENDPOINTS.submitCrop}</li>
                <li>{FUTURE_FLASK_ENDPOINTS.compareMarkets}</li>
                <li>{FUTURE_FLASK_ENDPOINTS.facilitatorLogs}</li>
              </ul>
            </div>
          </div>
        </section>
      </div>

      {/* Session Log Table */}
      <section className="bg-white border border-[#D8E7DC] rounded-2xl overflow-hidden no-print">
        <div className="px-6 py-4 border-b border-[#E2EFE5] flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#122319]">{f.logTitle}</h2>
            <p className="text-xs text-[#54705F]">
              {backendConnected ? f.logSyncedDesc : f.logOfflineDesc}
            </p>
          </div>
          <span className="font-mono-num text-xs font-semibold text-[#14532D]">
            {f.entriesCount(logs.length)}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#F6FAF7] border-b border-[#E2EFE5] text-xs font-semibold text-[#375242]">
                <th className="py-3 px-4">{f.tableTime}</th>
                <th className="py-3 px-4">{f.tableFarmerName}</th>
                <th className="py-3 px-4">{f.tableVillage}</th>
                <th className="py-3 px-4">{f.tableCropQty}</th>
                <th className="py-3 px-4">{f.tableRecommendedMarket}</th>
                <th className="py-3 px-4 text-right">{f.tableEstNet}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9F2EB]">
              {logs.map((row) => (
                <tr key={row.id} className="hover:bg-[#F6FAF7]">
                  <td className="py-3 px-4 font-mono-num text-xs text-[#54705F]">
                    {localizeAssistedAt(row.assistedAt, language)}
                  </td>
                  <td className="py-3 px-4 font-medium text-[#122319]">{row.farmerName}</td>
                  <td className="py-3 px-4 text-[#466151]">
                    {localizeLocationName(row.village, language)}
                  </td>
                  <td className="py-3 px-4 font-mono-num text-[#122319]">
                    {localizeCropName(row.cropName, language)} ·{' '}
                    {formatNumberForLocale(row.quantityKg, language)} {c.kgUnit}
                  </td>
                  <td className="py-3 px-4 text-[#375242]">
                    {localizeRecommendedMarketTitle(row.recommendedMarket, language)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono-num font-bold text-[#14532D]">
                    {formatInr(row.estimatedNetInr)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
