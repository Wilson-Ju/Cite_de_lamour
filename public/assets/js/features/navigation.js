import { navigateCarousel } from './carousels.js';

// Carousel Navigation
export function setupEventListeners() {
    // Events carousel
    const eventsPrev = document.getElementById('eventsPrev');
    const eventsNext = document.getElementById('eventsNext');
    const eventsCarousel = document.getElementById('eventsCarousel');
    
    if (eventsPrev) {
        eventsPrev.addEventListener('click', () => {
            if (window.innerWidth <= 600 && eventsCarousel) {
                const card = eventsCarousel.querySelector('.event-card-new');
                const step = (card ? card.offsetWidth : 220) + 12;
                eventsCarousel.scrollBy({ left: -step, behavior: 'smooth' });
            } else {
                navigateCarousel('events', -1);
            }
        });
    }
    if (eventsNext) {
        eventsNext.addEventListener('click', () => {
            if (window.innerWidth <= 600 && eventsCarousel) {
                const card = eventsCarousel.querySelector('.event-card-new');
                const step = (card ? card.offsetWidth : 220) + 12;
                eventsCarousel.scrollBy({ left: step, behavior: 'smooth' });
            } else {
                navigateCarousel('events', 1);
            }
        });
    }

    // Departments carousel
    const departmentsPrev = document.getElementById('departmentsPrev');
    const departmentsNext = document.getElementById('departmentsNext');
    
    if (departmentsPrev) {
        departmentsPrev.addEventListener('click', () => navigateCarousel('departments', -1));
    }
    if (departmentsNext) {
        departmentsNext.addEventListener('click', () => navigateCarousel('departments', 1));
    }
    
    // Programs carousel
    const programsPrev = document.getElementById('programsPrev');
    const programsNext = document.getElementById('programsNext');
    
    if (programsPrev) {
        programsPrev.addEventListener('click', () => navigateCarousel('programs', -1));
    }
    if (programsNext) {
        programsNext.addEventListener('click', () => navigateCarousel('programs', 1));
    }

    // Services carousel (page Se joindre à nous)
    const servicesCarousel = document.getElementById('servicesCarousel');
    const servicesPrev = document.getElementById('servicesCarouselPrev');
    const servicesNext = document.getElementById('servicesCarouselNext');
    if (servicesCarousel && servicesPrev) {
        servicesPrev.addEventListener('click', () => {
            const card = servicesCarousel.querySelector('.service-card-gradient');
            const gap = 20;
            const step = (card ? card.offsetWidth : 280) + gap;
            servicesCarousel.scrollBy({ left: -step, behavior: 'smooth' });
        });
    }
    if (servicesCarousel && servicesNext) {
        servicesNext.addEventListener('click', () => {
            const card = servicesCarousel.querySelector('.service-card-gradient');
            const gap = 20;
            const step = (card ? card.offsetWidth : 280) + gap;
            servicesCarousel.scrollBy({ left: step, behavior: 'smooth' });
        });
    }

    // Contact button
    const contactBtn = document.querySelector('.btn-contact');
    if (contactBtn) {
        contactBtn.addEventListener('click', () => {
            alert('Formulaire de contact à venir...');
            // You can implement a contact form modal
        });
    }

    // Dropdown menu toggle
    const menuToggle = document.getElementById('menuToggle');
    const dropdownMenu = document.getElementById('dropdownMenu');
    const menuClose = document.getElementById('menuClose');
    
    function openMenu() {
        dropdownMenu.classList.add('active');
        document.body.classList.add('menu-open');
    }
    
    function closeMenu() {
        dropdownMenu.classList.remove('active');
        document.body.classList.remove('menu-open');
    }
    
    if (menuToggle && dropdownMenu) {
        menuToggle.addEventListener('click', (e) => {
            e.preventDefault();
            openMenu();
        });

        // Close menu when clicking on close button
        if (menuClose) {
            menuClose.addEventListener('click', () => {
                closeMenu();
            });
        }

        // Close menu when clicking outside (on overlay)
        dropdownMenu.addEventListener('click', (e) => {
            if (e.target === dropdownMenu) {
                closeMenu();
            }
        });

        // Close menu on escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && dropdownMenu.classList.contains('active')) {
                closeMenu();
            }
        });
    }

    // Mobile menu toggle (for responsive nav)
    const mobileMenuToggle = document.querySelector('.menu-toggle');
    if (mobileMenuToggle && !menuToggle) {
        mobileMenuToggle.addEventListener('click', toggleMobileMenu);
    }

    // Keyboard navigation for carousels
    document.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') {
            navigateCarousel('events', -1);
            navigateCarousel('departments', -1);
            navigateCarousel('programs', -1);
        } else if (e.key === 'ArrowRight') {
            navigateCarousel('events', 1);
            navigateCarousel('departments', 1);
            navigateCarousel('programs', 1);
        }
    });
}

// Smooth scroll for navigation links
export function setupSmoothScroll() {
    document.addEventListener('click', event => {
        const anchor = event.target.closest?.('a[href^="#"]:not([data-native-scroll])');
        if (!anchor || event.defaultPrevented) return;
        const id = anchor.getAttribute('href').slice(1);
        const target = id ? document.getElementById(id) : null;
        event.preventDefault();
        if (target) target.scrollIntoView({behavior:'smooth', block:'start'});
    });
}

// Mobile menu toggle
export function toggleMobileMenu() {
    const nav = document.querySelector('.nav');
    nav.classList.toggle('mobile-open');
}

