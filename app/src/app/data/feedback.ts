// "Suggest a correction" (CLAUDE.md: corrections arrive as GitHub issues and land by pull request).
import type { Lang } from '../i18n';
import type { Spot } from './static-data';

// TODO(owner): replace <owner> with the GitHub account, and set the contact address.
export const REPO_URL = 'https://github.com/<owner>/seabite';
const CONTACT = 'corrections@<owner-domain>';

const query = (params: Record<string, string>) =>
  Object.entries(params).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');

// Opens .github/ISSUE_TEMPLATE/spot-correction.yml with the spot filled in.
export function correctionUrl(spot: Spot, lang: Lang): string {
  return `${REPO_URL}/issues/new?${query({
    template: 'spot-correction.yml',
    title: `Correction: ${spot.names[lang]} (${spot.id})`,
    spot_id: spot.id,
    location: `${spot.lat}, ${spot.lon}`,
  })}`;
}

// For people without a GitHub account.
export function correctionMailto(spot: Spot): string {
  return `mailto:${CONTACT}?${query({
    subject: `Seabite correction: ${spot.names.en}`,
    body: `Spot: ${spot.id} (${spot.lat}, ${spot.lon})\n\nWhat is wrong:\n`,
  })}`;
}
