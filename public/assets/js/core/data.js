import { state } from './state.js';
import { renderPrograms, renderDepartments } from '../features/renderers.js';
import { renderAgenda } from '../features/agenda.js';

// Load data from JSON files
export async function loadData() {
    try {
        const [events, programs, departments, images] = await Promise.all([
            fetch('data/events.json', { cache: 'no-store' }).then(res => res.json()),
            fetch('data/programs.json').then(res => res.json()),
            fetch('data/departments.json').then(res => res.json()),
            fetch('data/images.json').then(res => res.json()).catch(() => null)
        ]);

        state.eventsData = events;
        state.programsData = programs;
        state.departmentsData = departments;

        // Load background images
        if (images) {
            loadBackgroundImages(images);
        }

        // Render all sections (departments use image violette from departments.json)
        renderAgenda(document.querySelector('.home-agenda'), events);
        renderPrograms();
        renderDepartments();
    } catch (error) {
        console.error('Error loading data:', error);
        // Fallback to default data if files can't be loaded
        loadDefaultData();
    }
}

// Load background images from configuration
function loadBackgroundImages(imagesConfig) {
    // Hero section background (page d'accueil)
    const heroSection = document.getElementById('heroSection');
    if (heroSection instanceof HTMLImageElement && imagesConfig.hero?.url) {
        heroSection.src = imagesConfig.hero.url;
    } else if (heroSection && imagesConfig.hero) {
        heroSection.style.backgroundImage = `linear-gradient(rgba(0, 0, 0, 0.4), rgba(0, 0, 0, 0.4)), url('${imagesConfig.hero.url}')`;
    }

    // Page hero backgrounds (Commencer ici, etc.)
    const pageHeroSection = document.getElementById('pageHeroSection');
    if (pageHeroSection && imagesConfig.pageHero) {
        pageHeroSection.style.backgroundImage = `linear-gradient(rgba(0, 0, 0, 0.4), rgba(0, 0, 0, 0.4)), url('${imagesConfig.pageHero.url}')`;
    }

    // Join page hero image
    const joinHeroImage = document.getElementById('joinHeroImage');
    if (joinHeroImage && imagesConfig.joinHero) {
        joinHeroImage.src = imagesConfig.joinHero.url;
    }

    // Department images are now directly from departments.json (image violette avec logo)
    // No need to update from images.json
}

// Fallback default data (quand les JSON ne se chargent pas)
function loadDefaultData() {
    state.eventsData = [];
    state.programsData = [
        {
            id: 6,
            name: "Matinées de grâce",
            day: "Tous les matins",
            icon: "pray",
            time: "de 6 h 30 à 7 h · 30 min"
        },
        {
            id: 1,
            name: "Cultes de célébration",
            day: "Dimanche",
            icon: "church",
            time: "de 9h30 à 11h45"
        },
        {
            id: 2,
            name: "Cultes d'enseignement",
            day: "Vendredi",
            icon: "book-open",
            time: "de 18h30 à 20h30"
        },
        {
            id: 3,
            name: "École Biblique de l'Amour",
            day: "Mardi",
            icon: "users",
            time: "de 19h à 20h30"
        },
        {
            id: 4,
            name: "Rencontres Hommes/Femmes",
            day: "Mercredi (1 sur 2)",
            icon: "user-friends",
            time: "de 19h à 20h30"
        },
        {
            id: 5,
            name: "Cellules de maison",
            day: "Mercredi (1 sur 2)",
            icon: "home",
            time: "de 19h à 20h30"
        }
    ];
    state.departmentsData = [
        { id: 1, name: "Jeunes adultes", url: "departement-jeunes-adultes.html", image: "assets/images/departementacceuil.jpeg", description: "Communauté pour les jeunes adultes de 18 à 25 ans" },
        { id: 2, name: "Hommes", url: "departement-hommes.html", image: "assets/images/departementacceuil.jpeg", description: "Ministère dédié aux hommes" },
        { id: 3, name: "Femmes", url: "departement-femmes.html", image: "assets/images/departementacceuil.jpeg", description: "Ministère dédié aux femmes" },
        { id: 4, name: "Ados", url: "departement-ados.html", image: "assets/images/departementacceuil.jpeg", description: "Programmes pour les adolescents" },
        { id: 5, name: "Juniors", url: "departement-juniors.html", image: "assets/images/departementacceuil.jpeg", description: "Programmes pour les enfants et juniors" },
        { id: 6, name: "Chorale", url: "departement-chorale.html", image: "assets/images/departementacceuil.jpeg", description: "Ministère de la musique et de la louange" },
        { id: 7, name: "Intercession", url: "departement-intercession.html", image: "assets/images/departementacceuil.jpeg", description: "Ministère de prière et d'intercession" },
        { id: 8, name: "Conseil pastoral", url: "departement-groupe-pastoral.html", image: "assets/images/departementacceuil.jpeg", description: "Soutien et accompagnement pastoral" },
        { id: 9, name: "Évangélisation", url: "departement-evangelisation.html", image: "assets/images/departementacceuil.jpeg", description: "Partage de l'Évangile dans notre communauté" },
        { id: 10, name: "Médias", url: "departement-medias.html", image: "assets/images/departementacceuil.jpeg", description: "Ministère des médias et de la communication" }
    ];
    renderAgenda(document.querySelector('.home-agenda'), []);
    renderPrograms();
    renderDepartments();
}

