import { useEffect, useId, useRef, useState } from 'react';

import { applyReduceMotion, readReduceMotion, subscribeReduceMotion } from '@/lib/motion-pref';

type Origin = 'hero' | 'footer';

function isOnScreen(trigger: HTMLElement): boolean {
  const box = trigger.getBoundingClientRect();
  return box.bottom >= 0 && box.top <= window.innerHeight;
}

function pickShortcutTrigger(): { origin: Origin; trigger: HTMLElement | null } {
  const heroTrigger = document.querySelector<HTMLElement>('[data-colophon-trigger="hero"]');
  const footerTrigger = document.querySelector<HTMLElement>('[data-colophon-trigger="footer"]');
  if (heroTrigger && isOnScreen(heroTrigger)) {
    return { origin: 'hero', trigger: heroTrigger };
  }
  if (footerTrigger && isOnScreen(footerTrigger)) {
    return { origin: 'footer', trigger: footerTrigger };
  }
  return { origin: 'hero', trigger: heroTrigger };
}

function placePanel(origin: Origin, trigger: HTMLElement | null): { top: number; left: number } {
  const width = Math.min(360, window.innerWidth - 32);
  const height = 280;
  if (!trigger) {
    return { top: 88, left: 16 };
  }

  const box = trigger.getBoundingClientRect();
  if (!isOnScreen(trigger)) {
    return {
      top: origin === 'footer' ? Math.max(16, window.innerHeight - height - 16) : 88,
      left: origin === 'footer' ? Math.max(16, window.innerWidth - width - 16) : 16,
    };
  }

  if (origin === 'hero') {
    return {
      top: Math.min(box.bottom + 8, window.innerHeight - height - 16),
      left: Math.min(Math.max(16, box.left), window.innerWidth - width - 16),
    };
  }

  return {
    top: Math.max(16, box.top - height - 8),
    left: Math.min(Math.max(16, box.right - width), window.innerWidth - width - 16),
  };
}

export function Colophon() {
  const [open, setOpen] = useState(false);
  const [origin, setOrigin] = useState<Origin>('hero');
  const [reduceMotion, setReduceMotion] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const panelRef = useRef<HTMLDivElement>(null);
  const lastTrigger = useRef<HTMLElement | null>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    const initial = readReduceMotion();
    applyReduceMotion(initial);
    setReduceMotion(initial);
    return subscribeReduceMotion(setReduceMotion);
  }, []);

  useEffect(() => {
    const openFrom = (nextOrigin: Origin, trigger: HTMLElement | null) => {
      previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      lastTrigger.current = trigger;
      setOrigin(nextOrigin);
      setCoords(placePanel(nextOrigin, trigger));
      setOpen(true);
    };

    const close = () => {
      setOpen(false);
      const restore = previousFocus.current ?? lastTrigger.current;
      restore?.focus({ preventScroll: true });
    };

    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }
      const trigger = target.closest<HTMLElement>('[data-colophon-trigger]');
      if (!trigger) {
        if (open && panelRef.current && !panelRef.current.contains(target)) {
          close();
        }
        return;
      }
      const nextOrigin = trigger.dataset.colophonTrigger === 'footer' ? 'footer' : 'hero';
      if (open && origin === nextOrigin) {
        close();
        return;
      }
      openFrom(nextOrigin, trigger);
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && open) {
        close();
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'i') {
        event.preventDefault();
        const next = pickShortcutTrigger();
        openFrom(next.origin, next.trigger);
      }
    };

    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, origin]);

  useEffect(() => {
    if (open) {
      panelRef.current?.focus();
    }
  }, [open]);

  return (
    <div
      ref={panelRef}
      className='colophon'
      data-open={open ? 'true' : 'false'}
      data-origin={origin}
      role='dialog'
      aria-modal='false'
      aria-labelledby={titleId}
      tabIndex={-1}
      hidden={!open}
      style={{ top: coords.top, left: coords.left }}>
      <h2 id={titleId}>Colophon & Motion</h2>
      <p>Pill indicator uses cubic-bezier(0.2, 0.8, 0, 1) over 240ms.</p>
      <svg className='curve-preview' viewBox='0 0 240 72' aria-hidden='true'>
        <path d='M8 64 C 56 8, 120 8, 232 8' fill='none' stroke='#0066CC' strokeWidth='2' />
      </svg>
      <p>Built with Astro and React islands.</p>
      <label className='motion-toggle'>
        <input
          type='checkbox'
          checked={reduceMotion}
          onChange={event => {
            const next = event.target.checked;
            setReduceMotion(next);
            applyReduceMotion(next);
          }}
        />
        Reduce motion
      </label>
    </div>
  );
}
