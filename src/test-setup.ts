import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

// jsdom does not implement the modal half of <dialog>.
HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
  this.open = true;
};
HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
  if (this.open) {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  }
};

// ...and no layout, Web Animations or media queries.
HTMLElement.prototype.animate = () => new EventTarget() as Animation;
HTMLElement.prototype.getAnimations = () => [];
window.matchMedia = (query) => ({ matches: false, media: query }) as MediaQueryList;
