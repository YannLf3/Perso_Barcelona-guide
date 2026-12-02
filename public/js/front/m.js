/**
 * M (Modèle) : données du site public et appels à l'API.
 * Aucune référence au DOM ici, les méthodes retournent uniquement des données.
 */
const M = {
  supportedLangs: ['en', 'fr', 'es', 'it'],

  /** @type {Object<string, Array<Object>>} Visites déjà chargées, par langue */
  toursByLang: {},

  /**
   * Vérifie qu'une langue fait partie de la liste blanche.
   * @param {string} lang
   * @returns {boolean}
   */
  isSupportedLang(lang) {
    return M.supportedLangs.includes(lang);
  },

  /**
   * Charge les visites actives dans une langue (mise en cache pour la durée de la page).
   * @param {string} lang
   * @returns {Promise<Array<Object>>}
   */
  async loadTours(lang) {
    if (M.toursByLang[lang]) {
      return M.toursByLang[lang];
    }

    const response = await fetch(`/api/tours?lang=${encodeURIComponent(lang)}`, {
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      throw new Error(`Tours request failed (${response.status})`);
    }

    const tours = await response.json();
    M.toursByLang[lang] = Array.isArray(tours) ? tours : [];

    return M.toursByLang[lang];
  },

  /** @type {Array<string>} Filtres valides (liste blanche pour la valeur lue dans le cookie) */
  filterTypes: ['all', 'private', 'small', 'school'],

  /**
   * Mémorise le filtre de visites dans un cookie (un an, SameSite=Lax).
   * @param {string} groupType
   */
  saveFilter(groupType) {
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';

    document.cookie = `tour_filter=${groupType}; Max-Age=31536000; Path=/; SameSite=Lax${secure}`;
  },

  /**
   * Relit le filtre mémorisé dans le cookie ('all' si absent ou invalide).
   * @returns {string}
   */
  /** @type {string} Filtre affiché en ce moment (all, private, small ou school) */
  activeFilter: 'all',

  loadFilter() {
    const match = document.cookie.match(/(?:^|;\s*)tour_filter=([a-z]+)/);

    return match && M.filterTypes.includes(match[1]) ? match[1] : 'all';
  },

  /**
   * Filtre les visites par type de groupe (private, small, school ou all).
   * @param {Array<Object>} tours
   * @param {string} groupType
   * @returns {Array<Object>}
   */
  filterTours(tours, groupType) {
    // « Toutes les visites » : chaque visite une seule fois, même si elle est proposée dans plusieurs catégories
    if (groupType === 'all') {
      return tours;
    }

    return tours.filter((tour) => M.offerFor(tour, groupType) !== null);
  },

  /**
   * Offre d'une visite dans une catégorie.
   * @param {Object} tour
   * @param {string} groupType
   * @returns {{group_type: string, capacity: number}|null}
   */
  offerFor(tour, groupType) {
    return (tour.offers || []).find((offer) => offer.group_type === groupType) || null;
  },

  /**
   * Capacité à afficher sur la carte : rien dans « Toutes les visites », celle de la catégorie sinon ("5 pers.").
   * @param {Object} tour
   * @param {string} groupType
   * @param {string} persons Abréviation de « personnes »
   * @returns {string}
   */
  cardCapacity(tour, groupType, persons) {
    const offer = groupType === 'all' ? null : M.offerFor(tour, groupType);

    return offer ? `${offer.capacity} ${persons}` : '';
  },

  /**
   * Capacité à afficher dans le détail d'une visite.
   * Depuis une catégorie : sa capacité ("5 pers."). Depuis « Toutes les visites » : la liste par catégorie ("Petit groupe : 5 · Scolaire : 30").
   * @param {Object} tour
   * @param {string} groupType Filtre actif
   * @param {{persons: string, format: string, names: Object<string, string>}} labels
   * @returns {string}
   */
  modalCapacity(tour, groupType, labels) {
    const offers = tour.offers || [];

    if (groupType !== 'all' && M.offerFor(tour, groupType)) {
      return M.cardCapacity(tour, groupType, labels.persons);
    }

    if (offers.length === 0) return '-';

    return offers
      .map((offer) => M.format(labels.format, { group: labels.names[offer.group_type] || offer.group_type, capacity: offer.capacity }))
      .join(' · ');
  },

  /**
   * Retrouve un élément par son identifiant (comparaison en texte, l'id du DOM est une chaîne).
   * @param {Array<Object>} list
   * @param {string} id
   * @returns {Object|undefined}
   */
  findById(list, id) {
    return list.find((item) => String(item.id) === String(id));
  },

  /**
   * Remplace les marqueurs {nom} d'un texte.
   * @param {string} text
   * @param {Object<string, string|number>} params
   * @returns {string}
   */
  format(text, params = {}) {
    return Object.entries(params).reduce((carry, [key, value]) => carry.split(`{${key}}`).join(String(value)), String(text || ''));
  },

  /**
   * Photos du carrousel d'une visite : la photo principale puis les photos supplémentaires (sans doublon).
   * @param {Object} tour Visite renvoyée par /api/tours
   * @returns {Array<{src: string, width: number|null, height: number|null}>}
   */
  tourSlides(tour) {
    const main = tour.image ? [{ src: tour.image, width: tour.image_width, height: tour.image_height }] : [];
    const extra = Array.isArray(tour.gallery) ? tour.gallery : [];

    // Une photo choisie à la fois comme principale et dans la liste n'est affichée qu'une fois
    return [...main, ...extra].filter((slide, index, all) => slide.src && all.findIndex((other) => other.src === slide.src) === index);
  },

  /**
   * Rang de la photo à afficher après un clic sur une flèche : on reboucle au début ou à la fin.
   * @param {number} index Photo affichée
   * @param {number} delta -1 (précédente) ou +1 (suivante)
   * @param {number} total Nombre de photos
   * @returns {number}
   */
  carouselTarget(index, delta, total) {
    return total === 0 ? 0 : (index + delta + total) % total;
  },

  /**
   * Envoie le formulaire de contact.
   * @param {FormData} formData Champs du formulaire
   * @param {string} csrfToken Jeton CSRF signé fourni par la page
   * @param {string} fallbackMessage Message affiché si le serveur est injoignable
   * @returns {Promise<{success: boolean, message: string}>}
   */
  async sendMessage(formData, csrfToken, fallbackMessage) {
    try {
      const response = await fetch('/api/messages', {
        method: 'POST',
        headers: { Accept: 'application/json', 'X-CSRF-Token': csrfToken },
        body: formData,
      });
      const answer = await response.json();

      return { success: Boolean(answer.success), message: String(answer.message || fallbackMessage) };
    } catch (error) {
      return { success: false, message: fallbackMessage };
    }
  },

  /**
   * Valide l'apparence envoyée par l'administration à l'aperçu (page en mode ?preview=1).
   * Seuls les messages de la même origine et les valeurs en liste blanche sont acceptés.
   * @param {any} data Contenu du message
   * @param {string} origin Origine de l'expéditeur
   * @param {string} expectedOrigin Origine de la page
   * @returns {Object|null} Apparence nettoyée, null si le message est refusé
   */
  readPreviewMessage(data, origin, expectedOrigin) {
    if (origin !== expectedOrigin || !data || data.type !== 'bt-design-preview') return null;

    // Couleur hexadécimale, transparent, ou renvoi vers une autre variable du site
    const colorPattern = /^(#[0-9a-f]{6}|transparent|var\(--ui-[a-z-]+\))$/i;
    const colors = Object.fromEntries(
      Object.entries(data.colors || {}).filter(([key, value]) => /^[a-z-]+$/.test(key) && typeof value === 'string' && colorPattern.test(value)),
    );
    const readFont = (font) => {
      const valid = font
        && /^[A-Za-z0-9 ]+$/.test(font.family)
        && ['serif', 'sans-serif'].includes(font.fallback)
        && /^\d{3,4} \d{3,4}$/.test(font.weight)
        && /^\/assets\/fonts\/[A-Za-z0-9-]+\.woff2$/.test(font.url);

      return valid ? { family: font.family, fallback: font.fallback, weight: font.weight, url: font.url } : null;
    };
    const fonts = { heading: readFont(data.fonts && data.fonts.heading), body: readFont(data.fonts && data.fonts.body) };
    const radius = data.radius || {};
    const photos = Array.isArray(data.photos) ? data.photos.filter((url) => typeof url === 'string' && /^\/assets\/(images|uploads)\/[A-Za-z0-9._%-]+$/.test(url)) : [];

    return {
      colors,
      fonts,
      textSize: ['90', '100', '110', '120'].includes(data.textSize) ? data.textSize : '100',
      radius: {
        button: ['initial', '0', '0.5rem', '9999px'].includes(radius.button) ? radius.button : 'initial',
        card: ['16px', '0', '8px', '24px'].includes(radius.card) ? radius.card : '16px',
      },
      photos,
    };
  },
};
