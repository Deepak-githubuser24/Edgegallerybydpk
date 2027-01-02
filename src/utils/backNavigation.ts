export type BackHandler = () => boolean;

const handlers: BackHandler[] = [];

/**
 * Registers a LIFO back-button handler.
 * Return `true` if the handler consumed the back action (e.g., closed a modal
 * or popped a sub-view); return `false` to let the previous handler run.
 */
export function registerBackHandler(handler: BackHandler): () => void {
  handlers.push(handler);
  return () => {
    const idx = handlers.lastIndexOf(handler);
    if (idx !== -1) handlers.splice(idx, 1);
  };
}

/**
 * Runs registered back handlers from newest to oldest.
 * Returns `true` if an in-app screen/modal handled the press; `false` when at root.
 */
export function dispatchBackNavigation(): boolean {
  for (let i = handlers.length - 1; i >= 0; i -= 1) {
    try {
      if (handlers[i]()) return true;
    } catch {
      // Continue trying older handlers rather than crashing back navigation
    }
  }
  return false;
}

/** Exposes the count of active back handlers (useful in unit tests). */
export function getBackHandlerCount(): number {
  return handlers.length;
}
