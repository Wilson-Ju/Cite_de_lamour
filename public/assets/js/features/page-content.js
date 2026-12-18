import { mark, applyHomeChanges } from './home-content.js';
import {objectKey, markBlocks} from './visual-layout.js';

function hasText(element) {
    return Array.from(element.childNodes).some(node => node.nodeType === 3 && /\S/.test(node.textContent));
}

export function markPageObjects(doc) {
    const candidates = [...doc.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,dt,dd,address,blockquote,figcaption,legend,label,a,button,img,span,div,strong,b,em,small,time,summary,td,th')];
    // Compute these before adding wrappers so edits to mixed inline text retain stable identifiers.
    const keys = new Map(candidates.map(element => [element, objectKey(element)]));
    for (const element of candidates) {
        if (element.matches('[aria-hidden="true"]') || element.closest('noscript, [aria-live], [role="status"], [role="alert"], select, option, [data-carousel-controls]')) continue;
        const key = keys.get(element);
        if (element.matches('img')) { mark(element, key, 'image'); continue; }
        const text = hasText(element);
        const lines = element.querySelector(':scope > br') !== null;
        if (element.matches('a')) {
            mark(element, key, text ? (lines ? 'link-lines' : 'link') : 'url');
            continue;
        }
        if (!text) continue;
        const enclosingLink = element.closest('a');
        if (element.matches('h1,h2,h3,h4,h5,h6') && enclosingLink && !hasText(enclosingLink)) {
            mark(element, key, lines ? 'link-lines' : 'link');
            continue;
        }
        // Mixed text around a link or emphasized phrase remains individually editable.
        const directNodes = [...element.childNodes].filter(node => node.nodeType === 3 && /\S/.test(node.textContent));
        if (!lines && directNodes.length > 1 && !element.matches('button,label') && element.children.length > 0) {
            directNodes.forEach((node, index) => {
                const wrapper = doc.createElement('span');
                if (/^\s/.test(node.textContent)) wrapper.dataset.homeLeading = 'true';
                if (/\s$/.test(node.textContent)) wrapper.dataset.homeTrailing = 'true';
                node.replaceWith(wrapper);
                wrapper.append(node);
                mark(wrapper, `${key}.${index}`);
            });
        } else {
            mark(element, key, lines ? 'lines' : 'text');
        }
    }
    markBlocks(doc);
}

async function loadPageContent() {
    const filename = decodeURIComponent(location.pathname.split('/').pop() || '');
    if (!/^[a-z0-9_-]+\.html$/.test(filename) || filename === 'index.html') return;
    markPageObjects(document);
    try {
        const response = await fetch(`data/pages/${filename.slice(0, -5)}.json`, {cache:'no-store'});
        if (response.ok) applyHomeChanges(document, await response.json());
    } catch (error) {
        console.error('Contenu de la page indisponible.', error);
    }
    document.documentElement.dataset.homeEditorReady = 'true';
    document.dispatchEvent(new Event('home-editor-ready'));
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', loadPageContent, {once:true});
else loadPageContent();
