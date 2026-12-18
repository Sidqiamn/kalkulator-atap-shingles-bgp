import { useEffect, useState } from 'react';

/** true sejak elemen pertama kali mendekati layar; dipakai untuk menunda muatan berat. */
export function useNearViewport(ref, margin = '600px') {
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (near || !ref.current) return undefined;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: margin });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref, margin, near]);
  return near;
}
