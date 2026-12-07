import { useMemo, useState } from 'react';
import {
  ArrowRight,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Truck,
} from 'lucide-react';
import { SampleDataBanner } from '../components/SampleDataBanner';
import { TRANSLATIONS } from '../i18n/translations';
import { formatInr, VEHICLE_RATES } from '../services/marketEngine';
import {
  AppPage,
  CropSubmission,
  DemandLevel,
  LanguageCode,
  MarketEvaluation,
  VehicleType,
} from '../types/vilaipath';

interface MarketComparisonPageProps {
  activeCrop: CropSubmission;
  evaluations: MarketEvaluation[];
  vehicleType: VehicleType;
  onVehicleChange: (v: VehicleType) => void;
  customRatePerKm: string;
  onCustomRateChange: (val: string) => void;
  onNavigate: (page: AppPage) => void;
  language: LanguageCode;
}

type SortKey = 'net-desc' | 'price-desc' | 'transport-asc' | 'distance-asc';

export function MarketComparisonPage({
  activeCrop,
  evaluations,
  vehicleType,
  onVehicleChange,
  customRatePerKm,
  onCustomRateChange,
  onNavigate,
  language,
}: MarketComparisonPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [demandFilter, setDemandFilter] = useState<'All' | DemandLevel>('All');
  const [maxDistance, setMaxDistance] = useState<'all' | '50' | '150'>('all');
  const [sortBy, setSortBy] = useState<SortKey>('net-desc');

  const t = TRANSLATIONS[language].pages;

  const filteredEvaluations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = evaluations.filter((item) => {
      const matchesSearch =
        !q ||
        item.market.name.toLowerCase().includes(q) ||
        item.market.district.toLowerCase().includes(q) ||
        item.market.marketType.toLowerCase().includes(q);

      const matchesDemand =
        demandFilter === 'All' || item.market.demandLevel === demandFilter;

      const matchesDistance =
        maxDistance === 'all' || item.distanceKm <= Number(maxDistance);

      return matchesSearch && matchesDemand && matchesDistance;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === 'net-desc') return b.estimatedNetInr - a.estimatedNetInr;
      if (sortBy === 'price-desc') return b.samplePricePerKg - a.samplePricePerKg;
      if (sortBy === 'transport-asc') return a.totalLogisticsInr - b.totalLogisticsInr;
      return a.distanceKm - b.distanceKm;
    });
    return sorted;
  }, [evaluations, searchQuery, demandFilter, maxDistance, sortBy]);

  const maxGross = Math.max(...filteredEvaluations.map((e) => e.grossValueInr), 1);
  const maxRate = Math.max(...filteredEvaluations.map((e) => e.samplePricePerKg), 1);

  const resetFilters = () => {
    setSearchQuery('');
    setDemandFilter('All');
    setMaxDistance('all');
    setSortBy('net-desc');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#15803D]">
            Step 02 · Sample Price, Demand &amp; Logistics Breakdown
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#122319] tracking-tight">
            {t.comparisonTitle}
          </h1>
          <p className="mt-1 text-sm text-[#466151]">
            Comparing {activeCrop.cropName} ({activeCrop.quantity}{' '}
            {activeCrop.unit === 'quintal' ? 'Quintals' : 'kg'} · {activeCrop.quantityKg.toLocaleString('en-IN')} kg) dispatched from{' '}
            <span className="font-semibold text-[#122319]">{activeCrop.farmerLocation}</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate('crop-details')}
            className="px-4 py-2 rounded-lg border border-[#BBD6C2] bg-white text-sm font-semibold text-[#14532D] hover:bg-[#ECF5EE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Change Crop / Qty
          </button>
          <button
            type="button"
            onClick={() => onNavigate('recommendation')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#14532D] text-white text-sm font-semibold hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>See Recommendations</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <SampleDataBanner language={language} />

      {/* Transport Assumptions Bar */}
      <section className="bg-[#F6FAF7] border border-[#D8E7DC] rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Truck className="w-4 h-4 text-[#14532D]" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-[#122319]">
            Transportation Cost Parameters (Adjustable Estimate)
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label htmlFor="comp-vehicle" className="block text-xs font-medium text-[#375242] mb-1">
              Vehicle Option
            </label>
            <select
              id="comp-vehicle"
              value={vehicleType}
              onChange={(e) => onVehicleChange(e.target.value as VehicleType)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#CBE0D0] rounded-lg text-[#122319] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
            >
              {(Object.keys(VEHICLE_RATES) as VehicleType[]).map((key) => (
                <option key={key} value={key}>
                  {VEHICLE_RATES[key].label} — ₹{VEHICLE_RATES[key].ratePerKmInr}/km
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="custom-km-rate" className="block text-xs font-medium text-[#375242] mb-1">
              Optional Custom Freight Rate (₹/km)
            </label>
            <input
              id="custom-km-rate"
              type="number"
              min="10"
              max="150"
              value={customRatePerKm}
              onChange={(e) => onCustomRateChange(e.target.value)}
              placeholder={`Default ₹${VEHICLE_RATES[vehicleType].ratePerKmInr}/km`}
              className="w-full px-3 py-2 text-sm font-mono-num bg-white border border-[#CBE0D0] rounded-lg text-[#122319] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
            />
          </div>

          <div className="flex items-end">
            <p className="text-xs text-[#466151] leading-relaxed">
              {VEHICLE_RATES[vehicleType].description}. Net payout = Gross Sample Value − (Distance × Rate + Loading/Toll allowance).
            </p>
          </div>
        </div>
      </section>

      {/* Search & Filter Toolbar */}
      <section className="bg-white border border-[#D8E7DC] rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#122319]">
            <SlidersHorizontal className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
            <span>Search &amp; Filter Sample Markets</span>
          </div>
          <span className="text-xs text-[#54705F] font-mono-num">
            Showing {filteredEvaluations.length} of {evaluations.length} markets
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative">
            <Search
              className="w-4 h-4 text-[#54705F] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search market name, district, or type..."
              aria-label="Search markets"
              className="w-full pl-9 pr-3 py-2 text-sm border border-[#CBE0D0] rounded-lg text-[#122319] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
            />
          </div>

          <div className="md:col-span-4 flex items-center gap-1 p-1 bg-[#F6FAF7] border border-[#DCEAE0] rounded-lg overflow-x-auto">
            {(['All', 'High', 'Steady', 'Moderate'] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setDemandFilter(level)}
                className={`flex-1 px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  demandFilter === level
                    ? 'bg-[#14532D] text-white'
                    : 'text-[#375242] hover:text-[#14532D]'
                }`}
              >
                {level === 'All' ? 'All Demand' : level}
              </button>
            ))}
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by maximum distance"
              value={maxDistance}
              onChange={(e) => setMaxDistance(e.target.value as 'all' | '50' | '150')}
              className="w-full px-3 py-2 text-sm bg-white border border-[#CBE0D0] rounded-lg text-[#122319] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
            >
              <option value="all">Any Distance</option>
              <option value="50">Within 50 km</option>
              <option value="150">Within 150 km</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Sort markets"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#CBE0D0] rounded-lg text-[#122319] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
            >
              <option value="net-desc">Highest Net Return</option>
              <option value="price-desc">Highest Sample Price</option>
              <option value="transport-asc">Lowest Transport Cost</option>
              <option value="distance-asc">Shortest Distance</option>
            </select>
          </div>
        </div>
      </section>

      {filteredEvaluations.length === 0 ? (
        <div className="bg-white border border-[#D8E7DC] rounded-2xl p-10 text-center space-y-3">
          <p className="font-display text-lg font-semibold text-[#122319]">
            No sample markets match your active filters
          </p>
          <p className="text-sm text-[#466151]">
            Try expanding the distance limit or clearing your search query.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#14532D] text-white text-sm font-semibold hover:bg-[#166534] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Reset Filters</span>
          </button>
        </div>
      ) : (
        <>
          {/* Visual Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Chart 1: Net Estimated Return vs Transport Cost */}
            <section className="bg-white border border-[#D8E7DC] rounded-2xl p-6 space-y-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#122319]">
                  Net Amount vs. Transport Cost (Sample Chart)
                </h2>
                <p className="text-xs text-[#54705F] mt-0.5">
                  Each bar shows Estimated Net Return (Dark Green) plus Transport &amp; Loading Expense (Amber) equalling Gross Value.
                </p>
              </div>

              <div className="space-y-3.5 pt-2">
                {filteredEvaluations.map((item) => {
                  const netWidthPct = Math.max(4, (item.estimatedNetInr / maxGross) * 100);
                  const transportWidthPct = Math.max(
                    2,
                    (item.totalLogisticsInr / maxGross) * 100
                  );
                  return (
                    <div key={item.market.id} className="space-y-1">
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="font-medium text-[#122319] truncate">
                          {item.market.name.replace(' (Sample)', '')}
                        </span>
                        <span className="font-mono-num font-semibold text-[#14532D] shrink-0">
                          Net {formatInr(item.estimatedNetInr)}
                        </span>
                      </div>
                      <div className="w-full h-5 bg-[#F2F7F3] rounded-md overflow-hidden flex border border-[#E2EFE5]">
                        <div
                          style={{ width: `${netWidthPct}%` }}
                          className="bg-[#14532D] h-full transition-all duration-300"
                          title={`Net Return: ${formatInr(item.estimatedNetInr)}`}
                        />
                        <div
                          style={{ width: `${transportWidthPct}%` }}
                          className="bg-[#D97706] h-full transition-all duration-300"
                          title={`Logistics Cost: ${formatInr(item.totalLogisticsInr)}`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-2 text-xs text-[#466151] border-t border-[#E9F2EB]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-[#14532D]" aria-hidden="true" />
                  Estimated Net After Transport
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-[#D97706]" aria-hidden="true" />
                  Estimated Transport &amp; Loading
                </span>
              </div>
            </section>

            {/* Chart 2: Sample Price per kg Comparison */}
            <section className="bg-white border border-[#D8E7DC] rounded-2xl p-6 space-y-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#122319]">
                  Sample Crop Price Comparison (₹/kg)
                </h2>
                <p className="text-xs text-[#54705F] mt-0.5">
                  Higher quoted price does not always yield the highest net return when distance is high.
                </p>
              </div>

              <div className="space-y-3.5 pt-2">
                {filteredEvaluations.map((item) => {
                  const pct = Math.max(8, (item.samplePricePerKg / maxRate) * 100);
                  return (
                    <div key={item.market.id} className="space-y-1">
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="font-medium text-[#122319] truncate">
                          {item.market.district} · {item.distanceKm} km
                        </span>
                        <span className="font-mono-num font-semibold text-[#122319] shrink-0">
                          ₹{item.samplePricePerKg.toFixed(2)}/kg
                        </span>
                      </div>
                      <div className="w-full h-5 bg-[#F2F7F3] rounded-md overflow-hidden border border-[#E2EFE5]">
                        <div
                          style={{ width: `${pct}%` }}
                          className="bg-[#15803D] h-full transition-all duration-300"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 text-xs text-[#54705F] border-t border-[#E9F2EB]">
                Rates shown are static sample/demo reference numbers for {activeCrop.cropName}.
              </div>
            </section>
          </div>

          {/* Comparison Table (Desktop) */}
          <section className="hidden lg:block bg-white border border-[#D8E7DC] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F6FAF7] border-b border-[#D8E7DC] text-xs font-semibold text-[#375242]">
                    <th className="py-3.5 px-4">Market Name (Sample)</th>
                    <th className="py-3.5 px-3 text-right">Distance</th>
                    <th className="py-3.5 px-3 text-right">Sample Price</th>
                    <th className="py-3.5 px-3">Buyer Demand</th>
                    <th className="py-3.5 px-3 text-right">Gross Value</th>
                    <th className="py-3.5 px-3 text-right">Est. Transport</th>
                    <th className="py-3.5 px-4 text-right">Est. Net After Expenses</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E9F2EB] text-sm">
                  {filteredEvaluations.map((item, idx) => (
                    <tr
                      key={item.market.id}
                      className={`hover:bg-[#F6FAF7] transition-colors ${
                        idx === 0 && sortBy === 'net-desc' ? 'bg-[#F6FAF7]/70' : ''
                      }`}
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#122319]">
                          {item.market.name}
                        </div>
                        <div className="text-xs text-[#54705F]">
                          {item.market.district} · {item.market.marketType}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono-num text-[#375242]">
                        {item.distanceKm} km
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono-num">
                        <div className="font-semibold text-[#122319]">
                          ₹{item.samplePricePerKg.toFixed(2)}/kg
                        </div>
                        <div className="text-xs text-[#54705F]">
                          ₹{item.samplePricePerQuintal.toLocaleString('en-IN')}/qtl
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <div
                          className={`font-medium ${
                            item.market.demandLevel === 'High'
                              ? 'text-[#14532D]'
                              : item.market.demandLevel === 'Steady'
                                ? 'text-[#375242]'
                                : 'text-[#B45309]'
                          }`}
                        >
                          {item.market.demandLevel} Demand
                        </div>
                        <div className="text-xs text-[#54705F] font-mono-num">
                          {item.market.activeSampleBuyers} sample buyers
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono-num text-[#122319]">
                        {formatInr(item.grossValueInr)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono-num text-[#B45309]">
                        −{formatInr(item.totalLogisticsInr)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-num">
                        <div className="font-bold text-[#14532D] text-base">
                          {formatInr(item.estimatedNetInr)}
                        </div>
                        <div className="text-xs text-[#54705F]">
                          ₹{item.netPerKgInr.toFixed(2)}/kg net
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Responsive Cards (Mobile / Tablet) */}
          <section className="lg:hidden space-y-4">
            {filteredEvaluations.map((item) => (
              <div
                key={item.market.id}
                className="bg-white border border-[#D8E7DC] rounded-2xl p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#122319]">
                      {item.market.name}
                    </h3>
                    <p className="text-xs text-[#54705F]">
                      {item.market.district} · {item.market.marketType} · {item.distanceKm} km
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#14532D] whitespace-nowrap">
                    {item.market.demandLevel} Demand
                  </span>
                </div>

                <dl className="grid grid-cols-2 gap-3 pt-3 border-t border-[#E9F2EB] text-sm">
                  <div>
                    <dt className="text-xs text-[#54705F]">Sample Price</dt>
                    <dd className="font-mono-num font-semibold text-[#122319]">
                      ₹{item.samplePricePerKg.toFixed(2)}/kg
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#54705F]">Gross Value</dt>
                    <dd className="font-mono-num text-[#122319]">
                      {formatInr(item.grossValueInr)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#54705F]">Est. Transport</dt>
                    <dd className="font-mono-num text-[#B45309]">
                      −{formatInr(item.totalLogisticsInr)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#54705F]">Net After Expenses</dt>
                    <dd className="font-mono-num font-bold text-[#14532D]">
                      {formatInr(item.estimatedNetInr)}
                    </dd>
                  </div>
                </dl>
              </div>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
