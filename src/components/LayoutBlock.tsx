import type { CSSProperties, ReactNode } from 'react';
import { useApp } from '../context/AppContext';
import { CUSTOM_BLOCK_TYPES, type LayoutBlockData, type PageStyle } from '../customization';
import { borderOn, cardOn, ensureContrast, isLightColor, mutedOn, readableOn } from '../contrast';

// Wrapper applying one builder block's size/spacing/colors around the
// existing functional UI. Colors are exposed as CSS vars so inner
// components (header, news, socials) can pick them up.
export function blockStyle(block: LayoutBlockData): CSSProperties {
  const { colors } = block;
  // Functional blocks already render their own single card. The builder
  // wrapper must stay transparent/flat or templates create a second outer
  // card with huge padding. Block bg/border/padding/radius are passed as
  // vars to that one inner card. Custom blocks keep wrapper styling.
  const functional = !CUSTOM_BLOCK_TYPES.includes(block.type);
  const style: Record<string, any> = {
    // A 100%-wide block with side margins would overflow its page by
    // twice the margin; shrink the width to fit inside instead.
    width: block.width === '100%' && block.margin
      ? `calc(100% - ${block.margin * 2}px)` : block.width,
    maxWidth: '100%',
    minWidth: 0,
    boxSizing: 'border-box',
    alignSelf: block.align === 'left' ? 'flex-start'
      : block.align === 'right' ? 'flex-end'
      : block.align === 'center' ? 'center' : 'stretch',
    textAlign: block.align === 'stretch' ? undefined : block.align,
    marginTop: block.margin || undefined,
    marginBottom: block.margin || undefined,
    marginLeft: functional ? undefined : block.width !== '100%' && block.align === 'center' ? 'auto' : block.margin || undefined,
    marginRight: functional ? undefined : block.width !== '100%' && block.align === 'center' ? 'auto' : block.margin || undefined,
    padding: functional ? 0 : block.padding || undefined,
    borderRadius: functional ? undefined : block.radius || undefined,
    height: block.type === 'socials' ? undefined : block.height || undefined,
    minHeight: block.type === 'socials' ? undefined : block.height || undefined,
    overflow: !functional && (block.height || block.radius || colors.bg || colors.border) ? 'hidden' : undefined,
    color: colors.text || undefined,
    background: functional ? 'transparent' : colors.bg || undefined,
    border: !functional && colors.border ? `1px solid ${colors.border}` : undefined,
    '--block-text': colors.text || undefined,
    '--block-bg': colors.bg || undefined,
    '--block-border': colors.border || undefined,
    '--block-accent': colors.accent || undefined,
    '--block-icon': colors.icon || undefined,
    '--block-font-scale': block.font,
    '--block-padding': block.padding ? `${block.padding}px` : undefined,
    '--block-radius': block.radius ? `${block.radius}px` : undefined,
  };
  // zoom scales the px-sized children too, unlike font-size alone.
  if (block.type !== 'socials' && block.font && block.font !== 1) style.zoom = block.font;
  return style as CSSProperties;
}

export function pageStyleProps(style: PageStyle, mode: 'dark' | 'light' = 'dark'): CSSProperties {
  // Published page colors drive the whole page. Foregrounds are contrast-
  // checked against the page/card backgrounds so a light template (e.g.
  // Sandstone) never inherits dark-theme white/pale text or black icon
  // circles, while admin colors that already read well stay untouched.
  const bg = style.bg || (mode === 'light' ? '#fff7ed' : '#080d19');
  const text = ensureContrast(style.text, bg, 4.5, readableOn(bg));
  const muted = mutedOn(bg);
  const card = cardOn(bg);
  const cardText = ensureContrast(style.text, card, 4.5, readableOn(card));
  const cardMuted = mutedOn(card);
  const border = borderOn(bg);
  const light = isLightColor(bg);
  return {
    boxSizing: 'border-box',
    width: '100%',
    maxWidth: '100%',
    minWidth: 0,
    background: bg,
    color: text,
    padding: style.padding ? `${Math.min(style.padding, 12)}px 0` : undefined,
    gap: style.gap,
    minHeight: '100%',
    ['--page-bg' as any]: bg,
    ['--page-text' as any]: text,
    ['--page-muted' as any]: muted,
    ['--page-card' as any]: card,
    ['--page-card-text' as any]: cardText,
    ['--page-card-muted' as any]: cardMuted,
    ['--page-border' as any]: border,
    ['--page-icon-bg' as any]: light ? '#ffffff' : 'rgba(18, 26, 43, 0.72)',
    ['--page-is-light' as any]: light ? '1' : '0',
    // Telegram UI cells/sections inside the page follow the same theme.
    ['--tgui--bg_color' as any]: card,
    ['--tgui--section_bg_color' as any]: card,
    ['--tgui--secondary_bg_color' as any]: bg,
    ['--tgui--tertiary_bg_color' as any]: light ? '#ffedd5' : 'rgba(255,255,255,0.06)',
    ['--tgui--quartenary_bg_color' as any]: card,
    ['--tgui--text_color' as any]: cardText,
    ['--tgui--subtitle_text_color' as any]: cardMuted,
    ['--tgui--hint_color' as any]: cardMuted,
    ['--tgui--outline' as any]: border,
    ['--tgui--plain_background' as any]: card,
    ['--tgui--plain_foreground' as any]: cardText,
    ['--text-main' as any]: text,
    ['--text-muted' as any]: muted,
    ['--surface-glass' as any]: card,
    ['--surface-elevated' as any]: light ? '#fff7ed' : 'rgba(26, 37, 60, 0.85)',
    ['--surface-glass-border' as any]: border,
  } as CSSProperties;
}

interface LayoutBlockProps {
  block: LayoutBlockData;
  forceVisible?: boolean;
  style?: CSSProperties;
  className?: string;
  children?: ReactNode;
}

export function LayoutBlock({ block, forceVisible, style, className, children }: LayoutBlockProps) {
  if ((!block.visible && !forceVisible) || children == null || children === false) return null;
  return (
    <div
      className={`layout-block layout-block--${block.type}${className ? ` ${className}` : ''}`}
      data-block-id={block.id}
      style={{ ...blockStyle(block), ...style }}
    >
      {children}
    </div>
  );
}

// Custom button/banner action: a tab id (order/history/deposit/more,
// optionally tab:x or #x) switches tabs; an https url opens externally.
export function useBlockAction() {
  const { setActiveTab } = useApp();
  return (block: LayoutBlockData) => {
    const target = (block.action || block.url || '').trim();
    const tab = target.replace(/^tab:/, '').replace(/^#/, '');
    if (['order', 'history', 'deposit', 'more'].includes(tab)) {
      setActiveTab(tab as any);
      return;
    }
    const url = block.url || target;
    if (/^https:\/\//i.test(url)) {
      const tg = (window as any).Telegram?.WebApp;
      if (tg?.openLink) tg.openLink(url);
      else window.open(url, '_blank', 'noopener');
    }
  };
}

export function CustomBlock({ block }: { block: LayoutBlockData }) {
  const runAction = useBlockAction();
  const clickable = !!(block.action || block.url);
  const inner: CSSProperties = { margin: '0 16px', boxSizing: 'border-box', minWidth: 0, maxWidth: 'calc(100% - 32px)', overflowWrap: 'anywhere' };

  if (block.type === 'spacer') {
    return <div style={{ height: block.height || 24 }} aria-hidden="true" />;
  }
  if (block.type === 'divider') {
    return (
      <hr
        style={{
          ...inner, border: 'none',
          borderTop: `1px solid ${block.colors.border || block.colors.accent || 'var(--page-border, rgba(255,255,255,0.14))'}`,
        }}
      />
    );
  }
  if (block.type === 'button') {
    return (
      <button
        type="button"
        onClick={() => runAction(block)}
        style={{
          ...inner, width: 'calc(100% - 32px)', display: 'block', cursor: clickable ? 'pointer' : 'default',
          padding: '14px 16px', borderRadius: block.radius || 12, border: 'none',
          background: block.colors.bg || block.colors.accent || 'var(--brand-secondary)',
          color: block.colors.text || 'var(--brand-secondary-text)',
          fontSize: 15, fontWeight: 700,
        }}
      >
        {block.imageUrl && <img src={block.imageUrl} alt="" style={{ width: 22, height: 22, objectFit: 'cover', borderRadius: 6, verticalAlign: 'middle', marginRight: 8 }} />}
        {block.label || block.text || 'Button'}
      </button>
    );
  }
  if (block.type === 'photo') {
    const img = block.imageUrl ? (
      <img src={block.imageUrl} alt={block.label || ''} loading="lazy"
        style={{ display: 'block', width: '100%', height: block.height || undefined,
          maxHeight: block.height || 420, objectFit: 'cover', borderRadius: block.radius || 16,
          border: block.colors.border ? `1px solid ${block.colors.border}` : undefined,
          background: block.colors.bg || undefined }} />
    ) : (
      <div style={{ padding: 28, textAlign: 'center', borderRadius: block.radius || 16,
        background: block.colors.bg || 'var(--page-card, rgba(18,26,43,0.7))',
        color: block.colors.text || 'var(--page-card-muted, #94a3b8)' }}>🖼 Photo</div>
    );
    const caption = (block.label || block.text) ? (
      <div style={{ marginTop: 8, color: block.colors.text || undefined }}>
        {block.label && <div style={{ fontSize: 15, fontWeight: 700 }}>{block.label}</div>}
        {block.text && <div style={{ fontSize: 13, lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{block.text}</div>}
      </div>
    ) : null;
    const body = <>{img}{caption}</>;
    return clickable
      ? <button type="button" onClick={() => runAction(block)} style={{ ...inner, width: 'calc(100% - 32px)', display: 'block', cursor: 'pointer', background: 'none', border: 'none', padding: 0, font: 'inherit', textAlign: 'inherit' }}>{body}</button>
      : <div style={inner}>{body}</div>;
  }
  // text / banner
  const content = (
    <>
      {block.label && <div style={{ fontSize: 16, fontWeight: 700, marginBottom: block.text ? 6 : 0 }}>{block.label}</div>}
      {block.text && <div style={{ fontSize: 14, lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{block.text}</div>}
    </>
  );
  if (block.type === 'banner') {
    const bannerStyle: CSSProperties = {
      ...inner, padding: '16px', borderRadius: block.radius || 16,
      background: block.colors.bg || 'var(--page-card, rgba(18, 26, 43, 0.7))',
      border: `1px solid ${block.colors.border || 'var(--page-border, rgba(255,255,255,0.1))'}`,
      color: block.colors.text || undefined, textAlign: 'inherit' as any, width: 'calc(100% - 32px)',
    };
    return clickable
      ? <button type="button" onClick={() => runAction(block)} style={{ ...bannerStyle, cursor: 'pointer', font: 'inherit' }}>{content}</button>
      : <div style={bannerStyle}>{content}</div>;
  }
  return <div style={{ ...inner, color: block.colors.text || undefined }}>{content}</div>;
}

export type BlockRender = ReactNode | { node: ReactNode; style?: CSSProperties; className?: string };

// Render a page's blocks in admin order. `map` holds the functional blocks
// keyed by type/id; custom blocks render themselves. forceIds stay visible
// even when hidden (e.g. an in-progress deposit status).
export function renderLayoutBlocks(
  blocks: LayoutBlockData[],
  map: Record<string, (block: LayoutBlockData) => BlockRender>,
  forceIds: string[] = [],
): ReactNode {
  return blocks.map(block => {
    const forceVisible = forceIds.includes(block.id) || forceIds.includes(block.type);
    if (!block.visible && !forceVisible) return null;
    if (CUSTOM_BLOCK_TYPES.includes(block.type)) {
      return (
        <LayoutBlock key={block.id} block={block} forceVisible={forceVisible}>
          <CustomBlock block={block} />
        </LayoutBlock>
      );
    }
    const render = map[block.type] || map[block.id];
    if (!render) return null;
    const result = render(block);
    const isWrapped = result != null && typeof result === 'object' && 'node' in (result as any);
    const node = isWrapped ? (result as any).node : result;
    if (node == null || node === false) return null;
    return (
      <LayoutBlock
        key={block.id}
        block={block}
        forceVisible={forceVisible}
        style={isWrapped ? (result as any).style : undefined}
        className={isWrapped ? (result as any).className : undefined}
      >
        {node}
      </LayoutBlock>
    );
  });
}

// ── Every-button controls ────────────────────────────────────────────
const CONTROL_GLYPHS: Record<string, string> = {
  star: '★', wallet: '💳', gift: '🎁', plus: '+', check: '✓', heart: '♥',
  bolt: '⚡', chat: '💬', phone: '📞', globe: '🌐', home: '⌂', user: '👤',
  card: '💳', clock: '◷', menu: '☰', grid: '▦', settings: '⚙', help: '?',
  share: '↗', copy: '⧉', refresh: '↻', search: '🔍', bell: '🔔', none: '',
};
export function useControl(id: string) {
  const { customization } = useApp();
  const c = customization.controls?.[id];
  return {
    c,
    hidden: c?.visible === false,
    label: (fallback: string) => c?.label || fallback,
    style: (base: CSSProperties = {}): CSSProperties => ({
      ...base,
      ...(c?.textColor ? { color: c.textColor } : {}),
      ...(c?.bgColor ? { background: c.bgColor } : {}),
      ...(c?.borderColor ? { border: `1px solid ${c.borderColor}` } : {}),
      ...(c?.radius ? { borderRadius: c.radius } : {}),
      ...(c?.font ? { fontSize: c.font } : {}),
      ...(c?.padding ? { padding: c.padding } : {}),
    }),
    icon: c?.imageUrl
      ? <img src={c.imageUrl} alt="" style={{ width: 20, height: 20, objectFit: 'cover', borderRadius: 6, verticalAlign: 'middle', marginRight: 6 }} />
      : c?.icon && CONTROL_GLYPHS[c.icon]
        ? <span aria-hidden="true" style={{ marginRight: 6 }}>{CONTROL_GLYPHS[c.icon]}</span>
        : null,
  };
}
