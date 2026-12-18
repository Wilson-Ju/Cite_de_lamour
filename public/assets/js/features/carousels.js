import { state } from '../core/state.js';

// Navigate carousel
export function navigateCarousel(type, direction) {
    if (type === 'events') {
        // Get actual events count (including default if needed)
        const eventsCount = (state.eventsData && state.eventsData.length > 0) ? state.eventsData.length : 1;
        const maxIndex = Math.max(0, eventsCount - state.itemsPerView);
        state.currentEventsIndex = Math.max(0, Math.min(maxIndex, state.currentEventsIndex + direction));
        updateCarouselPosition('events');
    } else if (type === 'departments') {
        const departmentsCount = (state.departmentsData && state.departmentsData.length > 0) ? state.departmentsData.length : 1;
        const maxIndex = Math.max(0, departmentsCount - 1);
        state.currentDeptsIndex = Math.max(0, Math.min(maxIndex, state.currentDeptsIndex + direction));
        updateCarouselPosition('departments');
    } else if (type === 'programs') {
        const programsCount = (state.programsData && state.programsData.length > 0) ? state.programsData.length : 1;
        const maxIndex = Math.max(0, programsCount - 1);
        state.currentProgramsIndex = Math.max(0, Math.min(maxIndex, state.currentProgramsIndex + direction));
        updateCarouselPosition('programs');
    }
}

// Update carousel position
export function updateCarouselPosition(type) {
    if (type === 'events') {
        /* Sur mobile (≤600px), le carousel utilise overflow-x + scrollBy, pas de transform */
        if (window.innerWidth <= 600) {
            updateCarouselButtons(type);
            return;
        }
        const carousel = document.getElementById('eventsCarousel');
        if (!carousel) return;

        const firstCard = carousel.querySelector('.event-card-new');
        const cardWidth = firstCard ? firstCard.offsetWidth : 280;
        const gap = 20; // 1.25rem
        const offset = (cardWidth + gap) * state.currentEventsIndex;
        
        carousel.style.transform = `translateX(-${offset}px)`;

        // Update button states
        updateCarouselButtons(type);
    } else if (type === 'departments') {
        const grid = document.getElementById('departmentsGrid');
        if (!grid) return;
        
        // Sur mobile (< 769px), utiliser le scroll pour centrer l'élément
        if (window.innerWidth < 769) {
            const cards = grid.querySelectorAll('.dept-card, .dept-card-link');
            if (cards.length > 0 && state.currentDeptsIndex < cards.length) {
                const card = cards[state.currentDeptsIndex];
                const cardRect = card.getBoundingClientRect();
                const gridRect = grid.getBoundingClientRect();
                const cardWidth = card.offsetWidth;
                const gap = 24; // 1.5rem = 24px
                const containerWidth = grid.offsetWidth;
                
                // Calculer la position de scroll pour centrer la carte
                const cardLeft = card.offsetLeft;
                const scrollPosition = cardLeft - (containerWidth / 2) + (cardWidth / 2);
                
                grid.scrollTo({
                    left: Math.max(0, scrollPosition),
                    behavior: 'smooth'
                });
            }
        }
        
        // Update button states
        updateCarouselButtons(type);
    } else if (type === 'programs') {
        const grid = document.getElementById('programsGrid');
        if (!grid) return;
        
        // Sur mobile (< 769px), utiliser le scroll pour centrer l'élément
        if (window.innerWidth < 769) {
            const cards = grid.querySelectorAll('.program-item');
            if (cards.length > 0 && state.currentProgramsIndex < cards.length) {
                const card = cards[state.currentProgramsIndex];
                const cardRect = card.getBoundingClientRect();
                const gridRect = grid.getBoundingClientRect();
                const cardWidth = card.offsetWidth;
                const gap = 24; // 1.5rem = 24px
                const containerWidth = grid.offsetWidth;
                
                // Calculer la position de scroll pour centrer la carte
                const cardLeft = card.offsetLeft;
                const scrollPosition = cardLeft - (containerWidth / 2) + (cardWidth / 2);
                
                grid.scrollTo({
                    left: Math.max(0, scrollPosition),
                    behavior: 'smooth'
                });
            }
        }
        
        // Update button states
        updateCarouselButtons(type);
    }
}

// Update carousel button states
export function updateCarouselButtons(type) {
    if (type === 'events') {
        // Get actual events count (including default if needed)
        const eventsCount = (state.eventsData && state.eventsData.length > 0) ? state.eventsData.length : 1;
        
        // Only show buttons if there are 4 or more events
        if (eventsCount < 4) {
            const prevBtn = document.getElementById('eventsPrev');
            const nextBtn = document.getElementById('eventsNext');
            if (prevBtn) prevBtn.style.display = 'none';
            if (nextBtn) nextBtn.style.display = 'none';
            return;
        }

        const currentIndex = state.currentEventsIndex;
        const dataLength = eventsCount;
        const maxIndex = Math.max(0, dataLength - state.itemsPerView);

        const prevBtn = document.getElementById('eventsPrev');
        const nextBtn = document.getElementById('eventsNext');

        if (prevBtn) {
            prevBtn.style.display = 'flex';
            prevBtn.style.opacity = currentIndex === 0 ? '0.5' : '1';
            prevBtn.style.cursor = currentIndex === 0 ? 'not-allowed' : 'pointer';
        }

        if (nextBtn) {
            nextBtn.style.display = 'flex';
            nextBtn.style.opacity = currentIndex >= maxIndex ? '0.5' : '1';
            nextBtn.style.cursor = currentIndex >= maxIndex ? 'not-allowed' : 'pointer';
        }
    } else if (type === 'departments') {
        // Only show buttons on mobile (< 769px)
        if (window.innerWidth >= 769) {
            const prevBtn = document.getElementById('departmentsPrev');
            const nextBtn = document.getElementById('departmentsNext');
            if (prevBtn) prevBtn.style.display = 'none';
            if (nextBtn) nextBtn.style.display = 'none';
            return;
        }
        
        const departmentsCount = (state.departmentsData && state.departmentsData.length > 0) ? state.departmentsData.length : 1;
        
        if (departmentsCount <= 1) {
            const prevBtn = document.getElementById('departmentsPrev');
            const nextBtn = document.getElementById('departmentsNext');
            if (prevBtn) prevBtn.style.display = 'none';
            if (nextBtn) nextBtn.style.display = 'none';
            return;
        }

        const currentIndex = state.currentDeptsIndex;
        const maxIndex = Math.max(0, departmentsCount - 1);

        const prevBtn = document.getElementById('departmentsPrev');
        const nextBtn = document.getElementById('departmentsNext');

        if (prevBtn) {
            prevBtn.style.display = 'flex';
            prevBtn.style.opacity = currentIndex === 0 ? '0.75' : '1';
            prevBtn.style.cursor = currentIndex === 0 ? 'not-allowed' : 'pointer';
            prevBtn.disabled = currentIndex === 0;
            if (currentIndex === 0) {
                prevBtn.style.pointerEvents = 'none';
            } else {
                prevBtn.style.pointerEvents = 'auto';
            }
        }

        if (nextBtn) {
            nextBtn.style.display = 'flex';
            nextBtn.style.opacity = currentIndex >= maxIndex ? '0.75' : '1';
            nextBtn.style.cursor = currentIndex >= maxIndex ? 'not-allowed' : 'pointer';
            nextBtn.disabled = currentIndex >= maxIndex;
            if (currentIndex >= maxIndex) {
                nextBtn.style.pointerEvents = 'none';
            } else {
                nextBtn.style.pointerEvents = 'auto';
            }
        }
    } else if (type === 'programs') {
        // Only show buttons on mobile (< 769px)
        if (window.innerWidth >= 769) {
            const prevBtn = document.getElementById('programsPrev');
            const nextBtn = document.getElementById('programsNext');
            if (prevBtn) prevBtn.style.display = 'none';
            if (nextBtn) nextBtn.style.display = 'none';
            return;
        }
        
        const programsCount = (state.programsData && state.programsData.length > 0) ? state.programsData.length : 1;
        
        if (programsCount <= 1) {
            const prevBtn = document.getElementById('programsPrev');
            const nextBtn = document.getElementById('programsNext');
            if (prevBtn) prevBtn.style.display = 'none';
            if (nextBtn) nextBtn.style.display = 'none';
            return;
        }

        const currentIndex = state.currentProgramsIndex;
        const maxIndex = Math.max(0, programsCount - 1);

        const prevBtn = document.getElementById('programsPrev');
        const nextBtn = document.getElementById('programsNext');

        if (prevBtn) {
            prevBtn.style.display = 'flex';
            prevBtn.style.opacity = currentIndex === 0 ? '0.75' : '1';
            prevBtn.style.cursor = currentIndex === 0 ? 'not-allowed' : 'pointer';
            prevBtn.disabled = currentIndex === 0;
            if (currentIndex === 0) {
                prevBtn.style.pointerEvents = 'none';
            } else {
                prevBtn.style.pointerEvents = 'auto';
            }
        }

        if (nextBtn) {
            nextBtn.style.display = 'flex';
            nextBtn.style.opacity = currentIndex >= maxIndex ? '0.75' : '1';
            nextBtn.style.cursor = currentIndex >= maxIndex ? 'not-allowed' : 'pointer';
            nextBtn.disabled = currentIndex >= maxIndex;
            if (currentIndex >= maxIndex) {
                nextBtn.style.pointerEvents = 'none';
            } else {
                nextBtn.style.pointerEvents = 'auto';
            }
        }
    }
}

// Get items per view based on screen size
export function getItemsPerView() {
    const width = window.innerWidth;
    if (width < 768) {
        return 1;
    } else if (width < 1024) {
        return 2;
    }
    return 3;
}

// Responsive carousel adjustment
export function adjustCarouselForScreen() {
    const newItemsPerView = getItemsPerView();
    if (newItemsPerView !== state.itemsPerView) {
        state.itemsPerView = newItemsPerView;
        state.currentEventsIndex = 0;
        state.currentDeptsIndex = 0;
        updateCarouselPosition('events');
        updateCarouselPosition('depts');
    }
}

// Handle window resize with debounce
let resizeTimeout;
window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
        adjustCarouselForScreen();
    }, 250);
});


state.itemsPerView = getItemsPerView();
