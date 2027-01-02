import { email, githubUrl, linkedInUrl } from '@/data/site';

export const contactLinks = [
  { label: 'Email', href: `mailto:${email}` },
  { label: 'GitHub', href: githubUrl },
] as const;

export const resumeHref = '/resume.pdf';

export const contactDetails = {
  email,
  githubUrl,
  linkedInUrl,
  resumeHref,
} as const;
