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

  const featureMeta = [
    { icon: TrendingUp, span: 'md:col-span-2' },
    { icon: BarChart3, span: 'md:col-span-1' },
    { icon: Truck, span: 'md:col-span-1' },
    { icon: Calculator, span: 'md:col-span-2' },
  ];

  const stepTargets: AppPage[] = [
    'crop-details',
    'comparison',
    'dashboard',
    'recommendation',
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
              <p className="text-sm font-medium text-[#15803D]">{t.heroBadge}</p>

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
                  alt={t.heroImageAlt}
                  className="w-full h-full object-cover aspect-video lg:aspect-auto"
                  fallbackTitle={t.heroFallbackTitle}
                />
              </div>
            </motion.div>
          </div>

          {/* 4-Column Sample Scenario Strip below Hero */}
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#D8E7DC] rounded-xl p-4">
              <p className="text-xs text-[#54705F]">{t.stat1Label}</p>
              <p className="mt-1 font-display text-lg font-semibold text-[#122319] tabular-nums">
                {t.stat1Value}
              </p>
              <p className="mt-0.5 text-xs text-[#466151]">{t.stat1Sub}</p>
            </div>

            <div className="bg-white border border-[#D8E7DC] rounded-xl p-4">
              <p className="text-xs text-[#54705F]">{t.stat2Label}</p>
              <p className="mt-1 font-display text-lg font-semibold text-[#122319] font-mono-num">
                {t.stat2Value}
              </p>
              <p className="mt-0.5 text-xs text-[#466151]">{t.stat2Sub}</p>
            </div>

            <div className="bg-white border border-[#D8E7DC] rounded-xl p-4">
              <p className="text-xs text-[#54705F]">{t.stat3Label}</p>
              <p className="mt-1 font-display text-lg font-semibold text-[#B45309] font-mono-num">
                {t.stat3Value}
              </p>
              <p className="mt-0.5 text-xs text-[#466151]">{t.stat3Sub}</p>
            </div>

            <div className="bg-[#ECF5EE] border border-[#CBE0D0] rounded-xl p-4">
              <p className="text-xs text-[#14532D] font-medium">{t.stat4Label}</p>
              <p className="mt-1 font-display text-lg font-bold text-[#14532D] font-mono-num">
                {t.stat4Value}
              </p>
              <p className="mt-0.5 text-xs text-[#2E4939]">{t.stat4Sub}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Short Project Introduction */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-b border-[#E9F2EB]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5">
            <p className="text-sm font-medium text-[#15803D]">{t.introEyebrow}</p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#122319] tracking-tight text-balance">
              {t.introHeading}
            </h2>
          </div>
          <div className="lg:col-span-7 space-y-4 text-[#375242] text-base leading-relaxed">
            <p>{t.introBody}</p>
            <p>{t.introBodySecond}</p>
          </div>
        </div>
      </section>

      {/* Key Features Section (Asymmetric Bento Grid) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-b border-[#E9F2EB]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-sm font-medium text-[#15803D]">{t.featuresEyebrow}</p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#122319] tracking-tight">
              {t.featuresHeading}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('comparison')}
            className="text-sm font-semibold text-[#14532D] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.featuresExploreCta}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {t.features.map((feat, idx) => {
            const meta = featureMeta[idx] || featureMeta[0];
            const Icon = meta.icon;
            return (
              <div
                key={feat.num}
                className={`${meta.span} bg-white border border-[#D8E7DC] rounded-2xl p-6 hover:border-[#9EC9AA] transition-colors`}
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
            <p className="text-sm font-medium text-[#15803D]">{t.stepsEyebrow}</p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#122319] tracking-tight">
              {t.howItWorksHeading}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {t.steps.map((item, idx) => (
              <div
                key={item.step}
                className="bg-white border border-[#D8E7DC] rounded-2xl p-6 flex flex-col justify-between"
              >
                <div>
                  <span className="font-mono-num text-sm font-semibold text-[#14532D]">
                    {t.stepLabel} {item.step}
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
                    onClick={() => onNavigate(stepTargets[idx] || 'crop-details')}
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
          <p className="text-sm font-medium text-[#15803D]">{t.accessEyebrow}</p>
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
              <p className="text-xs font-medium text-[#15803D]">{t.method1Eyebrow}</p>
              <h3 className="mt-1 font-display text-xl font-semibold text-[#122319]">
                {t.method1Title}
              </h3>
              <p className="mt-2 text-sm text-[#466151] leading-relaxed">
                {t.method1Desc}
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-[#ECF3EE]">
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="w-full py-2.5 px-4 rounded-lg bg-[#14532D] text-white text-sm font-semibold hover:bg-[#166534] transition-colors cursor-pointer"
              >
                {t.method1Cta}
              </button>
            </div>
          </div>

          {/* Method 2: Basic Phone Users (Planned IVR) */}
          <div className="bg-[#F6FAF7] border border-[#D8E7DC] rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <div className="w-11 h-11 rounded-xl bg-white border border-[#D4E5D8] text-[#14532D] flex items-center justify-center mb-4">
                <PhoneCall className="w-5 h-5" aria-hidden="true" />
              </div>
              <p className="text-xs font-medium text-[#B45309]">{t.method2Eyebrow}</p>
              <h3 className="mt-1 font-display text-xl font-semibold text-[#122319]">
                {t.method2Title}
              </h3>
              <p className="mt-2 text-sm text-[#466151] leading-relaxed">
                {t.method2Desc}
              </p>

              {showIvrPreview && (
                <div className="mt-4 p-3.5 rounded-xl bg-white border border-[#D4E5D8] text-xs text-[#2E4939] space-y-1.5">
                  <p className="font-semibold text-[#122319]">
                    {t.method2IvrHeading}
                  </p>
                  <p>{t.method2IvrLine1}</p>
                  <p>{t.method2IvrLine2}</p>
                  <p>{t.method2IvrLine3}</p>
                </div>
              )}
            </div>
            <div className="mt-6 pt-4 border-t border-[#DCEAE0]">
              <button
                type="button"
                onClick={() => setShowIvrPreview((prev) => !prev)}
                className="w-full py-2.5 px-4 rounded-lg bg-white text-[#14532D] border border-[#BBD6C2] text-sm font-semibold hover:bg-[#ECF5EE] transition-colors cursor-pointer"
              >
                {showIvrPreview ? t.method2HideBtn : t.method2ShowBtn}
              </button>
            </div>
          </div>

          {/* Method 3: Farmers Needing Assistance (Village Facilitator Portal) */}
          <div className="bg-white border border-[#D8E7DC] rounded-2xl overflow-hidden flex flex-col justify-between">
            <div>
              <div className="h-44 overflow-hidden border-b border-[#E2EFE5]">
                <SafeImage
                  src={SAMPLE_IMAGES.facilitatorDesk}
                  alt={t.method3ImageAlt}
                  className="w-full h-full object-cover"
                  fallbackTitle={t.method3FallbackTitle}
                />
              </div>
              <div className="p-6 pb-4">
                <div className="flex items-center gap-2 text-xs font-medium text-[#15803D]">
                  <Users className="w-4 h-4" aria-hidden="true" />
                  <span>{t.method3Eyebrow}</span>
                </div>
                <h3 className="mt-1 font-display text-xl font-semibold text-[#122319]">
                  {t.method3Title}
                </h3>
                <p className="mt-2 text-sm text-[#466151] leading-relaxed">
                  {t.method3Desc}
                </p>
              </div>
            </div>
            <div className="px-6 pb-6 pt-3 border-t border-[#ECF3EE]">
              <button
                type="button"
                onClick={() => onNavigate('facilitator')}
                className="w-full py-2.5 px-4 rounded-lg bg-[#14532D] text-white text-sm font-semibold hover:bg-[#166534] transition-colors cursor-pointer"
              >
                {t.method3Cta}
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
