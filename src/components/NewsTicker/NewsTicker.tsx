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
    // Static means static, holiday included: the full text wraps in place.
    // Scrolling uses a duplicated track that starts fully visible and loops
    // by -50%, so no part of the message is ever clipped off-screen.
    const isStatic = news.mode === 'static';
    return (
        <div className={`news-ticker${custom ? ' news-ticker--custom' : ''}${isStatic ? ' news-ticker--static' : ' news-ticker--scrolling'}`}>
            <span className="news-ticker__badge">{badge}</span>
            <div className="news-ticker__text-wrapper">
                {isStatic ? (
                    <span className="news-ticker__text news-ticker__text--static">{textToDisplay}</span>
                ) : (
                    <span
                        className="news-ticker__track"
                        style={{ animationDuration: `${Math.max(8, news.speed)}s` }}
                    >
                        <span className="news-ticker__text">{textToDisplay}</span>
                        <span className="news-ticker__text" aria-hidden="true">{textToDisplay}</span>
                    </span>
                )}
            </div>
        </div>
    );
}
