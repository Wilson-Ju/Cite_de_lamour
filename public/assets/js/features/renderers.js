import { state } from '../core/state.js';
import { updateCarouselPosition, updateCarouselButtons } from './carousels.js';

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

// Render Departments Grid
export function renderDepartments() {
    const grid = document.getElementById('departmentsGrid');
    if (!grid) return;

    // Ensure all departments are displayed
    if (state.departmentsData.length === 0) {
        grid.innerHTML = '<p>Aucun département disponible</p>';
        return;
    }

    console.log('=== RENDU DES DÉPARTEMENTS ===');
    console.log('Nombre de départements:', state.departmentsData.length);
    console.log('Données des départements:', state.departmentsData);
    
    grid.innerHTML = state.departmentsData.map(dept => {
        // Si le département a une URL, créer un lien, sinon utiliser l'ancienne méthode
        const url = dept.url || '#';
        const fallbackImage = 'assets/images/departementacceuil.jpeg';
        const imageUrl = typeof dept.image === 'string' && dept.image.trim()
            ? dept.image.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
            : fallbackImage;
        
        console.log(`Rendu département "${dept.name}" avec image: ${imageUrl}`);
        
        if (url && url !== '#') {
            return `
                <a href="${url}" class="dept-card-link">
                    <div class="dept-card">
                        <img src="${imageUrl}" alt="" class="dept-image" loading="lazy" decoding="async" onerror="this.onerror=null; this.src='${fallbackImage}'">
                        <div class="dept-name">${dept.name}</div>
                    </div>
                </a>
            `;
        } else {
            return `
                <div class="dept-card" onclick="showDepartmentDetail(${dept.id})">
                    <img src="${imageUrl}" alt="" class="dept-image" loading="lazy" decoding="async" onerror="this.onerror=null; this.src='${fallbackImage}'">
                    <div class="dept-name">${dept.name}</div>
                </div>
            `;
        }
    }).join('');

    
    // Initialize carousel for departments on mobile
    if (window.innerWidth < 769) {
        state.currentDeptsIndex = 0;
        setTimeout(() => {
            updateCarouselPosition('departments');
            updateCarouselButtons('departments');
        }, 100);
    }
    
    // Update on window resize
    let resizeTimeout;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            if (window.innerWidth < 769) {
                updateCarouselButtons('departments');
            } else {
                const prevBtn = document.getElementById('departmentsPrev');
                const nextBtn = document.getElementById('departmentsNext');
                if (prevBtn) prevBtn.style.display = 'none';
                if (nextBtn) nextBtn.style.display = 'none';
            }
        }, 250);
    });
}

// Show department detail (can be expanded to modal)
export function showDepartmentDetail(deptId) {
    const dept = state.departmentsData.find(d => d.id === deptId);
    if (dept) {
        alert(`Département: ${dept.name}\n\n${dept.description}`);
        // You can implement a modal here
    }
}


// Compatibility for cards generated with an inline click handler.
window.showDepartmentDetail = showDepartmentDetail;
