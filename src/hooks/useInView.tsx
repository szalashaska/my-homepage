import { useRef, useState, useEffect } from "react";

const useInView = (threshold?: number) => {
  const ref = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        setInView(entries[0].isIntersecting);
      },
      { threshold: threshold ?? 0.1 }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [threshold]);

  return { inView, ref };
};

export default useInView;
