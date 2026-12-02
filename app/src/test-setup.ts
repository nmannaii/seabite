// Runs before every unit test file. The Angular test builder does not load global styles,
// so the plain-CSS rules the tests rely on (like .num) are added to the test document here.
import { readFileSync } from 'node:fs';

const style = document.createElement('style');
style.textContent = readFileSync('src/base.css', 'utf8');
document.head.appendChild(style);

// IndexedDB for Dexie in jsdom (plan Task 11)
import 'fake-indexeddb/auto';

