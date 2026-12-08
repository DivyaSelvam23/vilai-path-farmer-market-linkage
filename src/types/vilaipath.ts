export type AppPage =
  | 'home'
  | 'dashboard'
  | 'crop-details'
  | 'comparison'
  | 'recommendation'
  | 'facilitator';

export type LanguageCode = 'en' | 'ta' | 'hi' | 'te' | 'kn';

export type DemandLevel = 'High' | 'Steady' | 'Moderate';

export type QuantityUnit = 'kg' | 'quintal';

export type VehicleType = 'mini-truck' | 'tempo' | 'tractor-trailer';

export interface CropSubmission {
  id: string;
  submissionId?: number;
  farmerId?: number | null;
  cropName: string;
  variety: string;
  quantity: number;
  unit: QuantityUnit;
  quantityKg: number;
  farmerLocation: string;
  harvestDate: string;
  photoUrl: string;
  photoName: string;
  notes?: string;
}

export interface FarmerProfile {
  farmerId?: number;
  name: string;
  village: string;
  district: string;
  state: string;
  phoneNumber?: string;
  phoneMasked: string;
  farmSizeAcres: number;
  preferredLanguage?: LanguageCode;
  avatarUrl: string;
}

export interface FarmerRegisterPayload {
  name: string;
  phoneNumber: string;
  password: string;
  village: string;
  district: string;
  state?: string;
  farmSizeAcres?: number;
  preferredLanguage?: LanguageCode;
}

export interface FarmerLoginPayload {
  phoneNumber: string;
  password: string;
}

export interface SampleMarketRecord {
  id: string;
  name: string;
  district: string;
  state?: string;
  marketType: 'Regulated APMC Mandi' | 'Farmers Cooperative' | 'Wholesale Hub' | 'Direct Processing Buyer';
  supportedCrops: string[];
  commodity?: string;
  variety?: string;
  grade?: string;
  /** Base price in INR per kg (sample rate or official AGMARKNET modal price) */
  samplePricesPerKg: Record<string, number>;
  demandLevel: DemandLevel | 'Unavailable';
  demandVerified?: boolean;
  demandStatus?: 'VERIFIED' | 'UNAVAILABLE' | 'SAMPLE';
  activeSampleBuyers: number | null;
  buyerNotes: string;
  /** Approximate baseline distance from origin */
  distanceByOriginKm: Record<string, number>;
  distanceEstimated?: boolean;
  baseLoadingFeeInr: number;
  operatingHours: string;
  paymentCycle: string;
  recordType?: 'LIVE' | 'SAMPLE';
  isSampleData?: boolean;
  dataSource?: string;
  arrivalDate?: string | null;
  lastFetchedAt?: string | null;
  minPricePerQuintalInr?: number;
  maxPricePerQuintalInr?: number;
}

export interface AgmarknetStatus {
  isLiveData: boolean;
  matchedLiveMarkets: number;
  reason?: string | null;
  lastSyncedAt?: string | null;
  latestArrivalDate?: string | null;
}

export interface LiveMarketStats {
  highestPricePerKg: number;
  averagePricePerKg: number;
  lowestPricePerKg: number;
  marketCount: number;
  latestArrivalDate?: string | null;
  lastFetchedAt?: string | null;
}

export interface AgmarknetRecord {
  cacheId?: number | null;
  marketName: string;
  district: string;
  state: string;
  cropName?: string;
  commodity: string;
  variety: string;
  grade?: string;
  arrivalDate: string;
  modalPricePerQuintalInr: number;
  modalPricePerKgInr: number;
  minPricePerQuintalInr: number;
  maxPricePerQuintalInr: number;
  recordType?: 'LIVE';
  recordStatus?: string;
  isSampleData: false;
  dataSource: string;
  lastFetchedAt?: string;
  fetchedAt?: string;
}

export interface AgmarknetSyncInfo {
  scopeKey: string;
  commodity: string;
  state: string;
  lastSyncedAt: string;
  recordsFetched: number;
  recordsStored: number;
  status: string;
  errorMessage?: string;
}

export interface AgmarknetPagination {
  limit: number;
  offset: number;
  total: number;
  returned: number;
  hasMore: boolean;
}

export interface AgmarknetDailyPoint {
  date: string;
  avgModalPricePerKgInr: number;
  minModalPricePerKgInr: number;
  maxModalPricePerKgInr: number;
  avgModalPricePerQuintalInr: number;
  entryCount: number;
  marketCount: number;
}

export interface AgmarknetTrendSummary {
  daysAvailable: number;
  latestDate: string | null;
  latestAvgPerKg: number | null;
  previousAvgPerKg: number | null;
  changePct: number | null;
}

export interface AgmarknetCatalogResponse {
  commodities: string[];
  varietiesByCommodity: Record<string, string[]>;
  states: string[];
  districtsByState: Record<string, string[]>;
  markets: Array<{ marketName: string; district: string; state: string }>;
  totalStoredRecords: number;
  latestArrivalDate: string | null;
  lastSync: AgmarknetSyncInfo | null;
  configStatus?: {
    dbEngine: string;
    mysqlConfigured: boolean;
    agmarknetApiKeyConfigured: boolean;
    agmarknetResourceId: string;
  };
}

export interface MarketFilterParams {
  state?: string;
  district?: string;
  market?: string;
  variety?: string;
  dateFrom?: string;
  dateTo?: string;
  limit?: number;
  offset?: number;
}

export interface TransportEstimateResult {
  vehicleType: string;
  vehicleLabel: string;
  distanceKm: number;
  ratePerKmInr: number;
  loadTrips: number;
  transportCostInr: number;
  loadingAndTollInr: number;
  totalLogisticsInr: number;
  grossValueInr?: number;
  estimatedNetInr?: number;
  netPerKgInr?: number;
}

export interface MarketEvaluation {
  market: SampleMarketRecord;
  recordType?: 'LIVE' | 'SAMPLE';
  isSampleData?: boolean;
  distanceKm: number;
  distanceEstimated?: boolean;
  samplePricePerKg: number;
  samplePricePerQuintal: number;
  minPricePerQuintalInr?: number;
  maxPricePerQuintalInr?: number;
  grossValueInr: number;
  transportCostInr: number;
  loadingAndTollInr: number;
  totalLogisticsInr: number;
  estimatedNetInr: number;
  netPerKgInr: number;
  recommendationScore: number;
  recommendationTag: 'Best Net Return' | 'High Buyer Demand' | 'Closest Local Option' | 'Alternative Option';
  reasons: string[];
  tradeoffNote: string;
}

export interface FacilitatorSessionEntry {
  id: string;
  farmerName: string;
  village: string;
  cropName: string;
  quantityKg: number;
  recommendedMarket: string;
  estimatedNetInr: number;
  assistedAt: string;
}
