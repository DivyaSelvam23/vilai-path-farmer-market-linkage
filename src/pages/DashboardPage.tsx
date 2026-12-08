import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Edit3,
  MapPin,
  Package,
  TrendingUp,
  Truck,
  Users,
  Check,
  LogIn,
  LogOut,
  UserPlus,
  Loader2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { SampleDataBanner } from '../components/SampleDataBanner';
import {
  formatDateForLocale,
  formatNumberForLocale,
  localizeApiNotice,
  localizeCropName,
  localizeCropNotes,
  localizeDemandLevel,
  localizeEvaluationReasons,
  localizeLocationName,
  localizeMarketDataSource,
  localizeMarketName,
  localizeMarketType,
  localizeRecommendationTag,
  localizeStateName,
  localizeUnitLabel,
  localizeVehicle,
} from '../i18n/formatters';
import { TRANSLATIONS } from '../i18n/translations';
import { formatInr, VEHICLE_RATES } from '../services/marketEngine';
import {
  AgmarknetDailyPoint,
  AgmarknetRecord,
  AgmarknetStatus,
  AgmarknetTrendSummary,
  AppPage,
  CropSubmission,
  FarmerLoginPayload,
  FarmerProfile,
  FarmerRegisterPayload,
  LanguageCode,
  LiveMarketStats,
  MarketEvaluation,
  VehicleType,
} from '../types/vilaipath';

interface DashboardPageProps {
  farmer: FarmerProfile;
  isAuthenticated: boolean;
  onRegisterFarmer: (payload: FarmerRegisterPayload) => Promise<void>;
  onLoginFarmer: (payload: FarmerLoginPayload) => Promise<void>;
  onLogoutFarmer: () => void;
  onUpdateFarmer: (next: FarmerProfile) => Promise<{ savedToBackend: boolean }>;
  activeCrop: CropSubmission;
  savedCrops?: CropSubmission[];
  onSelectCrop?: (crop: CropSubmission) => void;
  evaluations: MarketEvaluation[];
  isLoadingMarkets: boolean;
  backendConnected: boolean;
  isDemoData?: boolean;
  dataMode?: 'LIVE' | 'SAMPLE_FALLBACK' | 'UNAVAILABLE';
  dataSourceLabel?: string;
  liveStats?: LiveMarketStats | null;
  agmarknetStatus?: AgmarknetStatus;
  marketApiNotice: string | null;
  historyData?: {
    total: number;
    records: AgmarknetRecord[];
    dailySeries: AgmarknetDailyPoint[];
    trendSummary: AgmarknetTrendSummary;
  };
  vehicleType: VehicleType;
  onVehicleChange: (v: VehicleType) => void;
  onSyncAgmarknet?: () => void;
  isSyncingCatalog?: boolean;
  onNavigate: (page: AppPage) => void;
  language: LanguageCode;
}

type ProfileNoticeKey = 'backend' | 'local' | 'registered' | 'signedIn' | null;

export function DashboardPage({
  farmer,
  isAuthenticated,
  onRegisterFarmer,
  onLoginFarmer,
  onLogoutFarmer,
  onUpdateFarmer,
  activeCrop,
  savedCrops = [],
  onSelectCrop,
  evaluations,
  isLoadingMarkets,
  backendConnected,
  isDemoData = true,
  dataMode,
  dataSourceLabel,
  liveStats,
  agmarknetStatus,
  marketApiNotice,
  historyData,
  vehicleType,
  onVehicleChange,
  onSyncAgmarknet,
  isSyncingCatalog = false,
  onNavigate,
  language,
}: DashboardPageProps) {
  const [editingProfile, setEditingProfile] = useState(false);
  const [authPanelMode, setAuthPanelMode] = useState<'none' | 'login' | 'register'>('none');
  const [draftName, setDraftName] = useState(farmer.name);
  const [draftVillage, setDraftVillage] = useState(farmer.village);
  const [draftDistrict, setDraftDistrict] = useState(farmer.district);

  const [authPhone, setAuthPhone] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authVillage, setAuthVillage] = useState('');
  const [authDistrict, setAuthDistrict] = useState('');
  const [authName, setAuthName] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [profileNoticeKey, setProfileNoticeKey] = useState<ProfileNoticeKey>(null);

  useEffect(() => {
    setDraftName(farmer.name);
    setDraftVillage(farmer.village);
    setDraftDistrict(farmer.district);
  }, [farmer]);

  const bundle = TRANSLATIONS[language];
  const d = bundle.dashboard;
  const c = bundle.common;
  const lm = bundle.liveMarket;
  const pages = bundle.pages;

  const safeEvaluations = Array.isArray(evaluations) ? evaluations : [];
  const topMarket = safeEvaluations[0];
  const isLiveMode = dataMode === 'LIVE' && !isDemoData;
  const liveEvaluations = safeEvaluations.filter((e) => e.market.isSampleData === false);
  const statsSource = isLiveMode && liveEvaluations.length > 0 ? liveEvaluations : safeEvaluations;
  const prices = statsSource.map((e) => e.samplePricePerKg);
  const highestPrice =
    isLiveMode && liveStats
      ? liveStats.highestPricePerKg
      : prices.length > 0
        ? Math.max(...prices)
        : 0;
  const lowestPrice =
    isLiveMode && liveStats
      ? liveStats.lowestPricePerKg
      : prices.length > 0
        ? Math.min(...prices)
        : 0;
  const avgPrice =
    isLiveMode && liveStats
      ? liveStats.averagePricePerKg
      : prices.reduce((a, b) => a + b, 0) / Math.max(1, prices.length);

  const demandAvailable = !isLiveMode && safeEvaluations.some((e) => e.market.demandVerified !== false);
  const totalSampleBuyers = safeEvaluations.reduce(
    (sum, item) => sum + (item.market.activeSampleBuyers ?? 0),
    0
  );
  const highDemandCount = safeEvaluations.filter(
    (e) => e.market.demandLevel === 'High'
  ).length;

  const logisticsList = safeEvaluations.map((e) => e.totalLogisticsInr);
  const minTransport = logisticsList.length > 0 ? Math.min(...logisticsList) : 0;
  const maxTransport = logisticsList.length > 0 ? Math.max(...logisticsList) : 0;
  const lowestNetInr =
    safeEvaluations.length > 0
      ? Math.min(...safeEvaluations.map((e) => e.estimatedNetInr))
      : 0;

  const localizedCrop = localizeCropName(activeCrop.cropName, language);
  const localizedOrigin = localizeLocationName(activeCrop.farmerLocation, language);
  const localizedNotice = localizeApiNotice(marketApiNotice, language);

  const profileNoticeText =
    profileNoticeKey === 'backend'
      ? d.profileUpdatedBackend
      : profileNoticeKey === 'local'
        ? d.profileUpdatedLocal
        : profileNoticeKey === 'registered'
          ? d.registeredNotice
          : profileNoticeKey === 'signedIn'
            ? d.signedInNotice
            : null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftName.trim() || !draftVillage.trim()) return;
    setAuthLoading(true);
    setAuthError(null);
    setProfileNoticeKey(null);
    try {
      const res = await onUpdateFarmer({
        ...farmer,
        name: draftName.trim(),
        village: draftVillage.trim(),
        district: draftDistrict.trim() || farmer.district,
      });
      setEditingProfile(false);
      setProfileNoticeKey(res.savedToBackend ? 'backend' : 'local');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : d.profileSaveError);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setProfileNoticeKey(null);
    setAuthLoading(true);
    try {
      if (authPanelMode === 'register') {
        await onRegisterFarmer({
          name: authName.trim(),
          phoneNumber: authPhone.trim(),
          password: authPassword,
          village: authVillage.trim(),
          district: authDistrict.trim(),
          preferredLanguage: language,
        });
        setProfileNoticeKey('registered');
      } else if (authPanelMode === 'login') {
        await onLoginFarmer({
          phoneNumber: authPhone.trim(),
          password: authPassword,
        });
        setProfileNoticeKey('signedIn');
      }
      setAuthPanelMode('none');
      setAuthPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : d.authServiceError);
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#15803D]">
            {backendConnected ? d.workspaceConnected : d.workspaceOffline}
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#122319] tracking-tight">
            {pages.dashboardTitle}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isLoadingMarkets && (
            <span className="inline-flex items-center gap-1.5 text-xs text-[#466151]">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#14532D]" aria-hidden="true" />
              <span>{d.refreshingMarkets}</span>
            </span>
          )}
          <button
            type="button"
            onClick={() => onNavigate('crop-details')}
            className="px-4 py-2 rounded-lg border border-[#BBD6C2] bg-white text-sm font-semibold text-[#14532D] hover:bg-[#ECF5EE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {d.editCropBtn}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('comparison')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#14532D] text-white text-sm font-semibold hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{d.compareMarketsBtn}</span>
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
        latestArrivalDate={liveStats?.latestArrivalDate || agmarknetStatus?.latestArrivalDate}
        lastSyncedAt={liveStats?.lastFetchedAt || agmarknetStatus?.lastSyncedAt}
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

      {/* Top Grid: Farmer Profile + Active Crop Information */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Farmer Profile Section */}
        <section className="lg:col-span-5 bg-white border border-[#D8E7DC] rounded-2xl p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl overflow-hidden border border-[#CBE0D0] shrink-0">
                <SafeImage
                  src={farmer.avatarUrl}
                  alt={d.portraitAlt(farmer.name)}
                  className="w-full h-full object-cover"
                  fallbackTitle={farmer.name}
                />
              </div>
              <div>
                <p className="text-xs text-[#54705F]">
                  {isAuthenticated ? d.signedInAccount : d.sampleProfileLabel}
                </p>
                <h2 className="font-display text-xl font-semibold text-[#122319]">
                  {farmer.name}
                </h2>
                <p className="text-sm text-[#466151] flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                  <span>
                    {localizeLocationName(farmer.village, language)},{' '}
                    {localizeLocationName(farmer.district, language)}
                  </span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingProfile((prev) => !prev);
                setAuthPanelMode('none');
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#14532D] hover:underline cursor-pointer shrink-0"
            >
              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{editingProfile ? d.cancelBtn : d.editBtn}</span>
            </button>
          </div>

          {authError && (
            <p className="mt-3 text-xs text-[#DC2626] flex items-center gap-1.5 bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{authError}</span>
            </p>
          )}

          {profileNoticeText && (
            <p className="mt-3 text-xs text-[#14532D] bg-[#ECF5EE] border border-[#86EFAC] rounded-lg px-3 py-2">
              {profileNoticeText}
            </p>
          )}

          {editingProfile ? (
            <form onSubmit={handleSaveProfile} className="mt-5 pt-4 border-t border-[#E9F2EB] space-y-3">
              <div>
                <label htmlFor="farmer-name" className="block text-xs font-medium text-[#375242] mb-1">
                  {d.farmerNameLabel}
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
                    {d.villageLabel}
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
                    {d.districtLabel}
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
                disabled={authLoading}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#14532D] text-white text-xs font-semibold hover:bg-[#166534] cursor-pointer disabled:opacity-60"
              >
                {authLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{d.saveProfileBtn}</span>
              </button>
            </form>
          ) : authPanelMode !== 'none' ? (
            <form onSubmit={handleAuthSubmit} className="mt-5 pt-4 border-t border-[#E9F2EB] space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#122319]">
                  {authPanelMode === 'register' ? d.registerHeading : d.loginHeading}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setAuthPanelMode('none');
                    setAuthError(null);
                  }}
                  className="text-xs text-[#54705F] hover:text-[#122319] cursor-pointer"
                >
                  {d.cancelBtn}
                </button>
              </div>

              {authPanelMode === 'register' && (
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-medium text-[#375242] mb-1">
                    {d.fullNameLabel}
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder={d.fullNamePlaceholder}
                    className="w-full px-3 py-2 text-sm border border-[#CBE0D0] rounded-lg"
                    required
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="auth-phone" className="block text-xs font-medium text-[#375242] mb-1">
                    {d.phoneLabel}
                  </label>
                  <input
                    id="auth-phone"
                    type="tel"
                    value={authPhone}
                    onChange={(e) => setAuthPhone(e.target.value)}
                    placeholder={d.phonePlaceholder}
                    className="w-full px-3 py-2 text-sm font-mono-num border border-[#CBE0D0] rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="auth-pass" className="block text-xs font-medium text-[#375242] mb-1">
                    {d.passwordLabel}
                  </label>
                  <input
                    id="auth-pass"
                    type="password"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder={d.passwordPlaceholder}
                    className="w-full px-3 py-2 text-sm border border-[#CBE0D0] rounded-lg"
                    required
                  />
                </div>
              </div>

              {authPanelMode === 'register' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="auth-village" className="block text-xs font-medium text-[#375242] mb-1">
                      {d.villageLabel}
                    </label>
                    <input
                      id="auth-village"
                      type="text"
                      value={authVillage}
                      onChange={(e) => setAuthVillage(e.target.value)}
                      placeholder={d.villagePlaceholder}
                      className="w-full px-3 py-2 text-sm border border-[#CBE0D0] rounded-lg"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="auth-district" className="block text-xs font-medium text-[#375242] mb-1">
                      {d.districtLabel}
                    </label>
                    <input
                      id="auth-district"
                      type="text"
                      value={authDistrict}
                      onChange={(e) => setAuthDistrict(e.target.value)}
                      placeholder={d.districtPlaceholder}
                      className="w-full px-3 py-2 text-sm border border-[#CBE0D0] rounded-lg"
                      required
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#14532D] text-white text-xs font-semibold hover:bg-[#166534] cursor-pointer disabled:opacity-60"
              >
                {authLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                <span>{authPanelMode === 'register' ? d.createAccountBtn : d.signInBtn}</span>
              </button>
            </form>
          ) : (
            <>
              <dl className="mt-5 pt-4 border-t border-[#E9F2EB] grid grid-cols-3 gap-3 text-sm">
                <div>
                  <dt className="text-xs text-[#54705F]">{d.stateLabel}</dt>
                  <dd className="font-medium text-[#122319] mt-0.5">
                    {localizeStateName(farmer.state, language)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#54705F]">{d.farmAreaLabel}</dt>
                  <dd className="font-medium text-[#122319] font-mono-num mt-0.5">
                    {farmer.farmSizeAcres} {d.acresUnit}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#54705F]">{d.contactLabel}</dt>
                  <dd className="font-medium text-[#122319] font-mono-num mt-0.5">
                    {farmer.phoneMasked}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 pt-3 border-t border-[#E9F2EB] flex flex-wrap items-center gap-2.5">
                {isAuthenticated ? (
                  <button
                    type="button"
                    onClick={onLogoutFarmer}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBE0D0] text-xs font-semibold text-[#375242] hover:bg-[#F6FAF7] cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{d.signOutBtn}</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthPanelMode('login');
                        setAuthError(null);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBE0D0] text-xs font-semibold text-[#14532D] hover:bg-[#ECF5EE] cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{d.farmerSignInBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthPanelMode('register');
                        setAuthError(null);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#ECF5EE] border border-[#BBD6C2] text-xs font-semibold text-[#14532D] hover:bg-[#DCFCE7] cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{d.registerBtn}</span>
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </section>

        {/* Active Crop Information */}
        <section className="lg:col-span-7 bg-white border border-[#D8E7DC] rounded-2xl p-6 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row gap-5">
            <div className="w-full sm:w-44 h-36 rounded-xl overflow-hidden border border-[#CBE0D0] shrink-0">
              <SafeImage
                src={activeCrop.photoUrl}
                alt={d.cropPreviewAlt(localizedCrop)}
                className="w-full h-full object-cover"
                fallbackTitle={localizedCrop}
              />
            </div>

            <div className="flex-1 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs text-[#54705F] flex items-center gap-1">
                    <Package className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                    <span>{d.harvestedCropEntryLabel}</span>
                  </p>
                  <h2 className="font-display text-xl font-semibold text-[#122319] mt-0.5">
                    {localizedCrop}
                    {activeCrop.variety ? ` · ${activeCrop.variety}` : ''}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('crop-details')}
                  className="text-xs font-semibold text-[#14532D] hover:underline cursor-pointer"
                >
                  {d.changeCropPhotoLink}
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2 border-t border-[#E9F2EB]">
                <div>
                  <p className="text-xs text-[#54705F]">{d.quantityLabel}</p>
                  <p className="text-base font-semibold text-[#122319] font-mono-num mt-0.5">
                    {formatNumberForLocale(activeCrop.quantity, language)}{' '}
                    {localizeUnitLabel(activeCrop.unit, language, activeCrop.quantity !== 1)}
                  </p>
                  <p className="text-xs text-[#54705F] font-mono-num">
                    {d.totalKgLabel(formatNumberForLocale(activeCrop.quantityKg, language))}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-[#54705F]">{d.dispatchOriginLabel}</p>
                  <p className="text-base font-semibold text-[#122319] mt-0.5">
                    {localizedOrigin}
                  </p>
                  <p className="text-xs text-[#54705F]">
                    {d.harvestDateLabel}: {formatDateForLocale(activeCrop.harvestDate, language)}
                  </p>
                </div>

                <div className="col-span-2 sm:col-span-1">
                  <p className="text-xs text-[#54705F]">{d.topNetEstimateLabel}</p>
                  <p className="text-base font-bold text-[#14532D] font-mono-num mt-0.5">
                    {topMarket ? formatInr(topMarket.estimatedNetInr) : '—'}
                  </p>
                  <p className="text-xs text-[#54705F]">{d.afterHaulageNote}</p>
                </div>
              </div>

              {activeCrop.notes && (
                <p className="text-xs text-[#466151] bg-[#F6FAF7] border border-[#E4EFE7] rounded-lg px-3 py-2">
                  {d.notePrefix}: {localizeCropNotes(activeCrop.notes, language)}
                </p>
              )}

              {savedCrops.length > 0 && onSelectCrop && (
                <div className="pt-2 border-t border-[#E9F2EB] flex flex-col sm:flex-row sm:items-center gap-2">
                  <label
                    htmlFor="dash-saved-crop"
                    className="text-xs font-semibold text-[#375242] shrink-0"
                  >
                    {d.savedCropEntriesLabel(savedCrops.length)}
                  </label>
                  <select
                    id="dash-saved-crop"
                    value={activeCrop.id}
                    onChange={(e) => {
                      const picked = savedCrops.find((item) => item.id === e.target.value);
                      if (picked) onSelectCrop(picked);
                    }}
                    className="flex-1 px-2.5 py-1.5 text-xs bg-[#F6FAF7] border border-[#CBE0D0] rounded-lg text-[#122319] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D] cursor-pointer"
                  >
                    {!savedCrops.some((item) => item.id === activeCrop.id) && (
                      <option value={activeCrop.id}>
                        {localizedCrop} · {formatNumberForLocale(activeCrop.quantityKg, language)}{' '}
                        {c.kgUnit} ({localizedOrigin})
                      </option>
                    )}
                    {savedCrops.map((entry) => (
                      <option key={entry.id} value={entry.id}>
                        {localizeCropName(entry.cropName, language)} ·{' '}
                        {formatNumberForLocale(entry.quantityKg, language)} {c.kgUnit} ·{' '}
                        {localizeLocationName(entry.farmerLocation, language)} (
                        {formatDateForLocale(entry.harvestDate, language)})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Overview Row: Market Price Overview, Buyer Demand, Transport Cost Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Market Price Overview */}
        <section className="bg-white border border-[#D8E7DC] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg font-semibold text-[#122319]">
                {d.priceOverviewTitle}
              </h2>
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                  isLiveMode
                    ? 'bg-[#14532D] text-white'
                    : 'bg-[#FFFBEB] text-[#92400E] border border-[#FCD34D]'
                }`}
              >
                {isLiveMode ? lm.liveBadge : lm.sampleBadge}
              </span>
            </div>
            <TrendingUp className="w-5 h-5 text-[#15803D]" aria-hidden="true" />
          </div>
          <p className="text-xs text-[#54705F]">
            {isLiveMode
              ? d.priceOverviewDescLive(
                  localizedCrop,
                  liveStats?.marketCount ?? liveEvaluations.length
                )
              : d.priceOverviewDescSample(localizedCrop, safeEvaluations.length)}
          </p>

          <dl className="space-y-3 pt-2 border-t border-[#E9F2EB]">
            <div className="flex items-baseline justify-between">
              <dt className="text-sm text-[#466151]">
                {isLiveMode ? d.highestRate : d.highestSampleRate}
              </dt>
              <dd className="text-base font-bold text-[#14532D] font-mono-num">
                ₹{highestPrice.toFixed(2)} {c.perKg}
              </dd>
            </div>
            <div className="flex items-baseline justify-between">
              <dt className="text-sm text-[#466151]">{d.averageSampleRate}</dt>
              <dd className="text-sm font-semibold text-[#122319] font-mono-num">
                ₹{avgPrice.toFixed(2)} {c.perKg}
              </dd>
            </div>
            <div className="flex items-baseline justify-between">
              <dt className="text-sm text-[#466151]">{d.lowestSampleRate}</dt>
              <dd className="text-sm font-medium text-[#54705F] font-mono-num">
                ₹{lowestPrice.toFixed(2)} {c.perKg}
              </dd>
            </div>
          </dl>
        </section>

        {/* Buyer Demand Information */}
        <section className="bg-white border border-[#D8E7DC] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#122319]">
              {d.buyerDemandTitle}
            </h2>
            <Users className="w-5 h-5 text-[#15803D]" aria-hidden="true" />
          </div>
          {!demandAvailable ? (
            <div className="space-y-2 pt-2 border-t border-[#E9F2EB]">
              <p className="text-xs font-semibold text-[#92400E]">
                {lm.demandUnavailableTitle}
              </p>
              <p className="text-xs text-[#466151] leading-relaxed">
                {lm.demandUnavailableDesc}
              </p>
            </div>
          ) : (
            <>
              <p className="text-xs text-[#54705F]">{d.buyerDemandSubtitle}</p>

              <dl className="space-y-3 pt-2 border-t border-[#E9F2EB]">
                <div className="flex items-baseline justify-between">
                  <dt className="text-sm text-[#466151]">{d.highDemandMarketsLabel}</dt>
                  <dd className="text-base font-bold text-[#14532D] font-mono-num">
                    {d.outOfCount(highDemandCount, safeEvaluations.length)}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between">
                  <dt className="text-sm text-[#466151]">{d.activeSampleBuyersLabel}</dt>
                  <dd className="text-sm font-semibold text-[#122319] font-mono-num">
                    {d.buyersTotalSuffix(totalSampleBuyers)}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between">
                  <dt className="text-sm text-[#466151]">{d.topDemandMarketLabel}</dt>
                  <dd className="text-sm font-medium text-[#122319] text-right truncate max-w-[160px]">
                    {topMarket ? localizeMarketName(topMarket.market, language, true) : '—'}
                  </dd>
                </div>
              </dl>
            </>
          )}
        </section>

        {/* Transportation Cost Overview */}
        <section className="bg-white border border-[#D8E7DC] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#122319]">
              {d.transportOverviewTitle}
            </h2>
            <Truck className="w-5 h-5 text-[#B45309]" aria-hidden="true" />
          </div>

          <div>
            <label htmlFor="dash-vehicle" className="block text-xs text-[#54705F] mb-1">
              {d.selectedVehicleLabel}
            </label>
            <select
              id="dash-vehicle"
              value={vehicleType}
              onChange={(e) => onVehicleChange(e.target.value as VehicleType)}
              className="w-full px-3 py-2 text-sm bg-[#F6FAF7] border border-[#CBE0D0] rounded-lg text-[#122319] font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D] cursor-pointer"
            >
              {(Object.keys(VEHICLE_RATES) as VehicleType[]).map((key) => (
                <option key={key} value={key}>
                  {localizeVehicle(key, language).label} (₹{VEHICLE_RATES[key].ratePerKmInr}/
                  {c.kmUnit})
                </option>
              ))}
            </select>
          </div>

          <dl className="space-y-2 pt-2 border-t border-[#E9F2EB]">
            <div className="flex items-baseline justify-between">
              <dt className="text-sm text-[#466151]">{d.estimatedLogisticsRangeLabel}</dt>
              <dd className="text-sm font-bold text-[#B45309] font-mono-num">
                {formatInr(minTransport)} – {formatInr(maxTransport)}
              </dd>
            </div>
            <p className="text-xs text-[#54705F]">{d.logisticsIncludesNote}</p>
          </dl>
        </section>
      </div>

      {/* Historical Daily Price Trend Summary */}
      <section className="bg-[#F6FAF7] border border-[#D8E7DC] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-base font-semibold text-[#122319]">
              {lm.historyTitle}
            </h2>
            <span className="text-xs font-mono-num text-[#15803D] font-semibold">
              {lm.historyDaysCount(historyData?.trendSummary.daysAvailable || 0)}
            </span>
          </div>
          <p className="text-xs text-[#466151]">
            {historyData && historyData.trendSummary.daysAvailable > 0
              ? `${lm.historySubtitle} · ${formatDateForLocale(historyData.trendSummary.latestDate, language)}: ₹${(historyData.trendSummary.latestAvgPerKg ?? 0).toFixed(2)}${c.perKg}${
                  historyData.trendSummary.changePct !== null
                    ? ` (${lm.historyChangeLabel}: ${historyData.trendSummary.changePct >= 0 ? '+' : ''}${historyData.trendSummary.changePct}%)`
                    : ''
                }`
              : lm.historyEmpty}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {backendConnected && onSyncAgmarknet && (
            <button
              type="button"
              onClick={onSyncAgmarknet}
              disabled={isSyncingCatalog}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#BBD6C2] bg-white text-xs font-semibold text-[#14532D] hover:bg-[#ECF5EE] cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isSyncingCatalog ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{isSyncingCatalog ? lm.syncingBtn : lm.syncLiveBtn}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('comparison')}
            className="text-xs font-semibold text-[#14532D] hover:underline cursor-pointer"
          >
            {d.fullBreakdownLink}
          </button>
        </div>
      </section>

      {/* Recommended Markets Summary */}
      <section className="bg-white border border-[#D8E7DC] rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#122319]">
              {d.topRecommendedTitle}
            </h2>
            <p className="text-sm text-[#466151]">
              {d.topRecommendedSubtitle} · {lm.notGuaranteedNote}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('recommendation')}
            className="text-sm font-semibold text-[#14532D] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            {d.fullBreakdownLink}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {evaluations.slice(0, 3).map((item, idx) => {
            const localizedReasons = localizeEvaluationReasons(
              item,
              activeCrop.farmerLocation,
              lowestNetInr,
              language
            );
            const isItemLive = item.market.isSampleData === false;
            return (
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
                    <span className="flex items-center gap-1.5">
                      <span>
                        0{idx + 1}. {localizeRecommendationTag(item.recommendationTag, language)}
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
                  <h3 className="mt-1.5 font-display text-lg font-semibold text-[#122319]">
                    {localizeMarketName(item.market, language)}
                  </h3>
                  <p className="text-xs text-[#54705F] mt-0.5">
                    {localizeMarketType(item.market.marketType, language)}
                    {item.market.variety ? ` · ${lm.varietyLabel}: ${item.market.variety}` : ''}
                    {item.market.demandVerified !== false &&
                    item.market.activeSampleBuyers !== null
                      ? ` · ${d.demandTag(
                          localizeDemandLevel(item.market.demandLevel, language),
                          item.market.activeSampleBuyers
                        )}`
                      : ` · ${localizeDemandLevel(item.market.demandLevel, language)}`}
                  </p>
                  <p className="text-[11px] font-medium text-[#15803D] mt-0.5">
                    {d.sourcePrefix}: {localizeMarketDataSource(item.market, language)}
                  </p>

                  <dl className="mt-4 pt-3 border-t border-[#E2EFE5] space-y-2 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-[#466151]">
                        {isItemLive ? d.agmarknetModalPrice : d.samplePriceLabel}
                      </dt>
                      <dd className="font-mono-num font-medium text-[#122319]">
                        ₹{item.samplePricePerKg.toFixed(2)}
                        {c.perKg}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#466151]">{d.grossValueLabel}</dt>
                      <dd className="font-mono-num text-[#122319]">
                        {formatInr(item.grossValueInr)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#466151]">{d.estTransportLoadingLabel}</dt>
                      <dd className="font-mono-num text-[#B45309]">
                        −{formatInr(item.totalLogisticsInr)}
                      </dd>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-[#E2EFE5]">
                      <dt className="font-semibold text-[#122319]">
                        {d.netAfterTransportLabel}
                      </dt>
                      <dd className="font-mono-num font-bold text-[#14532D] text-base">
                        {formatInr(item.estimatedNetInr)}
                      </dd>
                    </div>
                  </dl>
                </div>

                <p className="mt-4 text-xs text-[#3E5949] leading-relaxed">
                  {localizedReasons[0]}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
