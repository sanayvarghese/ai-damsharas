"use client";

import { useEffect, useState } from "react";

/** Re-renders on an interval so countdowns stay live without a global tick. */
export function useNow(interval = 250): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(id);
  }, [interval]);
  return now;
}
