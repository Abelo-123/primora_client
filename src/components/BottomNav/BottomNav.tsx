import { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import type { TabId } from '../../types';
import { hapticSelection } from '../../helpers/telegram';
import { Tabbar } from '@telegram-apps/telegram-ui';
import { ensureContrast } from '../../contrast';

const TAB_ICONS: Record<string, JSX.Element> = {
    star: (<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.82 5.82 22 7 14.14 2 9.27l6.91-1.01z"/></svg>),
    wallet: (<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4z"/></svg>),
    gift: (<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="8" width="18" height="4"/><path d="M12 8v13M5 12v9h14v-9M12 8s-4 0-4-2.5S12 3 12 8zm0 0s4 0 4-2.5S12 3 12 8z"/></svg>),
    user: (<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/></svg>),
};
const TABS: { id: TabId; label: string; iconName: string; icon: JSX.Element }[] = [
    {
        id: 'order',
        iconName: 'grid',
        label: 'Order',
        icon: (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
                <rect x="14" y="14" width="7" height="7" rx="1" />
            </svg>
        ),
    },
    {
        id: 'history',
        iconName: 'clock',
        label: 'History',
        icon: (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
            </svg>
        ),
    },
    {
        id: 'deposit',
        iconName: 'card',
        label: 'Deposit',
        icon: (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
                <line x1="1" y1="10" x2="23" y2="10" />
            </svg>
        ),
    },
    {
        id: 'more',
        iconName: 'menu',
        label: 'More',
        icon: (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="4" y1="6" x2="20" y2="6" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="4" y1="18" x2="20" y2="18" />
            </svg>
        ),
    },
];

export function BottomNav() {
    const { activeTab, setActiveTab, unreadAlerts, customization, effectiveTheme } = useApp();
    const visibleTabs = customization.tabs.filter(t => t.visible && (t.id !== 'deposit' || customization.features.deposit)).map(t => {
        const base = TABS.find(x => x.id === t.id) || TABS[0];
        const icon = TAB_ICONS[t.icon] || TABS.find(x => x.iconName === t.icon)?.icon || base.icon;
        const bg = t.bgColor || (effectiveTheme === 'light' ? '#ffffff' : '#0d1526');
        return { id: t.id as TabId, label: t.label, icon,
            textColor: ensureContrast(t.textColor, bg, 4.5, effectiveTheme === 'light' ? '#57534e' : '#94a3b8'), bgColor: t.bgColor,
            activeColor: ensureContrast(t.activeColor, bg, 4.5, effectiveTheme === 'light' ? '#9a3412' : '#00f5d4'),
            iconColor: ensureContrast(t.iconColor, bg, 3.5, effectiveTheme === 'light' ? '#0f766e' : '#94a3b8'), font: t.font, height: t.height };
    });
    const [pulseHistory, setPulseHistory] = useState(localStorage.getItem('pulseHistoryTab') === 'true');

    useEffect(() => {
        const handlePulse = () => setPulseHistory(true);
        window.addEventListener('pulseHistoryTab', handlePulse);
        return () => window.removeEventListener('pulseHistoryTab', handlePulse);
    }, []);

    const handleTabClick = (tab: TabId) => {
        setActiveTab(tab);
        hapticSelection();
        if (tab === 'history' && pulseHistory) {
            setPulseHistory(false);
            localStorage.removeItem('pulseHistoryTab');
        }
    };

    return (
        <div style={{ position: 'relative' }}>
            <Tabbar
                style={{
                    zIndex: 100,
                    borderTop: '1px solid var(--modal-border)',
                    background: visibleTabs.find(t => t.bgColor)?.bgColor || 'var(--modal-card)',
                    minHeight: Math.max(0, ...visibleTabs.map(t => t.height || 0)) || undefined,
                    backdropFilter: 'blur(16px)',
                    WebkitBackdropFilter: 'blur(16px)',
                    paddingTop: '4px'
                }}
            >
                {visibleTabs.map(tab => {
                    const isActive = activeTab === tab.id;
                    return (
                        <Tabbar.Item
                            key={tab.id}
                            selected={isActive}
                            text={(<span style={{
                                color: isActive ? (tab.activeColor || tab.textColor || undefined) : (tab.textColor || undefined),
                                fontSize: tab.font && tab.font !== 1 ? `${Math.round(11 * tab.font)}px` : undefined,
                                display: 'block', maxWidth: '100%', overflow: 'hidden',
                                textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                            }}>{tab.label}</span>) as any}
                            onClick={() => handleTabClick(tab.id)}
                            style={{ position: 'relative', background: tab.bgColor || undefined, minHeight: tab.height || undefined, color: tab.textColor || undefined }}
                        >
                            {isActive && (
                                <div 
                                    style={{
                                        position: 'absolute',
                                        top: '-5px',
                                        left: '50%',
                                        transform: 'translateX(-50%)',
                                        width: '28px',
                                        height: '3px',
                                        borderRadius: '2px',
                                        background: tab.activeColor || 'var(--brand-primary)',
                                        boxShadow: `0 0 8px ${tab.activeColor || 'var(--brand-primary)'}`
                                    }} 
                                />
                            )}
                            <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                                <span 
                                    className={`bottom-nav__icon ${isActive ? 'bottom-nav__item--active bottom-nav__icon--shape' : ''} ${tab.id === 'history' && pulseHistory ? 'history-pulse' : ''}`} 
                                    style={isActive ? {
                                        color: tab.activeColor || 'var(--brand-secondary)',
                                        transform: 'scale(1.1)',
                                        filter: `drop-shadow(0 0 6px ${tab.activeColor || 'var(--brand-secondary)'})`,
                                        transition: 'all 0.15s ease'
                                    } : {
                                        color: tab.iconColor || '#64748b'
                                    }}
                                >
                                    {tab.icon}
                                </span>
                                {tab.id === 'more' && unreadAlerts > 0 && (
                                    <span className="bottom-nav__badge">
                                        {unreadAlerts > 9 ? '9+' : unreadAlerts}
                                    </span>
                                )}
                            </div>
                        </Tabbar.Item>
                    );
                })}
            </Tabbar>
        </div>
    );
}
