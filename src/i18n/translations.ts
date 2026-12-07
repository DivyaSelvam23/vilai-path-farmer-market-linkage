import { LanguageCode } from '../types/vilaipath';

export const LANGUAGE_OPTIONS: Array<{ code: LanguageCode; label: string; nativeName: string }> = [
  { code: 'en', label: 'English', nativeName: 'English' },
  { code: 'ta', label: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'hi', label: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'te', label: 'Telugu', nativeName: 'తెలుగు' },
  { code: 'kn', label: 'Kannada', nativeName: 'ಕನ್ನಡ' },
];

export interface TranslationBundle {
  nav: {
    home: string;
    dashboard: string;
    cropDetails: string;
    comparison: string;
    recommendation: string;
    facilitatorCta: string;
  };
  common: {
    sampleBannerTitle: string;
    sampleBannerDesc: string;
    notMarketplaceNote: string;
    listenSummary: string;
    stopListening: string;
    speechUnsupported: string;
    voiceInput: string;
    listeningNow: string;
    languageLabel: string;
  };
  home: {
    projectTitle: string;
    tagline: string;
    heroSummary: string;
    primaryCta: string;
    secondaryCta: string;
    introHeading: string;
    introBody: string;
    featuresHeading: string;
    howItWorksHeading: string;
    accessHeading: string;
    accessSubheading: string;
  };
  pages: {
    dashboardTitle: string;
    cropDetailsTitle: string;
    comparisonTitle: string;
    recommendationTitle: string;
    facilitatorTitle: string;
  };
}

const en: TranslationBundle = {
  nav: {
    home: 'Home',
    dashboard: 'Dashboard',
    cropDetails: 'Crop Details',
    comparison: 'Compare',
    recommendation: 'Recommend',
    facilitatorCta: 'Facilitator Portal',
  },
  common: {
    sampleBannerTitle: 'Sample / Demo Market Data Only',
    sampleBannerDesc:
      'All prices, buyer counts, and transport estimates shown are sample academic data — not live market prices.',
    notMarketplaceNote:
      'Decision-support tool only: VilaiPath helps farmers compare markets and does not directly buy or sell crops.',
    listenSummary: 'Read Summary Aloud',
    stopListening: 'Stop Audio',
    speechUnsupported: 'Text-to-speech is not supported in this browser.',
    voiceInput: 'Voice Input',
    listeningNow: 'Listening...',
    languageLabel: 'Regional Language',
  },
  home: {
    projectTitle: 'Strengthening Market Linkages & Price Discovery for Farmers',
    tagline: 'Helping Farmers Find the Right Market at the Right Price.',
    heroSummary:
      'Compare sample mandi prices, buyer demand, and estimated transport costs in one clear view so farmers see what they actually take home after travel expenses.',
    primaryCta: 'Enter Harvest Details',
    secondaryCta: 'Open Farmer Dashboard',
    introHeading: 'Why Net Realization Matters More Than Headline Price',
    introBody:
      'After harvesting, selling at the nearest mandi is not always best — and the highest quoted price far away can shrink after diesel, loading, and transit losses. VilaiPath calculates estimated net return after transportation so farmers can make informed selling decisions.',
    featuresHeading: 'Core Decision-Support Capabilities',
    howItWorksHeading: 'How VilaiPath Works in Four Simple Steps',
    accessHeading: 'Three Access Methods Built for Every Farmer',
    accessSubheading:
      'Designed so farmers can check market comparisons directly on a smartphone, through planned voice calls on basic phones, or with help at a village desk.',
  },
  pages: {
    dashboardTitle: 'Farmer Dashboard',
    cropDetailsTitle: 'Harvested Crop Details',
    comparisonTitle: 'Market Price & Transport Comparison',
    recommendationTitle: 'Market Recommendation & Side-by-Side Analysis',
    facilitatorTitle: 'Village Facilitator Portal',
  },
};

const ta: TranslationBundle = {
  nav: {
    home: 'முகப்பு',
    dashboard: 'டாஷ்போர்டு',
    cropDetails: 'பயிர் விவரம்',
    comparison: 'சந்தை ஒப்பீடு',
    recommendation: 'பரிந்துரை',
    facilitatorCta: 'உதவியாளர் தளம்',
  },
  common: {
    sampleBannerTitle: 'மாதிரி / டெமோ சந்தை தரவு மட்டுமே',
    sampleBannerDesc:
      'காட்டப்படும் விலைகள், வாங்குநர் தேவை மற்றும் போக்குவரத்து செலவுகள் கல்வி மாதிரி தரவுகளே — நேரடி சந்தை விலைகள் அல்ல.',
    notMarketplaceNote:
      'முடிவெடுக்க உதவும் தளம் மட்டுமே: VilaiPath நேரடியாக பயிர்களை வாங்கவோ விற்கவோ செய்யாது.',
    listenSummary: 'ஒலி மூலம் கேட்க',
    stopListening: 'ஒலியை நிறுத்து',
    speechUnsupported: 'இந்த உலாவியில் ஒலி வாசிப்பு ஆதரிக்கப்படவில்லை.',
    voiceInput: 'குரல் உள்ளீடு',
    listeningNow: 'கேட்கிறது...',
    languageLabel: 'பிராந்திய மொழி',
  },
  home: {
    projectTitle: 'விவசாயிகளுக்கான சந்தை இணைப்பு & விலை கண்டறிதலை வலுப்படுத்துதல்',
    tagline: 'சரியான விலையில் சரியான சந்தையை விவசாயிகள் கண்டறிய உதவுகிறது.',
    heroSummary:
      'அறுவடை செய்த பயிர்களுக்கு மாதிரி சந்தை விலைகள், வாங்குநர் தேவை மற்றும் போக்குவரத்து செலவுக்குப் பிந்தைய நிகர வருமானத்தை எளிதாக ஒப்பிடுங்கள்.',
    primaryCta: 'பயிர் விவரம் உள்ளிடவும்',
    secondaryCta: 'விவசாயி டாஷ்போர்டு',
    introHeading: 'போக்குவரத்து செலவுக்குப் பிந்தைய நிகர வருமானமே முக்கியம்',
    introBody:
      'அதிக விலை சொல்லும் தூரத்து சந்தை சில நேரங்களில் போக்குவரத்து செலவால் குறைந்த லாபமே தரலாம். VilaiPath போக்குவரத்து செலவை கழித்து நிகர தொகையை தெளிவாகக் காட்டுகிறது.',
    featuresHeading: 'முக்கிய அம்சங்கள்',
    howItWorksHeading: 'VilaiPath செயல்படும் 4 எளிய படிகள்',
    accessHeading: 'அனைத்து விவசாயிகளுக்கும் மூன்று அணுகல் முறைகள்',
    accessSubheading:
      'ஸ்மார்ட்போன், சாதாரண தொலைபேசி (திட்டமிடப்பட்ட IVR), மற்றும் கிராம உதவியாளர் மையம் வழியாக சந்தை தகவல்களைப் பெறலாம்.',
  },
  pages: {
    dashboardTitle: 'விவசாயி டாஷ்போர்டு',
    cropDetailsTitle: 'அறுவடை பயிர் விவரங்கள்',
    comparisonTitle: 'சந்தை விலை & போக்குவரத்து ஒப்பீடு',
    recommendationTitle: 'சிறந்த சந்தை பரிந்துரை',
    facilitatorTitle: 'கிராம உதவியாளர் தளம்',
  },
};

const hi: TranslationBundle = {
  nav: {
    home: 'होम',
    dashboard: 'डैशबोर्ड',
    cropDetails: 'फसल विवरण',
    comparison: 'बाज़ार तुलना',
    recommendation: 'सुझाव',
    facilitatorCta: 'ग्राम सहायक पोर्टल',
  },
  common: {
    sampleBannerTitle: 'केवल नमूना / डेमो बाज़ार डेटा',
    sampleBannerDesc:
      'यहाँ दिखाए गए मूल्य, खरीदार मांग और परिवहन खर्च केवल शैक्षणिक डेमो डेटा हैं — वास्तविक लाइव मंडी भाव नहीं।',
    notMarketplaceNote:
      'केवल निर्णय-सहायता मंच: VilaiPath सीधे फसल खरीदता या बेचता नहीं है।',
    listenSummary: 'सारांश सुनें',
    stopListening: 'ऑडियो रोकें',
    speechUnsupported: 'इस ब्राउज़र में टेक्स्ट-टू-स्पीच समर्थित नहीं है।',
    voiceInput: 'आवाज़ से लिखें',
    listeningNow: 'सुन रहा है...',
    languageLabel: 'क्षेत्रीय भाषा',
  },
  home: {
    projectTitle: 'किसानों के लिए बाज़ार जुड़ाव और मूल्य खोज को मज़बूत बनाना',
    tagline: 'किसानों को सही कीमत पर सही बाज़ार खोजने में मदद।',
    heroSummary:
      'कटाई के बाद फसल के नमूना मंडी भाव, खरीदार मांग और परिवहन खर्च घटाकर अनुमानित शुद्ध आय एक साथ देखें।',
    primaryCta: 'फसल विवरण दर्ज करें',
    secondaryCta: 'किसान डैशबोर्ड खोलें',
    introHeading: 'परिवहन खर्च के बाद शुद्ध राशि क्यों ज़रूरी है',
    introBody:
      'अधिक मंडी भाव वाली दूर की मंडी में भाड़ा और लोडिंग खर्च ज़्यादा हो सकता है। VilaiPath परिवहन व्यय घटाकर वास्तविक अनुमानित आय दिखाता है।',
    featuresHeading: 'मुख्य निर्णय-सहायता सुविधाएँ',
    howItWorksHeading: 'चार आसान चरणों में VilaiPath कैसे काम करता है',
    accessHeading: 'हर किसान के लिए तीन पहुँच माध्यम',
    accessSubheading:
      'स्मार्टफोन वेब ऐप, सामान्य फोन के लिए प्रस्तावित IVR कॉल सुविधा, और ग्राम सहायक पोर्टल के साथ।',
  },
  pages: {
    dashboardTitle: 'किसान डैशबोर्ड',
    cropDetailsTitle: 'कटाई फसल का विवरण',
    comparisonTitle: 'बाज़ार मूल्य और परिवहन तुलना',
    recommendationTitle: 'बाज़ार अनुशंसा और तुलना',
    facilitatorTitle: 'ग्राम सहायक पोर्टल',
  },
};

const te: TranslationBundle = {
  nav: {
    home: 'హోమ్',
    dashboard: 'డ్యాష్‌బోర్డ్',
    cropDetails: 'పంట వివరాలు',
    comparison: 'మార్కెట్ పోలిక',
    recommendation: 'సిఫార్సు',
    facilitatorCta: 'గ్రామ సహాయ పోర్టల్',
  },
  common: {
    sampleBannerTitle: 'నమూనా / డెమో మార్కెట్ డేటా మాత్రమే',
    sampleBannerDesc:
      'చూపబడిన ధరలు, కొనుగోలుదారుల డిమాండ్ మరియు రవాణా ఖర్చులు విద్యా ప్రదర్శన కోసం నమూనా డేటా మాత్రమే — ప్రత్యక్ష మార్కెట్ ధరలు కావు.',
    notMarketplaceNote:
      'నిర్ణయ సహాయ వేదిక మాత్రమే: VilaiPath నేరుగా పంటలను కొనదు లేదా అమ్మదు.',
    listenSummary: 'సారాంశం వినండి',
    stopListening: 'ఆడియో ఆపండి',
    speechUnsupported: 'ఈ బ్రౌజర్‌లో టెక్స్ట్-టు-స్పీచ్ సపోర్ట్ లేదు.',
    voiceInput: 'వాయిస్ ఇన్‌పుట్',
    listeningNow: 'వింటోంది...',
    languageLabel: 'ప్రాంతీయ భాష',
  },
  home: {
    projectTitle: 'రైతుల కోసం మార్కెట్ అనుసంధానం & ధర గుర్తింపును బలోపేతం చేయడం',
    tagline: 'రైతులకు సరైన ధరకు సరైన మార్కెట్ కనుగొనడంలో సహాయం.',
    heroSummary:
      'కోత తర్వాత పంటలకు నమూనా మార్కెట్ ధరలు, కొనుగోలుదారుల డిమాండ్ మరియు రవాణా ఖర్చు తర్వాత నికర మొత్తాన్ని సులభంగా పోల్చండి.',
    primaryCta: 'పంట వివరాలు నమోదు చేయండి',
    secondaryCta: 'రైతు డ్యాష్‌బోర్డ్ తెరవండి',
    introHeading: 'రవాణా ఖర్చు తర్వాత నికర మొత్తం ఎందుకు ముఖ్యం',
    introBody:
      'దూర మార్కెట్లో అధిక ధర కనిపించినా రవాణా ఖర్చు ఎక్కువ కావచ్చు. VilaiPath రవాణా ఖర్చులను తీసివేసి స్పష్టమైన నికర అంచనా చూపుతుంది.',
    featuresHeading: 'ప్రధాన ఫీచర్లు',
    howItWorksHeading: 'నాలుగు సులభమైన దశల్లో VilaiPath',
    accessHeading: 'ప్రతి రైతుకు మూడు యాక్సెస్ పద్ధతులు',
    accessSubheading:
      'స్మార్ట్‌ఫోన్ వెబ్ యాప్, సాధారణ ఫోన్‌ల కోసం ప్రతిపాదిత IVR వాయిస్ సహాయం, మరియు గ్రామ సహాయ పోర్టల్.',
  },
  pages: {
    dashboardTitle: 'రైతు డ్యాష్‌బోర్డ్',
    cropDetailsTitle: 'కోసిన పంట వివరాలు',
    comparisonTitle: 'మార్కెట్ ధర & రవాణా పోలిక',
    recommendationTitle: 'మార్కెట్ సిఫార్సు విశ్లేషణ',
    facilitatorTitle: 'గ్రామ సహాయ పోర్టల్',
  },
};

const kn: TranslationBundle = {
  nav: {
    home: 'ಮುಖಪುಟ',
    dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    cropDetails: 'ಬೆಳೆ ವಿವರ',
    comparison: 'ಮಾರುಕಟ್ಟೆ ಹೋಲಿಕೆ',
    recommendation: 'ಶಿಫಾರಸು',
    facilitatorCta: 'ಗ್ರಾಮ ಸಹಾಯಕ ಪೋರ್ಟಲ್',
  },
  common: {
    sampleBannerTitle: 'ಮಾದರಿ / ಡೆಮೊ ಮಾರುಕಟ್ಟೆ ಡೇಟಾ ಮಾತ್ರ',
    sampleBannerDesc:
      'ತೋರಿಸಲಾದ ಬೆಲೆಗಳು, ಖರೀದಿದಾರರ ಬೇಡಿಕೆ ಮತ್ತು ಸಾರಿಗೆ ವೆಚ್ಚಗಳು ಶೈಕ್ಷಣಿಕ ಮಾದರಿ ಡೇಟಾ ಮಾತ್ರ — ನೈಜ-ಸಮಯದ ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳಲ್ಲ.',
    notMarketplaceNote:
      'ನಿರ್ಧಾರ-ಬೆಂಬಲ ವೇದಿಕೆ ಮಾತ್ರ: VilaiPath ನೇರವಾಗಿ ಬೆಳೆಗಳನ್ನು ಖರೀದಿಸುವುದಿಲ್ಲ ಅಥವಾ ಮಾರಾಟ ಮಾಡುವುದಿಲ್ಲ.',
    listenSummary: 'ಸಾರಾಂಶ ಕೇಳಿ',
    stopListening: 'ಆಡಿಯೋ ನಿಲ್ಲಿಸಿ',
    speechUnsupported: 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಓದುವಿಕೆ ಬೆಂಬಲಿತವಾಗಿಲ್ಲ.',
    voiceInput: 'ಧ್ವನಿ ಇನ್‌ಪುಟ್',
    listeningNow: 'ಕೇಳುತ್ತಿದೆ...',
    languageLabel: 'ಪ್ರಾದೇಶಿಕ ಭಾಷೆ',
  },
  home: {
    projectTitle: 'ರೈತರಿಗಾಗಿ ಮಾರುಕಟ್ಟೆ ಸಂಪರ್ಕ ಮತ್ತು ಬೆಲೆ ಪತ್ತೆಯನ್ನು ಬಲಪಡಿಸುವುದು',
    tagline: 'ರೈತರಿಗೆ ಸರಿಯಾದ ಬೆಲೆಗೆ ಸರಿಯಾದ ಮಾರುಕಟ್ಟೆಯನ್ನು ಹುಡುಕಲು ಸಹಾಯ.',
    heroSummary:
      'ಕೊಯ್ಲು ಮಾಡಿದ ಬೆಳೆಗಳಿಗೆ ಮಾದರಿ ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳು, ಖರೀದಿದಾರರ ಬೇಡಿಕೆ ಮತ್ತು ಸಾರಿಗೆ ವೆಚ್ಚದ ನಂತರದ ನಿವ್ವಳ ಮೊತ್ತವನ್ನು ಹೋಲಿಸಿ.',
    primaryCta: 'ಬೆಳೆ ವಿವರ ನಮೂದಿಸಿ',
    secondaryCta: 'ರೈತ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯಿರಿ',
    introHeading: 'ಸಾರಿಗೆ ವೆಚ್ಚದ ನಂತರದ ನಿವ್ವಳ ಮೊತ್ತ ಏಕೆ ಮುಖ್ಯ',
    introBody:
      'ದೂರದ ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ಹೆಚ್ಚಿನ ಬೆಲೆ ಇದ್ದರೂ ಸಾರಿಗೆ ವೆಚ್ಚ ಹೆಚ್ಚಾಗಬಹುದು. VilaiPath ಸಾರಿಗೆ ವೆಚ್ಚವನ್ನು ಕಳೆದು ನಿವ್ವಳ ಅಂದಾಜು ತೋರಿಸುತ್ತದೆ.',
    featuresHeading: 'ಪ್ರಮುಖ ವೈಶಿಷ್ಟ್ಯಗಳು',
    howItWorksHeading: 'ನಾಲ್ಕು ಸರಳ ಹಂತಗಳಲ್ಲಿ VilaiPath',
    accessHeading: 'ಪ್ರತಿ ರೈತರಿಗೆ ಮೂರು ಪ್ರವೇಶ ವಿಧಾನಗಳು',
    accessSubheading:
      'ಸ್ಮಾರ್ಟ್‌ಫೋನ್ ವೆಬ್ ಆ್ಯಪ್, ಸಾಮಾನ್ಯ ಫೋನ್‌ಗಳಿಗೆ ಯೋಜಿತ IVR ಧ್ವನಿ ಕರೆ, ಮತ್ತು ಗ್ರಾಮ ಸಹಾಯಕ ಪೋರ್ಟಲ್.',
  },
  pages: {
    dashboardTitle: 'ರೈತ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    cropDetailsTitle: 'ಕೊಯ್ಲು ಮಾಡಿದ ಬೆಳೆ ವಿವರಗಳು',
    comparisonTitle: 'ಮಾರುಕಟ್ಟೆ ಬೆಲೆ ಮತ್ತು ಸಾರಿಗೆ ಹೋಲಿಕೆ',
    recommendationTitle: 'ಮಾರುಕಟ್ಟೆ ಶಿಫಾರಸು ವಿಶ್ಲೇಷಣೆ',
    facilitatorTitle: 'ಗ್ರಾಮ ಸಹಾಯಕ ಪೋರ್ಟಲ್',
  },
};

export const TRANSLATIONS: Record<LanguageCode, TranslationBundle> = {
  en,
  ta,
  hi,
  te,
  kn,
};
