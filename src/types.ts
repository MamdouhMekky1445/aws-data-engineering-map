// TypeScript types that mirror the JSON files in /data.
// If the data and the code disagree, `npm run build` fails before a visitor notices.

export type Lang = 'en' | 'es' | 'ar';

/** A text field in up to three languages. English is required; the others fall back to it. */
export type Localized = { en: string; es?: string; ar?: string };
export type LocalizedList = { en: string[]; es?: string[]; ar?: string[] };

/** A similar service in another cloud, with an optional link to its official docs. */
export interface Equivalent {
  name: string;
  url?: string;
}

export type ServiceStatus = 'locked' | 'published';

export interface Category {
  id: string;
  order: number;
  title: Localized;
  /** Short label for the top menu, e.g. "Migration". */
  shortTitle?: Localized;
  description: Localized;
  /** Accent color; island tints are mixed from it in CSS. */
  color: string;
}

export interface Service {
  id: string;
  category: string;
  name: string; // AWS names stay in English in every language
  /** Optional shorter label for the map pin, e.g. "Managed Flink". */
  shortName?: string;
  icon: string;
  status: ServiceStatus;
  linkedinUrl?: string;
  /** Official AWS documentation page for the service. */
  docsUrl?: string;
  publishDate?: string; // YYYY-MM-DD
  summary?: Localized;
  useCases?: LocalizedList;
  fact?: Localized;
  examTip?: Localized;
  /** Closest Azure / Google Cloud service; a missing side shows "—". */
  equivalents?: { azure?: Equivalent; gcp?: Equivalent };
  /** Percent of the region's map box, 0–100 on both axes. */
  mapPosition: { x: number; y: number };
}

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface QuizQuestion {
  id: string;
  serviceId: string;
  difficulty: Difficulty;
  /** Only "live" questions about published services reach the site. */
  status: 'draft' | 'live';
  question: Localized;
  /** Exactly four answers per language. */
  options: LocalizedList;
  /** Which of the four English answers is right (0–3). Same position in every language. */
  answerIndex: number;
  explanation: Localized;
  flashcard?: { front: Localized; back: Localized };
}

/** Questions grouped by region id. */
export type QuizBank = Record<string, QuizQuestion[]>;
