import { useEffect, useId, useState } from 'react';

type NavItem = {
  id: string;
  label: string;
  href: string;
};

type MobileMenuProps = {
  items: readonly NavItem[];
};

export function MobileMenu({ items }: MobileMenuProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  useEffect(() => {
    if (!open) {
      return;
    }

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className='header-mobile'>
      <button
        type='button'
        className='menu-toggle'
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(value => !value)}>
        Menu
      </button>
      {open ? (
        <div id={panelId} className='menu-panel'>
          {items.map(item => (
            <a key={item.id} href={item.href} onClick={() => setOpen(false)}>
              {item.label}
            </a>
          ))}
        </div>
      ) : null}
    </div>
  );
}
