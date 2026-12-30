import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ANIMATION_CONFIG, useReducedMotion } from '../../config/animations';
import { WindLeafTransition } from './WindLeafTransition';

interface PageTransitionContextValue {
  navigateWithLeaves: (to: string, direction?: 'ltr' | 'rtl') => void;
  isTransitioning: boolean;
}

const PageTransitionContext = createContext<PageTransitionContextValue>({
  navigateWithLeaves: () => {},
  isTransitioning: false,
});

export function usePageTransition() {
  return useContext(PageTransitionContext);
}

export function GlobalPageTransition({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const reduced = useReducedMotion();

  const [active, setActive] = useState(false);
  const [direction, setDirection] = useState<'ltr' | 'rtl'>('ltr');
  const lockRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const navigateWithLeaves = useCallback(
    (to: string, dir?: 'ltr' | 'rtl') => {
      if (to === location.pathname + location.search) return;
      if (lockRef.current) return;

      if (reduced) {
        navigate(to);
        window.scrollTo({ top: 0 });
        return;
      }

      lockRef.current = true;
      setDirection(dir ?? (Math.random() > 0.35 ? 'ltr' : 'rtl'));
      setActive(true);

      const switchTimer = window.setTimeout(() => {
        navigate(to);
        window.scrollTo({ top: 0 });
      }, ANIMATION_CONFIG.durations.leafSwitchPointMs);

      const endTimer = window.setTimeout(() => {
        setActive(false);
        lockRef.current = false;
      }, ANIMATION_CONFIG.durations.leafTransitionMs);

      timersRef.current.push(switchTimer, endTimer);
    },
    [location.pathname, location.search, navigate, reduced]
  );

  // Intercept internal anchor clicks globally so every <Link> triggers the flying-leaf transition
  useEffect(() => {
    function handleDocumentClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest('a');
      if (!anchor) return;
      if (anchor.target && anchor.target !== '_self') return;
      if (anchor.hasAttribute('download')) return;

      const href = anchor.getAttribute('href');
      if (!href || href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('#')) {
        return;
      }

      e.preventDefault();
      navigateWithLeaves(href);
    }

    document.addEventListener('click', handleDocumentClick, true);
    return () => document.removeEventListener('click', handleDocumentClick, true);
  }, [navigateWithLeaves]);

  return (
    <PageTransitionContext.Provider value={{ navigateWithLeaves, isTransitioning: active }}>
      {children}
      <WindLeafTransition active={active} direction={direction} />
    </PageTransitionContext.Provider>
  );
}
