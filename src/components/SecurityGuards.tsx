import { useEffect } from 'react';

export const SecurityGuards = () => {
  useEffect(() => {
    // Disable right click
    const disableContext = (e: MouseEvent) => {
      e.preventDefault();
    };
    document.addEventListener('contextmenu', disableContext);

    // Intercept common dev shortcuts and F12
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const ctrl = e.ctrlKey || e.metaKey;
      const shift = e.shiftKey;
      if (
        key === 'f12' ||
        (ctrl && shift && (key === 'i' || key === 'j')) ||
        (ctrl && key === 'u')
      ) {
        e.preventDefault();
        try { window.location.href = '/'; } catch {}
      }
    };
    window.addEventListener('keydown', onKeyDown);

    // Heuristic devtools detection (best-effort)
    let interval: number | undefined;
    const checkDevTools = () => {
      const threshold = 160;
      const widthDiff = Math.abs(window.outerWidth - window.innerWidth);
      const heightDiff = Math.abs(window.outerHeight - window.innerHeight);
      if (widthDiff > threshold || heightDiff > threshold) {
        try { window.location.href = '/'; } catch {}
      }
    };
    interval = window.setInterval(checkDevTools, 2000);

    return () => {
      document.removeEventListener('contextmenu', disableContext);
      window.removeEventListener('keydown', onKeyDown);
      if (interval) window.clearInterval(interval);
    };
  }, []);

  return null;
};
