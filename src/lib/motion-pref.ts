const STORAGE_KEY = 'reduce-motion';

export function systemPrefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function readReduceMotion(): boolean {
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (stored === 'true') {
    return true;
  }
  if (stored === 'false') {
    return false;
  }
  return systemPrefersReducedMotion();
}

export function applyReduceMotion(reduce: boolean): void {
  document.documentElement.dataset.reduceMotion = reduce ? 'true' : 'false';
  window.localStorage.setItem(STORAGE_KEY, reduce ? 'true' : 'false');
}

export function subscribeReduceMotion(onChange: (reduce: boolean) => void): () => void {
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  const handleMedia = () => {
    if (window.localStorage.getItem(STORAGE_KEY) === null) {
      applyReduceMotion(media.matches);
      onChange(media.matches);
    }
  };
  media.addEventListener('change', handleMedia);
  return () => media.removeEventListener('change', handleMedia);
}
