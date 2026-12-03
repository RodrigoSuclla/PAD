import type { Guide, Question } from '../types/curriculum';
import { GUIDE_1 } from './guide1';
import { GUIDE_2 } from './guide2';
import { GUIDE_3 } from './guide3';
import { GUIDE_4 } from './guide4';

export const ALL_GUIDES: Guide[] = [GUIDE_1, GUIDE_2, GUIDE_3, GUIDE_4];

export const ALL_QUESTIONS: Question[] = ALL_GUIDES.flatMap((guide) =>
  guide.lessons.flatMap((lesson) => lesson.questions)
);
