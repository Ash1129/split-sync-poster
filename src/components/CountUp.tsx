import { animate } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';

/** Animated number. Counts from its previous value to `value`; jumps when motion is reduced. */
export function CountUp({ value, format, reduced, duration = 1.1 }: { value: number; format: (v: number) => string; reduced: boolean; duration?: number }) {
  const [shown, setShown] = useState(reduced ? value : 0);
  const from = useRef(reduced ? value : 0);
  useEffect(() => {
    if (reduced) { from.current = value; setShown(value); return; }
    const ctl = animate(from.current, value, { duration, ease: [0.2, 0.7, 0.2, 1], onUpdate: (v) => { from.current = v; setShown(v); } });
    return () => ctl.stop();
  }, [value, reduced, duration]);
  return <>{format(shown)}</>;
}
