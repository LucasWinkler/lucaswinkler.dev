import { useEffect, useId, useRef, useState } from 'react';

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
  const buttonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const drawerId = useId();

  useEffect(() => {
    document.documentElement.classList.add('js');
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) {
        return;
      }
      if (drawerRef.current?.contains(target) || buttonRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  return (
    <div className='mobile-menu'>
      <button
        ref={buttonRef}
        className='menu-button'
        type='button'
        aria-expanded={open}
        aria-controls={drawerId}
        onClick={() => setOpen(current => !current)}>
        Menu
      </button>
      <div ref={drawerRef} id={drawerId} className='mobile-drawer' data-open={open ? 'true' : 'false'} hidden={false}>
        {items.map(item => (
          <a key={item.id} href={item.href} onClick={() => setOpen(false)}>
            {item.label}
          </a>
        ))}
      </div>
    </div>
  );
}
