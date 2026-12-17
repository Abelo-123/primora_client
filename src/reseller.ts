// Build-time reseller scope for a customer Mini App deployment.
//
// One deployment serves one reseller. Set VITE_RESELLER_ID (and optionally
// VITE_RESELLER_NAME) in the deployment environment before building; both are
// baked into the bundle by Vite. The default is the existing Primora reseller,
// handle "primore", whose live look must not change.
import {
  DEFAULT_CUSTOMIZATION,
  normalizeCustomization,
  type AppCustomization,
  type PageId,
} from './customization';

export const DEFAULT_RESELLER_ID = 'primore';

// Reseller handles are slugs. Anything else in the env falls back to primore
// rather than sending a malformed id to the backend or into a cache key.
export function normalizeResellerId(value: unknown): string {
  const id = String(value ?? '').trim().toLowerCase();
  return /^[a-z0-9][a-z0-9_-]{0,63}$/.test(id) ? id : DEFAULT_RESELLER_ID;
}

export const RESELLER_ID = normalizeResellerId(import.meta.env.VITE_RESELLER_ID);
export const RESELLER_NAME = String(import.meta.env.VITE_RESELLER_NAME ?? '')
  .trim()
  .slice(0, 80);
export const IS_DEFAULT_RESELLER = RESELLER_ID === DEFAULT_RESELLER_ID;

// Cache keys are scoped per reseller so a deployment (or a reused origin whose
// build-time reseller changed) can never read another reseller's settings,
// brand colors, customization, or priced service list.
// v2: ignore settings cached by older bundles. A published design change
// must never be masked by a stale customization painted from localStorage.
export const SETTINGS_CACHE_KEY = `primora_settings_cache_v2:${RESELLER_ID}`;
export const SETTINGS_TIMESTAMP_KEY = `primora_settings_timestamp_v2:${RESELLER_ID}`;
export const SERVICES_CACHE_KEY = `primora_services_cache:${RESELLER_ID}`;
export const SERVICES_TIMESTAMP_KEY = `primora_services_timestamp:${RESELLER_ID}`;

// ── Starting templates ───────────────────────────────────────────────────────
// Used only when the backend returns no saved customization/brand for this
// reseller. An admin-published customization always overrides the template.
export interface ResellerTemplate {
  id: string;
  brandPrimaryColor: string;
  brandSecondaryColor: string;
  customization: AppCustomization;
}

const cloneCustomization = (c: AppCustomization): AppCustomization =>
  JSON.parse(JSON.stringify(c)) as AppCustomization;

function reorder<T extends { id: string }>(list: T[], order: string[]): T[] {
  const rank = new Map(order.map((id, i) => [id, i]));
  return [...list].sort((a, b) => (rank.get(a.id) ?? order.length) - (rank.get(b.id) ?? order.length));
}

// Reset/default look: same standard users design, default layout order,
// 56px tabs, blue brand. If the backend returns saved settings (the normal
// path) those win unchanged; this template only covers the
// no-saved-settings / offline fallback.
function primoreTemplate(): ResellerTemplate {
  const customization = cloneCustomization(DEFAULT_CUSTOMIZATION);
  customization.tabs = customization.tabs.map(t => ({ ...t, height: 56 }));
  return {
    id: 'primore-live',
    brandPrimaryColor: '#2481cc',
    brandSecondaryColor: '#5b8def',
    customization,
  };
}

interface PresetSpec {
  id: string;
  primary: string;
  secondary: string;
  tabHeight: number;
  profileLabel: string;
  newsMode: 'scrolling' | 'static';
  newsLabel: string;
  inviteLabel: string;
  orderBlocks: string[];
  moreBlocks: string[];
  socials: string[];
}

const ORDER_DEFAULT = ['header', 'news', 'verify', 'socials', 'category', 'service', 'orderForm', 'topServices'];
const MORE_DEFAULT = ['header', 'userId', 'invite', 'referralEarnings', 'promote', 'contact', 'terms', 'withdraw', 'settings', 'theme', 'language', 'logout'];
const SOCIALS_DEFAULT = ['top', 'youtube', 'tiktok', 'telegram', 'facebook', 'instagram', 'twitter', 'other'];

// Starting styles for future resellers. None of these is the Primora look, so
// a new reseller never starts as a copy of Primora444.
const PRESETS: PresetSpec[] = [
  {
    id: 'violet-aurora', primary: '#7c3aed', secondary: '#22d3ee', tabHeight: 60,
    profileLabel: '+ TOP UP', newsMode: 'scrolling', newsLabel: 'NEWS', inviteLabel: 'Invite & Earn',
    orderBlocks: ['header', 'socials', 'news', 'verify', 'category', 'service', 'orderForm', 'topServices'],
    moreBlocks: ['header', 'userId', 'contact', 'invite', 'referralEarnings', 'promote', 'terms', 'withdraw', 'settings', 'theme', 'language', 'logout'],
    socials: ['instagram', 'tiktok', 'youtube', 'telegram', 'facebook', 'twitter', 'top', 'other'],
  },
  {
    id: 'sunset', primary: '#f97316', secondary: '#ec4899', tabHeight: 58,
    profileLabel: '+ ADD BALANCE', newsMode: 'static', newsLabel: 'UPDATE', inviteLabel: 'Refer Friends',
    orderBlocks: ['header', 'news', 'socials', 'verify', 'category', 'service', 'orderForm', 'topServices'],
    moreBlocks: MORE_DEFAULT,
    socials: ['tiktok', 'instagram', 'facebook', 'youtube', 'telegram', 'twitter', 'top', 'other'],
  },
  {
    id: 'emerald', primary: '#059669', secondary: '#a3e635', tabHeight: 56,
    profileLabel: '+ DEPOSIT', newsMode: 'scrolling', newsLabel: 'ANNOUNCEMENT', inviteLabel: 'Invite Friends',
    orderBlocks: ['header', 'verify', 'news', 'socials', 'category', 'service', 'orderForm', 'topServices'],
    moreBlocks: ['header', 'userId', 'promote', 'invite', 'referralEarnings', 'contact', 'terms', 'withdraw', 'settings', 'theme', 'language', 'logout'],
    socials: ['telegram', 'youtube', 'instagram', 'tiktok', 'facebook', 'twitter', 'top', 'other'],
  },
  {
    id: 'rose-sky', primary: '#e11d48', secondary: '#38bdf8', tabHeight: 62,
    profileLabel: '+ ADD FUNDS', newsMode: 'static', newsLabel: 'NEWS', inviteLabel: 'Share & Earn',
    orderBlocks: ['header', 'socials', 'verify', 'news', 'category', 'service', 'orderForm', 'topServices'],
    moreBlocks: ['header', 'userId', 'invite', 'contact', 'referralEarnings', 'promote', 'terms', 'withdraw', 'settings', 'theme', 'language', 'logout'],
    socials: ['facebook', 'instagram', 'tiktok', 'youtube', 'telegram', 'twitter', 'top', 'other'],
  },
  {
    id: 'indigo-amber', primary: '#4f46e5', secondary: '#f59e0b', tabHeight: 58,
    profileLabel: '+ TOP UP', newsMode: 'scrolling', newsLabel: 'UPDATE', inviteLabel: 'Invite & Earn',
    orderBlocks: ORDER_DEFAULT,
    moreBlocks: ['header', 'userId', 'invite', 'promote', 'referralEarnings', 'contact', 'terms', 'withdraw', 'settings', 'theme', 'language', 'logout'],
    socials: ['youtube', 'telegram', 'tiktok', 'instagram', 'facebook', 'twitter', 'top', 'other'],
  },
  {
    id: 'teal-coral', primary: '#0d9488', secondary: '#fb7185', tabHeight: 60,
    profileLabel: '+ ADD BALANCE', newsMode: 'static', newsLabel: 'ANNOUNCEMENT', inviteLabel: 'Refer Friends',
    orderBlocks: ['header', 'news', 'verify', 'category', 'service', 'socials', 'orderForm', 'topServices'],
    moreBlocks: MORE_DEFAULT,
    socials: SOCIALS_DEFAULT,
  },
];

// FNV-1a: small, stable across builds/devices, so a reseller always gets the
// same starting style until an admin publishes their own.
export function hashResellerId(id: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  // MurmurHash3 finalizer: FNV-1a low bits cluster for short similar ids,
  // which would send many resellers to the same preset modulo PRESETS.length.
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x85ebca6b);
  hash ^= hash >>> 13;
  hash = Math.imul(hash, 0xc2b2ae35);
  hash ^= hash >>> 16;
  return hash >>> 0;
}

function presetTemplate(spec: PresetSpec): ResellerTemplate {
  const customization = cloneCustomization(DEFAULT_CUSTOMIZATION);
  customization.tabs = customization.tabs.map(t => ({
    ...t, height: spec.tabHeight, activeColor: spec.secondary,
  }));
  customization.socials = reorder(customization.socials, spec.socials);
  customization.news = { ...customization.news, mode: spec.newsMode, label: spec.newsLabel };
  customization.profileButton = { ...customization.profileButton, label: spec.profileLabel };
  customization.invite = { ...customization.invite, label: spec.inviteLabel };
  const pages: Record<PageId, typeof customization.layout.pages.order> = {
    ...customization.layout.pages,
    order: reorder(customization.layout.pages.order, spec.orderBlocks),
    more: reorder(customization.layout.pages.more, spec.moreBlocks),
  };
  // Keep block labels in step with the preset news/invite wording.
  pages.order = pages.order.map(b => (b.id === 'news' ? { ...b, label: spec.newsLabel } : b));
  pages.more = pages.more.map(b => (b.id === 'invite' ? { ...b, label: spec.inviteLabel } : b));
  customization.layout = { ...customization.layout, pages };
  return {
    id: spec.id,
    brandPrimaryColor: spec.primary,
    brandSecondaryColor: spec.secondary,
    customization,
  };
}

export function getResellerTemplate(resellerId: string = RESELLER_ID): ResellerTemplate {
  const id = normalizeResellerId(resellerId);
  if (id === DEFAULT_RESELLER_ID) return primoreTemplate();
  return presetTemplate(PRESETS[hashResellerId(id) % PRESETS.length]);
}

export const RESELLER_TEMPLATE = getResellerTemplate();

// ── Resolving a settings payload against this deployment's reseller ──────────
// The backend may echo the reseller it answered for. A string handle that does
// not match this build means the payload belongs to another reseller and its
// customization/brand/name must not be applied here. Numeric internal ids are
// ignored: only the handle is comparable to VITE_RESELLER_ID.
export function returnedResellerId(settings: any): string | null {
  if (!settings || typeof settings !== 'object') return null;
  for (const key of ['reseller_id', 'resellerId', 'reseller_handle', 'resellerHandle', 'handle', 'slug']) {
    const value = settings[key];
    if (typeof value === 'string' && value.trim()) return normalizeResellerId(value);
  }
  return null;
}

export function settingsBelongToReseller(settings: any): boolean {
  const returned = returnedResellerId(settings);
  return returned === null || returned === RESELLER_ID;
}

const NO_CUSTOMIZATION_SOURCES = ['default', 'none', 'template', 'fallback'];

// "No saved customization" = the field is absent/empty, or the backend says so
// explicitly. A published customization object (even a partial one) counts as
// saved and overrides the starting template.
export function hasSavedCustomization(settings: any): boolean {
  if (!settings || typeof settings !== 'object') return false;
  if (settings.hasCustomization === false || settings.customizationSaved === false ||
      settings.isCustomizationSaved === false || settings.has_customization === false) return false;
  const source = String(settings.customizationSource ?? settings.customization_source ?? '').toLowerCase();
  if (NO_CUSTOMIZATION_SOURCES.includes(source)) return false;
  const c = settings.customization;
  return !!c && typeof c === 'object' && Object.keys(c).length > 0;
}

const validHexColor = (value: unknown): string => {
  const v = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return /^#[0-9a-f]{6}$/.test(v) ? v : '';
};

export function hasSavedBrand(settings: any): boolean {
  if (!settings || typeof settings !== 'object') return false;
  if (settings.hasBrand === false || settings.brandSaved === false ||
      settings.isBrandSaved === false || settings.has_brand === false) return false;
  const source = String(settings.brandSource ?? settings.brand_source ?? '').toLowerCase();
  if (NO_CUSTOMIZATION_SOURCES.includes(source)) return false;
  return !!(validHexColor(settings.brandPrimaryColor ?? settings.brand_primary_color) ||
            validHexColor(settings.brandSecondaryColor ?? settings.brand_secondary_color));
}

export interface ResolvedAppearance {
  brandPrimaryColor: string;
  brandSecondaryColor: string;
  customization: AppCustomization;
  templateId: string;
  usedReturnedCustomization: boolean;
  usedReturnedBrand: boolean;
}

// Apply only this reseller's returned customization/brand. Whatever the
// backend did not return (or returned for a different reseller) falls back to
// this reseller's starting template, never to another reseller's look.
export function resolveAppearance(settings: any): ResolvedAppearance {
  const template = RESELLER_TEMPLATE;
  const belongs = settingsBelongToReseller(settings);
  const useCustomization = belongs && hasSavedCustomization(settings);
  const useBrand = belongs && hasSavedBrand(settings);
  return {
    brandPrimaryColor: useBrand
      ? validHexColor(settings.brandPrimaryColor ?? settings.brand_primary_color) || template.brandPrimaryColor
      : template.brandPrimaryColor,
    brandSecondaryColor: useBrand
      ? validHexColor(settings.brandSecondaryColor ?? settings.brand_secondary_color) || template.brandSecondaryColor
      : template.brandSecondaryColor,
    customization: useCustomization
      ? normalizeCustomization(settings.customization, template.customization)
      : cloneCustomization(template.customization),
    templateId: template.id,
    usedReturnedCustomization: useCustomization,
    usedReturnedBrand: useBrand,
  };
}

// Display name precedence: a brand/reseller name returned for this reseller,
// then VITE_RESELLER_NAME, then a plain fallback. `explicit` is true only for
// the first two, so the document title is renamed only when a name was
// actually configured; the Primora444 bot/title is never renamed here.
export function resolveResellerName(settings?: any): { name: string; explicit: boolean } {
  if (settings && settingsBelongToReseller(settings)) {
    for (const key of ['brandName', 'brand_name', 'appName', 'app_name', 'resellerName', 'reseller_name', 'displayName', 'display_name']) {
      const value = settings[key];
      if (typeof value === 'string' && value.trim()) {
        return { name: value.trim().slice(0, 80), explicit: true };
      }
    }
  }
  if (RESELLER_NAME) return { name: RESELLER_NAME, explicit: true };
  return { name: IS_DEFAULT_RESELLER ? 'Primora' : RESELLER_ID, explicit: false };
}
