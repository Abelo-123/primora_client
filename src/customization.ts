// Admin-controlled customer Mini App customization (layout builder v2).
// Defaults reproduce the original app; every field is re-validated/clamped
// here so a malformed stored config can never break the customer app.
export interface SocialCustom {
  id: string; label: string; icon: string; visible: boolean; target: string;
  textColor: string; iconColor: string; bgColor: string;
}
export interface TabCustom {
  id: string; label: string; icon: string; visible: boolean;
  textColor: string; bgColor: string; activeColor: string; iconColor: string;
  font: number; height: number;
}
export type PageId = 'order' | 'history' | 'deposit' | 'more';
export const NEWS_MODES = ['scrolling','static','fade','typewriter','pulse','card','minimal','disabled'] as const;
export type NewsMode = typeof NEWS_MODES[number];
export const normalizeNewsMode = (v:any, fb:NewsMode='scrolling'):NewsMode => v==='hidden' ? 'disabled' : (NEWS_MODES.includes(v) ? v : fb);

export const SHAPE_KINDS = ['circle','hexagon','square','rounded','pill','diamond','squircle','blob','arch'] as const;
export type ShapeKind = typeof SHAPE_KINDS[number];
export interface ShapeCustom { social: ShapeKind; header: ShapeKind; tab: ShapeKind; button: ShapeKind; card: ShapeKind }
export const DEFAULT_SHAPES: ShapeCustom = { social:'circle', header:'circle', tab:'pill', button:'pill', card:'rounded' };
export const HISTORY_TEMPLATES = ['table','classic','cards','compact','timeline','chips','grouped','grid','minimal','detailed'] as const;
export type HistoryTemplate = typeof HISTORY_TEMPLATES[number];
export function normalizeShapes(raw:any, base:ShapeCustom=DEFAULT_SHAPES):ShapeCustom {
  const pick=(v:any,fb:ShapeKind)=>SHAPE_KINDS.includes(v)?v:fb;
  const r=raw&&typeof raw==='object'?raw:{};
  return {social:pick(r.social,base.social),header:pick(r.header,base.header),tab:pick(r.tab,base.tab),button:pick(r.button,base.button),card:pick(r.card,base.card)};
}
export function normalizeHistoryTemplate(raw:any,base:HistoryTemplate='table'):HistoryTemplate {
  return HISTORY_TEMPLATES.includes(raw)?raw:base;
}
const SHAPE_CSS:Record<ShapeKind,{radius:string;clip:string}> = {
  circle:{radius:'50%',clip:'none'}, hexagon:{radius:'0',clip:'polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%)'},
  square:{radius:'0',clip:'none'}, rounded:{radius:'14px',clip:'none'}, pill:{radius:'999px',clip:'none'},
  diamond:{radius:'0',clip:'polygon(50% 0,100% 50%,50% 100%,0 50%)'}, squircle:{radius:'38%',clip:'none'},
  blob:{radius:'58% 42% 55% 45% / 55% 48% 52% 45%',clip:'none'}, arch:{radius:'999px 999px 14px 14px',clip:'none'},
};
export function shapeCssVars(shapes:ShapeCustom):Record<string,string> {
  const out:Record<string,string>={};
  (Object.keys(DEFAULT_SHAPES) as (keyof ShapeCustom)[]).forEach(k=>{
    out[`--shape-${k}-radius`]=SHAPE_CSS[shapes[k]].radius;
    out[`--shape-${k}-clip`]=SHAPE_CSS[shapes[k]].clip;
  });
  return out;
}

export interface BlockColors { text: string; bg: string; border: string; accent: string; icon: string }
export interface LayoutBlockData {
  id: string; type: string; label: string; text: string; url: string; action: string;
  visible: boolean;
  width: string;   // CSS width: '100%', '50%', '320px'
  height: number;  // min-height px, 0 = auto
  font: number;    // font scale, 1 = normal
  padding: number; margin: number; radius: number; // px
  align: 'left' | 'center' | 'right' | 'stretch';
  colors: BlockColors;
}
export interface PageStyle { bg: string; text: string; padding: number; gap: number }
export type ThemeMode = 'dark' | 'light';
export type ThemePreference = 'system' | ThemeMode;
export const HEADER_ICONS = ['star','wallet','gift','plus','bell','search','check','shield','crown','heart','bolt','chat','phone','globe','home','user','card','clock','menu','grid','telegram','youtube','tiktok','facebook','instagram','twitter','settings','help','share','qr'];
export interface HeaderCustomItem {
  id: string; visible: boolean; label: string; icon: string; action: string; url: string;
  color: string; bgColor: string; size: number; side: 'left' | 'right';
}
export interface HeaderCustom {
  order: string[]; identityOrder: string[]; identityVisible: boolean;
  avatar: { visible: boolean; size: number; shape: 'circle' | 'rounded' | 'square'; borderWidth: number; borderColor: string; bgColor: string };
  name: { visible: boolean; font: number; color: string };
  verified: { visible: boolean; icon: string; color: string; bgColor: string; size: number;
    position: 'afterName' | 'beforeName' | 'avatarCorner' | 'ownRow'; showWhen: 'verified' | 'always' };
  balance: { visible: boolean; label: string; format: '2dec' | '0dec' | 'compact'; currency: string;
    position: 'underName' | 'right' | 'belowHeader'; font: number; color: string };
  notifications: { size: number; color: string; bgColor: string };
  search: { size: number; color: string; bgColor: string };
  profileButtonStyle: { font: number; color: string; bgColor: string; borderColor: string; radius: number };
  customItems: HeaderCustomItem[];
}
export interface ThemeVariant {
  brandPrimaryColor: string; brandSecondaryColor: string;
  socials: SocialCustom[]; tabs: TabCustom[];
  news: AppCustomization['news']; profileButton: AppCustomization['profileButton'];
  header: HeaderCustom;
  invite: AppCustomization['invite']; shapes: ShapeCustom; historyTemplate: HistoryTemplate; features: Record<string, boolean>;
  layout: AppCustomization['layout'];
}
export interface AppCustomization {
  version: number;
  appearance?: { mode: ThemePreference; dark: ThemeVariant; light: ThemeVariant };
  socials: SocialCustom[];
  tabs: TabCustom[];
  news: { mode: NewsMode; label: string; text: string; speed: number };
  profileButton: { visible: boolean; label: string; action: string; url: string; icon: string };
  header: HeaderCustom;
  invite: { enabled: boolean; label: string; rewardText: string };
  shapes: ShapeCustom;
  historyTemplate: HistoryTemplate;
  features: Record<string, boolean>;
  layout: {
    pages: Record<PageId, LayoutBlockData[]>;
    pageStyles: Record<PageId, PageStyle>;
    /** True only after admin explicitly reorders Order blocks. */
    orderCustomized: boolean;
  };
}

export const CUSTOM_BLOCK_TYPES = ['text', 'button', 'banner', 'spacer', 'divider'];

// ── validators / clamps ──────────────────────────────────────────────
const clamp = (v: any, min: number, max: number, fallback: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
};
export function validColor(v: any): string {
  const s = String(v || '').trim();
  if (/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(s)) return s;
  if (/^(rgb|rgba|hsl|hsla)\([\d\s.,%/]+\)$/i.test(s)) return s;
  if (s === 'transparent') return s;
  return '';
}
// Canonical stored font is a percent (50-180, 100 = normal). It may also
// arrive as a scale (0.5-1.8) or admin px (blocks base 14px up to 36,
// tabs base 12px up to 20). Exact 70 is the corrupted legacy value (px
// input clamped at the old backend 70 floor on publish), so it reads as
// 100% here even before the backend migration rewrites it.
export function normalizeFontScale(v: any, fallback = 1, pxBase = 14, pxMax = 36): number {
  if (v == null || v === '') return fallback;
  const s = String(v).trim();
  const n = Number(s.replace(/%$/, ''));
  if (!Number.isFinite(n) || n <= 0) return fallback;
  if (s.endsWith('%')) return clamp(n / 100, 0.5, 1.8, fallback);
  if (n === 70) return 1;
  if (n > pxMax) return clamp(n / 100, 0.5, 1.8, fallback); // percent
  if (n > 3) return clamp(n / pxBase, 0.5, 1.8, fallback); // px size
  return clamp(n, 0.5, 1.8, fallback);
}
function normalizeWidth(v: any): string {
  if (v == null || v === '') return '100%';
  const s = String(v).trim();
  if (s === 'auto') return 'auto';
  if (s.endsWith('%')) return `${clamp(parseFloat(s), 20, 100, 100)}%`;
  if (s.endsWith('px')) return `${clamp(parseFloat(s), 80, 600, 320)}px`;
  const n = Number(s);
  if (!Number.isFinite(n) || n <= 0) return '100%';
  return n <= 100 ? `${clamp(n, 20, 100, 100)}%` : `${clamp(n, 80, 600, 320)}px`;
}
const str = (v: any, max: number, fallback = '') =>
  v == null || v === '' ? fallback : String(v).slice(0, max);
export function safeHttpsUrl(v: any): string {
  const s = String(v || '').trim();
  return /^https:\/\/[^\s"'<>]+$/i.test(s) ? s.slice(0, 500) : '';
}
function safeBlockUrl(v: any): string {
  const s = String(v || '').trim();
  if (/^(tab:)?(order|history|deposit|more)$/.test(s) || /^#(order|history|deposit|more)$/.test(s)) return s;
  return safeHttpsUrl(s);
}

// ── default layout ───────────────────────────────────────────────────
const emptyColors = (): BlockColors => ({ text: '', bg: '', border: '', accent: '', icon: '' });
function makeBlock(id: string, label: string, extra: Partial<LayoutBlockData> = {}): LayoutBlockData {
  return {
    id, type: id, label, text: '', url: '', action: '', visible: true,
    width: '100%', height: 0, font: 1, padding: 0, margin: 0, radius: 0,
    align: 'stretch', colors: emptyColors(), ...extra,
  };
}
export const DEFAULT_PAGE_BLOCKS: Record<PageId, LayoutBlockData[]> = {
  order: [
    makeBlock('header', 'Header'),
    makeBlock('news', 'NEWS'),
    makeBlock('verify', 'Verify Now', { text: 'Verify your phone number to unlock additional benefits and improve account security' }),
    makeBlock('socials', 'Socials'),
    makeBlock('category', 'Category'),
    makeBlock('service', 'Service'),
    makeBlock('orderForm', 'Place Order'),
    makeBlock('topServices', 'Top Services', { visible: false }),
  ],
  history: [
    makeBlock('header', 'Header'),
    makeBlock('filters', 'Filters'),
    makeBlock('search', 'Search'),
    makeBlock('orders', 'Orders'),
  ],
  deposit: [
    makeBlock('header', 'Header'),
    makeBlock('balance', 'Current Balance'),
    makeBlock('amount', 'AMOUNT TO ADD'),
    makeBlock('methods', 'Payment Methods'),
    makeBlock('depositButton', 'Deposit'),
    makeBlock('depositStatus', 'Deposit Status'),
    makeBlock('depositHistory', 'Recent Deposits'),
  ],
  more: [
    makeBlock('header', 'Header'),
    makeBlock('userId', 'User ID'),
    makeBlock('invite', 'Invite Friends'),
    makeBlock('referralEarnings', 'Referral Earnings'),
    makeBlock('promote', 'Promote', { text: 'Join our channel for updates', url: 'https://t.me/primorasmm' }),
    makeBlock('contact', 'Contact Us'),
    makeBlock('terms', 'Terms and Conditions'),
    makeBlock('withdraw', 'Withdraw', { visible: false }),
    makeBlock('settings', 'Settings', { visible: false }),
    makeBlock('theme', 'Theme'),
    makeBlock('language', 'Language', { visible: false }),
    makeBlock('logout', 'Logout', { visible: false }),
  ],
};
const defaultPageStyle = (): PageStyle => ({ bg: '', text: '', padding: 0, gap: 0 });

export const DEFAULT_CUSTOMIZATION: AppCustomization = {
  version: 2,
  socials: [
    ['top', 'Top'], ['youtube', 'YouTube'], ['tiktok', 'TikTok'], ['telegram', 'Telegram'],
    ['facebook', 'Facebook'], ['instagram', 'Instagram'], ['twitter', 'Twitter/X'], ['other', 'Other'],
  ].map(([id, label]) => ({ id, label, icon: id, visible: true, target: '', textColor: '', iconColor: '', bgColor: '' })),
  tabs: [
    { id: 'order', label: 'Order', icon: 'grid', visible: true },
    { id: 'history', label: 'History', icon: 'clock', visible: true },
    { id: 'deposit', label: 'Deposit', icon: 'card', visible: true },
    { id: 'more', label: 'More', icon: 'menu', visible: true },
  ].map(t => ({ ...t, textColor: '', bgColor: '', activeColor: '', iconColor: '', font: 1, height: 0 })),
  news: { mode: 'scrolling', label: 'NEWS', text: '', speed: 18 },
  profileButton: { visible: true, label: '+ ADD FUNDS', action: 'deposit', url: '', icon: 'plus' },
  header: {
    order: ['avatar', 'identity', 'profileButton', 'notifications', 'search'],
    identityOrder: ['name', 'verified', 'balance'], identityVisible: true,
    avatar: { visible: true, size: 48, shape: 'circle', borderWidth: 2, borderColor: '', bgColor: '' },
    name: { visible: true, font: 16, color: '' },
    verified: { visible: true, icon: 'check', color: '', bgColor: '', size: 16, position: 'afterName', showWhen: 'verified' },
    balance: { visible: true, label: '', format: '2dec', currency: 'ETB', position: 'underName', font: 13, color: '' },
    notifications: { size: 22, color: '', bgColor: '' },
    search: { size: 22, color: '', bgColor: '' },
    profileButtonStyle: { font: 11, color: '', bgColor: '', borderColor: '', radius: 20 },
    customItems: [],
  },
  invite: { enabled: true, label: 'Invite Friends', rewardText: '' },
  shapes: { ...DEFAULT_SHAPES },
  historyTemplate: 'table',
  features: {
    verifyPhone: true, search: true, notifications: true, categories: true,
    topServices: true, historyFilters: true, deposit: true, withdraw: true,
    support: true, holidayPromo: true,
  },
  layout: {
    pages: DEFAULT_PAGE_BLOCKS,
    pageStyles: { order: defaultPageStyle(), history: defaultPageStyle(), deposit: defaultPageStyle(), more: defaultPageStyle() },
    orderCustomized: false,
  },
};

// ── normalization ────────────────────────────────────────────────────
function normalizeBlock(raw: any, def: LayoutBlockData | null): LayoutBlockData | null {
  if (!raw || typeof raw !== 'object') return null;
  const type = CUSTOM_BLOCK_TYPES.includes(raw.type) ? raw.type : (def ? def.type : null);
  if (!type) return null;
  const id = def ? def.id : str(raw.id, 64);
  if (!id || !/^[a-zA-Z0-9_-]+$/.test(id)) return null;
  const base = def || makeBlock(id, ({ button: 'Button', banner: 'Banner' } as Record<string,string>)[type] || '', { type });
  const c = (raw.colors && typeof raw.colors === 'object') ? raw.colors : {};
  return {
    id, type,
    label: raw.label == null ? base.label : String(raw.label).slice(0, 80),
    text: raw.text == null ? base.text : String(raw.text).slice(0, 600),
    url: raw.url == null ? base.url : safeBlockUrl(raw.url),
    action: str(raw.action, 40, base.action),
    // Theme is the customer's Light/Black escape hatch: always visible,
    // even if an old published/template config stored visible:false.
    visible: type === 'theme' ? true : raw.visible == null ? base.visible : raw.visible !== false,
    width: raw.width == null ? base.width : normalizeWidth(raw.width),
    height: clamp(raw.height ?? raw.minHeight, 0, 600, base.height),
    font: normalizeFontScale(raw.font ?? raw.fontScale ?? raw.fontSize, base.font),
    padding: clamp(raw.padding, 0, 64, base.padding),
    margin: clamp(raw.margin, 0, 64, base.margin),
    radius: clamp(raw.radius ?? raw.borderRadius, 0, 64, base.radius),
    align: ['left', 'center', 'right', 'stretch'].includes(raw.align) ? raw.align : base.align,
    // A color the stored config omits keeps the base (template) color; an
    // explicitly stored '' still clears it.
    colors: {
      text: (c.text ?? raw.textColor) == null ? base.colors.text : validColor(c.text ?? raw.textColor),
      bg: (c.bg ?? c.background ?? raw.bgColor) == null ? base.colors.bg : validColor(c.bg ?? c.background ?? raw.bgColor),
      border: (c.border ?? raw.borderColor) == null ? base.colors.border : validColor(c.border ?? raw.borderColor),
      accent: (c.accent ?? raw.accentColor) == null ? base.colors.accent : validColor(c.accent ?? raw.accentColor),
      icon: (c.icon ?? raw.iconColor) == null ? base.colors.icon : validColor(c.icon ?? raw.iconColor),
    },
  };
}

const BUILDER_DEFAULT_LABELS: Record<string, string> = {
  news: 'News', verify: 'Verify Phone', orderForm: 'Order Form', balance: 'Balance',
  amount: 'Amount', depositButton: 'Deposit Button', depositHistory: 'Deposit History',
};
function normalizePageBlocks(rawList: any, page: PageId, labelOverrides: Record<string, Partial<LayoutBlockData>>, baseBlocks: LayoutBlockData[] = DEFAULT_PAGE_BLOCKS[page]): LayoutBlockData[] {
  const defaults = baseBlocks.map(b =>
    labelOverrides[b.id] ? { ...b, ...labelOverrides[b.id] } : b);
  if (!Array.isArray(rawList) || !rawList.length) {
    return defaults.map(b => b.type === 'theme' ? { ...b, visible: true } : b);
  }
  // Backend block ids are page-prefixed ('order-header'); type is canonical.
  const known = new Map(defaults.map(b => [b.type, b]));
  const seen = new Set<string>();
  const out: LayoutBlockData[] = [];
  let customCount = 0;
  for (const raw of rawList) {
    if (!raw || typeof raw !== 'object') continue;
    const def = known.get(raw.type) || known.get(raw.id) || null;
    if (!def && !CUSTOM_BLOCK_TYPES.includes(raw.type)) continue; // unknown block: drop
    if (def && seen.has(def.id)) continue;
    if (!def && (customCount >= 30 || seen.has(String(raw.id)))) continue;
    const block = normalizeBlock(raw, def);
    if (!block) continue;
    if (def && BUILDER_DEFAULT_LABELS[def.type] === block.label) block.label = def.label;
    seen.add(block.id);
    if (!def) customCount++;
    out.push(block);
  }
  // Never lose a functional block the admin config omitted.
  for (const def of defaults) if (!seen.has(def.id)) out.push(def.type === 'theme' ? { ...def, visible: true } : def);
  return out;
}

const DEFAULT_ORDER_TYPES = ['header', 'news', 'verify', 'socials', 'category', 'service', 'orderForm', 'topServices'];
/** Template/default layouts always put socials before Category/Service.
 *  Only an explicit admin reorder (orderCustomized) may change that. Custom
 *  blocks keep their slots; functional blocks fill theirs canonically. */
function canonicalOrderBlocks(blocks: LayoutBlockData[]): LayoutBlockData[] {
  const functional = DEFAULT_ORDER_TYPES
    .map(type => blocks.find(b => b.type === type))
    .filter(Boolean) as LayoutBlockData[];
  let i = 0;
  return blocks.map(b => DEFAULT_ORDER_TYPES.includes(b.type) ? functional[i++] : b);
}

function normalizePageStyle(raw: any, base: PageStyle = defaultPageStyle()): PageStyle {
  if (!raw || typeof raw !== 'object') return { ...base };
  const bg = raw.bg ?? raw.background ?? raw.bgColor;
  const text = raw.text ?? raw.textColor;
  return {
    bg: bg == null ? base.bg : validColor(bg),
    text: text == null ? base.text : validColor(text),
    padding: clamp(raw.padding, 0, 48, base.padding),
    gap: clamp(raw.gap, 0, 48, base.gap),
  };
}

// `base` is the reseller's starting template: a published config overrides it
// field by field, and anything the config omits keeps the template value
// instead of snapping back to the Primora defaults. With no base this behaves
// exactly as before (DEFAULT_CUSTOMIZATION).
function normalizeHeader(raw: any, base: HeaderCustom): HeaderCustom {
  const d = JSON.parse(JSON.stringify(base)) as HeaderCustom;
  if (!raw || typeof raw !== 'object') return d;
  const pick = (v: any, list: string[], fb: string) => list.includes(v) ? v : fb;
  const items: HeaderCustomItem[] = [];
  const seenItem = new Set<string>();
  for (const it of (Array.isArray(raw.customItems) ? raw.customItems : [])) {
    if (!it || typeof it !== 'object' || items.length >= 8) continue;
    const id = String(it.id || '').slice(0, 48);
    if (!/^[a-zA-Z0-9_-]+$/.test(id) || seenItem.has(id)) continue;
    seenItem.add(id);
    items.push({ id, visible: it.visible !== false, label: String(it.label || '').slice(0, 24),
      icon: pick(it.icon, HEADER_ICONS, 'star'),
      action: pick(it.action, ['deposit','invite','url','order','history','more','notifications','search','none'], 'none'),
      url: safeHttpsUrl(it.url), color: validColor(it.color), bgColor: validColor(it.bgColor),
      size: clamp(it.size, 14, 40, 22), side: it.side === 'left' ? 'left' : 'right' });
  }
  const knownTop = ['avatar','identity','profileButton','notifications','search', ...items.map(i => 'custom:' + i.id)];
  const order: string[] = [];
  for (const id of (Array.isArray(raw.order) ? raw.order : [])) {
    if (knownTop.includes(id) && !order.includes(id)) order.push(id);
  }
  for (const id of knownTop) if (!order.includes(id)) order.push(id);
  const identityOrder: string[] = [];
  for (const id of (Array.isArray(raw.identityOrder) ? raw.identityOrder : [])) {
    if (['name','verified','balance'].includes(id) && !identityOrder.includes(id)) identityOrder.push(id);
  }
  for (const id of ['name','verified','balance']) if (!identityOrder.includes(id)) identityOrder.push(id);
  const a = raw.avatar || {}, n = raw.name || {}, v = raw.verified || {}, b = raw.balance || {};
  const act = (x: any, fb: any) => ({ size: clamp(x?.size, 14, 40, fb.size), color: validColor(x?.color), bgColor: validColor(x?.bgColor) });
  return {
    order, identityOrder,
    identityVisible: raw.identityVisible == null ? d.identityVisible : raw.identityVisible !== false,
    avatar: { visible: a.visible == null ? d.avatar.visible : a.visible !== false,
      size: clamp(a.size, 28, 80, d.avatar.size), shape: pick(a.shape, ['circle','rounded','square'], d.avatar.shape) as any,
      borderWidth: clamp(a.borderWidth, 0, 6, d.avatar.borderWidth),
      borderColor: validColor(a.borderColor), bgColor: validColor(a.bgColor) },
    name: { visible: n.visible == null ? d.name.visible : n.visible !== false,
      font: clamp(n.font, 10, 28, d.name.font), color: validColor(n.color) },
    verified: { visible: v.visible == null ? d.verified.visible : v.visible !== false,
      icon: pick(v.icon, ['check','star','shield','crown','heart','bolt'], d.verified.icon),
      color: validColor(v.color), bgColor: validColor(v.bgColor), size: clamp(v.size, 10, 36, d.verified.size),
      position: pick(v.position, ['afterName','beforeName','avatarCorner','ownRow'], d.verified.position) as any,
      showWhen: pick(v.showWhen, ['verified','always'], d.verified.showWhen) as any },
    balance: { visible: b.visible == null ? d.balance.visible : b.visible !== false,
      label: String(b.label ?? d.balance.label).slice(0, 24),
      format: pick(b.format, ['2dec','0dec','compact'], d.balance.format) as any,
      currency: String(b.currency ?? d.balance.currency).slice(0, 8),
      position: pick(b.position, ['underName','right','belowHeader'], d.balance.position) as any,
      font: clamp(b.font, 9, 26, d.balance.font), color: validColor(b.color) },
    notifications: act(raw.notifications, d.notifications),
    search: act(raw.search, d.search),
    profileButtonStyle: { font: clamp(raw.profileButtonStyle?.font, 9, 22, d.profileButtonStyle.font),
      color: validColor(raw.profileButtonStyle?.color), bgColor: validColor(raw.profileButtonStyle?.bgColor),
      borderColor: validColor(raw.profileButtonStyle?.borderColor),
      radius: clamp(raw.profileButtonStyle?.radius, 0, 32, d.profileButtonStyle.radius) },
    customItems: items,
  };
}
function normalizeCustomizationCore(input: any, base: AppCustomization = DEFAULT_CUSTOMIZATION): AppCustomization {
  const d = base;
  if (!input || typeof input !== 'object') return JSON.parse(JSON.stringify(d)) as AppCustomization;
  const mergeList = (list: any, defaults: any[], forceVisibleId?: string) => {
    if (!Array.isArray(list) || !list.length) return defaults;
    const known = new Map(defaults.map((x: any) => [x.id, x]));
    const seen = new Set<string>();
    const out: any[] = [];
    for (const item of list) {
      if (!item || !known.has(item.id) || seen.has(item.id)) continue;
      seen.add(item.id);
      out.push({
        ...known.get(item.id), ...item,
        label: String(item.label || known.get(item.id).label).slice(0, 40),
        icon: String(item.icon || known.get(item.id).icon).slice(0, 24),
        visible: item.id === forceVisibleId ? true : item.visible !== false,
      });
    }
    for (const def of defaults) if (!seen.has(def.id)) out.push(def);
    return out;
  };

  const news = {
    mode: normalizeNewsMode(input.news?.mode, d.news.mode),
    label: String(input.news?.label || d.news.label).slice(0, 16),
    text: String(input.news?.text || d.news.text).slice(0, 300),
    speed: Math.max(5, Math.min(60, Number(input.news?.speed) || d.news.speed)),
  };
  const invite = {
    enabled: input.invite?.enabled == null ? d.invite.enabled : input.invite.enabled !== false,
    label: String(input.invite?.label || d.invite.label).slice(0, 60),
    rewardText: String(input.invite?.rewardText || d.invite.rewardText).slice(0, 200),
  };

  // Layout may arrive as layout.pages[page] = blocks[] or {blocks, style},
  // with page styles in layout.pageStyles, page.style, or top-level pageStyles.
  const layoutIn = (input.layout && typeof input.layout === 'object') ? input.layout : {};
  const pagesIn = layoutIn.pages || input.pages || {};
  const stylesIn = layoutIn.pageStyles || layoutIn.styles || input.pageStyles || {};
  const pages = {} as Record<PageId, LayoutBlockData[]>;
  const pageStyles = {} as Record<PageId, PageStyle>;
  // Keep pre-builder settings working when a block label/text was not set.
  const overrides: Record<PageId, Record<string, Partial<LayoutBlockData>>> = {
    order: { news: { label: news.label, text: news.text } },
    history: {}, deposit: {},
    more: { invite: { label: invite.label, text: invite.rewardText } },
  };
  for (const page of ['order', 'history', 'deposit', 'more'] as PageId[]) {
    const entry = pagesIn[page];
    const list = Array.isArray(entry) ? entry : entry?.blocks;
    pages[page] = normalizePageBlocks(list, page, overrides[page], d.layout.pages[page]);
    pageStyles[page] = normalizePageStyle(stylesIn[page] || entry?.style || entry?.pageStyle, d.layout.pageStyles[page]);
  }
  const orderCustomized = layoutIn.orderCustomized === true;
  if (!orderCustomized) pages.order = canonicalOrderBlocks(pages.order);

  return {
    version: 3,
    socials: mergeList(input.socials, d.socials).map((s: any) => ({
      ...s,
      target: safeHttpsUrl(s.target),
      textColor: validColor(s.textColor), iconColor: validColor(s.iconColor), bgColor: validColor(s.bgColor),
    })),
    tabs: mergeList(input.tabs, d.tabs, 'order').map((t: any) => ({
      ...t,
      textColor: validColor(t.textColor), bgColor: validColor(t.bgColor),
      activeColor: validColor(t.activeColor), iconColor: validColor(t.iconColor),
      font: normalizeFontScale(t.font ?? t.fontScale ?? t.fontSize, 1, 12, 20),
      height: clamp(t.height, 0, 96, 0),
    })),
    news,
    profileButton: {
      visible: input.profileButton?.visible == null ? d.profileButton.visible : input.profileButton.visible !== false,
      label: String(input.profileButton?.label || d.profileButton.label).slice(0, 40),
      action: String(input.profileButton?.action || d.profileButton.action).slice(0, 40),
      url: input.profileButton?.url == null ? d.profileButton.url : safeHttpsUrl(input.profileButton.url),
      icon: String(input.profileButton?.icon || d.profileButton.icon).slice(0, 24),
    },
    header: normalizeHeader(input.header, d.header),
    shapes: normalizeShapes(input.shapes, d.shapes),
    historyTemplate: normalizeHistoryTemplate(input.historyTemplate, d.historyTemplate),
    invite,
    features: { ...d.features, ...(input.features || {}) },
    layout: { pages, pageStyles, orderCustomized },
  };
}


// ── Dark / light appearance variants ─────────────────────────────────
// Admin picks a separate template/layout for dark and light per reseller.
// Customer follows Telegram/device (system) unless the user toggles in More.
const cloneC = (c: AppCustomization): AppCustomization => JSON.parse(JSON.stringify(c));
function isLightHex(hex: string): boolean {
  const m = /^#([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return false;
  const [r, g, b] = [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16) / 255);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) > 0.55;
}
export function recolorVariant(source: AppCustomization, mode: ThemeMode): ThemeVariant {
  const c = cloneC(source);
  const light = mode === 'light';
  const pageBg = light ? '#fff7ed' : '#080d19';
  const pageText = light ? '#1c1917' : '#ffffff';
  const cardBg = light ? '#ffffff' : '#101827';
  const border = light ? '#fdba74' : '#2a3650';
  const primary = light ? '#b45309' : '#ffd700';
  const secondary = light ? '#0f766e' : '#00f5d4';
  for (const page of ['order', 'history', 'deposit', 'more'] as PageId[]) {
    c.layout.pageStyles[page] = { ...c.layout.pageStyles[page], bg: pageBg, text: pageText,
      padding: c.layout.pageStyles[page].padding || 12, gap: c.layout.pageStyles[page].gap || 10 };
    c.layout.pages[page] = c.layout.pages[page].map(b => ({
      ...b,
      colors: ['header', 'news', 'socials', 'text', 'spacer', 'divider'].includes(b.type)
        ? { text: pageText, bg: b.type === 'news' ? cardBg : '', border: b.type === 'news' ? border : '', accent: secondary, icon: secondary }
        : { text: pageText, bg: cardBg, border, accent: secondary, icon: secondary },
    }));
  }
  c.tabs = c.tabs.map(t => ({ ...t, bgColor: light ? '#ffedd5' : '#0d1526',
    textColor: light ? '#57534e' : '#94a3b8', activeColor: light ? '#9a3412' : secondary, iconColor: secondary }));
  c.socials = c.socials.map(x => ({ ...x, bgColor: cardBg, textColor: pageText, iconColor: secondary }));
  return { brandPrimaryColor: primary, brandSecondaryColor: secondary,
    socials: c.socials, tabs: c.tabs, news: c.news, profileButton: c.profileButton, header: c.header,
    invite: c.invite, shapes: c.shapes, historyTemplate: c.historyTemplate, features: c.features, layout: c.layout };
}
function variantFromCore(c: AppCustomization, primary: string, secondary: string): ThemeVariant {
  return { brandPrimaryColor: primary, brandSecondaryColor: secondary, socials: c.socials,
    tabs: c.tabs, news: c.news, profileButton: c.profileButton, header: c.header, invite: c.invite,
    shapes: c.shapes, historyTemplate: c.historyTemplate, features: c.features, layout: c.layout };
}

// Published Light variant may contain empty colors/dimensions (defaults,
// not an explicit admin design). Fill only empty colors with a true light
// palette and inherit Black proportions when Light still has default
// dimensions, so Light changes colors only and never looks squeezed.
// Explicit admin colors/dimensions in either variant are preserved.
function fillVariantDefaults(v: ThemeVariant, mode: ThemeMode): ThemeVariant {
  const light = mode === 'light';
  const pageBg = light ? '#fff7ed' : '#080d19';
  const pageText = light ? '#1c1917' : '#ffffff';
  const cardBg = light ? '#ffffff' : '#101827';
  const border = light ? '#fed7aa' : '#2a3650';
  const accent = light ? '#b45309' : '#ffd700';
  const icon = light ? '#0f766e' : '#00f5d4';
  for (const page of ['order','history','deposit','more'] as PageId[]) {
    const st = v.layout.pageStyles[page];
    if (!st.bg) st.bg = pageBg;
    if (!st.text) st.text = pageText;
    for (const b of v.layout.pages[page]) {
      if (!b.colors.text) b.colors.text = isLightHex(b.colors.bg || cardBg) ? '#1c1917' : '#ffffff';
      if (!b.colors.bg && !['header','text','spacer','divider'].includes(b.type)) b.colors.bg = cardBg;
      if (!b.colors.border && !['header','text','spacer','divider'].includes(b.type)) b.colors.border = border;
      if (!b.colors.accent) b.colors.accent = accent;
      if (!b.colors.icon) b.colors.icon = icon;
    }
  }
  v.socials = v.socials.map(x => ({ ...x,
    bgColor: x.bgColor || (light ? '#fff7ed' : '#101827'),
    textColor: x.textColor || (isLightHex(x.bgColor || (light ? '#fff7ed' : '#101827')) ? '#1c1917' : '#ffffff') }));
  v.tabs = v.tabs.map(t => ({ ...t,
    bgColor: t.bgColor || (light ? '#ffffff' : '#0d1526'),
    textColor: t.textColor || (isLightHex(t.bgColor || (light ? '#ffffff' : '#0d1526')) ? '#57534e' : '#94a3b8'),
    activeColor: t.activeColor || (light ? '#9a3412' : '#00f5d4'),
    iconColor: t.iconColor || (light ? '#0f766e' : '#00f5d4') }));
  if (!v.header.name.color) v.header.name.color = pageText;
  if (!v.header.balance.color) v.header.balance.color = light ? '#78716c' : '#94a3b8';
  if (!v.header.notifications.color) v.header.notifications.color = pageText;
  if (!v.header.notifications.bgColor) v.header.notifications.bgColor = cardBg;
  if (!v.header.search.color) v.header.search.color = icon;
  if (!v.header.search.bgColor) v.header.search.bgColor = cardBg;
  return v;
}
function syncDefaultLightDimensions(light: ThemeVariant, dark: ThemeVariant) {
  for (const page of ['order','history','deposit','more'] as PageId[]) {
    const ls = light.layout.pageStyles[page]; const ds = dark.layout.pageStyles[page];
    if (!ls.padding && ds.padding) ls.padding = ds.padding;
    if (!ls.gap && ds.gap) ls.gap = ds.gap;
    const used = new Set<number>();
    for (const b of light.layout.pages[page]) {
      const idx = dark.layout.pages[page].findIndex((d,i) => !used.has(i) && d.type === b.type);
      if (idx < 0) continue; used.add(idx);
      const d = dark.layout.pages[page][idx];
      const isDefault = b.font === 1 && !b.padding && !b.margin && !b.radius && !b.height;
      if (isDefault) { b.font=d.font; b.padding=d.padding; b.margin=d.margin; b.radius=d.radius; b.height=d.height; b.width=d.width; }
    }
  }
  for (const t of light.tabs) {
    const d = dark.tabs.find(x => x.id === t.id);
    if (!d) continue;
    if (t.font === 1 && d.font !== 1) t.font = d.font;
    if ((!t.height || t.height <= 56) && d.height > t.height) t.height = d.height;
  }
}

export function normalizeCustomization(input: any, base: AppCustomization = DEFAULT_CUSTOMIZATION): AppCustomization {
  const core = normalizeCustomizationCore(input, base);
  const appearanceIn = (input && typeof input === 'object' && input.appearance) || {};
  const mode: ThemePreference = ['system', 'dark', 'light'].includes(appearanceIn.mode) ? appearanceIn.mode : 'system';
  const legacyLight = isLightHex(core.layout.pageStyles.order.bg);
  const normalizeVariant = (raw: any, fallback: ThemeVariant): ThemeVariant => {
    if (!raw || typeof raw !== 'object' || !Object.keys(raw).length) return fallback;
    const vc = normalizeCustomizationCore(raw, { ...core, socials: fallback.socials, tabs: fallback.tabs,
      news: fallback.news, profileButton: fallback.profileButton, header: fallback.header, invite: fallback.invite,
      shapes: fallback.shapes, historyTemplate: fallback.historyTemplate,
      features: fallback.features, layout: fallback.layout });
    return variantFromCore(vc,
      validColor(raw.brandPrimaryColor ?? raw.brand_primary_color) || fallback.brandPrimaryColor,
      validColor(raw.brandSecondaryColor ?? raw.brand_secondary_color) || fallback.brandSecondaryColor);
  };
  const darkFallback = legacyLight ? recolorVariant(core, 'dark')
    : variantFromCore(core, '#ffd700', '#00f5d4');
  const lightFallback = legacyLight ? variantFromCore(core, '#b45309', '#0f766e')
    : recolorVariant(core, 'light');
  const dark = fillVariantDefaults(normalizeVariant(appearanceIn.dark, darkFallback), 'dark');
  const light = fillVariantDefaults(normalizeVariant(appearanceIn.light, lightFallback), 'light');
  syncDefaultLightDimensions(light, dark);
  core.appearance = { mode, dark, light };
  return core;
}
export function customizationForMode(c: AppCustomization, mode: ThemeMode): AppCustomization {
  const v = c.appearance?.[mode];
  if (!v) return c;
  return { ...c, socials: v.socials, tabs: v.tabs, news: v.news,
    profileButton: v.profileButton, header: v.header || c.header, invite: v.invite,
    shapes: v.shapes || c.shapes, historyTemplate: v.historyTemplate || c.historyTemplate, features: v.features, layout: v.layout };
}
