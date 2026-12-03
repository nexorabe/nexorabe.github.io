/* ============================================================================
   AXEOR — L'ASSISTANT QUI RÉPOND AUX QUESTIONS DES VISITEURS
   ----------------------------------------------------------------------------
   Un particulier qui tombe sur ce site ne connaît pas forcément l'usinage.
   Ce panneau lui laisse poser sa question en français courant ; la réponse
   est écrite par Claude, à partir du dossier technique résumé plus bas.

   Comment ça marche, en trois temps :
     1. la page demande la capacité « sample » au lecteur (claude.use) ;
     2. si elle l'obtient, chaque question part avec le dossier devant elle,
        parce que le modèle n'a aucune mémoire d'un appel à l'autre : on lui
        renvoie toute la conversation à chaque fois ;
     3. la réponse arrive mot à mot (onText) et s'écrit dans la bulle.

   Deux cas où rien ne part : le site ouvert en local (pas de claude.use) ou
   un lecteur qui refuse la permission. Le panneau le dit au lieu de tourner
   dans le vide.

   Important : AXEOR est une entreprise inventée. Le dossier ci-dessous le
   précise au modèle, pour qu'il ne fasse jamais croire le contraire.
   ========================================================================= */
(function(){
  'use strict';

  /* --------------------------------------------------- le dossier technique
     Tout ce que l'assistant sait. Il n'a accès à rien d'autre : ni carnet de
     commandes, ni stock, ni dossier client. */
  var DOSSIER = [
    "Tu es l'assistant du site vitrine d'AXEOR Turbomachines.",
    '',
    "AVERTISSEMENT À RESPECTER : AXEOR est une entreprise INVENTÉE pour une démonstration de site web. Si on te demande si elle existe vraiment, dis-le franchement et simplement. Ne prétends jamais le contraire, n'invente pas de numéro de téléphone ni d'adresse de courriel, et ne confirme aucune commande.",
    '',
    "Spécialité de l'atelier (fiction, mais cohérente) :",
    "- Usinage de précision des pièces tournantes de turbomachines : roues de compresseur centrifuge, aubes et disques de turbine, rotors et arbres, carters et volutes.",
    "- Matières travaillées : Inconel 718, Ti-6Al-4V, duplex 2205, acier 17-4PH, AlSi10Mg.",
    "- Moyens : 48 machines à commande numérique dont 19 en 5 axes simultanés, rectifieuse entre pointes, salle de métrologie régulée à 20 °C ± 0,5 avec machine à mesurer tridimensionnelle, banc d'équilibrage ISO 1940-1 classe G1.",
    "- Précision : tolérance de ± 2 µm tenue en finition, concentricité 5 µm sur les portées, Cpk de 1,67 mesuré sur la cote critique.",
    "- Capacité : diamètre jusqu'à 1 900 mm, longueur jusqu'à 3 200 mm, séries de 1 à 400 pièces.",
    "- Certifications : ISO 9001, EN 9100 (aéronautique), ISO 14001.",
    "- Secteurs servis : énergie (41 %), aéronautique (24 %), chimie et pétrochimie (21 %), maritime (14 %).",
    "- Délai : réponse technique sous 48 h ouvrables, sur plan 2D ou fichier STEP.",
    '',
    'Forfaits affichés sur le site (montants indicatifs, hors taxes) :',
    "- Étude de faisabilité : 1 450 €, forfait. Relecture du plan, gamme d'usinage proposée, avis sous 5 jours ouvrables. Déduit de la commande si elle suit.",
    "- Prototype unitaire : à partir de 3 200 €. Une pièce, dossier de contrôle complet, 15 jours ouvrables.",
    "- Petite série qualifiée : à partir de 780 € la pièce, de 10 à 50 pièces. Étude de capabilité, Cpk documenté.",
    "- Série suivie : sur devis. Contrat annuel, stock de sécurité, livraison sous 48 h.",
    "- Options : traitement thermique, revêtement, équilibrage dynamique, contrôle par ressuage, urgence sous 72 h.",
    '',
    'Comment tu réponds :',
    "- En français, à des visiteurs qui ne connaissent pas forcément l'usinage : phrases courtes, et chaque terme technique expliqué en passant.",
    '- 120 mots au maximum. Pas de titres, pas de gras, pas plus de quatre lignes de liste.',
    "- Aucun prix ferme et aucun engagement : les montants ci-dessus sont indicatifs. Pour un chiffrage, tu renvoies vers la page de demande de devis.",
    "- Si la question ne touche ni l'usinage, ni les turbomachines, ni ce site, dis-le en une phrase et propose de revenir au sujet.",
    "- Pas de conseil juridique, médical ni financier."
  ].join('\n');

  var EXEMPLES = [
    "Qu'est-ce qu'une roue de compresseur ?",
    'Que veut dire une tolérance de ± 2 µm ?',
    "Vous usinez une pièce à l'unité ?",
    'Combien coûte un prototype ?',
    'Quelle différence entre 3 axes et 5 axes ?'
  ];

  var MAX_TOURS = 8;   /* on ne renvoie que les derniers échanges */

  /* ------------------------------------------------------------- le panneau */
  var fil = [];        /* [{role:'user'|'assistant', content:'…'}] */
  var api = null;      /* la capacité « sample », une fois obtenue */
  var envoi = false;

  var hote = document.getElementById('ia-hote');
  var flottant = !hote;

  var pan = document.createElement('section');
  pan.className = 'ia' + (flottant ? ' ia--flot' : ' ia--hote');
  pan.setAttribute('aria-label', 'Assistant AXEOR');
  pan.innerHTML =
    '<header class="ia__hd">' +
      '<span><b>Assistant AXEOR</b><em>Réponses écrites par une IA &middot; entreprise fictive</em></span>' +
      (flottant ? '<button type="button" class="ia__x" aria-label="Fermer l\'assistant">&times;</button>' : '<span></span>') +
    '</header>' +
    '<div class="ia__log" role="log" aria-live="polite"></div>' +
    '<div class="ia__sug"></div>' +
    '<form class="ia__fm">' +
      '<input type="text" autocomplete="off" aria-label="Votre question" placeholder="Votre question…">' +
      '<button type="submit">Envoyer</button>' +
    '</form>' +
    '<p class="ia__no">Vérification en cours…</p>';

  var jrn = pan.querySelector('.ia__log');
  var sug = pan.querySelector('.ia__sug');
  var fm = pan.querySelector('.ia__fm');
  var champ = pan.querySelector('.ia__fm input');
  var bouton = pan.querySelector('.ia__fm button');
  var note = pan.querySelector('.ia__no');

  /* ------------------------------------------------------- écrire une ligne
     Le texte vient du modèle : on le pose avec textContent, jamais en HTML. */
  function ligne(genre, texte){
    var d = document.createElement('div');
    d.className = 'ia__m ia__m--' + genre;
    d.textContent = texte;
    jrn.appendChild(d);
    jrn.scrollTop = jrn.scrollHeight;
    return d;
  }

  function propositions(){
    sug.textContent = '';
    EXEMPLES.forEach(function(q){
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = q;
      b.addEventListener('click', function(){ demander(q); });
      sug.appendChild(b);
    });
  }

  function verrou(bloque){
    envoi = bloque;
    champ.disabled = bloque;
    bouton.disabled = bloque;
    bouton.textContent = bloque ? '…' : 'Envoyer';
  }

  /* --------------------------------------------------- l'appel au modèle */
  function demander(q){
    q = (q || '').trim();
    if (!q || envoi) return;
    if (!api) return;

    sug.textContent = '';
    champ.value = '';
    ligne('q', q);
    fil.push({ role: 'user', content: q });
    if (fil.length > MAX_TOURS * 2) fil = fil.slice(-MAX_TOURS * 2);

    /* le modèle ne garde aucune mémoire : le dossier repart devant la
       première question de la conversation qu'on lui envoie */
    var msgs = fil.map(function(m, i){
      if (i === 0) return { role: m.role, content: DOSSIER + '\n\n--- Question du visiteur ---\n' + m.content };
      return { role: m.role, content: m.content };
    });

    var bulle = ligne('r', 'Réflexion…');
    bulle.classList.add('att');
    verrou(true);

    api(msgs, {
      modelTier: 'quick',
      onText: function(e){
        /* e.text contient TOUTE la réponse depuis le début, pas le morceau
           qui vient d'arriver : on remplace, on n'ajoute pas */
        bulle.classList.remove('att');
        bulle.textContent = e.text;
        jrn.scrollTop = jrn.scrollHeight;
      }
    }).then(function(r){
      bulle.classList.remove('att');
      bulle.textContent = r.text;
      fil.push({ role: 'assistant', content: r.text });
      verrou(false);
      champ.focus();
      jrn.scrollTop = jrn.scrollHeight;
    }, function(err){
      var code = (err && err.code) || '';
      bulle.classList.remove('att');
      if (err && err.text) {
        /* réponse coupée en route : on garde ce qui est arrivé */
        bulle.textContent = err.text;
        fil.push({ role: 'assistant', content: err.text });
      } else {
        bulle.remove();
        fil.pop();
      }
      if (code === 'not_granted') {
        ligne('sys', "L'assistant n'a pas l'autorisation de répondre sur cette page. Les autres pages du site fonctionnent normalement.");
        eteindre("Assistant refusé pour cette page");
      } else if (code === 'rate_limited') {
        ligne('err', 'Trop de questions à la suite. Laissez passer une minute avant de réessayer.');
        verrou(false);
      } else {
        ligne('err', "La réponse n'est pas arrivée. Réessayez dans un instant, ou passez par la demande de devis.");
        verrou(false);
      }
      jrn.scrollTop = jrn.scrollHeight;
    });
  }

  function eteindre(raison){
    verrou(true);
    champ.placeholder = 'Assistant indisponible';
    sug.textContent = '';
    note.textContent = raison;
  }

  fm.addEventListener('submit', function(e){
    e.preventDefault();
    demander(champ.value);
  });

  /* ------------------------------------------------- ouverture / fermeture */
  if (flottant) {
    pan.hidden = true;
    var appel = document.createElement('button');
    appel.type = 'button';
    appel.className = 'ia__bt';
    appel.setAttribute('aria-expanded', 'false');
    appel.innerHTML = '<i></i><span>Poser une question</span>';
    appel.addEventListener('click', function(){
      var ouvre = pan.hidden;
      pan.hidden = !ouvre;
      appel.setAttribute('aria-expanded', ouvre ? 'true' : 'false');
      appel.style.display = ouvre ? 'none' : '';
      if (ouvre && !champ.disabled) champ.focus();
    });
    pan.querySelector('.ia__x').addEventListener('click', function(){
      pan.hidden = true;
      appel.style.display = '';
      appel.setAttribute('aria-expanded', 'false');
      appel.focus();
    });
    document.addEventListener('keydown', function(e){
      if (e.key === 'Escape' && !pan.hidden) {
        pan.hidden = true;
        appel.style.display = '';
        appel.setAttribute('aria-expanded', 'false');
      }
    });
    document.body.appendChild(appel);
    document.body.appendChild(pan);
  } else {
    hote.appendChild(pan);
  }

  /* ----------------------------------------- obtenir la capacité, ou non
     claude.use met jusqu'à dix secondes à répondre, et peut rendre null :
     la page doit tenir sans, et s'allumer si elle l'obtient. */
  verrou(true);
  if (!window.claude || !window.claude.use) {
    eteindre('Assistant actif seulement sur le site publié');
    ligne('sys', "Cette copie du site tourne hors de claude.ai : l'assistant ne peut pas appeler le modèle, et aucune question n'est envoyée. Sur le site publié, il répond.");
  } else {
    window.claude.use('sample').then(function(s){
      if (!s) {
        eteindre('Assistant indisponible pour ce lecteur');
        ligne('sys', "L'assistant ne répond pas depuis cette vue du site. Les pages, elles, sont complètes.");
        return;
      }
      api = s;
      verrou(false);
      note.textContent = 'Réponses automatiques — ni devis, ni engagement';
      propositions();
      ligne('sys', "Posez votre question sur l'usinage, les pièces ou les forfaits. Les réponses sont écrites par une IA, à partir du dossier technique du site — et AXEOR est une entreprise inventée pour cette démonstration.");
    }, function(){
      eteindre('Assistant indisponible');
    });
  }
})();
