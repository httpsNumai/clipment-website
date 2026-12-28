/** Words to try on the page. beats: how loud each part of the word is and when, for its picture on the tape. */
export const SAYINGS = [
  { lang: 'ar', text: 'صيدها!', length: 0.72, beats: [[0.2, 0.9, 0.15], [0.66, 1, 0.2]] },
  { lang: 'en', text: 'Clip that!', length: 0.66, beats: [[0.2, 0.86, 0.12], [0.64, 1, 0.18]] },
  { lang: 'es', text: '¡Guárdalo!', length: 0.82, beats: [[0.18, 1, 0.14], [0.5, 0.62, 0.09], [0.78, 0.8, 0.13]] },
] as const;
