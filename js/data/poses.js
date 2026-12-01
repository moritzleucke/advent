// Merges the pictogram pose sets. See js/figure.js for the pose format.
import { POSES_A } from './poses-a.js';
import { POSES_B } from './poses-b.js';

export const POSES = { ...POSES_A, ...POSES_B };
