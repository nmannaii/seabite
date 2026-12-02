import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkCatalogs } from './check-i18n.mjs';

test('fails on missing key', () => assert.throws(() => checkCatalogs({ en: { a: 'x' }, fr: {}, ar: { a: 'y' } })));
test('fails on emoji', () => assert.throws(() => checkCatalogs({ en: { a: 'Go 🎣' }, fr: { a: 'x' }, ar: { a: 'y' } })));
test('passes on matching catalogs', () => checkCatalogs({ en: { a: { b: 'x' } }, fr: { a: { b: 'y' } }, ar: { a: { b: 'z' } } }));
