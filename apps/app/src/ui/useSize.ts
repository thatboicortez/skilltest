import { useLayoutEffect, useState, type RefObject } from 'react';

export interface Size {
  w: number;
  h: number;
  /** How much bigger everything is than on a phone: 1rem compared with 16px. */
  unit: number;
}

/** Inner size of an element. null until it is measured. */
export function useSize(ref: RefObject<HTMLElement | null>): Size | null {
  const [size, setSize] = useState<Size | null>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () =>
      setSize({
        w: element.clientWidth,
        h: element.clientHeight,
        unit: parseFloat(getComputedStyle(document.documentElement).fontSize) / 16,
      });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return size;
}
