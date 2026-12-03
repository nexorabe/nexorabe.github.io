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
  /* ---------- accueil multilingue ----------
     On lit la langue du navigateur, pas la position : rien n'est envoye
     a un service exterieur, et c'est plus fiable qu'une adresse IP. */
  var SALUTS = {
    fr: "Bienvenue chez Nexora",      nl: "Welkom bij Nexora",
    en: "Welcome to Nexora",          de: "Willkommen bei Nexora",
    es: "Bienvenido a Nexora",        it: "Benvenuto da Nexora",
    pt: "Bem-vindo à Nexora",         tr: "Nexora'ya hoş geldiniz",
    pl: "Witamy w Nexora",            ro: "Bun venit la Nexora",
    ru: "Добро пожаловать в Nexora",  uk: "Ласкаво просимо до Nexora",
    ar: "مرحبا بك في Nexora",          zh: "欢迎来到 Nexora",
    ja: "Nexora へようこそ",            el: "Καλώς ήρθατε στη Nexora"
  };

  var accueil = document.getElementById("accueil");
  if (accueil) {
    var dejaVu = false;
    try { dejaVu = sessionStorage.getItem("nexora-accueil") === "1"; } catch (e) { dejaVu = false; }

    if (!dejaVu) {
      var langue = (navigator.language || "fr").slice(0, 2).toLowerCase();
      var salut = SALUTS[langue] || SALUTS.fr;
      var cible = document.getElementById("accueil-salut");
      cible.textContent = salut;
      if (langue === "ar") { cible.setAttribute("dir", "rtl"); }
      accueil.hidden = false;

      var parti = false;
      var partir = function () {
        if (parti) { return; }
        parti = true;
        accueil.classList.add("part");
        try { sessionStorage.setItem("nexora-accueil", "1"); } catch (e) { /* mode prive */ }
        setTimeout(function () { accueil.hidden = true; }, 700);
      };
      accueil.addEventListener("click", partir);
      document.addEventListener("keydown", partir, { once: true });
      setTimeout(partir, 2200);
    }
  }

  /* ---------- le N de Nexora en relief, dessine sur canvas ----------
     Pas de bibliotheque 3D : 24 faces projetees a la main, quelques
     centaines d'octets au lieu des 600 Ko d'un moteur complet. */
  var toile = document.getElementById("relief3d");
  var mouvementOk = !window.matchMedia || !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (toile && toile.getContext && mouvementOk) {
    var ctx = toile.getContext("2d");

    // Les 4 parallelogrammes du logo, en coordonnees d'origine (806 x 786)
    var QUADS = [
      [[0, 125], [210, 230], [210, 785], [0, 680]],
      [[215, 15], [480, 148], [480, 361], [215, 228]],
      [[350, 440], [615, 573], [615, 786], [350, 653]],
      [[605, 0], [806, 100], [806, 658], [605, 558]]
    ];
    var EPAISSEUR = 0.075;
    var points = [], faces = [];

    QUADS.forEach(function (q) {
      var base = points.length;
      [-EPAISSEUR / 2, EPAISSEUR / 2].forEach(function (z) {
        q.forEach(function (p) {
          points.push([(p[0] - 403) / 806, (p[1] - 393) / 806, z]);
        });
      });
      faces.push([base, base + 1, base + 2, base + 3]);
      faces.push([base + 7, base + 6, base + 5, base + 4]);
      for (var i = 0; i < 4; i++) {
        var j = (i + 1) % 4;
        faces.push([base + i, base + j, base + 4 + j, base + 4 + i]);
      }
    });

    var largeur = 0, hauteur = 0, dpr = 1;
    function dimensionner() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      largeur = toile.clientWidth;
      hauteur = toile.clientHeight;
      toile.width = Math.round(largeur * dpr);
      toile.height = Math.round(hauteur * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function couleur() {
      return getComputedStyle(document.documentElement).getPropertyValue("--texte").trim() || "#F2F4F6";
    }

    var debut = performance.now(), teinte = couleur();
    setInterval(function () { teinte = couleur(); }, 2000);

    function dessiner(maintenant) {
      if (!largeur || !hauteur) { dimensionner(); }
      var t = (maintenant - debut) / 1000;
      var ay = t * 0.42;
      var ax = Math.sin(t * 0.33) * 0.22;
      var taille = Math.min(largeur, hauteur) * 0.78;
      var cx = largeur * 0.72, cy = hauteur * 0.5;

      var cosY = Math.cos(ay), sinY = Math.sin(ay);
      var cosX = Math.cos(ax), sinX = Math.sin(ax);

      var proj = points.map(function (p) {
        var x = p[0] * cosY + p[2] * sinY;
        var z = -p[0] * sinY + p[2] * cosY;
        var y = p[1] * cosX - z * sinX;
        z = p[1] * sinX + z * cosX;
        var k = 2.6 / (2.6 + z);
        return [cx + x * taille * k, cy + y * taille * k, z];
      });

      ctx.clearRect(0, 0, largeur, hauteur);
      faces.map(function (f) {
        return { f: f, z: (proj[f[0]][2] + proj[f[1]][2] + proj[f[2]][2] + proj[f[3]][2]) / 4 };
      }).sort(function (a, b) { return b.z - a.z; }).forEach(function (o) {
        var f = o.f;
        ctx.beginPath();
        ctx.moveTo(proj[f[0]][0], proj[f[0]][1]);
        for (var i = 1; i < 4; i++) { ctx.lineTo(proj[f[i]][0], proj[f[i]][1]); }
        ctx.closePath();
        var profondeur = Math.max(0, Math.min(1, (0.5 - o.z) / 1.0));
        ctx.globalAlpha = 0.05 + profondeur * 0.1;
        ctx.fillStyle = teinte;
        ctx.fill();
        ctx.globalAlpha = 0.12 + profondeur * 0.22;
        ctx.strokeStyle = teinte;
        ctx.lineWidth = 1;
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
      requestAnimationFrame(dessiner);
    }

    dimensionner();
    window.addEventListener("resize", dimensionner);
    requestAnimationFrame(dessiner);
  }

  /* ---------- la maquette suit la souris, en relief ---------- */
  var scene = document.querySelector(".scene");
  if (scene && mouvementOk && window.matchMedia("(pointer: fine)").matches) {
    var navigateur = scene.querySelector(".navigateur");
    var mobile = scene.querySelector(".mobile");

    scene.addEventListener("pointermove", function (e) {
      var r = scene.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - 0.5;
      var py = (e.clientY - r.top) / r.height - 0.5;
      var tr = "rotateY(" + (px * 13).toFixed(2) + "deg) rotateX(" + (-py * 9).toFixed(2) + "deg)";
      if (navigateur) { navigateur.style.transform = tr + " translateZ(18px)"; }
      if (mobile) { mobile.style.transform = tr + " translateZ(55px)"; }
    });
    scene.addEventListener("pointerleave", function () {
      if (navigateur) { navigateur.style.transform = ""; }
      if (mobile) { mobile.style.transform = ""; }
    });
  }

  /* ================================================================
     ASSISTANT DE DEVIS
     Il ne devine rien : il pose des questions et applique le tarif
     affiche sur la page Forfaits. Aucune cle d'API, aucun appel
     exterieur, donc rien a payer et rien a faire fuiter.
     Si tu changes un prix sur le site, change-le aussi dans TARIF.
     ================================================================ */
  /* Tous ces montants sont HORS TVA, comme sur le site. */
  var TARIF = {
    essentiel: 100, pro: 150, mesure: 200,
    page: 20, logo: 40, texte: 15, maintenance: 10,
    domaine: 15, hebergement: 40,
    tva: 21
  };

  function euro(n) {
    var arrondi = Math.round(n * 100) / 100;
    var texte = (arrondi % 1 === 0) ? String(arrondi) : arrondi.toFixed(2).replace(".", ",");
    return texte + " €";
  }

  /* Adresse du serveur intermediaire (dossier serveur_nexora).
     Tant qu'elle est vide, l'assistant fonctionne en mode hors ligne :
     questions a boutons et FAQ, sans aucun appel reseau ni aucun cout.
     Une fois le serveur deploye, colle son adresse ici, par exemple
     "https://nexora-assistant.TON-COMPTE.workers.dev". */
  var IA_ENDPOINT = "";

  var QUESTIONS = [
    {
      cle: "besoin",
      q: "Bonjour. En une minute je vous donne une estimation du prix de votre site. Qu'est-ce qui vous amène ?",
      choix: [
        { t: "Je veux créer un site", v: "creer" },
        { t: "J'ai un site à refaire", v: "refonte" },
        { t: "J'ai juste une question", v: "question" }
      ]
    },
    {
      cle: "taille", si: "creer",
      q: "Combien de pages, à peu près ?",
      choix: [
        { t: "Une seule page qui présente tout", v: "essentiel" },
        { t: "Entre 2 et 5 pages", v: "pro" },
        { t: "Plus de 5 pages", v: "mesure" },
        { t: "Aucune idée", v: "pro" }
      ]
    },
    {
      cle: "logo", si: "creer",
      q: "Avez-vous déjà un logo ?",
      choix: [
        { t: "Oui, je l'ai", v: 0 },
        { t: "Non, il m'en faudrait un", v: 1 }
      ]
    },
    {
      cle: "textes", si: "creer",
      q: "Et les textes de votre site, vous les avez ?",
      choix: [
        { t: "Oui, je les écris", v: 0 },
        { t: "Non, écrivez-en 2 pages", v: 2 },
        { t: "Non, écrivez tout", v: 5 }
      ]
    },
    {
      cle: "suivi", si: "creer",
      q: "Dernière question : voulez-vous qu'on s'occupe du site après la livraison ? Mises à jour, sauvegardes et petites modifications.",
      choix: [
        { t: "Oui, prenez-le en charge", v: 1 },
        { t: "Non, je gère moi-même", v: 0 }
      ]
    }
  ];

  var FAQ = [
    { q: "Combien de temps pour avoir mon site ?",
      r: "Une semaine pour une page unique, deux à trois semaines pour un site de plusieurs pages, à partir du moment où vous nous avez transmis textes et photos." },
    { q: "Qu'est-ce qui est compris dans le prix ?",
      r: "L'affichage sur mobile, la configuration du domaine et de l'hébergement, le formulaire de contact, le référencement de base et la mise en ligne. Et le design : on ne facture pas le fait de faire quelque chose de beau." },
    { q: "Est-ce que je paie quelque chose chaque année ?",
      r: "Le forfait se paie une seule fois. Restent le nom de domaine, environ 15 € par an, et l'hébergement, à partir de 40 € par an. Vous les payez directement, à votre nom, sans marge de notre part." },
    { q: "Je pourrai modifier mon site moi-même ?",
      r: "Oui. À la livraison, 30 minutes en visio pour vous montrer comment changer un texte, une photo ou un prix, plus un mode d'emploi écrit." },
    { q: "Et si quelque chose ne marche pas après la livraison ?",
      r: "Les corrections de bugs sont gratuites pendant 30 jours après la mise en ligne." },
    { q: "Nexora, c'est une vraie entreprise ?",
      r: "Nexora est une mini-entreprise : un projet mené par des élèves, avec de vrais clients, de vrais devis et de vraies factures numérotées." }
  ];

  function construireAssistant() {
    var ouvrir = document.createElement("button");
    ouvrir.className = "ia-ouvrir";
    ouvrir.type = "button";
    ouvrir.setAttribute("aria-haspopup", "dialog");
    ouvrir.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8 8 0 0 1-8 8H7l-4 3v-5.5A8 8 0 1 1 21 12Z"/></svg>' +
      '<span>Estimer mon site</span>';
    document.body.appendChild(ouvrir);

    var panneau = document.createElement("div");
    panneau.className = "ia";
    panneau.id = "ia";
    panneau.setAttribute("role", "dialog");
    panneau.setAttribute("aria-label", "Assistant de devis Nexora");
    panneau.hidden = true;
    panneau.innerHTML =
      '<div class="ia-tete">' +
        '<img src="logo.png" alt="" width="804" height="781"><b>Nexora</b>' +
        '<button type="button" class="ia-fermer" aria-label="Fermer">&times;</button>' +
      '</div>' +
      '<div class="ia-corps" id="ia-corps"></div>' +
      '<p class="ia-note">Estimation indicative, calculée sur les tarifs affichés. Seul un devis écrit de Nexora fait foi.</p>';
    document.body.appendChild(panneau);

    var corps = panneau.querySelector("#ia-corps");
    var etat = {};
    var index = 0;
    var histoire = [];   // conversation envoyee au serveur, en mode connecte

    function bulle(texte, classe) {
      var d = document.createElement("div");
      d.className = classe;
      d.textContent = texte;
      corps.appendChild(d);
      corps.scrollTop = corps.scrollHeight;
      return d;
    }

    function proposer(choix, suite) {
      var zone = document.createElement("div");
      zone.className = "ia-choix";
      choix.forEach(function (c) {
        var b = document.createElement("button");
        b.type = "button";
        b.textContent = c.t;
        b.addEventListener("click", function () {
          zone.remove();
          bulle(c.t, "ia-vous");
          suite(c);
        });
        zone.appendChild(b);
      });
      corps.appendChild(zone);
      corps.scrollTop = corps.scrollHeight;
    }

    function suivante() {
      while (index < QUESTIONS.length) {
        var etape = QUESTIONS[index];
        index++;
        if (etape.si && etat.besoin !== etape.si) { continue; }
        var e = etape;
        bulle(e.q, "ia-dit");
        proposer(e.choix, function (c) {
          etat[e.cle] = c.v;
          if (e.cle === "besoin" && c.v === "refonte") { return refonte(); }
          if (e.cle === "besoin" && c.v === "question") { return questions(); }
          suivante();
        });
        return;
      }
      conclure();
    }

    function refonte() {
      bulle("Pour une refonte, on commence par un diagnostic écrit de votre site actuel : vitesse, affichage mobile, contenus, référencement. C'est gratuit et sans engagement.", "ia-dit");
      bulle("Le prix dépend de ce qu'on trouve, donc il se fixe après ce diagnostic. Envoyez-nous l'adresse de votre site et on vous répond sous 24 h.", "ia-dit");
      finir("Bonjour Nexora,\n\nJ'ai un site existant à refaire et je voudrais le diagnostic gratuit.\nVoici son adresse : \n\nMerci !");
    }

    function apresReponse() {
      var choix = [{ t: "J'ai une autre question", v: "encore" },
                   { t: "Estimer le prix de mon site", v: "devis" }];
      proposer(choix, function (d) {
        if (d.v === "encore") { return questions(); }
        etat = { besoin: "creer" };
        index = 1;
        suivante();
      });
    }

    function questions() {
      bulle("Bien sûr. Sur quoi porte votre question ?", "ia-dit");
      var choix = FAQ.map(function (f, i) { return { t: f.q, v: i }; });
      if (IA_ENDPOINT) { choix.push({ t: "Écrire ma propre question", v: "libre" }); }
      proposer(choix, function (c) {
        if (c.v === "libre") { return saisieLibre(); }
        bulle(FAQ[c.v].r, "ia-dit");
        apresReponse();
      });
    }

    /* ---------- question libre, via le serveur intermediaire ----------
       Le site n'a aucune cle : il parle au serveur, qui parle a Claude.
       Si le serveur ne repond pas, on retombe sur la FAQ a boutons. */
    function saisieLibre() {
      var zone = document.createElement("form");
      zone.className = "ia-saisie";
      zone.innerHTML =
        '<input type="text" maxlength="400" placeholder="Votre question…" aria-label="Votre question">' +
        '<button type="submit">Envoyer</button>';
      corps.appendChild(zone);
      var champ = zone.querySelector("input");
      var envoi = zone.querySelector("button");
      champ.focus();
      corps.scrollTop = corps.scrollHeight;

      zone.addEventListener("submit", function (e) {
        e.preventDefault();
        var texte = champ.value.trim();
        if (!texte) { return; }
        champ.disabled = true;
        envoi.disabled = true;
        zone.remove();
        bulle(texte, "ia-vous");
        interroger(texte);
      });
    }

    function interroger(texte) {
      var attente = document.createElement("div");
      attente.className = "ia-dit ia-attente";
      attente.innerHTML = "<span></span><span></span><span></span>";
      corps.appendChild(attente);
      corps.scrollTop = corps.scrollHeight;

      histoire.push({ role: "user", content: texte });

      var controleur = new AbortController();
      var delai = setTimeout(function () { controleur.abort(); }, 25000);

      fetch(IA_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: histoire }),
        signal: controleur.signal
      }).then(function (r) {
        return r.json().then(function (d) { return { ok: r.ok, d: d }; });
      }).then(function (res) {
        clearTimeout(delai);
        attente.remove();
        if (!res.ok || !res.d.texte) {
          bulle(res.d && res.d.erreur
            ? res.d.erreur
            : "L'assistant ne répond pas. Écrivez à @nexorabe sur Instagram, on répond sous 24 h.", "ia-dit");
          histoire.pop();
          return apresReponse();
        }
        bulle(res.d.texte, "ia-dit");
        histoire.push({ role: "assistant", content: res.d.texte });
        proposer([
          { t: "Poser une autre question", v: "libre" },
          { t: "Estimer le prix de mon site", v: "devis" }
        ], function (d) {
          if (d.v === "libre") { return saisieLibre(); }
          etat = { besoin: "creer" };
          index = 1;
          suivante();
        });
      }).catch(function () {
        clearTimeout(delai);
        attente.remove();
        histoire.pop();
        bulle("Je n'arrive pas à joindre l'assistant. Voici les questions les plus fréquentes.", "ia-dit");
        questions();
      });
    }

    function conclure() {
      var lignes = [];
      var base = {
        essentiel: ["Forfait Essentiel, une page", TARIF.essentiel],
        pro: ["Forfait Professionnel, jusqu'à 5 pages", TARIF.pro],
        mesure: ["Forfait Sur mesure, pages illimitées", TARIF.mesure]
      }[etat.taille] || ["Forfait Professionnel", TARIF.pro];
      lignes.push(base);

      if (etat.logo) { lignes.push(["Logo et identité visuelle", TARIF.logo]); }
      if (etat.textes) {
        lignes.push(["Rédaction de " + etat.textes + " page" + (etat.textes > 1 ? "s" : ""), TARIF.texte * etat.textes]);
      }

      var total = lignes.reduce(function (s, l) { return s + l[1]; }, 0);

      bulle("Voilà votre estimation.", "ia-dit");

      var carte = document.createElement("div");
      carte.className = "ia-devis";
      lignes.forEach(function (l) {
        var d = document.createElement("div");
        d.className = "l";
        d.innerHTML = "<b></b><span></span>";
        d.children[0].textContent = l[0];
        d.children[1].textContent = euro(l[1]);
        carte.appendChild(d);
      });

      // Les tarifs sont hors TVA : on montre aussi ce que le client paiera.
      var tva = total * TARIF.tva / 100;
      var aPayer = total + tva;

      function sousLigne(libelle, montant) {
        var d = document.createElement("div");
        d.className = "l";
        d.innerHTML = "<b></b><span></span>";
        d.children[0].textContent = libelle;
        d.children[1].textContent = euro(montant);
        carte.appendChild(d);
      }
      sousLigne("Total hors TVA", total);
      sousLigne("TVA " + TARIF.tva + " %", tva);

      var tot = document.createElement("div");
      tot.className = "total";
      tot.innerHTML = "<span>À payer</span><span></span>";
      tot.children[1].textContent = euro(aPayer);
      carte.appendChild(tot);

      var apres = document.createElement("p");
      apres.className = "apres";
      var recurrent = "À prévoir en plus chaque année : nom de domaine environ " + TARIF.domaine +
                      " €, hébergement à partir de " + TARIF.hebergement +
                      " €. Vous les payez directement au registrar et à l'hébergeur, à votre nom.";
      if (etat.suivi) {
        recurrent += " Vous avez aussi demandé le suivi : " + TARIF.maintenance + " € hors TVA par mois, soit " +
                     euro(TARIF.maintenance * (1 + TARIF.tva / 100)) + " par mois, sans engagement.";
      }
      apres.textContent = recurrent;
      carte.appendChild(apres);
      corps.appendChild(carte);

      var detail = lignes.map(function (l) { return "- " + l[0] + " : " + euro(l[1]) + " hors TVA"; }).join("\n");
      finir("Bonjour Nexora,\n\nJ'ai utilisé votre estimateur sur le site.\n\n" + detail +
            "\nTotal hors TVA : " + euro(total) +
            "\nTVA " + TARIF.tva + " % : " + euro(tva) +
            "\nÀ payer : " + euro(aPayer) +
            (etat.suivi ? "\nAvec le suivi mensuel à " + euro(TARIF.maintenance) + " hors TVA par mois." : "") +
            "\n\nVoici mon activité : \n\nPouvez-vous me confirmer ce prix et le délai ? Merci.");
    }

    function finir(message) {
      var pied = document.createElement("div");
      pied.className = "ia-pied";

      var copier = document.createElement("button");
      copier.type = "button";
      copier.className = "mini-action";
      copier.textContent = "Copier ma demande";
      copier.addEventListener("click", function () {
        var zone = document.createElement("textarea");
        zone.value = message;
        zone.style.position = "fixed";
        zone.style.opacity = "0";
        document.body.appendChild(zone);
        zone.select();
        var ok = false;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(message).then(function () {
            copier.textContent = "Copié";
          }, function () {
            try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
            copier.textContent = ok ? "Copié" : "Sélectionnez le texte";
          });
        } else {
          try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
          copier.textContent = ok ? "Copié" : "Sélectionnez le texte";
        }
        setTimeout(function () { document.body.removeChild(zone); }, 100);
        setTimeout(function () { copier.textContent = "Copier ma demande"; }, 2200);
      });

      var insta = document.createElement("a");
      insta.className = "mini-action";
      insta.href = "https://www.instagram.com/nexorabe/";
      insta.target = "_blank";
      insta.rel = "noopener";
      insta.textContent = "Envoyer sur Instagram";

      var recommencer = document.createElement("button");
      recommencer.type = "button";
      recommencer.className = "mini-action";
      recommencer.textContent = "Recommencer";
      recommencer.addEventListener("click", function () {
        corps.innerHTML = "";
        pied.remove();
        etat = {};
        index = 0;
        suivante();
      });

      pied.appendChild(copier);
      pied.appendChild(insta);
      pied.appendChild(recommencer);
      panneau.appendChild(pied);
      corps.scrollTop = corps.scrollHeight;
    }

    ouvrir.addEventListener("click", function () {
      panneau.hidden = false;
      ouvrir.hidden = true;
      if (!corps.children.length) { suivante(); }
    });
    panneau.querySelector(".ia-fermer").addEventListener("click", function () {
      panneau.hidden = true;
      ouvrir.hidden = false;
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !panneau.hidden) {
        panneau.hidden = true;
        ouvrir.hidden = false;
      }
    });
  }

  construireAssistant();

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
