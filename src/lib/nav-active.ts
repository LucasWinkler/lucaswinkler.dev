const SECTION_IDS = ['overview', 'work', 'experience', 'contact'] as const;

export function initNavActive(): void {
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-nav-link]'));
  if (links.length === 0) {
    return;
  }

  const setActive = (id: string) => {
    for (const link of links) {
      if (link.dataset.navLink === id) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    }
  };

  const observer = new IntersectionObserver(
    entries => {
      const visible = entries
        .filter(entry => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

      if (visible?.target.id) {
        setActive(visible.target.id);
      }
    },
    {
      rootMargin: '-20% 0px -60% 0px',
      threshold: [0.1, 0.25, 0.5],
    },
  );

  for (const id of SECTION_IDS) {
    const section = document.getElementById(id);
    if (section) {
      observer.observe(section);
    }
  }
}
