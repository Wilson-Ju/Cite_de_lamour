import { readHomeObject, applyHomeChanges, applyHomeObjectChange } from '../features/home-content.js';
import { visualStyles } from '../features/visual-layout.js';

const frame = document.getElementById('editor-frame');
const form = document.getElementById('editor-form');
const selection = document.getElementById('editor-selection');
const instructions = document.getElementById('editor-instructions');
const eventLink = document.getElementById('editor-event-link');
const message = document.getElementById('editor-message');
const count = document.getElementById('editor-count');
const publish = document.getElementById('editor-publish');
const discard = document.getElementById('editor-discard');
const imagePreview = document.getElementById('editor-image-preview');
const imageInput = document.getElementById('editor-image');
const preview = document.getElementById('editor-preview');
const endpoint = new URL(frame.dataset.endpoint, document.baseURI);
endpoint.searchParams.set('api', '1');
const interactButton = document.getElementById('editor-interact');
const menuButton = document.getElementById('editor-menu');
const hierarchy = document.getElementById('editor-hierarchy');
const structure = document.getElementById('editor-structure');
const deleteButton = document.getElementById('editor-delete');
const addButton = document.getElementById('editor-add-section');
const sectionForm = document.getElementById('editor-section-form');
const cancelPreview = document.getElementById('editor-cancel-preview');
const csrf = form.elements.csrf.value;
let changes = {};
let active = null;
let readyDocument = null;
let loaded = false;
let busy = false;
let dirty = false;
let interacting = false;
let temporaryImage = null;
let initialStyles = {};
let addedKey = '';
let sectionAnchor = null;
let previewSnapshot = null;
let previewValues = {};
let previewStyles = {};

function showMessage(text, error = false) {
    message.textContent = text;
    message.hidden = !text;
    message.classList.toggle('is-error', error);
    message.setAttribute('role', error ? 'alert' : 'status');
}

function refreshToolbar() {
    const total = Object.keys(changes).length;
    count.textContent = loaded ? (total ? `${total} objet${total > 1 ? 's' : ''} en brouillon` : 'Aucun brouillon') + (dirty ? ' · Aperçu non enregistré' : '') : 'Chargement…';
    publish.disabled = busy || !loaded || total === 0 || dirty;
    discard.disabled = busy || !loaded || total === 0;
    form.inert = busy;
    cancelPreview.hidden = !dirty;
    cancelPreview.disabled = busy;
    document.getElementById('editor-save').disabled = busy || !active || !loaded;
    addButton.disabled = busy || !loaded || !readyDocument;
    deleteButton.disabled = busy || !active || !loaded;
}

async function request(body = null) {
    const response = await fetch(endpoint, body ? {method: 'POST', body, cache: 'no-store'} : {cache: 'no-store'});
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.changes) throw new Error(data.error || 'Impossible de charger le brouillon. Vérifiez votre connexion à l’administration.');
    addedKey = data.selected || '';
    return data.changes;
}

function clearImagePreview() {
    if (temporaryImage) URL.revokeObjectURL(temporaryImage);
    temporaryImage = null;
    imageInput.value = '';
}

const styleControls = {
    fontFamily:'font_family', fontSize:'font_size', fontWeight:'font_weight', fontStyle:'font_style',
    decoration:'text_decoration', highlight:'highlight', align:'text_align', height:'height', heightMode:'height_mode', padding:'padding',
    color:'text_color', backgroundColor:'background_color',
};

const colorPickers = [...form.querySelectorAll('[data-color-field]')];

function syncColorPickers(element) {
    const computed = element.ownerDocument.defaultView.getComputedStyle(element);
    for (const picker of colorPickers) {
        const field = form.elements[picker.dataset.colorField];
        if (!field.validity.valid) continue;
        const property = picker.dataset.colorField === 'text_color' ? 'color' : 'backgroundColor';
        const channels = computed[property].match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        picker.value = field.value || (channels ? '#' + channels.slice(1).map(value => Number(value).toString(16).padStart(2, '0')).join('') : '#ffffff');
    }
}

function setStyleControls(element) {
    const styles = visualStyles(element);
    for (const [key, name] of Object.entries(styleControls)) form.elements[name].value = styles[key] ?? '';
    const match = typeof styles.width === 'string' ? styles.width.match(/^(\d+)(%|px)$/) : null;
    form.elements.width_unit.value = match?.[2] || '%';
    form.elements.width_value.max = form.elements.width_unit.value === '%' ? '100' : '2400';
    form.elements.width_value.value = match?.[1] || '';
    const currentSize = Math.round(parseFloat(element.ownerDocument.defaultView.getComputedStyle(element).fontSize));
    form.elements.font_size.placeholder = Number.isFinite(currentSize) ? `${currentSize} (actuel)` : 'Par défaut';
    syncColorPickers(element);
    initialStyles = readStyles();
}

function readStyles() {
    const styles = {};
    for (const [key, name] of Object.entries(styleControls)) {
        const value = form.elements[name].value;
        styles[key] = value === '' ? null : ['fontSize','height','padding'].includes(key) ? Number(value) : value;
    }
    styles.width = form.elements.width_value.value === '' ? null : form.elements.width_value.value + form.elements.width_unit.value;
    return styles;
}

function readContentFields(kind) {
    if (kind === 'image') return {alt: form.elements.alt.value, image: temporaryImage || previewSnapshot?.values.image || ''};
    const values = {};
    if (kind !== 'block' && kind !== 'url') values.text = form.elements.text.value;
    if (['link', 'link-lines', 'url'].includes(kind)) values.href = form.elements.href.value;
    return values;
}

function isEditableTextNode(node, element) {
    return node.nodeType === 3 || node.nodeName === 'BR' || node.dataset?.visualHighlightOwner === element.dataset.homeEdit;
}

function capturePreview(element, value) {
    const kind = element.dataset.homeKind;
    const textKind = !['image', 'url', 'block'].includes(kind);
    const attributes = ['style', 'data-home-base-style', 'data-home-overrides', 'src', 'alt'];
    const anchor = ['link', 'link-lines', 'url'].includes(kind) ? element.closest('a') : null;
    previewSnapshot = {
        element, kind, anchor, href: anchor?.getAttribute('href') ?? null, textTouched: false,
        attributes: Object.fromEntries(attributes.map(name => [name, element.getAttribute(name)])),
        values: kind === 'image' ? {image: value.image || '', alt: form.elements.alt.value} : readContentFields(kind),
        children: textKind ? [...element.childNodes].map(node => kind === 'headline' || isEditableTextNode(node, element)
            ? {copy: node.cloneNode(true)} : {node}) : null,
    };
    previewValues = {...previewSnapshot.values};
    previewStyles = {...initialStyles};
}

function setOriginalAttribute(element, name, value) {
    if (value === null) element.removeAttribute(name);
    else element.setAttribute(name, value);
}

function restorePreview() {
    if (!previewSnapshot || !dirty) return;
    const {element, kind, children, attributes, anchor, href, values} = previewSnapshot;
    if (element.isConnected && element.ownerDocument === readyDocument) {
        if (children && previewSnapshot.textTouched) {
            if (kind === 'headline') {
                element.replaceChildren(...children.map(child => child.copy.cloneNode(true)));
            } else {
                for (const node of [...element.childNodes]) {
                    if (isEditableTextNode(node, element)) node.remove();
                }
                children.forEach((child, index) => {
                    if (!child.copy) return;
                    const next = children.slice(index + 1).find(entry => entry.node?.parentNode === element)?.node || null;
                    element.insertBefore(child.copy.cloneNode(true), next);
                });
            }
        }
        for (const [name, value] of Object.entries(attributes)) setOriginalAttribute(element, name, value);
        if (anchor) setOriginalAttribute(anchor, 'href', href);
    }
    previewValues = {...values};
    previewStyles = {...initialStyles};
    previewSnapshot.textTouched = false;
    dirty = false;
    clearImagePreview();
    refreshToolbar();
}

function updateLivePreview() {
    if (busy || !active || !previewSnapshot || previewSnapshot.element !== active || form.hidden) return;
    const kind = active.dataset.homeKind;
    const values = readContentFields(kind);
    const styles = readStyles();
    const change = {};
    for (const [key, value] of Object.entries(values)) {
        if (value !== previewValues[key]) change[key] = value;
    }
    const styleChanges = {};
    for (const [key, value] of Object.entries(styles)) {
        const control = key === 'width' ? form.elements.width_value : form.elements[styleControls[key]];
        if (value !== previewStyles[key] && control.validity.valid) styleChanges[key] = value;
    }
    if (Object.keys(styleChanges).length) change.style = styleChanges;
    if (Object.keys(change).length) {
        if (Object.hasOwn(change, 'text') || Object.hasOwn(styleChanges, 'highlight')) previewSnapshot.textTouched = true;
        applyHomeObjectChange(active, change);
        previewValues = {...values};
        Object.assign(previewStyles, styleChanges);
    }
    if (kind === 'image') imagePreview.src = active.src;
    const hasEdits = Object.entries(values).some(([key, value]) => value !== previewSnapshot.values[key]) ||
        Object.entries(styles).some(([key, value]) => value !== initialStyles[key]);
    if (!hasEdits && dirty) restorePreview();
    dirty = hasEdits;
    refreshToolbar();
}

function objectLabel(element) {
    const names = {SECTION:'Section', MAIN:'Contenu principal', HEADER:'En-tête', FOOTER:'Pied de page', NAV:'Navigation', FORM:'Formulaire', DIV:'Bloc', IMG:'Image', A:'Lien', BUTTON:'Bouton', UL:'Liste', LI:'Élément de liste', P:'Paragraphe', H1:'Grand titre', H2:'Titre', H3:'Sous-titre'};
    const name = names[element.tagName] || element.tagName.toLowerCase();
    const detail = element.matches('img') ? element.alt : element.matches('section,article,main,div') ? element.querySelector('h1,h2,h3')?.textContent || '' : (readHomeObject(element).text || '');
    return detail ? `${name} · ${detail.trim().replace(/\s+/g,' ').slice(0, 45)}` : name;
}

function updateHierarchy(element) {
    hierarchy.replaceChildren();
    const addOption = (object, prefix) => {
        const option = document.createElement('option');
        option.value = object.dataset.homeEdit;
        option.textContent = `${prefix} ${objectLabel(object)}`;
        hierarchy.append(option);
    };
    addOption(element, 'Sélection —');
    for (let parent = element.parentElement; parent; parent = parent.parentElement) {
        if (parent.dataset.homeEdit) addOption(parent, '↑ Parent —');
    }
    for (const child of element.querySelectorAll('[data-home-edit]')) {
        if (child.parentElement.closest('[data-home-edit]') === element) addOption(child, '↓ Enfant —');
    }
    hierarchy.value = element.dataset.homeEdit;
    structure.hidden = false;
    deleteButton.textContent = element.dataset.homeKind === 'block' ? 'Supprimer ce bloc et son contenu' : 'Supprimer cet objet';
}

function selectObject(element, force = false) {
    if (busy || !loaded || (!force && element === active)) return;
    if (!force && dirty && element !== active) {
        if (!window.confirm('Ignorer les modifications non enregistrées de cet objet ?')) return;
        restorePreview();
    }
    active?.removeAttribute('data-editor-selected');
    active = element;
    active.setAttribute('data-editor-selected', 'true');
    sectionForm.hidden = true;
    const kind = element.dataset.homeKind;
    const value = readHomeObject(element);
    const hasLink = ['link', 'link-lines', 'url'].includes(kind);
    const section = element.closest('section')?.querySelector('h2')?.textContent || (element.closest('footer') ? 'Pied de page' : element.closest('.dropdown-menu, header') ? 'Navigation' : frame.dataset.label);
    const labels = {image: 'Image', headline: 'Grand titre', link: 'Bouton ou lien', 'link-lines': 'Lien', url: 'Lien', lines: 'Texte', text: 'Texte', block:'Bloc'};
    selection.textContent = `${labels[kind] || 'Objet'} · ${section}`;
    instructions.hidden = true;
    eventLink.hidden = true;
    form.hidden = false;
    document.getElementById('editor-text-field').hidden = ['image','url','block'].includes(kind);
    document.getElementById('editor-link-field').hidden = !hasLink;
    document.getElementById('editor-image-field').hidden = kind !== 'image';
    form.elements.text.value = value.text || '';
    form.elements.href.value = value.href || '';
    form.elements.alt.value = value.alt || '';
    clearImagePreview();
    if (kind === 'image') imagePreview.src = element.src;
    document.getElementById('editor-typography').hidden = ['image','url','block'].includes(kind);
    document.getElementById('editor-text-color-field').hidden = kind === 'image';
    document.getElementById('editor-dimensions').open = kind === 'block' || kind === 'image';
    setStyleControls(element);
    capturePreview(element, value);
    updateHierarchy(element);
    dirty = false;
    refreshToolbar();
}

function clearSelection() {
    restorePreview();
    active?.removeAttribute('data-editor-selected');
    active = null;
    previewSnapshot = null;
    selection.textContent = 'Sélectionner un objet';
    instructions.hidden = false;
    instructions.textContent = 'Cliquez sur un texte, une image ou un bouton dans la page.';
    eventLink.hidden = true;
    structure.hidden = true;
    sectionForm.hidden = true;
    form.hidden = true;
    dirty = false;
    clearImagePreview();
}

function selectEvent(card) {
    if (busy || !loaded || (dirty && !window.confirm('Ignorer les modifications non enregistrées de cet objet ?'))) return;
    clearSelection();
    active = card;
    card.setAttribute('data-editor-selected', 'true');
    selection.textContent = card.querySelector('h3')?.textContent || 'Événement';
    instructions.textContent = 'L’affiche, la date, l’heure et le contenu de sa page sont gérés dans l’agenda.';
    eventLink.querySelector('a').href = `pages.php?file=data%2Fevents.json&event=${encodeURIComponent(card.dataset.homeRecord)}`;
    eventLink.hidden = false;
    updateHierarchy(card);
    refreshToolbar();
}

function connectPreview() {
    const doc = frame.contentDocument;
    if (!doc || doc === readyDocument || doc.documentElement?.dataset.homeEditorReady !== 'true' || !loaded) return;
    readyDocument = doc;
    clearSelection();
    applyHomeChanges(doc, changes);
    menuButton.hidden = !doc.getElementById('dropdownMenu');
    menuButton.textContent = 'Ouvrir le menu du site';
    const style = doc.createElement('style');
    style.textContent = `
        html:not(.editor-interacting) [data-home-edit] { cursor: pointer !important; }
        html:not(.editor-interacting) [data-home-edit]:hover:not(:has([data-home-edit]:hover)) { outline: 2px dashed #2382ee !important; outline-offset: 2px; }
        [data-editor-selected] { outline: 3px solid #2382ee !important; outline-offset: 3px; }
        [data-home-edit]:focus-visible { outline: 3px solid #2382ee !important; }
        .editor-hero-image-button { position: absolute; top: 1rem; right: 1rem; z-index: 5; padding: .55rem .8rem; border: 1px solid #2382ee; border-radius: .35rem; background: #fff; color: #16487a; font: 600 14px system-ui, sans-serif; cursor: pointer; }
    `;
    doc.head.append(style);
    doc.documentElement.classList.toggle('editor-interacting', interacting);
    doc.addEventListener('submit', event => { event.preventDefault(); event.stopImmediatePropagation(); }, true);
    const hero = doc.querySelector('.home-welcome');
    if (hero?.querySelector('#heroSection')) {
        const imageButton = doc.createElement('button');
        imageButton.type = 'button';
        imageButton.className = 'editor-hero-image-button';
        imageButton.textContent = 'Modifier l’image';
        imageButton.addEventListener('click', () => selectObject(doc.getElementById('heroSection')));
        hero.append(imageButton);
    }
    doc.querySelectorAll('[data-home-edit]').forEach(element => {
        if (!element.matches('a, button') && element.dataset.homeKind !== 'block') element.tabIndex = 0;
    });
    function pick(event) {
        if (interacting) {
            const link = event.target.closest?.('a');
            if (link && !link.getAttribute('href')?.startsWith('#')) {
                event.preventDefault();
                event.stopImmediatePropagation();
            }
            return;
        }
        const control = event.target.closest?.('button');
        if (control && !control.dataset.homeEdit) return;
        const card = event.target.closest?.('.home-agenda-item[data-home-record]');
        if (card) {
            event.preventDefault();
            event.stopImmediatePropagation();
            selectEvent(card);
            return;
        }
        const element = event.target.closest?.('[data-home-edit]');
        if (element) {
            event.preventDefault();
            event.stopImmediatePropagation();
            selectObject(element);
        } else if (event.target.closest?.('a')) {
            event.preventDefault();
            event.stopImmediatePropagation();
        } else if (event.target.closest?.('.home-welcome') && !event.target.closest('button')) {
            selectObject(doc.getElementById('heroSection'));
        }
    }
    doc.addEventListener('click', pick, true);
    doc.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
            if (event.target.closest?.('[data-home-edit], .home-agenda-item[data-home-record]')) pick(event);
        }
    }, true);
    if (frame.dataset.section) doc.getElementById(frame.dataset.section)?.scrollIntoView({block:'start', behavior:'instant'});
    preview.setAttribute('aria-busy', 'false');
    refreshToolbar();
}

frame.addEventListener('load', connectPreview);
const previewTimer = window.setInterval(connectPreview, 250);
window.addEventListener('pagehide', () => { window.clearInterval(previewTimer); clearImagePreview(); });

function handleFormInput(event) {
    if (event.target === imageInput) return;
    if (event.target.dataset.colorField) form.elements[event.target.dataset.colorField].value = event.target.value;
    form.elements.width_value.max = form.elements.width_unit.value === '%' ? '100' : '2400';
    updateLivePreview();
    if (active) syncColorPickers(active);
}
form.addEventListener('input', handleFormInput);
form.addEventListener('change', handleFormInput);
imageInput.addEventListener('change', () => {
    const previous = temporaryImage;
    temporaryImage = imageInput.files[0] ? URL.createObjectURL(imageInput.files[0]) : null;
    updateLivePreview();
    if (previous) URL.revokeObjectURL(previous);
});
cancelPreview.addEventListener('click', () => {
    restorePreview();
    if (active) selectObject(active, true);
    showMessage('Aperçu annulé.');
});

async function run(action, fields = {}) {
    if (busy) return false;
    busy = true;
    refreshToolbar();
    showMessage('');
    try {
        const body = new FormData();
        body.set('csrf', csrf);
        body.set('action', action);
        for (const [name, value] of Object.entries(fields)) body.set(name, value);
        changes = await request(body);
        return true;
    } catch (error) {
        showMessage(error.message, true);
        return false;
    } finally {
        busy = false;
        refreshToolbar();
    }
}

form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!active) return;
    const kind = active.dataset.homeKind;
    const fields = {key: active.dataset.homeEdit, kind};
    const edits = Object.fromEntries(Object.entries(readStyles()).filter(([key,value]) => value !== initialStyles[key]));
    if (Object.keys(edits).length) fields.styles = JSON.stringify(edits);
    if (kind === 'image') {
        fields.alt = form.elements.alt.value;
        if (imageInput.files[0]) fields.image = imageInput.files[0];
    } else {
        fields.text = form.elements.text.value;
        fields.href = form.elements.href.value;
    }
    if (await run('save', fields)) {
        applyHomeChanges(readyDocument, {[fields.key]: changes[fields.key]});
        dirty = false;
        selectObject(active, true);
        showMessage('Brouillon enregistré.');
    }
});

hierarchy.addEventListener('change', () => {
    const selected = [...readyDocument.querySelectorAll('[data-home-edit]')].find(element => element.dataset.homeEdit === hierarchy.value);
    if (selected) selectObject(selected);
    if (active) hierarchy.value = active.dataset.homeEdit;
});

deleteButton.addEventListener('click', async () => {
    if (!active || !window.confirm('Supprimer la sélection et tout son contenu de la page ?')) return;
    const key = active.dataset.homeEdit;
    const descendants = [...active.querySelectorAll('[data-home-edit]')].map(element => element.dataset.homeEdit);
    if (await run('delete-object', {key, descendants:JSON.stringify(descendants)})) {
        applyHomeChanges(readyDocument, {[key]: changes[key]});
        clearSelection();
        showMessage('Suppression enregistrée dans le brouillon.');
    }
});

function sectionForSelection(element) {
    if (!element || element.closest('header,footer,.dropdown-menu')) return null;
    const section = element.closest('section') || element.closest('article');
    if (section?.dataset.homeEdit) return section;
    let candidate = element;
    while (candidate.parentElement && !candidate.parentElement.matches('main,body')) candidate = candidate.parentElement;
    return candidate.dataset.homeEdit && !candidate.matches('main') ? candidate : null;
}

addButton.addEventListener('click', () => {
    if (!readyDocument || busy) return;
    if (dirty && !window.confirm('Ignorer les modifications non enregistrées de cet objet ?')) return;
    restorePreview();
    sectionAnchor = sectionForSelection(active);
    dirty = false;
    form.hidden = true;
    structure.hidden = true;
    eventLink.hidden = true;
    instructions.hidden = true;
    sectionForm.hidden = false;
    for (const option of sectionForm.elements.position.options) option.disabled = option.value !== 'end' && !sectionAnchor;
    sectionForm.elements.position.value = sectionAnchor ? 'after' : 'end';
});

document.getElementById('editor-cancel-section').addEventListener('click', () => {
    sectionForm.hidden = true;
    if (active?.matches('.home-agenda-item[data-home-record]')) selectEvent(active);
    else if (active) selectObject(active, true);
    else clearSelection();
});

sectionForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (await run('add-section', {
        template: sectionForm.elements.template.value,
        position: sectionForm.elements.position.value,
        anchor: sectionAnchor?.dataset.homeEdit || '',
    })) {
        applyHomeChanges(readyDocument, changes);
        const section = [...readyDocument.querySelectorAll('[data-home-edit]')].find(element => element.dataset.homeEdit === addedKey);
        if (section) { selectObject(section, true); section.scrollIntoView({block:'center',behavior:'instant'}); }
        showMessage('Nouvelle section ajoutée au brouillon.');
    }
});

function reloadPreview() {
    clearSelection();
    readyDocument = null;
    refreshToolbar();
    preview.setAttribute('aria-busy', 'true');
    const url = new URL(`../${frame.dataset.page}`, document.baseURI);
    url.searchParams.set('apercu', Date.now());
    frame.src = url.href;
}

publish.addEventListener('click', async () => {
    if (dirty) { showMessage('Enregistrez d’abord l’objet sélectionné.', true); return; }
    if (await run('publish')) { reloadPreview(); showMessage(frame.dataset.page === 'index.html' ? 'Page d’accueil publiée.' : 'Page publiée.'); }
});
discard.addEventListener('click', async () => {
    if (!window.confirm('Annuler toutes les modifications du brouillon ?')) return;
    if (await run('discard')) { reloadPreview(); showMessage('Brouillon annulé.'); }
});
document.querySelectorAll('[data-device]').forEach(button => button.addEventListener('click', () => {
    document.querySelectorAll('[data-device]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    document.getElementById('editor-preview').classList.toggle('is-mobile', button.dataset.device === 'mobile');
}));
interactButton.addEventListener('click', () => {
    interacting = !interacting;
    interactButton.setAttribute('aria-pressed', String(interacting));
    interactButton.textContent = interacting ? 'Revenir à la sélection' : 'Interagir';
    readyDocument?.documentElement.classList.toggle('editor-interacting', interacting);
});
menuButton.addEventListener('click', event => {
    if (!readyDocument) return;
    const menu = readyDocument.getElementById('dropdownMenu');
    if (!menu) return;
    const open = menu.classList.toggle('active');
    readyDocument.body.classList.toggle('menu-open', open);
    event.currentTarget.textContent = open ? 'Fermer le menu du site' : 'Ouvrir le menu du site';
});
window.addEventListener('beforeunload', event => {
    if (dirty) { event.preventDefault(); event.returnValue = ''; }
});

try {
    changes = await request();
    loaded = true;
    connectPreview();
} catch (error) {
    showMessage(error.message, true);
}
refreshToolbar();
