import { useEffect, useState } from 'react';

import { navItems } from '@/data/nav';

const sectionIds = navItems.map(item => item.sectionId);

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  if (target.isContentEditable) {
    return true;
  }

  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

function jumpToSection(sectionId: string): void {
  const target = document.getElementById(sectionId);

  if (!target) {
    return;
  }

  target.scrollIntoView({
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    block: 'start',
  });
}

function setActiveKey(sectionId: string): void {
  document.querySelectorAll<HTMLElement>('[data-jump-key]').forEach(node => {
    const isActive = node.dataset.sectionId === sectionId;
    node.classList.toggle('is-active', isActive);
    node.setAttribute('aria-current', isActive ? 'true' : 'false');
  });
}

export function JumpKeys() {
  const [dockVisible, setDockVisible] = useState(false);

  useEffect(() => {
    const glance = document.getElementById('glance-card');

    const observer =
      glance &&
      new IntersectionObserver(
        entries => {
          const entry = entries[0];
          setDockVisible(Boolean(entry && !entry.isIntersecting));
        },
        { threshold: 0.15 },
      );

    if (glance && observer) {
      observer.observe(glance);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey || isTypingTarget(event.target)) {
        return;
      }

      const item = navItems.find(navItem => navItem.key === event.key);

      if (!item) {
        return;
      }

      event.preventDefault();
      jumpToSection(item.sectionId);
      setActiveKey(item.sectionId);
    }

    function onClick(event: MouseEvent) {
      const trigger = (event.target as Element | null)?.closest<HTMLElement>('[data-jump-key]');

      if (!trigger?.dataset.sectionId) {
        return;
      }

      event.preventDefault();
      jumpToSection(trigger.dataset.sectionId);
      setActiveKey(trigger.dataset.sectionId);
      trigger.classList.add('is-pressed');
      window.setTimeout(() => trigger.classList.remove('is-pressed'), 120);
    }

    const sectionObserver = new IntersectionObserver(
      entries => {
        const visible = entries
          .filter(entry => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

        if (visible?.target.id) {
          setActiveKey(visible.target.id);
        }
      },
      { rootMargin: '-30% 0px -55% 0px', threshold: [0.15, 0.4, 0.7] },
    );

    sectionIds.forEach(id => {
      const section = document.getElementById(id);

      if (section) {
        sectionObserver.observe(section);
      }
    });

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('click', onClick);

    return () => {
      observer?.disconnect();
      sectionObserver.disconnect();
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('click', onClick);
    };
  }, []);

  return (
    <nav
      className={`keycap-dock${dockVisible ? ' is-visible' : ''}`}
      aria-label='Section shortcuts'
      aria-hidden={dockVisible ? undefined : true}>
      {navItems.map(item => (
        <button
          key={item.key}
          type='button'
          className='keycap-hit'
          data-jump-key
          data-section-id={item.sectionId}
          aria-label={`Jump to ${item.label === 'Work' ? 'Selected Work' : item.label} (key ${item.key})`}>
          <span className='keycap'>{item.key}</span>
        </button>
      ))}
    </nav>
  );
}
