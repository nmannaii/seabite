import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { applyLanguage, provideI18n } from '../../i18n';
import { db } from '../../data/db';
import { listCatches, newCatch, saveCatch } from '../../data/catches';
import { SPECIES, seedStatic } from '../../testing/seed';
import { LogScreen } from './log';
import { CatchEditor } from './catch-editor';

async function setup() {
  TestBed.configureTestingModule({ providers: [provideI18n(), provideRouter([{ path: 'log', children: [] }])] });
  await applyLanguage('en', TestBed.inject(TranslateService));
}

function type(el: HTMLElement, selector: string, value: string) {
  const input = el.querySelector(selector) as HTMLInputElement | HTMLSelectElement;
  input.value = value;
  input.dispatchEvent(new Event(input.tagName === 'SELECT' ? 'change' : 'input'));
}

describe('Log', () => {
  beforeEach(async () => {
    vi.unstubAllGlobals();
    vi.stubGlobal('fetch', async () => new Response('', { status: 404 }));
    await db.catches.clear();
    await seedStatic();
    await db.staticFiles.put({ name: 'species', version: 't', data: SPECIES.map((s) => (s.id === 'bream' ? { ...s, minSizeCm: 23 } : s)) });
    await setup();
  });

  it('says there are no catches yet', async () => {
    const fixture = TestBed.createComponent(LogScreen);
    await fixture.componentInstance.loaded;
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No catches yet');
  });

  it('lists saved catches with species and length', async () => {
    await saveCatch({ ...newCatch(), speciesId: 'bass', lengthMm: 455, time: '2026-11-20T08:00:00.000Z' });
    const fixture = TestBed.createComponent(LogScreen);
    await fixture.componentInstance.loaded;
    fixture.detectChanges();
    const row = fixture.nativeElement.querySelector('.catches li') as HTMLElement;
    expect(row.textContent).toContain('bass (en)');
    expect(row.textContent).toContain('45.5 cm');
  });

  it('the editor warns below the legal size and saves the catch', async () => {
    const fixture = TestBed.createComponent(CatchEditor);
    await fixture.componentInstance.load();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    type(el, 'select.species', 'bream');
    type(el, 'input.length', '20');
    fixture.detectChanges();
    expect(el.textContent).toContain('Below the legal minimum size');
    await fixture.componentInstance.save();
    const saved = await listCatches();
    expect(saved.length).toBe(1);
    expect(saved[0]).toMatchObject({ speciesId: 'bream', lengthMm: 200 });
  });

  it('the editor refuses a time in the future', async () => {
    const fixture = TestBed.createComponent(CatchEditor);
    await fixture.componentInstance.load();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    type(el, 'select.species', 'bass');
    type(el, 'input.time', '2099-01-01T08:00');
    fixture.detectChanges();
    await fixture.componentInstance.save();
    fixture.detectChanges();
    expect(await listCatches()).toEqual([]);
    expect(el.textContent).toContain('The time cannot be in the future');
  });
});
