import { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Calculator,
  PhoneCall,
  Smartphone,
  TrendingUp,
  Truck,
  Users,
} from 'lucide-react';
import { motion } from 'motion/react';
import { SafeImage } from '../components/SafeImage';
import { SAMPLE_IMAGES } from '../data/sampleMarkets';
import { TRANSLATIONS } from '../i18n/translations';
import { AppPage, LanguageCode } from '../types/vilaipath';

interface HomePageProps {
  onNavigate: (page: AppPage) => void;
  language: LanguageCode;
}

export function HomePage({ onNavigate, language }: HomePageProps) {
  const [showIvrPreview, setShowIvrPreview] = useState(false);
  const t = TRANSLATIONS[language].home;

  const features = [
    {
      num: '01',
      title: 'Sample Market Price Comparison',
      desc: 'Compare quoted sample rates across nearby yards, cooperatives, and regional wholesale mandis side by side before dispatching your harvest.',
      icon: TrendingUp,
      span: 'md:col-span-2',
    },
    {
      num: '02',
      title: 'Buyer Demand Visibility',
      desc: 'Review sample buyer demand levels (High, Steady, Moderate) and active sample buyer counts to reduce unsold stock risk.',
      icon: BarChart3,
      span: 'md:col-span-1',
    },
    {
      num: '03',
      title: 'Estimated Transportation Cost',
      desc: 'Factor in distance from your village, vehicle type (tractor, mini truck, or tempo), and loading fees before leaving the farm.',
      icon: Truck,
      span: 'md:col-span-1',
    },
    {
      num: '04',
      title: 'Net Amount After Expenses',
      desc: 'See the estimated take-home amount after deducting haulage expenses, then review explainable market recommendations.',
      icon: Calculator,
      span: 'md:col-span-2',
    },
  ];

  const steps = [
    {
      step: '01',
      title: 'Enter Harvest Details',
      desc: 'Select your harvested crop, quantity in kg or quintals, village/district location, and optionally upload a crop photo or use voice input.',
      actionLabel: 'Open Crop Form',
      target: 'crop-details' as AppPage,
    },
    {
      step: '02',
      title: 'Compare Sample Markets',
      desc: 'Inspect sample prices, buyer demand, distance in km, and estimated transport costs in charts and clean comparison tables.',
      actionLabel: 'View Market Comparison',
      target: 'comparison' as AppPage,
    },
    {
      step: '03',
      title: 'Deduct Logistics & Haulage',
      desc: 'Adjust vehicle size or per-km freight rates to see how transportation costs impact gross earnings across short and long routes.',
      actionLabel: 'Open Dashboard',
      target: 'dashboard' as AppPage,
    },
    {
      step: '04',
      title: 'Review Market Recommendations',
      desc: 'Compare top recommended markets with plain-language explanations and listen to summaries aloud in your regional language.',
      actionLabel: 'See Recommendations',
      target: 'recommendation' as AppPage,
    },
  ];

  return (
    <div className="bg-white">
      {/* Hero Section */}
      <section className="border-b border-[#E2EFE5] bg-gradient-to-b from-[#F6FAF7] to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="lg:col-span-6 flex flex-col justify-center space-y-6"
            >
              <p className="text-sm font-medium text-[#15803D]">
                Agricultural Decision Support · Sample Demo Mode
              </p>

              <h1
                className="font-display font-bold text-[#122319] tracking-tight leading-[1.12] text-balance"
                style={{ fontSize: 'clamp(2.15rem, 3.6vw, 3.4rem)' }}
              >
                {t.projectTitle}
              </h1>

              <p className="text-lg sm:text-xl font-medium text-[#14532D]">
                {t.tagline}
              </p>

              <p className="text-base text-[#3E5949] leading-relaxed max-w-xl">
                {t.heroSummary}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('crop-details')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#14532D] text-white font-semibold text-sm sm:text-base hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#14532D]"
                >
                  <span>{t.primaryCta}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white text-[#14532D] border border-[#BBD6C2] font-semibold text-sm sm:text-base hover:bg-[#ECF5EE] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
                >
                  {t.secondaryCta}
                </button>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.08 }}
              className="lg:col-span-6"
            >
              <div className="h-full min-h-[260px] sm:min-h-[340px] rounded-2xl overflow-hidden border border-[#D4E5D8] bg-[#ECF5EE] shadow-sm">
                <SafeImage
                  src={SAMPLE_IMAGES.heroHarvest}
                  alt="Harvested crops and grain sacks on a sunlit South Indian farm ready for market transport"
                  className="w-full h-full object-cover aspect-video lg:aspect-auto"
                  fallbackTitle="VilaiPath Harvest Overview"
                />
              </div>
            </motion.div>
          </div>

          {/* 4-Column Sample Scenario Strip below Hero */}
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#D8E7DC] rounded-xl p-4">
              <p className="text-xs text-[#54705F]">Sample Crop Scenario</p>
              <p className="mt-1 font-display text-lg font-semibold text-[#122319] tabular-nums">
                25 Quintals Paddy
              </p>
              <p className="mt-0.5 text-xs text-[#466151]">Origin: Thanjavur (Demo)</p>
            </div>

            <div className="bg-white border border-[#D8E7DC] rounded-xl p-4">
              <p className="text-xs text-[#54705F]">Sample Price Range</p>
              <p className="mt-1 font-display text-lg font-semibold text-[#122319] font-mono-num">
                ₹22.80 – ₹26.10 / kg
              </p>
              <p className="mt-0.5 text-xs text-[#466151]">Across 6 sample markets</p>
            </div>

            <div className="bg-white border border-[#D8E7DC] rounded-xl p-4">
              <p className="text-xs text-[#54705F]">Sample Transport Estimate</p>
              <p className="mt-1 font-display text-lg font-semibold text-[#B45309] font-mono-num">
                ₹954 – ₹5,968
              </p>
              <p className="mt-0.5 text-xs text-[#466151]">Depends on km &amp; vehicle</p>
            </div>

            <div className="bg-[#ECF5EE] border border-[#CBE0D0] rounded-xl p-4">
              <p className="text-xs text-[#14532D] font-medium">Sample Top Net Gain</p>
              <p className="mt-1 font-display text-lg font-bold text-[#14532D] font-mono-num">
                +₹4,680 Net Difference
              </p>
              <p className="mt-0.5 text-xs text-[#2E4939]">After haulage deductions</p>
            </div>
          </div>
        </div>
      </section>

      {/* Short Project Introduction */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-b border-[#E9F2EB]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5">
            <p className="text-sm font-medium text-[#15803D]">Project Objective</p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#122319] tracking-tight text-balance">
              {t.introHeading}
            </h2>
          </div>
          <div className="lg:col-span-7 space-y-4 text-[#375242] text-base leading-relaxed">
            <p>{t.introBody}</p>
            <p>
              VilaiPath acts strictly as an information and price-discovery aid. It does not buy, sell, or broker agricultural produce — empowering farmers and village facilitators to evaluate real trade-offs with full transparency.
            </p>
          </div>
        </div>
      </section>

      {/* Key Features Section (Asymmetric Bento Grid) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-b border-[#E9F2EB]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-sm font-medium text-[#15803D]">What VilaiPath Evaluates</p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#122319] tracking-tight">
              {t.featuresHeading}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('comparison')}
            className="text-sm font-semibold text-[#14532D] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Explore Sample Comparison →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {features.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.num}
                className={`${feat.span} bg-white border border-[#D8E7DC] rounded-2xl p-6 hover:border-[#9EC9AA] transition-colors`}
              >
                <div className="flex items-center justify-between gap-4 mb-4">
                  <span className="font-mono-num text-sm font-semibold text-[#15803D]">
                    {feat.num}.
                  </span>
                  <div className="w-10 h-10 rounded-xl bg-[#ECF5EE] text-[#14532D] flex items-center justify-center">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                </div>
                <h3 className="font-display text-xl font-semibold text-[#122319]">
                  {feat.title}
                </h3>
                <p className="mt-2 text-sm sm:text-base text-[#466151] leading-relaxed">
                  {feat.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works Section */}
      <section className="bg-[#F6FAF7] border-b border-[#E2EFE5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="max-w-2xl mb-10">
            <p className="text-sm font-medium text-[#15803D]">Simple Farmer Workflow</p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#122319] tracking-tight">
              {t.howItWorksHeading}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {steps.map((item) => (
              <div
                key={item.step}
                className="bg-white border border-[#D8E7DC] rounded-2xl p-6 flex flex-col justify-between"
              >
                <div>
                  <span className="font-mono-num text-sm font-semibold text-[#14532D]">
                    Step {item.step}
                  </span>
                  <h3 className="mt-2 font-display text-lg font-semibold text-[#122319]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#466151] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
                <div className="mt-5 pt-4 border-t border-[#ECF3EE]">
                  <button
                    type="button"
                    onClick={() => onNavigate(item.target)}
                    className="text-sm font-semibold text-[#14532D] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>{item.actionLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Three Farmer Access Methods */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="max-w-3xl mb-10">
          <p className="text-sm font-medium text-[#15803D]">Inclusive Rural Reach</p>
          <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#122319] tracking-tight">
            {t.accessHeading}
          </h2>
          <p className="mt-2 text-base text-[#466151] leading-relaxed">
            {t.accessSubheading}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Method 1: Smartphone Users */}
          <div className="bg-white border border-[#D8E7DC] rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <div className="w-11 h-11 rounded-xl bg-[#ECF5EE] text-[#14532D] flex items-center justify-center mb-4">
                <Smartphone className="w-5 h-5" aria-hidden="true" />
              </div>
              <p className="text-xs font-medium text-[#15803D]">
                Access Method 01 · Active in Web Preview
              </p>
              <h3 className="mt-1 font-display text-xl font-semibold text-[#122319]">
                Smartphone Users
              </h3>
              <p className="mt-2 text-sm text-[#466151] leading-relaxed">
                Farmers with smartphones can open VilaiPath directly in a mobile browser, enter harvest quantities via keypad or voice input, switch regional languages, and listen to audio summaries.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-[#ECF3EE]">
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="w-full py-2.5 px-4 rounded-lg bg-[#14532D] text-white text-sm font-semibold hover:bg-[#166534] transition-colors cursor-pointer"
              >
                Open Farmer Dashboard
              </button>
            </div>
          </div>

          {/* Method 2: Basic Phone Users (Planned IVR) */}
          <div className="bg-[#F6FAF7] border border-[#D8E7DC] rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <div className="w-11 h-11 rounded-xl bg-white border border-[#D4E5D8] text-[#14532D] flex items-center justify-center mb-4">
                <PhoneCall className="w-5 h-5" aria-hidden="true" />
              </div>
              <p className="text-xs font-medium text-[#B45309]">
                Access Method 02 · Planned Future Phase
              </p>
              <h3 className="mt-1 font-display text-xl font-semibold text-[#122319]">
                Basic Phone Users (Planned IVR)
              </h3>
              <p className="mt-2 text-sm text-[#466151] leading-relaxed">
                For farmers using keypad feature phones without internet access, a toll-free Interactive Voice Response (IVR) phone system is planned for future deployment so price and net-return estimates can be heard over a regular voice call.
              </p>

              {showIvrPreview && (
                <div className="mt-4 p-3.5 rounded-xl bg-white border border-[#D4E5D8] text-xs text-[#2E4939] space-y-1.5">
                  <p className="font-semibold text-[#122319]">
                    Planned IVR Call Script Concept (Not Yet Connected):
                  </p>
                  <p>Press 1 for Tamil · Press 2 for Hindi · Press 3 for Telugu</p>
                  <p>Say crop name or press 1 for Paddy, 2 for Tomato, 3 for Turmeric.</p>
                  <p>Hear top 2 sample markets and estimated payout after transport.</p>
                </div>
              )}
            </div>
            <div className="mt-6 pt-4 border-t border-[#DCEAE0]">
              <button
                type="button"
                onClick={() => setShowIvrPreview((prev) => !prev)}
                className="w-full py-2.5 px-4 rounded-lg bg-white text-[#14532D] border border-[#BBD6C2] text-sm font-semibold hover:bg-[#ECF5EE] transition-colors cursor-pointer"
              >
                {showIvrPreview ? 'Hide Planned IVR Flow' : 'Preview Planned IVR Flow'}
              </button>
            </div>
          </div>

          {/* Method 3: Farmers Needing Assistance (Village Facilitator Portal) */}
          <div className="bg-white border border-[#D8E7DC] rounded-2xl overflow-hidden flex flex-col justify-between">
            <div>
              <div className="h-44 overflow-hidden border-b border-[#E2EFE5]">
                <SafeImage
                  src={SAMPLE_IMAGES.facilitatorDesk}
                  alt="Village facilitator helping a local farmer review crop market charts on a tablet"
                  className="w-full h-full object-cover"
                  fallbackTitle="Village Facilitator Desk"
                />
              </div>
              <div className="p-6 pb-4">
                <div className="flex items-center gap-2 text-xs font-medium text-[#15803D]">
                  <Users className="w-4 h-4" aria-hidden="true" />
                  <span>Access Method 03 · Assisted Mode Available</span>
                </div>
                <h3 className="mt-1 font-display text-xl font-semibold text-[#122319]">
                  Farmers Needing Assistance
                </h3>
                <p className="mt-2 text-sm text-[#466151] leading-relaxed">
                  Local panchayat staff, FPO volunteers, or KVK coordinators use the Village Facilitator Portal to look up sample market comparisons and print or read recommendations for farmers.
                </p>
              </div>
            </div>
            <div className="px-6 pb-6 pt-3 border-t border-[#ECF3EE]">
              <button
                type="button"
                onClick={() => onNavigate('facilitator')}
                className="w-full py-2.5 px-4 rounded-lg bg-[#14532D] text-white text-sm font-semibold hover:bg-[#166534] transition-colors cursor-pointer"
              >
                Open Village Facilitator Portal
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
