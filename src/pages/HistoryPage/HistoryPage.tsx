import { useState, useMemo, useCallback, useDeferredValue, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { TableRowSkeleton } from '../../components/Skeleton/SkeletonLoader';
import { hapticImpact, hapticSelection } from '../../helpers/telegram';
import { Button, Input } from '@telegram-apps/telegram-ui';
import type { OrderStatus } from '../../types';
import { renderLayoutBlocks, pageStyleProps, useControl } from '../../components/LayoutBlock';
import { historyColorCssVars } from '../../customization';
import type React from 'react';

const STATUS_FILTERS: { id: OrderStatus | 'all'; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'pending', label: 'Pending' },
    { id: 'processing', label: 'Processing' },
    { id: 'completed', label: 'Completed' },
    { id: 'partial', label: 'Partial' },
    { id: 'cancelled', label: 'Cancelled' },
];

function normalizeStatus(status: string): OrderStatus {
    const s = status.toLowerCase();
    if (s === 'in_progress') return 'processing';
    if (s === 'canceled') return 'cancelled';
    return s as OrderStatus;
}

function TruncatedLink({ link }: { link: string }) {
    const [expanded, setExpanded] = useState(false);

    if (!link) return null;

    const href = link.startsWith('http') || link.startsWith('t.me') || link.startsWith('@')
        ? (link.startsWith('@') ? `https://t.me/${link.slice(1)}` : link)
        : `https://${link}`;

    const MAX_LEN = 25;
    const isLong = link.length > MAX_LEN;

    return (
        <div style={{ display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px', maxWidth: '100%', wordBreak: 'break-all' }}>
            <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="service-link-text"
                style={{
                    color: 'var(--history-service, var(--brand-secondary))',
                    textDecoration: 'underline',
                    cursor: 'pointer',
                    wordBreak: 'break-all',
                    fontSize: '12px'
                }}
            >
                {expanded || !isLong ? link : `${link.slice(0, MAX_LEN)}...`}
            </a>
            {isLong && (
                <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        setExpanded(!expanded);
                    }}
                    style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--history-service, var(--brand-secondary))',
                        fontSize: '11px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        padding: '0 2px',
                        textDecoration: 'none',
                        lineHeight: 1
                    }}
                >
                    {expanded ? 'See Less' : 'See More'}
                </button>
            )}
        </div>
    );
}

export function HistoryPage({ header }: { header: (block: any) => React.ReactNode }) {
    const { orders, showToast, refreshOrders, setActiveTab, isSyncingOrders, customization, effectiveTheme, brandPrimaryColor, brandSecondaryColor } = useApp();
    const [filter, setFilter] = useState<OrderStatus | 'all'>('all');
    const [search, setSearch] = useState('');
    const deferredSearch = useDeferredValue(search);
    const [showSearch, setShowSearch] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const isOriginalPanel = customization.historyTemplate === 'original-panel';
    const visibleFilters = isOriginalPanel
        ? STATUS_FILTERS.filter(f => ['all', 'pending', 'processing', 'completed'].includes(f.id))
        : STATUS_FILTERS;
    useEffect(() => {
        if (isOriginalPanel && !visibleFilters.some(f => f.id === filter)) setFilter('all');
    }, [isOriginalPanel, filter]);

    const filtered = useMemo(() => {
        let result = orders;

        if (filter !== 'all') {
            result = result.filter(o => normalizeStatus(o.status) === filter);
        }

        if (deferredSearch.trim()) {
            const q = deferredSearch.toLowerCase();
            result = result.filter(o =>
                (o.service_name || '').toLowerCase().includes(q) ||
                (o.api_order_id || '').toString().includes(q) ||
                (o.link || '').toLowerCase().includes(q)
            );
        }

        return result;
    }, [orders, filter, deferredSearch]);

    const handleRefresh = useCallback(() => {
        hapticImpact('medium');
        setIsRefreshing(true);
        refreshOrders();
        showToast('info', 'Refreshing orders...');

        setTimeout(() => setIsRefreshing(false), 600);
    }, [refreshOrders, showToast]);

    const handleCancelOrder = useCallback(async (orderId: string | number) => {
        hapticImpact('medium');
        // Primora API has no cancel-order endpoint (that was a Paxyo endpoint).
        // Do not call another panel's API; direct the user to support instead.
        showToast('info', `To request cancellation for order #${orderId}, please contact @Primorasupport.`);
    }, [showToast]);

    const ctlFilters: Record<string, ReturnType<typeof useControl>> = {
        all: useControl('historyFilterAll'), pending: useControl('historyFilterPending'),
        processing: useControl('historyFilterProcessing'), completed: useControl('historyFilterCompleted'),
        partial: useControl('historyFilterPartial'), cancelled: useControl('historyFilterCancelled'),
    };
    const ctlSearchBtn = useControl('historySearchButton');
    const ctlRefreshBtn = useControl('historyRefreshButton');
    const ctlCancelBtn = useControl('historyCancelButton');
    const ctlCopyBtn = useControl('historyCopyButton');
    const ctlPlaceOrderBtn = useControl('historyPlaceOrderButton');
    const blocks = {
        header: (block: any) => header(block),
        filters: () => customization.features.historyFilters ? ({
            node: (<>
            <div className="history-filter-row" style={{
                background: 'var(--tg-theme-bg-color)',
                backgroundColor: 'rgba(var(--tg-theme-bg-color), 0.8)',
                backdropFilter: 'blur(16px)',
                WebkitBackdropFilter: 'blur(16px)',
                paddingTop: '16px',
                paddingBottom: '12px',
                borderBottom: '1px solid var(--tg-theme-secondary-bg-color)',
                paddingLeft: '16px',
                paddingRight: '16px'
            }}>
                <div
                    className="filter-row"
                    style={{
                        display: 'flex',
                        gap: '8px',
                        overflowX: 'auto',
                        flex: 1,
                        paddingRight: '8px',
                        scrollbarWidth: 'none',
                    }}
                >
                    {visibleFilters.filter(f => !ctlFilters[f.id]?.hidden).map(f => (
                        <Button
                            key={f.id}
                            size="s"
                            mode={filter === f.id ? 'filled' : 'outline'}
                            onClick={() => {
                                hapticSelection();
                                setFilter(f.id);
                            }}
                            style={ctlFilters[f.id].style({
                                flexShrink: 0,
                                whiteSpace: 'nowrap',
                                ...(filter === f.id ? { background: 'var(--history-filter-active-bg)', color: 'var(--history-filter-active-text)', border: 'none' } : { color: 'var(--history-row-text)' })
                            })}
                        >
                            {ctlFilters[f.id].icon}{ctlFilters[f.id].label(f.label)}
                        </Button>
                    ))}
                </div>
                <div className="history-actions">
                    {!ctlSearchBtn.hidden && <Button
                        mode="plain"
                        onClick={() => setShowSearch(!showSearch)}
                        style={ctlSearchBtn.style({ padding: 8 })}
                    >{ctlSearchBtn.icon}
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="11" cy="11" r="8" />
                            <line x1="21" y1="21" x2="16.65" y2="16.65" />
                        </svg>
                    </Button>}
                    {!ctlRefreshBtn.hidden && <Button
                        mode="plain"
                        onClick={handleRefresh}
                        style={ctlRefreshBtn.style({ padding: 8 })}
                    >{ctlRefreshBtn.icon}
                        <svg
                            className={isRefreshing ? 'spin-animation' : ''}
                            width="18" height="18" viewBox="0 0 24 24"
                            fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                        >
                            <polyline points="23 4 23 10 17 10" />
                            <polyline points="1 20 1 14 7 14" />
                            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                        </svg>
                    </Button>}
                </div>
            </div>

            </>),
            style: { position: 'sticky' as const, top: 0, zIndex: 10 },
        }) : null,
        search: (block: any) => showSearch ? (<>
            {showSearch && (
                <div className="history-search-wrap" style={{ margin: '0 16px 12px' }}>
                    <Input
                        inputMode="search"
                        autoComplete="off"
                        spellCheck={false}
                        type="text"
                        placeholder={block.text || 'Search by order ID, service name, or link...'}
                        value={search}
                        onChange={(e: any) => setSearch(e.target.value)}
                        autoFocus
                        after={
                            search.length > 0 ? (
                                <div
                                    onClick={() => setSearch('')}
                                    style={{ padding: '0 8px', color: 'var(--tg-theme-hint-color)', cursor: 'pointer' }}
                                >
                                    ✕
                                </div>
                            ) : null
                        }
                    />
                </div>
            )}

            </>) : null,
        orders: () => {
            const tpl = customization.historyTemplate || 'table';
            const copyId = (order: any) => {
                navigator.clipboard.writeText(order.api_order_id.toString());
                showToast('success', 'ID copied!'); hapticImpact('light');
            };
            const card = (order: any) => {
                const status = normalizeStatus(order.status);
                const cancellable = status === 'pending' || status === 'processing';
                return (
                    <article className="history-card" key={order.id}>
                        <div className="history-card__top">
                            <span className="history-card__id" style={ctlCopyBtn.style()} onClick={() => { if (!ctlCopyBtn.hidden) copyId(order); }}>#{order.api_order_id}{!ctlCopyBtn.hidden && (ctlCopyBtn.icon || ' ⧉')}{ctlCopyBtn.c?.label ? ` ${ctlCopyBtn.c.label}` : ''}</span>
                            <span className={`status-badge status-${status}`}>{status.toUpperCase()}</span>
                        </div>
                        <div className="history-card__service">#{order.service_id} {order.service_name}</div>
                        <TruncatedLink link={order.link} />
                        {(tpl === 'detailed' || tpl === 'cards' || tpl === 'classic') && order.custom_fields?.length > 0 && (
                            <div className="history-card__meta">{order.custom_fields.map((cf: any, i: number) => (
                                <span key={i}><b>{cf.type}:</b> {cf.value}</span>))}</div>
                        )}
                        <div className="history-card__meta">
                            <span className="history-qty">Qty {order.quantity}</span><span>Start {order.start_count || 0}</span>
                            <span>Remains {order.remains || 0}</span>
                            <span>{new Date(order.created_at).toLocaleDateString('en-GB')}</span>
                            <span className="history-card__charge">{Number(order.charge || 0).toFixed(4)} ETB</span>
                            {cancellable && !ctlCancelBtn.hidden && <button className="cancel-btn" style={ctlCancelBtn.style()} onClick={() => handleCancelOrder(order.api_order_id)}>{ctlCancelBtn.icon}{ctlCancelBtn.label('Cancel')}</button>}
                        </div>
                    </article>
                );
            };
            const grouped = tpl === 'grouped' ? filtered.reduce((acc: Record<string, any[]>, o: any) => {
                const day = new Date(o.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
                (acc[day] ||= []).push(o); return acc;
            }, {}) : null;
            return (<>
            <div className={`history-table-wrapper history-variant--${tpl}`}>
                {isSyncingOrders && filtered.length === 0 ? (
                    <div style={{ padding: '16px' }}>{[1,2,3,4,5].map(i => <TableRowSkeleton key={i} />)}</div>
                ) : filtered.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-state__icon">📦</div>
                        <div className="empty-state__title">{search.trim() ? `No orders match "${search.trim()}"` : 'No Orders Found'}</div>
                        {(!search.trim() && filter === 'all' && !ctlPlaceOrderBtn.hidden) && (
                            <Button size="m" style={ctlPlaceOrderBtn.style({ marginTop: '16px', background: 'var(--history-filter-active-bg)', color: 'var(--history-filter-active-text)' })} onClick={() => setActiveTab('order')}>{ctlPlaceOrderBtn.icon}{ctlPlaceOrderBtn.label('Place an Order')}</Button>
                        )}
                    </div>
                ) : tpl === 'original-panel' ? (
                    <table className="history-table-new history-table-original">
                        <thead><tr><th>ORDER ID</th><th>SERVICE / LINK</th><th className="col-center">QTY</th><th className="col-center">START</th><th className="col-center">REMAINS</th><th className="col-center">CHARGE</th><th>DATE / TIME</th><th>ACTION</th></tr></thead>
                        <tbody>{filtered.map(order => {
                            const status = normalizeStatus(order.status);
                            const cancellable = status === 'pending' || status === 'processing';
                            return (<tr key={order.id}>
                                <td className="col-id history-original-id" onClick={() => copyId(order)} style={{ cursor: 'pointer' }}>
                                    <span className="order-id-text">{!ctlCopyBtn.hidden && (ctlCopyBtn.icon || <span aria-hidden="true" style={{ fontSize: '12px', opacity: 0.6 }}>⧉</span>)} #{order.api_order_id}</span>
                                    <span className={`status-badge status-${status}`}>{status.toUpperCase()}</span></td>
                                <td className="col-service"><div className="service-name-text">#{order.service_id} {order.service_name}</div><TruncatedLink link={order.link} />
                                    {Array.isArray(order.custom_fields) && order.custom_fields.length > 0 && (
                                        <div className="history-original-fields">{order.custom_fields.map((cf: any, i: number) => (
                                            <div key={i}><strong>{cf.type}:</strong> {cf.value}</div>))}</div>
                                    )}</td>
                                <td className="col-center col-qty">{order.quantity}</td><td className="col-center">{order.start_count || 0}</td>
                                <td className="col-center">{order.remains || 0}</td>
                                <td className="col-charge"><div className="charge-amount">{Number(order.charge || 0).toFixed(2)}</div><div className="charge-currency">ETB</div></td>
                                <td className="col-date">{order.created_at ? new Date(order.created_at).toLocaleString('en-US', {
                                    month: 'short', day: 'numeric', year: 'numeric',
                                    hour: '2-digit', minute: '2-digit', hour12: true,
                                }) : '-'}</td>
                                <td className="col-action">{cancellable
                                    ? (!ctlCancelBtn.hidden ? <button className="cancel-btn" style={ctlCancelBtn.style()} onClick={() => handleCancelOrder(order.api_order_id)}>{ctlCancelBtn.icon}{ctlCancelBtn.label('Cancel')}</button> : <span>—</span>)
                                    : <span style={{ color: 'var(--history-muted-text)', fontSize: '12px' }}>—</span>}</td>
                            </tr>);
                        })}</tbody>
                    </table>
                ) : tpl === 'table' ? (
                    <table className="history-table-new">
                        <thead><tr><th>ORDER ID</th><th>SERVICE / LINK</th><th className="col-center">QTY</th><th className="col-center">START</th><th className="col-center">REMAINS</th><th className="col-center">CHARGE</th><th>DATE</th><th>ACTION</th></tr></thead>
                        <tbody>{filtered.map(order => {
                            const status = normalizeStatus(order.status);
                            const cancellable = status === 'pending' || status === 'processing';
                            return (<tr key={order.id}>
                                <td className="col-id" onClick={() => copyId(order)} style={{ cursor: 'pointer' }}>
                                    <span className="order-id-text">#{order.api_order_id}</span>
                                    <span className={`status-badge status-${status}`}>{status.toUpperCase()}</span></td>
                                <td className="col-service"><div className="service-name-text">#{order.service_id} {order.service_name}</div><TruncatedLink link={order.link} /></td>
                                <td className="col-center col-qty">{order.quantity}</td><td className="col-center">{order.start_count || 0}</td>
                                <td className="col-center">{order.remains || 0}</td>
                                <td className="col-charge"><div className="charge-amount">{Number(order.charge || 0).toFixed(4)}</div><div className="charge-currency">ETB</div></td>
                                <td className="col-date">{new Date(order.created_at).toLocaleDateString('en-GB')}</td>
                                <td className="col-action">{cancellable
                                    ? (!ctlCancelBtn.hidden ? <button className="cancel-btn" style={ctlCancelBtn.style()} onClick={() => handleCancelOrder(order.api_order_id)}>{ctlCancelBtn.icon}{ctlCancelBtn.label('Cancel')}</button> : <span>—</span>)
                                    : <span style={{ color: 'var(--tg-theme-hint-color)', fontSize: '12px' }}>—</span>}</td>
                            </tr>);
                        })}</tbody>
                    </table>
                ) : grouped ? (
                    Object.entries(grouped).map(([day, list]) => (
                        <section key={day}><h3 className="history-group-title">{day}</h3>
                        <div className="history-list">{list.map(card)}</div></section>
                    ))
                ) : <div className="history-list">{filtered.map(card)}</div>}
            </div>
            </>);
        },
    };

    return (
        <div className="history-page" style={{ ...pageStyleProps(customization.layout.pageStyles.history, effectiveTheme), ...historyColorCssVars(customization.historyColors, brandPrimaryColor, brandSecondaryColor) } as React.CSSProperties}>
            {renderLayoutBlocks(customization.layout.pages.history, blocks, showSearch ? ['search'] : [])}
        </div>
    );
}
