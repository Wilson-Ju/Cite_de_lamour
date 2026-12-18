import { loadData } from './core/data.js';
import { setupEventListeners, setupSmoothScroll } from './features/navigation.js';
import { state } from './core/state.js';
import { markHomeObjects, applyHomeChanges } from './features/home-content.js';
import { setupScrollingCarousel } from './features/scroll-carousel.js';
import './features/animations.js';

// Modules load before DOMContentLoaded on every public page.
document.addEventListener('DOMContentLoaded', async () => {
  const loading = loadData();
  setupEventListeners();
  for (const gallery of document.querySelectorAll('[data-carousel-gallery]')) {
    setupScrollingCarousel(gallery, gallery.querySelector('[data-carousel-track]'));
  }
  if (document.querySelector('.home-page')) {
    const changesRequest = fetch('data/home-content.json', {cache: 'no-store'}).then(response => response.ok ? response.json() : {}).catch(() => ({}));
    const [, changes] = await Promise.all([loading, changesRequest]);
    markHomeObjects(document, state);
    applyHomeChanges(document, changes || {});
    document.documentElement.dataset.homeEditorReady = 'true';
    document.dispatchEvent(new Event('home-editor-ready'));
  }
  setupSmoothScroll();
});
