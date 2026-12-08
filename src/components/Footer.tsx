import { AppPage, LanguageCode } from '../types/vilaipath';
import { TRANSLATIONS } from '../i18n/translations';

interface FooterProps {
  onNavigate: (page: AppPage) => void;
  language: LanguageCode;
}

export function Footer({ onNavigate, language }: FooterProps) {
  const nav = TRANSLATIONS[language].nav;
  const f = TRANSLATIONS[language].footer;

  return (
    <footer className="bg-[#F6FAF7] border-t border-[#D8E7DC] mt-16 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-[#DCEAE0]">
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <svg
                width="24"
                height="24"
                viewBox="0 0 28 28"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <rect width="28" height="28" rx="7" fill="#14532D" />
                <path
                  d="M8.5 19.5C8.5 13.5 12.5 9.2 19.5 8.5C19.2 15.2 15.2 19.5 8.5 19.5Z"
                  fill="#86EFAC"
                />
              </svg>
              <span className="font-display text-lg font-bold text-[#14532D]">
                VilaiPath
              </span>
            </div>
            <p className="text-sm text-[#3E5949] max-w-md leading-relaxed">
              {f.description}
            </p>
            <p className="text-xs text-[#54705F]">{f.disclaimer}</p>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h3 className="text-sm font-semibold text-[#122319]">
              {f.platformPagesHeading}
            </h3>
            <ul className="space-y-2 text-sm text-[#466151]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="hover:text-[#14532D] transition-colors cursor-pointer"
                >
                  {nav.home}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="hover:text-[#14532D] transition-colors cursor-pointer"
                >
                  {nav.dashboard}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('crop-details')}
                  className="hover:text-[#14532D] transition-colors cursor-pointer"
                >
                  {nav.cropDetails}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('comparison')}
                  className="hover:text-[#14532D] transition-colors cursor-pointer"
                >
                  {nav.comparison}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('recommendation')}
                  className="hover:text-[#14532D] transition-colors cursor-pointer"
                >
                  {nav.recommendation}
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-2.5">
            <h3 className="text-sm font-semibold text-[#122319]">
              {f.architectureHeading}
            </h3>
            <p className="text-sm text-[#466151] leading-relaxed">
              {f.architectureDesc}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('facilitator')}
              className="text-sm font-semibold text-[#14532D] hover:underline cursor-pointer"
            >
              {f.openPortalPrefix} {nav.facilitatorCta} →
            </button>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#54705F]">
          <p>{f.bottomLeft}</p>
          <p>{f.bottomRight}</p>
        </div>
      </div>
    </footer>
  );
}
