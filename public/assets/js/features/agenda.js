const churchDate = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit',
});
const fullDate = new Intl.DateTimeFormat('fr-CA', {
    timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
});
const activeCarousels = new WeakMap();

export function upcomingAgenda(events, now = new Date()) {
    const parts = Object.fromEntries(churchDate.formatToParts(now).map(({ type, value }) => [type, value]));
    const today = `${parts.year}-${parts.month}-${parts.day}`;
    if (!Array.isArray(events)) return [];
    return events.filter(event => {
        if (typeof event?.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(event.date)
            || event.date < today || typeof event.name !== 'string' || !event.name.trim()) return false;
        const date = new Date(event.date + 'T00:00:00Z');
        return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === event.date;
    }).sort((left, right) => left.date.localeCompare(right.date) || timeValue(left.time).localeCompare(timeValue(right.time)));
}

function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
}

function eventUrl(event) {
    const id = String(event.id ?? '');
    return /^[a-zA-Z0-9_-]{1,80}$/.test(id) ? `evenement.php?id=${encodeURIComponent(id)}` : '';
}

function timeValue(time) {
    const parts = typeof time === 'string' ? time.match(/^([01]?\d|2[0-3])\s*[:h]\s*([0-5]\d)$/) : null;
    return parts ? `${parts[1].padStart(2, '0')}:${parts[2]}` : '';
}

function formatTime(time) {
    return timeValue(time).replace(':', ' h ') || (typeof time === 'string' ? time : '');
}

function setupCarousel(section, list) {
    const controls = section.querySelector('.home-agenda-controls');
    if (!controls) return;
    const pauseButton = controls.querySelector('[data-agenda-pause]');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const listeners = new AbortController();
    const options = {signal: listeners.signal};
    let paused = motion.matches;
    let timer = null;
    let hovered = false;
    let focused = false;
    let visible = false;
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
        pauseButton.textContent = paused ? '▶' : 'Ⅱ';
        pauseButton.setAttribute('aria-pressed', String(paused));
        pauseButton.setAttribute('aria-label', paused ? 'Reprendre le défilement' : 'Mettre en pause le défilement');
        const canPlay = hasOverflow && visible && !paused && !hovered && !focused && !document.hidden;
        if (canPlay && timer === null) timer = window.setInterval(() => step(1), 4500);
        if (!canPlay && timer !== null) { window.clearInterval(timer); timer = null; }
    }

    controls.querySelector('[data-agenda-prev]').addEventListener('click', () => step(-1), options);
    controls.querySelector('[data-agenda-next]').addEventListener('click', () => step(1), options);
    pauseButton.addEventListener('click', () => { paused = !paused; sync(); }, options);
    section.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') { hovered = true; sync(); } }, options);
    section.addEventListener('pointerleave', () => { hovered = false; sync(); }, options);
    section.addEventListener('focusin', () => { focused = true; sync(); }, options);
    section.addEventListener('focusout', event => { focused = section.contains(event.relatedTarget); sync(); }, options);
    document.addEventListener('visibilitychange', sync, options);
    motion.addEventListener('change', () => { paused = motion.matches; sync(); }, options);
    const resize = new ResizeObserver(sync);
    resize.observe(list);
    const intersection = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; sync(); });
    intersection.observe(list);
    sync();
    activeCarousels.set(section, () => { listeners.abort(); resize.disconnect(); intersection.disconnect(); window.clearInterval(timer); });
}

export function renderAgenda(section, events) {
    if (!section) return;
    const upcoming = upcomingAgenda(events);
    const list = section.querySelector('.home-agenda-list');
    const empty = section.querySelector('.home-agenda-empty');
    activeCarousels.get(section)?.();
    activeCarousels.delete(section);
    list.replaceChildren();
    for (const event of upcoming) {
        const date = new Date(event.date + 'T00:00:00Z');
        const item = element('li', 'home-agenda-item');
        if (event.id != null) item.dataset.homeRecord = String(event.id);
        const url = eventUrl(event);
        const card = element(url ? 'a' : 'div', 'home-agenda-card');
        if (url) card.href = url;
        const poster = element('div', 'home-agenda-poster');
        if (typeof event.image === 'string' && /^(?:https?:\/\/|assets\/images\/)/i.test(event.image)) {
            const img = element('img');
            img.src = event.image;
            img.alt = '';
            img.loading = 'lazy';
            img.addEventListener('error', () => { img.remove(); poster.append(element('span', 'home-agenda-placeholder', 'Cité de l’amour')); });
            poster.append(img);
        } else {
            poster.append(element('span', 'home-agenda-placeholder', 'Cité de l’amour'));
        }
        const body = element('div', 'home-agenda-content');
        const when = element('time', 'home-agenda-when', [fullDate.format(date), formatTime(event.time)].filter(Boolean).join(' · '));
        when.dateTime = event.date;
        body.append(when, element('h3', '', event.name));
        if (url) body.append(element('span', 'home-agenda-action', 'Voir l’événement →'));
        card.append(poster, body);
        item.append(card);
        list.append(item);
    }
    list.hidden = upcoming.length === 0;
    empty.hidden = upcoming.length > 0;
    setupCarousel(section, list);
}
