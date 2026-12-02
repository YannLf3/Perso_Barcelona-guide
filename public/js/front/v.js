/**
 * V (Vue) : seul objet autorisé à manipuler le DOM du site public.
 * Les événements sont déclarés par délégation dans V.init() et transmis au contrôleur C.
 * Les modales sont clonées depuis les balises <template> rendues par les vues PHP.
 */
const V = {
  /**
   * Déclare tous les écouteurs d'événements (délégation sur le document).
   */
  init() {
    document.addEventListener('click', (ev) => {
      const actionEl = ev.target.closest('[data-action]');
      const action = actionEl ? actionEl.dataset.action : '';

      if (action === 'show-intro') return C.handler_showIntro(ev);
      if (action === 'show-tours') return C.handler_showTours(ev);
      if (action === 'show-contact') return C.handler_showContact(ev);
      if (action === 'toggle-nav') return C.handler_toggleNav(ev);
      if (action === 'filter-tours') return C.handler_filterTours(ev);
      if (action === 'change-lang') return C.handler_changeLang(ev);
      if (action === 'open-panel') return C.handler_openPanel(ev);
      if (action === 'book-tour') return C.handler_bookTour(ev);
      if (action === 'carousel-prev') return C.handler_carouselStep(ev, -1);
      if (action === 'carousel-next') return C.handler_carouselStep(ev, 1);
      if (action === 'carousel-go') return C.handler_carouselGo(ev);
      if (ev.target.closest('[data-modal-close]')) return C.handler_closeModal(ev);
      if (ev.target.closest('[data-modal-book]')) return C.handler_bookFromModal(ev);

      // Un clic sur le fond (backdrop) cible directement l'élément <dialog>
      if (ev.target instanceof HTMLDialogElement) return C.handler_closeModal(ev);

      if (ev.target.closest('[data-card]')) return C.handler_openCard(ev);
    });

    document.addEventListener('keydown', (ev) => {
      // Flèches du clavier dans le carrousel de photos (la zone des photos reçoit le focus)
      if ((ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') && ev.target.closest('[data-carousel-track]')) {
        return C.handler_carouselStep(ev, ev.key === 'ArrowLeft' ? -1 : 1);
      }

      if (ev.key !== 'Enter' && ev.key !== ' ') return;

      const target = ev.target;

      if (target.closest('[data-action="book-tour"]')) return C.handler_bookTour(ev);
      if (target.matches('[data-card]')) return C.handler_openCard(ev);
      if (target.matches('[data-action="show-intro"]')) return C.handler_showIntro(ev);
    });

    document.addEventListener('submit', (ev) => {
      if (ev.target.matches('[data-form="contact"]')) return C.handler_sendMessage(ev);
    });

    // L'événement scroll ne remonte pas : il est écouté en phase de capture pour suivre le défilement du carrousel (swipe compris)
    document.addEventListener('scroll', (ev) => {
      if (ev.target instanceof Element && ev.target.matches('[data-carousel-track]')) C.handler_carouselScroll(ev);
    }, { capture: true, passive: true });

    // Aperçu de l'administration : la page reçoit l'apparence en cours de modification
    if (V.isPreview()) window.addEventListener('message', (ev) => C.handler_previewDesign(ev));

    V.initCursorGlow();
  },

  /**
   * @returns {boolean} true si la page est affichée dans l'aperçu de l'administration
   */
  isPreview() {
    return document.documentElement.dataset.preview === 'true';
  },

  /**
   * @returns {boolean} true si la page contient la liste des visites
   */
  hasTours() {
    return document.querySelector('#tour-list') !== null;
  },

  /**
   * @returns {string} Origine de la page (protocole, domaine et port)
   */
  getOrigin() {
    return window.location.origin;
  },

  /**
   * Applique une apparence (déjà validée par M) en surchargeant les variables CSS de la racine.
   * @param {{colors: Object<string, string>, fonts: Object, textSize: string, radius: Object, photos: Array<string>}} design
   */
  applyPreviewDesign(design) {
    const root = document.documentElement;

    Object.entries(design.colors).forEach(([key, value]) => root.style.setProperty(`--ui-${key}`, value));
    root.style.setProperty('--ui-radius-btn', design.radius.button);
    root.style.setProperty('--ui-radius-card', design.radius.card);
    root.style.fontSize = `${design.textSize}%`;

    ['heading', 'body'].forEach((role) => {
      const font = design.fonts[role];

      if (!font) return;

      // Les polices du catalogue sont chargées à la demande, depuis les fichiers du site
      const face = new FontFace(font.family, `url("${font.url}") format("woff2")`, { weight: font.weight, display: 'swap' });
      face.load().then((loaded) => document.fonts.add(loaded)).catch(() => {});
      // Titres : la police « Ampersand » (signe & seul) passe en premier, comme dans Design::fontStack()
      const ampersand = role === 'heading' ? '"Ampersand", ' : '';
      root.style.setProperty(`--font-${role}`, `${ampersand}"${font.family}", ${font.fallback}`);
    });

    // Grande photo d'accueil : un seul emplacement
    const hero = document.querySelector('[data-hero-photo]');

    if (hero && design.photos.length > 0) hero.src = design.photos[0];
  },

  /**
   * Langue de la page (attribut lang du <html>).
   * @returns {string}
   */
  getLang() {
    return document.documentElement.lang;
  },

  /**
   * Jeton CSRF signé placé dans le <head> par le serveur.
   * @returns {string}
   */
  getCsrfToken() {
    const meta = document.querySelector('meta[name="csrf-token"]');

    return meta ? meta.content : '';
  },

  /**
   * Type de groupe du bouton de filtre cliqué ('all', 'private', 'small' ou 'school').
   * @param {Element} target
   * @returns {string}
   */
  readFilter(target) {
    return target.closest('[data-filter]').dataset.filter;
  },

  /**
   * Met en évidence le bouton du filtre actif ('all' inclus) et affiche la phrase qui explique cette catégorie.
   * @param {string} groupType
   */
  setActiveFilter(groupType) {
    document.querySelectorAll('[data-filter]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.filter === groupType));
    });

    document.querySelectorAll('[data-filter-desc]').forEach((description) => {
      description.hidden = description.dataset.filterDesc !== groupType;
    });
  },

  /**
   * Message d'erreur générique du formulaire (rendu par le serveur dans la langue de la page).
   * @param {HTMLFormElement} form
   * @returns {string}
   */
  getFormError(form) {
    return form.dataset.error || '';
  },

  /**
   * Indique si l'écran est en affichage mobile (même seuil que le CSS).
   * @returns {boolean}
   */
  isMobile() {
    return window.matchMedia('(max-width: 768px)').matches;
  },

  /**
   * Remonte en haut de la page.
   */
  scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  /**
   * Fait défiler la page jusqu'à un élément.
   * @param {string} selector
   */
  scrollToElement(selector) {
    const el = document.querySelector(selector);

    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  },

  /**
   * Ouvre ou ferme le menu mobile et met à jour aria-expanded.
   * @param {boolean} [forceOpen] Force l'état (sinon bascule)
   */
  toggleNav(forceOpen) {
    const nav = document.querySelector('nav[data-open]');
    const button = document.querySelector('[data-action="toggle-nav"]');
    const next = forceOpen === undefined ? nav.dataset.open !== 'true' : forceOpen;

    nav.dataset.open = String(next);
    button.setAttribute('aria-expanded', String(next));
  },

  /**
   * Ferme le menu mobile s'il est ouvert.
   */
  closeNav() {
    const nav = document.querySelector('nav[data-open]');

    if (nav && nav.dataset.open === 'true') {
      V.toggleNav(false);
    }
  },

  /**
   * Redirige vers la même page dans une autre langue (la langue fait partie de l'URL).
   * @param {string} lang
   */
  navigateToLang(lang) {
    const segments = window.location.pathname.split('/');
    segments[1] = lang;
    window.location.assign(segments.join('/'));
  },

  /**
   * Affiche seulement les cartes demandées, avec la capacité de la catégorie choisie (masquée si elle est vide).
   * @param {Array<{id: string, capacity: string}>} visible Cartes à montrer
   */
  showTourCards(visible) {
    const cards = document.querySelectorAll('#tour-list [data-card="tour"]');

    cards.forEach((card) => {
      const entry = visible.find((item) => item.id === card.dataset.tourId);
      const block = card.querySelector('[data-card-capacity-block]');

      card.hidden = !entry;

      if (entry && block) {
        block.querySelector('[data-card-capacity]').textContent = entry.capacity;
        block.hidden = entry.capacity === '';
      }
    });

    document.querySelector('[data-tour-empty]').hidden = visible.length > 0;
  },

  /**
   * Libellés utilisés pour la capacité dans le détail d'une visite.
   * @returns {{persons: string, format: string, names: Object<string, string>}}
   */
  getCapacityLabels() {
    const data = document.querySelector('#tour-modal-template').dataset;

    return {
      persons: data.persons || '',
      format: data.offerFormat || '{group}: {capacity}',
      names: { private: data.offerPrivate || '', small: data.offerSmall || '', school: data.offerSchool || '' },
    };
  },

  /**
   * Identifiant de la carte (visite) dont l'élément fait partie.
   * @param {Element} target
   * @returns {{type: string, id: string}|null}
   */
  readCard(target) {
    const card = target.closest('[data-card]');

    if (!card) return null;

    return {
      type: card.dataset.card,
      id: card.dataset.tourId,
    };
  },

  /**
   * @returns {string} Modèle du texte « Photo {number} sur {total} » de la modale de visite
   */
  getPhotoOfLabel() {
    const template = document.querySelector('#tour-modal-template');

    return template ? template.dataset.photoOf || '' : '';
  },

  /**
   * Ouvre la modale de détail d'une visite.
   * @param {Object} tour
   * @param {Array<{src: string, width: number|null, height: number|null, alt: string, label: string}>} slides Photos préparées par C
   * @param {string} capacity Texte de capacité préparé par C
   */
  openTourModal(tour, slides, capacity) {
    const template = document.querySelector('#tour-modal-template');

    V.openModal(template, (dialog) => {
      V.fillCarousel(dialog, slides);
      dialog.querySelector('[data-modal-title]').textContent = tour.title;
      // Accroche de la visite, affichée en entier sous le titre (masquée si elle est vide)
      const tagline = dialog.querySelector('[data-modal-tagline]');
      tagline.textContent = tour.tagline || '';
      tagline.hidden = !tour.tagline;
      dialog.querySelector('[data-modal-duration]').textContent = tour.duration;
      dialog.querySelector('[data-modal-capacity]').textContent = capacity;
      // Chaque ligne du texte saisi dans l'administration devient un paragraphe (textContent : aucun HTML n'est interprété)
      dialog.querySelector('[data-modal-summary]').replaceChildren(
        ...String(tour.summary || '')
          .split(/\r?\n+/)
          .map((line) => line.trim())
          .filter((line) => line !== '')
          .map((line) => {
            const paragraph = document.createElement('p');
            paragraph.textContent = line;
            return paragraph;
          }),
      );
    });
  },

  /**
   * Remplit le carrousel de photos d'une modale, ou affiche le bloc "pas de photo".
   * Flèches et points ne sont affichés que s'il y a au moins deux photos.
   * @param {HTMLDialogElement} dialog
   * @param {Array<{src: string, width: number|null, height: number|null, alt: string, label: string}>} slides
   */
  fillCarousel(dialog, slides) {
    const media = dialog.querySelector('[data-modal-media]');
    const placeholder = dialog.querySelector('[data-modal-placeholder]');
    const track = media.querySelector('[data-carousel-track]');
    const dots = media.querySelector('[data-carousel-dots]');
    const several = slides.length > 1;

    media.hidden = slides.length === 0;
    placeholder.hidden = slides.length > 0;

    track.replaceChildren(...slides.map((slide, index) => {
      const image = document.importNode(document.querySelector('#tour-slide-template').content, true).firstElementChild;

      image.src = slide.src;
      image.alt = slide.alt;
      image.dataset.label = slide.label;
      // Seule la première photo est chargée tout de suite, les suivantes au moment où elles approchent
      image.loading = index === 0 ? 'eager' : 'lazy';

      if (slide.width && slide.height) {
        image.width = slide.width;
        image.height = slide.height;
      }

      return image;
    }));

    dots.replaceChildren(...(several ? slides : []).map((slide, index) => {
      const dot = document.importNode(document.querySelector('#tour-dot-template').content, true).firstElementChild;

      dot.dataset.index = String(index);
      dot.setAttribute('aria-label', slide.label);

      return dot;
    }));

    // Une seule photo : pas de zone à faire défiler au clavier
    track.tabIndex = several ? 0 : -1;
    dots.hidden = !several;
    media.querySelectorAll('[data-action="carousel-prev"], [data-action="carousel-next"]').forEach((button) => {
      button.hidden = !several;
    });

    media.dataset.index = '';
    V.setActiveSlide(track, 0, false);
  },

  /**
   * Position du carrousel qui contient l'élément.
   * @param {Element} target Élément du carrousel (flèche, point, zone des photos)
   * @returns {{index: number, total: number}} Photo affichée (d'après le défilement) et nombre de photos
   */
  readCarousel(target) {
    const track = target.closest('[data-modal-media]').querySelector('[data-carousel-track]');
    const total = track.children.length;
    const width = track.clientWidth || 1;

    return { index: Math.min(total - 1, Math.max(0, Math.round(track.scrollLeft / width))), total };
  },

  /**
   * @param {Element} target Point du carrousel
   * @returns {number} Rang de la photo associée au point
   */
  readDotIndex(target) {
    return Number(target.closest('[data-action="carousel-go"]').dataset.index);
  },

  /**
   * Fait défiler le carrousel jusqu'à une photo (sans animation si le visiteur a réduit les animations).
   * @param {Element} target Élément du carrousel
   * @param {number} index
   */
  showSlide(target, index) {
    const track = target.closest('[data-modal-media]').querySelector('[data-carousel-track]');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    track.scrollTo({ left: index * track.clientWidth, behavior: reduced ? 'auto' : 'smooth' });
  },

  /**
   * Met en avant le point de la photo affichée et annonce la position aux lecteurs d'écran.
   * Rien n'est fait si la photo n'a pas changé (le défilement envoie de nombreux événements).
   * @param {Element} target Élément du carrousel
   * @param {number} index
   * @param {boolean} announce false à l'ouverture : la position n'est pas lue à voix haute
   */
  setActiveSlide(target, index, announce = true) {
    const media = target.closest('[data-modal-media]');

    if (media.dataset.index === String(index)) return;

    const slide = media.querySelector('[data-carousel-track]').children[index];

    media.dataset.index = String(index);
    media.querySelectorAll('[data-action="carousel-go"]').forEach((dot) => {
      dot.setAttribute('aria-current', String(dot.dataset.index === String(index)));
    });
    media.querySelector('[data-carousel-status]').textContent = announce && slide ? slide.dataset.label : '';
  },

  /**
   * Clone la modale depuis son <template>, la remplit et l'ouvre avec showModal().
   * @param {HTMLTemplateElement} template
   * @param {(dialog: HTMLDialogElement) => void} fill
   */
  openModal(template, fill) {
    V.closeModal();

    const dialog = document.importNode(template.content, true).firstElementChild;
    fill(dialog);

    document.body.append(dialog);
    document.body.classList.add('overflow-hidden');

    dialog.addEventListener('close', () => {
      dialog.remove();
      document.body.classList.remove('overflow-hidden');
    });

    dialog.showModal();
  },

  /**
   * Ouvre une des fenêtres des boutons de la grande photo ('groups', 'guide' ou 'concept').
   * @param {string} name
   */
  openPanel(name) {
    const template = document.querySelector(`#panel-${name}-template`);

    if (template) V.openModal(template, () => {});
  },

  /**
   * Ferme la modale ouverte, s'il y en a une.
   */
  closeModal() {
    const dialog = document.querySelector('body > dialog');

    if (dialog) {
      dialog.close();
    }
  },

  /**
   * Affiche la réponse du serveur sous le formulaire de contact.
   * @param {{success: boolean, message: string}} answer
   */
  renderMessage(answer) {
    const box = document.querySelector('#message-box');

    box.textContent = answer.message || '';
    box.dataset.state = answer.success ? 'success' : 'error';
  },

  /**
   * Lit les champs d'un formulaire.
   * @param {HTMLFormElement} form
   * @returns {FormData}
   */
  readForm(form) {
    return new FormData(form);
  },

  /**
   * Vide le formulaire.
   * @param {HTMLFormElement} form
   */
  resetForm(form) {
    form.reset();
  },

  /**
   * Désactive le bouton d'envoi pendant l'appel réseau.
   * @param {HTMLFormElement} form
   * @param {boolean} isSending
   */
  setSending(form, isSending) {
    form.querySelector('button[type="submit"]').disabled = isSending;
  },

  /**
   * Halo lumineux qui suit le curseur (throttling avec requestAnimationFrame).
   */
  initCursorGlow() {
    const glow = document.querySelector('.cursor-glow');

    if (!glow || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let isMoving = false;

    window.addEventListener('mousemove', (ev) => {
      // On évite de surcharger le navigateur si l'écran n'a pas encore été rafraîchi
      if (isMoving) return;

      isMoving = true;
      window.requestAnimationFrame(() => {
        // translate3d profite de l'accélération matérielle
        glow.style.transform = `translate3d(${ev.clientX}px, ${ev.clientY}px, 0)`;
        isMoving = false;
      });
    });
  },
};
