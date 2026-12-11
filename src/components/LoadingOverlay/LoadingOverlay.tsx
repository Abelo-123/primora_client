export function LoadingOverlay({ visible }: { visible: boolean }) {
    if (!visible) return null;
    return (
        <div className="loading-overlay" role="status" aria-label="Loading Primora">
            <div className="loading-overlay__spinner" />
            <div className="loading-overlay__text">Loading Primora...</div>
        </div>
    );
}
