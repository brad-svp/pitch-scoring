
import type { ScoringCategory } from '@/types';
import { Presentation, Lightbulb, BarChart3, User, Award } from 'lucide-react';

export const SCORING_CATEGORIES: { id: ScoringCategory; title: string; description: string; icon: React.ElementType }[] = [
  {
    id: 'statementOfPurpose',
    title: 'Statement of Purpose',
    description: 'The purpose of the Non-Profit to solve a particular problem or fulfill a particular need is clear.',
    icon: Presentation,
  },
  {
    id: 'innovation',
    title: 'Innovation & Differentiation',
    description: 'The Non-Profit has a program, service or resource tool not previously available to the community or is approaching the need differently than other similar organizations.',
    icon: Lightbulb,
  },
  {
    id: 'socialImpact',
    title: 'Social Impact',
    description: 'The Non-Profit is making a significant difference in people’s lives, ideally supported with data/metrics or other indicators demonstrating positive outcomes in the community.',
    icon: BarChart3,
  },
  {
    id: 'pitch',
    title: 'Pitch Presentation',
    description: "The pitch is clear and logical and connects the program’s objectives with the support requested. It includes a concrete request and presents a straightforward breakdown of how the financial assistance will be utilized to achieve goals.",
    icon: User,
  },
  {
    id: 'stageReady',
    title: 'Stage Ready',
    description: 'The Non-Profit conveys authenticity and confidence and appropriate tone and body mechanics that enhance rather than detract.',
    icon: Award,
  }
];

export const RUBRIC_URL = "https://www.mustcharities.org/files/25The-Pitch__Scoring-Sheet-FINAL-102425.pdf";

export function getRatingForScore(score: number): string {
    if (score >= 9) return 'EXCELLENT';
    if (score >= 7) return 'STRONG';
    if (score >= 5) return 'GOOD';
    if (score >= 3) return 'LIMITED';
    if (score >= 1) return 'POOR';
    return '';
}
