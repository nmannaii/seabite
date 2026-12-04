import { TestBed } from '@angular/core/testing';
import { TranslateService } from '@ngx-translate/core';
import { applyLanguage, provideI18n } from '../i18n';
import { HourStrip, type StripHour } from './hour-strip';

const hour = (i: number, extra: Partial<StripHour> = {}): StripHour => ({
  time: `2026-12-05T${String(8 + i).padStart(2, '0')}:00:00Z`, stars: 3, danger: false, windKmh: 10, gustKmh: 20, hsM: 0.4, ...extra,
});

async function render(hours: StripHour[]) {
  TestBed.configureTestingModule({ imports: [HourStrip], providers: [provideI18n()] });
  await applyLanguage('en', TestBed.inject(TranslateService));
  const fixture = TestBed.createComponent(HourStrip);
  fixture.componentRef.setInput('hours', hours);
  fixture.componentRef.setInput('windUnit', 'kmh');
  fixture.componentRef.setInput('nowFirst', true);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('HourStrip', () => {
  afterEach(() => document.documentElement.removeAttribute('dir'));

  it('draws one score cell per hour, coloured by stars', async () => {
    const el = await render(Array.from({ length: 8 }, (_, i) => hour(i, { stars: i === 2 ? 4 : 3 })));
    const cells = el.querySelectorAll('.cell');
    expect(cells.length).toBe(8);
    expect(cells[2].classList).toContain('score-4');
    expect(cells[2].getAttribute('aria-label')).toContain('4');
    expect(el.textContent).toContain('Now');
  });

  it('hatches a danger hour, switches to gusts and marks values over the limit', async () => {
    const el = await render([hour(0, { danger: true, gustKmh: 52 }), hour(1)]);
    expect(el.querySelectorAll('.cell')[0].classList).toContain('score-danger');
    expect(el.textContent).toContain('Gusts');
    const gust = [...el.querySelectorAll('.n')].find((n) => n.textContent?.trim() === '52');
    expect(gust?.classList).toContain('bad');
    expect(el.querySelector('.legend')).not.toBeNull();
  });

  it('shows "–" when the wave height is unknown', async () => {
    const el = await render([hour(0, { hsM: null })]);
    expect(el.textContent).toContain('–');
    expect(el.querySelector('.legend')).toBeNull();
  });

  it('keeps numbers left-to-right in Arabic', async () => {
    document.documentElement.setAttribute('dir', 'rtl');
    const el = await render([hour(0), hour(1)]);
    const numbers = el.querySelectorAll('.n, .t');
    expect(numbers.length).toBeGreaterThan(0);
    numbers.forEach((n) => expect(n.getAttribute('dir')).toBe('ltr'));
  });
});
