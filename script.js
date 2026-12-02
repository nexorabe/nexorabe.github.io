/* =====================================================================
   NEXORA - script commun a toutes les pages.
   Trois choses seulement : le menu mobile, les boutons "copier",
   et le generateur de message de la page contact.
   ===================================================================== */
(function () {
  "use strict";

  /* ---------- menu mobile ---------- */
  var bascule = document.querySelector(".barre-bascule");
  var menu = document.getElementById("menu-mobile");
  if (bascule && menu) {
    bascule.addEventListener("click", function () {
      var ouvert = menu.classList.toggle("est-ouvert");
      bascule.setAttribute("aria-expanded", ouvert ? "true" : "false");
    });
  }

  /* ---------- copier une valeur affichee ---------- */
  function copier(texte, dire) {
    function secours() {
      try {
        var zone = document.createElement("textarea");
        zone.value = texte;
        zone.setAttribute("readonly", "");
        zone.style.position = "fixed";
        zone.style.opacity = "0";
        document.body.appendChild(zone);
        zone.select();
        document.execCommand("copy");
        document.body.removeChild(zone);
        dire("Copié.");
      } catch (e) {
        dire("Copie impossible : sélectionnez le texte à la main.");
      }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texte).then(function () { dire("Copié."); }, secours);
    } else {
      secours();
    }
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-copier]"), function (bouton) {
    var libelle = bouton.textContent;
    bouton.addEventListener("click", function () {
      var cible = document.getElementById(bouton.getAttribute("data-copier"));
      copier(cible ? cible.textContent.trim() : "", function (msg) {
        bouton.textContent = (msg === "Copié.") ? "Copié" : libelle;
        setTimeout(function () { bouton.textContent = libelle; }, 1800);
      });
    });
  });

  /* ---------- generateur de message (page contact) ---------- */
  var form = document.getElementById("brief");
  if (!form) { return; }

  var resultat = document.getElementById("resultat");
  var sortie = document.getElementById("message-pret");
  var etat = document.getElementById("etat");

  function dire(msg) { etat.textContent = msg; }
  function valeur(id) {
    var el = document.getElementById(id);
    return el ? el.value.trim() : "";
  }

  // Si on arrive depuis une carte de forfait (contact.html#devis?... non : #forfait-pro),
  // on preselectionne le forfait demande.
  var prechoix = { "forfait-essentiel": "Essentiel", "forfait-pro": "Professionnel", "forfait-mesure": "Sur mesure", "forfait-refonte": "Refonte d'un site existant" };
  var choix = prechoix[(window.location.hash || "").replace("#", "")];
  if (choix) {
    var liste = document.getElementById("champ-forfait");
    if (liste) {
      Array.prototype.forEach.call(liste.options, function (opt) {
        if (opt.value === choix) { liste.value = choix; }
      });
    }
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    var nom = valeur("champ-nom");
    var forfait = valeur("champ-forfait");
    var budget = valeur("champ-budget");
    var delai = valeur("champ-delai");
    var desc = valeur("champ-description");

    var lignes = [
      "Bonjour Nexora,",
      "",
      nom ? ("Je m'appelle " + nom + ".") : "Je vous contacte au sujet d'un site web.",
      "Forfait visé : " + forfait + ".",
      "Budget envisagé : " + budget + ".",
      "Échéance : " + delai + ".",
      "",
      desc ? desc : "Je vous explique mon activité de vive voix si c'est plus simple.",
      "",
      "Pouvez-vous me dire si c'est faisable et sous quel délai ? Merci."
    ];

    sortie.textContent = lignes.join("\n");
    resultat.hidden = false;
    dire("Message prêt. Copiez-le, puis envoyez-le en message privé sur Instagram.");
    resultat.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  var boutonCopie = document.getElementById("copier-message");
  if (boutonCopie) {
    boutonCopie.addEventListener("click", function () { copier(sortie.textContent, dire); });
  }
})();
