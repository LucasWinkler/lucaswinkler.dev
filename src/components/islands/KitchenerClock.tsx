import { useEffect, useState } from 'react';

type KitchenerClockProps = {
  fallback: string;
  variant: 'card' | 'pill';
};

function formatKitchenerTime(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Toronto',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(date);
}

export function KitchenerClock({ fallback, variant }: KitchenerClockProps) {
  const [timeLabel, setTimeLabel] = useState<string | null>(null);

  useEffect(() => {
    const update = () => {
      setTimeLabel(formatKitchenerTime(new Date()));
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
      {variant === 'card' ? (
        <span className='clock-copy'>
          <span>Kitchener, ON</span>
          <span>{timeLabel ?? 'EST/EDT'}</span>
        </span>
      ) : (
        <span>{timeLabel ? `Kitchener, ON · ${timeLabel}` : fallback}</span>
      )}
    </span>
  );
}
