// The main story: 27 beats in three acts (docs/story.md). Ids s01..s27, in order.
import type { Chapter } from './types';
import { ACT1 } from './story1';
import { ACT2 } from './story2';
import { ACT3 } from './story3';

export const CHAPTERS: Chapter[] = [...ACT1, ...ACT2, ...ACT3];
