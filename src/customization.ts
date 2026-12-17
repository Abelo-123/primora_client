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
// Reset default = standard users app design: rounded social cards,
// circle header, pill tabs/buttons, rounded cards.
export const DEFAULT_SHAPES: ShapeCustom = { social:'rounded', header:'circle', tab:'pill', button:'pill', card:'rounded' };
export const HISTORY_TEMPLATES = ['table','original-panel','classic','cards','compact','timeline','chips','grouped','grid','minimal','detailed'] as const;
export type HistoryTemplate = typeof HISTORY_TEMPLATES[number];
export function normalizeShapes(raw:any, base:ShapeCustom=DEFAULT_SHAPES):ShapeCustom {
  const pick=(v:any,fb:ShapeKind)=>SHAPE_KINDS.includes(v)?v:fb;
  const r=raw&&typeof raw==='object'?raw:{};
  return {social:pick(r.social,base.social),header:pick(r.header,base.header),tab:pick(r.tab,base.tab),button:pick(r.button,base.button),card:pick(r.card,base.card)};
}
export function normalizeHistoryTemplate(raw:any,base:HistoryTemplate='original-panel'):HistoryTemplate {
  return HISTORY_TEMPLATES.includes(raw)?raw:base;
}

export interface HistoryColors {
  cardBg: string; headerBg: string; headerText: string; rowText: string; mutedText: string;
  orderId: string; service: string; qty: string; charge: string;
  statusCancelled: string; statusProcessing: string; statusCompleted: string;
  statusPartial: string; statusPending: string; border: string;
  searchBg: string; searchText: string; searchBorder: string; searchFocus: string;
  filterActiveBg: string; filterActiveText: string;
}
// Empty string = calm natural History palette for Light/Black. Explicit
// admin colours override and are canonical across both modes.
export const DEFAULT_HISTORY_COLORS: HistoryColors = {
  cardBg:'', headerBg:'', headerText:'', rowText:'', mutedText:'', orderId:'',
  service:'', qty:'', charge:'', statusCancelled:'', statusProcessing:'',
  statusCompleted:'', statusPartial:'', statusPending:'', border:'',
  searchBg:'', searchText:'', searchBorder:'', searchFocus:'',
  filterActiveBg:'', filterActiveText:'',
};
export const HISTORY_COLOR_KEYS = Object.keys(DEFAULT_HISTORY_COLORS) as (keyof HistoryColors)[];
const histColor = (v:any):string => {
  const s=String(v||'').trim().toLowerCase();
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/.test(s) || s==='transparent' ? s : '';
};
export function normalizeHistoryColors(raw:any, base:HistoryColors=DEFAULT_HISTORY_COLORS):HistoryColors {
  const r=raw&&typeof raw==='object'?raw:{};
  const out={...DEFAULT_HISTORY_COLORS};
  for (const k of HISTORY_COLOR_KEYS) out[k]=histColor(r[k] ?? base[k]);
  return out;
}
export function historyColorCssVars(colors:HistoryColors|undefined, primary:string, secondary:string, mode:'dark'|'light'='dark'):Record<string,string> {
  const c=normalizeHistoryColors(colors);
  const p=histColor(primary)||'#2481cc', s=histColor(secondary)||'#5b8def';
  // Empty History colours use a calm natural palette, never the dominant
  // brand/page text colour. Brand is only a small filter/search accent.
  // Explicit admin colours below always override these defaults.
  const d = mode==='light' ? {
    cardBg:'#ffffff', headerBg:'#f4f4f6', headerText:'#64748b', rowText:'#0f172a',
    mutedText:'#64748b', orderId:'#2481cc', service:'#0f172a', qty:'#64748b',
    charge:'#00a86f', cancelled:'#e53935', processing:'#2481cc', completed:'#00a86f',
    partial:'#b45309', pending:'#b45309', border:'#e2e8f0', searchBg:'#ffffff',
    searchText:'#0f172a', searchBorder:'#e2e8f0', link:'#2481cc',
  } : {
    cardBg:'#12121a', headerBg:'#181824', headerText:'#94a3b8', rowText:'#f8fafc',
    mutedText:'#94a3b8', orderId:'#2481cc', service:'#f8fafc', qty:'#94a3b8',
    charge:'#00d68f', cancelled:'#e53935', processing:'#2481cc', completed:'#00d68f',
    partial:'#fbbf24', pending:'#fbbf24', border:'#262633', searchBg:'#12121a',
    searchText:'#f8fafc', searchBorder:'#262633', link:'#2481cc',
  };
  const rgb=(hex:string)=>{const m=/^#([0-9a-f]{6})$/i.exec(hex);return m?[0,2,4].map(i=>parseInt(m[1].slice(i,i+2),16)/255):[0,0,0];};
  const lum=(hex:string)=>{const [r,g,b]=rgb(hex).map(v=>v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4));return .2126*r+.7152*g+.0722*b;};
  const filterBg=c.filterActiveBg||p;
  return {
    '--history-card-bg': c.cardBg||d.cardBg,
    '--history-header-bg': c.headerBg||d.headerBg,
    '--history-header-text': c.headerText||d.headerText,
    '--history-row-text': c.rowText||d.rowText,
    '--history-muted-text': c.mutedText||d.mutedText,
    '--history-order-id': c.orderId||d.orderId,
    '--history-service': c.service||d.service,
    '--history-link': d.link,
    '--history-qty': c.qty||d.qty,
    '--history-charge': c.charge||d.charge,
    '--history-status-cancelled': c.statusCancelled||d.cancelled,
    '--history-status-processing': c.statusProcessing||d.processing,
    '--history-status-completed': c.statusCompleted||d.completed,
    '--history-status-partial': c.statusPartial||d.partial,
    '--history-status-pending': c.statusPending||d.pending,
    '--history-border': c.border||d.border,
    '--history-search-bg': c.searchBg||d.searchBg,
    '--history-search-text': c.searchText||d.searchText,
    '--history-search-border': c.searchBorder||d.searchBorder,
    '--history-search-focus': c.searchFocus||s,
    '--history-filter-active-bg': filterBg,
    '--history-filter-active-text': c.filterActiveText||(lum(filterBg)>0.35?'#111827':'#ffffff'),
  };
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


// ── Every-button controls + editable deposit amount presets ─────────
// One canonical registry: admin edits/disables each named customer
// button; empty label/icon/colours inherit the built-in look.
export interface ControlCustom {
  visible: boolean; label: string; icon: string; imageUrl: string;
  textColor: string; bgColor: string; borderColor: string;
  radius: number; font: number; padding: number;
}
export interface DepositPreset { id: string; amount: number; label: string; visible: boolean }
export interface DepositPresetStyle {
  textColor: string; bgColor: string; borderColor: string;
  activeTextColor: string; activeBgColor: string; activeBorderColor: string;
  radius: number; font: number; padding: number;
}
export const CONTROL_DEFS: { id: string; page: PageId; label: string }[] = [
  { id: 'verifyButton', page: 'order', label: 'Verify button' },
  { id: 'categoryPicker', page: 'order', label: 'Category picker button' },
  { id: 'servicePicker', page: 'order', label: 'Service picker button' },
  { id: 'placeOrder', page: 'order', label: 'Place Order button' },
  { id: 'topServicesButton', page: 'order', label: 'Top Services button' },
  { id: 'historyFilterAll', page: 'history', label: 'History filter: All' },
  { id: 'historyFilterPending', page: 'history', label: 'History filter: Pending' },
  { id: 'historyFilterProcessing', page: 'history', label: 'History filter: Processing' },
  { id: 'historyFilterCompleted', page: 'history', label: 'History filter: Completed' },
  { id: 'historyFilterPartial', page: 'history', label: 'History filter: Partial' },
  { id: 'historyFilterCancelled', page: 'history', label: 'History filter: Cancelled' },
  { id: 'historySearchButton', page: 'history', label: 'History search button' },
  { id: 'historyRefreshButton', page: 'history', label: 'History refresh button' },
  { id: 'historyCancelButton', page: 'history', label: 'History Cancel button' },
  { id: 'historyCopyButton', page: 'history', label: 'History copy order ID' },
  { id: 'historyPlaceOrderButton', page: 'history', label: 'History Place an Order button' },
  { id: 'depositAmountInput', page: 'deposit', label: 'Deposit amount input' },
  { id: 'depositPayButton', page: 'deposit', label: 'Deposit / Pay button' },
  { id: 'depositOpenCheckoutButton', page: 'deposit', label: 'Open checkout button' },
  { id: 'depositCheckAgainButton', page: 'deposit', label: 'Check payment again button' },
  { id: 'depositDoneButton', page: 'deposit', label: 'Deposit Done button' },
  { id: 'userIdCopyButton', page: 'more', label: 'Copy User ID button' },
  { id: 'inviteCopyButton', page: 'more', label: 'Invite copy code button' },
  { id: 'referralApplyButton', page: 'more', label: 'Apply referral code button' },
  { id: 'referralRefreshButton', page: 'more', label: 'Referral earnings refresh button' },
  { id: 'referralWithdrawButton', page: 'more', label: 'Withdraw earnings button' },
  { id: 'promoteButton', page: 'more', label: 'Promote button' },
  { id: 'contactTelegramButton', page: 'more', label: 'Contact Telegram button' },
  { id: 'contactPhoneButton', page: 'more', label: 'Contact phone button' },
  { id: 'contactSupportButton', page: 'more', label: 'Contact support button' },
  { id: 'termsButton', page: 'more', label: 'Terms button' },
  { id: 'withdrawButton', page: 'more', label: 'Withdraw button' },
  { id: 'settingsButton', page: 'more', label: 'Settings button' },
  { id: 'languageButton', page: 'more', label: 'Language button' },
  { id: 'logoutButton', page: 'more', label: 'Logout button' },
];
export const DEFAULT_CONTROL: ControlCustom = {
  visible: true, label: '', icon: '', imageUrl: '',
  textColor: '', bgColor: '', borderColor: '', radius: 0, font: 0, padding: 0,
};
export const DEFAULT_DEPOSIT_PRESETS: DepositPreset[] = [10, 100, 1000, 10000]
  .map(amount => ({ id: `preset-${amount}`, amount, label: '', visible: true }));
export const DEFAULT_DEPOSIT_PRESET_STYLE: DepositPresetStyle = {
  textColor: '', bgColor: '', borderColor: '', activeTextColor: '',
  activeBgColor: '', activeBorderColor: '', radius: 0, font: 0, padding: 0,
};
// Photo/button images: https URL, or an admin-uploaded compressed
// data image (capped so one photo cannot bloat the settings row).
export function safeImageUrl(v: any): string {
  const s = String(v || '').trim();
  if (/^https:\/\/[^\s"'<>]+$/i.test(s)) return s.slice(0, 500);
  if (s.length <= 450000 && /^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(s)) return s;
  return '';
}
const ctlColor = (v: any): string => {
  const s = String(v || '').trim().toLowerCase();
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/.test(s) || s === 'transparent' ? s : '';
};
const ctlNum = (v: any, min: number, max: number) => {
  const n = Number(v); return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.round(n))) : 0;
};
export function normalizeControls(raw: any, base?: Record<string, ControlCustom>): Record<string, ControlCustom> {
  const r = raw && typeof raw === 'object' ? raw : {};
  const out: Record<string, ControlCustom> = {};
  for (const def of CONTROL_DEFS) {
    const x = r[def.id] && typeof r[def.id] === 'object' ? r[def.id] : {};
    const b = base?.[def.id] || DEFAULT_CONTROL;
    out[def.id] = {
      visible: x.visible == null ? b.visible : x.visible !== false,
      label: String(x.label ?? b.label).slice(0, 60),
      icon: String(x.icon ?? b.icon).slice(0, 24),
      imageUrl: safeImageUrl(x.imageUrl ?? b.imageUrl),
      textColor: ctlColor(x.textColor ?? b.textColor),
      bgColor: ctlColor(x.bgColor ?? b.bgColor),
      borderColor: ctlColor(x.borderColor ?? b.borderColor),
      radius: ctlNum(x.radius ?? b.radius, 0, 64),
      font: ctlNum(x.font ?? b.font, 0, 32),
      padding: ctlNum(x.padding ?? b.padding, 0, 40),
    };
  }
  return out;
}
export function normalizeDepositPresets(raw: any, base: DepositPreset[] = DEFAULT_DEPOSIT_PRESETS): DepositPreset[] {
  if (!Array.isArray(raw)) return base.map(p => ({ ...p }));
  const seen = new Set<string>(); const out: DepositPreset[] = [];
  for (const x of raw) {
    if (!x || typeof x !== 'object' || out.length >= 12) continue;
    const amount = Math.round(Number(x.amount));
    if (!Number.isFinite(amount) || amount < 1 || amount > 100000) continue;
    let id = String(x.id || `preset-${amount}`).slice(0, 48);
    if (!/^[a-zA-Z0-9_-]+$/.test(id)) id = `preset-${amount}`;
    if (seen.has(id)) id = `${id}-${out.length + 1}`;
    seen.add(id);
    out.push({ id, amount, label: String(x.label || '').slice(0, 24), visible: x.visible !== false });
  }
  return out;
}
export function normalizeDepositPresetStyle(raw: any, base: DepositPresetStyle = DEFAULT_DEPOSIT_PRESET_STYLE): DepositPresetStyle {
  const r = raw && typeof raw === 'object' ? raw : {};
  return {
    textColor: ctlColor(r.textColor ?? base.textColor), bgColor: ctlColor(r.bgColor ?? base.bgColor),
    borderColor: ctlColor(r.borderColor ?? base.borderColor),
    activeTextColor: ctlColor(r.activeTextColor ?? base.activeTextColor),
    activeBgColor: ctlColor(r.activeBgColor ?? base.activeBgColor),
    activeBorderColor: ctlColor(r.activeBorderColor ?? base.activeBorderColor),
    radius: ctlNum(r.radius ?? base.radius, 0, 64), font: ctlNum(r.font ?? base.font, 0, 32),
    padding: ctlNum(r.padding ?? base.padding, 0, 40),
  };
}
export function controlStyle(c: ControlCustom | undefined): Record<string, any> {
  if (!c) return {};
  const s: Record<string, any> = {};
  if (c.textColor) s.color = c.textColor;
  if (c.bgColor) s.background = c.bgColor;
  if (c.borderColor) { s.border = `1px solid ${c.borderColor}`; }
  if (c.radius) s.borderRadius = c.radius;
  if (c.font) s.fontSize = c.font;
  if (c.padding) s.padding = c.padding;
  return s;
}

export interface BlockColors { text: string; bg: string; border: string; accent: string; icon: string }
export interface LayoutBlockData {
  id: string; type: string; label: string; text: string; url: string; action: string; imageUrl: string;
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
  invite: AppCustomization['invite']; shapes: ShapeCustom; historyTemplate: HistoryTemplate; historyColors: HistoryColors; controls: Record<string, ControlCustom>; depositPresets: DepositPreset[]; depositPresetStyle: DepositPresetStyle; features: Record<string, boolean>;
  layout: AppCustomization['layout'];
}
export interface AppCustomization {
  version: number;
  appearance?: { mode: ThemePreference; canonicalMode?: ThemeMode; dark: ThemeVariant; light: ThemeVariant };
  socials: SocialCustom[];
  tabs: TabCustom[];
  news: { mode: NewsMode; label: string; text: string; speed: number };
  profileButton: { visible: boolean; label: string; action: string; url: string; icon: string; imageUrl: string };
  header: HeaderCustom;
  invite: { enabled: boolean; label: string; rewardText: string };
  shapes: ShapeCustom;
  historyTemplate: HistoryTemplate;
  historyColors: HistoryColors;
  controls: Record<string, ControlCustom>;
  depositPresets: DepositPreset[];
  depositPresetStyle: DepositPresetStyle;
  features: Record<string, boolean>;
  layout: {
    pages: Record<PageId, LayoutBlockData[]>;
    pageStyles: Record<PageId, PageStyle>;
    /** True only after admin explicitly reorders Order blocks. */
    orderCustomized: boolean;
  };
}

export const CUSTOM_BLOCK_TYPES = ['text', 'button', 'banner', 'photo', 'spacer', 'divider'];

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
    id, type: id, label, text: '', url: '', action: '', imageUrl: '', visible: true,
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
  ].map(t => ({ ...t, textColor: '', bgColor: '', activeColor: '', iconColor: '', font: 1, height: 56 })),
  news: { mode: 'scrolling', label: 'NEWS', text: '', speed: 18 },
  profileButton: { visible: true, label: '+ ADD FUNDS', action: 'deposit', url: '', icon: 'plus', imageUrl: '' },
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
  historyTemplate: 'original-panel',
  historyColors: { ...DEFAULT_HISTORY_COLORS },
  controls: normalizeControls(null),
  depositPresets: DEFAULT_DEPOSIT_PRESETS.map(p => ({ ...p })),
  depositPresetStyle: { ...DEFAULT_DEPOSIT_PRESET_STYLE },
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
    imageUrl: safeImageUrl(raw.imageUrl ?? base.imageUrl),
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
      imageUrl: safeImageUrl(input.profileButton?.imageUrl),
    },
    header: normalizeHeader(input.header, d.header),
    shapes: normalizeShapes(input.shapes, d.shapes),
    historyTemplate: normalizeHistoryTemplate(input.historyTemplate, d.historyTemplate),
    historyColors: normalizeHistoryColors(input.historyColors, d.historyColors),
    controls: normalizeControls(input.controls, d.controls),
    depositPresets: normalizeDepositPresets(input.depositPresets, d.depositPresets),
    depositPresetStyle: normalizeDepositPresetStyle(input.depositPresetStyle, d.depositPresetStyle),
    invite,
    features: { ...d.features, ...(input.features || {}) },
    layout: { pages, pageStyles, orderCustomized },
  };
}


// ── Dark / light appearance variants ─────────────────────────────────
// Admin picks a separate template/layout for dark and light per reseller.
// Customer follows Telegram/device (system) unless the user toggles in More.
function isLightHex(hex: string): boolean {
  const m = /^#([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return false;
  const [r, g, b] = [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16) / 255);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) > 0.55;
}

export function variantFromCore(c: AppCustomization, primary: string, secondary: string): ThemeVariant {
  const core = JSON.parse(JSON.stringify(c)); delete core.appearance;
  return { ...core, brandPrimaryColor: primary, brandSecondaryColor: secondary };
}

// Published Light variant may contain empty colors/dimensions (defaults,
// not an explicit admin design). Fill only empty colors with a true light
// palette and inherit Black proportions when Light still has default
// dimensions, so Light changes colors only and never looks squeezed.
// Explicit admin colors/dimensions in either variant are preserved.
function fillVariantDefaults(v: ThemeVariant, mode: ThemeMode): ThemeVariant {
  const light = mode === 'light';
  // Standard users palette. Light and Black share the same blue accent,
  // socials, shapes and layout; only surfaces and text change.
  const pageBg = light ? '#f4f4f6' : '#181824';
  const pageText = light ? '#0f172a' : '#f8fafc';
  const cardBg = light ? '#ffffff' : '#12121a';
  const border = light ? '#e2e8f0' : '#262633';
  const accent = '#2481cc';
  const icon = '#2481cc';
  for (const page of ['order','history','deposit','more'] as PageId[]) {
    const st = v.layout.pageStyles[page];
    if (!st.bg) st.bg = pageBg;
    if (!st.text) st.text = pageText;
    for (const b of v.layout.pages[page]) {
      if (!b.colors.text) b.colors.text = isLightHex(b.colors.bg || cardBg) ? '#0f172a' : '#f8fafc';
      if (!b.colors.bg && !['header','text','photo','spacer','divider'].includes(b.type)) b.colors.bg = cardBg;
      if (!b.colors.border && !['header','text','photo','spacer','divider'].includes(b.type)) b.colors.border = border;
      if (!b.colors.accent) b.colors.accent = accent;
      if (!b.colors.icon) b.colors.icon = icon;
    }
  }
  v.socials = v.socials.map(x => ({ ...x,
    bgColor: x.bgColor || cardBg,
    textColor: x.textColor || pageText }));
  v.tabs = v.tabs.map(t => ({ ...t,
    bgColor: t.bgColor || cardBg,
    textColor: t.textColor || (light ? '#64748b' : '#94a3b8'),
    activeColor: t.activeColor || '#2481cc',
    iconColor: t.iconColor || (light ? '#64748b' : '#94a3b8') }));
  if (!v.header.name.color) v.header.name.color = pageText;
  if (!v.header.balance.color) v.header.balance.color = light ? '#64748b' : '#94a3b8';
  if (!v.header.notifications.color) v.header.notifications.color = pageText;
  if (!v.header.notifications.bgColor) v.header.notifications.bgColor = cardBg;
  if (!v.header.search.color) v.header.search.color = icon;
  if (!v.header.search.bgColor) v.header.search.bgColor = cardBg;
  return v;
}

// ── One canonical customisation, Light/Black is night mode only ─────
// Structure (socials count/order/visibility, shapes, layout, header,
// profile button, NEWS, tabs, features, History) and brand/accent hues
// are shared. A mode switch only transforms surface/text/border
// contrast. Legacy divergent variants are canonicalised on normalize:
// core-matching variant wins (core is the last published/edited slot),
// otherwise the more customised variant wins over an untouched default.
type Hsl = { h: number; s: number; l: number };
function hexToHsl(hex: string): Hsl | null {
  const m = /^#([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return null;
  const [r, g, b] = [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s, l };
}
function hslToHex({ h, s, l }: Hsl): string {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x]
    : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return '#' + [r, g, b].map(v => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('');
}
function luminance(hex: string): number {
  const m = /^#([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return 0;
  const f = (v: number) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(parseInt(m[1].slice(0, 2), 16)) + 0.7152 * f(parseInt(m[1].slice(2, 4), 16))
    + 0.0722 * f(parseInt(m[1].slice(4, 6), 16));
}
function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
function surfaceForMode(hex: string, mode: ThemeMode, kind: 'page' | 'card' | 'border' = 'card'): string {
  if (!hex) return '';
  const hsl = hexToHsl(hex);
  if (!hsl) return hex;
  const light = mode === 'light';
  // Filled defaults map to the exact opposite defaults (round-trip stable).
  const defaults: Record<string, string> = light
    ? { '#181824': '#f4f4f6', '#12121a': '#ffffff', '#262633': '#e2e8f0',
        '#080d19': '#fff7ed', '#101827': '#ffffff', '#0d1526': '#ffffff', '#2a3650': '#fed7aa' }
    : { '#f4f4f6': '#181824', '#ffffff': '#12121a', '#e2e8f0': '#262633',
        '#fff7ed': '#080d19', '#fed7aa': '#2a3650' };
  if (defaults[hex.toLowerCase()]) return defaults[hex.toLowerCase()];
  // Already the right polarity: keep the admin surface exactly.
  if (light ? hsl.l >= 0.72 : hsl.l <= 0.32) return hex.toLowerCase();
  const l = light ? (kind === 'page' ? 0.96 : kind === 'border' ? 0.82 : 0.97)
    : (kind === 'page' ? 0.06 : kind === 'border' ? 0.28 : 0.10);
  return hslToHex({ h: hsl.h, s: Math.min(hsl.s, light ? 0.38 : 0.45), l });
}
function foregroundForMode(hex: string, bg: string, mode: ThemeMode, min = 4.5): string {
  if (!hex) return '';
  const hsl = hexToHsl(hex);
  if (!hsl || !hexToHsl(bg)) return hex.toLowerCase();
  const defaults: Record<string, string> = mode === 'light'
    ? { '#94a3b8': '#64748b', '#f8fafc': '#0f172a',
        '#ffd700': '#9a3412', '#00f5d4': '#0f766e' }
    : { '#64748b': '#94a3b8', '#0f172a': '#f8fafc', '#57534e': '#94a3b8', '#78716c': '#94a3b8' };
  if (defaults[hex.toLowerCase()]) return defaults[hex.toLowerCase()];
  if (contrast(hex, bg) >= min) return hex.toLowerCase();
  if (hsl.s < 0.08) return mode === 'light' ? '#0f172a' : '#f8fafc';
  let l = hsl.l;
  for (let i = 0; i < 40; i++) {
    l += mode === 'light' ? -0.025 : 0.025;
    if (l <= 0.08 || l >= 0.94) break;
    const candidate = hslToHex({ ...hsl, l });
    if (contrast(candidate, bg) >= min) return candidate;
  }
  return hslToHex({ ...hsl, l: mode === 'light' ? 0.22 : 0.82 });
}
export function canonicalStructure(c: any): any {
  const stripHeader = (h: any) => JSON.parse(JSON.stringify(h, (k, v) =>
    ['color', 'bgColor', 'borderColor'].includes(k) ? undefined : v));
  return {
    socials: c.socials.map((x: any) => [x.id, x.label, x.icon, x.visible, x.target]),
    tabs: c.tabs.map((x: any) => [x.id, x.label, x.icon, x.visible, x.font, x.height]),
    news: c.news, profileButton: c.profileButton, header: stripHeader(c.header),
    invite: c.invite, shapes: c.shapes, historyTemplate: c.historyTemplate, features: c.features,
    controls: Object.fromEntries(Object.entries(c.controls || {}).map(([k, x]: any) => [k, [x.visible, x.label, x.icon, x.imageUrl, x.radius, x.font, x.padding]])),
    depositPresets: c.depositPresets,
    depositPresetStyle: c.depositPresetStyle ? [c.depositPresetStyle.radius, c.depositPresetStyle.font, c.depositPresetStyle.padding] : [],
    layout: {
      orderCustomized: !!c.layout.orderCustomized,
      pageStyles: Object.fromEntries(Object.entries(c.layout.pageStyles).map(([p, s]: any) => [p, [s.padding, s.gap]])),
      pages: Object.fromEntries(Object.entries(c.layout.pages).map(([p, blocks]: any) =>
        [p, blocks.map((b: any) => [b.id, b.type, b.label, b.text, b.url, b.action || '', b.imageUrl || '', b.visible,
          String(b.width), b.height, b.font, b.padding, b.margin, b.radius, b.align])])),
    },
  };
}
function diffCount(a: any, b: any): number {
  if (JSON.stringify(a) === JSON.stringify(b)) return 0;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return 1;
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  let n = 0;
  for (const k of keys) n += diffCount(a[k], b[k]);
  return n;
}
function colorFingerprint(c: any): string {
  return JSON.stringify([
    c.socials.map((x: any) => [x.textColor, x.iconColor, x.bgColor]),
    c.tabs.map((x: any) => [x.textColor, x.bgColor, x.activeColor, x.iconColor]),
    c.header, c.historyColors, c.controls, c.depositPresetStyle, Object.values(c.layout.pageStyles).map((s: any) => [s.bg, s.text]),
    Object.values(c.layout.pages).flatMap((blocks: any) => blocks.map((b: any) => b.colors)),
  ]).toLowerCase();
}
export function transformVariantForMode(source: any, sourceMode: ThemeMode, targetMode: ThemeMode,
  primary: string, secondary: string): ThemeVariant {
  const c = JSON.parse(JSON.stringify(source));
  delete c.appearance; delete c.brandPrimaryColor; delete c.brandSecondaryColor;
  if (sourceMode !== targetMode) {
    for (const page of ['order', 'history', 'deposit', 'more'] as PageId[]) {
      const st = c.layout.pageStyles[page];
      st.bg = surfaceForMode(st.bg, targetMode, 'page');
      st.text = foregroundForMode(st.text, st.bg || (targetMode === 'light' ? '#f4f4f6' : '#181824'), targetMode);
      for (const b of c.layout.pages[page]) {
        b.colors.bg = surfaceForMode(b.colors.bg, targetMode, 'card');
        b.colors.border = surfaceForMode(b.colors.border, targetMode, 'border');
        const bg = b.colors.bg || st.bg || (targetMode === 'light' ? '#ffffff' : '#12121a');
        b.colors.text = foregroundForMode(b.colors.text, bg, targetMode);
        b.colors.accent = foregroundForMode(b.colors.accent, bg, targetMode, 3);
        b.colors.icon = foregroundForMode(b.colors.icon, bg, targetMode, 3);
      }
    }
    const pageBg = c.layout.pageStyles.order.bg || (targetMode === 'light' ? '#f4f4f6' : '#181824');
    c.socials = c.socials.map((x: any) => {
      const bg = surfaceForMode(x.bgColor, targetMode, 'card');
      const against = bg || pageBg;
      return { ...x, bgColor: bg, textColor: foregroundForMode(x.textColor, against, targetMode),
        iconColor: foregroundForMode(x.iconColor, against, targetMode, 3) };
    });
    c.tabs = c.tabs.map((t: any) => {
      const bg = surfaceForMode(t.bgColor, targetMode, 'card');
      const against = bg || pageBg;
      return { ...t, bgColor: bg, textColor: foregroundForMode(t.textColor, against, targetMode),
        activeColor: foregroundForMode(t.activeColor, against, targetMode, 3),
        iconColor: foregroundForMode(t.iconColor, against, targetMode, 3) };
    });
    const h = c.header;
    h.avatar.bgColor = surfaceForMode(h.avatar.bgColor, targetMode, 'card');
    h.avatar.borderColor = surfaceForMode(h.avatar.borderColor, targetMode, 'border');
    h.name.color = foregroundForMode(h.name.color, pageBg, targetMode);
    h.balance.color = foregroundForMode(h.balance.color, pageBg, targetMode);
    h.verified.bgColor = surfaceForMode(h.verified.bgColor, targetMode, 'card');
    h.verified.color = foregroundForMode(h.verified.color, h.verified.bgColor || pageBg, targetMode, 3);
    for (const key of ['notifications', 'search'] as const) {
      h[key].bgColor = surfaceForMode(h[key].bgColor, targetMode, 'card');
      h[key].color = foregroundForMode(h[key].color, h[key].bgColor || pageBg, targetMode, 3);
    }
    h.profileButtonStyle.bgColor = surfaceForMode(h.profileButtonStyle.bgColor, targetMode, 'card');
    h.profileButtonStyle.borderColor = surfaceForMode(h.profileButtonStyle.borderColor, targetMode, 'border');
    h.profileButtonStyle.color = foregroundForMode(h.profileButtonStyle.color,
      h.profileButtonStyle.bgColor || pageBg, targetMode);
    h.customItems = h.customItems.map((x: any) => {
      const bg = surfaceForMode(x.bgColor, targetMode, 'card');
      return { ...x, bgColor: bg, color: foregroundForMode(x.color, bg || pageBg, targetMode, 3) };
    });

    if (c.controls) for (const x of Object.values(c.controls) as any[]) {
      x.bgColor = surfaceForMode(x.bgColor, targetMode, 'card');
      x.borderColor = surfaceForMode(x.borderColor, targetMode, 'border');
      x.textColor = foregroundForMode(x.textColor, x.bgColor || pageBg, targetMode);
    }
    if (c.depositPresetStyle) {
      const ps = c.depositPresetStyle;
      ps.bgColor = surfaceForMode(ps.bgColor, targetMode, 'card');
      ps.borderColor = surfaceForMode(ps.borderColor, targetMode, 'border');
      ps.textColor = foregroundForMode(ps.textColor, ps.bgColor || pageBg, targetMode);
      ps.activeBgColor = surfaceForMode(ps.activeBgColor, targetMode, 'card');
      ps.activeBorderColor = surfaceForMode(ps.activeBorderColor, targetMode, 'border');
      ps.activeTextColor = foregroundForMode(ps.activeTextColor, ps.activeBgColor || pageBg, targetMode);
    }
    // Explicit History colours: surfaces transform, text/status hues keep
    // identity with contrast correction. Empty stays empty (theme-driven).
    if (c.historyColors) {
      const hc=c.historyColors;
      hc.cardBg=surfaceForMode(hc.cardBg,targetMode,'card');
      hc.headerBg=surfaceForMode(hc.headerBg,targetMode,'card');
      hc.searchBg=surfaceForMode(hc.searchBg,targetMode,'card');
      hc.border=surfaceForMode(hc.border,targetMode,'border');
      hc.searchBorder=surfaceForMode(hc.searchBorder,targetMode,'border');
      const against=hc.cardBg||pageBg;
      for (const k of ['headerText','rowText','mutedText','service','qty','searchText'] as const)
        hc[k]=foregroundForMode(hc[k],against,targetMode);
      for (const k of ['orderId','charge','statusCancelled','statusProcessing','statusCompleted','statusPartial','statusPending','searchFocus'] as const)
        hc[k]=foregroundForMode(hc[k],against,targetMode,3);
      hc.filterActiveBg=surfaceForMode(hc.filterActiveBg,targetMode,'card');
      if (hc.filterActiveText) hc.filterActiveText=foregroundForMode(hc.filterActiveText,hc.filterActiveBg||against,targetMode);
    }
  }
  return fillVariantDefaults({ ...c, brandPrimaryColor: primary, brandSecondaryColor: secondary }, targetMode);
}
export function recolorVariant(source: AppCustomization, mode: ThemeMode): ThemeVariant {
  const sourceMode: ThemeMode = isLightHex(source.layout.pageStyles.order.bg) ? 'light' : 'dark';
  return transformVariantForMode(source, sourceMode, mode,
    '#2481cc', '#5b8def');
}


export function normalizeCustomization(input: any, base: AppCustomization = DEFAULT_CUSTOMIZATION): AppCustomization {
  const coreIn = normalizeCustomizationCore(input, base);
  const appearanceIn = (input && typeof input === 'object' && input.appearance) || {};
  const mode: ThemePreference = ['system', 'dark', 'light'].includes(appearanceIn.mode) ? appearanceIn.mode : 'system';
  const has = (raw: any) => !!raw && typeof raw === 'object' && Object.keys(raw).length > 0;
  const parseVariant = (raw: any, fallbackPrimary: string, fallbackSecondary: string): ThemeVariant => {
    const vc = normalizeCustomizationCore(raw, base);
    return variantFromCore(vc,
      (validColor(raw.brandPrimaryColor ?? raw.brand_primary_color) || fallbackPrimary).toLowerCase(),
      (validColor(raw.brandSecondaryColor ?? raw.brand_secondary_color) || fallbackSecondary).toLowerCase());
  };
  const coreMode: ThemeMode = isLightHex(coreIn.layout.pageStyles.order.bg) ? 'light' : 'dark';
  const coreVariant = variantFromCore(coreIn,
    '#2481cc', '#5b8def');
  const darkRaw = has(appearanceIn.dark) ? parseVariant(appearanceIn.dark, '#2481cc', '#5b8def') : null;
  const lightRaw = has(appearanceIn.light) ? parseVariant(appearanceIn.light, '#2481cc', '#5b8def') : null;
  let canonical: ThemeVariant; let canonicalMode: ThemeMode;
  if (darkRaw && lightRaw) {
    const coreStruct = JSON.stringify(canonicalStructure(coreIn));
    const darkStruct = JSON.stringify(canonicalStructure(darkRaw));
    const lightStruct = JSON.stringify(canonicalStructure(lightRaw));
    const defaults = canonicalStructure(normalizeCustomizationCore(DEFAULT_CUSTOMIZATION, base));
    const darkScore = diffCount(canonicalStructure(darkRaw), defaults);
    const lightScore = diffCount(canonicalStructure(lightRaw), defaults);
    if (darkStruct === lightStruct) {
      // Same structure: stored canonical slot, else core colours, identify
      // the last edited slot. This keeps normalize round-trip stable.
      if (appearanceIn.canonicalMode === 'light') { canonical = lightRaw; canonicalMode = 'light'; }
      else if (appearanceIn.canonicalMode === 'dark') { canonical = darkRaw; canonicalMode = 'dark'; }
      else {
        const coreColors = colorFingerprint(coreIn);
        if (colorFingerprint(lightRaw) === coreColors && colorFingerprint(darkRaw) !== coreColors) {
          canonical = lightRaw; canonicalMode = 'light';
        } else { canonical = darkRaw; canonicalMode = 'dark'; }
      }
    } else if (darkStruct === coreStruct && lightStruct !== coreStruct
        && !(darkScore <= 3 && lightScore > darkScore + 3)) {
      canonical = darkRaw; canonicalMode = 'dark';
    } else if (lightStruct === coreStruct && darkStruct !== coreStruct
        && !(lightScore <= 3 && darkScore > lightScore + 3)) {
      canonical = lightRaw; canonicalMode = 'light';
    } else if (lightScore > darkScore) { canonical = lightRaw; canonicalMode = 'light'; }
    else { canonical = darkRaw; canonicalMode = 'dark'; }
  } else if (darkRaw) { canonical = darkRaw; canonicalMode = 'dark'; }
  else if (lightRaw) { canonical = lightRaw; canonicalMode = 'light'; }
  else { canonical = coreVariant; canonicalMode = coreMode; }
  const primary = canonical.brandPrimaryColor.toLowerCase();
  const secondary = canonical.brandSecondaryColor.toLowerCase();
  const dark = transformVariantForMode(canonical, canonicalMode, 'dark', primary, secondary);
  const light = transformVariantForMode(canonical, canonicalMode, 'light', primary, secondary);
  const canonicalCore = canonicalMode === 'dark' ? dark : light;
  const { brandPrimaryColor: _p, brandSecondaryColor: _s, ...coreFields } = canonicalCore as any;
  return { ...coreFields, appearance: { mode, canonicalMode, dark, light } };
}

export function customizationForMode(c: AppCustomization, mode: ThemeMode): AppCustomization {
  const v = c.appearance?.[mode];
  if (!v) return c;
  return { ...c, socials: v.socials, tabs: v.tabs, news: v.news,
    profileButton: v.profileButton, header: v.header || c.header, invite: v.invite,
    shapes: v.shapes || c.shapes, historyTemplate: v.historyTemplate || c.historyTemplate,
    historyColors: v.historyColors || c.historyColors, controls: v.controls || c.controls,
    depositPresets: v.depositPresets || c.depositPresets, depositPresetStyle: v.depositPresetStyle || c.depositPresetStyle,
    features: v.features, layout: v.layout };
}
