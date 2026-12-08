import {
  DemandLevel,
  LanguageCode,
  MarketEvaluation,
  QuantityUnit,
  SampleMarketRecord,
  VehicleType,
} from '../types/vilaipath';
import { formatInr } from '../services/marketEngine';
import { SPEECH_LOCALES } from '../services/voiceService';
import { TRANSLATIONS } from './translations';

export function formatNumberForLocale(value: number, _language: LanguageCode): string {
  // Using Indian digit grouping (en-IN) keeps figures crisp and readable across all Indian regional scripts
  return new Intl.NumberFormat('en-IN').format(value);
}

export function formatCurrencyInr(amount: number, _language: LanguageCode): string {
  return formatInr(amount);
}

export function formatDateForLocale(dateStr: string | null | undefined, language: LanguageCode): string {
  if (!dateStr) return '';
  const trimmed = dateStr.trim();

  // Support YYYY-MM-DD and DD/MM/YYYY (AGMARKNET arrival date format)
  let parsed: Date | null = null;
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    const [y, m, d] = trimmed.slice(0, 10).split('-').map(Number);
    parsed = new Date(y, m - 1, d);
  } else if (/^\d{2}\/\d{2}\/\d{4}$/.test(trimmed)) {
    const [d, m, y] = trimmed.split('/').map(Number);
    parsed = new Date(y, m - 1, d);
  }

  if (!parsed || Number.isNaN(parsed.getTime())) {
    return trimmed;
  }

  try {
    return new Intl.DateTimeFormat(SPEECH_LOCALES[language], {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(parsed);
  } catch {
    return trimmed;
  }
}

export function localizeCropName(cropName: string, language: LanguageCode): string {
  return TRANSLATIONS[language].domain.crops[cropName] || cropName;
}

export function localizeLocationName(location: string, language: LanguageCode): string {
  return TRANSLATIONS[language].domain.locations[location] || location;
}

export function localizeStateName(state: string, language: LanguageCode): string {
  return TRANSLATIONS[language].domain.states[state] || state;
}

export function localizeDemandLevel(
  demand: DemandLevel | 'Unavailable',
  language: LanguageCode
): string {
  return TRANSLATIONS[language].domain.demandLevels[demand] || demand;
}

export function localizeRecommendationTag(
  tag: MarketEvaluation['recommendationTag'],
  language: LanguageCode
): string {
  return TRANSLATIONS[language].domain.recommendationTags[tag] || tag;
}

export function localizeMarketType(marketType: string, language: LanguageCode): string {
  return TRANSLATIONS[language].domain.marketTypes[marketType] || marketType;
}

export function localizeVehicle(
  vehicleType: VehicleType,
  language: LanguageCode
): { label: string; description: string } {
  return TRANSLATIONS[language].domain.vehicles[vehicleType];
}

export function localizeMarketName(
  market: Pick<SampleMarketRecord, 'id' | 'name'>,
  language: LanguageCode,
  stripSampleSuffix = false
): string {
  const mapped = TRANSLATIONS[language].domain.sampleMarkets[market.id]?.name;
  const resolved = mapped || market.name;
  if (stripSampleSuffix) {
    return resolved
      .replace(' (Sample)', '')
      .replace(' (மாதிரி)', '')
      .replace(' (नमूना)', '')
      .replace(' (నమూనా)', '')
      .replace(' (ಮಾದರಿ)', '');
  }
  return resolved;
}

export function localizeMarketDistrict(
  market: Pick<SampleMarketRecord, 'id' | 'district'>,
  language: LanguageCode
): string {
  return (
    TRANSLATIONS[language].domain.sampleMarkets[market.id]?.district ||
    localizeLocationName(market.district, language)
  );
}

export function localizePaymentCycle(
  market: Pick<SampleMarketRecord, 'id' | 'paymentCycle'>,
  language: LanguageCode
): string {
  return (
    TRANSLATIONS[language].domain.sampleMarkets[market.id]?.paymentCycle ||
    market.paymentCycle
  );
}

export function localizeMarketDataSource(
  market: Pick<SampleMarketRecord, 'isSampleData' | 'arrivalDate' | 'lastFetchedAt'>,
  language: LanguageCode
): string {
  const t = TRANSLATIONS[language].common;
  const lm = TRANSLATIONS[language].liveMarket;
  if (market.isSampleData === false) {
    const arrivalFmt = market.arrivalDate
      ? ` · ${t.arrivalLabel} ${formatDateForLocale(market.arrivalDate, language)}`
      : '';
    const fetchedFmt = market.lastFetchedAt
      ? ` · ${lm.fetchedAtLabel}: ${market.lastFetchedAt}`
      : '';
    return `${t.agmarknetLiveLabel}${arrivalFmt}${fetchedFmt}`;
  }
  return t.sampleDataLabel;
}

export function localizeUnitLabel(
  unit: QuantityUnit,
  language: LanguageCode,
  plural = false
): string {
  const t = TRANSLATIONS[language].common;
  if (unit === 'quintal') {
    return plural ? t.quintalsLabel : t.quintalUnit;
  }
  return t.kgUnit;
}

export function localizeEvaluationReasons(
  item: MarketEvaluation,
  originLocation: string,
  lowestNetInr: number,
  language: LanguageCode
): string[] {
  const domain = TRANSLATIONS[language].domain;
  const extraGain = item.estimatedNetInr - lowestNetInr;
  return domain.buildReasons({
    estimatedNetFmt: formatInr(item.estimatedNetInr),
    logisticsFmt: formatInr(item.totalLogisticsInr),
    demandLabel: localizeDemandLevel(item.market.demandLevel, language),
    activeBuyers: item.market.activeSampleBuyers,
    paymentCycle: localizePaymentCycle(item.market, language),
    extraGainFmt: extraGain > 0 ? formatInr(extraGain) : null,
    distanceKm: item.distanceKm,
    originLocation: localizeLocationName(originLocation, language),
    isSampleData: item.market.isSampleData,
    demandVerified: item.market.demandVerified,
    arrivalDate: item.market.arrivalDate
      ? formatDateForLocale(item.market.arrivalDate, language)
      : null,
    variety: item.market.variety,
  });
}

export function localizeTradeoffNote(
  item: MarketEvaluation,
  language: LanguageCode
): string {
  return TRANSLATIONS[language].domain.buildTradeoff({
    distanceKm: item.distanceKm,
    demandLevel: item.market.demandLevel,
  });
}

export function localizeRecommendedMarketTitle(
  marketName: string,
  language: LanguageCode
): string {
  const sampleMarkets = TRANSLATIONS[language].domain.sampleMarkets;
  const enSampleMarkets = TRANSLATIONS.en.domain.sampleMarkets;
  for (const [id, entry] of Object.entries(enSampleMarkets)) {
    if (entry.name === marketName) {
      return sampleMarkets[id]?.name || marketName;
    }
  }
  return marketName;
}

export function localizeApiNotice(
  notice: string | null | undefined,
  language: LanguageCode
): string | null {
  if (!notice) return null;
  if (language === 'en') return notice;
  const t = TRANSLATIONS[language].common;
  if (
    notice.includes('Flask backend not running locally') ||
    notice.includes('Flask backend is offline')
  ) {
    return t.offlineBackendNotice;
  }
  if (
    notice.includes('saved in browser demo session') ||
    notice.includes('Recorded in browser session memory')
  ) {
    return t.savedOfflineSessionNotice;
  }
  return notice;
}

export function localizeDataSourceLabel(
  sourceLabel: string | undefined,
  isDemoData: boolean,
  backendConnected: boolean,
  language: LanguageCode
): string {
  const t = TRANSLATIONS[language].common;
  if (!backendConnected) {
    return t.offlineDatasetLabel;
  }
  if (!isDemoData) {
    return t.flaskLiveLabel;
  }
  if (!sourceLabel || sourceLabel.includes('Sample / Demo')) {
    return t.flaskSampleLabel;
  }
  return sourceLabel;
}

const TODAY_WORD: Record<LanguageCode, string> = {
  en: 'Today',
  ta: 'இன்று',
  hi: 'आज',
  te: 'ఈరోజు',
  kn: 'ಇಂದು',
};

export function localizeAssistedAt(value: string, language: LanguageCode): string {
  if (language === 'en') return value;
  if (value.startsWith('Today,')) {
    return value.replace('Today,', `${TODAY_WORD[language]},`);
  }
  return value;
}

const DEFAULT_SAMPLE_NOTES_LOCALIZED: Record<LanguageCode, string> = {
  en: 'Sun-dried in courtyard, 13.5% estimated moisture (Sample entry)',
  ta: 'முற்றத்தில் வெயிலில் உலர்த்தப்பட்டது, மதிப்பிடப்பட்ட ஈரப்பதம் 13.5% (மாதிரி பதிவு)',
  hi: 'आंगन में धूप में सुखाया गया, अनुमानित नमी 13.5% (नमूना प्रविष्टि)',
  te: 'పెరట్లో ఎండబెట్టబడింది, అంచనా తేమ 13.5% (నమూనా నమోదు)',
  kn: 'ಅಂಗಳದಲ್ಲಿ ಬಿಸಿಲಿನಲ್ಲಿ ಒಣಗಿಸಲಾಗಿದೆ, ಅಂದಾಜು ತೇವಾಂಶ 13.5% (ಮಾದರಿ ನಮೂದು)',
};

export function localizeCropNotes(
  notes: string | undefined,
  language: LanguageCode
): string | undefined {
  if (!notes) return notes;
  if (notes === DEFAULT_SAMPLE_NOTES_LOCALIZED.en) {
    return DEFAULT_SAMPLE_NOTES_LOCALIZED[language];
  }
  return notes;
}

