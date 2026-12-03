// Runs before every unit test file. The Angular test builder does not load global styles,
// so the plain-CSS rules the tests rely on (like .num) are added to the test document here.
import { readFileSync } from 'node:fs';

const style = document.createElement('style');
style.textContent = readFileSync('src/base.css', 'utf8');
document.head.appendChild(style);

// IndexedDB for Dexie in jsdom (plan Task 11)
import 'fake-indexeddb/auto';


// Unit tests never use the network: a test that needs a server stubs fetch itself (vi.stubGlobal).
// Without this, loadStatic() reads the live manifest on GitHub Pages and replaces the seeded test data.
// data: and blob: URLs (photos) are local, so they still go to the real fetch.
const localFetch = globalThis.fetch;
globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = input instanceof Request ? input.url : String(input);
  if (url.startsWith('data:') || url.startsWith('blob:')) return localFetch(input, init);
  throw new TypeError(`No network in unit tests: ${url}`);
};
