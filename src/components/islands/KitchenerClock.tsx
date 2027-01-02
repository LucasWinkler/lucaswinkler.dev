import { useEffect, useState } from 'react';

type KitchenerClockProps = {
  fallback: string;
  variant: 'card' | 'pill';
};

function formatKitchenerTime(date: Date): string {
  const time = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Toronto',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(date);

  return `Kitchener, ON · ${time}`;
}

export function KitchenerClock({ fallback, variant }: KitchenerClockProps) {
  const [label, setLabel] = useState(fallback);

  useEffect(() => {
    const update = () => {
      setLabel(formatKitchenerTime(new Date()));
    };

    update();
    const intervalId = window.setInterval(update, 60_000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  return (
    <span className={variant === 'card' ? 'clock-card' : 'clock-pill'}>
      <span className='clock-dot' aria-hidden='true' />
      <span>{label}</span>
    </span>
  );
}
