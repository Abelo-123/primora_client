import { useApp } from '../../context/AppContext';
import { BadgeSkeleton } from '../Skeleton/SkeletonLoader';
import { HeaderIcon } from '../HeaderIcon';
import type { HeaderCustomItem } from '../../customization';

interface Props {
    onSearchClick: () => void;
    onNotificationClick: () => void;
    block?: import('../../customization').LayoutBlockData;
}

export function formatHeaderBalance(value: number, format: string, currency: string, label: string) {
    const amount = format === 'compact'
        ? new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(value)
        : value.toLocaleString('en-US', {
            minimumFractionDigits: format === '0dec' ? 0 : 2,
            maximumFractionDigits: format === '0dec' ? 0 : 2,
        });
    return `${label ? `${label} ` : ''}${amount}${currency ? ` ${currency}` : ''}`;
}

export function GlobalHeader({ onSearchClick, onNotificationClick, block }: Props) {
    const bc = block?.colors;
    const { user, unreadAlerts, setActiveTab, isSyncingBalance, customization, resellerId, resellerName } = useApp();
    const fallbackName = resellerId === 'primore' ? 'Primora' : resellerName;
    const profileButton = customization.profileButton;
    const h = customization.header;
    const runAction = (action: string, url?: string) => {
        if (action === 'url' && url) { window.open(url, '_blank'); return; }
        if (action === 'invite') { setActiveTab('more'); return; }
        if (action === 'notifications') { onNotificationClick(); return; }
        if (action === 'search') { onSearchClick(); return; }
        if (['order', 'history', 'more', 'deposit'].includes(action)) {
            setActiveTab(action as any); return;
        }
        if (action !== 'none') setActiveTab('deposit');
    };

    const verifiedShown = h.verified.visible
        && (h.verified.showWhen === 'always' || !!user?.phone_verified);
    const verifiedBadge = verifiedShown ? (
        <span className="global-header__verified-badge" title="Phone verified"
            style={{
                width: h.verified.size, height: h.verified.size,
                ...(h.verified.bgColor ? { background: h.verified.bgColor } : {}),
                ...(h.verified.color ? { color: h.verified.color } : {}),
            }}>
            <HeaderIcon icon={h.verified.icon} size={Math.max(8, Math.round(h.verified.size * 0.62))} />
        </span>
    ) : null;

    const balanceEl = h.balance.visible ? (
        <div className="global-header__balance"
            style={{ fontSize: h.balance.font, color: h.balance.color || bc?.text || undefined }}>
            {isSyncingBalance || user?.balance == null ? (
                <BadgeSkeleton width={72} height={18} />
            ) : formatHeaderBalance(Number(user.balance), h.balance.format, h.balance.currency, h.balance.label)}
        </div>
    ) : null;

    const nameRow = (h.name.visible || (verifiedShown && h.verified.position !== 'avatarCorner' && h.verified.position !== 'ownRow')) ? (
        <div className="global-header__name-row">
            {h.verified.position === 'beforeName' && verifiedBadge}
            {h.name.visible && (
                <span className="global-header__name"
                    style={{ fontSize: h.name.font, color: h.name.color || bc?.text || undefined }}>
                    {user?.first_name || fallbackName}
                </span>
            )}
            {h.verified.position === 'afterName' && verifiedBadge}
        </div>
    ) : null;

    const identity = h.identityVisible ? (
        <div className="global-header__info">
            {h.identityOrder.map(id => {
                if (id === 'name') return <span key="name" style={{ display: 'contents' }}>{nameRow}</span>;
                if (id === 'verified') return h.verified.position === 'ownRow' && verifiedShown
                    ? <div key="verified" className="global-header__name-row">{verifiedBadge}</div> : null;
                if (id === 'balance') return h.balance.position === 'underName'
                    ? <span key="balance" style={{ display: 'contents' }}>{balanceEl}</span> : null;
                return null;
            })}
        </div>
    ) : null;

    const radius = h.avatar.shape === 'circle' ? '50%' : h.avatar.shape === 'rounded' ? '28%' : '4px';
    const avatar = h.avatar.visible ? (
        <div className="global-header__avatar-wrapper">
            <div className="global-header__avatar-shield"
                style={{ borderRadius: radius, ...(h.avatar.borderColor ? { borderColor: h.avatar.borderColor } : {}) }} />
            {user?.photo_url ? (
                <img src={user.photo_url} alt="" width={h.avatar.size} height={h.avatar.size}
                    style={{
                        borderRadius: radius, objectFit: 'cover', display: 'block',
                        border: `${h.avatar.borderWidth}px solid ${h.avatar.borderColor || 'rgba(212,175,55,.6)'}`,
                        background: h.avatar.bgColor || undefined,
                    }} />
            ) : (
                <span style={{
                    width: h.avatar.size, height: h.avatar.size, borderRadius: radius,
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 800, fontSize: Math.round(h.avatar.size * 0.42),
                    background: h.avatar.bgColor || 'var(--page-card, #101827)',
                    color: 'var(--page-card-text, var(--page-text, #fff))',
                    border: `${h.avatar.borderWidth}px solid ${h.avatar.borderColor || 'rgba(212,175,55,.6)'}`,
                    boxSizing: 'border-box',
                }}>
                    {(user?.first_name || fallbackName || 'P').slice(0, 1)}
                </span>
            )}
            {h.verified.position === 'avatarCorner' && verifiedShown && (
                <span className="global-header__verified-corner">{verifiedBadge}</span>
            )}
        </div>
    ) : null;

    const ps = h.profileButtonStyle;
    const profileBtn = profileButton.visible ? (
        <button className="global-header__add-funds-btn"
            onClick={() => runAction(profileButton.action, profileButton.url)}
            style={{
                fontSize: ps.font, borderRadius: ps.radius,
                color: ps.color || bc?.accent || undefined,
                borderColor: ps.borderColor || bc?.accent || undefined,
                background: ps.bgColor || bc?.bg || undefined,
            }}>
            {profileButton.imageUrl
                ? <img src={profileButton.imageUrl} alt="" style={{ width: 16, height: 16, borderRadius: 4, objectFit: 'cover', verticalAlign: -3, marginRight: 4 }} />
                : ({ wallet: '💳 ', gift: '🎁 ', star: '★ ' }[profileButton.icon as string] || '')}{profileButton.label}
        </button>
    ) : null;

    const actionBtn = (kind: 'notifications' | 'search') => {
        const cfg = h[kind];
        const isBell = kind === 'notifications';
        if (isBell ? !customization.features.notifications : !customization.features.search) return null;
        return (
            <div style={{ position: 'relative', display: 'inline-flex' }}>
                <button type="button"
                    className={`global-header__action-btn${isBell ? '' : ' global-header__action-btn--search'}`}
                    aria-label={isBell ? 'Notifications' : 'Search'}
                    onClick={isBell ? onNotificationClick : onSearchClick}
                    style={{
                        width: Math.max(32, cfg.size + 18), height: Math.max(32, cfg.size + 18),
                        ...(cfg.color ? { ['--header-action-color' as any]: cfg.color, color: cfg.color } : {}),
                        ...(cfg.bgColor ? { ['--header-action-bg' as any]: cfg.bgColor, background: cfg.bgColor } : {}),
                    }}>
                    <HeaderIcon icon={isBell ? 'bell' : 'search'} size={cfg.size} />
                </button>
                {isBell && unreadAlerts > 0 && (
                    <span className="global-header__badge">{unreadAlerts > 9 ? '9+' : unreadAlerts}</span>
                )}
            </div>
        );
    };

    const customBtn = (item: HeaderCustomItem) => item.visible ? (
        <button type="button" className="global-header__custom-btn" title={item.label || item.icon}
            aria-label={item.label || item.icon}
            onClick={() => runAction(item.action, item.url)}
            style={{
                color: item.color || bc?.icon || undefined,
                background: item.bgColor || undefined,
                borderColor: item.color || undefined,
                minWidth: Math.max(32, item.size + 18), height: Math.max(32, item.size + 18),
            }}>
            <HeaderIcon icon={item.icon} size={item.size} />
            {item.label && <span className="global-header__custom-label">{item.label}</span>}
        </button>
    ) : null;

    const renderTop = (id: string) => {
        if (id === 'avatar') return avatar;
        if (id === 'identity') return (
            <>
                {identity}
                {h.balance.position === 'right' && balanceEl}
            </>
        );
        if (id === 'profileButton') return profileBtn;
        if (id === 'notifications') return actionBtn('notifications');
        if (id === 'search') return actionBtn('search');
        if (id.startsWith('custom:')) {
            const item = h.customItems.find(i => `custom:${i.id}` === id);
            return item ? customBtn(item) : null;
        }
        return null;
    };

    return (
        <div className="global-header global-header--custom">
            <div className="global-header__row">
                {h.order.map(id => {
                    const el = renderTop(id);
                    return el ? <span key={id} style={{ display: 'contents' }}>{el}</span> : null;
                })}
            </div>
            {h.balance.position === 'belowHeader' && balanceEl && (
                <div className="global-header__below">{balanceEl}</div>
            )}
        </div>
    );
}
