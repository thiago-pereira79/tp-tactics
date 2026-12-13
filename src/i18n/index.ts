import type { SupportedLocale } from '@/src/domain/types';
import { ptBR } from '@/src/i18n/pt-BR';
import type { TranslationDictionary } from '@/src/i18n/types';

export function getDictionary(_locale?: SupportedLocale): TranslationDictionary {
  return ptBR;
}

export function interpolate(
  template: string,
  params: Record<string, string | number>
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    params[key] !== undefined ? String(params[key]) : `{${key}}`
  );
}

export function formatDateTime(isoOrDate: string | Date, locale: SupportedLocale): string {
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function formatDateShort(isoOrDate: string | Date, locale: SupportedLocale): string {
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function formatNumber(
  value: number,
  locale: SupportedLocale,
  maxFractionDigits = 0
): string {
  return new Intl.NumberFormat(locale, {
    maximumFractionDigits: maxFractionDigits,
  }).format(value);
}

export function formatPercent(
  value: number,
  locale: SupportedLocale,
  fractionDigits = 1
): string {
  return new Intl.NumberFormat(locale, {
    style: 'percent',
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value / 100);
}
