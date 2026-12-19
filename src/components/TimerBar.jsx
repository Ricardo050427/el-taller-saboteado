import React, { useEffect, useState } from 'react';

export function TimerBar({ timerEnd, totalSeconds, onTickLow }) {
  const [remaining, setRemaining] = useState(() =>
    timerEnd ? Math.max(0, Math.ceil((timerEnd - Date.now()) / 1000)) : 0
  );

  useEffect(() => {
    if (!timerEnd) return;
    let lastSecond = -1;
    const interval = setInterval(() => {
      const secs = Math.max(0, Math.ceil((timerEnd - Date.now()) / 1000));
      setRemaining(secs);
      if (secs <= 5 && secs > 0 && secs !== lastSecond) {
        lastSecond = secs;
        onTickLow?.(secs);
      }
    }, 200);
    return () => clearInterval(interval);
  }, [timerEnd, onTickLow]);

  if (!timerEnd) return null;
  const pct = totalSeconds ? Math.min(100, Math.max(0, (remaining / totalSeconds) * 100)) : 100;
  const urgent = remaining <= 7;

  return (
    <div className={`timer-wrap ${urgent ? 'timer-urgent' : ''}`}>
      <div className="timer-track">
        <div className="timer-fill" style={{ width: `${pct}%` }} />
      </div>
      <span className="timer-num">{remaining}s</span>
    </div>
  );
}
