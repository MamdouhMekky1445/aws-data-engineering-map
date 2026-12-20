import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

// jsdom can't scroll; the app only scrolls as a convenience, so a no-op is enough.
window.scrollTo = () => {};
