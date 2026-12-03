import { inject } from '@angular/core';
import { Router, type UrlTree } from '@angular/router';
import { getSetting } from '../../data/settings';

// First run: every screen sends the person to /welcome until onboarding is finished (plan Task 32).
// Once true it stays true, so later navigations skip the database read.
let onboarded = false;

export async function onboardedGuard(): Promise<true | UrlTree> {
  const router = inject(Router);
  onboarded ||= await getSetting('onboarded', false);
  return onboarded ? true : router.parseUrl('/welcome');
}
