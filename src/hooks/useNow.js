import { useEffect, useState } from 'react';

// Hora actual que se actualiza cada segundo mientras `active` es verdadero (relojes de partidos en vivo).
export function useNow(active) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);
  return now;
}
