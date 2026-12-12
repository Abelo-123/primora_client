import { AppRoot } from '@telegram-apps/telegram-ui';
import { AppProvider, useApp } from '../context/AppContext';
import { BottomNav } from './BottomNav/BottomNav';
import { NODE_API_URL } from '../api';
import { ToastContainer } from './Toast/Toast';
import { LoadingOverlay } from './LoadingOverlay/LoadingOverlay';
import { useEffect, useRef, useMemo, useState } from 'react';
import { GlobalHeader } from './GlobalHeader/GlobalHeader';
import { SearchModal } from './SearchModal/SearchModal';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  showBackButton,
  hideBackButton,
  onBackButtonClick,
  onSettingsButtonClick,
  retrieveLaunchParams,
} from '@telegram-apps/sdk-react';
import { hapticSelection } from '../helpers/telegram';
import { NotificationPanel } from './NotificationPanel/NotificationPanel';
import { borderOn, cardOn, ensureContrast, isLightColor, mutedOn, readableOn } from '../contrast';
import { shapeCssVars } from '../customization';

import { OrderPage } from '../pages/OrderPage/OrderPage';
import { HistoryPage } from '../pages/HistoryPage/HistoryPage';
import { DepositPage } from '../pages/DepositPage/DepositPage';
import { MorePage } from '../pages/MorePage/MorePage';





function AppContent() {
  const { activeTab, setActiveTab, isLoading, maintenanceMode, customization } = useApp();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showSearch, setShowSearch] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [activeTab]);

  useEffect(() => {
    const tab = customization.tabs.find(t => t.id === activeTab);
    if ((tab && !tab.visible) || (activeTab === 'deposit' && !customization.features.deposit)) {
      setActiveTab('order');
    }
  }, [activeTab, customization, setActiveTab]);

  // Telegram scroll fix: prevent swipe-to-close
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const handleTouchStart = () => {
      if (el.scrollTop === 0) {
        el.scrollTop = 1;
      }
    };
    el.addEventListener('touchstart', handleTouchStart, { passive: true });
    return () => el.removeEventListener('touchstart', handleTouchStart);
  }, []);

  // Combined SDK setups & Pre-fetching
  useEffect(() => {
    try {
        const twa = (window as any).Telegram?.WebApp;
        if (twa) {
            twa.expand();
            twa.setHeaderColor('secondary_bg_color');
            twa.setBackgroundColor('secondary_bg_color');
        }
    } catch (e) {
        console.log('Telegram SDK Color setup failed', e);
    }

    // Silent background warm-up & periodic keep-alive ping to prevent Render cold starts
    const pingWake = () => {
      fetch(`${NODE_API_URL}/app/wake`).catch(() => {});
    };
    pingWake();
    const keepAliveInterval = setInterval(pingWake, 5 * 60 * 1000); // Keep-alive every 5 min

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        pingWake();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(keepAliveInterval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Combined Back Button logic for Modals and Tabs
  useEffect(() => {
    const isSubViewOpen = showSearch || showNotifications;

    if (isSubViewOpen || activeTab !== 'order') {
      try { showBackButton(); } catch { /* ignore */ }
      
      const off = onBackButtonClick(() => {
        if (showSearch) {
          setShowSearch(false);
        } else if (showNotifications) {
          setShowNotifications(false);
        } else {
          setActiveTab('order');
        }
      });
      
      return () => {
        off();
        try { hideBackButton(); } catch { /* ignore */ }
      };
    } else {
      try { hideBackButton(); } catch { /* ignore */ }
    }
  }, [activeTab, setActiveTab, showSearch, showNotifications]);

  // Settings button via SDK
  useEffect(() => {
    try {
      const off = onSettingsButtonClick(() => {
        setActiveTab('more');
        hapticSelection();
      });
      return () => off();
    } catch { /* ignore */ }
  }, [setActiveTab]);

  // Check for maintenance mode
  if (maintenanceMode) {
    return (
      <div style={{ 
        minHeight: '100vh', 
        display: 'flex', 
        flexDirection: 'column', 
        alignItems: 'center', 
        justifyContent: 'center', 
        padding: 40, 
        textAlign: 'center',
        background: 'var(--modal-bg, #0a0a12)',
        color: 'var(--modal-text, #e4e4e7)'
      }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>🔧</div>
        <h2 style={{ marginBottom: 8 }}>Maintenance Mode</h2>
        <p style={{ color: 'var(--modal-muted, #71717a)' }}>We are currently performing maintenance. Please check back soon.</p>
      </div>
    );
  }

  return (
    <>
      <div className="scroll-wrapper" ref={scrollRef}>
        {/* Header is a movable layout block inside each page. */}
        {(() => {
          const header = (block: any) => (
            <GlobalHeader
              block={block}
              onSearchClick={() => setShowSearch(true)}
              onNotificationClick={() => setShowNotifications(true)}
            />
          );
          return (<>
            {activeTab === 'order' && <OrderPage header={header} />}
            {activeTab === 'history' && <HistoryPage header={header} />}
            {activeTab === 'deposit' && <DepositPage header={header} />}
            {activeTab === 'more' && <MorePage header={header} />}
          </>);
        })()}
      </div>
      <BottomNav />
      {showSearch && (
        <SearchModal 
          onClose={() => setShowSearch(false)}
        />
      )}
      {showNotifications && (
        <NotificationPanel onBack={() => setShowNotifications(false)} />
      )}
      <ToastContainer />
      <LoadingOverlay visible={isLoading} />
    </>
  );
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 10 * 60 * 1000,    // 10 minutes
      retry: 2,
    },
  },
});

function ThemedRoot() {
  const lp = useMemo(() => retrieveLaunchParams(), []);
  const { effectiveTheme, customization } = useApp();
  const pageBg = customization.layout.pageStyles.order.bg || (effectiveTheme === 'light' ? '#fff7ed' : '#080d19');
  const pageText = ensureContrast(customization.layout.pageStyles.order.text, pageBg, 4.5, readableOn(pageBg));
  const modalCard = cardOn(pageBg);
  const modalCardText = ensureContrast(customization.layout.pageStyles.order.text, modalCard, 4.5, readableOn(modalCard));
  useEffect(() => {
    try {
      const launchParams = window.location.search + window.location.hash;
      if (launchParams.includes('tgWebAppData')) {
        sessionStorage.setItem('primora:launch_params', launchParams);
      }
    } catch (e) {
      console.error('Failed to cache launch params:', e);
    }
  }, []);
  useEffect(() => {
    document.body.style.backgroundColor = pageBg;
    document.body.style.color = pageText;
    document.documentElement.dataset.theme = effectiveTheme;
    // Portals (category/service/search sheets) render on document.body,
    // outside the page wrapper, so publish the active appearance variant
    // globally. This keeps every modal/sheet/dropdown in the chosen
    // dark/light theme instead of hardcoded dark blue.
    const root = document.documentElement;
    const vars: Record<string,string> = {
      ...shapeCssVars(customization.shapes),
      '--modal-bg': pageBg, '--modal-text': pageText, '--modal-muted': mutedOn(pageBg),
      '--modal-card': modalCard, '--modal-card-text': modalCardText,
      '--modal-card-muted': mutedOn(modalCard), '--modal-border': borderOn(pageBg),
      '--modal-input': isLightColor(pageBg) ? '#ffffff' : 'rgba(255,255,255,0.06)',
      '--page-bg': pageBg, '--page-text': pageText, '--page-muted': mutedOn(pageBg),
      '--page-card': modalCard, '--page-card-text': modalCardText,
      '--page-card-muted': mutedOn(modalCard), '--page-border': borderOn(pageBg),
      '--tg-theme-bg-color': modalCard, '--tg-theme-secondary-bg-color': pageBg,
      '--tg-theme-text-color': modalCardText, '--tg-theme-hint-color': mutedOn(modalCard),
      '--tg-theme-subtitle-text-color': mutedOn(modalCard),
      '--tg-theme-section-separator-color': borderOn(pageBg),
      '--tg-theme-button-color': getComputedStyle(root).getPropertyValue('--brand-secondary').trim() || '#00f5d4',
      '--tg-theme-button-text-color': getComputedStyle(root).getPropertyValue('--brand-secondary-text').trim() || readableOn(pageBg),
      '--tgui--bg_color': modalCard, '--tgui--section_bg_color': modalCard,
      '--tgui--secondary_bg_color': pageBg, '--tgui--text_color': modalCardText,
      '--tgui--subtitle_text_color': mutedOn(modalCard), '--tgui--hint_color': mutedOn(modalCard),
      '--tgui--outline': borderOn(pageBg), '--tgui--divider': borderOn(pageBg),
    };
    Object.entries(vars).forEach(([k,v]) => root.style.setProperty(k, v, 'important'));
    import('../helpers/telegram').then(m => {
      m.setBackgroundColor(pageBg);
      m.setHeaderColor(pageBg);
      m.setTheme(effectiveTheme);
    });
  }, [effectiveTheme, pageBg, pageText, modalCard, modalCardText, customization.shapes]);
  return (
    <AppRoot
      appearance={effectiveTheme}
      platform={['macos', 'ios'].includes(lp.tgWebAppPlatform) ? 'ios' : 'base'}
    >
      <AppContent />
    </AppRoot>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppProvider>
        <ThemedRoot />
      </AppProvider>
    </QueryClientProvider>
  );
}
