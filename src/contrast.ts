// WCAG contrast helpers for admin-published themes. A light template must
// never inherit dark-theme white/pale foregrounds: every foreground that
// sits on a published background is checked and, only when it would be
// unreadable, moved toward black/white until it passes. Intentional admin
// colors that already pass are returned unchanged.
type RGB = [number, number, number];

export function parseColor(value: string | undefined | null): RGB | null {
  const s = String(value || '').trim().toLowerCase();
  const hex = s.match(/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/);
  if (hex) {
    let h = hex[1];
    if (h.length <= 4) h = h.split('').map(ch => ch + ch).join('');
    return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)) as RGB;
  }
  const rgb = s.match(/^rgba?\(([^)]+)\)$/);
  if (rgb) {
    const parts = rgb[1].split(/[,\s/]+/).filter(Boolean).map(Number);
    if (parts.length >= 3 && parts.slice(0, 3).every(Number.isFinite)) {
      return parts.slice(0, 3).map(v => Math.max(0, Math.min(255, v))) as RGB;
    }
  }
  return null;
}

const toHex = (rgb: RGB) => '#' + rgb.map(v =>
  Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');

function luminance(rgb: RGB): number {
  const [r, g, b] = rgb.map(v => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const ca = parseColor(a); const cb = parseColor(b);
  if (!ca || !cb) return 21;
  const [hi, lo] = [luminance(ca), luminance(cb)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export function isLightColor(color: string): boolean {
  const rgb = parseColor(color);
  return !!rgb && luminance(rgb) > 0.35;
}

/** Dark or light ink, whichever reads better on `bg`. */
export function readableOn(bg: string, dark = '#1c1917', light = '#ffffff'): string {
  return contrastRatio(dark, bg) >= contrastRatio(light, bg) ? dark : light;
}

/**
 * Return `color` unchanged when it already meets `min` contrast on `bg`;
 * otherwise blend it toward black (light bg) or white (dark bg) in small
 * steps, preserving hue as far as possible.
 */
export function ensureContrast(
  color: string | undefined | null,
  bg: string,
  min = 4.5,
  fallback?: string,
): string {
  const bgRgb = parseColor(bg) || [8, 13, 25] as RGB;
  const bgHex = toHex(bgRgb);
  const start = parseColor(color || '') || parseColor(fallback || '') || parseColor(readableOn(bgHex))!;
  if (contrastRatio(toHex(start), bgHex) >= min) return toHex(start);
  const target: RGB = luminance(bgRgb) > 0.35 ? [0, 0, 0] : [255, 255, 255];
  let current = start;
  for (let i = 0; i < 24; i++) {
    current = current.map((v, j) => v + (target[j] - v) * 0.16) as RGB;
    if (contrastRatio(toHex(current), bgHex) >= min) break;
  }
  return toHex(current);
}

/** Secondary/muted ink that still passes normal-text contrast on `bg`. */
export function mutedOn(bg: string): string {
  return ensureContrast(isLightColor(bg) ? '#78716c' : '#94a3b8', bg, 4.5);
}

/** Card surface derived from the page background. */
export function cardOn(bg: string): string {
  return isLightColor(bg) ? '#ffffff' : 'rgba(18, 26, 43, 0.72)';
}

export function borderOn(bg: string): string {
  return isLightColor(bg) ? 'rgba(120, 53, 15, 0.18)' : 'rgba(255, 255, 255, 0.10)';
}
