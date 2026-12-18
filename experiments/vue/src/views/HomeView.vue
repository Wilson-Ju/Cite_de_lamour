<template>
  <div class="home-view home-page">
    <section class="home-welcome" aria-labelledby="home-title">
      <div class="container home-welcome-inner">
        <div class="home-welcome-copy">
          <h1 id="home-title"><span>Là où l’amour</span><span>transforme</span><span>des vies.</span></h1>
          <p class="home-welcome-description">Une église à Québec pour découvrir Jésus, grandir dans la foi et vivre la fraternité.</p>
          <div class="home-actions">
          <a href="#nous-trouver" class="home-action home-action-primary" @click.prevent="scrollToSection('nous-trouver', 'home-visit-title')">Préparer ma visite</a>
            <RouterLink to="/commencer-ici" class="home-action home-action-outline">Découvrir l’église</RouterLink>
          </div>
        </div>
        <div class="home-welcome-media">
          <img :src="publicUrl('assets/images/visionremplacement2.jpeg')" alt="" width="2000" height="1500" fetchpriority="high">
        </div>
      </div>
    </section>

    <section class="home-paths" aria-labelledby="home-paths-title">
      <div class="container">
        <h2 id="home-paths-title">Trouve ta place</h2>
        <div class="home-path-grid">
          <RouterLink to="/commencer-ici" class="home-path">
            <img :src="publicUrl('assets/images/sejoindreanous1.jpg')" alt="" loading="lazy" decoding="async">
            <div class="home-path-copy">
              <h3>Première visite</h3>
              <p>Fais connaissance avec l’église avant de venir.</p>
              <span class="home-path-action">Découvrir l’église <span aria-hidden="true">↗</span></span>
            </div>
          </RouterLink>
          <RouterLink to="/nouveaux-convertis" class="home-path">
            <img :src="publicUrl('assets/images/ETUDEBIBLIQUE.jpeg')" alt="" loading="lazy" decoding="async">
            <div class="home-path-copy">
              <h3>Grandir dans la foi</h3>
              <p>Des ressources pour tes premiers pas avec Jésus.</p>
              <span class="home-path-action">Explorer les ressources <span aria-hidden="true">↗</span></span>
            </div>
          </RouterLink>
          <a href="https://www.youtube.com/@lacitedelamour" class="home-path">
            <img :src="publicUrl('assets/images/visionremplacement1.jpeg')" alt="" loading="lazy" decoding="async">
            <div class="home-path-copy">
              <h3>Les cultes en ligne</h3>
              <p>Retrouve les célébrations et les messages de la Cité.</p>
              <span class="home-path-action">Voir la chaîne YouTube <span aria-hidden="true">↗</span></span>
            </div>
          </a>
        </div>
      </div>
    </section>

    <section class="home-visit" id="nous-trouver" aria-labelledby="home-visit-title">
      <div class="container home-visit-inner">
        <div class="home-visit-location">
          <h2 id="home-visit-title" tabindex="-1">Venez nous rencontrer</h2>
          <address>727, avenue Royale<br>Québec, QC G1E 1Z1</address>
          <a class="home-directions" href="https://www.google.com/maps/dir/?api=1&amp;destination=727%20Avenue%20Royale%2C%20Qu%C3%A9bec%2C%20QC%20G1E%201Z1">Obtenir l’itinéraire <i class="fas fa-arrow-up-right-from-square" aria-hidden="true"></i></a>
        </div>
        <dl class="home-schedule">
          <div><dt>Culte de célébration</dt><dd>Dimanche · 9 h 30 à 11 h 45</dd></div>
          <div><dt>Culte d’enseignement</dt><dd>Vendredi · 18 h 30 à 20 h 30</dd></div>
        </dl>
      </div>
    </section>

    <section class="home-vision" id="vision" aria-labelledby="home-vision-title">
      <div class="container home-vision-inner">
        <div>
          <h2 id="home-vision-title">Notre vision</h2>
          <p>Nous voulons voir le Québec transformé par l’amour de Jésus-Christ. Nous annonçons l’Évangile, vivons une communion fraternelle sincère et servons notre prochain avec générosité.</p>
          <RouterLink to="/se-joindre" class="home-action home-action-secondary">Se joindre à nous</RouterLink>
        </div>
        <img :src="publicUrl('assets/images/visionremplacement1.jpeg')" alt="Le groupe de louange de la Cité de l’amour" width="2000" height="1500" loading="lazy">
      </div>
    </section>

    <section ref="agendaSection" class="home-agenda" id="evenements" aria-labelledby="agenda-title">
      <div class="container home-agenda-inner">
        <div class="home-agenda-intro">
          <h2 id="agenda-title">À l’agenda</h2>
          <p>Les prochains événements et rendez-vous spéciaux de la Cité de l’amour.</p>
        </div>
        <div class="home-agenda-empty">
          <i class="far fa-calendar-alt" aria-hidden="true"></i>
          <div>
            <h3>Les prochains événements seront annoncés ici</h3>
            <a href="#programs" @click.prevent="scrollToSection('programs', 'home-programs-title')">Voir les programmes réguliers <span aria-hidden="true">↓</span></a>
          </div>
        </div>
        <ul class="home-agenda-list" hidden></ul>
      </div>
    </section>

    <section class="programs" id="programs">
      <div class="container">
        <h2 class="section-title" id="home-programs-title" tabindex="-1">Nos programmes</h2>
        <div class="programs-grid" id="programsGrid">
          <div
            v-for="program in programs"
            :key="program.id"
            class="program-item"
            :class="{ 'program-item-celebration': isCelebration(program.name) }"
          >
            <div class="program-icon-wrapper">
              <div class="program-icon">
                <template v-if="isCelebration(program.name)">
                  <div class="program-icon-partitions" aria-hidden="true">
                    <span class="partitions-line">♪</span>
                    <span class="partitions-line">♫</span>
                    <span class="partitions-line">♪</span>
                  </div>
                </template>
                <i v-else :class="programIcon(program.icon)"></i>
              </div>
            </div>
            <div class="program-content">
              <h3 class="program-name">{{ program.name }}</h3>
              <div class="program-details">
                <div class="program-detail-item">
                  <i class="fas fa-calendar-day"></i>
                  <span class="program-day">{{ program.day }}</span>
                </div>
                <div class="program-detail-item">
                  <i class="fas fa-clock"></i>
                  <span class="program-time">{{ program.time }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="departments" id="departements">
      <div class="container">
        <h2 class="section-title">Nos départements</h2>
        <div class="departments-grid" id="departmentsGrid">
          <router-link
            v-for="dept in departments"
            :key="dept.id || dept.slug"
            :to="`/departement/${dept.slug}`"
            class="department-card"
          >
            <div class="department-card-image" v-if="dept.image">
              <img :src="publicUrl(dept.image)" alt="" loading="lazy" decoding="async">
            </div>
            <div class="department-card-content">
              <h3 class="department-card-title">{{ dept.name }}</h3>
            </div>
          </router-link>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { renderAgenda } from '@agenda'
import { publicUrl } from '@/utils/public-assets'
const agendaSection = ref(null)
const programs = ref([])
const departments = ref([])

function scrollToSection(sectionId, titleId) {
  document.getElementById(sectionId)?.scrollIntoView()
  document.getElementById(titleId)?.focus({ preventScroll: true })
}

const programIconMap = {
  church: 'fas fa-heart',
  music: 'fas fa-music',
  'book-open': 'fas fa-book-open',
  users: 'fas fa-users',
  home: 'fas fa-home',
  'user-friends': 'fas fa-user-friends',
  child: 'fas fa-child',
  pray: 'fas fa-hands-praying',
}

function programIcon(icon) {
  return programIconMap[icon] || 'fas fa-calendar'
}

function isCelebration(name) {
  return /célébration|celebration/i.test(name || '')
}

onMounted(async () => {
  fetch(publicUrl('data/events.json')).then(response => response.json())
    .then(events => renderAgenda(agendaSection.value, events)).catch(() => {})
  try {
    const [progs, depts] = await Promise.all([
      fetch(publicUrl('data/programs.json')).then(r => r.json()),
      fetch(publicUrl('data/departments.json')).then(r => r.json()),
    ])
    programs.value = progs
    departments.value = depts.map(d => ({
      ...d,
      slug: d.slug || (d.url && d.url.replace('departement-', '').replace('.html', '')) || String(d.id),
    }))
  } catch {
    programs.value = [
      { id: 6, name: 'Matinées de grâce', day: 'Tous les matins', icon: 'pray', time: 'de 6 h 30 à 7 h · 30 min' },
      { id: 1, name: 'Cultes de célébration', day: 'Dimanche', icon: 'church', time: 'de 9h30 à 11h45' },
      { id: 2, name: "Cultes d'enseignement", day: 'Vendredi', icon: 'book-open', time: 'de 18h30 à 20h30' },
      { id: 3, name: "École Biblique de l'Amour", day: 'Mardi', icon: 'users', time: 'de 19h à 20h30' },
      { id: 4, name: 'Rencontres Hommes/Femmes', day: 'Mercredi (1 sur 2)', icon: 'user-friends', time: 'de 19h à 20h30' },
    ]
    departments.value = []
  }
})
</script>
