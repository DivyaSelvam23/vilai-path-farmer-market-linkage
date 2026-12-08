import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Loader2,
  RotateCcw,
  Search,
  SlidersHorizontal,
  RefreshCw,
  Calendar,
  Truck,
} from 'lucide-react';
import { SampleDataBanner } from '../components/SampleDataBanner';
import {
  formatDateForLocale,
  formatNumberForLocale,
  localizeApiNotice,
  localizeCropName,
  localizeDemandLevel,
  localizeLocationName,
  localizeMarketDataSource,
  localizeMarketDistrict,
  localizeMarketName,
  localizeMarketType,
  localizeUnitLabel,
  localizeVehicle,
} from '../i18n/formatters';
import { TRANSLATIONS } from '../i18n/translations';
import { estimateTransportApi } from '../services/apiContract';
import { formatInr, VEHICLE_RATES } from '../services/marketEngine';
import {
  AgmarknetCatalogResponse,
  AgmarknetDailyPoint,
  AgmarknetRecord,
  AgmarknetStatus,
  AgmarknetTrendSummary,
  AppPage,
  CropSubmission,
  DemandLevel,
  LanguageCode,
  MarketEvaluation,
  MarketFilterParams,
  TransportEstimateResult,
  VehicleType,
} from '../types/vilaipath';

interface MarketComparisonPageProps {
  activeCrop: CropSubmission;
  evaluations: MarketEvaluation[];
  isLoadingMarkets: boolean;
  backendConnected: boolean;
  isDemoData?: boolean;
  dataMode?: 'LIVE' | 'SAMPLE_FALLBACK' | 'UNAVAILABLE';
  dataSourceLabel?: string;
  agmarknetStatus?: AgmarknetStatus;
  marketApiNotice: string | null;
  agmarknetCatalog?: AgmarknetCatalogResponse | null;
  marketFilters?: MarketFilterParams;
  onMarketFiltersChange?: (next: MarketFilterParams) => void;
  historyData?: {
    total: number;
    records: AgmarknetRecord[];
    dailySeries: AgmarknetDailyPoint[];
    trendSummary: AgmarknetTrendSummary;
  };
  onSyncAgmarknet?: () => void;
  isSyncingCatalog?: boolean;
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
  isLoadingMarkets,
  backendConnected,
  isDemoData = true,
  dataMode,
  dataSourceLabel,
  agmarknetStatus,
  marketApiNotice,
  agmarknetCatalog,
  marketFilters,
  onMarketFiltersChange,
  historyData,
  onSyncAgmarknet,
  isSyncingCatalog = false,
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
  const [transportPreview, setTransportPreview] = useState<TransportEstimateResult | null>(null);

  const bundle = TRANSLATIONS[language];
  const mc = bundle.comparison;
  const c = bundle.common;
  const lm = bundle.liveMarket;
  const pages = bundle.pages;

  const localizedCrop = localizeCropName(activeCrop.cropName, language);
  const localizedOrigin = localizeLocationName(activeCrop.farmerLocation, language);
  const localizedNotice = localizeApiNotice(marketApiNotice, language);

  const activeFilters: MarketFilterParams = marketFilters || {
    state: 'Tamil Nadu',
    limit: 25,
    offset: 0,
  };
  const availableStates = Array.from(
    new Set(['Tamil Nadu', ...(agmarknetCatalog?.states || [])])
  );
  const availableVarieties = Array.from(
    new Set([
      ...(agmarknetCatalog?.varietiesByCommodity[activeCrop.cropName] || []),
      ...evaluations.map((e) => e.market.variety).filter((v): v is string => Boolean(v)),
    ])
  );
  const selectedStateKey =
    activeFilters.state && activeFilters.state !== 'All' ? activeFilters.state : '';
  const availableDistricts = selectedStateKey
    ? agmarknetCatalog?.districtsByState[selectedStateKey] || []
    : Array.from(
        new Set(Object.values(agmarknetCatalog?.districtsByState || {}).flat())
      );
  const availableMarkets = (agmarknetCatalog?.markets || []).filter((m) => {
    if (selectedStateKey && m.state !== selectedStateKey) return false;
    if (activeFilters.district && m.district !== activeFilters.district) return false;
    return true;
  });

  const updateFilter = (patch: Partial<MarketFilterParams>) => {
    if (!onMarketFiltersChange) return;
    onMarketFiltersChange({
      ...activeFilters,
      ...patch,
      offset: patch.offset !== undefined ? patch.offset : 0,
    });
  };

  const topEval = evaluations[0];
  useEffect(() => {
    if (!topEval) return;
    let cancelled = false;
    const rateNum = Number(customRatePerKm);
    estimateTransportApi({
      distanceKm: topEval.distanceKm,
      quantityKg: activeCrop.quantityKg,
      vehicleType,
      baseLoadingFeeInr: topEval.market.baseLoadingFeeInr,
      customRatePerKm: rateNum > 0 ? rateNum : undefined,
      grossValueInr: topEval.grossValueInr,
    }).then((res) => {
      if (!cancelled) {
        setTransportPreview(res.estimate);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [topEval, activeCrop.quantityKg, vehicleType, customRatePerKm]);

  const filteredEvaluations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = evaluations.filter((item) => {
      const localName = localizeMarketName(item.market, language).toLowerCase();
      const localDistrict = localizeMarketDistrict(item.market, language).toLowerCase();
      const localType = localizeMarketType(item.market.marketType, language).toLowerCase();
      const matchesSearch =
        !q ||
        item.market.name.toLowerCase().includes(q) ||
        item.market.district.toLowerCase().includes(q) ||
        item.market.marketType.toLowerCase().includes(q) ||
        localName.includes(q) ||
        localDistrict.includes(q) ||
        localType.includes(q);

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
  }, [evaluations, searchQuery, demandFilter, maxDistance, sortBy, language]);

  const maxGross = Math.max(...filteredEvaluations.map((e) => e.grossValueInr), 1);
  const maxRate = Math.max(...filteredEvaluations.map((e) => e.samplePricePerKg), 1);

  const resetFilters = () => {
    setSearchQuery('');
    setDemandFilter('All');
    setMaxDistance('all');
    setSortBy('net-desc');
  };

  const selectedVehicleInfo = localizeVehicle(vehicleType, language);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#15803D]">
            {backendConnected
              ? isDemoData
                ? mc.stepBackendSample
                : mc.stepBackendLive
              : mc.stepOffline}
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#122319] tracking-tight">
            {pages.comparisonTitle}
          </h1>
          <p className="mt-1 text-sm text-[#466151]">
            {mc.subtitle(
              localizedCrop,
              formatNumberForLocale(activeCrop.quantity, language),
              localizeUnitLabel(activeCrop.unit, language, activeCrop.quantity !== 1),
              formatNumberForLocale(activeCrop.quantityKg, language),
              localizedOrigin
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isLoadingMarkets && (
            <span className="inline-flex items-center gap-1.5 text-xs text-[#466151]">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#14532D]" aria-hidden="true" />
              <span>{mc.calculating}</span>
            </span>
          )}
          <button
            type="button"
            onClick={() => onNavigate('crop-details')}
            className="px-4 py-2 rounded-lg border border-[#BBD6C2] bg-white text-sm font-semibold text-[#14532D] hover:bg-[#ECF5EE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {mc.changeCropQtyBtn}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('recommendation')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#14532D] text-white text-sm font-semibold hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{mc.seeRecommendationsBtn}</span>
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

      {/* AGMARKNET Official Filters, Date Range & Sync */}
      <section className="bg-white border border-[#D8E7DC] rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#122319]">
            <Calendar className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
            <span>{lm.filtersHeading}</span>
          </div>
          {backendConnected && onSyncAgmarknet && (
            <button
              type="button"
              onClick={onSyncAgmarknet}
              disabled={isSyncingCatalog}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#BBD6C2] bg-[#F6FAF7] text-xs font-semibold text-[#14532D] hover:bg-[#ECF5EE] cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isSyncingCatalog ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{isSyncingCatalog ? lm.syncingBtn : lm.syncLiveBtn}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div>
            <label htmlFor="ag-state" className="block text-[11px] font-medium text-[#54705F] mb-1">
              {lm.stateFilterLabel}
            </label>
            <select
              id="ag-state"
              value={activeFilters.state ?? 'Tamil Nadu'}
              onChange={(e) =>
                updateFilter({
                  state: e.target.value,
                  district: undefined,
                  market: undefined,
                })
              }
              className="w-full px-2.5 py-2 text-xs bg-white border border-[#CBE0D0] rounded-lg text-[#122319]"
            >
              <option value="All">{lm.allStatesOption}</option>
              {availableStates.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ag-variety" className="block text-[11px] font-medium text-[#54705F] mb-1">
              {lm.varietyFilterLabel}
            </label>
            <select
              id="ag-variety"
              value={activeFilters.variety || ''}
              onChange={(e) =>
                updateFilter({ variety: e.target.value || undefined })
              }
              className="w-full px-2.5 py-2 text-xs bg-white border border-[#CBE0D0] rounded-lg text-[#122319]"
            >
              <option value="">{lm.allVarietiesOption}</option>
              {availableVarieties.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ag-district" className="block text-[11px] font-medium text-[#54705F] mb-1">
              {lm.districtFilterLabel}
            </label>
            <select
              id="ag-district"
              value={activeFilters.district || ''}
              onChange={(e) =>
                updateFilter({
                  district: e.target.value || undefined,
                  market: undefined,
                })
              }
              className="w-full px-2.5 py-2 text-xs bg-white border border-[#CBE0D0] rounded-lg text-[#122319]"
            >
              <option value="">{lm.allDistrictsOption}</option>
              {availableDistricts.map((dist) => (
                <option key={dist} value={dist}>
                  {dist}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ag-market" className="block text-[11px] font-medium text-[#54705F] mb-1">
              {lm.marketFilterLabel}
            </label>
            <select
              id="ag-market"
              value={activeFilters.market || ''}
              onChange={(e) =>
                updateFilter({ market: e.target.value || undefined })
              }
              className="w-full px-2.5 py-2 text-xs bg-white border border-[#CBE0D0] rounded-lg text-[#122319]"
            >
              <option value="">{lm.allMarketsOption}</option>
              {availableMarkets.map((mkt) => (
                <option key={`${mkt.state}-${mkt.marketName}`} value={mkt.marketName}>
                  {mkt.marketName} ({mkt.district})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ag-date-from" className="block text-[11px] font-medium text-[#54705F] mb-1">
              {lm.dateFromLabel}
            </label>
            <input
              id="ag-date-from"
              type="date"
              value={activeFilters.dateFrom || ''}
              onChange={(e) => updateFilter({ dateFrom: e.target.value || undefined })}
              className="w-full px-2.5 py-2 text-xs font-mono-num bg-white border border-[#CBE0D0] rounded-lg text-[#122319]"
            />
          </div>

          <div>
            <label htmlFor="ag-date-to" className="block text-[11px] font-medium text-[#54705F] mb-1">
              {lm.dateToLabel}
            </label>
            <input
              id="ag-date-to"
              type="date"
              value={activeFilters.dateTo || ''}
              onChange={(e) => updateFilter({ dateTo: e.target.value || undefined })}
              className="w-full px-2.5 py-2 text-xs font-mono-num bg-white border border-[#CBE0D0] rounded-lg text-[#122319]"
            />
          </div>
        </div>
      </section>

      {/* Transport Assumptions Bar */}
      <section className="bg-[#F6FAF7] border border-[#D8E7DC] rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Truck className="w-4 h-4 text-[#14532D]" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-[#122319]">
            {mc.transportBarTitle}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label htmlFor="comp-vehicle" className="block text-xs font-medium text-[#375242] mb-1">
              {mc.vehicleOptionLabel}
            </label>
            <select
              id="comp-vehicle"
              value={vehicleType}
              onChange={(e) => onVehicleChange(e.target.value as VehicleType)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#CBE0D0] rounded-lg text-[#122319] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
            >
              {(Object.keys(VEHICLE_RATES) as VehicleType[]).map((key) => (
                <option key={key} value={key}>
                  {localizeVehicle(key, language).label} — ₹{VEHICLE_RATES[key].ratePerKmInr}/
                  {c.kmUnit}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="custom-km-rate" className="block text-xs font-medium text-[#375242] mb-1">
              {mc.customRateLabel}
            </label>
            <input
              id="custom-km-rate"
              type="number"
              min="10"
              max="150"
              value={customRatePerKm}
              onChange={(e) => onCustomRateChange(e.target.value)}
              placeholder={mc.customRatePlaceholder(VEHICLE_RATES[vehicleType].ratePerKmInr)}
              className="w-full px-3 py-2 text-sm font-mono-num bg-white border border-[#CBE0D0] rounded-lg text-[#122319] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
            />
          </div>

          <div className="flex items-end">
            <p className="text-xs text-[#466151] leading-relaxed">
              {selectedVehicleInfo.description}.{' '}
              {transportPreview
                ? mc.haulageBreakdown(
                    transportPreview.distanceKm,
                    transportPreview.ratePerKmInr,
                    c.tripsLabel(transportPreview.loadTrips),
                    formatInr(transportPreview.totalLogisticsInr)
                  )
                : mc.defaultFormulaNote}
            </p>
          </div>
        </div>
      </section>

      {/* Search & Filter Toolbar */}
      <section className="bg-white border border-[#D8E7DC] rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#122319]">
            <SlidersHorizontal className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
            <span>{mc.searchFilterTitle}</span>
          </div>
          <span className="text-xs text-[#54705F] font-mono-num">
            {mc.showingMarketsCount(filteredEvaluations.length, evaluations.length)}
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
              placeholder={mc.searchPlaceholder}
              aria-label={mc.searchAria}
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
                {level === 'All' ? mc.allDemandBtn : localizeDemandLevel(level, language)}
              </button>
            ))}
          </div>

          <div className="md:col-span-2">
            <select
              aria-label={mc.filterDistanceAria}
              value={maxDistance}
              onChange={(e) => setMaxDistance(e.target.value as 'all' | '50' | '150')}
              className="w-full px-3 py-2 text-sm bg-white border border-[#CBE0D0] rounded-lg text-[#122319] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
            >
              <option value="all">{mc.anyDistance}</option>
              <option value="50">{mc.within50km}</option>
              <option value="150">{mc.within150km}</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label={mc.sortMarketsAria}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#CBE0D0] rounded-lg text-[#122319] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
            >
              <option value="net-desc">{mc.sortNetDesc}</option>
              <option value="price-desc">{mc.sortPriceDesc}</option>
              <option value="transport-asc">{mc.sortTransportAsc}</option>
              <option value="distance-asc">{mc.sortDistanceAsc}</option>
            </select>
          </div>
        </div>
      </section>

      {filteredEvaluations.length === 0 ? (
        <div className="bg-white border border-[#D8E7DC] rounded-2xl p-10 text-center space-y-3">
          <p className="font-display text-lg font-semibold text-[#122319]">
            {mc.noMarketsTitle}
          </p>
          <p className="text-sm text-[#466151]">{mc.noMarketsDesc}</p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#14532D] text-white text-sm font-semibold hover:bg-[#166534] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>{mc.resetFiltersBtn}</span>
          </button>
        </div>
      ) : (
        <>
          {/* Historical Daily Price Trend (AGMARKNET Stored Dates) */}
          <section className="bg-white border border-[#D8E7DC] rounded-2xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#122319]">
                  {lm.historyTitle}
                </h2>
                <p className="text-xs text-[#54705F] mt-0.5">{lm.historySubtitle}</p>
              </div>
              <div className="flex items-center gap-3 text-xs font-mono-num">
                <span className="text-[#14532D] font-semibold">
                  {lm.historyDaysCount(historyData?.trendSummary.daysAvailable || 0)}
                </span>
                {historyData && historyData.trendSummary.changePct !== null && (
                  <span
                    className={`font-semibold ${
                      historyData.trendSummary.changePct >= 0
                        ? 'text-[#15803D]'
                        : 'text-[#B45309]'
                    }`}
                  >
                    {lm.historyChangeLabel}:{' '}
                    {historyData.trendSummary.changePct >= 0 ? '+' : ''}
                    {historyData.trendSummary.changePct}%
                  </span>
                )}
              </div>
            </div>

            {!historyData || historyData.dailySeries.length === 0 ? (
              <p className="text-xs text-[#54705F] bg-[#F6FAF7] border border-[#E2EFE5] rounded-xl px-4 py-3">
                {lm.historyEmpty}
              </p>
            ) : (
              <div className="space-y-2.5">
                {(() => {
                  const series = historyData.dailySeries.slice(-10);
                  const maxSeriesPrice = Math.max(
                    ...series.map((pt) => pt.maxModalPricePerKgInr),
                    1
                  );
                  return series.map((pt) => {
                    const widthPct = Math.max(
                      6,
                      (pt.avgModalPricePerKgInr / maxSeriesPrice) * 100
                    );
                    return (
                      <div key={pt.date} className="space-y-1">
                        <div className="flex items-baseline justify-between text-xs gap-2">
                          <span className="font-mono-num font-medium text-[#122319]">
                            {formatDateForLocale(pt.date, language)} · {pt.marketCount}{' '}
                            {lm.marketFilterLabel.toLowerCase()}
                          </span>
                          <span className="font-mono-num text-[#375242]">
                            ₹{pt.avgModalPricePerKgInr.toFixed(2)}
                            {c.perKg} (₹{pt.minModalPricePerKgInr.toFixed(2)}–₹
                            {pt.maxModalPricePerKgInr.toFixed(2)})
                          </span>
                        </div>
                        <div className="w-full h-3.5 bg-[#F2F7F3] rounded overflow-hidden border border-[#E2EFE5]">
                          <div
                            style={{ width: `${widthPct}%` }}
                            className="h-full bg-[#15803D]"
                          />
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            )}
          </section>

          {/* Visual Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Chart 1: Net Estimated Return vs Transport Cost */}
            <section className="bg-white border border-[#D8E7DC] rounded-2xl p-6 space-y-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#122319]">
                  {mc.chart1Title}
                </h2>
                <p className="text-xs text-[#54705F] mt-0.5">{mc.chart1Desc}</p>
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
                          {localizeMarketName(item.market, language, true)}
                          {item.market.variety ? ` (${item.market.variety})` : ''}
                        </span>
                        <span className="font-mono-num font-semibold text-[#14532D] shrink-0">
                          {c.netPrefix} {formatInr(item.estimatedNetInr)}
                        </span>
                      </div>
                      <div className="w-full h-5 bg-[#F2F7F3] rounded-md overflow-hidden flex border border-[#E2EFE5]">
                        <div
                          style={{ width: `${netWidthPct}%` }}
                          className="bg-[#14532D] h-full transition-all duration-300"
                          title={mc.chart1NetTooltip(formatInr(item.estimatedNetInr))}
                        />
                        <div
                          style={{ width: `${transportWidthPct}%` }}
                          className="bg-[#D97706] h-full transition-all duration-300"
                          title={mc.chart1LogisticsTooltip(formatInr(item.totalLogisticsInr))}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-2 text-xs text-[#466151] border-t border-[#E9F2EB]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-[#14532D]" aria-hidden="true" />
                  {mc.chart1LegendNet}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-[#D97706]" aria-hidden="true" />
                  {mc.chart1LegendTransport}
                </span>
              </div>
            </section>

            {/* Chart 2: Modal Price per kg Comparison */}
            <section className="bg-white border border-[#D8E7DC] rounded-2xl p-6 space-y-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#122319]">
                  {mc.chart2Title}
                </h2>
                <p className="text-xs text-[#54705F] mt-0.5">{mc.chart2Desc}</p>
              </div>

              <div className="space-y-3.5 pt-2">
                {filteredEvaluations.map((item) => {
                  const pct = Math.max(8, (item.samplePricePerKg / maxRate) * 100);
                  return (
                    <div key={item.market.id} className="space-y-1">
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="font-medium text-[#122319] truncate">
                          {localizeMarketDistrict(item.market, language)} · {item.distanceKm}{' '}
                          {c.kmUnit}
                          {item.market.variety ? ` · ${item.market.variety}` : ''}
                        </span>
                        <span className="font-mono-num font-semibold text-[#122319] shrink-0">
                          ₹{item.samplePricePerKg.toFixed(2)}
                          {c.perKg}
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
                {mc.chart2Footer(localizedCrop)} · {lm.notGuaranteedNote}
              </div>
            </section>
          </div>

          {/* Comparison Table (Desktop) */}
          <section className="hidden lg:block bg-white border border-[#D8E7DC] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F6FAF7] border-b border-[#D8E7DC] text-xs font-semibold text-[#375242]">
                    <th className="py-3.5 px-4">{mc.tableMarket}</th>
                    <th className="py-3.5 px-3 text-right">{mc.tableDistance}</th>
                    <th className="py-3.5 px-3 text-right">{mc.tablePrice}</th>
                    <th className="py-3.5 px-3">{mc.tableDemand}</th>
                    <th className="py-3.5 px-3 text-right">{mc.tableGross}</th>
                    <th className="py-3.5 px-3 text-right">{mc.tableTransport}</th>
                    <th className="py-3.5 px-4 text-right">{mc.tableNet}</th>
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
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#122319]">
                            {localizeMarketName(item.market, language)}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                              item.market.isSampleData === false
                                ? 'bg-[#14532D] text-white'
                                : 'bg-[#FFFBEB] text-[#92400E] border border-[#FCD34D]'
                            }`}
                          >
                            {item.market.isSampleData === false
                              ? lm.liveBadge
                              : lm.sampleBadge}
                          </span>
                        </div>
                        <div className="text-xs text-[#54705F]">
                          {localizeMarketDistrict(item.market, language)}
                          {item.market.state ? `, ${item.market.state}` : ''} ·{' '}
                          {localizeMarketType(item.market.marketType, language)}
                          {item.market.variety ? ` · ${lm.varietyLabel}: ${item.market.variety}` : ''}
                        </div>
                        <div className="text-[11px] font-medium text-[#15803D] mt-0.5">
                          {localizeMarketDataSource(item.market, language)}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono-num text-[#375242]">
                        <div>
                          {item.distanceKm} {c.kmUnit}
                        </div>
                        {item.distanceEstimated && (
                          <div className="text-[10px] text-[#54705F]">
                            {lm.distanceEstimatedTag}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono-num">
                        <div className="font-semibold text-[#122319]">
                          ₹{item.samplePricePerKg.toFixed(2)}
                          {c.perKg}
                        </div>
                        <div className="text-xs text-[#54705F]">
                          ₹{formatNumberForLocale(item.samplePricePerQuintal, language)}
                          {c.perQtl} ·{' '}
                          {item.market.isSampleData === false
                            ? c.officialBadge
                            : c.sampleBadge}
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <div
                          className={`font-medium ${
                            item.market.demandLevel === 'High'
                              ? 'text-[#14532D]'
                              : item.market.demandLevel === 'Steady'
                                ? 'text-[#375242]'
                                : item.market.demandLevel === 'Unavailable'
                                  ? 'text-[#54705F]'
                                  : 'text-[#B45309]'
                          }`}
                        >
                          {item.market.demandVerified === false
                            ? localizeDemandLevel('Unavailable', language)
                            : mc.demandLabel(
                                localizeDemandLevel(item.market.demandLevel, language)
                              )}
                        </div>
                        {item.market.demandVerified !== false &&
                          item.market.activeSampleBuyers !== null && (
                            <div className="text-xs text-[#54705F] font-mono-num">
                              {c.sampleBuyersDemoLabel(item.market.activeSampleBuyers)}
                            </div>
                          )}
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
                          ₹{item.netPerKgInr.toFixed(2)}
                          {c.perKg} {mc.netPerKgSuffix}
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
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-base font-semibold text-[#122319]">
                        {localizeMarketName(item.market, language)}
                      </h3>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                          item.market.isSampleData === false
                            ? 'bg-[#14532D] text-white'
                            : 'bg-[#FFFBEB] text-[#92400E] border border-[#FCD34D]'
                        }`}
                      >
                        {item.market.isSampleData === false
                          ? lm.liveBadge
                          : lm.sampleBadge}
                      </span>
                    </div>
                    <p className="text-xs text-[#54705F]">
                      {localizeMarketDistrict(item.market, language)} ·{' '}
                      {localizeMarketType(item.market.marketType, language)} ·{' '}
                      {item.distanceKm} {c.kmUnit}
                      {item.market.variety ? ` · ${item.market.variety}` : ''}
                    </p>
                    <p className="text-[11px] font-medium text-[#15803D] mt-0.5">
                      {localizeMarketDataSource(item.market, language)}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#14532D] whitespace-nowrap">
                    {mc.mobileDemandTag(
                      localizeDemandLevel(item.market.demandLevel, language)
                    )}
                  </span>
                </div>

                <dl className="grid grid-cols-2 gap-3 pt-3 border-t border-[#E9F2EB] text-sm">
                  <div>
                    <dt className="text-xs text-[#54705F]">
                      {item.market.isSampleData === false
                        ? mc.mobilePriceLive
                        : mc.mobilePriceSample}
                    </dt>
                    <dd className="font-mono-num font-semibold text-[#122319]">
                      ₹{item.samplePricePerKg.toFixed(2)}
                      {c.perKg}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#54705F]">{mc.mobileGross}</dt>
                    <dd className="font-mono-num text-[#122319]">
                      {formatInr(item.grossValueInr)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#54705F]">{mc.mobileTransport}</dt>
                    <dd className="font-mono-num text-[#B45309]">
                      −{formatInr(item.totalLogisticsInr)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#54705F]">{mc.mobileNet}</dt>
                    <dd className="font-mono-num font-bold text-[#14532D]">
                      {formatInr(item.estimatedNetInr)}
                    </dd>
                  </div>
                </dl>
              </div>
            ))}
          </section>

          {/* Backend Pagination Controls */}
          {backendConnected && onMarketFiltersChange && (
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F6FAF7] border border-[#D8E7DC] rounded-xl px-4 py-3 text-xs">
              <span className="font-mono-num text-[#375242]">
                {lm.pageSummary(
                  filteredEvaluations.length,
                  Math.max(evaluations.length, historyData?.total ?? evaluations.length)
                )}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={(activeFilters.offset || 0) <= 0}
                  onClick={() =>
                    updateFilter({
                      offset: Math.max(0, (activeFilters.offset || 0) - (activeFilters.limit || 25)),
                    })
                  }
                  className="px-3 py-1.5 rounded-lg border border-[#CBE0D0] bg-white font-semibold text-[#14532D] disabled:opacity-40 cursor-pointer"
                >
                  {lm.prevPageBtn}
                </button>
                <button
                  type="button"
                  disabled={evaluations.length < (activeFilters.limit || 25)}
                  onClick={() =>
                    updateFilter({
                      offset: (activeFilters.offset || 0) + (activeFilters.limit || 25),
                    })
                  }
                  className="px-3 py-1.5 rounded-lg border border-[#CBE0D0] bg-white font-semibold text-[#14532D] disabled:opacity-40 cursor-pointer"
                >
                  {lm.nextPageBtn}
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
