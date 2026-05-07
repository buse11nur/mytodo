import { AppLanguage } from '../store/useSettingsStore';
import { CategoryType, PriorityType } from '../types/task';

export const CATEGORY_META: Record<CategoryType, { icon: string; color: string }> = {
  work: { icon: 'briefcase-outline', color: '#a855f7' },
  personal: { icon: 'account-outline', color: '#ec4899' },
  shopping: { icon: 'cart-outline', color: '#f97316' },
  other: { icon: 'shape-outline', color: '#06b6d4' },
};

export const CATEGORY_ORDER: CategoryType[] = ['work', 'personal', 'shopping', 'other'];
export const PRIORITY_ORDER: PriorityType[] = ['high', 'medium', 'low'];

const CATEGORY_LABELS: Record<AppLanguage, Record<CategoryType, string>> = {
  tr: { work: '\u0130\u015f', personal: 'Ki\u015fisel', shopping: 'Al\u0131\u015fveri\u015f', other: 'Di\u011fer' },
  en: { work: 'Work', personal: 'Personal', shopping: 'Shopping', other: 'Other' },
};

const PRIORITY_META_BASE: Record<PriorityType, { color: string }> = {
  low: { color: '#16a34a' },
  medium: { color: '#d97706' },
  high: { color: '#dc2626' },
};

const PRIORITY_LABELS: Record<AppLanguage, Record<PriorityType, string>> = {
  tr: { low: 'D\u00fc\u015f\u00fck', medium: 'Orta', high: 'Y\u00fcksek' },
  en: { low: 'Low', medium: 'Medium', high: 'High' },
};

export const getCategoryLabel = (language: AppLanguage, category: CategoryType) =>
  CATEGORY_LABELS[language][category];

export const getPriorityLabel = (language: AppLanguage, priority: PriorityType) =>
  PRIORITY_LABELS[language][priority];

export const PRIORITY_META: Record<PriorityType, { color: string }> = PRIORITY_META_BASE;
