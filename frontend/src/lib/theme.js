export function getInitialTheme() {
  if (typeof window === 'undefined') return 'dark';
  const stored = localStorage.getItem('kestrel-theme');
  return stored === 'light' ? 'light' : 'dark';
}

export function applyThemeClass(theme) {
  const root = document.documentElement;
  root.classList.remove('light', 'dark');
  root.classList.add(theme);
  localStorage.setItem('kestrel-theme', theme);
}

export function toggleThemeWithWipe(currentTheme, setTheme, clickEvent) {
  const next = currentTheme === 'dark' ? 'light' : 'dark';

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!document.startViewTransition || prefersReduced || !clickEvent) {
    applyThemeClass(next);
    setTheme(next);
    return;
  }

  const x = clickEvent.clientX;
  const y = clickEvent.clientY;
  const maxRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  const transition = document.startViewTransition(() => {
    applyThemeClass(next);
    setTheme(next);
  });

  transition.ready.then(() => {
    document.documentElement.animate(
      {
        clipPath: [
          `circle(0px at ${x}px ${y}px)`,
          `circle(${maxRadius}px at ${x}px ${y}px)`,
        ],
      },
      {
        duration: 420,
        easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)',
        pseudoElement: '::view-transition-new(root)',
      }
    );
  });
}
