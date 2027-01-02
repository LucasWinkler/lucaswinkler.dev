import { useEffect, useRef, useState } from 'react';

type CopyEmailProps = {
  email: string;
};

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export function CopyEmail({ email }: CopyEmailProps) {
  const [visible, setVisible] = useState(false);
  const hideTimer = useRef<number | null>(null);
  const liveRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const showToast = () => {
      setVisible(true);
      if (liveRef.current) {
        liveRef.current.textContent = 'Email copied to clipboard';
      }
      if (hideTimer.current) {
        window.clearTimeout(hideTimer.current);
      }
      hideTimer.current = window.setTimeout(() => {
        setVisible(false);
      }, 2000);
    };

    const copy = async () => {
      try {
        await navigator.clipboard.writeText(email);
        showToast();
      } catch {
        window.location.href = `mailto:${email}`;
      }
    };

    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }
      const trigger = target.closest('[data-copy-email]');
      if (!trigger) {
        return;
      }
      event.preventDefault();
      void copy();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'c' || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      if (isTypingTarget(event.target)) {
        return;
      }
      event.preventDefault();
      void copy();
    };

    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKeyDown);
      if (hideTimer.current) {
        window.clearTimeout(hideTimer.current);
      }
    };
  }, [email]);

  return (
    <>
      <div className='toast' data-visible={visible ? 'true' : 'false'} role='status'>
        Copied
      </div>
      <div ref={liveRef} className='sr-only' aria-live='polite' />
    </>
  );
}
