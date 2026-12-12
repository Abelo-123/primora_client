import { useApp } from '../../context/AppContext';

export function NewsTicker({ block }: { block?: import('../../customization').LayoutBlockData } = {}) {
    const { marqueeText, customization } = useApp();
    const news = customization.news;
    if (news.mode === 'hidden') return null;
    const textToDisplay = block?.text || news.text || marqueeText || 'Welcome to primora 444';
    const custom = !!(block && (block.colors.bg || block.colors.border || block.colors.text || block.colors.accent));
    return (
        <div className={`news-ticker${custom ? ' news-ticker--custom' : ''}`}>
            <span className="news-ticker__badge">{block?.label || news.label}</span>
            <div className="news-ticker__text-wrapper">
                <span
                    className="news-ticker__text"
                    style={news.mode === 'static'
                        ? { animation: 'none', whiteSpace: 'normal' }
                        : { animationDuration: `${news.speed}s` }}
                >{textToDisplay}</span>
            </div>
        </div>
    );
}
