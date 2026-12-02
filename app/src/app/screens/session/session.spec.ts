import type { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { applyLanguage, provideI18n } from '../../i18n';
import { db } from '../../data/db';
import { setSetting } from '../../data/settings';
import { listSessions, openSession, startSession } from '../../data/sessions';
import { newCatch } from '../../data/catches';
import { seedStatic, stubOpenMeteo } from '../../testing/seed';
import { CatchEditor } from '../log/catch-editor';
import { TodayScreen } from '../today/today';
import { SessionScreen } from './session';

async function render<T>(component: Type<T>) {
  const fixture = TestBed.createComponent(component);
  await (fixture.componentInstance as { loaded: Promise<void> }).loaded;
  fixture.detectChanges();
  await fixture.whenStable();
  return fixture;
}

describe('Session screen', () => {
  beforeEach(async () => {
    vi.unstubAllGlobals();
    stubOpenMeteo();
    await seedStatic();
    await db.sessions.clear();
    await db.catches.clear();
    await setSetting('place', 'nabeul');
    TestBed.configureTestingModule({ providers: [provideI18n(), provideRouter([{ path: '**', children: [] }])] });
    await applyLanguage('en', TestBed.inject(TranslateService));
  });

  it('start here opens a session, and Today shows the open-session banner', async () => {
    const screen = await render(SessionScreen);
    await screen.componentInstance.start();
    expect(await openSession()).not.toBeNull();
    const today = await render(TodayScreen);
    expect(today.nativeElement.querySelector('.session-banner')?.textContent).toContain('Fishing since');
  });

  it('stopping with no catches saves a blank session', async () => {
    await startSession({ lat: 36.85, lon: 11.1 });
    const screen = await render(SessionScreen);
    await screen.componentInstance.stop();
    const [s] = await listSessions();
    expect(s.end).not.toBeNull();
    expect(s.catchCount).toBe(0);
  });

  it('a catch logged during the open session gets its id', async () => {
    const open = await startSession({ lat: 36.85, lon: 11.1 });
    const editor = TestBed.createComponent(CatchEditor);
    await editor.componentInstance.load();
    (editor.componentInstance as unknown as { draft: { set: (c: unknown) => void } }).draft.set({ ...newCatch(), speciesId: 'bass' });
    await editor.componentInstance.save();
    expect((await db.catches.toArray())[0].sessionId).toBe(open.id);
  });

  it('the past-session form refuses an end before the start', async () => {
    const screen = await render(SessionScreen);
    await screen.componentInstance.addPast('2026-11-20T10:00', '2026-11-20T09:00', 1);
    screen.detectChanges();
    expect(screen.nativeElement.textContent).toContain('The end must be after the start');
    expect(await listSessions()).toEqual([]);
  });
});
