const modules = import.meta.glob<string>('../assets/deck/*.svg', { eager: true, query: '?url', import: 'default' });

/** Card id ("h12") to image URL. */
export const images: Record<string, string> = Object.fromEntries(
  Object.entries(modules).map(([path, url]) => [/(\w+)\.svg$/.exec(path)![1]!, url])
);

/** Resolves when every card face is ready to paint, so the first deal appears all at once. */
export function preloadImages(): Promise<unknown> {
  return Promise.all(Object.values(images).map((url) => {
    const image = new Image();
    image.src = url;
    return image.decode().catch(() => undefined);
  }));
}
