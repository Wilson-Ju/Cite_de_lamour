// Calculate next Sunday
export function getNextSunday() {
    const today = new Date();
    const dayOfWeek = today.getDay(); // 0 = Sunday, 1 = Monday, etc.
    const daysUntilSunday = dayOfWeek === 0 ? 7 : 7 - dayOfWeek; // If today is Sunday, get next Sunday (7 days)
    
    const nextSunday = new Date(today);
    nextSunday.setDate(today.getDate() + daysUntilSunday);
    nextSunday.setHours(19, 0, 0, 0); // Set to 7 PM
    
    return nextSunday;
}

// Format date for event display
export function formatDateForEvent(date) {
    const months = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 
                   'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
    const days = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
    
    const dayName = days[date.getDay()];
    const day = date.getDate();
    const monthName = months[date.getMonth()];
    const year = date.getFullYear();
    
    return `${dayName} ${day} ${monthName} ${year}`;
}

// ================================
// ÉVÉNEMENTS PAR DÉFAUT DE L'ÉGLISE
// ================================

// Renvoie la prochaine occurrence d'un jour donné
// 0 = dimanche, 5 = vendredi
export function getNextWeekday(targetDay, hour, minute) {
    const now = new Date();
    const currentDay = now.getDay();

    let daysToAdd = (targetDay - currentDay + 7) % 7;

    const candidate = new Date(now);
    candidate.setHours(hour, minute, 0, 0);

    // Si c'est aujourd'hui mais l'heure est déjà passée → semaine suivante
    if (daysToAdd === 0 && candidate <= now) {
        daysToAdd = 7;
    }

    const next = new Date(now);
    next.setDate(now.getDate() + daysToAdd);
    next.setHours(hour, minute, 0, 0);

    return next;
}

// Renvoie plusieurs occurrences (ex : 4 prochains dimanches)
export function getNextOccurrences(targetDay, hour, minute, count) {
    const dates = [];
    let d = getNextWeekday(targetDay, hour, minute);

    for (let i = 0; i < count; i++) {
        dates.push(new Date(d));
        d.setDate(d.getDate() + 7);
    }

    return dates;
}

// Construit les événements fixes de l'église
export function buildDefaultChurchEvents(weeksAhead = 4) {
    const sundays = getNextOccurrences(0, 9, 30, weeksAhead);
    const fridays = getNextOccurrences(5, 18, 30, weeksAhead);

    // Culte de célébration (dimanche) avec l'affiche dédiée
    const sundayEvents = sundays.map((date, i) => ({
        id: `culte-celebration-${i}`,
        name: "Culte de célébration",
        time: "9h30 à 11h45",
        description: "Temps de louange, d'adoration et de communion fraternelle.",
        image: "assets/images/culte de celebration.jpg",
        fullDate: date
    }));

    // Culte d'enseignement (vendredi) avec l'affiche dédiée
    const fridayEvents = fridays.map((date, i) => ({
        id: `culte-enseignement-${i}`,
        name: "Culte d'enseignement",
        time: "18h30 à 20h30",
        description: "Enseignement biblique et croissance spirituelle.",
        image: "assets/images/culte d'enseignement.jpg",
        fullDate: date
    }));

    return [...sundayEvents, ...fridayEvents]
        .sort((a, b) => a.fullDate - b.fullDate);
}

// Dimanche 24 mai 2026 — culte spécial Pentecôte (même horaire que le culte de célébration)
const PENTECOTE_2026_DATE = new Date(2026, 4, 24, 9, 30, 0);

/** Événements ponctuels à afficher en plus des cultes récurrents (tant que la date n’est pas passée). */
export function getUpcomingSpecialChurchEvents() {
    const out = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endOfPentecostDay = new Date(PENTECOTE_2026_DATE);
    endOfPentecostDay.setHours(23, 59, 59, 999);
    if (today <= endOfPentecostDay) {
        out.push({
            id: 'culte-special-pentecote-2026',
            name: 'Culte spécial Pentecôte',
            time: '9h30 à 11h45',
            description: 'Culte spécial pour la fête de la Pentecôte.',
            image: 'assets/images/SPECIAL CULTE PENTECOTE.jpg',
            fullDate: new Date(PENTECOTE_2026_DATE)
        });
    }
    return out;
}

/** Fusionne cultes récurrents + événements spéciaux ; masque le culte de célébration « normal » si un spécial tombe le même dimanche. */
export function mergeRecurringAndSpecialEvents(recurring, specials) {
    const specialDayKeys = new Set(
        specials.map((s) => {
            const d = s.fullDate;
            return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
        })
    );
    const filtered = recurring.filter((e) => {
        if (e.name !== 'Culte de célébration' || !e.fullDate) return true;
        const d = e.fullDate;
        const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
        return !specialDayKeys.has(key);
    });
    return [...filtered, ...specials].sort((a, b) => a.fullDate - b.fullDate);
}

// Exclut définitivement tout événement du mercredi en février
export function isWednesdayFebruaryEvent(event) {
    if (event.fullDate) {
        const d = event.fullDate;
        return d.getDay() === 3 && d.getMonth() === 1;
    }
    const day = parseInt(event.date, 10);
    if (isNaN(day)) return false;
    const febWednesdays = [5, 12, 19, 26];
    return febWednesdays.includes(day);
}

