import { selectedWork } from '@/data/selected-work';

export const siteDescription =
  'Lucas Winkler is a software developer building interfaces with care for detail, motion, feel, and accessibility.';

const teeOnWork = selectedWork.find(item => item.id === 'tee-on');

if (!teeOnWork) {
  throw new Error('Tee On work item is required for the hero employer link.');
}

export const heroEmployer = {
  name: 'Tee On',
  url: teeOnWork.url,
} as const;

export const heroClient = {
  name: 'GolfNorth',
  url: 'https://golfnorth.ca',
} as const;

export const hero = {
  headline: 'Software developer building fast, tactile web interfaces.',
  intro: {
    before: "I'm a software developer at ",
    middle: ', building golf software and marketing sites across the ',
    after: ' portfolio.',
  },
} as const;
