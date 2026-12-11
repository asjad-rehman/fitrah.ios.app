/** Who the demonstration shows. Clothing only; the figure never has a face. */
export type Wear = 'cap' | 'scarf';

export const SKIN = '#C98B5E';
export const SKIN_DARK = '#A86E45';
export const WATER = '#4BA9E3';
export const GLOW = '#FFC233';

export interface Look {
  cloth: string;
  clothDark: string;
  under: string;
  head: string;
  headDark: string;
}
export const LOOKS: Record<Wear, Look> = {
  cap: {
    cloth: '#12997D',
    clothDark: '#0B7A63',
    under: '#F2E7CF',
    head: '#FFF6E6',
    headDark: '#E0C89A',
  },
  scarf: {
    cloth: '#6544C4',
    clothDark: '#472D92',
    under: '#472D92',
    head: '#F27A8A',
    headDark: '#D6566B',
  },
};
