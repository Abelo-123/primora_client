import type {
    Service, Deposit,
    AuthResponse, OrderResponse, OrdersListResponse,
    DepositResponse, AlertsResponse, StatusSyncResponse,
    CustomField,
} from './types';
import { getInitDataRaw } from './helpers/telegram';
import {
    RESELLER_ID, RESELLER_NAME, IS_DEFAULT_RESELLER, RESELLER_TEMPLATE,
    SETTINGS_CACHE_KEY, SETTINGS_TIMESTAMP_KEY,
    SERVICES_CACHE_KEY, SERVICES_TIMESTAMP_KEY,
    settingsBelongToReseller,
} from './reseller';

export { RESELLER_ID, SETTINGS_CACHE_KEY, SERVICES_CACHE_KEY };

export const NODE_API_URL = (import.meta.env.VITE_NODE_API_URL || 'https://promre-back-neh2.onrender.com/api').replace(/\/+$/, '');

function unwrapServices(data: any): Service[] {
    if (data && !Array.isArray(data) && data.error) throw new Error(String(data.error));
    const list = Array.isArray(data) ? data : (Array.isArray(data?.services) ? data.services : null);
    if (!list) throw new Error('Primora API returned an unexpected services response');
    return list.filter((s: any) => s && (s.service ?? s.id) != null && s.name && s.category);
}

const isDev = import.meta.env.DEV;

function debug(...args: any[]) {
    if (isDev) console.log(...args);
}

function debugError(...args: any[]) {
    if (isDev) console.error(...args);
}

async function nodeApiFetch<T>(
    endpoint: string,
    options?: RequestInit,
    timeoutMs = 15000
): Promise<T> {
    let url = `${NODE_API_URL}${endpoint}`;
    
    // Prepare headers
    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(options?.headers as Record<string, string> || {}),
    };

    const initData = getInitDataRaw() || '';
    let body = options?.body;

    // Auto-inject initData
    if (options?.method === 'POST' || options?.method === 'PUT') {
        if (typeof body === 'string') {
            try {
                const parsed = JSON.parse(body);
                if (!parsed.initData) parsed.initData = initData;
                body = JSON.stringify(parsed);
            } catch(e) {}
        } else if (!body) {
            body = JSON.stringify({ initData });
        }
    } else {
        // GET requests: append initData to query params
        const sep = url.includes('?') ? '&' : '?';
        url += `${sep}initData=${encodeURIComponent(initData)}`;
    }

    debug('[API] Fetching:', url);

    // Safely create abort controller for older WebViews
    let controller: AbortController | undefined;
    let signal: AbortSignal | undefined;
    if (typeof AbortController !== 'undefined') {
        controller = new AbortController();
        signal = controller.signal;
    }
    
    const timeoutId = setTimeout(() => {
        if (controller) controller.abort();
    }, timeoutMs);

    try {
        const res = await fetch(url, {
            ...options,
            headers,
            body,
            signal,
        });

        clearTimeout(timeoutId);

        if (!res.ok) {
            const errorText = await res.text();
            debugError('[API] Error:', res.status, errorText);
            throw new Error(errorText || `HTTP ${res.status}`);
        }

        const data = await res.json();
        debug('[API] Success:', endpoint);
        return data;
    } catch (err: any) {
        clearTimeout(timeoutId);
        if (err.name === 'AbortError') {
            throw new Error('Request timeout - please check your connection');
        }
        throw err;
    }
}

// ---------------------------------------------------------------------------
// Endpoints directly via Node API
// ---------------------------------------------------------------------------

export async function authenticateTelegram(initData: string): Promise<AuthResponse> {
    return nodeApiFetch<AuthResponse>('/app/auth', {
        method: 'POST',
        body: JSON.stringify({ initData }),
    });
}

// Cache keys come from ./reseller and are scoped to this deployment's
// build-time reseller, so settings/colors/services never mix across resellers.
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes cache for services (SWR pattern)
const SETTINGS_CACHE_DURATION = 1 * 60 * 1000; // 1 minute cache for settings

export async function getServices(useCache = true, forceRefresh = false): Promise<Service[]> {
    if (useCache && !forceRefresh) {
        try {
            const cached = localStorage.getItem(SERVICES_CACHE_KEY);
            const timestamp = localStorage.getItem(SERVICES_TIMESTAMP_KEY);
            if (cached && timestamp) {
                const age = Date.now() - parseInt(timestamp);
                if (age < CACHE_DURATION) {
                    try {
                        const parsed = JSON.parse(cached);
                        if (Array.isArray(parsed)) return parsed;
                    } catch(e) {}
                }
            }
        } catch (e) {}
    }

    try {
        const endpoint = forceRefresh ? '/services?refresh=1' : '/services';
        const data = await nodeApiFetch<any>(endpoint);
        const validData = unwrapServices(data);
        if (validData.length > 0) {
            localStorage.setItem(SERVICES_CACHE_KEY, JSON.stringify(validData));
            localStorage.setItem(SERVICES_TIMESTAMP_KEY, Date.now().toString());
        }
        return validData;
    } catch (err) {
        const cached = localStorage.getItem(SERVICES_CACHE_KEY);
        if (cached) {
            try {
                const parsed = JSON.parse(cached);
                if (Array.isArray(parsed)) return parsed;
            } catch(e) {}
        }
        throw err instanceof Error ? err : new Error('Failed to load services');
    }
}

export async function refreshServices(): Promise<Service[]> {
    try {
        const data = await nodeApiFetch<any>('/services?refresh=1');
        const validData = unwrapServices(data);
        if (validData.length > 0) {
            localStorage.setItem(SERVICES_CACHE_KEY, JSON.stringify(validData));
            localStorage.setItem(SERVICES_TIMESTAMP_KEY, Date.now().toString());
        }
        return validData;
    } catch (err) {
        return [];
    }
}

export async function getServicesByCategory(category?: string, ids?: number[], forceRefresh = false): Promise<Service[]> {
    const params = new URLSearchParams();
    if (category) params.append('category', category);
    if (ids && ids.length > 0) params.append('ids', ids.join(','));
    if (forceRefresh) params.append('refresh', '1');
    
    const qs = params.toString() ? `?${params.toString()}` : '';
    const data = await nodeApiFetch<any>(`/services${qs}`);
    return unwrapServices(data);
}
export interface CategoriesResponse {
    success: boolean;
    categories: string[];
    total: number;
    cached?: boolean;
}

export async function getCategories(platform?: string): Promise<string[]> {
    const query = platform ? `?platform=${encodeURIComponent(platform)}` : '';
    const data = await nodeApiFetch<CategoriesResponse & { error?: string }>(`/categories${query}`);
    if ((data as any)?.error) throw new Error(String((data as any).error));
    if (!Array.isArray(data?.categories)) throw new Error('Primora API returned an unexpected categories response');
    return data.categories;
}

export async function getRecommended(): Promise<number[]> {
    return nodeApiFetch<number[]>('/app/recommended');
}

export interface PlaceOrderPayload {
    service: number;
    link: string;
    quantity: number;
    tg_id?: number;
    comments?: string;
    answer_number?: number;
    custom_fields?: CustomField[];
}

export async function placeOrder(payload: PlaceOrderPayload): Promise<OrderResponse> {
    return nodeApiFetch<OrderResponse>('/orders/place', {
        method: 'POST',
        body: JSON.stringify(payload),
    });
}

export async function getOrders(): Promise<OrdersListResponse> {
    return nodeApiFetch<OrdersListResponse>('/orders/list', { method: 'POST' });
}

export async function checkOrderStatus(): Promise<StatusSyncResponse> {
    return nodeApiFetch<StatusSyncResponse>('/orders/status', { method: 'POST' });
}

export async function requestRefill(orderId: number): Promise<{ success: boolean; message: string }> {
    return nodeApiFetch('/orders/refill', {
        method: 'POST',
        body: JSON.stringify({ order_id: orderId }),
    });
}

export async function processDeposit(amount: number, referenceId: string): Promise<DepositResponse> {
    return nodeApiFetch<DepositResponse>('/deposit', {
        method: 'POST',
        body: JSON.stringify({ amount, tx_ref: referenceId }),
    });
}

export async function getDeposits(initData: string): Promise<Deposit[]> {
    return nodeApiFetch<Deposit[]>('/deposits', {
        method: 'POST',
        body: JSON.stringify({ initData })
    });
}

export async function getBalance(initData: string): Promise<{ success: boolean; balance: number }> {
    return nodeApiFetch<{ success: boolean; balance: number }>('/balance', {
        method: 'POST',
        body: JSON.stringify({ initData })
    });
}

export async function getAlerts(): Promise<AlertsResponse> {
    return nodeApiFetch<AlertsResponse>('/app/alerts', { method: 'POST' });
}

export async function markAlertsRead(): Promise<{ success: boolean }> {
    return nodeApiFetch('/app/alerts/mark-read', { method: 'POST' });
}



export async function heartbeat(): Promise<{ ok: number }> {
    return nodeApiFetch('/app/heartbeat');
}

export async function logInitData(initData: string): Promise<{ success: boolean }> {
    return nodeApiFetch<{ success: boolean }>('/app/log-init-data', {
        method: 'POST',
        body: JSON.stringify({ initData }),
    });
}

export async function applyReferralCode(referralCode: string): Promise<{ success: boolean; message?: string; error?: string; newBalance?: number; referred_by?: string }> {
    return nodeApiFetch('/referral/apply', {
        method: 'POST',
        body: JSON.stringify({ referralCode }),
    });
}

export interface ReferredUser {
    tg_id: string;
    name: string;
    deposit_count: number;
    commission_earned: number;
}

export interface ReferralStatsResponse {
    success: boolean;
    totalEarned: number;
    referredList: ReferredUser[];
    error?: string;
}

export async function fetchReferralStats(): Promise<ReferralStatsResponse> {
    return nodeApiFetch('/referral/stats', {
        method: 'POST',
    });
}

export interface AppSettings {
    rateMultiplier: number;
    resellerMultiplier?: number;
    adminMargin?: number;
    profitPercent?: number;
    discountPercent?: number;
    effectiveDiscountPercent?: number;
    effective_discount_percent?: number;
    maxDiscountPercent?: number;
    max_discount_percent?: number;
    panelMargin?: number;
    profitMargin?: number;
    admin_margin?: number;
    profit_margin?: number;
    holidayName: string;
    holiday_name?: string;
    holidayText?: string;
    holiday_text?: string;
    holidayMessage?: string;
    bannerText?: string;
    promoText?: string;
    holidayActive?: boolean;
    holiday_active?: boolean;
    discount_percent?: number;
    maintenanceMode: boolean;
    userCanOrder: boolean;
    marqueeText: string;
    topServicesIds: string;
    botUsername?: string;
    brandPrimaryColor?: string;
    brand_primary_color?: string;
    brandSecondaryColor?: string;
    brand_secondary_color?: string;
    customization?: any;
    // Per-reseller scope: the backend may echo which reseller it answered for
    // and whether a customization/brand was actually saved for them.
    reseller_id?: string;
    resellerId?: string;
    resellerName?: string;
    reseller_name?: string;
    brandName?: string;
    brand_name?: string;
    appName?: string;
    hasCustomization?: boolean;
    customizationSaved?: boolean;
    customizationSource?: string;
    hasBrand?: boolean;
    brandSaved?: boolean;
    brandSource?: string;
}

// Cached settings are stored wrapped with the reseller they were fetched for
// and only read back for that same reseller.
export function readCachedSettings(maxAgeMs?: number): AppSettings | null {
    try {
        if (maxAgeMs !== undefined) {
            const timestamp = Number(localStorage.getItem(SETTINGS_TIMESTAMP_KEY) || 0);
            if (!timestamp || Date.now() - timestamp > maxAgeMs) return null;
        }
        const cached = localStorage.getItem(SETTINGS_CACHE_KEY);
        if (!cached) return null;
        const parsed = JSON.parse(cached);
        const data = parsed && parsed.resellerId === RESELLER_ID ? parsed.data : null;
        if (!data || !settingsBelongToReseller(data)) return null;
        return data as AppSettings;
    } catch (e) {
        return null;
    }
}

function fallbackSettings(): AppSettings {
    // No backend answer: this reseller's starting template colors and no
    // customization, so the template layout applies. Never another
    // reseller's (or the old gold/cyan) defaults.
    return {
        rateMultiplier: 1,
        holidayName: '',
        discountPercent: 0,
        maintenanceMode: false,
        userCanOrder: true,
        marqueeText: IS_DEFAULT_RESELLER
            ? 'Welcome to Primora SMM!'
            : `Welcome to ${RESELLER_NAME || RESELLER_ID}!`,
        topServicesIds: '',
        botUsername: IS_DEFAULT_RESELLER ? 'Primora444_bot' : '',
        brandPrimaryColor: RESELLER_TEMPLATE.brandPrimaryColor,
        brand_primary_color: RESELLER_TEMPLATE.brandPrimaryColor,
        brandSecondaryColor: RESELLER_TEMPLATE.brandSecondaryColor,
        brand_secondary_color: RESELLER_TEMPLATE.brandSecondaryColor,
        reseller_id: RESELLER_ID,
        resellerName: RESELLER_NAME || undefined,
    };
}

export async function getSettings(useCache = true, forceRefresh = false): Promise<AppSettings> {
    if (useCache && !forceRefresh) {
        const timestamp = localStorage.getItem(SETTINGS_TIMESTAMP_KEY);
        if (timestamp && Date.now() - parseInt(timestamp) < SETTINGS_CACHE_DURATION) {
            const cached = readCachedSettings();
            if (cached) return cached;
        }
    }

    // Scope the settings request to this deployment's reseller, in both the
    // query string and the x-reseller-id header.
    const params = new URLSearchParams({ reseller_id: RESELLER_ID });
    if (forceRefresh) params.append('refresh', '1');
    // Always cache-bust settings so no CDN, browser or Telegram WebView
    // cache can serve a stale published design, holiday or discount.
    params.append('_', Date.now().toString());
    const endpoint = `/app/settings?${params.toString()}`;

    try {
        let data: AppSettings;
        try {
            // Render can be slow to wake. Give settings longer than other
            // calls, otherwise a timeout falls back to old cached colors.
            data = await nodeApiFetch<AppSettings>(endpoint, {
                headers: { 'x-reseller-id': RESELLER_ID },
                cache: 'no-store',
            }, 30000);
        } catch (err) {
            // Retry once query-only. This also covers a blocked custom
            // header and a first slow or failed wake-up request.
            data = await nodeApiFetch<AppSettings>(endpoint, { cache: 'no-store' }, 30000);
        }
        // A payload echoed for a different reseller is not ours: do not apply
        // or cache it under this reseller.
        if (!settingsBelongToReseller(data)) throw new Error('Settings returned for a different reseller');
        try {
            localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify({ resellerId: RESELLER_ID, data }));
            localStorage.setItem(SETTINGS_TIMESTAMP_KEY, Date.now().toString());
        } catch (e) {}
        return data;
    } catch (err) {
        return readCachedSettings() || fallbackSettings();
    }
}

// ─── Withdrawal APIs ────────────────────────────────────────────────────────
export interface WithdrawalItem {
    id: number;
    user_id: string;
    amount: number;
    full_name: string;
    bank_name: string;
    account_number: string;
    status: 'pending' | 'done';
    created_at: string;
    username?: string;
    first_name?: string;
    last_name?: string;
}

export async function fetchWithdrawalHistory(): Promise<{ success: boolean; history: WithdrawalItem[]; referral_balance: number; error?: string }> {
    return nodeApiFetch('/withdraw/history', { method: 'GET' });
}

export interface RequestWithdrawalPayload {
    amount: number;
    full_name: string;
    bank_name: string;
    account_number: string;
}

export async function requestWithdrawal(payload: RequestWithdrawalPayload): Promise<{ success: boolean; new_referral_balance?: number; error?: string }> {
    return nodeApiFetch('/withdraw/request', {
        method: 'POST',
        body: JSON.stringify(payload),
    });
}

// ─── Average Times API ──────────────────────────────────────────────────────
export async function getAverageTimes(forceRefresh = false): Promise<Record<string, string>> {
    try {
        const endpoint = forceRefresh ? '/godofpanel-average-times?refresh=1' : '/godofpanel-average-times';
        const res = await nodeApiFetch<{ success?: boolean; data?: Record<string, string> }>(endpoint);
        return res?.data || (res as unknown as Record<string, string>) || {};
    } catch (err) {
        debugError('[API] Failed to fetch average times:', err);
        return {};
    }
}


