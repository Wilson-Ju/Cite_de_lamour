// Add animation on scroll
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
        }
    });
}, observerOptions);

// Observe sections for scroll animations
document.addEventListener('DOMContentLoaded', () => {
    const sections = document.querySelectorAll('.vision-card, .event-card, .program-item, .dept-card');
    sections.forEach(section => {
        section.style.opacity = '0';
        section.style.transform = 'translateY(20px)';
        section.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(section);
    });

    // Animate section titles on scroll
    const sectionTitles = document.querySelectorAll('.section-title');
    sectionTitles.forEach((title, index) => {
        title.style.animationDelay = `${index * 0.2}s`;
        observer.observe(title);
    });

    // Department page buttons
    const contactDeptBtn = document.querySelector('button.btn-contact-dept');
    const registerDeptBtn = document.querySelector('button.btn-register-dept');

    if (contactDeptBtn) {
        contactDeptBtn.addEventListener('click', () => {
            alert('Formulaire de contact à venir...');
            // You can redirect to contact form or open modal
        });
    }

    if (registerDeptBtn) {
        registerDeptBtn.addEventListener('click', () => {
            window.location.href = 'se-joindre.html';
        });
    }
});



