/**
 * C (Contrôleur) : fait le lien entre M (données) et V (DOM).
 * Les méthodes handler_<action>(ev) sont appelées par les écouteurs déclarés dans V.init().
 */
const C = {
  handler_showIntro(ev) {
    ev.preventDefault();
    V.closeNav();
    V.scrollToTop();
  },

  handler_showTours() {
    V.closeNav();
    V.scrollToElement('#tours');
  },

  handler_showContact() {
    V.closeNav();
    V.scrollToElement('#contact-form');
  },

  handler_toggleNav() {
    V.toggleNav();
  },

  /**
   * Changement de langue : la langue fait partie de l'URL, on recharge donc la page dans la nouvelle langue.
   */
  handler_changeLang(ev) {
    const lang = ev.target.closest('[data-lang]').dataset.lang;

    if (M.isSupportedLang(lang)) {
      V.navigateToLang(lang);
    }
  },

  /**
   * Filtre les cartes de visite selon le type de groupe choisi.
   */
  async handler_filterTours(ev) {
    const groupType = V.readFilter(ev.target);

    M.saveFilter(groupType);
    await C.applyFilter(groupType);
  },

  /**
   * Affiche les cartes du type de groupe donné et active le bouton correspondant.
   * @param {string} groupType
   */
  async applyFilter(groupType) {
    try {
      const tours = await M.loadTours(V.getLang());
      const persons = V.getCapacityLabels().persons;
      const visible = M.filterTours(tours, groupType).map((tour) => ({
        id: String(tour.id),
        capacity: M.cardCapacity(tour, groupType, persons),
      }));

      M.activeFilter = groupType;
      V.setActiveFilter(groupType);
      V.showTourCards(visible);
    } catch (error) {
      console.error('[C.applyFilter]', error);
    }
  },

  /**
   * Ouvre la modale de détail de la carte cliquée (visite).
   */
  async handler_openCard(ev) {
    const card = V.readCard(ev.target);

    if (!card) return;

    // La touche Espace ferait défiler la page : on l'empêche
    ev.preventDefault();

    try {
      const tour = M.findById(await M.loadTours(V.getLang()), card.id);

      if (tour) V.openTourModal(tour, C.tourSlides(tour), M.modalCapacity(tour, M.activeFilter, V.getCapacityLabels()));
    } catch (error) {
      console.error('[C.handler_openCard]', error);
    }
  },

  /**
   * Bouton "réserver" d'une carte : sur mobile on ouvre d'abord le détail, sur ordinateur on va au formulaire.
   */
  handler_bookTour(ev) {
    ev.preventDefault();
    ev.stopPropagation();

    if (V.isMobile()) {
      C.handler_openCard(ev);
    } else {
      V.scrollToElement('#contact-form');
    }
  },

  /**
   * Bouton d'un coin de la grande photo : ouvre la fenêtre correspondante.
   */
  handler_openPanel(ev) {
    V.openPanel(ev.target.closest('[data-panel]').dataset.panel);
  },

  /**
   * Photos du carrousel d'une visite, avec leur texte alternatif et leur position (« Photo 2 sur 5 »).
   * @param {Object} tour
   * @returns {Array<{src: string, width: number|null, height: number|null, alt: string, label: string}>}
   */
  tourSlides(tour) {
    const slides = M.tourSlides(tour);
    const photoOf = V.getPhotoOfLabel();

    return slides.map((slide, index) => {
      const label = M.format(photoOf, { number: index + 1, total: slides.length });

      return { ...slide, alt: slides.length > 1 ? `${tour.title}, ${label}` : tour.title, label };
    });
  },

  /**
   * Flèche du carrousel (bouton ou touche du clavier) : photo précédente ou suivante, en boucle.
   * @param {Event} ev
   * @param {number} delta -1 ou +1
   */
  handler_carouselStep(ev, delta) {
    ev.preventDefault();

    const { index, total } = V.readCarousel(ev.target);

    if (total > 1) V.showSlide(ev.target, M.carouselTarget(index, delta, total));
  },

  /**
   * Point du carrousel : va directement à la photo correspondante.
   */
  handler_carouselGo(ev) {
    V.showSlide(ev.target, V.readDotIndex(ev.target));
  },

  /**
   * Défilement du carrousel (flèches, points ou swipe) : met à jour le point actif.
   */
  handler_carouselScroll(ev) {
    V.setActiveSlide(ev.target, V.readCarousel(ev.target).index);
  },

  handler_closeModal() {
    V.closeModal();
  },

  /**
   * Bouton d'appel à l'action dans une modale : on ferme puis on va au formulaire.
   */
  handler_bookFromModal(ev) {
    ev.preventDefault();
    V.closeModal();
    V.scrollToElement('#contact-form');
  },

  /**
   * Envoi du formulaire de contact.
   */
  async handler_sendMessage(ev) {
    ev.preventDefault();

    const form = ev.target;
    const formData = V.readForm(form);

    V.setSending(form, true);
    const answer = await M.sendMessage(formData, V.getCsrfToken(), V.getFormError(form));
    V.setSending(form, false);

    V.renderMessage(answer);

    if (answer.success) {
      V.resetForm(form);
    }
  },

  /**
   * Aperçu de l'administration : applique l'apparence reçue si le message est valide.
   */
  handler_previewDesign(ev) {
    const design = M.readPreviewMessage(ev.data, ev.origin, V.getOrigin());

    if (design) V.applyPreviewDesign(design);
  },

  init() {
    V.init();

    // Pages sans visites (mentions légales en aperçu) : rien d'autre à préparer
    if (!V.hasTours()) return;

    // Préchargement en arrière-plan pour que les modales s'ouvrent sans attente
    M.loadTours(V.getLang()).catch(() => {});

    // Rétablit le filtre choisi avant le rafraîchissement (cookie)
    const savedFilter = M.loadFilter();

    if (savedFilter !== 'all') C.applyFilter(savedFilter);
  },
};

C.init();
