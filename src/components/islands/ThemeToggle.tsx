import { useEffect, useState } from 'react';
import { CHIP_BASE } from '../ui/chipClasses';

type Theme = 'light' | 'dark';

declare global {
  interface WindowEventMap {
    themechange: CustomEvent<{ theme: Theme }>;
  }
}

interface Props {
  labels: {
    /** Tooltip describing the action. */
    toggle: string;
    /** Visible text while the page is light ("lights off"). */
    toDark: string;
    /** Visible text while the page is dark ("lights on"). */
    toLight: string;
  };
}

export default function ThemeToggle({ labels }: Props) {
  // The server cannot know the theme; sync aria-pressed with the class set by the inline script.
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'));
  }, []);

  const toggle = () => {
    const apply = () => {
      const theme: Theme = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
      document.documentElement.classList.toggle('dark', theme === 'dark');
      try {
        localStorage.setItem('theme', theme);
      } catch {
        // Storage can be blocked (private mode); the theme still applies for this visit.
      }
      setIsDark(theme === 'dark');
      window.dispatchEvent(new CustomEvent('themechange', { detail: { theme } }));
    };

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (typeof document.startViewTransition === 'function' && !reduceMotion) {
      document.startViewTransition(apply);
    } else {
      apply();
    }
  };

  // Both labels are rendered and swapped by CSS (`.dark`), so the text is right before hydration.
  return (
    <button
      type="button"
      className={CHIP_BASE}
      // Name comes from the visible text (label-in-name); the title explains what it does.
      title={labels.toggle}
      data-dark={isDark ? '' : undefined}
      onClick={toggle}
    >
      <span className="dark:hidden">{labels.toDark}</span>
      <span className="hidden dark:inline">{labels.toLight}</span>
    </button>
  );
}
