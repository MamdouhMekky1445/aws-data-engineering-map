import { progress, servicesIn } from '../src/lib/data';
import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { dictionaries, detectLang, localeFor, pick } from '../src/i18n';
import { LanguageProvider } from '../src/i18n/LanguageProvider';
import { Home } from '../src/pages/Home';

describe('dictionaries', () => {
  it('Spanish and Arabic have every key English has', () => {
    const keys = Object.keys(dictionaries.en).sort();
    expect(Object.keys(dictionaries.es).sort()).toEqual(keys);
    expect(Object.keys(dictionaries.ar).sort()).toEqual(keys);
  });
});

describe('choosing the starting language', () => {
  it('prefers the address bar, then memory, then the browser, then English', () => {
    expect(detectLang({ search: '?lang=ar', stored: 'es', browser: ['en-US'] })).toBe('ar');
    expect(detectLang({ search: '', stored: 'es', browser: ['ar-EG'] })).toBe('es');
    expect(detectLang({ search: '', stored: null, browser: ['fr-FR', 'es-MX'] })).toBe('es');
    expect(detectLang({ search: '?lang=de', stored: 'xx', browser: ['de-DE'] })).toBe('en');
  });

  it('keeps Western digits in Arabic dates', () => {
    const d = new Date(Date.UTC(2026, 11, 1)).toLocaleDateString(localeFor('ar'), {
      timeZone: 'UTC',
    });
    expect(d).toMatch(/2026/);
    expect(d).not.toMatch(/[٠-٩]/);
  });

  it('falls back to English for each of the three languages', () => {
    const field = { en: 'Exam tip in English' };
    expect(pick(field, 'en')).toBe('Exam tip in English');
    expect(pick(field, 'es')).toBe('Exam tip in English');
    expect(pick(field, 'ar')).toBe('Exam tip in English');
  });
});

describe('switching language on the page', () => {
  function renderPage() {
    render(
      <LanguageProvider initial="en">
        <Home />
      </LanguageProvider>,
    );
    return userEvent.setup();
  }

  it('switches every string and content field, and mirrors the page for Arabic', async () => {
    const user = renderPage();
    const switcher = screen.getByRole('group', { name: 'Language' });
    await user.click(within(switcher).getByRole('button', { name: 'عربي' }));

    expect(document.documentElement.lang).toBe('ar');
    expect(document.documentElement.dir).toBe('rtl');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('استكشف خريطة بيانات AWS');
    expect(screen.getByRole('heading', { name: 'التخزين' })).toBeInTheDocument();
    // Service names stay in English.
    expect(screen.getByRole('heading', { name: 'Amazon S3' })).toBeInTheDocument();
    expect(screen.getByText(/تخزين كائنات لأي حجم/)).toBeInTheDocument();
    expect(new URL(window.location.href).searchParams.get('lang')).toBe('ar');
    expect(localStorage.getItem('awsmap:lang')).toBe('"ar"');

    await user.click(screen.getByRole('button', { name: 'ES' }));
    expect(document.documentElement.dir).toBe('ltr');
    expect(screen.getByRole('heading', { name: 'Almacenamiento' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'EN' }));
    expect(new URL(window.location.href).searchParams.has('lang')).toBe(false);
  });

  it('keeps counters reading left to right in Arabic (2 / 6, not 6 / 2)', async () => {
    const user = renderPage();
    await user.click(screen.getByRole('button', { name: 'عربي' }));
    const storage = document.getElementById('storage')!;
    const { published, total } = progress(servicesIn('storage'));
    const counter = within(storage).getByText(`${published} / ${total}`);
    expect(counter.closest('bdi')).toHaveAttribute('dir', 'ltr');
  });
});
