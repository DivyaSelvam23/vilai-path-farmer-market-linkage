import { LanguageCode } from '../types/vilaipath';
import { en } from './en';
import { hi } from './hi';
import { kn } from './kn';
import { ta } from './ta';
import { te } from './te';
import { TranslationBundle } from './types';

export type { TranslationBundle } from './types';

export const LANGUAGE_OPTIONS: Array<{ code: LanguageCode; label: string; nativeName: string }> = [
  { code: 'en', label: 'English', nativeName: 'English' },
  { code: 'ta', label: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'hi', label: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'te', label: 'Telugu', nativeName: 'తెలుగు' },
  { code: 'kn', label: 'Kannada', nativeName: 'ಕನ್ನಡ' },
];

export const TRANSLATIONS: Record<LanguageCode, TranslationBundle> = {
  en,
  ta,
  hi,
  te,
  kn,
};
