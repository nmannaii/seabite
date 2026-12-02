import { spot } from '../testing/seed';
import { correctionMailto, correctionUrl } from './feedback';

describe('suggest a correction', () => {
  const s = spot('spot-36.8600-11.1000', 36.86, 11.1, { names: { en: 'Jetty & Co', fr: 'Jetée', ar: 'رصيف' } });

  it('opens a pre-filled GitHub issue with the encoded spot id and name', () => {
    const url = new URL(correctionUrl(s, 'fr'));
    expect(url.pathname).toMatch(/\/seabite\/issues\/new$/);
    expect(url.searchParams.get('template')).toBe('spot-correction.yml');
    expect(url.searchParams.get('spot_id')).toBe('spot-36.8600-11.1000');
    expect(url.searchParams.get('title')).toBe('Correction: Jetée (spot-36.8600-11.1000)');
    expect(correctionUrl(s, 'en')).toContain('Jetty%20%26%20Co');
  });

  it('has an e-mail fallback with the spot id in the body', () => {
    const mail = correctionMailto(s);
    expect(mail).toMatch(/^mailto:/);
    expect(decodeURIComponent(mail.split('body=')[1])).toContain('spot-36.8600-11.1000');
  });
});
