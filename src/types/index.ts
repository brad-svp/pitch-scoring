

export type ScoringCategory = 'statementOfPurpose' | 'innovation' | 'socialImpact' | 'pitch' | 'stageReady';

export type Scores = Record<ScoringCategory, number>;

export interface ScorecardEntry {
    scores: Scores;
    notes: string;
}

export interface Nonprofit {
  id: string;
  name: string;
  description: string;
  logoUrl?: string | null;
  scorecardEntry: ScorecardEntry;
  presentationTime?: number; // Total seconds
  penaltyPoints?: number;
}

export interface Judge {
    id: string;
    name:string;
}

export interface AppUser {
  uid: string;
  name?: string;
  email: string;
  phone?: string;
  role: 'judge' | 'admin' | 'np';
  nonprofitId?: string;
}

export interface Settings {
    order: 'alpha' | 'manual';
    manualOrder: string[];
    feedbackAccessStartDate?: string;
    feedbackAccessEndDate?: string;
    hideScoresInFeedback?: boolean;
}

