import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

if (typeof window !== 'undefined' && !window.scrollTo) {
  window.scrollTo = () => {};
}
