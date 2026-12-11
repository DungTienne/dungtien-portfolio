/** Helpers shared by the scripts that load a 3D scene lazily (HeroRoom, MazeStage). */

/** True when the visitor asked the browser to save data. */
export function saveDataOn(): boolean {
  const connection: unknown = Reflect.get(navigator, 'connection');
  return (
    typeof connection === 'object' &&
    connection !== null &&
    Reflect.get(connection, 'saveData') === true
  );
}

/** Resolves the first time `el` is on screen (or about to be, with `rootMargin`). */
export function whenVisible(el: Element, rootMargin = '0px'): Promise<void> {
  return new Promise((resolve) => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          resolve();
        }
      },
      { rootMargin },
    );
    observer.observe(el);
  });
}

/** Resolves when the browser is idle (at most ~2 s later). */
export function whenIdle(): Promise<void> {
  return new Promise((resolve) => {
    if ('requestIdleCallback' in window)
      window.requestIdleCallback(() => resolve(), { timeout: 2000 });
    else setTimeout(resolve, 200);
  });
}
