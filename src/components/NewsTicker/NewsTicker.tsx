import { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';

export function NewsTicker({ block }: { block?: import('../../customization').LayoutBlockData } = {}) {
    const { marqueeText, customization, holidayActive, holidayBannerText, saleActive, saleBannerText } = useApp();
    const news = customization.news;
    const holiday = !!(holidayActive && holidayBannerText);
    const sale = holiday || !!(saleActive && saleBannerText);
    // Disabled hides the normal message. An active holiday still shows as a
    // static banner so a sale is never hidden by the ticker setting. Other
    // modes keep their display type with the holiday text.
    const mode = news.mode === 'disabled' ? 'static' : news.mode;
    const textToDisplay = holiday
        ? holidayBannerText
        : sale
            ? saleBannerText
        : (block?.text || news.text || marqueeText || 'Welcome to primora 444');
    const badge = sale ? 'SALE' : (block?.label || news.label);
    const custom = !!(block && (block.colors.bg || block.colors.border || block.colors.text || block.colors.accent));
    const [typed, setTyped] = useState(textToDisplay);
    useEffect(() => {
        if (mode !== 'typewriter') { setTyped(textToDisplay); return; }
        let i = 0; let timer: number;
        const step = () => {
            i += 1;
            if (i <= textToDisplay.length) {
                setTyped(textToDisplay.slice(0, i));
                timer = window.setTimeout(step, Math.max(25, Math.min(140, news.speed * 4)));
            } else {
                timer = window.setTimeout(() => { i = 0; setTyped(''); timer = window.setTimeout(step, 350); }, 2600);
            }
        };
        setTyped(''); timer = window.setTimeout(step, 250);
        return () => window.clearTimeout(timer);
    }, [mode, textToDisplay, news.speed]);

    if (news.mode === 'disabled' && !sale) return null;
    if (mode === 'minimal') {
        return <div className={`news-ticker news-ticker--minimal${custom ? ' news-ticker--custom' : ''}`}>
            <span className="news-ticker__text news-ticker__text--static">{textToDisplay}</span>
        </div>;
    }
    if (mode === 'card') {
        return <div className={`news-ticker news-ticker--card${custom ? ' news-ticker--custom' : ''}`}>
            <span className="news-ticker__badge">{badge}</span>
            <span className="news-ticker__text news-ticker__text--static">{textToDisplay}</span>
        </div>;
    }
    const wrapModes = ['static', 'fade', 'typewriter', 'pulse'];
    return (
        <div className={`news-ticker${custom ? ' news-ticker--custom' : ''} news-ticker--${mode}`}>
            <span className="news-ticker__badge">{badge}</span>
            <div className="news-ticker__text-wrapper">
                {wrapModes.includes(mode) ? (
                    <span className={`news-ticker__text news-ticker__text--static news-ticker__text--${mode}`}
                        style={mode === 'fade' ? { animationDuration: `${Math.max(3, Math.min(12, news.speed / 2))}s` } : undefined}>
                        {mode === 'typewriter' ? <>{typed}<span className="news-ticker__caret" aria-hidden="true">|</span></> : textToDisplay}
                    </span>
                ) : (
                    <span className="news-ticker__track" style={{ animationDuration: `${Math.max(8, news.speed)}s` }}>
                        <span className="news-ticker__text">{textToDisplay}</span>
                        <span className="news-ticker__text" aria-hidden="true">{textToDisplay}</span>
                    </span>
                )}
            </div>
        </div>
    );
}
