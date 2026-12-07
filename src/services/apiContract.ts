import { CropSubmission, FacilitatorSessionEntry, MarketEvaluation, VehicleType } from '../types/vilaipath';
import { evaluateMarkets } from './marketEngine';

/**
 * Future Python Flask + MySQL Integration Layer
 * ---------------------------------------------------------
 * This module defines clean, strongly typed API contracts so the React frontend
 * can switch from client-side sample/demo computations to a Python Flask REST API
 * backed by MySQL without rewriting UI components.
 *
 * Current status: Client-side sample/demo mode ONLY.
 * No live backend, live mandi feed, or MySQL connection is active yet.
 */

export const API_CONFIG = {
  baseUrl: import.meta.env.VITE_FLASK_API_URL || 'http://localhost:5000/api',
  mode: 'SAMPLE_DEMO_FRONTEND' as const,
};

export const FUTURE_FLASK_ENDPOINTS = {
  submitCrop: 'POST /api/crops',
  compareMarkets: 'GET /api/markets/compare?crop=&qty_kg=&location=&vehicle=',
  recommendMarkets: 'POST /api/markets/recommend',
  facilitatorLogs: 'GET|POST /api/facilitator/logs',
} as const;

export async function fetchMarketComparisonsDemo(
  crop: CropSubmission,
  vehicleType: VehicleType,
  customRatePerKm?: number
): Promise<{
  isDemoData: true;
  sourceLabel: string;
  evaluations: MarketEvaluation[];
}> {
  // Future Flask integration point:
  // const res = await fetch(`${API_CONFIG.baseUrl}/markets/compare?...`);
  // return res.json();
  return {
    isDemoData: true,
    sourceLabel: 'Sample / Demo Dataset (Offline Academic Preview)',
    evaluations: evaluateMarkets(crop, vehicleType, customRatePerKm),
  };
}

export async function saveFacilitatorEntryDemo(
  entry: FacilitatorSessionEntry
): Promise<{ savedInSession: true; entry: FacilitatorSessionEntry }> {
  // Future Flask + MySQL integration point:
  // await fetch(`${API_CONFIG.baseUrl}/facilitator/logs`, { method: 'POST', body: JSON.stringify(entry) });
  return {
    savedInSession: true,
    entry,
  };
}
