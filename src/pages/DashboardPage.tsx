import { useState } from 'react';
import {
  ArrowRight,
  Edit3,
  MapPin,
  Package,
  TrendingUp,
  Truck,
  Users,
  Check,
} from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { SampleDataBanner } from '../components/SampleDataBanner';
import { TRANSLATIONS } from '../i18n/translations';
import { formatInr, VEHICLE_RATES } from '../services/marketEngine';
import {
  AppPage,
  CropSubmission,
  FarmerProfile,
  LanguageCode,
  MarketEvaluation,
  VehicleType,
} from '../types/vilaipath';

interface DashboardPageProps {
  farmer: FarmerProfile;
  onUpdateFarmer: (next: FarmerProfile) => void;
  activeCrop: CropSubmission;
  evaluations: MarketEvaluation[];
  vehicleType: VehicleType;
  onVehicleChange: (v: VehicleType) => void;
  onNavigate: (page: AppPage) => void;
  language: LanguageCode;
}

export function DashboardPage({
  farmer,
  onUpdateFarmer,
  activeCrop,
  evaluations,
  vehicleType,
  onVehicleChange,
  onNavigate,
  language,
}: DashboardPageProps) {
  const [editingProfile, setEditingProfile] = useState(false);
  const [draftName, setDraftName] = useState(farmer.name);
  const [draftVillage, setDraftVillage] = useState(farmer.village);
  const [draftDistrict, setDraftDistrict] = useState(farmer.district);

  const t = TRANSLATIONS[language].pages;

  const topMarket = evaluations[0];
  const prices = evaluations.map((e) => e.samplePricePerKg);
  const highestPrice = Math.max(...prices);
  const lowestPrice = Math.min(...prices);
  const avgPrice = prices.reduce((a, b) => a + b, 0) / Math.max(1, prices.length);

  const totalSampleBuyers = evaluations.reduce(
    (sum, item) => sum + item.market.activeSampleBuyers,
    0
  );
  const highDemandCount = evaluations.filter(
    (e) => e.market.demandLevel === 'High'
  ).length;

  const minTransport = Math.min(...evaluations.map((e) => e.totalLogisticsInr));
  const maxTransport = Math.max(...evaluations.map((e) => e.totalLogisticsInr));

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftName.trim() || !draftVillage.trim()) return;
    onUpdateFarmer({
      ...farmer,
      name: draftName.trim(),
      village: draftVillage.trim(),
      district: draftDistrict.trim() || farmer.district,
    });
    setEditingProfile(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#15803D]">
            Farmer Workspace · Sample Decision View
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#122319] tracking-tight">
            {t.dashboardTitle}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('crop-details')}
            className="px-4 py-2 rounded-lg border border-[#BBD6C2] bg-white text-sm font-semibold text-[#14532D] hover:bg-[#ECF5EE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Edit Crop Details
          </button>
          <button
            type="button"
            onClick={() => onNavigate('comparison')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#14532D] text-white text-sm font-semibold hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Compare Markets</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <SampleDataBanner language={language} />

      {/* Top Grid: Farmer Profile + Active Crop Information */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Farmer Profile Section */}
        <section className="lg:col-span-5 bg-white border border-[#D8E7DC] rounded-2xl p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl overflow-hidden border border-[#CBE0D0] shrink-0">
                <SafeImage
                  src={farmer.avatarUrl}
                  alt={`Portrait of ${farmer.name}`}
                  className="w-full h-full object-cover"
                  fallbackTitle={farmer.name}
                />
              </div>
              <div>
                <p className="text-xs text-[#54705F]">Farmer Profile (Sample)</p>
                <h2 className="font-display text-xl font-semibold text-[#122319]">
                  {farmer.name}
                </h2>
                <p className="text-sm text-[#466151] flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                  <span>
                    {farmer.village}, {farmer.district}
                  </span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setEditingProfile((prev) => !prev)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#14532D] hover:underline cursor-pointer shrink-0"
            >
              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{editingProfile ? 'Cancel' : 'Edit'}</span>
            </button>
          </div>

          {editingProfile ? (
            <form onSubmit={handleSaveProfile} className="mt-5 pt-4 border-t border-[#E9F2EB] space-y-3">
              <div>
                <label htmlFor="farmer-name" className="block text-xs font-medium text-[#375242] mb-1">
                  Farmer Name
                </label>
                <input
                  id="farmer-name"
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#CBE0D0] rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="farmer-village" className="block text-xs font-medium text-[#375242] mb-1">
                    Village
                  </label>
                  <input
                    id="farmer-village"
                    type="text"
                    value={draftVillage}
                    onChange={(e) => setDraftVillage(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#CBE0D0] rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="farmer-district" className="block text-xs font-medium text-[#375242] mb-1">
                    District
                  </label>
                  <input
                    id="farmer-district"
                    type="text"
                    value={draftDistrict}
                    onChange={(e) => setDraftDistrict(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#CBE0D0] rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
                    required
                  />
                </div>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#14532D] text-white text-xs font-semibold hover:bg-[#166534] cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Save Profile</span>
              </button>
            </form>
          ) : (
            <dl className="mt-5 pt-4 border-t border-[#E9F2EB] grid grid-cols-3 gap-3 text-sm">
              <div>
                <dt className="text-xs text-[#54705F]">State</dt>
                <dd className="font-medium text-[#122319] mt-0.5">{farmer.state}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#54705F]">Farm Area</dt>
                <dd className="font-medium text-[#122319] font-mono-num mt-0.5">
                  {farmer.farmSizeAcres} Acres
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#54705F]">Contact</dt>
                <dd className="font-medium text-[#122319] font-mono-num mt-0.5">
                  {farmer.phoneMasked}
                </dd>
              </div>
            </dl>
          )}
        </section>

        {/* Active Crop Information */}
        <section className="lg:col-span-7 bg-white border border-[#D8E7DC] rounded-2xl p-6 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row gap-5">
            <div className="w-full sm:w-44 h-36 rounded-xl overflow-hidden border border-[#CBE0D0] shrink-0">
              <SafeImage
                src={activeCrop.photoUrl}
                alt={`Uploaded harvest preview of ${activeCrop.cropName}`}
                className="w-full h-full object-cover"
                fallbackTitle={activeCrop.cropName}
              />
            </div>

            <div className="flex-1 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs text-[#54705F] flex items-center gap-1">
                    <Package className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                    <span>Harvested Crop Entry</span>
                  </p>
                  <h2 className="font-display text-xl font-semibold text-[#122319] mt-0.5">
                    {activeCrop.cropName}
                    {activeCrop.variety ? ` · ${activeCrop.variety}` : ''}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('crop-details')}
                  className="text-xs font-semibold text-[#14532D] hover:underline cursor-pointer"
                >
                  Change Crop / Photo →
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2 border-t border-[#E9F2EB]">
                <div>
                  <p className="text-xs text-[#54705F]">Quantity</p>
                  <p className="text-base font-semibold text-[#122319] font-mono-num mt-0.5">
                    {activeCrop.quantity.toLocaleString('en-IN')}{' '}
                    {activeCrop.unit === 'quintal' ? 'Quintals' : 'kg'}
                  </p>
                  <p className="text-xs text-[#54705F] font-mono-num">
                    ({activeCrop.quantityKg.toLocaleString('en-IN')} kg total)
                  </p>
                </div>

                <div>
                  <p className="text-xs text-[#54705F]">Dispatch Origin</p>
                  <p className="text-base font-semibold text-[#122319] mt-0.5">
                    {activeCrop.farmerLocation}
                  </p>
                  <p className="text-xs text-[#54705F]">Harvest: {activeCrop.harvestDate}</p>
                </div>

                <div className="col-span-2 sm:col-span-1">
                  <p className="text-xs text-[#54705F]">Top Net Estimate (Sample)</p>
                  <p className="text-base font-bold text-[#14532D] font-mono-num mt-0.5">
                    {topMarket ? formatInr(topMarket.estimatedNetInr) : '—'}
                  </p>
                  <p className="text-xs text-[#54705F]">After haulage costs</p>
                </div>
              </div>

              {activeCrop.notes && (
                <p className="text-xs text-[#466151] bg-[#F6FAF7] border border-[#E4EFE7] rounded-lg px-3 py-2">
                  Note: {activeCrop.notes}
                </p>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Overview Row: Market Price Overview, Buyer Demand, Transport Cost Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Market Price Overview */}
        <section className="bg-white border border-[#D8E7DC] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#122319]">
              Market Price Overview
            </h2>
            <TrendingUp className="w-5 h-5 text-[#15803D]" aria-hidden="true" />
          </div>
          <p className="text-xs text-[#54705F]">
            Sample / Demo rates for {activeCrop.cropName} across {evaluations.length} markets
          </p>

          <dl className="space-y-3 pt-2 border-t border-[#E9F2EB]">
            <div className="flex items-baseline justify-between">
              <dt className="text-sm text-[#466151]">Highest Sample Rate</dt>
              <dd className="text-base font-bold text-[#14532D] font-mono-num">
                ₹{highestPrice.toFixed(2)} / kg
              </dd>
            </div>
            <div className="flex items-baseline justify-between">
              <dt className="text-sm text-[#466151]">Average Sample Rate</dt>
              <dd className="text-sm font-semibold text-[#122319] font-mono-num">
                ₹{avgPrice.toFixed(2)} / kg
              </dd>
            </div>
            <div className="flex items-baseline justify-between">
              <dt className="text-sm text-[#466151]">Lowest Sample Rate</dt>
              <dd className="text-sm font-medium text-[#54705F] font-mono-num">
                ₹{lowestPrice.toFixed(2)} / kg
              </dd>
            </div>
          </dl>
        </section>

        {/* Buyer Demand Information */}
        <section className="bg-white border border-[#D8E7DC] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#122319]">
              Buyer Demand Overview
            </h2>
            <Users className="w-5 h-5 text-[#15803D]" aria-hidden="true" />
          </div>
          <p className="text-xs text-[#54705F]">
            Sample buyer absorption indicators (not live mandi telemetry)
          </p>

          <dl className="space-y-3 pt-2 border-t border-[#E9F2EB]">
            <div className="flex items-baseline justify-between">
              <dt className="text-sm text-[#466151]">High Demand Markets</dt>
              <dd className="text-base font-bold text-[#14532D] font-mono-num">
                {highDemandCount} of {evaluations.length}
              </dd>
            </div>
            <div className="flex items-baseline justify-between">
              <dt className="text-sm text-[#466151]">Active Sample Buyers</dt>
              <dd className="text-sm font-semibold text-[#122319] font-mono-num">
                {totalSampleBuyers} buyers total
              </dd>
            </div>
            <div className="flex items-baseline justify-between">
              <dt className="text-sm text-[#466151]">Top Demand Market</dt>
              <dd className="text-sm font-medium text-[#122319] text-right truncate max-w-[160px]">
                {topMarket?.market.name.replace(' (Sample)', '')}
              </dd>
            </div>
          </dl>
        </section>

        {/* Transportation Cost Overview */}
        <section className="bg-white border border-[#D8E7DC] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#122319]">
              Transportation Cost Overview
            </h2>
            <Truck className="w-5 h-5 text-[#B45309]" aria-hidden="true" />
          </div>

          <div>
            <label htmlFor="dash-vehicle" className="block text-xs text-[#54705F] mb-1">
              Selected Transport Vehicle
            </label>
            <select
              id="dash-vehicle"
              value={vehicleType}
              onChange={(e) => onVehicleChange(e.target.value as VehicleType)}
              className="w-full px-3 py-2 text-sm bg-[#F6FAF7] border border-[#CBE0D0] rounded-lg text-[#122319] font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D] cursor-pointer"
            >
              {(Object.keys(VEHICLE_RATES) as VehicleType[]).map((key) => (
                <option key={key} value={key}>
                  {VEHICLE_RATES[key].label} (₹{VEHICLE_RATES[key].ratePerKmInr}/km)
                </option>
              ))}
            </select>
          </div>

          <dl className="space-y-2 pt-2 border-t border-[#E9F2EB]">
            <div className="flex items-baseline justify-between">
              <dt className="text-sm text-[#466151]">Estimated Logistics Range</dt>
              <dd className="text-sm font-bold text-[#B45309] font-mono-num">
                {formatInr(minTransport)} – {formatInr(maxTransport)}
              </dd>
            </div>
            <p className="text-xs text-[#54705F]">
              Includes distance freight + sample loading &amp; toll allowances.
            </p>
          </dl>
        </section>
      </div>

      {/* Recommended Markets Summary */}
      <section className="bg-white border border-[#D8E7DC] rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#122319]">
              Top Recommended Markets (Sample Evaluation)
            </h2>
            <p className="text-sm text-[#466151]">
              Ranked by estimated net payout after transportation expenses, buyer demand, and haul distance.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('recommendation')}
            className="text-sm font-semibold text-[#14532D] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Full Recommendation Breakdown →
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {evaluations.slice(0, 3).map((item, idx) => (
            <div
              key={item.market.id}
              className={`rounded-xl p-5 border flex flex-col justify-between ${
                idx === 0
                  ? 'bg-[#F6FAF7] border-[#86EFAC]'
                  : 'bg-white border-[#D8E7DC]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#15803D] font-semibold">
                  <span>
                    0{idx + 1}. {item.recommendationTag}
                  </span>
                  <span className="font-mono-num text-[#54705F]">{item.distanceKm} km</span>
                </div>
                <h3 className="mt-1.5 font-display text-lg font-semibold text-[#122319]">
                  {item.market.name}
                </h3>
                <p className="text-xs text-[#54705F] mt-0.5">
                  {item.market.marketType} · {item.market.demandLevel} Demand ({item.market.activeSampleBuyers} buyers)
                </p>

                <dl className="mt-4 pt-3 border-t border-[#E2EFE5] space-y-2 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-[#466151]">Sample Price</dt>
                    <dd className="font-mono-num font-medium text-[#122319]">
                      ₹{item.samplePricePerKg.toFixed(2)}/kg
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#466151]">Gross Value</dt>
                    <dd className="font-mono-num text-[#122319]">
                      {formatInr(item.grossValueInr)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#466151]">Est. Transport &amp; Loading</dt>
                    <dd className="font-mono-num text-[#B45309]">
                      −{formatInr(item.totalLogisticsInr)}
                    </dd>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-[#E2EFE5]">
                    <dt className="font-semibold text-[#122319]">Net After Transport</dt>
                    <dd className="font-mono-num font-bold text-[#14532D] text-base">
                      {formatInr(item.estimatedNetInr)}
                    </dd>
                  </div>
                </dl>
              </div>

              <p className="mt-4 text-xs text-[#3E5949] leading-relaxed">
                {item.reasons[0]}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
