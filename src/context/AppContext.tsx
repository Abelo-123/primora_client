import { createContext, useContext, useState, useCallback, useEffect, useRef, useMemo, type ReactNode } from 'react';
import type { UserProfile, Service, Order, Deposit, Alert, TabId, ToastMessage, SocialPlatform } from '../types';
import { TOAST_DURATION } from '../constants';
import {
    isTelegramEnv,
    hapticSelection,
    cloudSet,
    cloudGet,
    getInitDataUser,
    getInitDataString,
    getInitDataRaw,
} from '../helpers/telegram';
import * as api from '../api';
import Swal from 'sweetalert2';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAverageTimes } from '../hooks/useAverageTimes';
import { effectiveCustomerDiscountPercent } from '../utils/priceFormula';
import { customizationForMode, type AppCustomization, type ThemeMode, type ThemePreference } from '../customization';
import {
    RESELLER_ID, RESELLER_TEMPLATE, IS_DEFAULT_RESELLER,
    resolveAppearance, resolveResellerName,
} from '../reseller';


// This deployment's starting brand colors (for primore: the live blue/green).
// A saved backend brand overrides them; see resolveAppearance in ../reseller.
export const DEFAULT_BRAND_PRIMARY = RESELLER_TEMPLATE.brandPrimaryColor;
export const DEFAULT_BRAND_SECONDARY = RESELLER_TEMPLATE.brandSecondaryColor;
function normalizeBrandColor(value: unknown, fallback: string): string {
    const v = typeof value === 'string' ? value.trim().toLowerCase() : '';
    return /^#[0-9a-f]{6}$/.test(v) ? v : fallback;
}
function readableBrandText(hex: string): string {
    const c = normalizeBrandColor(hex, '#000000');
    const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) > 0.55 ? '#080d19' : '#ffffff';
}
export function applyBrandColors(primaryValue: unknown, secondaryValue: unknown) {
    const primary = normalizeBrandColor(primaryValue, DEFAULT_BRAND_PRIMARY);
    const secondary = normalizeBrandColor(secondaryValue, DEFAULT_BRAND_SECONDARY);
    const root = document.documentElement.style;
    root.setProperty('--brand-primary', primary);
    root.setProperty('--brand-secondary', secondary);
    root.setProperty('--brand-primary-text', readableBrandText(primary));
    root.setProperty('--brand-secondary-text', readableBrandText(secondary));
    root.setProperty('--gold-primary', primary);
    root.setProperty('--gold-border', primary);
    root.setProperty('--cyan-accent', secondary);
    root.setProperty('--accent', secondary);
    root.setProperty('--accent-primary', secondary);
    root.setProperty('--accent-secondary', primary);
    root.setProperty('--accent-text', readableBrandText(secondary));
    root.setProperty('--tg-accent', secondary);
    root.setProperty('--tg-link', secondary);
    return { primary, secondary };
}

interface AppState {
    user: UserProfile | null;
    isTelegramApp: boolean;
    services: Service[];
    recommendedIds: number[];
    selectedPlatform: SocialPlatform | null;
    selectedCategory: string | null;
    selectedService: Service | null;
    orders: Order[];
    deposits: Deposit[];
    alerts: Alert[];
    rateMultiplier: number;
    adminMargin: number;
    holidayName: string;
    holidayText: string;
    holidayActive: boolean;
    holidayBannerText: string;
    saleActive: boolean;
    saleBannerText: string;
    discountPercent: number;
    maintenanceMode: boolean;
    userCanOrder: boolean;
    marqueeText: string;
    botUsername: string;
    brandPrimaryColor: string;
    brandSecondaryColor: string;
    customization: AppCustomization;
    effectiveTheme: ThemeMode;
    themePreference: ThemePreference;
    resellerId: string;
    resellerName: string;
    resellerTemplateId: string;
    activeTab: TabId;
    toasts: ToastMessage[];
    isLoading: boolean;
    unreadAlerts: number;
    isSyncingBalance: boolean;
    isSyncingServices: boolean;
    isSyncingOrders: boolean;
    isSyncingDeposits: boolean;
    isSyncingAlerts: boolean;
}

interface AppActions {
    setUser: (user: UserProfile | null) => void;
    setActiveTab: (tab: TabId) => void;
    setSelectedPlatform: (p: SocialPlatform | null) => void;
    setSelectedCategory: (c: string | null) => void;
    setSelectedService: (s: Service | null) => void;
    setOrders: (orders: Order[]) => void;
    setDeposits: (deposits: Deposit[]) => void;
    setAlerts: (alerts: Alert[]) => void;
    setBalance: (balance: number) => void;
    setIsLoading: (loading: boolean) => void;
    setUnreadAlerts: (count: number) => void;
    showToast: (type: ToastMessage['type'], message: string) => void;
    removeToast: (id: string) => void;
    refreshServices: () => Promise<void>;
    refreshSettings: () => Promise<void>;
    refreshOrders: () => Promise<void>;
    refreshDeposits: () => Promise<void>;
    refreshAlerts: () => Promise<void>;
    setThemePreference: (p: ThemePreference) => void;
}

type AppContextType = AppState & AppActions;

const AppContext = createContext<AppContextType | null>(null);

export function useApp(): AppContextType {
    const ctx = useContext(AppContext);
    if (!ctx) throw new Error('useApp must be used within AppProvider');
    return ctx;
}

interface ResolvedSettings {
    rateMultiplier: number;
    adminMargin: number;
    holidayName: string;
    holidayText: string;
    holidayActive: boolean;
    holidayBannerText: string;
    saleActive: boolean;
    saleBannerText: string;
    discountPercent: number;
    maintenanceMode: boolean;
    userCanOrder: boolean;
    marqueeText: string;
    topServicesIds: string;
    botUsername: string;
    brandPrimaryColor: string;
    brandSecondaryColor: string;
    customization: AppCustomization;
    resellerName: string;
    resellerNameExplicit: boolean;
    recommendedIds: number[];
}

// One place that turns a settings payload (cached or fresh) into app state.
// Customization/brand come only from this reseller's returned settings;
// anything missing falls back to this reseller's starting template.
export function resolveSettingsData(settingsData: any): ResolvedSettings {
    const appearance = resolveAppearance(settingsData);
    const resellerName = resolveResellerName(settingsData);
    const topServicesIds = typeof settingsData?.topServicesIds === 'string' ? settingsData.topServicesIds : '';
    let marqueeText = settingsData?.marqueeText || (IS_DEFAULT_RESELLER ? 'Welcome to Primora SMM!' : `Welcome to ${resellerName.name}!`);

    // Holiday promo: the backend signals activation with holidayName +
    // discountPercent (marquee/news text may stay at the welcome message), so
    // the banner text is composed here from the holiday fields themselves.
    // Deactivation (empty name/text, discount cleared) resolves to inactive
    // and the ticker falls back to the normal news/marquee text.
    const holidayName = String(settingsData?.holidayName || settingsData?.holiday_name || '').trim();
    const rawDiscount = Number(settingsData?.discountPercent ?? settingsData?.discount_percent ?? 0);
    const requestedDiscount = Number.isFinite(rawDiscount)
        ? Math.max(0, Math.min(100, rawDiscount)) : 0;
    const profitPercent = Number(settingsData?.profitPercent ?? settingsData?.profit_percent ?? settingsData?.adminMargin ?? 0);
    const backendEffective = Number(settingsData?.effectiveDiscountPercent ?? settingsData?.effective_discount_percent);
    // SALE percent must match real customer saving: cap requested discount
    // at profit so final price never goes below base cost.
    const discountPercent = Number.isFinite(backendEffective)
        ? Math.max(0, Math.min(requestedDiscount, backendEffective))
        : effectiveCustomerDiscountPercent(profitPercent, requestedDiscount);
    const formatPct = (n: number) => Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
    const capBannerPercent = (text: string) => discountPercent < requestedDiscount
        ? text.replace(`${formatPct(requestedDiscount)}%`, `${formatPct(discountPercent)}%`)
        : text;
    const holidayText = capBannerPercent(String(
        settingsData?.holidayText || settingsData?.holiday_text ||
        settingsData?.holidayMessage || settingsData?.bannerText ||
        settingsData?.promoText || ''
    ).trim());
    marqueeText = capBannerPercent(marqueeText);
    const explicitActive = settingsData?.holidayActive ?? settingsData?.holiday_active ?? settingsData?.isHolidayActive;
    const holidayActive = appearance.customization.features.holidayPromo !== false &&
        explicitActive !== false &&
        (explicitActive === true || !!holidayName || !!holidayText);
    const discountLabel = discountPercent > 0
        ? `${formatPct(discountPercent)}% OFF`
        : '';
    let holidayBannerText = '';
    const saleActive = discountPercent > 0;
    const saleBannerText = holidayActive
        ? ''
        : (saleActive ? `SALE — ${formatPct(discountPercent)}% OFF` : '');
    if (holidayActive) {
        const parts: string[] = [];
        if (holidayName && !holidayText.includes(holidayName)) parts.push(holidayName);
        if (holidayText) parts.push(holidayText);
        if (discountLabel && !parts.join(' ').includes('%')) parts.push(discountLabel);
        holidayBannerText = parts.join(' — ') || marqueeText;
        // A marquee already written for this holiday wins if it says more.
        if ((holidayName && marqueeText.includes(holidayName)) ||
            (discountPercent > 0 && marqueeText.includes(`${discountPercent}%`))) {
            if (marqueeText.length > holidayBannerText.length) holidayBannerText = marqueeText;
        }
    }

    return {
        rateMultiplier: typeof settingsData?.resellerMultiplier === 'number'
            ? settingsData.resellerMultiplier
            : (typeof settingsData?.rateMultiplier === 'number' ? settingsData.rateMultiplier : 200),
        adminMargin: typeof settingsData?.adminMargin === 'number'
            ? settingsData.adminMargin
            : (typeof settingsData?.profitMargin === 'number' ? settingsData.profitMargin : 90),
        holidayName,
        holidayText,
        holidayActive,
        holidayBannerText,
        saleActive,
        saleBannerText,
        discountPercent,
        maintenanceMode: settingsData?.maintenanceMode || false,
        userCanOrder: settingsData?.userCanOrder !== false,
        marqueeText,
        topServicesIds,
        botUsername: settingsData?.botUsername || (IS_DEFAULT_RESELLER ? 'Primora444_bot' : ''),
        brandPrimaryColor: appearance.brandPrimaryColor,
        brandSecondaryColor: appearance.brandSecondaryColor,
        customization: (() => {
            const c = appearance.customization;
            const rawAppearance = settingsData?.customization?.appearance;
            if (c.appearance && !rawAppearance) {
                // Brand is shared: night mode never changes brand colours.
                c.appearance.dark.brandPrimaryColor = appearance.brandPrimaryColor;
                c.appearance.dark.brandSecondaryColor = appearance.brandSecondaryColor;
                c.appearance.light.brandPrimaryColor = appearance.brandPrimaryColor;
                c.appearance.light.brandSecondaryColor = appearance.brandSecondaryColor;
            }
            return c;
        })(),
        resellerName: resellerName.name,
        resellerNameExplicit: resellerName.explicit,
        recommendedIds: topServicesIds
            ? topServicesIds.split(',').map((x: string) => parseInt(x.trim(), 10)).filter((n: number) => !isNaN(n))
            : [],
    };
}


// Default Auto follows Telegram itself: black/dark Telegram -> Black
// variant, white/light Telegram -> Light variant. colorScheme is primary;
// themeParams bg luminance covers clients that omit colorScheme.
function telegramTheme(): ThemeMode | null {
    try {
        const tg = (window as any).Telegram?.WebApp;
        if (tg?.colorScheme === 'light' || tg?.colorScheme === 'dark') return tg.colorScheme;
        let bg = tg?.themeParams?.bg_color || tg?.themeParams?.secondary_bg_color || '';
        if (!bg) {
            const raw = new URLSearchParams((window.location.hash || '').replace(/^#/, '')).get('tgWebAppThemeParams')
                || new URLSearchParams(window.location.search).get('tgWebAppThemeParams');
            if (raw) { const tp = JSON.parse(raw); bg = tp.bg_color || tp.secondary_bg_color || ''; }
        }
        const m = /^#?([0-9a-f]{6})$/i.exec(String(bg).trim());
        if (m) {
            const n = parseInt(m[1], 16);
            const lum = (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
            return lum > 0.55 ? 'light' : 'dark';
        }
    } catch {}
    return null;
}

export function AppProvider({ children }: { children: ReactNode }) {
    const isTelegramApp = isTelegramEnv();

    // Track whether we've logged the user's initData payload to the backend
    const initDataLoggedRef = useRef(false);

    const USER_CACHE_KEY = 'paxyo_user_cache';

    const [user, setUserState] = useState<UserProfile | null>(() => {
        try {
            const cachedStr = localStorage.getItem(USER_CACHE_KEY);
            const cached = cachedStr ? JSON.parse(cachedStr) : null;
            const tgUser = getInitDataUser();

            if (tgUser) {
                const displayName = [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ') || 'User';
                return {
                    id: tgUser.id,
                    first_name: tgUser.first_name || (cached?.first_name || 'User'),
                    last_name: tgUser.last_name || (cached?.last_name || ''),
                    username: tgUser.username || (cached?.username || ''),
                    display_name: displayName,
                    photo_url: tgUser.photo_url || (cached?.photo_url || ''),
                    balance: cached?.balance !== undefined ? parseFloat(cached.balance) : 0,
                    referral_code: cached?.referral_code,
                    referred_by: cached?.referred_by,
                    refers: cached?.refers,
                    phone_number: cached?.phone_number,
                    phone_verified: cached?.phone_verified,
                };
            }

            if (cached) return cached;
        } catch (e) { }
        return null;
    });

    const setUser = useCallback((newUser: UserProfile | null | ((prev: UserProfile | null) => UserProfile | null)) => {
        setUserState(prev => {
            const updated = typeof newUser === 'function' ? newUser(prev) : newUser;
            if (updated) {
                try { localStorage.setItem(USER_CACHE_KEY, JSON.stringify(updated)); } catch (e) {}
            }
            return updated;
        });
    }, []);
    const [services, setServices] = useState<Service[]>([]);
    const [recommendedIds, setRecommendedIds] = useState<number[]>([]);
    const [selectedPlatform, setSelectedPlatform] = useState<SocialPlatform | null>(null);
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    const [selectedService, setSelectedService] = useState<Service | null>(null);
    const [deposits, setDeposits] = useState<Deposit[]>([]);
    const [alerts, setAlerts] = useState<Alert[]>([]);
    const [activeTab, setActiveTab] = useState<TabId>('order');
    const [toasts, setToasts] = useState<ToastMessage[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [unreadAlerts, setUnreadAlerts] = useState(0);

    const [isSyncingBalance, setIsSyncingBalance] = useState(false);
    const [isSyncingServices, setIsSyncingServices] = useState(false);
    const [isSyncingDeposits, setIsSyncingDeposits] = useState(false);
    const [isSyncingAlerts, setIsSyncingAlerts] = useState(false);

    // Start from this reseller's template so the first paint already has the
    // right colors/layout; saved backend settings replace it when they load.
    const [settings, _setSettings] = useState<ResolvedSettings>(() => resolveSettingsData(null));
    const settingsRef = useRef<ResolvedSettings>(settings);
    const [themePreference, setThemePreferenceState] = useState<ThemePreference>(() => {
        const saved = localStorage.getItem('app-theme');
        return saved === 'dark' || saved === 'light' ? saved : 'system';
    });
    const [systemTheme, setSystemTheme] = useState<ThemeMode>(() =>
        telegramTheme() || (window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark'));
    useEffect(() => {
        const tg = (window as any).Telegram?.WebApp;
        const onTheme = () => { const t = telegramTheme(); if (t) setSystemTheme(t); };
        tg?.onEvent?.('themeChanged', onTheme);
        const mq = window.matchMedia?.('(prefers-color-scheme: light)');
        const onMq = (e: MediaQueryListEvent) => { if (!telegramTheme()) setSystemTheme(e.matches ? 'light' : 'dark'); };
        mq?.addEventListener?.('change', onMq);
        return () => { tg?.offEvent?.('themeChanged', onTheme); mq?.removeEventListener?.('change', onMq); };
    }, []);
    const adminDefaultMode = settings.customization.appearance?.mode || 'system';
    const effectiveTheme: ThemeMode = themePreference !== 'system' ? themePreference
        : adminDefaultMode !== 'system' ? adminDefaultMode : systemTheme;
    const effectiveCustomization = customizationForMode(settings.customization, effectiveTheme);
    const effectiveVariant = settings.customization.appearance?.[effectiveTheme];
    const setThemePreference = useCallback((pref: ThemePreference) => {
        setThemePreferenceState(pref);
        try { localStorage.setItem('app-theme', pref === 'system' ? 'auto' : pref); } catch {}
    }, []);
    useEffect(() => {
        if (effectiveVariant) applyBrandColors(effectiveVariant.brandPrimaryColor, effectiveVariant.brandSecondaryColor);
    }, [effectiveTheme, effectiveVariant?.brandPrimaryColor, effectiveVariant?.brandSecondaryColor]);
    const applyResolvedSettings = useCallback((resolved: ResolvedSettings) => {
        settingsRef.current = resolved;
        _setSettings(resolved);
        applyBrandColors(resolved.brandPrimaryColor, resolved.brandSecondaryColor);
        setRecommendedIds(resolved.recommendedIds);
    }, []);

    useEffect(() => {
        applyBrandColors(DEFAULT_BRAND_PRIMARY, DEFAULT_BRAND_SECONDARY);
    }, []);

    // Rename the document title only for a non-default reseller with an
    // explicitly configured name. Primora444's title is never renamed.
    useEffect(() => {
        if (!IS_DEFAULT_RESELLER && settings.resellerNameExplicit && settings.resellerName) {
            document.title = settings.resellerName;
        }
    }, [settings.resellerName, settings.resellerNameExplicit]);

    const queryClient = useQueryClient();

    const refreshServices = useCallback(async () => {
        setIsSyncingServices(true);
        try {
            // Force refresh from live DB / upstream
            const data = await api.getServices(false, true);
            const transformed: Service[] = data.map((s: any) => ({
                id: s.service || s.id,
                category: s.category,
                name: s.name,
                type: s.type as Service['type'],
                rate: parseFloat(s.rate),
                original_rate: parseFloat(s.original_rate ?? s.rate),
                min: s.min,
                max: s.max,
                averageTime: s.average_time || s.averageTime || '',
                refill: s.refill,
                cancel: s.cancel,
                custom_description: s.custom_description,
            }));
            setServices(transformed);
            queryClient.invalidateQueries({ queryKey: ['services'] });
        } catch (err) {
            console.error('Failed to fetch services:', err);
        } finally {
            setIsSyncingServices(false);
        }
    }, []);

    // Force-fresh settings (cache-busted, per-reseller) so holiday
    // activation/deactivation, marquee, discount and customization changes
    // show on reopen/focus instead of waiting out the settings cache.
    // Deduped and lightly throttled; a pricing-relevant change also forces a
    // services refresh so displayed ETB prices match the new discount.
    const settingsRefreshInFlightRef = useRef<Promise<ResolvedSettings> | null>(null);
    const lastSettingsRefreshAtRef = useRef(0);
    const refreshSettings = useCallback(async (options?: { refreshServicesOnPricingChange?: boolean }): Promise<ResolvedSettings> => {
        if (settingsRefreshInFlightRef.current) return settingsRefreshInFlightRef.current;
        const now = Date.now();
        if (now - lastSettingsRefreshAtRef.current < 2000) return settingsRef.current;
        lastSettingsRefreshAtRef.current = now;
        const task = (async () => {
            const previous = settingsRef.current;
            const settingsData = await api.getSettings(false, true);
            const resolved = resolveSettingsData(settingsData);
            applyResolvedSettings(resolved);
            const pricingChanged =
                previous.holidayActive !== resolved.holidayActive ||
                previous.saleActive !== resolved.saleActive ||
                previous.saleBannerText !== resolved.saleBannerText ||
                previous.holidayName !== resolved.holidayName ||
                previous.discountPercent !== resolved.discountPercent ||
                previous.rateMultiplier !== resolved.rateMultiplier;
            if (pricingChanged) {
                queryClient.invalidateQueries({ queryKey: ['services'] });
                if (options?.refreshServicesOnPricingChange !== false) {
                    void refreshServices();
                }
            }
            return resolved;
        })();
        settingsRefreshInFlightRef.current = task;
        try {
            return await task;
        } catch (err) {
            console.error('Failed to refresh settings:', err);
            return settingsRef.current;
        } finally {
            if (settingsRefreshInFlightRef.current === task) {
                settingsRefreshInFlightRef.current = null;
            }
        }
    }, [applyResolvedSettings, queryClient, refreshServices]);

    // Reopen/focus/visibility/online + a 60s visible-only interval keep
    // settings (especially holiday state) current in a kept-alive Mini App.
    useEffect(() => {
        const refresh = () => { void refreshSettings(); };
        const onVisibility = () => {
            if (document.visibilityState === 'visible') refresh();
        };
        const interval = setInterval(() => {
            if (document.visibilityState === 'visible') refresh();
        }, 60 * 1000);
        document.addEventListener('visibilitychange', onVisibility);
        window.addEventListener('focus', refresh);
        window.addEventListener('pageshow', refresh);
        window.addEventListener('online', refresh);
        const twa = (window as any).Telegram?.WebApp;
        try { twa?.onEvent?.('activated', refresh); } catch (e) {}
        return () => {
            clearInterval(interval);
            document.removeEventListener('visibilitychange', onVisibility);
            window.removeEventListener('focus', refresh);
            window.removeEventListener('pageshow', refresh);
            window.removeEventListener('online', refresh);
            try { twa?.offEvent?.('activated', refresh); } catch (e) {}
        };
    }, [refreshSettings]);

    // Use React Query for orders - Single Source of Truth
    const { data: qOrders = [], refetch: refreshOrders, isFetching: isSyncingOrders } = useQuery<Order[]>({
        queryKey: ['orders'],
        queryFn: async () => {
            // Check status asynchronously without blocking order list fetch
            api.checkOrderStatus().catch(e => console.error('[Orders Sync] Sync with provider failed:', e));
            const data = await api.getOrders();
            return data.orders || [];
        },
        staleTime: 30000, 
    });

    // Backwards compatibility for components still using setOrders
    const setOrders = useCallback((newOrders: Order[] | ((old: Order[]) => Order[])) => {
        queryClient.setQueryData(['orders'], newOrders);
    }, [queryClient]);

    const orders = qOrders;

    const refreshDeposits = useCallback(async () => {
        setIsSyncingDeposits(true);
        try {
            const initData = await getInitDataString();
            const data = await api.getDeposits(initData);
            setDeposits(data);
        } catch (err) {
            console.error('Failed to refresh deposits:', err);
        } finally {
            setIsSyncingDeposits(false);
        }
    }, []);

    const refreshAlerts = useCallback(async () => {
        setIsSyncingAlerts(true);
        try {
            const initData = await getInitDataString();
            if (initData) {
                const data = await api.getAlerts();
                if (data) {
                    setAlerts(data.alerts || []);
                    setUnreadAlerts(data.unread_count ?? 0);
                }
            }
        } catch (err) {
            console.error('Failed to refresh alerts:', err);
        } finally {
            setIsSyncingAlerts(false);
        }
    }, [setAlerts, setUnreadAlerts]);

    useEffect(() => {
        const loadData = async () => {
            let hasCachedServices = false;

            // Phase 1: Instant Display (0ms latency from localStorage)
            try {
                const cachedServices = localStorage.getItem(api.SERVICES_CACHE_KEY);
                if (cachedServices) {
                    const parsed = JSON.parse(cachedServices);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        const transformed: Service[] = parsed.map((s: any) => ({
                            id: s.service || s.id,
                            category: s.category,
                            name: s.name,
                            type: s.type as Service['type'],
                            rate: parseFloat(s.rate),
                            original_rate: parseFloat(s.original_rate ?? s.rate),
                            min: s.min,
                            max: s.max,
                            averageTime: s.average_time || s.averageTime || '',
                            refill: s.refill,
                            cancel: s.cancel,
                            custom_description: s.custom_description,
                        }));
                        setServices(transformed);
                        hasCachedServices = true;
                    }
                }
                const cachedSettings = api.readCachedSettings();
                if (cachedSettings) {
                    // Instant paint only: fresh settings below replace this
                    // immediately, so a stale holiday/marquee never sticks.
                    applyResolvedSettings(resolveSettingsData(cachedSettings));
                }
            } catch (e) { }

            // If we have cached services, hide loader immediately so user can explore right away
            if (!hasCachedServices) {
                setIsLoading(true);
            } else {
                setIsLoading(false);
            }

            // Fresh settings first, in parallel: holiday activation or
            // deactivation must not wait for auth/services on reopen.
            const settingsBeforeRefresh = settingsRef.current;
            const freshSettingsPromise = refreshSettings({ refreshServicesOnPricingChange: false });

            // Phase 2 & 3: Background Real-Time Data Pipeline
            try {
                const initData = await getInitDataString();

                // 2a. Priority 1: User Auth & Balance (instant DB query)
                if (initData) {
                    setIsSyncingBalance(true);
                    api.getBalance(initData).then(res => {
                        if (res.success) setBalance(res.balance);
                    }).catch(() => { }).finally(() => setIsSyncingBalance(false));
                }

                // 2b. SWR Services & Settings from DB/Cache
                setIsSyncingServices(true);
                await Promise.allSettled([
                    (async () => {
                        try {
                            const freshSettings = await freshSettingsPromise;
                            const pricingChanged =
                                settingsBeforeRefresh.holidayActive !== freshSettings.holidayActive ||
                                settingsBeforeRefresh.discountPercent !== freshSettings.discountPercent ||
                                settingsBeforeRefresh.rateMultiplier !== freshSettings.rateMultiplier;
                            const servicesData = (freshSettings.holidayActive || pricingChanged)
                                ? await api.getServices(false, true)
                                : await api.getServices(true, false);
                            const transformed: Service[] = servicesData.map((s: any) => ({
                                id: s.service || s.id,
                                category: s.category,
                                name: s.name,
                                type: s.type as Service['type'],
                                rate: parseFloat(s.rate),
                                original_rate: parseFloat(s.original_rate ?? s.rate),
                                min: s.min,
                                max: s.max,
                                averageTime: s.average_time || s.averageTime || '',
                                refill: s.refill,
                                cancel: s.cancel,
                                custom_description: s.custom_description,
                            }));
                            if (transformed.length > 0) {
                                setServices(transformed);
                                queryClient.invalidateQueries({ queryKey: ['services'] });
                            }
                        } catch (err) {
                            console.error('Failed to load services:', err);
                        }
                    })(),

                ]);
                setIsSyncingServices(false);

                // 2d. Priority 3: User Activity & History (orders, deposits, alerts)
                if (initData) {
                    refreshDeposits();
                    refreshOrders();
                }
            } finally {
                setIsLoading(false);
            }
        };
        loadData();
    }, [refreshServices, refreshSettings, applyResolvedSettings, refreshDeposits, refreshOrders]);

    const setBalance = useCallback((balance: number) => {
        setUser(prev => {
            if (!prev) return prev;
            // Never overwrite a real known balance with 0 (guards against race conditions)
            if (balance === 0 && (prev.balance ?? 0) > 0) return prev;
            const updated = { ...prev, balance };
            try { localStorage.setItem(USER_CACHE_KEY, JSON.stringify(updated)); } catch (e) {}
            return updated;
        });
    }, [setUser]);

    const showToast = useCallback((type: ToastMessage['type'], message: string) => {
        const id = Date.now().toString() + Math.random().toString(36).slice(2);
        setToasts(prev => [...prev, { id, type, message }]);
        setTimeout(() => {
            setToasts(prev => prev.filter(t => t.id !== id));
        }, TOAST_DURATION);
    }, []);

    const removeToast = useCallback((id: string) => {
        setToasts(prev => prev.filter(t => t.id !== id));
    }, []);

    // Cascading state resets were moved to explicit UI handlers (OrderPage)
    // to prevent race conditions during unified programmatic selection (SearchPanel).

    useEffect(() => {
        const loadUser = async () => {
            try {
                const tgUser = getInitDataUser();
                if (tgUser) {
                    const initData = await getInitDataString();

                    // Log init data once when we first see the user
                    if (initData && !initDataLoggedRef.current) {
                        // Best-effort logging; ignore errors to avoid breaking UI
                        api.logInitData(initData).catch(() => { /* no-op */ });
                        initDataLoggedRef.current = true;
                    }
                    
                    refreshAlerts();

                    api.authenticateTelegram(initData).then((authResponse) => {
                        if (authResponse.success && authResponse.user) {
                            setUser({
                                id: authResponse.user.id,
                                first_name: authResponse.user.first_name,
                                last_name: authResponse.user.last_name,
                                username: authResponse.user.username,
                                display_name: [authResponse.user.first_name, authResponse.user.last_name].filter(Boolean).join(' '),
                                photo_url: authResponse.user.photo_url || '',
                                balance: authResponse.user.balance,
                                referral_code: authResponse.user.referral_code,
                                referred_by: authResponse.user.referred_by,
                                refers: authResponse.user.refers,
                                phone_number: authResponse.user.phone_number,
                                phone_verified: authResponse.user.phone_verified,
                            });
                        }
                    }).catch(() => {
                        setUser(prev => ({
                            ...(prev ?? {
                                id: tgUser.id,
                                first_name: tgUser.first_name || 'User',
                                last_name: tgUser.last_name || '',
                                username: tgUser.username || '',
                                display_name: [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ') || 'User',
                                photo_url: tgUser.photo_url ?? '',
                            }),
                            balance: prev?.balance ?? 0,
                        }));
                    });
                }
            } catch (e) { }
        };
        loadUser();
    }, []);

    // REALTIME STATUS SYNCING (via Server-Sent Events)
    const esRef = useRef<EventSource | null>(null);

    useEffect(() => {
        const initData = getInitDataRaw();
        if (!initData) {
            console.warn('[SSE] No initData available, skipping stream');
            return;
        }

        let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
        let cancelled = false;
        let reconnectDelay = 3000; // Start at 3s, exponential backoff
        const MAX_RECONNECT_DELAY = 30000; // Cap at 30s

        function connect() {
            if (cancelled) return;
            // Close any existing connection 
            if (esRef.current) {
                esRef.current.close();
                esRef.current = null;
            }

            const url = `${api.NODE_API_URL}/orders/stream?initData=${encodeURIComponent(initData!)}`;
            console.log('[SSE] Connecting to', url);
            const es = new EventSource(url);
            esRef.current = es;

            es.onopen = () => {
                console.log('[SSE] Connected successfully');
                reconnectDelay = 3000; // Reset backoff on successful connection
            };

            es.onmessage = (event) => {
                console.log('[SSE] Received:', event.data);
                try {
                    const data = JSON.parse(event.data);

                    if (data.type === 'RECONNECT') {
                        // Server asked us to reconnect (timeout)
                        es.close();
                        esRef.current = null;
                        if (!cancelled) {
                            reconnectTimer = setTimeout(connect, 1000);
                        }
                        return;
                    }

                    if (data.type === 'ORDER_PLACED' && data.order) {
                        // Instantly insert the server-verified order into state
                        setOrders(prev => {
                            // Avoid duplicates (optimistic update may already exist)
                            const exists = prev.some(o => String(o.id) === String(data.order.id) || String(o.api_order_id) === String(data.order.api_order_id));
                            if (exists) {
                                // Replace the optimistic entry with real data
                                return prev.map(o =>
                                    (String(o.id) === String(data.order.id) || String(o.api_order_id) === String(data.order.api_order_id))
                                        ? data.order : o
                                );
                            }
                            return [data.order, ...prev];
                        });
                        if (data.new_balance !== undefined) {
                            setBalance(data.new_balance);
                        }
                    }

                    if (data.type === 'ORDER_UPDATED' && data.order) {
                        // Inline-patch the specific order — no full refresh needed
                        setOrders(prev => prev.map(o =>
                            (String(o.id) === String(data.order.id) || String(o.api_order_id) === String(data.order.api_order_id))
                                ? { ...o, status: data.order.status, start_count: data.order.start_count, remains: data.order.remains }
                                : o
                        ));

                        if (data.refunded) {
                            // Refresh balance after refund
                            getInitDataString().then(initStr => {
                                if (initStr) {
                                    api.getBalance(initStr).then(b => {
                                        if (b.success) setBalance(b.balance);
                                    }).catch(() => {});
                                }
                            });

                            Swal.fire({
                                title: 'Order Updated',
                                text: 'An order was refunded. The amount has been credited to your balance!',
                                icon: 'info',
                                confirmButtonColor: '#3498db'
                            });
                        }
                    }
                } catch (e) {
                    console.error('[SSE] Parse error:', e);
                }
            };

            es.onerror = (err) => {
                console.warn(`[SSE] Connection error, will reconnect in ${reconnectDelay / 1000}s`, err);
                es.close();
                esRef.current = null;
                if (!cancelled) {
                    reconnectTimer = setTimeout(connect, reconnectDelay);
                    // Exponential backoff: 3s → 6s → 12s → 24s → 30s (capped)
                    reconnectDelay = Math.min(reconnectDelay * 2, MAX_RECONNECT_DELAY);
                }
            };
        }

        connect();

        return () => {
            cancelled = true;
            if (reconnectTimer) clearTimeout(reconnectTimer);
            if (esRef.current) {
                esRef.current.close();
                esRef.current = null;
            }
        };
    }, [setBalance]);

    const handleSetActiveTab = useCallback((tab: TabId) => {
        setActiveTab(tab);
        if (isTelegramApp) {
            hapticSelection();
            void cloudSet('last_tab', tab);
        }
    }, [isTelegramApp]);

    const handleSetSelectedPlatform = useCallback((p: SocialPlatform | null) => {
        setSelectedPlatform(p);
        if (p && isTelegramApp) hapticSelection();
    }, [isTelegramApp]);

    const handleSetSelectedService = useCallback((s: Service | null) => {
        setSelectedService(s);
        if (s && isTelegramApp) hapticSelection();
    }, [isTelegramApp]);

    useEffect(() => {
        if (!isTelegramApp) return;
        void (async () => {
            const val = await cloudGet('last_tab');
            if (val && ['order', 'history', 'deposit', 'more'].includes(val)) {
                setActiveTab(val as TabId);
            }
        })();
    }, [isTelegramApp]);

    const { data: avgTimesMap = {} } = useAverageTimes();

    const enrichedServices = useMemo(() => {
        if (!services || services.length === 0) return services;
        return services.map(s => {
            const liveAvg = avgTimesMap[String(s.id)];
            return {
                ...s,
                averageTime: (liveAvg && liveAvg.trim()) ? liveAvg.trim() : (s.averageTime || ''),
            };
        });
    }, [services, avgTimesMap]);

    const value = useMemo<AppContextType>(() => ({
        user,
        isTelegramApp,
        services: enrichedServices,
        recommendedIds,
        selectedPlatform,
        selectedCategory,
        selectedService,
        orders,
        deposits,
        alerts,
        rateMultiplier: settings.rateMultiplier,
        adminMargin: (settings as any).adminMargin || settings.rateMultiplier || 1,
        holidayName: settings.holidayName,
        holidayText: settings.holidayText,
        holidayActive: settings.holidayActive,
        holidayBannerText: settings.holidayBannerText,
        saleActive: settings.saleActive,
        saleBannerText: settings.saleBannerText,
        discountPercent: settings.discountPercent,
        maintenanceMode: settings.maintenanceMode,
        userCanOrder: settings.userCanOrder,
        marqueeText: settings.marqueeText,
        brandPrimaryColor: effectiveVariant?.brandPrimaryColor || settings.brandPrimaryColor,
        brandSecondaryColor: effectiveVariant?.brandSecondaryColor || settings.brandSecondaryColor,
        customization: effectiveCustomization,
        effectiveTheme,
        themePreference,
        resellerId: RESELLER_ID,
        resellerName: settings.resellerName,
        resellerTemplateId: RESELLER_TEMPLATE.id,
        botUsername: settings.botUsername,
        activeTab,
        toasts,
        isLoading,
        unreadAlerts,
        isSyncingBalance,
        isSyncingServices,
        isSyncingOrders,
        isSyncingDeposits,
        isSyncingAlerts,
        setUser,
        setActiveTab: handleSetActiveTab,
        setSelectedPlatform: handleSetSelectedPlatform,
        setSelectedCategory,
        setSelectedService: handleSetSelectedService,
        setOrders,
        setDeposits,
        setAlerts,
        setBalance,
        setIsLoading,
        setUnreadAlerts,
        showToast,
        removeToast,
        refreshServices,
        refreshSettings: async () => { await refreshSettings(); },
        refreshOrders: async () => { await refreshOrders(); },
        refreshDeposits,
        refreshAlerts,
        setThemePreference,
    }), [
        user, isTelegramApp, enrichedServices, recommendedIds, selectedPlatform,
        selectedCategory, selectedService, orders, deposits, alerts,
        settings, activeTab, toasts, isLoading, unreadAlerts,
        isSyncingBalance, isSyncingServices, isSyncingOrders, isSyncingDeposits, isSyncingAlerts,
        effectiveTheme, themePreference, setThemePreference,
        handleSetActiveTab, handleSetSelectedPlatform, handleSetSelectedService,
        showToast, removeToast, refreshServices, refreshSettings, refreshOrders, refreshDeposits, refreshAlerts, setBalance
    ]);

    return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
