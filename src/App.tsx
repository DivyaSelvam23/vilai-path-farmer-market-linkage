import { useMemo, useState } from 'react';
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
import { evaluateMarkets } from './services/marketEngine';
import {
  AppPage,
  CropSubmission,
  FacilitatorSessionEntry,
  FarmerProfile,
  LanguageCode,
  VehicleType,
} from './types/vilaipath';

export default function App() {
  const [currentPage, setCurrentPage] = useState<AppPage>('home');
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [farmer, setFarmer] = useState<FarmerProfile>(DEFAULT_FARMER_PROFILE);
  const [activeCrop, setActiveCrop] = useState<CropSubmission>(DEFAULT_CROP_SUBMISSION);
  const [vehicleType, setVehicleType] = useState<VehicleType>('mini-truck');
  const [customRatePerKm, setCustomRatePerKm] = useState<string>('');
  const [facilitatorLogs, setFacilitatorLogs] = useState<FacilitatorSessionEntry[]>(
    INITIAL_FACILITATOR_LOGS
  );

  const parsedCustomRate = Number(customRatePerKm);
  const evaluations = useMemo(
    () =>
      evaluateMarkets(
        activeCrop,
        vehicleType,
        parsedCustomRate > 0 ? parsedCustomRate : undefined
      ),
    [activeCrop, vehicleType, parsedCustomRate]
  );

  const handleNavigate = (page: AppPage) => {
    setCurrentPage(page);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const topMarket = evaluations[0];
  const speechSummaryText = useMemo(() => {
    if (currentPage === 'home') {
      return 'Welcome to VilaiPath: Strengthening Market Linkages and Price Discovery for Farmers. Compare sample market prices, buyer demand, and transportation costs to estimate your net return.';
    }
    if (!topMarket) {
      return 'VilaiPath sample market summary.';
    }
    return `For ${activeCrop.quantity} ${activeCrop.unit} of ${activeCrop.cropName} from ${
      activeCrop.farmerLocation
    }, the top recommended sample market is ${topMarket.market.name.replace(
      ' (Sample)',
      ''
    )} at ${topMarket.samplePricePerKg} rupees per kilogram. Estimated net amount after ${
      topMarket.totalLogisticsInr
    } rupees in transport expenses is ${topMarket.estimatedNetInr} rupees.`;
  }, [currentPage, activeCrop, topMarket]);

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
            onUpdateFarmer={setFarmer}
            activeCrop={activeCrop}
            evaluations={evaluations}
            vehicleType={vehicleType}
            onVehicleChange={setVehicleType}
            onNavigate={handleNavigate}
            language={language}
          />
        )}

        {currentPage === 'crop-details' && (
          <CropDetailsPage
            activeCrop={activeCrop}
            onSaveCrop={setActiveCrop}
            onNavigate={handleNavigate}
            language={language}
          />
        )}

        {currentPage === 'comparison' && (
          <MarketComparisonPage
            activeCrop={activeCrop}
            evaluations={evaluations}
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
            onNavigate={handleNavigate}
            language={language}
          />
        )}

        {currentPage === 'facilitator' && (
          <FacilitatorPortalPage
            logs={facilitatorLogs}
            onAddLog={(entry) => setFacilitatorLogs((prev) => [entry, ...prev])}
            language={language}
          />
        )}
      </main>

      <Footer onNavigate={handleNavigate} language={language} />
    </div>
  );
}
