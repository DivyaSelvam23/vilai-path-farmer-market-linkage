import { useRef, useState } from 'react';
import {
  CheckCircle2,
  ImagePlus,
  Mic,
  MicOff,
  Trash2,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { SampleDataBanner } from '../components/SampleDataBanner';
import {
  CROP_SAMPLE_PRESETS,
  FARMER_LOCATIONS,
  SUPPORTED_CROPS,
} from '../data/sampleMarkets';
import { TRANSLATIONS } from '../i18n/translations';
import { toKg } from '../services/marketEngine';
import {
  AppPage,
  CropSubmission,
  LanguageCode,
  QuantityUnit,
} from '../types/vilaipath';

interface CropDetailsPageProps {
  activeCrop: CropSubmission;
  onSaveCrop: (crop: CropSubmission) => void;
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

export function CropDetailsPage({
  activeCrop,
  onSaveCrop,
  onNavigate,
  language,
}: CropDetailsPageProps) {
  const isPresetCrop = (SUPPORTED_CROPS as readonly string[]).includes(
    activeCrop.cropName
  );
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

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [savedBanner, setSavedBanner] = useState(false);

  const [listeningField, setListeningField] = useState<'crop' | 'location' | 'notes' | null>(null);
  const [voiceMessage, setVoiceMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);

  const t = TRANSLATIONS[language];
  const speechSupported = Boolean(getSpeechRecognitionConstructor());

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrors((prev) => ({
        ...prev,
        photo: 'Please select a valid image file (JPG, PNG, or WebP).',
      }));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({
        ...prev,
        photo: 'Image file must be smaller than 5 MB.',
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
    setSavedBanner(false);
  };

  const startVoiceInput = (field: 'crop' | 'location' | 'notes') => {
    const SpeechCtor = getSpeechRecognitionConstructor();
    if (!SpeechCtor) {
      setVoiceMessage(
        'Voice input is not supported in this browser. Please type using the keyboard.'
      );
      return;
    }

    if (listeningField === field && recognitionRef.current) {
      recognitionRef.current.stop();
      setListeningField(null);
      return;
    }

    try {
      const recognition = new SpeechCtor();
      const langMap: Record<LanguageCode, string> = {
        en: 'en-IN',
        ta: 'ta-IN',
        hi: 'hi-IN',
        te: 'te-IN',
        kn: 'kn-IN',
      };
      recognition.lang = langMap[language];
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (!transcript) return;

        if (field === 'crop') {
          const matched = SUPPORTED_CROPS.find(
            (c) => c.toLowerCase() === transcript.toLowerCase()
          );
          if (matched) {
            setCropSelection(matched);
            setCustomCropName('');
          } else {
            setCropSelection('Other');
            setCustomCropName(transcript);
          }
          setVoiceMessage(`Captured crop via voice: "${transcript}"`);
        } else if (field === 'location') {
          const matchedLoc = FARMER_LOCATIONS.find(
            (loc) => loc.toLowerCase() === transcript.toLowerCase()
          );
          if (matchedLoc) {
            setLocationSelection(matchedLoc);
            setCustomLocation('');
          } else {
            setLocationSelection('Other');
            setCustomLocation(transcript);
          }
          setVoiceMessage(`Captured location via voice: "${transcript}"`);
        } else {
          setNotes((prev) => (prev ? `${prev} ${transcript}` : transcript));
          setVoiceMessage(`Added voice note: "${transcript}"`);
        }
      };

      recognition.onerror = () => {
        setListeningField(null);
        setVoiceMessage(
          'Could not capture voice audio. Check microphone permission or enter text directly.'
        );
      };

      recognition.onend = () => {
        setListeningField(null);
      };

      recognitionRef.current = recognition;
      setVoiceMessage(null);
      setListeningField(field);
      recognition.start();
    } catch {
      setListeningField(null);
      setVoiceMessage(
        'Microphone voice recognition could not start in this browser context.'
      );
    }
  };

  const validateAndSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    const resolvedCrop =
      cropSelection === 'Other' ? customCropName.trim() : cropSelection;
    if (!resolvedCrop) {
      nextErrors.cropName = 'Please select or enter your harvested crop name.';
    }

    const parsedQty = Number(quantityStr);
    if (!quantityStr.trim() || Number.isNaN(parsedQty) || parsedQty <= 0) {
      nextErrors.quantity = 'Enter a valid harvest quantity greater than 0.';
    } else if (unit === 'kg' && parsedQty > 100000) {
      nextErrors.quantity = 'Quantity in kg should not exceed 100,000 kg.';
    } else if (unit === 'quintal' && parsedQty > 1000) {
      nextErrors.quantity = 'Quantity in quintals should not exceed 1,000 quintals.';
    }

    const resolvedLocation =
      locationSelection === 'Other' ? customLocation.trim() : locationSelection;
    if (!resolvedLocation) {
      nextErrors.farmerLocation = 'Please select or type your village or district.';
    }

    if (!harvestDate) {
      nextErrors.harvestDate = 'Please choose your harvest date.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setSavedBanner(false);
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

    onSaveCrop(submission);
    setSavedBanner(true);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <p className="text-xs font-medium text-[#15803D]">
          Step 01 · Harvest Input &amp; Photo Preview
        </p>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#122319] tracking-tight">
          {t.pages.cropDetailsTitle}
        </h1>
        <p className="mt-1 text-sm text-[#466151]">
          Enter your harvested crop details to calculate transport expenses and compare sample market returns.
        </p>
      </div>

      <SampleDataBanner language={language} />

      {/* Quick Sample Presets */}
      <div className="bg-[#F6FAF7] border border-[#D8E7DC] rounded-xl p-4">
        <p className="text-xs font-semibold text-[#14532D] mb-2.5">
          Quick Demo Presets (Click to Pre-fill Sample Harvest)
        </p>
        <div className="flex flex-wrap gap-2.5">
          {CROP_SAMPLE_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => handleApplyPreset(preset)}
              className="px-3.5 py-2 rounded-lg bg-white border border-[#CBE0D0] text-xs sm:text-sm font-medium text-[#122319] hover:border-[#14532D] hover:bg-[#ECF5EE] transition-colors cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {voiceMessage && (
        <div className="bg-[#ECF5EE] border border-[#CBE0D0] rounded-xl px-4 py-3 text-sm text-[#14532D]">
          {voiceMessage}
        </div>
      )}

      {savedBanner && (
        <div
          role="status"
          className="bg-[#ECF5EE] border border-[#86EFAC] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-[#15803D] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[#122319]">
                Harvest details updated for comparison!
              </p>
              <p className="text-xs text-[#375242] mt-0.5">
                All transport estimates and market recommendations now reflect your updated crop quantity and location.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('comparison')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#14532D] text-white text-xs sm:text-sm font-semibold hover:bg-[#166534] cursor-pointer"
            >
              <span>Compare Markets</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('recommendation')}
              className="px-4 py-2 rounded-lg bg-white border border-[#BBD6C2] text-xs sm:text-sm font-semibold text-[#14532D] hover:bg-[#F6FAF7] cursor-pointer"
            >
              View Recommendation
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
                Crop Name *
              </label>
              <button
                type="button"
                onClick={() => startVoiceInput('crop')}
                className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-md border cursor-pointer transition-colors ${
                  listeningField === 'crop'
                    ? 'bg-[#14532D] text-white border-[#14532D]'
                    : 'bg-[#F6FAF7] text-[#14532D] border-[#CBE0D0] hover:bg-[#ECF5EE]'
                }`}
                title={
                  speechSupported
                    ? 'Speak crop name'
                    : 'Voice input not supported in this browser'
                }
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
                setSavedBanner(false);
              }}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBE0D0] rounded-lg text-[#122319] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
            >
              {SUPPORTED_CROPS.map((crop) => (
                <option key={crop} value={crop}>
                  {crop}
                </option>
              ))}
              <option value="Other">Other Crop (Enter Manually)</option>
            </select>

            {cropSelection === 'Other' && (
              <input
                type="text"
                value={customCropName}
                onChange={(e) => setCustomCropName(e.target.value)}
                placeholder="Type crop name (e.g., Green Chilli, Sesame)"
                aria-label="Custom crop name"
                className="mt-2.5 w-full px-3.5 py-2.5 text-sm border border-[#CBE0D0] rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
              />
            )}

            {errors.cropName && (
              <p className="mt-1.5 text-xs text-[#DC2626] flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.cropName}</span>
              </p>
            )}
          </div>

          {/* Variety / Grade */}
          <div>
            <label htmlFor="crop-variety" className="block text-sm font-semibold text-[#122319] mb-1.5">
              Variety / Grade (Optional)
            </label>
            <input
              id="crop-variety"
              type="text"
              value={variety}
              onChange={(e) => setVariety(e.target.value)}
              placeholder="e.g., ADT-45, Ponni, Country Tomato"
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBE0D0] rounded-lg text-[#122319] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
            />
          </div>

          {/* Quantity + Unit */}
          <div>
            <label htmlFor="crop-qty" className="block text-sm font-semibold text-[#122319] mb-1.5">
              Harvested Quantity *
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
                  setSavedBanner(false);
                }}
                placeholder="e.g., 25"
                className="flex-1 px-3.5 py-2.5 text-sm font-mono-num border border-[#CBE0D0] rounded-lg text-[#122319] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
              />
              <select
                aria-label="Quantity unit"
                value={unit}
                onChange={(e) => setUnit(e.target.value as QuantityUnit)}
                className="w-32 px-3 py-2.5 text-sm font-medium bg-[#F6FAF7] border border-[#CBE0D0] rounded-lg text-[#122319] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
              >
                <option value="quintal">Quintals (100 kg)</option>
                <option value="kg">Kilograms (kg)</option>
              </select>
            </div>
            {Number(quantityStr) > 0 && (
              <p className="mt-1 text-xs text-[#54705F] font-mono-num">
                Equivalent weight: {toKg(Number(quantityStr), unit).toLocaleString('en-IN')} kg
              </p>
            )}
            {errors.quantity && (
              <p className="mt-1.5 text-xs text-[#DC2626] flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.quantity}</span>
              </p>
            )}
          </div>

          {/* Farmer Location + Voice Input */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="farmer-loc" className="text-sm font-semibold text-[#122319]">
                Farmer Location (Village / District) *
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
                setSavedBanner(false);
              }}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBE0D0] rounded-lg text-[#122319] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
            >
              {FARMER_LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
              <option value="Other">Other Village / Town</option>
            </select>

            {locationSelection === 'Other' && (
              <input
                type="text"
                value={customLocation}
                onChange={(e) => setCustomLocation(e.target.value)}
                placeholder="Enter your village or taluk name"
                aria-label="Custom village or location"
                className="mt-2.5 w-full px-3.5 py-2.5 text-sm border border-[#CBE0D0] rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
              />
            )}

            {errors.farmerLocation && (
              <p className="mt-1.5 text-xs text-[#DC2626] flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.farmerLocation}</span>
              </p>
            )}
          </div>

          {/* Harvest Date */}
          <div>
            <label htmlFor="harvest-date" className="block text-sm font-semibold text-[#122319] mb-1.5">
              Harvest Date *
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
                <span>{errors.harvestDate}</span>
              </p>
            )}
          </div>

          {/* Quality / Moisture Notes + Voice */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="crop-notes" className="text-sm font-semibold text-[#122319]">
                Quality / Packing Notes (Optional)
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
                <span>{listeningField === 'notes' ? t.common.listeningNow : 'Voice Note'}</span>
              </button>
            </div>
            <input
              id="crop-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Packed in 50 kg jute bags, dry and cleaned"
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBE0D0] rounded-lg text-[#122319] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
            />
          </div>
        </div>

        {/* Crop Photo Upload with Live Image Preview */}
        <div className="pt-4 border-t border-[#E9F2EB]">
          <label className="block text-sm font-semibold text-[#122319] mb-2">
            Crop Photo Upload &amp; Preview
          </label>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            <div className="md:col-span-5 h-48 rounded-xl overflow-hidden border border-[#CBE0D0] bg-[#F6FAF7]">
              {photoUrl ? (
                <SafeImage
                  src={photoUrl}
                  alt="Uploaded crop harvest preview"
                  className="w-full h-full object-cover"
                  fallbackTitle="Crop Photo Preview"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-[#54705F] p-4 text-center">
                  <ImagePlus className="w-8 h-8 mb-2 text-[#15803D]" aria-hidden="true" />
                  <p className="text-xs">No photo selected yet</p>
                </div>
              )}
            </div>

            <div className="md:col-span-7 space-y-3">
              <p className="text-sm text-[#466151] leading-relaxed">
                Upload a clear photo of your harvested crop (stored locally in your browser preview for inspection; no cloud upload required).
              </p>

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
                  <span>{photoUrl ? 'Replace Crop Photo' : 'Upload Crop Photo'}</span>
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
                    <span>Clear Photo</span>
                  </button>
                )}
              </div>

              {photoName && (
                <p className="text-xs text-[#54705F] font-mono-num">
                  Selected file: {photoName}
                </p>
              )}

              {errors.photo && (
                <p className="text-xs text-[#DC2626] flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{errors.photo}</span>
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Submit Actions */}
        <div className="pt-4 border-t border-[#E9F2EB] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs text-[#54705F]">
            {speechSupported
              ? 'Voice input is supported in this browser via Web Speech API.'
              : 'Voice input buttons stay ready; your current browser may require keyboard entry.'}
          </p>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#14532D] text-white text-sm sm:text-base font-semibold hover:bg-[#166534] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#14532D]"
          >
            <span>Calculate Market Comparisons</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </form>
    </div>
  );
}
