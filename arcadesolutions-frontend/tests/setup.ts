import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(cleanup);

// jsdom gaps
class RO { observe() {} unobserve() {} disconnect() {} }
(globalThis as unknown as { ResizeObserver: typeof RO }).ResizeObserver = RO;
if (!('escape' in CSS)) (CSS as unknown as { escape: (s: string) => string }).escape = (s: string) => s.replace(/["\\]/g, '\\$&');
window.scrollTo = () => {};
