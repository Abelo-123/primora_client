import { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { Section, Cell } from '@telegram-apps/telegram-ui';
import { PhoneVerification } from '../../components/PhoneVerification/PhoneVerification';
import * as api from '../../api';
import { renderLayoutBlocks, pageStyleProps, useControl } from '../../components/LayoutBlock';
import type React from 'react';

const tgColors = [
    { name: 'Background Color', varName: '--tg-theme-bg-color', paramName: 'bg_color', desc: 'Main app background' },
    { name: 'Text Color', varName: '--tg-theme-text-color', paramName: 'text_color', desc: 'Main text color' },
    { name: 'Hint Color', varName: '--tg-theme-hint-color', paramName: 'hint_color', desc: 'Helper labels, placeholders' },
    { name: 'Link Color', varName: '--tg-theme-link-color', paramName: 'link_color', desc: 'Hyperlinks' },
    { name: 'Accent Text Color', varName: '--tg-theme-accent-text-color', paramName: 'accent_text_color', desc: 'Highlighted text/accents' },
    { name: 'Button Color', varName: '--tg-theme-button-color', paramName: 'button_color', desc: 'Action button background' },
    { name: 'Button Text Color', varName: '--tg-theme-button-text-color', paramName: 'button_text_color', desc: 'Action button text' },
    { name: 'Destructive Text Color', varName: '--tg-theme-destructive-text-color', paramName: 'destructive_text_color', desc: 'Error messages & warnings' },
    { name: 'Secondary Background', varName: '--tg-theme-secondary-bg-color', paramName: 'secondary_bg_color', desc: 'Gutters & section borders' },
    { name: 'Header Background', varName: '--tg-theme-header-bg-color', paramName: 'header_bg_color', desc: 'Top navigation bar background' },
    { name: 'Bottom Bar Background', varName: '--tg-theme-bottom-bar-bg-color', paramName: 'bottom_bar_bg_color', desc: 'Bottom tab bar background' },
    { name: 'Section Background', varName: '--tg-theme-section-bg-color', paramName: 'section_bg_color', desc: 'Lists & card backgrounds' },
    { name: 'Section Header Text', varName: '--tg-theme-section-header-text-color', paramName: 'section_header_text_color', desc: 'Group headers in lists' },
    { name: 'Section Separator', varName: '--tg-theme-section-separator-color', paramName: 'section_separator_color', desc: 'Dividers & separators' },
    { name: 'Subtitle Text Color', varName: '--tg-theme-subtitle-text-color', paramName: 'subtitle_text_color', desc: 'Second level detail texts' },
];

export function MorePage({ header }: { header: (block: any) => React.ReactNode }) {
    const {
        user, setUser, showToast, refreshAlerts, customization, effectiveTheme, themePreference, setThemePreference
    } = useApp();



    const [referralInput, setReferralInput] = useState('');
    const [isApplyingRef, setIsApplyingRef] = useState(false);

    const [refStats, setRefStats] = useState<api.ReferralStatsResponse | null>(null);
    const [isLoadingStats, setIsLoadingStats] = useState(false);

    // Withdrawal States
    const [withdrawableBalance, setWithdrawableBalance] = useState(0);
    const [withdrawalHistory, setWithdrawalHistory] = useState<api.WithdrawalItem[]>([]);
    const [showWithdrawModal, setShowWithdrawModal] = useState(false);
    const [fullName, setFullName] = useState('');
    const [bankName, setBankName] = useState('Telebirr');
    const [accountNumber, setAccountNumber] = useState('');
    const [withdrawAmount, setWithdrawAmount] = useState('');
    const [isRequestingWithdrawal, setIsRequestingWithdrawal] = useState(false);
    const [showColorsModal, setShowColorsModal] = useState(false);
    const [languagePref, setLanguagePref] = useState(localStorage.getItem('app-language') || 'en');


    const loadReferralStats = async () => {
        setIsLoadingStats(true);
        try {
            const data = await api.fetchReferralStats();
            if (data && data.success) {
                setRefStats(data);
            }
        } catch (e) {
            console.error('Failed to load referral stats', e);
        } finally {
            setIsLoadingStats(false);
        }
    };

    const loadWithdrawalHistory = async () => {
        try {
            const data = await api.fetchWithdrawalHistory();
            if (data && data.success) {
                setWithdrawalHistory(data.history);
                setWithdrawableBalance(data.referral_balance);
            }
        } catch (e) {
            console.error('Failed to load withdrawal history', e);
        }
    };



    const handleRequestWithdrawal = async () => {
        const amt = parseFloat(withdrawAmount);
        if (isNaN(amt) || amt <= 0) {
            showToast('error', 'Please enter a valid amount');
            return;
        }
        if (amt > withdrawableBalance) {
            showToast('error', 'Insufficient referral commission balance');
            return;
        }
        if (fullName.trim().length < 3 || !['Telebirr', 'CBE Birr', 'M-Pesa'].includes(bankName) || !/^\+?\d{9,15}$/.test(accountNumber.replace(/[\s-]/g, ''))) {
            showToast('error', 'Enter full name, Telebirr/CBE Birr/M-Pesa, and a valid account/phone number');
            return;
        }

        setIsRequestingWithdrawal(true);
        try {
            const res = await api.requestWithdrawal({
                amount: amt,
                full_name: fullName.trim(),
                bank_name: bankName.trim(),
                account_number: accountNumber.trim()
            });

            if (res.success) {
                showToast('success', 'Withdrawal request submitted successfully!');
                setShowWithdrawModal(false);
                setWithdrawAmount('');
                loadWithdrawalHistory();
                if (res.new_referral_balance !== undefined) {
                    setWithdrawableBalance(res.new_referral_balance);
                }
            } else {
                showToast('error', res.error || 'Failed to submit withdrawal request');
            }
        } catch (e: any) {
            showToast('error', e.message || 'Error submitting request');
        } finally {
            setIsRequestingWithdrawal(false);
        }
    };



    useEffect(() => {
        refreshAlerts();
        loadReferralStats();
        loadWithdrawalHistory();
        const interval = setInterval(() => {
            refreshAlerts();
        }, 5000);
        return () => clearInterval(interval);
    }, [refreshAlerts, user?.role]);

    const handleApplyReferral = async () => {
        if (!referralInput.trim() || isApplyingRef) return;
        setIsApplyingRef(true);
        try {
            import('../../helpers/telegram').then(m => m.hapticSelection());
            const res = await api.applyReferralCode(referralInput.trim());
            if (res.success) {
                showToast('success', res.message || 'Referral applied!');
                if (res.newBalance !== undefined && user) {
                    setUser({ ...user, balance: res.newBalance, referred_by: res.referred_by });
                }
                // Refresh full user state by reloading page or fetching auth again, but simple alert is fine
                import('sweetalert2').then(Swal => {
                    Swal.default.fire('Success', res.message, 'success').then(() => {
                        window.location.reload();
                    });
                });
            } else {
                showToast('error', res.error || 'Failed to apply code');
            }
        } catch (e: any) {
            showToast('error', e.message || 'Error applying code');
        } finally {
            setIsApplyingRef(false);
        }
    };

    const handleOpenLink = (url: string) => {
        if ((window as any).Telegram?.WebApp) {
            (window as any).Telegram.WebApp.openLink(url);
        } else {
            window.open(url, '_blank');
        }
    };

    const ctlUserIdCopy = useControl('userIdCopyButton');
    const ctlInviteCopy = useControl('inviteCopyButton');
    const ctlReferralApply = useControl('referralApplyButton');
    const ctlReferralRefresh = useControl('referralRefreshButton');
    const ctlReferralWithdraw = useControl('referralWithdrawButton');
    const ctlPromote = useControl('promoteButton');
    const ctlContactTelegram = useControl('contactTelegramButton');
    const ctlContactPhone = useControl('contactPhoneButton');
    const ctlContactSupport = useControl('contactSupportButton');
    const ctlTerms = useControl('termsButton');
    const ctlWithdraw = useControl('withdrawButton');
    const ctlSettings = useControl('settingsButton');
    const ctlLanguage = useControl('languageButton');
    const ctlLogout = useControl('logoutButton');
    const simpleRow = (block: any, subtitle: string, onClick: () => void, ctl?: ReturnType<typeof useControl>) => ctl?.hidden ? null : (
            <Section header={ctl ? ctl.label(block.label) : block.label}>
                <Cell subtitle={subtitle} onClick={onClick} style={ctl?.style()}>{ctl?.icon}{ctl ? ctl.label(block.label) : block.label}</Cell>
            </Section>
        );
    const blocks = {
        header: (block: any) => header(block),
        userId: (block: any) => ((block.height > 0 && block.height <= 72) || (block.font && block.font < 0.99)) ? (
            <div className="userid-compact" style={{ margin: '0 16px', height: '100%', minHeight: 0, boxSizing: 'border-box',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8,
                padding: `${Math.min(block.padding || 6, 8)}px 12px`, background: 'var(--page-card, var(--tg-theme-section-bg-color))',
                border: '1px solid var(--page-border, rgba(255,255,255,.08))', borderRadius: block.radius || 12,
                color: 'var(--page-card-text, var(--tg-theme-text-color))' }}
                onClick={() => { navigator.clipboard.writeText(String(user?.id || '')); showToast('success', 'User ID copied!'); }}>
                <span>{block.label || 'User ID'}</span>
                <b style={ctlUserIdCopy.style({ color: 'var(--page-card-muted, var(--tg-theme-hint-color))' })}>#{user?.id || 'N/A'}{!ctlUserIdCopy.hidden && (ctlUserIdCopy.icon || ' ⧉')}{ctlUserIdCopy.c?.label ? ` ${ctlUserIdCopy.c.label}` : ''}</b>
            </div>
        ) : (<>
            {/* ─── User ID ─── */}
            <Section header={block.label || 'User ID'}>
                <Cell
                    after={
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ color: 'var(--tg-theme-hint-color)', fontWeight: 'bold' }}>#{user?.id || 'N/A'}</span>
                            <i
                                className="fa fa-copy"
                                style={{ fontSize: '14px', color: 'var(--tg-theme-hint-color)', cursor: 'pointer' }}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    import('../../helpers/telegram').then(m => m.hapticSelection());
                                    navigator.clipboard.writeText(String(user?.id || ''));
                                    showToast('success', 'User ID copied!');
                                }}
                            />
                        </div>
                    }
                    onClick={() => {
                        import('../../helpers/telegram').then(m => m.hapticSelection());
                        navigator.clipboard.writeText(String(user?.id || ''));
                        showToast('success', 'User ID copied!');
                    }}
                >
                    Your User ID
                </Cell>
            </Section>

        </>),
        invite: (block: any) => !customization.invite.enabled ? null : !user?.phone_verified ? (<>
                <Section header="Affiliate Program">
                    <div style={{ padding: '24px 16px', textAlign: 'center', background: 'var(--tg-theme-bg-color)' }}>
                        <div style={{ fontSize: '16px', fontWeight: 'bold', color: 'var(--tg-theme-text-color)', marginBottom: '8px' }}>
                            Affiliate Program
                        </div>
                        <div style={{ fontSize: '13px', color: 'var(--tg-theme-hint-color)', marginBottom: '20px', lineHeight: '1.4' }}>
                            Verify your phone number to access the Affiliate Program
                        </div>
                        <PhoneVerification />
                    </div>
                </Section>
        </>) : (<>
                    {/* ─── Invite Friends ─── */}
                    <Section header={block.label || customization.invite.label}>
                        {user?.referral_code && (
                            <Cell
                                subtitle={block.text || customization.invite.rewardText || "Share this code with your friends!"}
                                after={
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <i
                                            className="fa fa-copy"
                                            style={{ fontSize: '14px', color: 'var(--tg-theme-hint-color)', cursor: 'pointer' }}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                import('../../helpers/telegram').then(m => m.hapticSelection());
                                                navigator.clipboard.writeText(user.referral_code || '');
                                                showToast('success', 'Referral Code copied!');
                                            }}
                                        />
                                    </div>
                                }
                                onClick={() => {
                                    import('../../helpers/telegram').then(m => m.hapticSelection());
                                    navigator.clipboard.writeText(user.referral_code || '');
                                    showToast('success', 'Referral Code copied!');
                                }}
                            >
                                {ctlInviteCopy.icon}{ctlInviteCopy.c?.label ? `${ctlInviteCopy.c.label}: ` : 'Your Code: '}<span style={{ fontWeight: 'bold' }}>{user.referral_code}</span>
                            </Cell>
                        )}
                        {!user?.referred_by && (
                            <div style={{ padding: '16px', background: 'var(--tg-theme-bg-color)' }}>
                                <div style={{ marginBottom: '8px', fontSize: '14px', color: 'var(--tg-theme-hint-color)' }}>
                                    Have a referral code? Enter it below to get a 20% bonus on your first deposit!
                                </div>
                                <div style={{ display: 'flex', gap: '8px' }}>
                                    <input
                                        value={referralInput}
                                        onChange={e => setReferralInput(e.target.value)}
                                        placeholder="Enter friend's code"
                                        style={{
                                            flex: 1,
                                            padding: '8px 12px',
                                            borderRadius: '8px',
                                            border: '1px solid var(--tg-theme-hint-color)',
                                            background: 'var(--tg-theme-secondary-bg-color)',
                                            color: 'var(--tg-theme-text-color)',
                                            outline: 'none'
                                        }}
                                    />
                                    {!ctlReferralApply.hidden && <button
                                        onClick={handleApplyReferral}
                                        disabled={isApplyingRef || !referralInput.trim()}
                                        style={ctlReferralApply.style({
                                            padding: '8px 16px',
                                            borderRadius: '8px',
                                            background: 'var(--tg-theme-button-color)',
                                            color: 'var(--tg-theme-button-text-color)',
                                            border: 'none',
                                            fontWeight: 'bold',
                                            opacity: (isApplyingRef || !referralInput.trim()) ? 0.6 : 1
                                        })}
                                    >
                                        {ctlReferralApply.icon}{isApplyingRef ? '...' : ctlReferralApply.label('Apply')}
                                    </button>}
                                </div>
                            </div>
                        )}
                    </Section>

        </>),
        referralEarnings: (block: any) => customization.invite.enabled && user?.phone_verified && user?.refers && user.refers.length > 0 ? (<>
                    {/* ─── Referral Earnings Dashboard ─── */}
                    {user?.refers && user.refers.length > 0 && (
                        <Section
                            header={
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                                    <span>{block.label || 'Referral Earnings'}</span>
                                    {!ctlReferralRefresh.hidden && <button
                                        onClick={loadReferralStats}
                                        disabled={isLoadingStats}
                                        style={{
                                            background: 'transparent',
                                            border: 'none',
                                            color: 'var(--tg-theme-button-color)',
                                            cursor: 'pointer',
                                            fontSize: '13px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '4px',
                                            padding: '4px 8px',
                                            fontWeight: 'bold'
                                        }}
                                    >
                                        <i className={`fa fa-refresh ${isLoadingStats ? 'fa-spin' : ''}`} />
                                        {ctlReferralRefresh.icon}{isLoadingStats ? 'Refreshing...' : ctlReferralRefresh.label('Refresh')}
                                    </button>}
                                </div>
                            }
                        >
                            <div style={{ padding: '16px', background: 'var(--tg-theme-bg-color)' }}>
                                <div style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    background: 'var(--tg-theme-secondary-bg-color)',
                                    padding: '12px',
                                    borderRadius: '8px',
                                    marginBottom: '16px'
                                }}>
                                    <span style={{ fontSize: '14px', color: 'var(--tg-theme-hint-color)' }}>Total Commission Earned:</span>
                                    <span style={{ fontSize: '18px', fontWeight: 'bold', color: 'var(--tg-theme-button-color)' }}>
                                        {(refStats?.totalEarned || 0).toFixed(2)} ETB
                                    </span>
                                </div>

                                {!refStats || refStats.referredList.length === 0 ? (
                                    <div style={{ textAlign: 'center', padding: '16px 0', color: 'var(--tg-theme-hint-color)', fontSize: '13px' }}>
                                        No referred friends yet. Share your code to earn 7% of their deposits!
                                    </div>
                                ) : (
                                    <div style={{ overflowX: 'auto' }}>
                                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'left' }}>
                                            <thead>
                                                <tr style={{ borderBottom: '1px solid var(--tg-theme-secondary-bg-color)', color: 'var(--tg-theme-hint-color)' }}>
                                                    <th style={{ padding: '8px 4px' }}>Friend</th>
                                                    <th style={{ padding: '8px 4px', textAlign: 'center' }}>Deposits</th>
                                                    <th style={{ padding: '8px 4px', textAlign: 'right' }}>7% Commission</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {refStats.referredList.map((refUser, idx) => (
                                                    <tr key={idx} style={{ borderBottom: '1px solid var(--tg-theme-secondary-bg-color)' }}>
                                                        <td style={{ padding: '8px 4px', fontWeight: '500' }}>
                                                            {refUser.name}
                                                        </td>
                                                        <td style={{ padding: '8px 4px', textAlign: 'center' }}>
                                                            {refUser.deposit_count}
                                                        </td>
                                                        <td style={{ padding: '8px 4px', textAlign: 'right', fontWeight: 'bold', color: 'var(--tg-theme-button-color)' }}>
                                                            {refUser.commission_earned.toFixed(2)} ETB
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                                {/* Withdrawable Commission & History */}
                                <div style={{
                                    display: customization.features.withdraw ? undefined : 'none',
                                    marginTop: '20px',
                                    borderTop: '1px dashed var(--tg-theme-secondary-bg-color)',
                                    paddingTop: '16px'
                                }}>
                                    <div style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        background: 'var(--tg-theme-secondary-bg-color)',
                                        padding: '12px',
                                        borderRadius: '8px',
                                        marginBottom: '12px'
                                    }}>
                                        <div>
                                            <span style={{ fontSize: '13px', color: 'var(--tg-theme-hint-color)', display: 'block' }}>Withdrawable Commission:</span>
                                            <span style={{ fontSize: '16px', fontWeight: 'bold', color: '#00d68f' }}>
                                                {withdrawableBalance.toFixed(2)} ETB
                                            </span>
                                        </div>
                                        {!ctlReferralWithdraw.hidden && <button
                                            onClick={() => {
                                                import('../../helpers/telegram').then(m => m.hapticSelection());
                                                setShowWithdrawModal(true);
                                            }}
                                            disabled={withdrawableBalance <= 0}
                                            style={{
                                                padding: '8px 16px',
                                                borderRadius: '8px',
                                                background: withdrawableBalance <= 0 ? 'rgba(255,255,255,0.05)' : 'var(--tg-theme-button-color)',
                                                color: withdrawableBalance <= 0 ? 'var(--tg-theme-hint-color)' : 'var(--tg-theme-button-text-color)',
                                                border: 'none',
                                                fontWeight: 'bold',
                                                cursor: withdrawableBalance <= 0 ? 'not-allowed' : 'pointer'
                                            }}
                                        >
                                            {ctlReferralWithdraw.icon}{ctlReferralWithdraw.label('Withdraw')}
                                        </button>}
                                    </div>

                                    {withdrawalHistory.length > 0 && (
                                        <div style={{ marginTop: '16px' }}>
                                            <div style={{ fontSize: '12px', color: 'var(--tg-theme-hint-color)', fontWeight: 'bold', marginBottom: '8px' }}>Withdrawal Requests</div>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '180px', overflowY: 'auto' }}>
                                                {withdrawalHistory.map((item) => (
                                                    <div key={item.id} style={{
                                                        background: 'var(--tg-theme-secondary-bg-color)',
                                                        padding: '8px 12px',
                                                        borderRadius: '8px',
                                                        display: 'flex',
                                                        justifyContent: 'space-between',
                                                        alignItems: 'center',
                                                        fontSize: '12px'
                                                    }}>
                                                        <div>
                                                            <div style={{ fontWeight: '500' }}>{item.bank_name} ({item.account_number.substring(0, 4)}...)</div>
                                                            <div style={{ fontSize: '10px', color: 'var(--tg-theme-hint-color)' }}>{new Date(item.created_at).toLocaleDateString()}</div>
                                                        </div>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                            <span style={{ fontWeight: 'bold' }}>{Number(item.amount).toFixed(2)} ETB</span>
                                                            <span style={{
                                                                fontSize: '9px',
                                                                fontWeight: 'bold',
                                                                padding: '2px 6px',
                                                                borderRadius: '4px',
                                                                background: item.status === 'done' ? 'rgba(0,214,143,0.1)' : 'rgba(255,165,2,0.1)',
                                                                color: item.status === 'done' ? '#00d68f' : '#ffa502'
                                                            }}>
                                                                {item.status.toUpperCase()}
                                                            </span>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </Section>
                    )}
        </>) : null,
        promote: (block: any) => ctlPromote.hidden ? null : (<>
            {/* ─── Promote Telegram Channel ─── */}
            <Section header={block.label || 'Promote'}>
                <Cell
                    before={
                        <div style={{
                            width: 44, height: 44, margin: 0, borderRadius: 8,
                            background: 'linear-gradient(135deg, #2AABEE 0%, #229ED9 100%)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center'
                        }}>
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="white">
                                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                            </svg>
                        </div>
                    }
                    subtitle={block.text || "Join our channel for updates"}
                    onClick={() => {
                        import('../../helpers/telegram').then(m => m.hapticSelection());
                        handleOpenLink(block.url || 'https://t.me/primorasmm');
                    }}
                >
                    {ctlPromote.icon}{ctlPromote.label('@Primorasmm')}
                </Cell>
            </Section>

        </>),
        contact: (block: any) => customization.features.support ? (<>
            {/* ─── Contact Us ─── */}
            {customization.features.support && (
            <Section header={block.label || 'Contact Us'}>

                {!ctlContactTelegram.hidden && (
                <Cell
                    subtitle="Business Email"
                    onClick={() => {
                        import('../../helpers/telegram').then(m => m.hapticSelection());
                        handleOpenLink('mailto:Primora97@gmail.com');
                    }}
                >
                    {ctlContactTelegram.icon}{ctlContactTelegram.label('Primora97@gmail.com')}
                </Cell>) }
                {!ctlContactPhone.hidden && (
                <Cell
                    subtitle="Phone Number"
                    onClick={() => {
                        import('../../helpers/telegram').then(m => m.hapticSelection());
                        handleOpenLink('tel:0901250406');
                    }}
                >
                    {ctlContactPhone.icon}{ctlContactPhone.label('0901250406')}
                </Cell>) }
                {!ctlContactSupport.hidden && (
                <Cell
                    before={
                        <div style={{
                            width: 44, height: 44, margin: 0, borderRadius: 8,
                            background: 'rgba(42, 171, 238, 0.1)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center'
                        }}>
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2AABEE" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
                            </svg>
                        </div>
                    }
                    subtitle="Click to chat"
                    onClick={() => {
                        import('../../helpers/telegram').then(m => m.hapticSelection());
                        handleOpenLink('https://t.me/Primorasupport');
                    }}
                >
                    {ctlContactSupport.icon}{ctlContactSupport.label('@Primorasupport')}
                </Cell>) }

            </Section>
            )}

        </>) : null,
        terms: (block: any) => ctlTerms.hidden ? null : (<>
            {/* ─── Terms & Conditions ─── */}
            <div style={{ textAlign: 'center', marginTop: 16, marginBottom: 32 }}>
                <button
                    onClick={() => {
                        import('../../helpers/telegram').then(m => m.hapticSelection());
                        import('sweetalert2').then(Swal => {
                            Swal.default.fire({
                                title: 'Terms & Conditions',
                                html: `
                                    <div style="text-align: left; font-size: 13px; line-height: 1.6; max-height: 400px; overflow-y: auto; padding-right: 8px;">
                                        <p style="margin-bottom: 12px;"><strong>1. Introduction</strong><br>Welcome to Primora. By accessing or using our services, you agree to be bound by these Terms & Conditions. These terms apply to all users of the platform. If you do not agree with any part of these terms, you should not use Primora.</p>
                                        
                                        <p style="margin-bottom: 12px;"><strong>2. Description of Services</strong><br>Primora provides digital marketing and social media engagement services, including likes, views, followers, and other engagement metrics.<br>Primora operates as a licensed marketing service provider in Ethiopia and is not affiliated with any social media platforms.</p>
                                        
                                        <p style="margin-bottom: 12px;"><strong>3. User Responsibilities</strong><br>Users agree to:<br>- Provide accurate and valid order details (links, usernames, etc.)<br>- Ensure accounts or content are public and accessible<br>- Not use Primora for illegal, harmful, or misleading purposes.<br>Primora is not responsible for issues caused by incorrect information provided by the user.</p>
                                        
                                        <p style="margin-bottom: 12px;"><strong>4. Orders & Processing</strong><br>- Orders begin after payment is successfully completed.<br>- Orders cannot be canceled or modified once processing has started.<br>- Delivery time may vary depending on the service and demand.<br>- Some services may start instantly, while others may take time.</p>
                                        
                                        <p style="margin-bottom: 12px;"><strong>5. Service Performance Disclaimer</strong><br>- Primora does not guarantee permanent results for all services.<br>- Social media platforms may update their systems, which can affect delivery.<br>- Drops in followers, likes, or views may occur over time.</p>
                                        
                                        <p style="margin-bottom: 12px;"><strong>6. Refund & Balance Policy</strong><br>- Primora does not provide refunds to bank accounts, mobile money, or external payment methods.<br>- If an order is partially completed, canceled, or fails, the remaining amount will be returned to the user's Primora balance.<br>- Users can reuse this balance to place new orders at any time.<br>- Primora balance cannot be withdrawn as cash.</p>
                                        
                                        <p style="margin-bottom: 12px;"><strong>7. Data Privacy & Security</strong><br>- Primora respects user privacy and does not sell, rent, or share user data with third parties.<br>- User information is stored using secure systems and modern encryption practices to protect against unauthorized access.<br>- Sensitive data is handled with strict internal controls and is only accessible when necessary for system operation or support.<br>- Primora team members do not access personal user data unless required to resolve a support issue.<br>- We continuously improve our security measures to keep user data safe.</p>
                                        
                                        <p style="margin-bottom: 12px;"><strong>8. Pricing & Payments</strong><br>- All prices are displayed inside the platform and may change at any time.<br>- Users are responsible for reviewing service details before placing orders.<br>- Primora is not responsible for issues caused by third-party payment providers.</p>
                                        
                                        <p style="margin-bottom: 12px;"><strong>9. Account & Security</strong><br>- Users are responsible for maintaining the security of their accounts.<br>- Primora is not liable for unauthorized access due to user negligence.</p>
                                        
                                        <p style="margin-bottom: 12px;"><strong>10. Prohibited Activities</strong><br>Users must not:<br>- Use Primora for fraudulent or deceptive purposes<br>- Attempt to exploit or harm the system<br>- Use automation or bots to abuse services<br><br>Violations may result in account suspension.</p>
                                        
                                        <p style="margin-bottom: 12px;"><strong>11. Account Suspension & Termination</strong><br>Primora reserves the right to suspend or terminate accounts that violate these terms or engage in suspicious activity.<br><br>No refunds will be provided in such cases.</p>
                                        
                                        <p style="margin-bottom: 12px;"><strong>12. Limitation of Liability</strong><br>Primora is not responsible for:<br>- Any loss of profits, data, or business opportunities<br>- Any indirect damages resulting from service use<br><br>All services are used at the user's own risk.</p>
                                        
                                        <p style="margin-bottom: 12px;"><strong>13. Service Availability</strong><br>Primora aims to provide continuous service but does not guarantee uninterrupted operation. Temporary downtime may occur due to maintenance or technical issues.</p>
                                        
                                        <p style="margin-bottom: 12px;"><strong>14. Contact & Support</strong><br>Primora is a licensed marketing company in Ethiopia. Users can contact us at any time through our official support channels.</p>
                                        
                                        <p style="margin-bottom: 12px;"><strong>15. Changes to Terms</strong><br>Primora may update these Terms & Conditions at any time. Continued use of the platform means you accept any changes.</p>
                                        
                                        <p style="margin-bottom: 0;"><em>Last updated: March 2026</em></p>
                                    </div>
                                `,
                                confirmButtonText: 'Close',
                                confirmButtonColor: '#7C5CFC',
                            });
                        });
                    }}
                    style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--tg-theme-hint-color)',
                        fontSize: '11px',
                        cursor: 'pointer',
                        textDecoration: 'underline',
                        padding: '4px 8px'
                    }}
                >
                    {ctlTerms.icon}{ctlTerms.label(block.label || 'Terms and Conditions')}
                </button>
            </div>

        </>),
        withdraw: (block: any) => customization.features.withdraw && !ctlWithdraw.hidden ? (
            <Section header={block.label || 'Withdraw'}>
                <Cell
                    subtitle={`Withdrawable commission: ${withdrawableBalance.toFixed(2)} ETB`}
                    onClick={() => setShowWithdrawModal(true)}
                >
                    {ctlWithdraw.icon}{ctlWithdraw.label(block.label || 'Withdraw')}
                </Cell>
            </Section>
        ) : null,
        settings: (block: any) => simpleRow(block, 'Telegram theme colors', () => setShowColorsModal(true), ctlSettings),
        theme: (block: any) => (
            <section className="theme-mode-card" aria-label={block.label || 'Theme'}>
                <div className="theme-mode-card__head">
                    <span>{block.label || 'Theme'}</span>
                    <small>{effectiveTheme === 'dark' ? 'Black now' : 'Light now'}</small>
                </div>
                <div className="theme-mode-segmented" role="radiogroup" aria-label="Theme mode">
                    {([
                        ['system', 'Auto Telegram'],
                        ['light', 'Light'],
                        ['dark', 'Black'],
                    ] as const).map(([value, label]) => (
                        <button
                            key={value}
                            type="button"
                            role="radio"
                            aria-checked={themePreference === value}
                            className={themePreference === value ? 'theme-mode-segmented__btn theme-mode-segmented__btn--active' : 'theme-mode-segmented__btn'}
                            onClick={() => {
                                setThemePreference(value);
                                showToast('info', `Theme: ${label}`);
                            }}
                        >
                            {themePreference === value ? '✓ ' : ''}{label}
                        </button>
                    ))}
                </div>
                <p className="theme-mode-card__hint">
                    {themePreference === 'system'
                        ? 'Follows your Telegram theme.'
                        : `Always ${themePreference === 'dark' ? 'Black' : 'Light'}, saved on this device.`}
                </p>
            </section>
        ),
        language: (block: any) => simpleRow(block, languagePref === 'am' ? 'አማርኛ' : 'English', () => {
            const next = languagePref === 'am' ? 'en' : 'am';
            setLanguagePref(next);
            localStorage.setItem('app-language', next);
            showToast('info', next === 'am' ? 'አማርኛ' : 'English');
        }, ctlLanguage),
        logout: (block: any) => simpleRow(block, 'Close the app', () => {
            const tg = (window as any).Telegram?.WebApp;
            if (tg?.close) tg.close();
            else showToast('info', 'Close this tab to log out');
        }, ctlLogout),
    };

    return (
        <div className="more-page" style={pageStyleProps(customization.layout.pageStyles.more, effectiveTheme)}>
            {renderLayoutBlocks(customization.layout.pages.more, blocks, ['theme'])}
            {showWithdrawModal && (
                <div className="withdraw-modal" style={{
                    position: 'fixed',
                    top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(0,0,0,0.6)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 9999,
                    padding: '16px'
                }}>
                    <div style={{
                        background: 'var(--modal-card)',
                        color: 'var(--modal-card-text)',
                        padding: '20px',
                        borderRadius: '16px',
                        width: '100%',
                        maxWidth: '400px',
                        boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
                        border: '1px solid var(--modal-border)'
                    }}>
                        <h3 style={{ margin: '0 0 16px 0', fontSize: '18px', fontWeight: 'bold' }}>Withdraw Commission</h3>

                        <div style={{ marginBottom: '12px', textAlign: 'left' }}>
                            <label style={{ fontSize: '12px', color: 'var(--tg-theme-hint-color)', display: 'block', marginBottom: '4px' }}>Full Name</label>
                            <input
                                value={fullName}
                                onChange={e => setFullName(e.target.value)}
                                placeholder="Account holder full name"
                                style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--tg-theme-hint-color)', background: 'var(--tg-theme-secondary-bg-color)', color: 'var(--tg-theme-text-color)', outline: 'none' }}
                            />
                        </div>

                        <div style={{ marginBottom: '12px', textAlign: 'left' }}>
                            <label style={{ fontSize: '12px', color: 'var(--tg-theme-hint-color)', display: 'block', marginBottom: '4px' }}>Withdrawal Method</label>
                            <select
                                value={bankName}
                                onChange={e => setBankName(e.target.value)}
                                style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--tg-theme-hint-color)', background: 'var(--tg-theme-secondary-bg-color)', color: 'var(--tg-theme-text-color)', outline: 'none' }}
                            >
                                <option value="Telebirr">Telebirr</option>
                                <option value="CBE Birr">CBE Birr</option>
                                <option value="M-Pesa">M-Pesa</option>
                            </select>
                        </div>

                        <div style={{ marginBottom: '12px', textAlign: 'left' }}>
                            <label style={{ fontSize: '12px', color: 'var(--tg-theme-hint-color)', display: 'block', marginBottom: '4px' }}>Account / Phone Number</label>
                            <input
                                value={accountNumber}
                                onChange={e => setAccountNumber(e.target.value)}
                                placeholder="e.g. 09xxxxxxxx" inputMode="tel"
                                style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--tg-theme-hint-color)', background: 'var(--tg-theme-secondary-bg-color)', color: 'var(--tg-theme-text-color)', outline: 'none' }}
                            />
                        </div>

                        <div style={{ marginBottom: '20px', textAlign: 'left' }}>
                            <label style={{ fontSize: '12px', color: 'var(--tg-theme-hint-color)', display: 'block', marginBottom: '4px' }}>Amount (ETB)</label>
                            <input
                                type="number"
                                value={withdrawAmount}
                                onChange={e => setWithdrawAmount(e.target.value)}
                                placeholder="Enter amount to withdraw"
                                style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--tg-theme-hint-color)', background: 'var(--tg-theme-secondary-bg-color)', color: 'var(--tg-theme-text-color)', outline: 'none' }}
                            />
                            <span style={{ fontSize: '11px', color: 'var(--tg-theme-hint-color)', display: 'block', marginTop: '4px' }}>
                                Max: {withdrawableBalance.toFixed(2)} ETB
                            </span>
                        </div>

                        <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                                onClick={() => setShowWithdrawModal(false)}
                                style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid var(--tg-theme-hint-color)', background: 'transparent', color: 'var(--tg-theme-text-color)', fontWeight: 'bold' }}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleRequestWithdrawal}
                                disabled={isRequestingWithdrawal || !fullName.trim() || !bankName.trim() || !accountNumber.trim() || !withdrawAmount}
                                style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', background: 'var(--tg-theme-button-color)', color: 'var(--tg-theme-button-text-color)', fontWeight: 'bold', opacity: (isRequestingWithdrawal || !fullName.trim() || !bankName.trim() || !accountNumber.trim() || !withdrawAmount) ? 0.6 : 1 }}
                            >
                                {isRequestingWithdrawal ? '...' : 'Submit'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {showColorsModal && (
                <div style={{
                    position: 'fixed',
                    top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(0,0,0,0.65)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 9999,
                    padding: '16px'
                }}>
                    <div style={{
                        background: 'var(--modal-card)',
                        color: 'var(--modal-card-text)',
                        padding: '20px',
                        borderRadius: '16px',
                        width: '100%',
                        maxWidth: '440px',
                        maxHeight: '80vh',
                        display: 'flex',
                        flexDirection: 'column',
                        boxShadow: '0 12px 32px rgba(0, 0, 0, 0.4)',
                        border: '1px solid var(--modal-border)'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexShrink: 0 }}>
                            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 'bold' }}>Telegram Theme Colors</h3>
                            <button
                                onClick={() => {
                                    import('../../helpers/telegram').then(m => m.hapticSelection());
                                    setShowColorsModal(false);
                                }}
                                style={{
                                    background: 'var(--modal-input)',
                                    border: 'none',
                                    width: '32px',
                                    height: '32px',
                                    borderRadius: '50%',
                                    color: 'var(--modal-card-text)',
                                    fontSize: '14px',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                }}
                            >
                                ✕
                            </button>
                        </div>

                        <p style={{ fontSize: '12px', color: 'var(--tg-theme-hint-color, #8b8baf)', marginBottom: '16px', lineHeight: '1.4', flexShrink: 0 }}>
                            These variables are automatically set by the Telegram client. Click any item to copy its CSS custom property.
                        </p>

                        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px', paddingRight: '4px' }}>
                            {tgColors.map((color, idx) => (
                                <div
                                    key={idx}
                                    onClick={() => {
                                        import('../../helpers/telegram').then(m => m.hapticSelection());
                                        navigator.clipboard.writeText(`var(${color.varName})`);
                                        showToast('success', `${color.paramName} copied!`);
                                    }}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '12px',
                                        padding: '10px 12px',
                                        borderRadius: '10px',
                                        background: 'var(--modal-bg)',
                                        border: '1px solid var(--modal-border)',
                                        cursor: 'pointer',
                                    }}
                                    className="modal-color-item"
                                >
                                    <div style={{
                                        width: '32px',
                                        height: '32px',
                                        borderRadius: '8px',
                                        background: `var(${color.varName})`,
                                        border: '1px solid rgba(127,127,127,0.3)',
                                        boxShadow: 'inset 0 0 4px rgba(0,0,0,0.15)',
                                        flexShrink: 0
                                    }} />
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '2px' }}>
                                            <span style={{ fontSize: '13px', fontWeight: 'bold', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                {color.name}
                                            </span>
                                            <span style={{ fontSize: '9px', fontFamily: 'monospace', color: 'var(--tg-theme-hint-color, #8b8baf)', opacity: 0.8 }}>
                                                {color.paramName}
                                            </span>
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <span style={{ fontSize: '11px', color: 'var(--tg-theme-hint-color, #8b8baf)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '60%' }}>
                                                {color.desc}
                                            </span>
                                            <span style={{ fontSize: '9px', fontFamily: 'monospace', color: 'var(--tg-theme-button-color, #7c5cfc)', fontWeight: 600 }}>
                                                {color.varName}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            <div style={{ height: 100 }} /> {/* Spacer for bottom bar */}
        </div>
    );
}
