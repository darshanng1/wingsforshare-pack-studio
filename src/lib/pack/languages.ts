export type LabelLang = "en" | "kn" | "hi" | "ta" | "te";

export interface LangMeta {
  id: LabelLang;
  label: string;
  native: string;
  fontFamily: string;
  sampleBrand: string;
  sampleSubtitle: string;
  sampleWeight: string;
  sampleExtraRow: string;
}

export const LABEL_LANGUAGES: LangMeta[] = [
  {
    id: "en",
    label: "English",
    native: "English",
    fontFamily: '"DM Sans", "Helvetica Neue", Arial, sans-serif',
    sampleBrand: "MALABAR",
    sampleSubtitle: "Filter Coffee",
    sampleWeight: "250 g",
    sampleExtraRow: "100% Pure · Freshly Roasted",
  },
  {
    id: "kn",
    label: "Kannada",
    native: "ಕನ್ನಡ",
    fontFamily: '"Noto Sans Kannada", "DM Sans", sans-serif',
    sampleBrand: "ಮಲಬಾರ್",
    sampleSubtitle: "ಶುದ್ಧ ಫಿಲ್ಟರ್ ಕಾಫಿ",
    sampleWeight: "೨೫೦ ಗ್ರಾಂ",
    sampleExtraRow: "೧೦೦% ಶುದ್ಧ · ತಾಜಾ ಹುರಿದ ಕಾಫಿ",
  },
  {
    id: "hi",
    label: "Hindi",
    native: "हिन्दी",
    fontFamily: '"Noto Sans Devanagari", "DM Sans", sans-serif',
    sampleBrand: "मलाबार",
    sampleSubtitle: "शुद्ध फिल्टर कॉफी",
    sampleWeight: "250 ग्राम",
    sampleExtraRow: "100% शुद्ध · ताज़ा भुनी हुई",
  },
  {
    id: "ta",
    label: "Tamil",
    native: "தமிழ்",
    fontFamily: '"Noto Sans Tamil", "DM Sans", sans-serif',
    sampleBrand: "மலபார்",
    sampleSubtitle: "தூய பில்டர் காபி",
    sampleWeight: "250 கிராம்",
    sampleExtraRow: "100% தூய · புதிதாக வறுத்தது",
  },
  {
    id: "te",
    label: "Telugu",
    native: "తెలుగు",
    fontFamily: '"Noto Sans Telugu", "DM Sans", sans-serif',
    sampleBrand: "మలబార్",
    sampleSubtitle: "స్వచ్ఛమైన ఫిల్టర్ కాఫీ",
    sampleWeight: "250 గ్రా",
    sampleExtraRow: "100% స్వచ్ఛమైన · తాజాగా వేయించినది",
  },
];

export function getLangMeta(id?: LabelLang | null): LangMeta {
  return LABEL_LANGUAGES.find((l) => l.id === id) ?? LABEL_LANGUAGES[0];
}
