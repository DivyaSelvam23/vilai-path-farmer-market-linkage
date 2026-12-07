import { useMemo, useState } from 'react';
import {
  Printer,
  UserPlus,
  Volume2,
  Database,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { SampleDataBanner } from '../components/SampleDataBanner';
import {
  FARMER_LOCATIONS,
  SAMPLE_IMAGES,
  SUPPORTED_CROPS,
} from '../data/sampleMarkets';
import { TRANSLATIONS } from '../i18n/translations';
import { FUTURE_FLASK_ENDPOINTS, saveFacilitatorEntryDemo } from '../services/apiContract';
import { evaluateMarkets, formatInr } from '../services/marketEngine';
import {
  CropSubmission,
  FacilitatorSessionEntry,
  LanguageCode,
} from '../types/vilaipath';

interface FacilitatorPortalPageProps {
  logs: FacilitatorSessionEntry[];
  onAddLog: (entry: FacilitatorSessionEntry) => void;
  language: LanguageCode;
}

export function FacilitatorPortalPage({
  logs,
  onAddLog,
  language,
}: FacilitatorPortalPageProps) {
  const [farmerName, setFarmerName] = useState('');
  const [village, setVillage] = useState<string>(FARMER_LOCATIONS[0]);
  const [cropName, setCropName] = useState<string>(SUPPORTED_CROPS[0]);
  const [quantityKgStr, setQuantityKgStr] = useState('1500');
  const [formError, setFormError] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  const t = TRANSLATIONS[language];

  const previewEvaluation = useMemo(() => {
    const qty = Math.max(1, Number(quantityKgStr) || 1000);
    const virtualCrop: CropSubmission = {
      id: 'facilitator-preview',
      cropName,
      variety: '',
      quantity: qty,
      unit: 'kg',
      quantityKg: qty,
      farmerLocation: village,
      harvestDate: new Date().toISOString().slice(0, 10),
      photoUrl: '',
      photoName: '',
    };
    return evaluateMarkets(virtualCrop, 'mini-truck')[0];
  }, [cropName, quantityKgStr, village]);

  const handleLogAssistance = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(quantityKgStr);

    if (!farmerName.trim()) {
      setFormError('Please enter the assisted farmer name.');
      return;
    }
    if (!qty || Number.isNaN(qty) || qty <= 0) {
      setFormError('Please enter a valid harvest weight in kg.');
      return;
    }

    setFormError(null);
    const entry: FacilitatorSessionEntry = {
      id: `fac-${Date.now()}`,
      farmerName: farmerName.trim(),
      village,
      cropName,
      quantityKg: qty,
      recommendedMarket: previewEvaluation.market.name,
      estimatedNetInr: previewEvaluation.estimatedNetInr,
      assistedAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    await saveFacilitatorEntryDemo(entry);
    onAddLog(entry);
    setSavedToast(
      `Recorded session lookup for ${entry.farmerName} (${entry.cropName}, ${entry.quantityKg} kg).`
    );
    setFarmerName('');
  };

  const handleReadSlip = () => {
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
    const text = `Village Facilitator summary for ${
      farmerName.trim() || 'farmer'
    } in ${village}. For ${quantityKgStr} kilograms of ${cropName}, the top sample recommendation is ${previewEvaluation.market.name.replace(
      ' (Sample)',
      ''
    )}, at ${previewEvaluation.samplePricePerKg} rupees per kilogram, giving an estimated net amount of ${
      previewEvaluation.estimatedNetInr
    } rupees after transport.`;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 no-print">
        <div>
          <p className="text-xs font-medium text-[#15803D]">
            Access Method 03 · Village Facilitator Desk
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#122319] tracking-tight">
            {t.pages.facilitatorTitle}
          </h1>
          <p className="mt-1 text-sm text-[#466151] max-w-2xl">
            Built for village coordinators, FPO assistants, and agriculture helpdesks assisting farmers who prefer in-person guidance.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#BBD6C2] bg-white text-sm font-semibold text-[#14532D] hover:bg-[#ECF5EE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Printer className="w-4 h-4" aria-hidden="true" />
          <span>Print Farmer Slip</span>
        </button>
      </div>

      <SampleDataBanner language={language} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Assisted Lookup Form */}
        <section className="lg:col-span-6 bg-white border border-[#D8E7DC] rounded-2xl p-6 space-y-5 no-print">
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-[#14532D]" aria-hidden="true" />
            <h2 className="font-display text-xl font-semibold text-[#122319]">
              Assist a Farmer Lookup
            </h2>
          </div>

          {formError && (
            <p className="text-xs text-[#DC2626] flex items-center gap-1.5 bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{formError}</span>
            </p>
          )}

          {savedToast && (
            <p className="text-xs text-[#14532D] flex items-center gap-1.5 bg-[#ECF5EE] border border-[#86EFAC] rounded-lg px-3 py-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{savedToast}</span>
            </p>
          )}

          <form onSubmit={handleLogAssistance} className="space-y-4">
            <div>
              <label htmlFor="fac-farmer-name" className="block text-xs font-semibold text-[#375242] mb-1">
                Farmer Name *
              </label>
              <input
                id="fac-farmer-name"
                type="text"
                value={farmerName}
                onChange={(e) => setFarmerName(e.target.value)}
                placeholder="e.g., Arumugam S."
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBE0D0] rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="fac-village" className="block text-xs font-semibold text-[#375242] mb-1">
                  Village / Taluk
                </label>
                <select
                  id="fac-village"
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBE0D0] rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
                >
                  {FARMER_LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="fac-crop" className="block text-xs font-semibold text-[#375242] mb-1">
                  Crop
                </label>
                <select
                  id="fac-crop"
                  value={cropName}
                  onChange={(e) => setCropName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBE0D0] rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
                >
                  {SUPPORTED_CROPS.map((crop) => (
                    <option key={crop} value={crop}>
                      {crop}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="fac-qty" className="block text-xs font-semibold text-[#375242] mb-1">
                Quantity (kg) *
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
              className="w-full py-2.5 px-4 rounded-lg bg-[#14532D] text-white text-sm font-semibold hover:bg-[#166534] transition-colors cursor-pointer"
            >
              Save Farmer Consultation to Session Log
            </button>
          </form>
        </section>

        {/* Right: Printable Farmer Slip + Desk Visual */}
        <section className="lg:col-span-6 space-y-5">
          <div className="bg-[#F6FAF7] border border-[#86EFAC] rounded-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#15803D]">
                  Printable Farmer Guidance Slip (Sample Data)
                </p>
                <h2 className="font-display text-xl font-bold text-[#122319] mt-0.5">
                  {previewEvaluation.market.name}
                </h2>
                <p className="text-xs text-[#466151]">
                  Origin: {village} · Crop: {cropName} ({Number(quantityKgStr) || 0} kg)
                </p>
              </div>

              <button
                type="button"
                onClick={handleReadSlip}
                className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#CBE0D0] text-xs font-semibold text-[#14532D] hover:bg-[#ECF5EE] cursor-pointer shrink-0"
              >
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Read Aloud</span>
              </button>
            </div>

            {speechNotice && (
              <p className="text-xs text-[#92400E]">{speechNotice}</p>
            )}

            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-[#DCEAE0] text-sm">
              <div>
                <dt className="text-xs text-[#54705F]">Sample Price</dt>
                <dd className="font-mono-num font-semibold text-[#122319] mt-0.5">
                  ₹{previewEvaluation.samplePricePerKg.toFixed(2)}/kg
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#54705F]">Distance</dt>
                <dd className="font-mono-num font-semibold text-[#122319] mt-0.5">
                  {previewEvaluation.distanceKm} km
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#54705F]">Est. Transport</dt>
                <dd className="font-mono-num font-semibold text-[#B45309] mt-0.5">
                  −{formatInr(previewEvaluation.totalLogisticsInr)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#14532D] font-semibold">Est. Net Return</dt>
                <dd className="font-mono-num font-bold text-[#14532D] text-base mt-0.5">
                  {formatInr(previewEvaluation.estimatedNetInr)}
                </dd>
              </div>
            </dl>

            <p className="text-xs text-[#375242] leading-relaxed">
              {previewEvaluation.reasons[0]} {previewEvaluation.reasons[1]}
            </p>
          </div>

          <div className="bg-white border border-[#D8E7DC] rounded-2xl overflow-hidden grid grid-cols-1 sm:grid-cols-12 no-print">
            <div className="sm:col-span-5 h-44 sm:h-auto">
              <SafeImage
                src={SAMPLE_IMAGES.facilitatorDesk}
                alt="Village facilitator demonstrating VilaiPath market comparison to a farmer"
                className="w-full h-full object-cover"
                fallbackTitle="Village Desk"
              />
            </div>
            <div className="sm:col-span-7 p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#14532D]">
                <Database className="w-4 h-4" aria-hidden="true" />
                <span>Future Python Flask + MySQL Readiness</span>
              </div>
              <p className="text-xs text-[#466151] leading-relaxed">
                This portal currently saves assistance records in browser session memory. Its service layer maps cleanly to planned Flask endpoints and MySQL tables:
              </p>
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
            <h2 className="font-display text-lg font-semibold text-[#122319]">
              Assisted Farmer Lookup Log (Browser Session Demo)
            </h2>
            <p className="text-xs text-[#54705F]">
              Sample and session-recorded consultations — resets on page refresh until connected to MySQL.
            </p>
          </div>
          <span className="font-mono-num text-xs font-semibold text-[#14532D]">
            {logs.length} entries
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#F6FAF7] border-b border-[#E2EFE5] text-xs font-semibold text-[#375242]">
                <th className="py-3 px-4">Time</th>
                <th className="py-3 px-4">Farmer Name</th>
                <th className="py-3 px-4">Village</th>
                <th className="py-3 px-4">Crop &amp; Qty</th>
                <th className="py-3 px-4">Recommended Market (Sample)</th>
                <th className="py-3 px-4 text-right">Est. Net Return</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9F2EB]">
              {logs.map((row) => (
                <tr key={row.id} className="hover:bg-[#F6FAF7]">
                  <td className="py-3 px-4 font-mono-num text-xs text-[#54705F]">
                    {row.assistedAt}
                  </td>
                  <td className="py-3 px-4 font-medium text-[#122319]">
                    {row.farmerName}
                  </td>
                  <td className="py-3 px-4 text-[#466151]">{row.village}</td>
                  <td className="py-3 px-4 font-mono-num text-[#122319]">
                    {row.cropName} · {row.quantityKg.toLocaleString('en-IN')} kg
                  </td>
                  <td className="py-3 px-4 text-[#375242]">
                    {row.recommendedMarket}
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
