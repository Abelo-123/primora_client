import { useEffect, useRef } from 'react';
import { onBackButtonClick, showBackButton, hideBackButton } from '@telegram-apps/sdk-react';

export function useModalLock(onClose: () => void) {
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;
    useEffect(() => {
        // 1. Lock all background scroll containers (.scroll-wrapper, body, html)
        const scrollWrappers = Array.from(document.querySelectorAll('.scroll-wrapper')) as HTMLElement[];
        const prevStyles = scrollWrappers.map(el => ({ overflowY: el.style.overflowY, pointerEvents: el.style.pointerEvents }));
        scrollWrappers.forEach(el => {
            el.style.overflowY = 'hidden';
            el.style.pointerEvents = 'none';
        });

        const prevBodyOverflow = document.body.style.overflow;
        const prevHtmlOverflow = document.documentElement.style.overflow;
        document.body.style.overflow = 'hidden';
        document.documentElement.style.overflow = 'hidden';

        // 2. Setup Telegram native back button
        let off: (() => void) | undefined;
        try {
            showBackButton();
            off = onBackButtonClick(() => onCloseRef.current());
        } catch (e) {
            console.error('Back button setup failed', e);
        }

        // 3. Cleanup on modal unmount
        return () => {
            scrollWrappers.forEach((el, i) => {
                el.style.overflowY = prevStyles[i]?.overflowY || '';
                el.style.pointerEvents = prevStyles[i]?.pointerEvents || '';
            });
            document.body.style.overflow = prevBodyOverflow;
            document.documentElement.style.overflow = prevHtmlOverflow;
            if (off) off();
            try {
                hideBackButton();
            } catch { /* noop */ }
        };
    }, []);
}
