import { useCallback, useEffect, useMemo, useState } from 'react';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { UtilityBar } from './components/UtilityBar';
import {
  DEFAULT_CROP_SUBMISSION,
  DEFAULT_FARMER_PROFILE,
  INITIAL_FACILITATOR_LOGS,
} from './data/sampleMarkets';
import { CropDetailsPage } from './pages/CropDetailsPage';
import { DashboardPage } from './pages/DashboardPage';
import { FacilitatorPortalPage } from './pages/FacilitatorPortalPage';
import { HomePage } from './pages/HomePage';
import { MarketComparisonPage } from './pages/MarketComparisonPage';
import { MarketRecommendationPage } from './pages/MarketRecommendationPage';
import {
  localizeCropName,
  localizeLocationName,
  localizeMarketName,
  localizeUnitLabel,
} from './i18n/formatters';
import { TRANSLATIONS } from './i18n/translations';
import {
  fetchAgmarknetHistoryApi,
  fetchAgmarknetMetadataApi,
  fetchCropSubmissionsApi,
  fetchFacilitatorLogsApi,
  fetchMarketComparisonsApi,
  loginFarmerApi,
  registerFarmerApi,
  saveCropSubmissionApi,
  saveFacilitatorEntryApi,
  syncAgmarknetCatalogApi,
  updateFarmerProfileApi,
} from './services/apiContract';
import { evaluateMarkets } from './services/marketEngine';
import {
  AgmarknetCatalogResponse,
  AgmarknetDailyPoint,
  AgmarknetRecord,
  AgmarknetStatus,
  AgmarknetTrendSummary,
  AppPage,
  CropSubmission,
  FacilitatorSessionEntry,
  FarmerLoginPayload,
  FarmerProfile,
  FarmerRegisterPayload,
  LanguageCode,
  LiveMarketStats,
  MarketEvaluation,
  MarketFilterParams,
  VehicleType,
} from './types/vilaipath';

const DEFAULT_TREND_SUMMARY: AgmarknetTrendSummary = {
  daysAvailable: 0,
  latestDate: null,
  latestAvgPerKg: null,
  previousAvgPerKg: null,
  changePct: null,
};

export default function App() {
  const [currentPage, setCurrentPage] = useState<AppPage>('home');
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [farmer, setFarmer] = useState<FarmerProfile>(DEFAULT_FARMER_PROFILE);
  const [authToken, setAuthToken] = useState<string | null>(null);

  const [activeCrop, setActiveCrop] = useState<CropSubmission>(DEFAULT_CROP_SUBMISSION);
  const [savedCrops, setSavedCrops] = useState<CropSubmission[]>([]);
  const [vehicleType, setVehicleType] = useState<VehicleType>('mini-truck');
  const [customRatePerKm, setCustomRatePerKm] = useState<string>('');

  const [marketFilters, setMarketFilters] = useState<MarketFilterParams>({
    state: 'Tamil Nadu',
    limit: 25,
    offset: 0,
  });

  const [evaluations, setEvaluations] = useState<MarketEvaluation[]>(() =>
    evaluateMarkets(DEFAULT_CROP_SUBMISSION, 'mini-truck')
  );
  const [isLoadingMarkets, setIsLoadingMarkets] = useState<boolean>(false);
  const [backendConnected, setBackendConnected] = useState<boolean>(false);
  const [isDemoData, setIsDemoData] = useState<boolean>(true);
  const [dataMode, setDataMode] = useState<'LIVE' | 'SAMPLE_FALLBACK' | 'UNAVAILABLE'>(
    'SAMPLE_FALLBACK'
  );
  const [dataSourceLabel, setDataSourceLabel] = useState<string>(
    'Sample / Demo Dataset'
  );
  const [liveStats, setLiveStats] = useState<LiveMarketStats | null>(null);
  const [agmarknetStatus, setAgmarknetStatus] = useState<AgmarknetStatus | undefined>(
    undefined
  );
  const [marketApiNotice, setMarketApiNotice] = useState<string | null>(null);

  const [agmarknetCatalog, setAgmarknetCatalog] =
    useState<AgmarknetCatalogResponse | null>(null);
  const [historyData, setHistoryData] = useState<{
    total: number;
    records: AgmarknetRecord[];
    dailySeries: AgmarknetDailyPoint[];
    trendSummary: AgmarknetTrendSummary;
  }>({
    total: 0,
    records: [],
    dailySeries: [],
    trendSummary: DEFAULT_TREND_SUMMARY,
  });
  const [isSyncingCatalog, setIsSyncingCatalog] = useState<boolean>(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const [facilitatorLogs, setFacilitatorLogs] = useState<FacilitatorSessionEntry[]>(
    INITIAL_FACILITATOR_LOGS
  );

  const parsedCustomRate = Number(customRatePerKm);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
  }, [language]);

  const loadAgmarknetMetadata = useCallback(async () => {
    const res = await fetchAgmarknetMetadataApi();
    if (res.backendConnected && res.catalog) {
      setAgmarknetCatalog(res.catalog);
    }
  }, []);

  useEffect(() => {
    loadAgmarknetMetadata();
  }, [loadAgmarknetMetadata]);

  const loadMarketData = useCallback(async () => {
    setIsLoadingMarkets(true);

    const [compareRes, histRes] = await Promise.all([
      fetchMarketComparisonsApi(
        activeCrop,
        vehicleType,
        parsedCustomRate > 0 ? parsedCustomRate : undefined,
        marketFilters
      ),
      fetchAgmarknetHistoryApi(activeCrop.cropName, marketFilters),
    ]);

    setEvaluations(
      Array.isArray(compareRes.evaluations) && compareRes.evaluations.length > 0
        ? compareRes.evaluations
        : compareRes.dataMode === 'UNAVAILABLE'
          ? []
          : evaluateMarkets(
              activeCrop,
              vehicleType,
              parsedCustomRate > 0 ? parsedCustomRate : undefined
            )
    );
    setBackendConnected(compareRes.backendConnected);
    setIsDemoData(compareRes.isDemoData);
    setDataMode(compareRes.dataMode);
    setDataSourceLabel(compareRes.sourceLabel);
    setLiveStats(compareRes.liveStats ?? null);
    setAgmarknetStatus(compareRes.agmarknetStatus);
    setMarketApiNotice(compareRes.errorNotice || null);

    if (histRes.backendConnected) {
      setHistoryData({
        total: histRes.total,
        records: histRes.records,
        dailySeries: histRes.dailySeries,
        trendSummary: histRes.trendSummary,
      });
    }

    setIsLoadingMarkets(false);
  }, [activeCrop, vehicleType, parsedCustomRate, marketFilters]);

  useEffect(() => {
    loadMarketData();
  }, [loadMarketData]);

  useEffect(() => {
    let cancelled = false;
    fetchCropSubmissionsApi(authToken, 12).then((res) => {
      if (cancelled) return;
      if (res.backendConnected) {
        setSavedCrops(res.crops);
        if (authToken && res.crops.length > 0) {
          setActiveCrop((prev) =>
            prev.id === DEFAULT_CROP_SUBMISSION.id ? res.crops[0] : prev
          );
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [authToken]);

  useEffect(() => {
    if (currentPage !== 'home' && currentPage !== 'facilitator') return;
    let cancelled = false;
    fetchFacilitatorLogsApi().then((res) => {
      if (cancelled) return;
      if (res.backendConnected && res.logs.length > 0) {
        setFacilitatorLogs(res.logs);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [currentPage]);

  const handleNavigate = (page: AppPage) => {
    setCurrentPage(page);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSyncAgmarknet = async () => {
    setIsSyncingCatalog(true);
    setSyncNotice(null);
    const res = await syncAgmarknetCatalogApi({
      state: marketFilters.state === 'All' ? '' : marketFilters.state || 'Tamil Nadu',
      commodity: activeCrop.cropName,
    });
    if (res.catalog) {
      setAgmarknetCatalog(res.catalog);
    }
    if (res.reason) {
      setSyncNotice(res.reason);
    }
    await loadMarketData();
    setIsSyncingCatalog(false);
  };

  const handleRegisterFarmer = async (payload: FarmerRegisterPayload) => {
    const res = await registerFarmerApi(payload);
    setFarmer(res.farmer);
    setAuthToken(res.token);
  };

  const handleLoginFarmer = async (payload: FarmerLoginPayload) => {
    const res = await loginFarmerApi(payload);
    setFarmer(res.farmer);
    setAuthToken(res.token);
  };

  const handleLogoutFarmer = () => {
    setAuthToken(null);
    setFarmer(DEFAULT_FARMER_PROFILE);
  };

  const handleUpdateFarmer = async (next: FarmerProfile) => {
    if (authToken) {
      const updated = await updateFarmerProfileApi(next, authToken);
      setFarmer(updated);
      return { savedToBackend: true };
    }
    setFarmer(next);
    return { savedToBackend: false };
  };

  const handleSaveCrop = async (submission: CropSubmission) => {
    const res = await saveCropSubmissionApi(submission, authToken);
    setActiveCrop(res.crop);
    setMarketFilters((prev) => ({
      ...prev,
      variety: res.crop.variety || undefined,
      offset: 0,
    }));
    if (res.savedToBackend) {
      setSavedCrops((prev) => [
        res.crop,
        ...prev.filter((item) => item.id !== res.crop.id),
      ]);
    }
    return { savedToBackend: res.savedToBackend, notice: res.notice };
  };

  const handleAddFacilitatorLog = async (
    entry: Omit<FacilitatorSessionEntry, 'id' | 'assistedAt'>
  ) => {
    const res = await saveFacilitatorEntryApi(entry);
    setFacilitatorLogs((prev) => [res.entry, ...prev]);
    return res;
  };

  const safeEvaluations = Array.isArray(evaluations) ? evaluations : [];
  const topMarket = safeEvaluations[0];
  const speechSummaryText = useMemo(() => {
    const bundle = TRANSLATIONS[language];
    return bundle.domain.buildAppSpeechSummary({
      isHome: currentPage === 'home',
      quantity: activeCrop.quantity,
      unitLabel: localizeUnitLabel(activeCrop.unit, language, activeCrop.quantity !== 1),
      cropName: localizeCropName(activeCrop.cropName, language),
      location: localizeLocationName(activeCrop.farmerLocation, language),
      marketName: topMarket
        ? localizeMarketName(topMarket.market, language, true)
        : '',
      pricePerKg: topMarket?.samplePricePerKg ?? 0,
      logisticsInr: topMarket?.totalLogisticsInr ?? 0,
      netInr: topMarket?.estimatedNetInr ?? 0,
      hasTopMarket: Boolean(topMarket),
    });
  }, [currentPage, activeCrop, topMarket, language]);

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#122319]">
      <Navbar
        currentPage={currentPage}
        onNavigate={handleNavigate}
        language={language}
      />

      <UtilityBar
        language={language}
        onLanguageChange={setLanguage}
        speechSummaryText={speechSummaryText}
      />

      <main className="flex-1">
        {currentPage === 'home' && (
          <HomePage onNavigate={handleNavigate} language={language} />
        )}

        {currentPage === 'dashboard' && (
          <DashboardPage
            farmer={farmer}
            isAuthenticated={Boolean(authToken)}
            onRegisterFarmer={handleRegisterFarmer}
            onLoginFarmer={handleLoginFarmer}
            onLogoutFarmer={handleLogoutFarmer}
            onUpdateFarmer={handleUpdateFarmer}
            activeCrop={activeCrop}
            savedCrops={savedCrops}
            onSelectCrop={setActiveCrop}
            evaluations={evaluations}
            isLoadingMarkets={isLoadingMarkets}
            backendConnected={backendConnected}
            isDemoData={isDemoData}
            dataMode={dataMode}
            dataSourceLabel={dataSourceLabel}
            liveStats={liveStats}
            agmarknetStatus={agmarknetStatus}
            marketApiNotice={marketApiNotice}
            historyData={historyData}
            vehicleType={vehicleType}
            onVehicleChange={setVehicleType}
            onSyncAgmarknet={handleSyncAgmarknet}
            isSyncingCatalog={isSyncingCatalog}
            onNavigate={handleNavigate}
            language={language}
          />
        )}

        {currentPage === 'crop-details' && (
          <CropDetailsPage
            activeCrop={activeCrop}
            agmarknetCatalog={agmarknetCatalog}
            onSaveCrop={handleSaveCrop}
            onNavigate={handleNavigate}
            language={language}
          />
        )}

        {currentPage === 'comparison' && (
          <MarketComparisonPage
            activeCrop={activeCrop}
            evaluations={evaluations}
            isLoadingMarkets={isLoadingMarkets}
            backendConnected={backendConnected}
            isDemoData={isDemoData}
            dataMode={dataMode}
            dataSourceLabel={dataSourceLabel}
            agmarknetStatus={agmarknetStatus}
            marketApiNotice={syncNotice || marketApiNotice}
            agmarknetCatalog={agmarknetCatalog}
            marketFilters={marketFilters}
            onMarketFiltersChange={setMarketFilters}
            historyData={historyData}
            onSyncAgmarknet={handleSyncAgmarknet}
            isSyncingCatalog={isSyncingCatalog}
            vehicleType={vehicleType}
            onVehicleChange={setVehicleType}
            customRatePerKm={customRatePerKm}
            onCustomRateChange={setCustomRatePerKm}
            onNavigate={handleNavigate}
            language={language}
          />
        )}

        {currentPage === 'recommendation' && (
          <MarketRecommendationPage
            activeCrop={activeCrop}
            evaluations={evaluations}
            isLoadingMarkets={isLoadingMarkets}
            backendConnected={backendConnected}
            isDemoData={isDemoData}
            dataMode={dataMode}
            dataSourceLabel={dataSourceLabel}
            agmarknetStatus={agmarknetStatus}
            marketApiNotice={marketApiNotice}
            onNavigate={handleNavigate}
            language={language}
          />
        )}

        {currentPage === 'facilitator' && (
          <FacilitatorPortalPage
            logs={facilitatorLogs}
            backendConnected={backendConnected}
            onAddLog={handleAddFacilitatorLog}
            language={language}
          />
        )}
      </main>

      <Footer onNavigate={handleNavigate} language={language} />
    </div>
  );
}
