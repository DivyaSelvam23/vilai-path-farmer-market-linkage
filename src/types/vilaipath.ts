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
  name: string;
  village: string;
  district: string;
  state: string;
  phoneMasked: string;
  farmSizeAcres: number;
  avatarUrl: string;
}

export interface SampleMarketRecord {
  id: string;
  name: string;
  district: string;
  marketType: 'Regulated APMC Mandi' | 'Farmers Cooperative' | 'Wholesale Hub' | 'Direct Processing Buyer';
  supportedCrops: string[];
  /** Base sample price in INR per kg (clearly marked demo/sample data) */
  samplePricesPerKg: Record<string, number>;
  demandLevel: DemandLevel;
  activeSampleBuyers: number;
  buyerNotes: string;
  /** Approximate baseline distance from central Thanjavur hub or overridden by farmerLocation map */
  distanceByOriginKm: Record<string, number>;
  baseLoadingFeeInr: number;
  operatingHours: string;
  paymentCycle: string;
}

export interface MarketEvaluation {
  market: SampleMarketRecord;
  distanceKm: number;
  samplePricePerKg: number;
  samplePricePerQuintal: number;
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
