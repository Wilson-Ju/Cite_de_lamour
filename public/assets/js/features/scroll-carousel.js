const activeCarousels = new WeakMap();

export function setupScrollingCarousel(section, list) {
    if (!section || !list) return;
    activeCarousels.get(section)?.();
    activeCarousels.delete(section);
    const controls = section.querySelector('[data-carousel-controls]');
    if (!controls) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const listeners = new AbortController();
    const options = {signal: listeners.signal};
    const inEditor = window.frameElement?.id === 'editor-frame';
    let timer = null;
    let hovered = false;
    let focused = false;
    let visible = false;
    let touching = false;
    const overflow = () => list.scrollWidth - list.clientWidth > 3;

    function step(direction) {
        if (!overflow()) return;
        const maximum = list.scrollWidth - list.clientWidth;
        const gap = parseFloat(getComputedStyle(list).columnGap) || 0;
        const distance = (list.firstElementChild?.getBoundingClientRect().width || list.clientWidth) + gap;
        let target = list.scrollLeft + direction * distance;
        if (direction > 0 && list.scrollLeft >= maximum - 3) target = 0;
        if (direction < 0 && list.scrollLeft <= 3) target = maximum;
        list.scrollTo({left: Math.max(0, Math.min(maximum, target)), behavior: motion.matches ? 'instant' : 'smooth'});
    }

    function sync() {
        const hasOverflow = overflow();
        controls.hidden = !hasOverflow;
        const canPlay = hasOverflow && visible && !motion.matches && !inEditor && !hovered && !focused && !touching && !document.hidden;
        if (canPlay && timer === null) timer = window.setInterval(() => step(1), 4500);
        if (!canPlay && timer !== null) { window.clearInterval(timer); timer = null; }
    }

    controls.querySelector('[data-carousel-prev]').addEventListener('click', () => step(-1), options);
    controls.querySelector('[data-carousel-next]').addEventListener('click', () => step(1), options);
    list.addEventListener('keydown', event => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        event.stopPropagation();
        step(event.key === 'ArrowLeft' ? -1 : 1);
    }, options);
    list.addEventListener('pointerdown', event => { if (event.pointerType === 'touch') { touching = true; sync(); } }, options);
    for (const type of ['pointerup', 'pointercancel']) {
        window.addEventListener(type, () => { touching = false; sync(); }, options);
    }
    list.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') { hovered = true; sync(); } }, options);
    list.addEventListener('pointerleave', () => { hovered = false; sync(); }, options);
    section.addEventListener('focusin', event => { focused = event.target.matches(':focus-visible'); sync(); }, options);
    section.addEventListener('focusout', event => { focused = section.contains(event.relatedTarget) && event.relatedTarget.matches(':focus-visible'); sync(); }, options);
    document.addEventListener('visibilitychange', sync, options);
    motion.addEventListener('change', sync, options);
    const resize = new ResizeObserver(sync);
    resize.observe(list);
    const intersection = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; sync(); });
    intersection.observe(list);
    const changes = new MutationObserver(sync);
    changes.observe(list, {childList: true});
    sync();
    activeCarousels.set(section, () => { listeners.abort(); resize.disconnect(); intersection.disconnect(); changes.disconnect(); window.clearInterval(timer); });
}

