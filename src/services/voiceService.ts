import { FARMER_LOCATIONS, SUPPORTED_CROPS } from '../data/sampleMarkets';
import { LanguageCode } from '../types/vilaipath';

export const SPEECH_LOCALES: Record<LanguageCode, string> = {
  en: 'en-IN',
  ta: 'ta-IN',
  hi: 'hi-IN',
  te: 'te-IN',
  kn: 'kn-IN',
};

const VOICE_NAME_HINTS: Record<LanguageCode, string[]> = {
  en: ['english', 'india', 'en-in', 'en-gb', 'en-us'],
  ta: ['tamil', 'தமிழ்', 'valluvar', 'pallavi', 'shruti', 'ta-in'],
  hi: ['hindi', 'हिन्दी', 'हिंदी', 'swara', 'madhur', 'lekha', 'hemant', 'kalpana', 'hi-in'],
  te: ['telugu', 'తెలుగు', 'mohan', 'shruti', 'chitra', 'te-in'],
  kn: ['kannada', 'ಕನ್ನಡ', 'gagana', 'sapna', 'kn-in'],
};

export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

export function stopSpeaking(): void {
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
}

export async function getAvailableVoicesAsync(): Promise<SpeechSynthesisVoice[]> {
  if (!isSpeechSynthesisSupported()) return [];

  const initial = window.speechSynthesis.getVoices();
  if (initial.length > 0) return initial;

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.speechSynthesis.removeEventListener('voiceschanged', onVoicesChanged);
      resolve(window.speechSynthesis.getVoices());
    };
    const onVoicesChanged = () => finish();

    window.speechSynthesis.addEventListener('voiceschanged', onVoicesChanged);
    window.setTimeout(finish, 350);
  });
}

export function findVoiceForLanguage(
  voices: SpeechSynthesisVoice[],
  language: LanguageCode
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;

  const targetLocale = SPEECH_LOCALES[language].toLowerCase();
  const baseCode = language.toLowerCase();
  const hints = VOICE_NAME_HINTS[language];

  // 1. Exact BCP-47 locale match (e.g., ta-IN, hi-IN, te-IN, kn-IN)
  const exactMatch = voices.find((v) => v.lang.toLowerCase().replace('_', '-') === targetLocale);
  if (exactMatch) return exactMatch;

  // 2. Language prefix match (e.g., ta, ta-LK, hi, te, kn)
  const prefixMatch = voices.find((v) => {
    const norm = v.lang.toLowerCase().replace('_', '-');
    return norm === baseCode || norm.startsWith(`${baseCode}-`);
  });
  if (prefixMatch) return prefixMatch;

  // 3. Voice name hint match (some engines expose localized voice names)
  const nameMatch = voices.find((v) => {
    const lowerName = v.name.toLowerCase();
    return hints.some((hint) => lowerName.includes(hint));
  });
  return nameMatch || null;
}

export interface SpeakOptions {
  text: string;
  language: LanguageCode;
  unsupportedMessage: string;
  missingVoiceMessage: string;
  playbackErrorMessage: string;
  onStart?: () => void;
  onEnd?: () => void;
  onNotice?: (message: string) => void;
}

export async function speakInLanguage({
  text,
  language,
  unsupportedMessage,
  missingVoiceMessage,
  playbackErrorMessage,
  onStart,
  onEnd,
  onNotice,
}: SpeakOptions): Promise<void> {
  if (!isSpeechSynthesisSupported()) {
    onNotice?.(unsupportedMessage);
    onEnd?.();
    return;
  }

  window.speechSynthesis.cancel();

  const voices = await getAvailableVoicesAsync();
  const matchedVoice = findVoiceForLanguage(voices, language);

  // If browser reports available voices (e.g., English voices on desktop) and NONE
  // support the selected regional language, notify clearly instead of reading English/garbled text.
  if (voices.length > 0 && !matchedVoice) {
    onNotice?.(missingVoiceMessage);
    onEnd?.();
    return;
  }

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = SPEECH_LOCALES[language];
  if (matchedVoice) {
    utterance.voice = matchedVoice;
  }
  utterance.rate = 0.94;

  utterance.onend = () => {
    onEnd?.();
  };
  utterance.onerror = () => {
    onEnd?.();
    onNotice?.(playbackErrorMessage);
  };

  onStart?.();
  window.speechSynthesis.speak(utterance);
}

// Spoken aliases across English, Tamil, Hindi, Telugu, Kannada for Web Speech Recognition matching
const CROP_SPOKEN_ALIASES: Record<string, string[]> = {
  Paddy: ['paddy', 'rice', 'நெல்', 'அரிசி', 'धान', 'चावल', 'వరి', 'బియ్యం', 'ಭತ್ತ', 'ಅಕ್ಕಿ'],
  Tomato: ['tomato', 'tomatoes', 'தக்காளி', 'टमाटर', 'టమాటా', 'టమోటా', 'ಟೊಮೆಟೊ', 'ಟೊಮೇಟೊ'],
  Turmeric: ['turmeric', 'மஞ்சள்', 'हल्दी', 'పసుపు', 'ಅರಿಶಿನ'],
  'Red Onion': ['red onion', 'onion', 'onions', 'வெங்காயம்', 'சின்ன வெங்காயம்', 'பல்லாரி', 'प्याज', 'लाल प्याज', 'ఉల్లిపాయ', 'ఎర్ర ఉల్లిపాయ', 'ಈರುಳ್ಳಿ', 'ಕೆಂಪು ಈರುಳ್ಳಿ'],
  Groundnut: ['groundnut', 'peanut', 'peanuts', 'நிலக்கடலை', 'கடலை', 'मूंगफली', 'వేరుశనగ', 'ಶೇಂಗಾ', 'ಕಡಲೆಕಾಯಿ'],
  Maize: ['maize', 'corn', 'மக்காச்சோளம்', 'சோளம்', 'मक्का', 'भुट्टा', 'మొక్కజొన్న', 'ಮೆಕ್ಕೆಜೋಳ'],
  Banana: ['banana', 'bananas', 'வாழை', 'வாழைப்பழம்', 'केला', 'అరటి', 'అరటిపండు', 'ಬಾಳೆ', 'ಬಾಳೆಹಣ್ಣು'],
};

const LOCATION_SPOKEN_ALIASES: Record<string, string[]> = {
  Thanjavur: ['thanjavur', 'tanjore', 'தஞ்சாவூர்', 'தஞ்சை', 'तंजावुर', 'తంజావూరు', 'ತಂಜಾವೂರು'],
  Kumbakonam: ['kumbakonam', 'கும்பகோணம்', 'कुंभकोणम', 'కుంభకోణం', 'ಕುಂಭಕೋಣಂ'],
  Tiruchirappalli: ['tiruchirappalli', 'trichy', 'திருச்சிராப்பள்ளி', 'திருச்சி', 'तिरुचिरापल्ली', 'त्रिची', 'తిరుచిరాపల్లి', 'ತಿರುಚಿರಾಪಳ್ಳಿ'],
  Erode: ['erode', 'ஈரோடு', 'इरोड', 'ఈరోడ్', 'ಈರೋಡ್'],
  Salem: ['salem', 'சேலம்', 'सेलम', 'சேலம', 'సేలం', 'ಸೇಲಂ'],
  Coimbatore: ['coimbatore', 'kovai', 'கோயம்புத்தூர்', 'கோவை', 'कोयंबटूर', 'కోయంబత్తూరు', 'ಕೊಯಮತ್ತೂರು'],
  Madurai: ['madurai', 'மதுரை', 'मदुरै', 'మధురై', 'ಮಧುರೈ'],
  Pollachi: ['pollachi', 'பொள்ளாச்சி', 'पोलाची', 'పొల్లాచ్చి', 'ಪೊಲ್ಲಾಚಿ'],
};

export function matchSpokenCrop(transcript: string): string | null {
  const lower = transcript.trim().toLowerCase();
  if (!lower) return null;

  const exactEnglish = SUPPORTED_CROPS.find((c) => c.toLowerCase() === lower);
  if (exactEnglish) return exactEnglish;

  for (const [canonical, aliases] of Object.entries(CROP_SPOKEN_ALIASES)) {
    if (aliases.some((alias) => lower.includes(alias.toLowerCase()))) {
      return canonical;
    }
  }
  return null;
}

export function matchSpokenLocation(transcript: string): string | null {
  const lower = transcript.trim().toLowerCase();
  if (!lower) return null;

  const exactEnglish = FARMER_LOCATIONS.find((l) => l.toLowerCase() === lower);
  if (exactEnglish) return exactEnglish;

  for (const [canonical, aliases] of Object.entries(LOCATION_SPOKEN_ALIASES)) {
    if (aliases.some((alias) => lower.includes(alias.toLowerCase()))) {
      return canonical;
    }
  }
  return null;
}
