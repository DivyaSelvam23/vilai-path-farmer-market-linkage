import { useRef, useState } from 'react';
import {
  CheckCircle2,
  ImagePlus,
  Mic,
  MicOff,
  Trash2,
  AlertCircle,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { SampleDataBanner } from '../components/SampleDataBanner';
import {
  CROP_SAMPLE_PRESETS,
  FARMER_LOCATIONS,
  SUPPORTED_CROPS,
} from '../data/sampleMarkets';
import {
  formatNumberForLocale,
  localizeApiNotice,
  localizeCropName,
  localizeLocationName,
} from '../i18n/formatters';
import { TRANSLATIONS } from '../i18n/translations';
import { toKg } from '../services/marketEngine';
import {
  matchSpokenCrop,
  matchSpokenLocation,
  SPEECH_LOCALES,
} from '../services/voiceService';
import {
  AgmarknetCatalogResponse,
  AppPage,
  CropSubmission,
  LanguageCode,
  QuantityUnit,
} from '../types/vilaipath';

interface CropDetailsPageProps {
  activeCrop: CropSubmission;
  agmarknetCatalog?: AgmarknetCatalogResponse | null;
  onSaveCrop: (
    crop: CropSubmission
  ) => Promise<{ savedToBackend: boolean; notice?: string }>;
  onNavigate: (page: AppPage) => void;
  language: LanguageCode;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstanceLike;

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

type FormErrorKey =
  | 'cropRequired'
  | 'qtyInvalid'
  | 'qtyMaxKg'
  | 'qtyMaxQuintal'
  | 'locationRequired'
  | 'dateRequired'
  | 'photoInvalidType'
  | 'photoMaxSize';

type VoiceFeedbackState =
  | { kind: 'unsupported' | 'captureFailed' | 'startFailed' }
  | { kind: 'crop' | 'location' | 'notes'; text: string }
  | null;

type SavedBannerState =
  | { kind: 'backend' }
  | { kind: 'local'; rawNotice?: string }
  | null;

export function CropDetailsPage({
  activeCrop,
  agmarknetCatalog,
  onSaveCrop,
  onNavigate,
  language,
}: CropDetailsPageProps) {
  const dynamicCommodities = Array.from(
    new Set([
      ...SUPPORTED_CROPS,
      ...(agmarknetCatalog?.commodities || []),
    ])
  );
  const isPresetCrop = dynamicCommodities.includes(activeCrop.cropName);
  const isPresetLocation = (FARMER_LOCATIONS as readonly string[]).includes(
    activeCrop.farmerLocation
  );

  const [cropSelection, setCropSelection] = useState<string>(
    isPresetCrop ? activeCrop.cropName : 'Other'
  );
  const [customCropName, setCustomCropName] = useState<string>(
    isPresetCrop ? '' : activeCrop.cropName
  );
  const [variety, setVariety] = useState<string>(activeCrop.variety);
  const [quantityStr, setQuantityStr] = useState<string>(String(activeCrop.quantity));
  const [unit, setUnit] = useState<QuantityUnit>(activeCrop.unit);
  const [locationSelection, setLocationSelection] = useState<string>(
    isPresetLocation ? activeCrop.farmerLocation : 'Other'
  );
  const [customLocation, setCustomLocation] = useState<string>(
    isPresetLocation ? '' : activeCrop.farmerLocation
  );
  const [harvestDate, setHarvestDate] = useState<string>(activeCrop.harvestDate);
  const [notes, setNotes] = useState<string>(activeCrop.notes || '');
  const [photoUrl, setPhotoUrl] = useState<string>(activeCrop.photoUrl);
  const [photoName, setPhotoName] = useState<string>(activeCrop.photoName);

  const [errors, setErrors] = useState<Partial<Record<'cropName' | 'quantity' | 'farmerLocation' | 'harvestDate' | 'photo', FormErrorKey>>>({});
  const [savedBanner, setSavedBanner] = useState<SavedBannerState>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [listeningField, setListeningField] = useState<'crop' | 'location' | 'notes' | null>(null);
  const [voiceFeedback, setVoiceFeedback] = useState<VoiceFeedbackState>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);

  const t = TRANSLATIONS[language];
  const cd = t.cropDetails;
  const speechSupported = Boolean(getSpeechRecognitionConstructor());

  const voiceMessageText = (() => {
    if (!voiceFeedback) return null;
    switch (voiceFeedback.kind) {
      case 'unsupported':
        return t.common.voiceNotSupported;
      case 'captureFailed':
        return t.common.voiceCaptureFailed;
      case 'startFailed':
        return t.common.voiceStartFailed;
      case 'crop':
        return cd.voiceCapturedCrop(voiceFeedback.text);
      case 'location':
        return cd.voiceCapturedLocation(voiceFeedback.text);
      case 'notes':
        return cd.voiceCapturedNotes(voiceFeedback.text);
    }
  })();

  const savedBannerMessage = savedBanner
    ? savedBanner.kind === 'backend'
      ? cd.savedBackendMsg
      : localizeApiNotice(savedBanner.rawNotice, language) || cd.savedLocalMsg
    : null;

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrors((prev) => ({
        ...prev,
        photo: 'photoInvalidType',
      }));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({
        ...prev,
        photo: 'photoMaxSize',
      }));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoUrl(reader.result);
        setPhotoName(file.name);
        setErrors((prev) => {
          const copy = { ...prev };
          delete copy.photo;
          return copy;
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleApplyPreset = (preset: (typeof CROP_SAMPLE_PRESETS)[number]) => {
    setCropSelection(preset.cropName);
    setCustomCropName('');
    setVariety(preset.variety);
    setQuantityStr(String(preset.quantity));
    setUnit(preset.unit);
    setLocationSelection(preset.farmerLocation);
    setCustomLocation('');
    setPhotoUrl(preset.photoUrl);
    setPhotoName(preset.photoName);
    setErrors({});
    setSavedBanner(null);
    setSubmitError(null);
  };

  const startVoiceInput = (field: 'crop' | 'location' | 'notes') => {
    const SpeechCtor = getSpeechRecognitionConstructor();
    if (!SpeechCtor) {
      setVoiceFeedback({ kind: 'unsupported' });
      return;
    }

    if (listeningField === field && recognitionRef.current) {
      recognitionRef.current.stop();
      setListeningField(null);
      return;
    }

    try {
      const recognition = new SpeechCtor();
      recognition.lang = SPEECH_LOCALES[language];
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (!transcript) return;

        if (field === 'crop') {
          const matched = matchSpokenCrop(transcript);
          if (matched) {
            setCropSelection(matched);
            setCustomCropName('');
          } else {
            setCropSelection('Other');
            setCustomCropName(transcript);
          }
          setVoiceFeedback({ kind: 'crop', text: transcript });
        } else if (field === 'location') {
          const matchedLoc = matchSpokenLocation(transcript);
          if (matchedLoc) {
            setLocationSelection(matchedLoc);
            setCustomLocation('');
          } else {
            setLocationSelection('Other');
            setCustomLocation(transcript);
          }
          setVoiceFeedback({ kind: 'location', text: transcript });
        } else {
          setNotes((prev) => (prev ? `${prev} ${transcript}` : transcript));
          setVoiceFeedback({ kind: 'notes', text: transcript });
        }
      };

      recognition.onerror = () => {
        setListeningField(null);
        setVoiceFeedback({ kind: 'captureFailed' });
      };

      recognition.onend = () => {
        setListeningField(null);
      };

      recognitionRef.current = recognition;
      setVoiceFeedback(null);
      setListeningField(field);
      recognition.start();
    } catch {
      setListeningField(null);
      setVoiceFeedback({ kind: 'startFailed' });
    }
  };

  const validateAndSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Partial<
      Record<'cropName' | 'quantity' | 'farmerLocation' | 'harvestDate' | 'photo', FormErrorKey>
    > = {};

    const resolvedCrop =
      cropSelection === 'Other' ? customCropName.trim() : cropSelection;
    if (!resolvedCrop) {
      nextErrors.cropName = 'cropRequired';
    }

    const parsedQty = Number(quantityStr);
    if (!quantityStr.trim() || Number.isNaN(parsedQty) || parsedQty <= 0) {
      nextErrors.quantity = 'qtyInvalid';
    } else if (unit === 'kg' && parsedQty > 100000) {
      nextErrors.quantity = 'qtyMaxKg';
    } else if (unit === 'quintal' && parsedQty > 1000) {
      nextErrors.quantity = 'qtyMaxQuintal';
    }

    const resolvedLocation =
      locationSelection === 'Other' ? customLocation.trim() : locationSelection;
    if (!resolvedLocation) {
      nextErrors.farmerLocation = 'locationRequired';
    }

    if (!harvestDate) {
      nextErrors.harvestDate = 'dateRequired';
    }

    setErrors(nextErrors);
    setSubmitError(null);
    if (Object.keys(nextErrors).length > 0) {
      setSavedBanner(null);
      return;
    }

    const submission: CropSubmission = {
      id: `crop-${Date.now()}`,
      cropName: resolvedCrop,
      variety: variety.trim(),
      quantity: parsedQty,
      unit,
      quantityKg: toKg(parsedQty, unit),
      farmerLocation: resolvedLocation,
      harvestDate,
      photoUrl,
      photoName,
      notes: notes.trim(),
    };

    setIsSubmitting(true);
    try {
      const result = await onSaveCrop(submission);
      setSavedBanner(
        result.savedToBackend
          ? { kind: 'backend' }
          : { kind: 'local', rawNotice: result.notice }
      );
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : cd.saveErrorFallback);
      setSavedBanner(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <p className="text-xs font-medium text-[#15803D]">{cd.stepEyebrow}</p>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#122319] tracking-tight">
          {t.pages.cropDetailsTitle}
        </h1>
        <p className="mt-1 text-sm text-[#466151]">{cd.subtitle}</p>
      </div>

      <SampleDataBanner language={language} />

      {/* Quick Sample Presets */}
      <div className="bg-[#F6FAF7] border border-[#D8E7DC] rounded-xl p-4">
        <p className="text-xs font-semibold text-[#14532D] mb-2.5">
          {cd.quickPresetsLabel}
        </p>
        <div className="flex flex-wrap gap-2.5">
          {CROP_SAMPLE_PRESETS.map((preset, idx) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => handleApplyPreset(preset)}
              className="px-3.5 py-2 rounded-lg bg-white border border-[#CBE0D0] text-xs sm:text-sm font-medium text-[#122319] hover:border-[#14532D] hover:bg-[#ECF5EE] transition-colors cursor-pointer"
            >
              {cd.presetLabels[idx] || preset.label}
            </button>
          ))}
        </div>
      </div>

      {voiceMessageText && (
        <div className="bg-[#ECF5EE] border border-[#CBE0D0] rounded-xl px-4 py-3 text-sm text-[#14532D]">
          {voiceMessageText}
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-4 py-3 text-sm text-[#991B1B] flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{submitError}</span>
        </div>
      )}

      {savedBannerMessage && (
        <div
          role="status"
          className="bg-[#ECF5EE] border border-[#86EFAC] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-[#15803D] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[#122319]">{cd.savedTitle}</p>
              <p className="text-xs text-[#375242] mt-0.5">{savedBannerMessage}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('comparison')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#14532D] text-white text-xs sm:text-sm font-semibold hover:bg-[#166534] cursor-pointer"
            >
              <span>{cd.compareMarketsBtn}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('recommendation')}
              className="px-4 py-2 rounded-lg bg-white border border-[#BBD6C2] text-xs sm:text-sm font-semibold text-[#14532D] hover:bg-[#F6FAF7] cursor-pointer"
            >
              {cd.viewRecommendationBtn}
            </button>
          </div>
        </div>
      )}

      <form
        onSubmit={validateAndSubmit}
        noValidate
        className="bg-white border border-[#D8E7DC] rounded-2xl p-6 sm:p-8 space-y-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Crop Name + Voice Input */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="crop-select" className="text-sm font-semibold text-[#122319]">
                {cd.cropNameLabel}
              </label>
              <button
                type="button"
                onClick={() => startVoiceInput('crop')}
                className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-md border cursor-pointer transition-colors ${
                  listeningField === 'crop'
                    ? 'bg-[#14532D] text-white border-[#14532D]'
                    : 'bg-[#F6FAF7] text-[#14532D] border-[#CBE0D0] hover:bg-[#ECF5EE]'
                }`}
                title={speechSupported ? cd.speakCropTitle : cd.voiceUnsupportedTitle}
              >
                {listeningField === 'crop' ? (
                  <>
                    <MicOff className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.common.listeningNow}</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.common.voiceInput}</span>
                  </>
                )}
              </button>
            </div>

            <select
              id="crop-select"
              value={cropSelection}
              onChange={(e) => {
                setCropSelection(e.target.value);
                setSavedBanner(null);
              }}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBE0D0] rounded-lg text-[#122319] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
            >
              {dynamicCommodities.map((crop) => (
                <option key={crop} value={crop}>
                  {localizeCropName(crop, language)}
                </option>
              ))}
              <option value="Other">{cd.otherCropOption}</option>
            </select>

            <p className="mt-1 text-[11px] text-[#54705F]">
              {t.liveMarket.dynamicCommodityHint}
            </p>

            {cropSelection === 'Other' && (
              <>
                <input
                  type="text"
                  list="agmarknet-commodity-list"
                  value={customCropName}
                  onChange={(e) => setCustomCropName(e.target.value)}
                  placeholder={cd.customCropPlaceholder}
                  aria-label={cd.customCropAria}
                  className="mt-2.5 w-full px-3.5 py-2.5 text-sm border border-[#CBE0D0] rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
                />
                <datalist id="agmarknet-commodity-list">
                  {dynamicCommodities.map((crop) => (
                    <option key={crop} value={crop} />
                  ))}
                </datalist>
              </>
            )}

            {errors.cropName && (
              <p className="mt-1.5 text-xs text-[#DC2626] flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{cd.errors[errors.cropName]}</span>
              </p>
            )}
          </div>

          {/* Variety / Grade */}
          <div>
            <label htmlFor="crop-variety" className="block text-sm font-semibold text-[#122319] mb-1.5">
              {cd.varietyLabel}
            </label>
            <input
              id="crop-variety"
              type="text"
              list="agmarknet-variety-list"
              value={variety}
              onChange={(e) => setVariety(e.target.value)}
              placeholder={cd.varietyPlaceholder}
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBE0D0] rounded-lg text-[#122319] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
            />
            <datalist id="agmarknet-variety-list">
              {(
                agmarknetCatalog?.varietiesByCommodity[
                  cropSelection === 'Other' ? customCropName.trim() : cropSelection
                ] || []
              ).map((v) => (
                <option key={v} value={v} />
              ))}
            </datalist>
          </div>

          {/* Quantity + Unit */}
          <div>
            <label htmlFor="crop-qty" className="block text-sm font-semibold text-[#122319] mb-1.5">
              {cd.quantityLabel}
            </label>
            <div className="flex gap-2">
              <input
                id="crop-qty"
                type="number"
                min="1"
                step="any"
                value={quantityStr}
                onChange={(e) => {
                  setQuantityStr(e.target.value);
                  setSavedBanner(null);
                }}
                placeholder={cd.quantityPlaceholder}
                className="flex-1 px-3.5 py-2.5 text-sm font-mono-num border border-[#CBE0D0] rounded-lg text-[#122319] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
              />
              <select
                aria-label={cd.unitAria}
                value={unit}
                onChange={(e) => setUnit(e.target.value as QuantityUnit)}
                className="w-40 px-3 py-2.5 text-sm font-medium bg-[#F6FAF7] border border-[#CBE0D0] rounded-lg text-[#122319] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
              >
                <option value="quintal">{cd.unitQuintalOption}</option>
                <option value="kg">{cd.unitKgOption}</option>
              </select>
            </div>
            {Number(quantityStr) > 0 && (
              <p className="mt-1 text-xs text-[#54705F] font-mono-num">
                {cd.equivalentWeightLabel(
                  formatNumberForLocale(toKg(Number(quantityStr), unit), language)
                )}
              </p>
            )}
            {errors.quantity && (
              <p className="mt-1.5 text-xs text-[#DC2626] flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{cd.errors[errors.quantity]}</span>
              </p>
            )}
          </div>

          {/* Farmer Location + Voice Input */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="farmer-loc" className="text-sm font-semibold text-[#122319]">
                {cd.locationLabel}
              </label>
              <button
                type="button"
                onClick={() => startVoiceInput('location')}
                className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-md border cursor-pointer transition-colors ${
                  listeningField === 'location'
                    ? 'bg-[#14532D] text-white border-[#14532D]'
                    : 'bg-[#F6FAF7] text-[#14532D] border-[#CBE0D0] hover:bg-[#ECF5EE]'
                }`}
              >
                {listeningField === 'location' ? (
                  <>
                    <MicOff className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.common.listeningNow}</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.common.voiceInput}</span>
                  </>
                )}
              </button>
            </div>

            <select
              id="farmer-loc"
              value={locationSelection}
              onChange={(e) => {
                setLocationSelection(e.target.value);
                setSavedBanner(null);
              }}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBE0D0] rounded-lg text-[#122319] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
            >
              {FARMER_LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>
                  {localizeLocationName(loc, language)}
                </option>
              ))}
              <option value="Other">{cd.otherLocationOption}</option>
            </select>

            {locationSelection === 'Other' && (
              <input
                type="text"
                value={customLocation}
                onChange={(e) => setCustomLocation(e.target.value)}
                placeholder={cd.customLocationPlaceholder}
                aria-label={cd.customLocationAria}
                className="mt-2.5 w-full px-3.5 py-2.5 text-sm border border-[#CBE0D0] rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
              />
            )}

            {errors.farmerLocation && (
              <p className="mt-1.5 text-xs text-[#DC2626] flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{cd.errors[errors.farmerLocation]}</span>
              </p>
            )}
          </div>

          {/* Harvest Date */}
          <div>
            <label htmlFor="harvest-date" className="block text-sm font-semibold text-[#122319] mb-1.5">
              {cd.harvestDateLabel}
            </label>
            <input
              id="harvest-date"
              type="date"
              value={harvestDate}
              onChange={(e) => setHarvestDate(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono-num border border-[#CBE0D0] rounded-lg text-[#122319] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
            />
            {errors.harvestDate && (
              <p className="mt-1.5 text-xs text-[#DC2626] flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{cd.errors[errors.harvestDate]}</span>
              </p>
            )}
          </div>

          {/* Quality / Moisture Notes + Voice */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="crop-notes" className="text-sm font-semibold text-[#122319]">
                {cd.notesLabel}
              </label>
              <button
                type="button"
                onClick={() => startVoiceInput('notes')}
                className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-md border cursor-pointer transition-colors ${
                  listeningField === 'notes'
                    ? 'bg-[#14532D] text-white border-[#14532D]'
                    : 'bg-[#F6FAF7] text-[#14532D] border-[#CBE0D0] hover:bg-[#ECF5EE]'
                }`}
              >
                <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{listeningField === 'notes' ? t.common.listeningNow : cd.voiceNoteBtn}</span>
              </button>
            </div>
            <input
              id="crop-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={cd.notesPlaceholder}
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBE0D0] rounded-lg text-[#122319] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
            />
          </div>
        </div>

        {/* Crop Photo Upload with Live Image Preview */}
        <div className="pt-4 border-t border-[#E9F2EB]">
          <label className="block text-sm font-semibold text-[#122319] mb-2">
            {cd.photoSectionTitle}
          </label>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            <div className="md:col-span-5 h-48 rounded-xl overflow-hidden border border-[#CBE0D0] bg-[#F6FAF7]">
              {photoUrl ? (
                <SafeImage
                  src={photoUrl}
                  alt={cd.photoPreviewAlt}
                  className="w-full h-full object-cover"
                  fallbackTitle={cd.photoFallbackTitle}
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-[#54705F] p-4 text-center">
                  <ImagePlus className="w-8 h-8 mb-2 text-[#15803D]" aria-hidden="true" />
                  <p className="text-xs">{cd.noPhotoSelected}</p>
                </div>
              )}
            </div>

            <div className="md:col-span-7 space-y-3">
              <p className="text-sm text-[#466151] leading-relaxed">{cd.photoHelpText}</p>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handlePhotoUpload}
                className="hidden"
                id="crop-photo-input"
              />

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#ECF5EE] border border-[#BBD6C2] text-sm font-semibold text-[#14532D] hover:bg-[#DCFCE7] transition-colors cursor-pointer"
                >
                  <ImagePlus className="w-4 h-4" aria-hidden="true" />
                  <span>{photoUrl ? cd.replacePhotoBtn : cd.uploadPhotoBtn}</span>
                </button>

                {photoUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoUrl('');
                      setPhotoName('');
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg border border-[#E5D2D2] text-xs font-medium text-[#991B1B] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{cd.clearPhotoBtn}</span>
                  </button>
                )}
              </div>

              {photoName && (
                <p className="text-xs text-[#54705F] font-mono-num">
                  {cd.selectedFileLabel(photoName)}
                </p>
              )}

              {errors.photo && (
                <p className="text-xs text-[#DC2626] flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{cd.errors[errors.photo]}</span>
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Submit Actions */}
        <div className="pt-4 border-t border-[#E9F2EB] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs text-[#54705F]">
            {speechSupported ? cd.voiceSupportedHint : cd.voiceUnsupportedHint}
          </p>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#14532D] text-white text-sm sm:text-base font-semibold hover:bg-[#166534] transition-colors cursor-pointer disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#14532D]"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>{cd.savingBtn}</span>
              </>
            ) : (
              <>
                <span>{cd.submitBtn}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
