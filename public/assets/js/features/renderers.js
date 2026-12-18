import { state } from '../core/state.js';
import { updateCarouselPosition, updateCarouselButtons } from './carousels.js';
import { setupScrollingCarousel } from './scroll-carousel.js';

// Render Programs Grid
export function renderPrograms() {
    const grid = document.getElementById('programsGrid');
    if (!grid) return;

    if (!state.programsData || state.programsData.length === 0) {
        console.error('No programs data available');
        grid.innerHTML = '<p style="text-align: center; padding: 2rem; color: #666;">Chargement des programmes...</p>';
        return;
    }

    const defaultImage = 'assets/images/photoParDefaut.jpeg';
    grid.replaceChildren();
    for (const program of state.programsData) {
        const card = document.createElement('div');
        card.className = 'program-item';
        const image = document.createElement('img');
        image.className = 'program-image';
        image.alt = typeof program.imageAlt === 'string' ? program.imageAlt : '';
        image.loading = 'lazy';
        image.decoding = 'async';
        image.src = typeof program.image === 'string' && /^(?:assets\/images\/|https?:\/\/)/i.test(program.image) ? program.image : defaultImage;
        image.addEventListener('error', () => { image.src = defaultImage; }, {once:true});
        const content = document.createElement('div');
        content.className = 'program-content';
        const title = document.createElement('h3');
        title.className = 'program-name';
        title.textContent = program.name;
        const details = document.createElement('div');
        details.className = 'program-details';
        for (const [field, icon] of [['day', 'fa-calendar-day'], ['time', 'fa-clock']]) {
            const detail = document.createElement('div');
            detail.className = 'program-detail-item';
            const symbol = document.createElement('i');
            symbol.className = `fas ${icon}`;
            symbol.setAttribute('aria-hidden', 'true');
            const text = document.createElement('span');
            text.className = `program-${field}`;
            text.textContent = program[field];
            detail.append(symbol, text);
            details.append(detail);
        }
        content.append(title, details);
        card.append(image, content);
        grid.append(card);
    }

    console.log(`Rendered ${state.programsData.length} programs`);
    
    // Initialize carousel for programs on mobile
    if (window.innerWidth < 769) {
        state.currentProgramsIndex = 0;
        setTimeout(() => {
            updateCarouselPosition('programs');
            updateCarouselButtons('programs');
        }, 100);
    }
}

// Render the department cards in their horizontal carousel.
export function renderDepartments() {
    const grid = document.getElementById('departmentsGrid');
    if (!grid) return;

    grid.replaceChildren();
    const fallbackImage = 'assets/images/departementacceuil.jpeg';
    for (const dept of state.departmentsData) {
        const url = typeof dept.url === 'string' ? dept.url.trim() : '';
        let destination = '';
        if (url && url !== '#') {
            try {
                if (['http:', 'https:'].includes(new URL(url, document.baseURI).protocol)) destination = url;
            } catch {}
        }
        const wrapper = document.createElement(destination ? 'a' : 'div');
        wrapper.className = 'dept-card-link';
        if (destination) {
            wrapper.href = destination;
        } else {
            wrapper.setAttribute('role', 'button');
            wrapper.tabIndex = 0;
            wrapper.addEventListener('click', () => showDepartmentDetail(dept.id));
            wrapper.addEventListener('keydown', event => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    wrapper.click();
                }
            });
        }

        const card = document.createElement('div');
        card.className = 'dept-card';
        const image = document.createElement('img');
        image.className = 'dept-image';
        image.alt = '';
        image.loading = 'lazy';
        image.decoding = 'async';
        image.src = typeof dept.image === 'string' && /^(?:assets\/images\/|https?:\/\/)/i.test(dept.image) ? dept.image : fallbackImage;
        image.addEventListener('error', () => { image.src = fallbackImage; }, {once: true});

        const content = document.createElement('div');
        content.className = 'dept-content';
        const title = document.createElement('h3');
        title.className = 'dept-name';
        title.textContent = dept.name;
        const description = document.createElement('p');
        description.className = 'dept-description';
        description.textContent = dept.description || '';
        description.hidden = !description.textContent;
        const action = document.createElement('span');
        action.className = 'dept-action';
        action.textContent = 'Découvrir le département';
        content.append(title, description, action);
        card.append(image, content);
        wrapper.append(card);
        grid.append(wrapper);
    }

    if (!grid.children.length) {
        const empty = document.createElement('p');
        empty.textContent = 'Aucun département disponible';
        grid.append(empty);
    }
    setupScrollingCarousel(grid.closest('#departements'), grid);
}

// Department records without a page still present their details.
export function showDepartmentDetail(deptId) {
    const dept = state.departmentsData.find(d => d.id === deptId);
    if (dept) alert(`Département: ${dept.name}\n\n${dept.description}`);
}
