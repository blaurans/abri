/* ==========================================================================
   Abri — calculs d'inventaire et de péremption (volet « Réserve »).
   Module de logique pure : UMD (Node + Abri.stockCalc), sans DOM.

   Règles de péremption :
   - les dates sont comparées en jour civil AAAA-MM-JJ (UTC, pas de fuseau) ;
   - `expired`  : date de péremption passée (avant aujourd'hui) ;
   - `soon`     : péremption dans les 60 jours, aujourd'hui inclus
                  (60 jours après aujourd'hui = « bientôt », 61 = « ok ») ;
   - `ok`       : date valide au-delà de l'horizon, ou seuil d'alerte
                  personnalisé dépassé (le seuil prime sur l'horizon) ;
   - `none`     : pas de date (ou date invalide, ignorée).
   ========================================================================== */
(function (root) {
  'use strict';

  /** Horizon « bientôt » : 60 jours, aujourd'hui inclus. */
  var JOURS_BIENTOT = 60;

  /** Catégories proposées (libellés libres pour les autres). */
  var CATEGORIES = ['Eau', 'Conserves', 'Féculents', 'Protéines', 'Autre'];

  /* ---------- Dates ---------- */

  /**
   * Valide une date civile AAAA-MM-JJ réellement existante.
   * Renvoie la date normalisée (jours depuis l'époque, UTC) ou null.
   */
  function validerDateISO(iso) {
    if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
    var p = iso.split('-').map(Number);
    var y = p[0], m = p[1], d = p[2];
    if (m < 1 || m > 12 || d < 1 || d > 31) return null;
    var ms = Date.UTC(y, m - 1, d);
    var dt = new Date(ms);
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
    return Math.round(ms / 86400000);
  }

  /** Jours entiers entre deux dates valides (b - a). */
  function joursEntre(a, b) {
    return b - a;
  }

  /** Date ISO (AAAA-MM-JJ) de « aujourd'hui » ; tolère Date, sinon null. */
  function aujourdhuiISO(maintenant) {
    var d = maintenant instanceof Date ? maintenant : new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var j = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + j;
  }

  /* ---------- Statut de péremption ---------- */

  /**
   * Statut d'un article par rapport à aujourd'hui.
   * @param {string} datePeremption — AAAA-MM-JJ facultative (null/'' → 'none')
   * @param {string} aujourdHui     — AAAA-MM-JJ de référence (défaut : today)
   * @param {object} [opts]
   *   horizonJours — nombre de jours « bientôt » (défaut 60, aujourd'hui inclus)
   * @returns {'expired'|'soon'|'ok'|'none'}
   */
  function statutPeremption(datePeremption, aujourdHui, opts) {
    var horizon = opts && Number.isFinite(opts.horizonJours) && opts.horizonJours >= 0
      ? opts.horizonJours : JOURS_BIENTOT;
    if (datePeremption == null || datePeremption === '') return 'none';
    var p = validerDateISO(datePeremption);
    var a = validerDateISO(aujourdHui == null ? aujourdhuiISO() : aujourdHui);
    if (p == null || a == null) return 'none'; // date invalide : ignorée
    if (p < a) return 'expired';
    if (p - a <= horizon) return 'soon';
    return 'ok';
  }

  /**
   * Libellé lisible d'un statut pour l'interface.
   * @returns {{ label: string, tone: string }} tone : 'danger'|'warn'|'ok'|'none'
   */
  function labelStatut(statut) {
    switch (statut) {
      case 'expired': return { label: 'Expiré', tone: 'danger' };
      case 'soon': return { label: 'Bientôt à consommer', tone: 'warn' };
      case 'ok': return { label: 'OK', tone: 'ok' };
      default: return { label: 'Sans date', tone: 'none' };
    }
  }

  /* ---------- Normalisation d'article ---------- */

  /** Entier positif borné (quantités en nombre entier de unités). */
  function entier(value, min, max, fallback) {
    if (value === null || value === undefined || value === '') return fallback;
    var n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    n = Math.round(n);
    if (n < min) n = min;
    if (n > max) n = max;
    return n;
  }

  /**
   * Normalise un article de l'inventaire.
   * @param {object} item { id, nom, categorie, quantite, unite, peremption, emplacement, seuil }
   *   seuil : entier 0..3650 (facultatif) — jours restants sous lesquels l'article
   *           passe en alerte, indépendamment de l'horizon de 60 jours.
   * Renvoie un article nettoyé ; `nom` vide → null (article inutilisable).
   */
  function normaliserArticle(item) {
    var it = item && typeof item === 'object' ? item : {};
    var nom = String(it.nom == null ? '' : it.nom).trim().slice(0, 80);
    if (!nom) return null;
    var categorie = CATEGORIES.indexOf(it.categorie) !== -1 ? it.categorie : 'Autre';
    var unite = String(it.unite == null ? '' : it.unite).trim().slice(0, 12) || 'unité';
    var peremption = validerDateISO(it.peremption) != null ? String(it.peremption) : '';
    var emplacement = String(it.emplacement == null ? '' : it.emplacement).trim().slice(0, 60);
    var seuil = it.seuil == null || it.seuil === '' || !Number.isFinite(Number(it.seuil))
      ? null : entier(it.seuil, 0, 3650, null);
    return {
      id: it.id != null ? String(it.id) : null,
      nom: nom,
      categorie: categorie,
      quantite: entier(it.quantite, 0, 1000000, 1),
      unite: unite,
      peremption: peremption,
      emplacement: emplacement,
      seuil: seuil
    };
  }

  /**
   * Statut complet d'un article normalisé : péremption par défaut (horizon
   * 60 jours), ou seuil d'alerte personnalisé lorsqu'il est défini : le seuil
   * remplace alors l'horizon (« bientôt » dès que restants ≤ seuil).
   * @returns {'expired'|'soon'|'ok'|'none'}
   */
  function statutArticle(article, aujourdHui, opts) {
    var a = article && typeof article === 'object' ? article : {};
    var o = opts || {};
    if (a.seuil != null && Number.isFinite(Number(a.seuil)) && Number(a.seuil) >= 0) {
      o = { horizonJours: Number(a.seuil) };
    }
    return statutPeremption(a.peremption, aujourdHui, o);
  }

  /* ---------- Tri et résumé ---------- */

  /**
   * Trie par péremption : expirés et « bientôt » d'abord (date la plus proche
   * en tête), puis les dates lointaines, puis les articles sans date.
   * À égalité de statut, tri alphabétique par nom. Ne mute pas le tableau.
   */
  function trierParPeremption(articles, aujourdHui, opts) {
    var liste = (Array.isArray(articles) ? articles : []).slice();
    var rang = { expired: 0, soon: 1, ok: 2, none: 3 };
    var jour = { expired: -1, soon: 0, ok: 1, none: 2 };
    liste.sort(function (a, b) {
      var sa = statutArticle(a, aujourdHui, opts);
      var sb = statutArticle(b, aujourdHui, opts);
      var ra = rang[sa], rb = rang[sb];
      if (ra !== rb) return ra - rb;
      var pa = validerDateISO(a.peremption);
      var pb = validerDateISO(b.peremption);
      if (pa != null && pb != null && pa !== pb) return pa - pb;
      return String(a.nom || '').localeCompare(String(b.nom || ''), 'fr');
    });
    return liste;
  }

  /**
   * Résumé de l'inventaire : compteurs et liste « à consommer en priorité ».
   * @returns {{ articles:number, expires:number, bientot:number, sansDate:number,
   *             ok:number, priorite:object[] }}
   */
  function resume(items, aujourdHui, opts) {
    var liste = Array.isArray(items) ? items : [];
    var compte = { articles: liste.length, expired: 0, soon: 0, ok: 0, none: 0 };
    var priorite = [];
    liste.forEach(function (it) {
      var s = statutArticle(it, aujourdHui, opts);
      compte[s] += 1;
      if (s === 'expired' || s === 'soon') {
        priorite.push({ article: it, statut: s, reste: resteJours(it.peremption, aujourdHui) });
      }
    });
    priorite = trierParPeremption(priorite.map(function (p) { return p.article; }), aujourdHui, opts)
      .map(function (it) {
        return {
          article: it,
          statut: statutArticle(it, aujourdHui, opts),
          reste: resteJours(it.peremption, aujourdHui)
        };
      });
    return {
      articles: compte.articles,
      expires: compte.expired,
      bientot: compte.soon,
      ok: compte.ok,
      sansDate: compte.none,
      priorite: priorite
    };
  }

  /** Jours restants avant péremption (négatif si passé) ; null si pas de date. */
  function resteJours(datePeremption, aujourdHui) {
    var p = validerDateISO(datePeremption);
    var a = validerDateISO(aujourdHui == null ? aujourdhuiISO() : aujourdHui);
    if (p == null || a == null) return null;
    return joursEntre(a, p);
  }

  /* ---------- Export ---------- */

  var api = {
    JOURS_BIENTOT: JOURS_BIENTOT,
    CATEGORIES: CATEGORIES,
    validerDateISO: validerDateISO,
    aujourdhuiISO: aujourdhuiISO,
    statutPeremption: statutPeremption,
    statutArticle: statutArticle,
    labelStatut: labelStatut,
    resteJours: resteJours,
    normaliserArticle: normaliserArticle,
    trierParPeremption: trierParPeremption,
    resume: resume,
    entier: entier
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root.Abri) root.Abri.stockCalc = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);