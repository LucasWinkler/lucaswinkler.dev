import { useEffect, useId, useState } from 'react';

type CopyEmailProps = {
  email: string;
  variant?: 'header' | 'contact';
};

export function CopyEmail({ email, variant = 'header' }: CopyEmailProps) {
  const [copied, setCopied] = useState(false);
  const liveId = useId();

  useEffect(() => {
    if (!copied) {
      return;
    }

    const timer = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  if (variant === 'contact') {
    return (
      <span className='copy-email-wrap'>
        <button type='button' className='pill pill-secondary' onClick={copyEmail}>
          Copy email
        </button>
        <span className='copy-confirm' data-open={copied ? 'true' : 'false'} aria-hidden={!copied}>
          Copied
        </span>
        <span id={liveId} className='sr-only' aria-live='polite'>
          {copied ? 'Email copied' : ''}
        </span>
      </span>
    );
  }

  return (
    <span className='copy-email-wrap'>
      <button type='button' className='copy-email' onClick={copyEmail}>
        <span className='copy-email__full'>{email}</span>
        <span className='copy-email__short'>Copy email</span>
      </button>
      <span className='copy-confirm' data-open={copied ? 'true' : 'false'} aria-hidden={!copied}>
        Copied
      </span>
      <span id={liveId} className='sr-only' aria-live='polite'>
        {copied ? 'Email copied' : ''}
      </span>
    </span>
  );
}
