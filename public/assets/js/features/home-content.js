import {mark, markBlocks, insertSections, applyObjectStyle, clearObjectHighlight} from './visual-layout.js';
export {mark};

export function markHomeObjects(doc, state) {
    const one = (selector, key, kind) => mark(doc.querySelector(selector), key, kind);
    const fields = [
        ['.header .logo-image', 'header.logo', 'image'],
        ['.nav-link:nth-child(1)', 'header.start', 'link'],
        ['.nav-link:nth-child(2)', 'header.join', 'link'],
        ['#menuToggle', 'header.menu', 'text'],
        ['.dropdown-menu-title', 'menu.title'],
        ['#home-title', 'welcome.title', 'headline'],
        ['.home-welcome-description', 'welcome.description'],
        ['.home-action-primary', 'welcome.visit', 'link'],
        ['.home-action-outline', 'welcome.discover', 'link'],
        ['#heroSection', 'welcome.image', 'image'],
        ['#home-paths-title', 'paths.title'],
        ['#home-visit-title', 'visit.title'],
        ['.home-visit address', 'visit.address', 'lines'],
        ['.home-directions', 'visit.directions', 'link'],
        ['#home-vision-title', 'vision.title'],
        ['.home-vision p', 'vision.description'],
        ['.home-vision a', 'vision.action', 'link'],
        ['.home-vision img', 'vision.image', 'image'],
        ['#agenda-title', 'agenda.title'],
        ['.home-agenda-intro p', 'agenda.description'],
        ['.home-agenda-empty h3', 'agenda.empty'],
        ['.home-agenda-empty a', 'agenda.programs', 'link'],
        ['#programs .section-title', 'programs.title'],
        ['#departements .section-title', 'departments.title'],
        ['.home-departments-description', 'departments.description'],
        ['.footer-logo img', 'footer.logo', 'image'],
        ['.footer-title', 'footer.title'],
        ['.footer-section-title', 'footer.connect'],
        ['.footer-address a', 'footer.address', 'link-lines'],
        ['.footer-slogan', 'footer.slogan'],
        ['.footer-copyright', 'footer.copyright'],
    ];
    for (const [selector, key, kind] of fields) one(selector, key, kind);
    doc.querySelectorAll('.home-path').forEach((card, index) => {
        const key = `paths.${['visit', 'faith', 'online'][index] || index}`;
        mark(card.querySelector('img'), `${key}.image`, 'image');
        mark(card.querySelector('h3'), `${key}.title`);
        mark(card.querySelector('p'), `${key}.description`);
        mark(card.querySelector('.home-path-action'), `${key}.action`, 'link');
    });
    doc.querySelectorAll('.home-schedule > div').forEach((item, index) => {
        mark(item.querySelector('dt'), `visit.schedule.${index}.name`);
        mark(item.querySelector('dd'), `visit.schedule.${index}.time`);
    });
    for (const [selector, prefix, heading] of [
        ['.dropdown-menu-section', 'menu', 'h4'], ['.footer-column', 'footer', 'h3'],
    ]) {
        doc.querySelectorAll(selector).forEach((section, index) => {
            mark(section.querySelector(heading), `${prefix}.section.${index}.title`);
            section.querySelectorAll('a').forEach((link, position) => mark(link, `${prefix}.section.${index}.link.${position}`, 'link'));
        });
    }
    for (const [selector, prefix, kind] of [
        ['.dropdown-menu-footer-links a', 'menu.legal', 'link'],
        ['.dropdown-menu-social a', 'menu.social', 'url'],
        ['.footer-social a', 'footer.social', 'url'],
    ]) doc.querySelectorAll(selector).forEach((link, index) => mark(link, `${prefix}.${index}`, kind));

    doc.querySelectorAll('.program-item').forEach((card, index) => {
        const id = state.programsData[index]?.id;
        if (id == null) return;
        mark(card, `program.${id}.block`, 'block');
        mark(card.querySelector('.program-image'), `program.${id}.image`, 'image');
        for (const field of ['name', 'day', 'time']) mark(card.querySelector(`.program-${field}`), `program.${id}.${field}`);
    });
    doc.querySelectorAll('.dept-card').forEach((card, index) => {
        const id = state.departmentsData[index]?.id;
        if (id == null) return;
        mark(card.closest('a') || card, `dept.${id}.block`, 'block');
        mark(card.querySelector('.dept-name'), `dept.${id}.name`, card.closest('a') ? 'link' : 'text');
        mark(card.querySelector('.dept-description'), `dept.${id}.description`);
        mark(card.querySelector('.dept-action'), `dept.${id}.action`);
        mark(card.querySelector('img'), `dept.${id}.image`, 'image');
    });
    doc.querySelectorAll('.home-agenda-item[data-home-record]').forEach(card => mark(card, `event.${card.dataset.homeRecord}.block`, 'block'));
    markBlocks(doc);
}

function directText(element) {
    return Array.from(element.childNodes, node => node.nodeType === 3 || node.dataset?.visualHighlightOwner === element.dataset.homeEdit
        ? node.textContent.replace(/\s+/g, ' ') : node.nodeName === 'BR' ? '\n' : '').join('').trim();
}

export function readHomeObject(element) {
    const kind = element.dataset.homeKind;
    const value = {};
    if (kind === 'image') return {image: element.getAttribute('src'), alt: element.getAttribute('alt') || ''};
    if (kind !== 'url' && kind !== 'block') value.text = kind === 'headline' ? Array.from(element.children).map(span => span.textContent).join('\n') : directText(element);
    if (['link', 'link-lines', 'url'].includes(kind)) value.href = element.closest('a')?.getAttribute('href') || '';
    return value;
}

function replaceText(element, text, kind) {
    const doc = element.ownerDocument;
    clearObjectHighlight(element);
    if (kind === 'headline') {
        element.replaceChildren(...text.split('\n').map(line => {
            const span = doc.createElement('span');
            span.textContent = line;
            return span;
        }));
        return;
    }
    const textNodes = Array.from(element.childNodes).filter(node => node.nodeType === 3 || node.nodeName === 'BR');
    const first = textNodes.find(node => node.nodeName === 'BR' || /\S/.test(node.textContent));
    const last = textNodes.findLast(node => node.nodeName === 'BR' || /\S/.test(node.textContent));
    const leading = element.dataset.homeLeading === 'true' || (first?.previousElementSibling && /^\s/.test(first.textContent));
    const trailing = element.dataset.homeTrailing === 'true' || (last?.nextElementSibling && /\s$/.test(last.textContent));
    const marker = doc.createComment('');
    element.insertBefore(marker, first || element.firstChild);
    for (const node of textNodes) node.remove();
    const content = doc.createDocumentFragment();
    if (leading) content.append(doc.createTextNode(' '));
    text.split(kind.includes('lines') ? '\n' : /\r?\n/).forEach((line, index) => {
        if (index) content.append(kind.includes('lines') ? doc.createElement('br') : doc.createTextNode(' '));
        content.append(doc.createTextNode(line));
    });
    if (trailing) content.append(doc.createTextNode(' '));
    marker.replaceWith(content);
}

function validLink(value, base) {
    if (typeof value !== 'string' || /[\u0000-\u0020\u007f\\]/.test(value) || value.startsWith('//')) return false;
    try { return ['http:', 'https:', 'mailto:', 'tel:'].includes(new URL(value, base).protocol); }
    catch { return false; }
}

export function applyHomeObjectChange(element, change) {
    if (!change || typeof change !== 'object') return;
    if (change.deleted === true) { element.remove(); return; }
    const kind = element.dataset.homeKind;
    if (kind === 'image') {
        if (typeof change.image === 'string') element.setAttribute('src', change.image);
        if (typeof change.alt === 'string') element.setAttribute('alt', change.alt);
    } else {
        if (kind !== 'url' && kind !== 'block' && typeof change.text === 'string') replaceText(element, change.text, kind);
        if (['link', 'link-lines', 'url'].includes(kind) && validLink(change.href, element.ownerDocument.baseURI)) {
            element.closest('a')?.setAttribute('href', change.href);
        }
    }
    applyObjectStyle(element, change.style);
}

export function applyHomeChanges(doc, changes) {
    insertSections(doc, changes);
    for (const element of doc.querySelectorAll('[data-home-edit]')) {
        applyHomeObjectChange(element, changes[element.dataset.homeEdit]);
    }
}
