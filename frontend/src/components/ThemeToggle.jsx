import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

const STORAGE_KEY = 'ea-theme';

function readTheme() {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

export default function ThemeToggle() {
  // Light is the default theme. Start as 'light' so prerendered HTML matches, then sync with the page.
  const [theme, setTheme] = useState('light');

  useEffect(() => {
    setTheme(readTheme());
  }, []);

  const toggle = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* storage unavailable: theme still applies for this visit */
    }
    setTheme(next);
  };

  const isLight = theme === 'light';
  return (
    <button
      type="button"
      className="btn btn-sm ea-theme-toggle d-inline-flex align-items-center gap-1"
      onClick={toggle}
      aria-label={isLight ? 'Switch to dark theme' : 'Switch to light theme'}
      title={isLight ? 'Switch to dark theme' : 'Switch to light theme'}
    >
      {isLight ? <Moon size={15} /> : <Sun size={15} />}
      <span className="d-lg-none">{isLight ? 'Dark theme' : 'Light theme'}</span>
    </button>
  );
}
