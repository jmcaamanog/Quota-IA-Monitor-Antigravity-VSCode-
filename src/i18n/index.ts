import { LanguageMode, LocaleCode } from '../types';
import { EN, Labels } from './en';
import { ES } from './es';

export type { Labels };

export function resolveLocale(preference: LanguageMode, ideLanguage?: string): LocaleCode {
  if (preference === 'es') return 'es';
  if (preference === 'en') return 'en';
  const lang = (ideLanguage || 'en').toLowerCase();
  return lang.startsWith('es') ? 'es' : 'en';
}

export function getLabels(locale: LocaleCode): Labels {
  return locale === 'es' ? ES : EN;
}

export function formatLocalTime(iso: string | null | undefined, dateLocale: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(dateLocale, {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatTimeLeft(iso: string | null | undefined): string {
  if (!iso) return '—';
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return '—';
  let m = Math.max(0, Math.round((ts - Date.now()) / 60000));
  const d = Math.floor(m / 1440);
  m -= d * 1440;
  const h = Math.floor(m / 60);
  m -= h * 60;
  return d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function minutesRemaining(iso: string | null | undefined, isReset: boolean): number {
  if (!iso || isReset) return 0;
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return 0;
  return Math.max(0, Math.round((ts - Date.now()) / 60000));
}

const pad2 = (n: number): string => String(n).padStart(2, '0');

export function formatCompactHM(iso: string | null | undefined, isReset: boolean): string {
  const m = minutesRemaining(iso, isReset);
  return `${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`;
}

export function formatCompactDH(iso: string | null | undefined, isReset: boolean): string {
  const h = Math.floor(minutesRemaining(iso, isReset) / 60);
  return `${pad2(Math.floor(h / 24))}d ${pad2(h % 24)}h`;
}
