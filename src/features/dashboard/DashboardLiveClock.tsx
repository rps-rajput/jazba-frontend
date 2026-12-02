import { useEffect, useState } from "react";

import { formatLiveClockInZone } from "../../lib/gymTime";

type DashboardLiveClockProps = {
  timeZone: string;
};

export function DashboardLiveClock({ timeZone }: DashboardLiveClockProps) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [timeZone]);

  const { date, time, zone } = formatLiveClockInZone(now, timeZone);

  return (
    <time
      className="dashboard__clock"
      dateTime={now.toISOString()}
      data-testid="dashboard-live-clock"
      aria-live="off"
    >
      <span className="dashboard__clock-date">
        {date}
        <span className="dashboard__clock-zone"> · {zone}</span>
      </span>
      <span className="dashboard__clock-time">{time}</span>
    </time>
  );
}
