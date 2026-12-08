import { SAMPLE_MARKETS } from '../data/sampleMarkets';
import {
  CropSubmission,
  DemandLevel,
  MarketEvaluation,
  SampleMarketRecord,
  VehicleType,
} from '../types/vilaipath';

export const VEHICLE_RATES: Record<
  VehicleType,
  { label: string; ratePerKmInr: number; maxCapacityKg: number; description: string }
> = {
  'tractor-trailer': {
    label: 'Shared Tractor / Mini Carrier',
    ratePerKmInr: 22,
    maxCapacityKg: 3000,
    description: 'Best for short local runs under 50 km',
  },
  'mini-truck': {
    label: 'Mini Truck (1.5–3 Ton)',
    ratePerKmInr: 28,
    maxCapacityKg: 3500,
    description: 'Balanced cost for regional mandis',
  },
  tempo: {
    label: 'Heavy Tempo / Lorry (5 Ton)',
    ratePerKmInr: 36,
    maxCapacityKg: 6000,
    description: 'Suitable for large bulk harvests & long hauls',
  },
};

const DEMAND_SCORE_MAP: Record<DemandLevel | 'Unavailable', number> = {
  High: 100,
  Steady: 76,
  Moderate: 52,
  Unavailable: 50,
};

export function toKg(quantity: number, unit: 'kg' | 'quintal'): number {
  if (!Number.isFinite(quantity) || quantity <= 0) return 0;
  return unit === 'quintal' ? quantity * 100 : quantity;
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function getSamplePriceForCrop(market: SampleMarketRecord, cropName: string): number {
  const exact = market.samplePricesPerKg[cropName];
  if (exact !== undefined) return exact;

  // Fallback deterministic sample price if farmer enters a custom crop name
  const normalized = cropName.trim().toLowerCase();
  let hash = 0;
  for (let i = 0; i < normalized.length; i += 1) {
    hash = (hash * 31 + normalized.charCodeAt(i)) % 45;
  }
  const baseMarketFactor =
    market.demandLevel === 'High' ? 4.2 : market.demandLevel === 'Steady' ? 2.4 : 0.8;
  return Number((24 + hash + baseMarketFactor).toFixed(2));
}

export function getDistanceKm(market: SampleMarketRecord, farmerLocation: string): number {
  if (market.distanceByOriginKm[farmerLocation] !== undefined) {
    return market.distanceByOriginKm[farmerLocation];
  }
  // Deterministic fallback distance for custom village/town names
  const seed = farmerLocation
    .trim()
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return 25 + ((seed + market.name.length * 7) % 145);
}

export function evaluateMarkets(
  crop: CropSubmission,
  vehicleType: VehicleType = 'mini-truck',
  customRatePerKm?: number
): MarketEvaluation[] {
  const quantityKg = Math.max(1, crop.quantityKg || toKg(crop.quantity, crop.unit));
  const vehicle = VEHICLE_RATES[vehicleType];
  const effectiveRate = customRatePerKm && customRatePerKm > 0 ? customRatePerKm : vehicle.ratePerKmInr;

  // Number of trips or load multiplier for very heavy quantities
  const loadFactor = Math.max(1, Math.ceil(quantityKg / vehicle.maxCapacityKg));

  const rawList = SAMPLE_MARKETS.map((market) => {
    const distanceKm = getDistanceKm(market, crop.farmerLocation);
    const samplePricePerKg = getSamplePriceForCrop(market, crop.cropName);
    const samplePricePerQuintal = Number((samplePricePerKg * 100).toFixed(0));
    const grossValueInr = Math.round(samplePricePerKg * quantityKg);

    // Round-trip fuel/driver estimation for hired agricultural haulage
    const transportCostInr = Math.round(distanceKm * effectiveRate * loadFactor);
    const loadingAndTollInr =
      market.baseLoadingFeeInr + (distanceKm > 80 ? 220 : distanceKm > 40 ? 110 : 0);
    const totalLogisticsInr = transportCostInr + loadingAndTollInr;
    const estimatedNetInr = Math.max(0, grossValueInr - totalLogisticsInr);
    const netPerKgInr = Number((estimatedNetInr / quantityKg).toFixed(2));

    return {
      market,
      distanceKm,
      samplePricePerKg,
      samplePricePerQuintal,
      grossValueInr,
      transportCostInr,
      loadingAndTollInr,
      totalLogisticsInr,
      estimatedNetInr,
      netPerKgInr,
    };
  });

  const maxNet = Math.max(...rawList.map((r) => r.estimatedNetInr), 1);
  const minDistance = Math.min(...rawList.map((r) => r.distanceKm));

  const scored: MarketEvaluation[] = rawList.map((item) => {
    const netScore = (item.estimatedNetInr / maxNet) * 65;
    const demandScore = (DEMAND_SCORE_MAP[item.market.demandLevel] / 100) * 23;
    const proximityScore = Math.max(0, (1 - item.distanceKm / 280) * 12);
    const recommendationScore = Math.round(netScore + demandScore + proximityScore);

    return {
      ...item,
      recommendationScore,
      recommendationTag: 'Alternative Option',
      reasons: [],
      tradeoffNote: '',
    };
  });

  // Sort by recommendation score descending
  scored.sort((a, b) => b.recommendationScore - a.recommendationScore);

  const bestNetId = [...scored].sort((a, b) => b.estimatedNetInr - a.estimatedNetInr)[0]?.market.id;
  const closestId = [...scored].sort((a, b) => a.distanceKm - b.distanceKm)[0]?.market.id;
  const highestDemandId = [...scored].sort(
    (a, b) => (b.market.activeSampleBuyers ?? 0) - (a.market.activeSampleBuyers ?? 0)
  )[0]?.market.id;

  const lowestNet = Math.min(...scored.map((s) => s.estimatedNetInr));

  return scored.map((item, idx) => {
    let recommendationTag: MarketEvaluation['recommendationTag'] = 'Alternative Option';
    if (item.market.id === bestNetId || idx === 0) {
      recommendationTag = 'Best Net Return';
    } else if (item.market.id === closestId) {
      recommendationTag = 'Closest Local Option';
    } else if (item.market.id === highestDemandId || item.market.demandLevel === 'High') {
      recommendationTag = 'High Buyer Demand';
    }

    const extraGain = item.estimatedNetInr - lowestNet;
    const reasons: string[] = [
      `Estimated net payout of ${formatInr(item.estimatedNetInr)} after deducting ${formatInr(item.totalLogisticsInr)} in transport and loading costs.`,
      `${item.market.demandLevel} sample buyer demand with ${item.market.activeSampleBuyers} active sample buyers (${item.market.paymentCycle}).`,
    ];

    if (extraGain > 0) {
      reasons.push(
        `Generates ${formatInr(extraGain)} more net realization compared to the lowest-net sample option.`
      );
    }

    if (item.distanceKm <= 45) {
      reasons.push(
        `Short ${item.distanceKm} km haul from ${crop.farmerLocation} minimizes spoilage risk and same-day turnaround time.`
      );
    }

    const tradeoffNote =
      item.distanceKm > 120
        ? `Longer ${item.distanceKm} km transit requires covered transport and early-morning dispatch.`
        : item.market.demandLevel === 'Moderate'
          ? 'Lower buyer volume means larger lots may take longer to clear.'
          : 'Balanced distance, buyer absorption, and predictable logistics cost.';

    return {
      ...item,
      recommendationTag,
      reasons,
      tradeoffNote,
    };
  });
}
