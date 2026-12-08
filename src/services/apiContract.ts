import { DEFAULT_FARMER_PROFILE, INITIAL_FACILITATOR_LOGS } from '../data/sampleMarkets';
import {
  AgmarknetCatalogResponse,
  AgmarknetDailyPoint,
  AgmarknetPagination,
  AgmarknetRecord,
  AgmarknetStatus,
  AgmarknetSyncInfo,
  AgmarknetTrendSummary,
  CropSubmission,
  FacilitatorSessionEntry,
  FarmerLoginPayload,
  FarmerProfile,
  FarmerRegisterPayload,
  LiveMarketStats,
  MarketEvaluation,
  MarketFilterParams,
  TransportEstimateResult,
  VehicleType,
} from '../types/vilaipath';
import { evaluateMarkets, VEHICLE_RATES } from './marketEngine';

export const API_CONFIG = {
  baseUrl: (import.meta.env.VITE_FLASK_API_URL || '/api').replace(/\/$/, ''),
};

export const FUTURE_FLASK_ENDPOINTS = {
  registerFarmer: 'POST /api/farmers/register',
  loginFarmer: 'POST /api/farmers/login',
  farmerProfile: 'GET|PUT /api/farmers/profile',
  submitCrop: 'POST /api/crops',
  listCrops: 'GET /api/crops',
  marketPrices: 'GET|POST /api/markets/prices',
  agmarknetPrices: 'GET /api/markets/agmarknet?commodity=&state=&variety=&date_from=&date_to=&limit=&offset=',
  agmarknetHistory: 'GET /api/markets/agmarknet/history?commodity=&state=&market=&date_from=&date_to=',
  agmarknetMetadata: 'GET /api/markets/agmarknet/metadata',
  agmarknetSync: 'POST /api/markets/agmarknet/sync',
  buyerDemand: 'GET|POST /api/markets/demand',
  transportEstimate: 'POST /api/transport/estimate',
  compareMarkets: 'GET /api/markets/compare?crop=&qty_kg=&location=&vehicle=',
  recommendMarkets: 'POST /api/markets/recommend',
  facilitatorLogs: 'GET|POST /api/facilitator/logs',
} as const;

async function requestJson<T>(
  path: string,
  options: RequestInit & { token?: string | null; timeoutMs?: number } = {}
): Promise<T> {
  const { token, timeoutMs = 6000, headers, ...rest } = options;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  const mergedHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(headers as Record<string, string> | undefined),
  };
  if (token) {
    mergedHeaders.Authorization = `Bearer ${token}`;
  }

  try {
    const res = await fetch(`${API_CONFIG.baseUrl}${path}`, {
      ...rest,
      headers: mergedHeaders,
      signal: controller.signal,
    });

    const data = await res.json().catch(() => ({}));
    if (data && data.offlineDemoMode === true) {
      throw new Error(
        typeof data.message === 'string'
          ? data.message
          : 'Flask backend is offline.'
      );
    }
    if (!res.ok) {
      const msg =
        typeof data?.error === 'string'
          ? data.error
          : `Request failed with status ${res.status}`;
      throw new Error(msg);
    }
    return data as T;
  } finally {
    window.clearTimeout(timer);
  }
}

function hydrateFarmerAvatar(farmer: Partial<FarmerProfile>): FarmerProfile {
  return {
    farmerId: farmer.farmerId,
    name: farmer.name || DEFAULT_FARMER_PROFILE.name,
    village: farmer.village || DEFAULT_FARMER_PROFILE.village,
    district: farmer.district || DEFAULT_FARMER_PROFILE.district,
    state: farmer.state || DEFAULT_FARMER_PROFILE.state,
    phoneNumber: farmer.phoneNumber,
    phoneMasked: farmer.phoneMasked || DEFAULT_FARMER_PROFILE.phoneMasked,
    farmSizeAcres: Number(farmer.farmSizeAcres ?? DEFAULT_FARMER_PROFILE.farmSizeAcres),
    preferredLanguage: farmer.preferredLanguage || 'en',
    avatarUrl: farmer.avatarUrl || DEFAULT_FARMER_PROFILE.avatarUrl,
  };
}

export async function registerFarmerApi(
  payload: FarmerRegisterPayload
): Promise<{ farmer: FarmerProfile; token: string }> {
  const res = await requestJson<{ farmer: Partial<FarmerProfile>; token: string }>(
    '/farmers/register',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return {
    farmer: hydrateFarmerAvatar(res.farmer),
    token: res.token,
  };
}

export async function loginFarmerApi(
  payload: FarmerLoginPayload
): Promise<{ farmer: FarmerProfile; token: string }> {
  const res = await requestJson<{ farmer: Partial<FarmerProfile>; token: string }>(
    '/farmers/login',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return {
    farmer: hydrateFarmerAvatar(res.farmer),
    token: res.token,
  };
}

export async function updateFarmerProfileApi(
  profile: FarmerProfile,
  token: string
): Promise<FarmerProfile> {
  const res = await requestJson<{ farmer: Partial<FarmerProfile> }>('/farmers/profile', {
    method: 'PUT',
    token,
    body: JSON.stringify(profile),
  });
  return hydrateFarmerAvatar(res.farmer);
}

export async function saveCropSubmissionApi(
  crop: CropSubmission,
  token?: string | null
): Promise<{
  crop: CropSubmission;
  savedToBackend: boolean;
  notice?: string;
}> {
  try {
    const res = await requestJson<{ crop: CropSubmission }>('/crops', {
      method: 'POST',
      token,
      body: JSON.stringify(crop),
    });
    if (!res?.crop) {
      throw new Error('Flask backend is offline.');
    }
    return {
      crop: {
        ...crop,
        ...res.crop,
        photoUrl: res.crop.photoUrl || crop.photoUrl,
      },
      savedToBackend: true,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Backend unreachable';
    if (
      message.includes('required') ||
      message.includes('must be') ||
      message.includes('exceed') ||
      message.includes('large')
    ) {
      throw err;
    }
    return {
      crop,
      savedToBackend: false,
      notice: `Flask API offline — saved in browser demo session.`,
    };
  }
}

export async function fetchMarketComparisonsApi(
  crop: CropSubmission,
  vehicleType: VehicleType,
  customRatePerKm?: number,
  filters?: MarketFilterParams
): Promise<{
  isDemoData: boolean;
  dataMode: 'LIVE' | 'SAMPLE_FALLBACK' | 'UNAVAILABLE';
  backendConnected: boolean;
  sourceLabel: string;
  liveStats?: LiveMarketStats | null;
  agmarknetStatus?: AgmarknetStatus;
  evaluations: MarketEvaluation[];
  errorNotice?: string;
}> {
  const params = new URLSearchParams({
    crop: crop.cropName,
    qty_kg: String(Math.max(1, crop.quantityKg)),
    location: crop.farmerLocation,
    vehicle: vehicleType,
  });
  if (customRatePerKm && customRatePerKm > 0) {
    params.set('custom_rate', String(customRatePerKm));
  }
  const activeVariety = filters?.variety ?? crop.variety;
  if (activeVariety && activeVariety.trim()) {
    params.set('variety', activeVariety.trim());
  }
  if (filters?.state !== undefined && filters.state.trim()) {
    params.set('state', filters.state.trim());
  }
  if (filters?.district && filters.district.trim()) {
    params.set('district', filters.district.trim());
  }
  if (filters?.market && filters.market.trim()) {
    params.set('market', filters.market.trim());
  }
  if (filters?.dateFrom) {
    params.set('date_from', filters.dateFrom);
  }
  if (filters?.dateTo) {
    params.set('date_to', filters.dateTo);
  }
  if (filters?.limit) {
    params.set('limit', String(filters.limit));
  }
  if (filters?.offset !== undefined) {
    params.set('offset', String(filters.offset));
  }

  try {
    const res = await requestJson<{
      isDemoData?: boolean;
      dataMode?: 'LIVE' | 'SAMPLE_FALLBACK' | 'UNAVAILABLE';
      sourceLabel?: string;
      liveStats?: LiveMarketStats | null;
      agmarknetStatus?: AgmarknetStatus;
      evaluations?: MarketEvaluation[];
    }>(`/markets/compare?${params.toString()}`);

    if (!Array.isArray(res?.evaluations)) {
      throw new Error('Invalid market response from backend');
    }

    const resolvedIsDemo = res.isDemoData === false ? false : true;
    const resolvedMode =
      res.dataMode || (resolvedIsDemo ? 'SAMPLE_FALLBACK' : 'LIVE');

    return {
      isDemoData: resolvedIsDemo,
      dataMode: resolvedMode,
      backendConnected: true,
      sourceLabel: res.sourceLabel || 'Sample / Demo Dataset (Flask + MySQL)',
      liveStats: res.liveStats ?? null,
      agmarknetStatus: res.agmarknetStatus,
      evaluations: res.evaluations,
    };
  } catch {
    return {
      isDemoData: true,
      dataMode: 'SAMPLE_FALLBACK',
      backendConnected: false,
      sourceLabel: 'Offline Sample / Demo Dataset (Flask backend not connected)',
      liveStats: null,
      evaluations: evaluateMarkets(crop, vehicleType, customRatePerKm),
      errorNotice:
        'Flask backend not running locally — displaying clearly labelled offline sample/demo data.',
    };
  }
}

export async function fetchCropSubmissionsApi(
  token?: string | null,
  limit = 15
): Promise<{
  crops: CropSubmission[];
  backendConnected: boolean;
}> {
  try {
    const res = await requestJson<{ crops?: CropSubmission[] }>(
      `/crops?limit=${encodeURIComponent(String(limit))}`,
      { token }
    );
    if (!Array.isArray(res?.crops)) {
      throw new Error('Invalid crops response');
    }
    return { crops: res.crops, backendConnected: true };
  } catch {
    return { crops: [], backendConnected: false };
  }
}

export async function fetchAgmarknetPricesApi(
  cropName: string,
  filters: MarketFilterParams = {}
): Promise<{
  available: boolean;
  isLiveData: boolean;
  fromCache?: boolean;
  source: string;
  reason?: string | null;
  records: AgmarknetRecord[];
  pagination?: AgmarknetPagination;
  lastSync?: AgmarknetSyncInfo | null;
  backendConnected: boolean;
}> {
  const params = new URLSearchParams();
  if (cropName.trim()) {
    params.set('commodity', cropName.trim());
  }
  if (filters.state !== undefined) {
    params.set('state', filters.state || 'All');
  } else {
    params.set('state', 'Tamil Nadu');
  }
  if (filters.variety) params.set('variety', filters.variety);
  if (filters.district) params.set('district', filters.district);
  if (filters.market) params.set('market', filters.market);
  if (filters.dateFrom) params.set('date_from', filters.dateFrom);
  if (filters.dateTo) params.set('date_to', filters.dateTo);
  if (filters.limit) params.set('limit', String(filters.limit));
  if (filters.offset !== undefined) params.set('offset', String(filters.offset));

  try {
    const res = await requestJson<{
      available?: boolean;
      isLiveData?: boolean;
      fromCache?: boolean;
      source?: string;
      reason?: string | null;
      records?: AgmarknetRecord[];
      pagination?: AgmarknetPagination;
      lastSync?: AgmarknetSyncInfo | null;
    }>(`/markets/agmarknet?${params.toString()}`);

    const records = Array.isArray(res?.records) ? res.records : [];
    const isLive = res?.isLiveData === true && records.length > 0;
    return {
      available: Boolean(res?.available && isLive),
      isLiveData: isLive,
      fromCache: Boolean(res?.fromCache),
      source: isLive ? res?.source || 'AGMARKNET (data.gov.in)' : 'UNAVAILABLE',
      reason: res?.reason ?? null,
      records,
      pagination: res?.pagination,
      lastSync: res?.lastSync ?? null,
      backendConnected: true,
    };
  } catch {
    return {
      available: false,
      isLiveData: false,
      source: 'UNAVAILABLE',
      reason: 'Flask backend unreachable; official AGMARKNET data unavailable offline.',
      records: [],
      backendConnected: false,
    };
  }
}

export async function fetchAgmarknetHistoryApi(
  cropName: string,
  filters: MarketFilterParams = {}
): Promise<{
  backendConnected: boolean;
  total: number;
  records: AgmarknetRecord[];
  dailySeries: AgmarknetDailyPoint[];
  trendSummary: AgmarknetTrendSummary;
}> {
  const params = new URLSearchParams();
  if (cropName.trim()) params.set('commodity', cropName.trim());
  if (filters.state && filters.state !== 'All') params.set('state', filters.state);
  if (filters.variety) params.set('variety', filters.variety);
  if (filters.district) params.set('district', filters.district);
  if (filters.market) params.set('market', filters.market);
  if (filters.dateFrom) params.set('date_from', filters.dateFrom);
  if (filters.dateTo) params.set('date_to', filters.dateTo);
  if (filters.limit) params.set('limit', String(filters.limit));
  if (filters.offset !== undefined) params.set('offset', String(filters.offset));

  try {
    const res = await requestJson<{
      total?: number;
      records?: AgmarknetRecord[];
      dailySeries?: AgmarknetDailyPoint[];
      trendSummary?: AgmarknetTrendSummary;
    }>(`/markets/agmarknet/history?${params.toString()}`);

    return {
      backendConnected: true,
      total: Number(res?.total ?? 0),
      records: Array.isArray(res?.records) ? res.records : [],
      dailySeries: Array.isArray(res?.dailySeries) ? res.dailySeries : [],
      trendSummary: res?.trendSummary || {
        daysAvailable: 0,
        latestDate: null,
        latestAvgPerKg: null,
        previousAvgPerKg: null,
        changePct: null,
      },
    };
  } catch {
    return {
      backendConnected: false,
      total: 0,
      records: [],
      dailySeries: [],
      trendSummary: {
        daysAvailable: 0,
        latestDate: null,
        latestAvgPerKg: null,
        previousAvgPerKg: null,
        changePct: null,
      },
    };
  }
}

export async function fetchAgmarknetMetadataApi(): Promise<{
  backendConnected: boolean;
  catalog: AgmarknetCatalogResponse | null;
}> {
  try {
    const catalog = await requestJson<AgmarknetCatalogResponse>('/markets/agmarknet/metadata');
    return { backendConnected: true, catalog };
  } catch {
    return { backendConnected: false, catalog: null };
  }
}

export async function syncAgmarknetCatalogApi(payload: {
  state?: string;
  commodity?: string;
  maxPages?: number;
  pageSize?: number;
}): Promise<{
  backendConnected: boolean;
  synced: boolean;
  reason?: string | null;
  fetchedRecords: number;
  catalog: AgmarknetCatalogResponse | null;
}> {
  try {
    const res = await requestJson<{
      synced?: boolean;
      reason?: string | null;
      fetchedRecords?: number;
      catalog?: AgmarknetCatalogResponse | null;
    }>('/markets/agmarknet/sync', {
      method: 'POST',
      timeoutMs: 12000,
      body: JSON.stringify(payload),
    });
    return {
      backendConnected: true,
      synced: Boolean(res?.synced),
      reason: res?.reason ?? null,
      fetchedRecords: Number(res?.fetchedRecords ?? 0),
      catalog: res?.catalog ?? null,
    };
  } catch {
    return {
      backendConnected: false,
      synced: false,
      reason: 'Flask backend unreachable; could not trigger AGMARKNET sync.',
      fetchedRecords: 0,
      catalog: null,
    };
  }
}

export async function estimateTransportApi(payload: {
  distanceKm: number;
  quantityKg: number;
  vehicleType: VehicleType;
  baseLoadingFeeInr?: number;
  customRatePerKm?: number;
  grossValueInr?: number;
}): Promise<{
  estimate: TransportEstimateResult;
  backendConnected: boolean;
}> {
  try {
    const res = await requestJson<{ estimate?: TransportEstimateResult }>(
      '/transport/estimate',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    if (!res?.estimate) {
      throw new Error('Invalid transport estimate response');
    }
    return { estimate: res.estimate, backendConnected: true };
  } catch {
    const vehicle = VEHICLE_RATES[payload.vehicleType] || VEHICLE_RATES['mini-truck'];
    const safeDistance = Math.max(1, payload.distanceKm);
    const safeQty = Math.max(1, payload.quantityKg);
    const rate =
      payload.customRatePerKm && payload.customRatePerKm > 0
        ? payload.customRatePerKm
        : vehicle.ratePerKmInr;
    const loadTrips = Math.max(1, Math.ceil(safeQty / vehicle.maxCapacityKg));
    const transportCostInr = Math.round(safeDistance * rate * loadTrips);
    const toll = safeDistance > 80 ? 220 : safeDistance > 40 ? 110 : 0;
    const loadingAndTollInr = Math.round((payload.baseLoadingFeeInr ?? 500) + toll);
    const totalLogisticsInr = transportCostInr + loadingAndTollInr;
    const gross = payload.grossValueInr;
    const estimatedNetInr =
      gross !== undefined ? Math.max(0, Math.round(gross) - totalLogisticsInr) : undefined;

    return {
      backendConnected: false,
      estimate: {
        vehicleType: payload.vehicleType,
        vehicleLabel: vehicle.label,
        distanceKm: Math.round(safeDistance),
        ratePerKmInr: rate,
        loadTrips,
        transportCostInr,
        loadingAndTollInr,
        totalLogisticsInr,
        grossValueInr: gross !== undefined ? Math.round(gross) : undefined,
        estimatedNetInr,
        netPerKgInr:
          estimatedNetInr !== undefined
            ? Number((estimatedNetInr / safeQty).toFixed(2))
            : undefined,
      },
    };
  }
}

export async function recommendMarketsApi(
  crop: Pick<CropSubmission, 'cropName' | 'quantityKg' | 'farmerLocation'>,
  vehicleType: VehicleType = 'mini-truck',
  customRatePerKm?: number
): Promise<{
  isDemoData: boolean;
  dataMode: 'LIVE' | 'SAMPLE_FALLBACK' | 'UNAVAILABLE';
  backendConnected: boolean;
  sourceLabel: string;
  liveStats?: LiveMarketStats | null;
  agmarknetStatus?: AgmarknetStatus;
  evaluations: MarketEvaluation[];
  errorNotice?: string;
}> {
  try {
    const res = await requestJson<{
      isDemoData?: boolean;
      dataMode?: 'LIVE' | 'SAMPLE_FALLBACK' | 'UNAVAILABLE';
      sourceLabel?: string;
      liveStats?: LiveMarketStats | null;
      agmarknetStatus?: AgmarknetStatus;
      evaluations?: MarketEvaluation[];
    }>('/markets/recommend', {
      method: 'POST',
      body: JSON.stringify({
        cropName: crop.cropName,
        quantityKg: Math.max(1, crop.quantityKg),
        farmerLocation: crop.farmerLocation,
        vehicleType,
        customRatePerKm:
          customRatePerKm && customRatePerKm > 0 ? customRatePerKm : undefined,
      }),
    });

    if (!Array.isArray(res?.evaluations) || res.evaluations.length === 0) {
      throw new Error('Empty recommendations response');
    }

    const resolvedIsDemo = res.isDemoData === false ? false : true;
    return {
      isDemoData: resolvedIsDemo,
      dataMode: res.dataMode || (resolvedIsDemo ? 'SAMPLE_FALLBACK' : 'LIVE'),
      backendConnected: true,
      sourceLabel: res.sourceLabel || 'Sample / Demo Dataset (Flask + MySQL)',
      liveStats: res.liveStats ?? null,
      agmarknetStatus: res.agmarknetStatus,
      evaluations: res.evaluations,
    };
  } catch {
    const virtualCrop: CropSubmission = {
      id: 'virtual',
      cropName: crop.cropName,
      variety: '',
      quantity: crop.quantityKg,
      unit: 'kg',
      quantityKg: crop.quantityKg,
      farmerLocation: crop.farmerLocation,
      harvestDate: new Date().toISOString().slice(0, 10),
      photoUrl: '',
      photoName: '',
    };
    return {
      isDemoData: true,
      dataMode: 'SAMPLE_FALLBACK',
      backendConnected: false,
      sourceLabel: 'Offline Sample / Demo Dataset (Flask backend not connected)',
      liveStats: null,
      evaluations: evaluateMarkets(virtualCrop, vehicleType, customRatePerKm),
      errorNotice:
        'Flask backend not running locally — displaying clearly labelled offline sample/demo data.',
    };
  }
}

export async function fetchFacilitatorLogsApi(): Promise<{
  logs: FacilitatorSessionEntry[];
  backendConnected: boolean;
}> {
  try {
    const res = await requestJson<{ logs?: FacilitatorSessionEntry[] }>(
      '/facilitator/logs'
    );
    if (!Array.isArray(res?.logs)) {
      throw new Error('Invalid facilitator logs response');
    }
    return { logs: res.logs, backendConnected: true };
  } catch {
    return { logs: INITIAL_FACILITATOR_LOGS, backendConnected: false };
  }
}

export async function saveFacilitatorEntryApi(
  entry: Omit<FacilitatorSessionEntry, 'id' | 'assistedAt'>
): Promise<{
  savedToBackend: boolean;
  entry: FacilitatorSessionEntry;
  notice?: string;
}> {
  try {
    const res = await requestJson<{ entry?: FacilitatorSessionEntry }>('/facilitator/logs', {
      method: 'POST',
      body: JSON.stringify(entry),
    });
    if (!res?.entry) {
      throw new Error('Flask backend is offline.');
    }
    return { savedToBackend: true, entry: res.entry };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Backend unreachable';
    return {
      savedToBackend: false,
      entry: {
        ...entry,
        id: `fac-${Date.now()}`,
        assistedAt: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      },
      notice: `Flask API unreachable (${message}). Recorded in browser session memory.`,
    };
  }
}
