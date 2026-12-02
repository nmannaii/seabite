import { inject } from '@angular/core';
import { Router, type UrlTree } from '@angular/router';
import { getSetting } from '../../data/settings';

// First run: every screen sends the person to /welcome until onboarding is finished (plan Task 32).
export async function onboardedGuard(): Promise<true | UrlTree> {
  const router = inject(Router);
  return (await getSetting('onboarded', false)) ? true : router.parseUrl('/welcome');
}
