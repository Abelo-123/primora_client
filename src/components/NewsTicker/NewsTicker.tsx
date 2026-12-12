import { useApp } from '../../context/AppContext';

export function NewsTicker({ block }: { block?: import('../../customization').LayoutBlockData } = {}) {
    const { marqueeText, customization, holidayActive, holidayBannerText } = useApp();
    const news = customization.news;
    // An active holiday always shows in this existing news block (same layout
    // position), even if the news mode was set to hidden. When the holiday is
    // deactivated, holidayActive clears and the normal text returns.
    if (news.mode === 'hidden' && !holidayActive) return null;
    const textToDisplay = holidayActive && holidayBannerText
        ? holidayBannerText
        : (block?.text || news.text || marqueeText || 'Welcome to primora 444');
    const badge = holidayActive ? 'SALE' : (block?.label || news.label);
    const custom = !!(block && (block.colors.bg || block.colors.border || block.colors.text || block.colors.accent));
    return (
        <div className={`news-ticker${custom ? ' news-ticker--custom' : ''}`}>
            <span className="news-ticker__badge">{badge}</span>
            <div className="news-ticker__text-wrapper">
                <span
                    className="news-ticker__text"
                    style={news.mode === 'static' && !holidayActive
                        ? { animation: 'none', whiteSpace: 'normal' }
                        : { animationDuration: `${news.speed}s` }}
                >{textToDisplay}</span>
            </div>
        </div>
    );
}
