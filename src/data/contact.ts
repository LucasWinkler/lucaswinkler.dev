import { email, githubUrl, linkedInUrl } from '@/data/site';

export const contactLinks = [
  { label: 'Email', href: `mailto:${email}` },
  { label: 'GitHub', href: githubUrl },
  { label: 'LinkedIn', href: linkedInUrl },
] as const;

export const resumePlaceholder = '[Lucas: résumé PDF]';
