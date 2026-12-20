import type { ProjectKind } from '../../types';

/** Each kind has its own colour: bright on the dark band, soft tags on the light page. */
export const kindStyle: Record<
  ProjectKind,
  { onDark: string; tagBg: string; tagFg: string; accent: string }
> = {
  pipeline: { onDark: '#5EE0C8', tagBg: '#D5F2EC', tagFg: '#0A5C50', accent: '#0E9F8A' },
  'case-study': { onDark: '#F5B544', tagBg: '#FFF1D6', tagFg: '#8A5300', accent: '#D97706' },
  project: { onDark: '#A5A8FA', tagBg: '#E4E5FD', tagFg: '#4338CA', accent: '#6366F1' },
};
