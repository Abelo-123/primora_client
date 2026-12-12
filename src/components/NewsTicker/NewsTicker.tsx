import { useApp } from '../../context/AppContext';

export function NewsTicker() {
    const { marqueeText, customization } = useApp();
    const news = customization.news;
    if (news.mode === 'hidden') return null;
    const textToDisplay = news.text || marqueeText || 'Welcome to primora 444';
    return (
        <div className="news-ticker">
            <span className="news-ticker__badge">{news.label}</span>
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
