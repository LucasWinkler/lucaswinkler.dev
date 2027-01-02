import { useState } from 'react';

type CopyEmailProps = {
  email: string;
  className?: string;
  label?: string;
};

export function CopyEmail({ email, className, label = 'Copy email' }: CopyEmailProps) {
  const [copied, setCopied] = useState(false);

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button type='button' className={className ?? 'btn btn--secondary copy-email'} onClick={copyEmail}>
      {copied ? 'Copied' : label}
    </button>
  );
}
