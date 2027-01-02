import { useEffect, useRef, useState } from 'react';

type NavItem = {
  id: string;
  label: string;
  href: string;
};

type SegmentedNavProps = {
  items: readonly NavItem[];
};

function readActiveId(items: readonly NavItem[]): string {
  const header = document.querySelector('.site-header');
  const offset = (header instanceof HTMLElement ? header.offsetHeight : 76) + 24;
  const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
  if (atBottom) {
    return items[items.length - 1]?.id ?? 'contact';
  }

  let current = items[0]?.id ?? 'work';
  for (const item of items) {
    const section = document.getElementById(item.id);
    if (section && section.getBoundingClientRect().top <= offset) {
      current = item.id;
    }
  }
  return current;
}

export function SegmentedNav({ items }: SegmentedNavProps) {
  const navRef = useRef<HTMLElement>(null);
  const lockUntil = useRef(0);
  const [activeId, setActiveId] = useState(items[0]?.id ?? 'work');
  const [thumb, setThumb] = useState({ x: 4, w: 0, clipLeft: 0, clipRight: 999 });

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) {
      return;
    }

    const updateThumb = (id: string) => {
      const link = nav.querySelector<HTMLElement>(`[data-nav-id="${id}"]`);
      if (!link) {
        return;
      }
      const navBox = nav.getBoundingClientRect();
      const linkBox = link.getBoundingClientRect();
      const x = linkBox.left - navBox.left;
      const w = linkBox.width;
      setThumb({
        x,
        w,
        clipLeft: x - 4,
        clipRight: navBox.width - 8 - (x - 4) - w,
      });
    };

    updateThumb(activeId);

    const syncFromScroll = () => {
      if (Date.now() < lockUntil.current) {
        return;
      }
      setActiveId(readActiveId(items));
    };

    syncFromScroll();
    window.addEventListener('scroll', syncFromScroll, { passive: true });
    window.addEventListener('resize', syncFromScroll);

    return () => {
      window.removeEventListener('scroll', syncFromScroll);
      window.removeEventListener('resize', syncFromScroll);
    };
  }, [activeId, items]);

  return (
    <nav ref={navRef} className='segmented' aria-label='Primary'>
      <span
        className='segmented__thumb'
        style={{ width: thumb.w, transform: `translateX(${thumb.x}px)` }}
        aria-hidden='true'
      />
      {items.map(item => (
        <a
          key={item.id}
          href={item.href}
          className='segmented__link'
          data-nav-id={item.id}
          aria-current={activeId === item.id ? 'location' : undefined}
          onClick={() => {
            lockUntil.current = Date.now() + 700;
            setActiveId(item.id);
          }}>
          {item.label}
        </a>
      ))}
      <span
        className='segmented__clip'
        style={{
          clipPath: `inset(0 ${Math.max(thumb.clipRight, 0)}px 0 ${Math.max(thumb.clipLeft, 0)}px round 999px)`,
        }}
        aria-hidden='true'>
        <span className='segmented__clip-row'>
          {items.map(item => (
            <span key={item.id} className='segmented__clip-label'>
              {item.label}
            </span>
          ))}
        </span>
      </span>
    </nav>
  );
}
