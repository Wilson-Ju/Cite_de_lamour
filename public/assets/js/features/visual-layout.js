export function mark(element, key, kind = 'text') {
    if (!element) return;
    element.dataset.homeEdit = key;
    element.dataset.homeKind = kind;
}

// Keep existing page object identifiers stable, even when their content changes.
export function objectKey(element) {
    const positions = [];
    for (let node = element; node && node !== element.ownerDocument.body; node = node.parentElement) {
        let position = 0;
        for (let sibling = node.previousElementSibling; sibling; sibling = sibling.previousElementSibling) {
            if (sibling.tagName === node.tagName) position++;
        }
        positions.push(`${node.tagName}:${position}`);
    }
    let hash = 14695981039346656037n;
    for (const character of positions.reverse().join('/')) {
        hash = BigInt.asUintN(64, (hash ^ BigInt(character.codePointAt(0))) * 1099511628211n);
    }
    return `page.${element.tagName.toLowerCase()}.${hash.toString(16)}`;
}

export function markBlocks(doc) {
    const containers = doc.querySelectorAll('main,header,footer,section,article,aside,nav,div,ul,ol,li,figure,form,fieldset');
    for (const element of containers) {
        if (element.dataset.homeEdit || element.matches('[aria-hidden="true"]') || element.closest('[aria-live], [role="status"], [role="alert"], [data-carousel-controls]')) continue;
        mark(element, objectKey(element).replace(/^page\./, 'block.'), 'block');
    }
}

const fonts = {
    system: 'system-ui, sans-serif', arial: 'Arial, sans-serif', montserrat: 'Montserrat, sans-serif',
    georgia: 'Georgia, serif', times: '"Times New Roman", serif', verdana: 'Verdana, sans-serif',
    tahoma: 'Tahoma, sans-serif', trebuchet: '"Trebuchet MS", sans-serif', courier: '"Courier New", monospace',
    abril: '"Abril Fatface", Georgia, serif', cal: '"Cal Sans", Arial, sans-serif',
};

function readMap(element, field) {
    try { return JSON.parse(element.dataset[field] || '{}'); }
    catch { return {}; }
}

export function visualStyles(element) {
    return readMap(element, 'homeOverrides');
}

export function clearObjectHighlight(element) {
    for (const wrapper of element.querySelectorAll('[data-visual-highlight-owner]')) {
        if (wrapper.dataset.visualHighlightOwner === element.dataset.homeEdit) wrapper.replaceWith(...wrapper.childNodes);
    }
}

function paintHighlight(element, color) {
    clearObjectHighlight(element);
    if (!color || color === 'transparent') return;
    const targets = element.dataset.homeKind === 'headline' ? [...element.children] : [element];
    for (const target of targets) {
        for (const node of [...target.childNodes]) {
            if (node.nodeType !== 3 || !/\S/.test(node.textContent)) continue;
            const wrapper = element.ownerDocument.createElement('span');
            wrapper.dataset.visualHighlightOwner = element.dataset.homeEdit;
            wrapper.className = 'visual-text-highlight';
            wrapper.style.backgroundColor = color;
            node.replaceWith(wrapper);
            wrapper.append(node);
        }
    }
}

export function applyObjectStyle(element, styles) {
    const base = readMap(element, 'homeBaseStyle');
    const overrides = visualStyles(element);
    const set = (property, value) => {
        if (!(property in base)) {
            base[property] = [element.style.getPropertyValue(property), element.style.getPropertyPriority(property)];
        }
        if (value === null) {
            if (base[property][0]) element.style.setProperty(property, ...base[property]);
            else element.style.removeProperty(property);
        } else {
            element.style.setProperty(property, value, 'important');
        }
    };
    for (const [key, value] of Object.entries(styles || {})) {
        let property;
        let cssValue = value;
        switch (key) {
            case 'fontSize':
                property = 'font-size';
                cssValue = value === null ? null : `${value}px`;
                set('overflow-wrap', value === null ? null : 'anywhere');
                if ('white-space' in base || element.ownerDocument.defaultView.getComputedStyle(element).whiteSpace === 'nowrap') {
                    set('white-space', value === null ? null : 'normal');
                }
                break;
            case 'fontFamily': property = 'font-family'; cssValue = value === null ? null : fonts[value]; break;
            case 'fontWeight': property = 'font-weight'; break;
            case 'fontStyle': property = 'font-style'; break;
            case 'color':
                property = 'color';
                if (element.dataset.homeKind === 'headline') set('--visual-headline-color', value);
                break;
            case 'backgroundColor': {
                property = 'background-color';
                const background = element.ownerDocument.defaultView.getComputedStyle(element).backgroundImage;
                if ('background-image' in base || (background.includes('gradient(') && !background.includes('url('))) {
                    set('background-image', value === null ? null : 'none');
                }
                break;
            }
            case 'decoration': property = 'text-decoration-line'; break;
            case 'highlight':
                if (value === null) delete overrides[key];
                else overrides[key] = value;
                continue;
            case 'height':
            case 'heightMode':
                if (value === null) delete overrides[key];
                else overrides[key] = value;
                continue;
            case 'align': {
                property = 'text-align';
                const computed = element.ownerDocument.defaultView.getComputedStyle(element);
                if ('justify-content' in base || (computed.display.includes('flex') && computed.flexDirection.startsWith('row'))) {
                    const positions = {left:'flex-start',center:'center',right:'flex-end'};
                    set('justify-content', positions[value] || null);
                }
                break;
            }
            case 'width':
                property = 'width';
                set('max-width', value === null ? null : '100%');
                set('box-sizing', value === null ? null : 'border-box');
                break;
            case 'padding': property = 'padding'; cssValue = value === null ? null : `${value}px`; break;
        }
        if (!property || cssValue === undefined) continue;
        set(property, cssValue);
        if (value === null) delete overrides[key];
        else overrides[key] = value;
    }
    if (Object.hasOwn(styles || {}, 'height') || Object.hasOwn(styles || {}, 'heightMode')) {
        const mode = overrides.heightMode || (element.matches('img') ? 'fixed' : 'minimum');
        const height = typeof overrides.height === 'number' ? `${overrides.height}px` : null;
        set('height', mode === 'fixed' ? height : null);
        set('min-height', mode === 'minimum' ? height : height === null ? null : '0px');
        set('max-height', mode === 'fixed' && height !== null ? 'none' : null);
    }
    element.dataset.homeBaseStyle = JSON.stringify(base);
    element.dataset.homeOverrides = JSON.stringify(overrides);
    paintHighlight(element, overrides.highlight);
}

export function insertSections(doc, changes) {
    const byKey = new Map([...doc.querySelectorAll('[data-home-edit]')].map(element => [element.dataset.homeEdit, element]));
    for (const [key, change] of Object.entries(changes)) {
        const addition = change?.section;
        if (!addition || byKey.has(key)) continue;
        const section = doc.createElement('section');
        section.className = 'visual-added-section';
        mark(section, key, 'block');
        const content = doc.createElement('div');
        content.className = 'visual-added-content';
        mark(content, `${key}.content`, 'block');
        const title = doc.createElement('h2');
        title.textContent = 'Nouvelle section';
        mark(title, `${key}.title`);
        const paragraph = doc.createElement('p');
        paragraph.textContent = 'Ajoutez votre texte ici.';
        mark(paragraph, `${key}.text`);
        content.append(title, paragraph);
        if (addition.template.includes('image')) {
            const image = doc.createElement('img');
            image.className = 'visual-added-image';
            image.src = 'assets/images/photoParDefaut.jpeg';
            image.alt = '';
            mark(image, `${key}.image`, 'image');
            content.append(image);
        }
        if (addition.template.includes('button')) {
            const button = doc.createElement('a');
            button.className = 'visual-added-button';
            button.href = '#';
            button.textContent = 'En savoir plus';
            mark(button, `${key}.button`, 'link');
            content.append(button);
        }
        section.append(content);
        const anchor = byKey.get(addition.anchor);
        if (anchor && addition.position === 'before') anchor.before(section);
        else if (anchor && addition.position === 'after') anchor.after(section);
        else {
            const main = doc.querySelector('main');
            if (main && !changes[main.dataset.homeEdit]?.deleted) main.append(section);
            else {
                const boundary = doc.body.querySelector(':scope > footer, :scope > script');
                doc.body.insertBefore(section, boundary);
            }
        }
        for (const element of [section, ...section.querySelectorAll('[data-home-edit]')]) byKey.set(element.dataset.homeEdit, element);
    }
}
