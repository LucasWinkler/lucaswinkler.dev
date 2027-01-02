import { selectedWork } from '@/data/selected-work';

export const siteDescription = 'Lucas Winkler is a software developer building golf software and marketing sites.';

const teeOnWork = selectedWork.find(item => item.id === 'tee-on');

if (!teeOnWork) {
  throw new Error('Tee On work item is required for the hero employer link.');
}

export const heroEmployer = {
  name: teeOnWork.brand,
  url: teeOnWork.url,
} as const;

export const heroClient = {
  name: 'GolfNorth',
  url: 'https://golfnorth.ca',
} as const;

export const hero = {
  headline: 'I build clean interfaces that feel right.',
  intro: {
    before: "I'm a software developer at ",
    middle: ', building golf software and marketing sites across the ',
    after: ' portfolio.',
  },
} as const;

export const heroMeta = {
  roleLabel: 'Current role',
  stackLabel: 'Stack',
  locationLabel: 'Location',
  stack: 'React · Astro · TypeScript',
  location: 'Kitchener, ON',
} as const;
