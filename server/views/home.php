<?php
  $pageTitle = "Accueil — Cité de l'amour";
  require __DIR__ . "/partials/header.php";
?>

<main class="home-page">
<section class="home-welcome" aria-labelledby="home-title">
  <div class="container home-welcome-inner">
    <div class="home-welcome-copy">
      <h1 id="home-title"><span>Là où l’amour</span><span>transforme</span><span>des vies.</span></h1>
      <p class="home-welcome-description">Une église à Québec pour découvrir Jésus, grandir dans la foi et vivre la fraternité.</p>
      <div class="home-actions">
        <a href="#nous-trouver" class="home-action home-action-primary" data-native-scroll>Préparer ma visite</a>
        <a href="commencer-ici.html" class="home-action home-action-outline">Découvrir l’église</a>
      </div>
    </div>
    <div class="home-welcome-media">
      <img src="assets/images/visionremplacement2.jpeg" alt="" id="heroSection" width="2000" height="1500" fetchpriority="high">
    </div>
  </div>
</section>

<section class="home-paths" aria-labelledby="home-paths-title">
  <div class="container">
    <h2 id="home-paths-title">Trouve ta place</h2>
    <div class="home-path-grid">
      <a href="commencer-ici.html" class="home-path">
        <img src="assets/images/sejoindreanous1.jpg" alt="" loading="lazy" decoding="async">
        <div class="home-path-copy">
          <h3>Première visite</h3>
          <p>Fais connaissance avec l’église avant de venir.</p>
          <span class="home-path-action">Découvrir l’église <span aria-hidden="true">↗</span></span>
        </div>
      </a>
      <a href="nouveaux-convertis.html" class="home-path">
        <img src="assets/images/ETUDEBIBLIQUE.jpeg" alt="" loading="lazy" decoding="async">
        <div class="home-path-copy">
          <h3>Grandir dans la foi</h3>
          <p>Des ressources pour tes premiers pas avec Jésus.</p>
          <span class="home-path-action">Explorer les ressources <span aria-hidden="true">↗</span></span>
        </div>
      </a>
      <a href="https://www.youtube.com/@lacitedelamour" class="home-path">
        <img src="assets/images/visionremplacement1.jpeg" alt="" loading="lazy" decoding="async">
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
      <h2 id="home-visit-title">Venez nous rencontrer</h2>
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
      <a href="se-joindre.html" class="home-action home-action-secondary">Se joindre à nous</a>
    </div>
    <img src="assets/images/visionremplacement1.jpeg" alt="Le groupe de louange de la Cité de l’amour" width="2000" height="1500" loading="lazy">
  </div>
</section>

<!-- Events Section -->
<section class="home-agenda" id="evenements" aria-labelledby="agenda-title">
  <div class="container home-agenda-inner">
    <div class="home-agenda-intro">
      <div><h2 id="agenda-title">À l’agenda</h2>
      <p>Les prochains événements et rendez-vous spéciaux de la Cité de l’amour.</p></div>
      <div class="home-agenda-controls" data-carousel-controls aria-label="Navigation des événements" hidden>
        <button type="button" data-carousel-prev data-agenda-prev aria-label="Événements précédents">‹</button>
        <button type="button" data-carousel-next data-agenda-next aria-label="Événements suivants">›</button>
      </div>
    </div>
    <div class="home-agenda-empty">
      <i class="far fa-calendar-alt" aria-hidden="true"></i>
      <div>
        <h3>Les prochains événements seront annoncés ici</h3>
        <a href="#programs" data-native-scroll>Voir les programmes réguliers <span aria-hidden="true">↓</span></a>
      </div>
    </div>
    <ul class="home-agenda-list" aria-label="Événements à venir" tabindex="0" hidden></ul>
  </div>
</section>

<!-- Programs Section -->
<section class="programs" id="programs">
    <div class="container">
        <h2 class="section-title">Nos programmes</h2>
        <div class="programs-carousel-wrapper">
            <button class="programs-carousel-btn prev-btn" id="programsPrev">
                <i class="fas fa-chevron-left"></i>
            </button>
            <div class="programs-grid" id="programsGrid">
                <!-- Programs will be dynamically loaded here -->
            </div>
            <button class="programs-carousel-btn next-btn" id="programsNext">
                <i class="fas fa-chevron-right"></i>
            </button>
        </div>
    </div>
</section>

<!-- Departments Section -->
<section class="departments home-departments-carousel" id="departements" aria-labelledby="departments-title">
    <div class="container">
        <header class="home-departments-intro">
            <div>
                <h2 class="section-title" id="departments-title">Nos départements</h2>
                <p class="home-departments-description">Découvrez les ministères qui font vivre notre église et trouvez votre place dans la communauté.</p>
            </div>
            <div class="home-departments-controls" data-carousel-controls role="group" aria-label="Navigation des départements" hidden>
                <button type="button" data-carousel-prev aria-controls="departmentsGrid" aria-label="Départements précédents">‹</button>
                <button type="button" data-carousel-next aria-controls="departmentsGrid" aria-label="Départements suivants">›</button>
            </div>
        </header>
        <div class="departments-grid" id="departmentsGrid" role="group" aria-label="Liste des départements" tabindex="0">
            <!-- Departments will be dynamically loaded here -->
        </div>
    </div>
</section>

</main>

<?php require __DIR__ . "/partials/footer.php"; ?>
