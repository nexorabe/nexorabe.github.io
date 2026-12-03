/* ============================================================================
   1. Interface : barre de navigation, cartes, copie, formulaire
   ========================================================================= */
(function(){
  document.documentElement.lang = 'fr';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var nav = document.getElementById('nav'), prog = document.getElementById('prog');

  function onScroll(){
    var y = window.scrollY || window.pageYOffset || 0;
    if (nav) nav.classList.toggle('is-stuck', y > 24);
    var h = document.documentElement.scrollHeight - window.innerHeight;
    if (prog) prog.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, y / h) : 0) + ')';
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* le relief au survol est composé par la boucle de profondeur (bloc 4) :
     un seul écrivain pour la propriété transform, sinon les deux se battent */
  void reduce;

  /* boutons copier */
  Array.prototype.forEach.call(document.querySelectorAll('.copy'), function(b){
    b.addEventListener('click', function(){
      var el = document.getElementById(b.getAttribute('data-copy'));
      if (!el) return;
      var txt = el.textContent.trim(), old = b.textContent;
      function flash(m){ b.textContent = m; setTimeout(function(){ b.textContent = old; }, 1700); }
      function fallback(){
        try {
          var r = document.createRange(); r.selectNodeContents(el);
          var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
          flash('Sélectionné');
        } catch (e) { flash('Indisponible'); }
      }
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(function(){ flash('Copié'); }, fallback);
        } else fallback();
      } catch (e) { fallback(); }
    });
  });

  /* formulaire : tout se passe dans la page */
  var f = document.getElementById('form-devis'), ok = document.getElementById('form-ok');
  if (f && ok) {
    f.addEventListener('submit', function(e){
      e.preventDefault();
      var soc = f.soc.value.trim(), nom = f.nom.value.trim(), mail = f.mail.value.trim();
      ok.hidden = false;
      if (!soc || !nom || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)) {
        ok.style.borderColor = 'var(--warn)'; ok.style.color = 'var(--warn)';
        ok.textContent = 'Il manque la société, le nom ou un courriel valide.';
        return;
      }
      ok.style.borderColor = ''; ok.style.color = '';
      ok.textContent = 'Demande préparée pour ' + soc + ' — récapitulatif : ' +
        f.type.value.toLowerCase() + '. Site de démonstration : aucun message n\'est envoyé.';
    });
  }
})();

/* ============================================================================
   2. Capabilité du procédé : histogramme des écarts mesurés
   ========================================================================= */
(function(){
  var host = document.getElementById('chart-cpk');
  if (!host) return;
  var MU = 1.0, SG = 2.2, TOL = 12, N = 120, BW = 2;

  function erf(x){
    var s = x < 0 ? -1 : 1; x = Math.abs(x);
    var t = 1 / (1 + 0.3275911 * x);
    var p = ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t
            - 0.284496736) * t + 0.254829592) * t;
    return s * (1 - p * Math.exp(-x * x));
  }
  function cdf(x){ return .5 * (1 + erf((x - MU) / (SG * Math.SQRT2))); }

  var W = 680, H = 316, L = 52, R = 16, T = 20, B = 56;
  var pw = W - L - R, ph = H - T - B, YMAX = 46;
  function X(v){ return L + (v + TOL) / (2 * TOL) * pw; }
  function Y(c){ return T + ph - (c / YMAX) * ph; }

  var bins = [], lo, c;
  for (lo = -TOL; lo < TOL - 1e-9; lo += BW) {
    c = Math.round(N * (cdf(lo + BW) - cdf(lo)));
    bins.push({ lo: lo, hi: lo + BW, c: c });
  }

  var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Histogramme de 120 ' +
    'mesures d\'alésage. La distribution est centrée à plus un micromètre, son étendue reste ' +
    'comprise entre moins six et plus neuf micromètres, pour une tolérance de plus ou moins douze.">';

  /* grille et axe des comptages */
  for (var g = 0; g <= 40; g += 10) {
    s += '<line x1="' + L + '" y1="' + Y(g).toFixed(1) + '" x2="' + (W - R) + '" y2="' +
         Y(g).toFixed(1) + '" stroke="#1b222b" stroke-width="1"/>' +
         '<text x="' + (L - 11) + '" y="' + (Y(g) + 3.6).toFixed(1) + '" text-anchor="end" ' +
         'font-family="IBM Plex Mono,monospace" font-size="10" fill="#68727d">' + g + '</text>';
  }
  s += '<text x="' + (L - 11) + '" y="' + (T - 7) + '" text-anchor="end" ' +
       'font-family="IBM Plex Mono,monospace" font-size="9" fill="#68727d" ' +
       'letter-spacing="1.4">PIÈCES</text>';

  /* barres */
  bins.forEach(function(b){
    if (!b.c) return;
    var x = X(b.lo) + 1.6, w = (X(b.hi) - X(b.lo)) - 3.2, y = Y(b.c);
    s += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) +
         '" height="' + (T + ph - y).toFixed(1) + '" fill="#c9a063" fill-opacity=".2" ' +
         'stroke="#c9a063" stroke-opacity=".8"/>' +
         '<text x="' + (x + w / 2).toFixed(1) + '" y="' + (y - 6).toFixed(1) + '" ' +
         'text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="9.5" ' +
         'fill="#9aa6b2">' + b.c + '</text>';
  });

  /* loi normale ajustée */
  var d = '';
  for (var i = 0; i <= 140; i++) {
    var xv = -TOL + 2 * TOL * i / 140;
    var pdf = Math.exp(-(xv - MU) * (xv - MU) / (2 * SG * SG)) / (SG * Math.sqrt(2 * Math.PI));
    d += (i ? ' L' : 'M') + X(xv).toFixed(1) + ' ' + Y(N * BW * pdf).toFixed(1);
  }
  s += '<path d="' + d + '" fill="none" stroke="#7fa8c9" stroke-width="1.3" stroke-opacity=".95"/>';

  /* moyenne et limites de tolérance */
  s += '<line x1="' + X(MU).toFixed(1) + '" y1="' + T + '" x2="' + X(MU).toFixed(1) + '" y2="' +
       (T + ph) + '" stroke="#c9a063" stroke-dasharray="4 3" stroke-width="1"/>' +
       '<text x="' + (X(MU) + 6).toFixed(1) + '" y="' + (T + 11) + '" ' +
       'font-family="IBM Plex Mono,monospace" font-size="9.5" fill="#e3c08a">moyenne +1,0 µm</text>';
  [[-TOL, 'start', 6, 'LSL −12 µm'], [TOL, 'end', -6, 'USL +12 µm']].forEach(function(o){
    s += '<line x1="' + X(o[0]).toFixed(1) + '" y1="' + (T - 4) + '" x2="' + X(o[0]).toFixed(1) +
         '" y2="' + (T + ph + 6) + '" stroke="#c4624e" stroke-width="1.2"/>' +
         '<text x="' + (X(o[0]) + o[2]) + '" y="' + (T + ph - 8) + '" text-anchor="' + o[1] +
         '" font-family="IBM Plex Mono,monospace" font-size="9.5" fill="#c4624e">' + o[3] + '</text>';
  });

  /* ligne de base et graduations */
  s += '<line x1="' + L + '" y1="' + (T + ph) + '" x2="' + (W - R) + '" y2="' + (T + ph) +
       '" stroke="#28323d" stroke-width="1"/>';
  [-12, -8, -4, 0, 4, 8, 12].forEach(function(v){
    s += '<line x1="' + X(v).toFixed(1) + '" y1="' + (T + ph) + '" x2="' + X(v).toFixed(1) +
         '" y2="' + (T + ph + 5) + '" stroke="#28323d"/>' +
         '<text x="' + X(v).toFixed(1) + '" y="' + (T + ph + 19) + '" text-anchor="middle" ' +
         'font-family="IBM Plex Mono,monospace" font-size="10" fill="#9aa6b2">' +
         (v > 0 ? '+' + v : v === 0 ? '0' : '−' + Math.abs(v)) + '</text>';
  });
  s += '<text x="' + (L + pw / 2) + '" y="' + (T + ph + 40) + '" text-anchor="middle" ' +
       'font-family="IBM Plex Mono,monospace" font-size="9.5" fill="#68727d" ' +
       'letter-spacing="1.4">ÉCART AU NOMINAL (µm)</text>';

  host.innerHTML = s + '</svg>';
})();


/* ============================================================================
   3. LE MONDE — une seule scène 3D pour toute la page.
   La pièce ne vit pas dans un encadré : elle occupe le fond, et le défilement
   déplace la caméra d'une section à l'autre. Chaque section décrit un état
   (angle, distance, point visé, objet montré, éclatement, voile) et le moteur
   interpole en continu entre l'état courant et le suivant.
   Tout est construit par le code : roue centrifuge, brut de forge, aube.
   ========================================================================= */
(function(){
  if (typeof THREE === 'undefined') return;   /* sans WebGL, les plans SVG restent */
  var cv = document.getElementById('world');
  if (!cv) return;
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  } catch (e) { return; }

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = function(){ return window.innerWidth < 980; };

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 760 ? 1.4 : 1.75));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.localClippingEnabled = true;
  /* le canevas EST le fond de la page : on le rend opaque, de la même encre
     que le corps du document. Indispensable pour le rendu en deux passes. */
  renderer.setClearColor(0x06080a, 1);

  /* ---------------------------------------------------------------- outils */
  function seal(g){
    var idx = g.index.array, p = g.attributes.position.array, v = 0, i, t;
    for (i = 0; i < idx.length; i += 3) {
      var a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
      var ax = p[a], ay = p[a + 1], az = p[a + 2];
      var bx = p[b], by = p[b + 1], bz = p[b + 2];
      var cx = p[c], cy = p[c + 1], cz = p[c + 2];
      v += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
    }
    if (v < 0) for (i = 0; i < idx.length; i += 3) { t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
    g.computeVertexNormals();
    g.userData.vol = Math.abs(v) / 6;
    return g;
  }
  function loft(NU, NV, pt){
    var pos = [], idx = [], i, j, q;
    for (i = 0; i <= NU; i++) for (j = 0; j < NV; j++) { q = pt(i / NU, j / NV); pos.push(q.x, q.y, q.z); }
    for (i = 0; i < NU; i++) for (j = 0; j < NV; j++) {
      var a = i * NV + j, b = i * NV + ((j + 1) % NV);
      var c = (i + 1) * NV + ((j + 1) % NV), d = (i + 1) * NV + j;
      idx.push(a, b, c, a, c, d);
    }
    [0, NU].forEach(function(row, k){
      var sx = 0, sy = 0, sz = 0, o, m;
      for (m = 0; m < NV; m++) { o = (row * NV + m) * 3; sx += pos[o]; sy += pos[o + 1]; sz += pos[o + 2]; }
      var ci = pos.length / 3; pos.push(sx / NV, sy / NV, sz / NV);
      for (m = 0; m < NV; m++) {
        var a2 = row * NV + m, b2 = row * NV + ((m + 1) % NV);
        if (k === 0) idx.push(ci, b2, a2); else idx.push(ci, a2, b2);
      }
    });
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    return seal(g);
  }
  function envTex(){
    var c = document.createElement('canvas'); c.width = 1024; c.height = 512;
    var x = c.getContext('2d');
    var bg = x.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, '#2b333c'); bg.addColorStop(.55, '#0c1015'); bg.addColorStop(1, '#05070a');
    x.fillStyle = bg; x.fillRect(0, 0, 1024, 512);
    function lamp(cx, cy, w, h, col, a){
      var R = Math.max(w, h);
      var gr = x.createRadialGradient(0, 0, 0, 0, 0, R);
      gr.addColorStop(0, col); gr.addColorStop(.55, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
      x.save(); x.globalAlpha = a; x.translate(cx, cy); x.scale(w / R, h / R);
      x.fillStyle = gr; x.beginPath(); x.arc(0, 0, R, 0, 6.2832); x.fill(); x.restore();
      x.globalAlpha = 1;
    }
    lamp(250, 140, 250, 80, 'rgba(255,246,230,.95)', .95);
    lamp(720, 115, 180, 60, 'rgba(226,238,255,.8)', .8);
    lamp(520, 350, 330, 110, 'rgba(255,214,160,.4)', .4);
    var t = new THREE.Texture(c);
    t.mapping = THREE.EquirectangularReflectionMapping; t.needsUpdate = true;
    var pm = new THREE.PMREMGenerator(renderer);
    var rt = pm.fromEquirectangular(t);
    pm.dispose(); t.dispose();
    return rt.texture;
  }
  function dotTex(){
    var c = document.createElement('canvas'); c.width = c.height = 32;
    var x = c.getContext('2d');
    x.beginPath(); x.arc(16, 16, 13, 0, 6.2832); x.fillStyle = '#fff'; x.fill();
    var t = new THREE.Texture(c); t.needsUpdate = true; return t;
  }

  /* ------------------------------------------------------------- la scène */
  var scene = new THREE.Scene();
  scene.environment = envTex();
  /* brouillard : la pièce se fond dans l'encre du fond quand elle s'éloigne,
     et le sol de l'atelier se perd au lieu de s'arrêter net */
  scene.fog = new THREE.FogExp2(0x06080a, .07);
  var cam = new THREE.PerspectiveCamera(30, 1, .05, 120);
  var key = new THREE.DirectionalLight(0xfff1d8, 2.0); key.position.set(2.6, 3.4, 2.2);
  var rimL = new THREE.DirectionalLight(0x9fcbff, 1.35); rimL.position.set(-2.8, 1.1, -2.4);
  var fil = new THREE.DirectionalLight(0xffffff, .3); fil.position.set(.4, -2.2, 1.6);
  scene.add(rimL, fil, new THREE.HemisphereLight(0x22303f, 0x05070a, .45));
  /* la lumière principale voyage avec la caméra : quel que soit l'angle de la
     section, la face regardée reste éclairée ; le contre-jour reste fixe */
  scene.add(cam); cam.add(key); key.position.set(1.6, 2.2, 2.4);

  /* ------------------------------------------------- roue centrifuge */
  var R2 = 1.0, R1T = .40, R1H = .17, AX = .66, B2 = .115, WRAP = .95;
  function mer(s){
    var th = s * Math.PI / 2;
    var rs = R1T + (R2 - R1T) * (1 - Math.cos(th));
    var zs = B2 + AX * (1 - Math.sin(th));
    var dr = (R2 - R1T) * Math.sin(th), dz = -AX * Math.cos(th);
    var n = Math.sqrt(dr * dr + dz * dz) || 1e-6;
    var bh = (R1T - R1H) * (1 - s) + B2 * s;
    return { rs: rs, zs: zs, rh: rs + bh * dz / n, zh: zs - bh * dr / n };
  }
  function sect(v){
    var a = .42, b = .58;
    if (v <= a) return { t: v / a, k: 1 };
    if (v < b) { var ph = (v - a) / (b - a) * Math.PI; return { t: 1 + .035 * Math.sin(ph), k: Math.cos(ph) }; }
    return { t: (1 - v) / (1 - b), k: -1 };
  }
  function pale(s, v, phi0, e0){
    var m = mer(s), sc = sect(v), t = sc.t - .035;
    var r = m.rh + (m.rs - m.rh) * t, y = m.zh + (m.zs - m.zh) * t;
    var phi = phi0 - WRAP * Math.pow(s, 1.25) + .17 * (t - .5) * Math.pow(s, .7);
    var e = e0 * (1 - .35 * Math.min(1, Math.max(0, t))) * (1 - .5 * Math.pow(s, 1.4));
    var off = .5 * e * sc.k;
    var cs = Math.cos(phi), sn = Math.sin(phi);
    return new THREE.Vector3(r * cs - off * sn, y, r * sn + off * cs);
  }

  var MATS = [
    { n: 'Inconel 718', c: 0xb6ada0, r: .27, d: 8190, T: '650 °C', u: 'les rotors chauds' },
    { n: 'Ti-6Al-4V',   c: 0x9ba1a8, r: .33, d: 4430, T: '350 °C', u: 'les roues rapides' },
    { n: 'Duplex 2205', c: 0xc6ccd3, r: .17, d: 7800, T: '280 °C', u: 'les milieux corrosifs' },
    { n: 'AlSi10Mg',    c: 0xd2d4d6, r: .50, d: 2670, T: '150 °C', u: 'les prototypes' }
  ];

  var roue = new THREE.Group(); scene.add(roue);
  var metal = new THREE.MeshStandardMaterial({ color: MATS[0].c, metalness: 1, roughness: MATS[0].r, side: THREE.DoubleSide });
  var dark = new THREE.MeshStandardMaterial({ color: 0x4e555c, metalness: 1, roughness: .45 });
  var vol = 0, pales = [], k, g, i2;

  var prof = [new THREE.Vector2(.105, .90), new THREE.Vector2(.138, .868), new THREE.Vector2(.17, .80)];
  for (k = 0; k <= 26; k++) { var mm = mer(k / 26); prof.push(new THREE.Vector2(mm.rh, mm.zh)); }
  prof.push(new THREE.Vector2(1.0, -.085), new THREE.Vector2(.92, -.125),
            new THREE.Vector2(.30, -.125), new THREE.Vector2(.105, -.06), new THREE.Vector2(.105, .90));
  g = seal(new THREE.LatheGeometry(prof, 96));
  vol += g.userData.vol;
  var moyeu = new THREE.Mesh(g, metal); roue.add(moyeu);

  for (k = 0; k < 12; k++) {
    (function(ph0){
      var gm = loft(30, 22, function(u, v){ return pale(u, v, ph0, .055); });
      var gs = loft(20, 22, function(u, v){ return pale(.40 + .60 * u, v, ph0 + Math.PI / 12, .048); });
      vol += gm.userData.vol + gs.userData.vol;
      [gm, gs].forEach(function(geo, n){
        var mesh = new THREE.Mesh(geo, metal);
        var mid = pale(n ? .7 : .5, .25, ph0 + (n ? Math.PI / 12 : 0), .05);
        mesh.userData.dir = new THREE.Vector3(mid.x, .12, mid.z).normalize();
        pales.push(mesh); roue.add(mesh);
      });
    })(k * Math.PI / 6);
  }

  var arbre = new THREE.Mesh(new THREE.CylinderGeometry(.098, .098, 1.95, 48), dark);
  arbre.position.y = .18; roue.add(arbre);
  var ecrou = new THREE.Mesh(new THREE.CylinderGeometry(.165, .165, .085, 6), dark);
  ecrou.position.y = .955; ecrou.rotation.y = .25; roue.add(ecrou);

  /* cercle de cotation au sol */
  var cp = [], tk = [];
  for (i2 = 0; i2 <= 180; i2++) {
    var a2 = i2 / 180 * Math.PI * 2;
    cp.push(new THREE.Vector3(1.22 * Math.cos(a2), -.168, 1.22 * Math.sin(a2)));
  }
  for (i2 = 0; i2 < 72; i2++) {
    var a3 = i2 / 72 * Math.PI * 2, r3 = (i2 % 6 === 0) ? 1.31 : 1.26;
    tk.push(new THREE.Vector3(1.22 * Math.cos(a3), -.168, 1.22 * Math.sin(a3)),
            new THREE.Vector3(r3 * Math.cos(a3), -.168, r3 * Math.sin(a3)));
  }
  var lmat = new THREE.LineBasicMaterial({ color: 0xc9a063, transparent: true, opacity: .3 });
  roue.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(cp), lmat));
  roue.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(tk), lmat));

  /* brut de forge : le cylindre dans lequel la roue est taillée */
  var brutMat = new THREE.MeshStandardMaterial({ color: 0x8d8f8a, metalness: .92, roughness: .62, side: THREE.DoubleSide });
  var brut = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 1.1, 72, 1, false), brutMat);
  brut.position.y = .395; brut.visible = false; roue.add(brut);

  /* ------------------------------------------------------- aube de turbine */
  function naca(x, t){
    return 5 * t * (.2969 * Math.sqrt(x) - .126 * x - .3516 * x * x + .2843 * x * x * x - .1036 * x * x * x * x);
  }
  function aube(u, v){
    var ch = .66 * (1 - .10 * u), th = .19 * (1 - .26 * u), tw = (30 - 48 * u) * Math.PI / 180;
    var psi = v * Math.PI * 2, xc = (1 - Math.cos(psi)) / 2;
    var yy = (4 * .095 * xc * (1 - xc)) + naca(xc, th) * (Math.sin(psi) >= 0 ? 1 : -1);
    var X = (xc - .42) * ch, Y = yy * ch;
    var cs = Math.cos(tw), sn = Math.sin(tw);
    return new THREE.Vector3(X * cs - Y * sn + .085 * u * u, u * 1.02, X * sn + Y * cs);
  }
  var aubeG = new THREE.Group(); aubeG.visible = false; scene.add(aubeG);
  var nick = new THREE.MeshStandardMaterial({ color: 0xb9b3a8, metalness: 1, roughness: .30, side: THREE.DoubleSide });
  aubeG.add(new THREE.Mesh(loft(34, 40, aube), nick));
  var plat = new THREE.Mesh(new THREE.BoxGeometry(.52, .07, .46), nick); plat.position.y = -.035; aubeG.add(plat);
  var pied = new THREE.Mesh(new THREE.CylinderGeometry(.19, .14, .30, 4), nick);
  pied.position.y = -.22; pied.rotation.y = Math.PI / 4; aubeG.add(pied);
  (function(){
    var pts = [], lm = new THREE.LineBasicMaterial({ color: 0x7fa8c9, transparent: true, opacity: .55 });
    [.08, .30, .52, .74, .94].forEach(function(u){
      var ring = [], j;
      for (j = 0; j <= 72; j++) ring.push(aube(u, j / 72));
      aubeG.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ring), lm));
      for (j = 0; j < 28; j++) {
        var p = aube(u, j / 28), q = aube(u, (j + .5) / 28);
        var dx = p.x - q.x, dz = p.z - q.z, L = Math.sqrt(dx * dx + dz * dz) || 1;
        pts.push(p.x + dz / L * .008, p.y, p.z - dx / L * .008);
      }
    });
    var c1 = aube(.5, 0), c2 = aube(.5, .5);
    pts.push(c1.x + .012, c1.y, c1.z, c2.x - .012, c2.y, c2.z);
    var pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    aubeG.add(new THREE.Points(pg, new THREE.PointsMaterial({
      color: 0xe3c08a, size: .028, map: dotTex(), transparent: true, alphaTest: .4, depthWrite: false
    })));
  })();

  /* ------------------------------------------------- sol, ombre, étincelles
     La pièce doit sembler posée dans un atelier, pas flotter dans le vide :
     une trame de sol qui se perd dans le brouillard, une ombre de contact
     sous la pièce, et la gerbe d'étincelles pendant la séquence d'usinage. */
  function tacheTex(){
    var c = document.createElement('canvas'); c.width = c.height = 256;
    var x = c.getContext('2d');
    var g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(.42, 'rgba(255,255,255,.6)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    var t = new THREE.Texture(c); t.needsUpdate = true; return t;
  }
  var sol = new THREE.GridHelper(30, 30, 0x222b36, 0x171f28);
  sol.position.y = -.174;
  sol.material.transparent = true; sol.material.opacity = .3;
  scene.add(sol);

  var ombreMat = new THREE.MeshBasicMaterial({
    color: 0x000000, transparent: true, opacity: .62, alphaMap: tacheTex(),
    depthWrite: false, fog: false
  });
  var ombre = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 3.7), ombreMat);
  ombre.rotation.x = -Math.PI / 2; ombre.position.y = -.171; roue.add(ombre);
  var ombreA = new THREE.Mesh(new THREE.PlaneGeometry(.95, .95), ombreMat.clone());
  ombreA.material.opacity = .42;
  ombreA.rotation.x = -Math.PI / 2; ombreA.position.y = -.385; aubeG.add(ombreA);

  var SPN = 240;
  var spP = new Float32Array(SPN * 3), spV = new Float32Array(SPN * 3), spL = new Float32Array(SPN);
  function semer(i, y){
    var a = Math.random() * Math.PI * 2, r = 1.04 + Math.random() * .1;
    var s = .010 + Math.random() * .020;
    spP[i*3] = r * Math.cos(a);
    spP[i*3+1] = y + (Math.random() - .5) * .03;
    spP[i*3+2] = r * Math.sin(a);
    spV[i*3] = Math.cos(a) * s;
    spV[i*3+1] = .009 + Math.random() * .026;
    spV[i*3+2] = Math.sin(a) * s;
    spL[i] = .35 + Math.random() * .65;
  }
  for (var si = 0; si < SPN; si++) { semer(si, .5); spL[si] = Math.random(); }
  var spG = new THREE.BufferGeometry();
  spG.setAttribute('position', new THREE.BufferAttribute(spP, 3));
  var etinc = new THREE.Points(spG, new THREE.PointsMaterial({
    color: 0xffb45c, size: .034, map: dotTex(), transparent: true, opacity: .95,
    depthWrite: false, blending: THREE.AdditiveBlending, fog: false
  }));
  etinc.visible = false; roue.add(etinc);
  function etinceler(y){
    for (var i = 0; i < SPN; i++) {
      spL[i] -= .021;
      if (spL[i] <= 0) { semer(i, y); continue; }
      spP[i*3] += spV[i*3]; spP[i*3+1] += spV[i*3+1]; spP[i*3+2] += spV[i*3+2];
      spV[i*3+1] -= .0019;
    }
    spG.attributes.position.needsUpdate = true;
  }
  var cpts = [];
  for (var ci2 = 0; ci2 <= 96; ci2++) {
    var ca2 = ci2 / 96 * Math.PI * 2;
    cpts.push(new THREE.Vector3(1.102 * Math.cos(ca2), 0, 1.102 * Math.sin(ca2)));
  }
  var coupe = new THREE.Line(new THREE.BufferGeometry().setFromPoints(cpts),
    new THREE.LineBasicMaterial({ color: 0xffb45c, transparent: true, opacity: .8, fog: false }));
  coupe.visible = false; roue.add(coupe);

  /* --------------------------------------------------------- les pastilles */
  var SPOTS = {
    roue: [
      { p: [1.0, .055, 0],      t: 'Diamètre extérieur', v: 'Ø 412,00 ±0,02' },
      { p: [-.156, .05, .886],  t: 'Hauteur de passage', v: 'b₂ 23,7 mm' },
      { p: [-.562, .22, -.262], t: 'État de surface',    v: 'Ra 0,4 µm' },
      { p: [0, .95, 0],         t: 'Équilibrage',        v: 'ISO 1940 G1' }
    ],
    aube: [
      { p: [.14, 1.00, .07], t: 'Écart maximal',    v: '+4 µm au sommet' },
      { p: [-.12, .50, .14], t: 'Sections palpées', v: '5 × 28 points' }
    ]
  };
  var host = document.getElementById('spots');
  Object.keys(SPOTS).forEach(function(set){
    SPOTS[set].forEach(function(sp){
      var el = document.createElement('div');
      el.className = 'hs'; el.style.transition = 'opacity .35s'; el.style.opacity = '0';
      el.innerHTML = '<div class="hs__line"></div><div class="hs__dot"></div>' +
        '<div class="hs__lab"><i>' + sp.t + '</i><b>' + sp.v + '</b></div>';
      host.appendChild(el);
      sp.el = el; sp.v3 = new THREE.Vector3(sp.p[0], sp.p[1], sp.p[2]);
    });
  });

  /* --------------------------------------------- les prises de vue, par nom
     Le site compte maintenant plusieurs pages, et chaque page ne porte que
     deux ou trois sections. On ne peut donc plus écrire la liste à la main :
     chaque section porte un attribut data-vue, et la caméra vient chercher
     ici la prise de vue correspondante. Une page ne garde que les prises de
     vue de ses propres sections, dans l'ordre où elles apparaissent.

     az = rotation autour de la pièce, el = hauteur de l'œil, di = recul,
     ty = hauteur visée, obj : 0 la roue / 1 l'aube, ex = éclatement des pales,
     spin = tours par seconde, veil = voile sombre par-dessus la scène. */
  var VUES = {
    hero:       { anchor: '#box-roue', ax: .62, ay: .34, az: .62, el: .40, di: 5.35, ty: .32, obj: 0, ex: 0,   spin: .085, veil: 0,   spots: 'roue', mode: 'user' },
    entete:     { ax: .80, ay: .33, az: .9,  el: .46, di: 5.2,  ty: .30, obj: 0, ex: 0,   spin: .07,  veil: .26, spots: null, mode: 'rendu' },
    specialite: { ax: .82, ay: .28, az: 1.2, el: .52, di: 4.7,  ty: .30, obj: 0, ex: .55, spin: .05,  veil: .42, spots: null, mode: 'rendu' },
    chiffres:   { ax: .84, ay: .24, az: 1.9, el: .36, di: 5.6,  ty: .28, obj: 0, ex: 0,   spin: .06,  veil: .50, spots: null, mode: 'rendu' },
    sommaire:   { ax: .50, ay: .22, az: 2.8, el: .62, di: 6.4,  ty: .26, obj: 0, ex: 0,   spin: .045, veil: .58, spots: null, mode: 'maillage' },
    metiers:    { ax: .82, ay: .24, az: 1.5, el: .58, di: 5.0,  ty: .28, obj: 0, ex: 1,   spin: .055, veil: .36, spots: null, mode: 'rendu' },
    procedes:   { ax: .845,ay: .50, az: 2.5, el: .32, di: 5.9,  ty: .36, obj: 0, ex: 0,   spin: .03,  veil: .24, spots: null, mode: 'brut' },
    controle:   { anchor: '#box-aube', ax: .52, ay: .42, az: .12, el: .20, di: 3.05, ty: .44, obj: 1, ex: 0, spin: 0, veil: .22, spots: 'aube', mode: 'rendu' },
    capabilite: { ax: .87, ay: .20, az: -.5, el: .34, di: 3.1,  ty: .45, obj: 1, ex: 0,   spin: 0,    veil: .60, spots: null, mode: 'rendu' },
    parc:       { ax: .84, ay: .20, az: 3.4, el: .52, di: 4.6,  ty: .30, obj: 0, ex: 0,   spin: .05,  veil: .48, spots: null, mode: 'maillage' },
    secteurs:   { ax: .83, ay: .22, az: 4.3, el: .42, di: 4.7,  ty: .30, obj: 0, ex: 0,   spin: .05,  veil: .46, spots: null, mode: 'rendu' },
    references: { ax: .84, ay: .22, az: 5.1, el: .30, di: 4.4,  ty: .30, obj: 0, ex: 0,   spin: .05,  veil: .50, spots: null, mode: 'rendu' },
    forfaits:   { ax: .85, ay: .23, az: 2.1, el: .44, di: 4.9,  ty: .30, obj: 0, ex: .35, spin: .045, veil: .52, spots: null, mode: 'rendu' },
    options:    { ax: .83, ay: .21, az: 3.0, el: .30, di: 5.2,  ty: .30, obj: 0, ex: 0,   spin: .05,  veil: .56, spots: null, mode: 'maillage' },
    assistant:  { ax: .80, ay: .30, az: 4.6, el: .50, di: 4.2,  ty: .32, obj: 0, ex: 0,   spin: .06,  veil: .44, spots: null, mode: 'rendu' },
    contact:    { ax: .83, ay: .26, az: 5.9, el: .36, di: 4.2,  ty: .30, obj: 0, ex: 0,   spin: .07,  veil: .30, spots: null, mode: 'rendu' }
  };
  var ST = [];
  Array.prototype.forEach.call(document.querySelectorAll('[data-vue]'), function(n){
    var v = VUES[n.getAttribute('data-vue')];
    if (!v) return;
    var s = {}, k;
    for (k in v) if (Object.prototype.hasOwnProperty.call(v, k)) s[k] = v[k];
    s.node = n;
    s.vue = n.getAttribute('data-vue');
    s.sel = n.id ? '#' + n.id : '';
    s.anchorEl = s.anchor ? document.querySelector(s.anchor) : null;
    ST.push(s);
  });
  /* filet de sécurité : si une page oubliait data-vue, la caméra garde un
     état valable au lieu de calculer avec des valeurs manquantes */
  if (!ST.length) {
    var d0 = {}, k0;
    for (k0 in VUES.entete) d0[k0] = VUES.entete[k0];
    d0.node = document.body; d0.vue = 'entete'; d0.sel = ''; d0.anchorEl = null;
    ST.push(d0);
  }

  /* repère de section, à droite */
  var hud = document.createElement('div'); hud.className = 'hud'; hud.setAttribute('aria-hidden', 'true');
  ST.forEach(function(){ hud.appendChild(document.createElement('b')); });
  document.body.appendChild(hud);
  var hudDots = hud.children;

  /* ------------------------------------------------------------ interaction */
  var userAz = 0, userEl = 0, mx = 0, my = 0, drag = false, px = 0, py = 0, idle = 0;
  ['#box-roue', '#box-aube'].forEach(function(sel){
    var z = document.querySelector(sel); if (!z) return;
    z.style.cursor = 'grab';
    z.addEventListener('pointerdown', function(e){
      drag = true; px = e.clientX; py = e.clientY; z.style.cursor = 'grabbing';
      if (z.setPointerCapture) z.setPointerCapture(e.pointerId);
    });
    z.addEventListener('pointermove', function(e){
      if (!drag) return;
      userAz -= (e.clientX - px) * .0062;
      userEl = Math.max(-.5, Math.min(.7, userEl + (e.clientY - py) * .0042));
      px = e.clientX; py = e.clientY; idle = 0;
    });
    function up(){ drag = false; z.style.cursor = 'grab'; }
    z.addEventListener('pointerup', up);
    z.addEventListener('pointercancel', up);
    z.addEventListener('pointerleave', up);
  });
  window.addEventListener('pointermove', function(e){
    mx = (e.clientX / window.innerWidth - .5);
    my = (e.clientY / window.innerHeight - .5);
  }, { passive: true });

  /* ------------------------------------------------------- mode d'affichage */
  var userMode = 'rendu', matIx = 0;
  var planeCut = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
  var planeUp = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  var planeDown = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  var appliedMode = null;

  function applyMode(m){
    if (m === appliedMode) return;
    appliedMode = m;
    metal.wireframe = (m === 'maillage');
    dark.wireframe = (m === 'maillage');
    /* usinage : la pièce finie vit au-dessus du plan, le brut en dessous.
       Le plan descend au fil de la section, la matière part par le haut. */
    metal.clippingPlanes = (m === 'coupe') ? [planeCut] : (m === 'brut' ? [planeUp] : null);
    dark.clippingPlanes = null;
    brutMat.clippingPlanes = (m === 'brut') ? [planeDown] : null;
    brut.visible = (m === 'brut');
    metal.needsUpdate = dark.needsUpdate = brutMat.needsUpdate = true;
  }
  applyMode('rendu');

  function press(group, el){
    Array.prototype.forEach.call(group.children, function(b){
      b.setAttribute('aria-pressed', b === el ? 'true' : 'false');
    });
  }
  var segV = document.getElementById('seg-vue');
  if (segV) segV.addEventListener('click', function(e){
    var b = e.target.closest ? e.target.closest('button') : null; if (!b) return;
    press(segV, b); userMode = b.getAttribute('data-mode');
    var h = document.querySelector('.hero');
    if (h) h.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
  });

  /* ----------------------------------------------------------- les lectures */
  var VOL = vol * Math.pow(.206, 3), OMEGA = 2 * Math.PI * 18000 / 60;
  function readout(ix){
    var M = MATS[ix], mass = VOL * M.d, el;
    if ((el = document.getElementById('o-masse'))) el.textContent = mass.toFixed(1).replace('.', ',') + ' kg';
    if ((el = document.getElementById('o-dens'))) el.textContent = (M.d / 1000).toFixed(2).replace('.', ',') + ' g/cm³';
    if ((el = document.getElementById('o-temp'))) el.textContent = M.T;
    if ((el = document.getElementById('o-bal'))) el.textContent = (mass * 1000 / OMEGA).toFixed(1).replace('.', ',') + ' g·mm';
    if ((el = document.getElementById('o-note'))) el.textContent =
      'Volume usiné ' + (VOL * 1000).toFixed(2).replace('.', ',') + ' dm³, calculé sur le maillage. ' +
      'Vitesse périphérique 388 m/s à 18 000 tr/min. Balourd admissible ISO 1940-1 classe G1. ' +
      'Matière retenue : ' + M.n + ', pour ' + M.u + '.';
  }
  readout(0);
  var segM = document.getElementById('seg-mat');
  if (segM) segM.addEventListener('click', function(e){
    var b = e.target.closest ? e.target.closest('button') : null; if (!b) return;
    press(segM, b); matIx = parseInt(b.getAttribute('data-mat'), 10) || 0;
    metal.color.setHex(MATS[matIx].c); metal.roughness = MATS[matIx].r;
    readout(matIx);
  });

  /* ---------------------------------------------------- rendu en deux passes
     Un passage de floraison fait baver les reflets les plus vifs du laiton :
     c'est ce qui donne la sensation du métal poli sous les néons. Sur petit
     écran, ou si les fichiers de post-traitement manquent, on rend direct. */
  var composer = null;
  if (!small() && THREE.EffectComposer && THREE.RenderPass && THREE.ShaderPass &&
      THREE.UnrealBloomPass && THREE.GammaCorrectionShader) {
    try {
      composer = new THREE.EffectComposer(renderer);
      composer.addPass(new THREE.RenderPass(scene, cam));
      composer.addPass(new THREE.UnrealBloomPass(new THREE.Vector2(1024, 640), .36, .62, .9));
      composer.addPass(new THREE.ShaderPass(THREE.GammaCorrectionShader));
    } catch (e) { composer = null; }
  }
  /* deux passes coûtent deux fois plus cher : on calme la densité de pixels */
  if (composer) renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));

  /* ------------------------------------------------------------ le moteur */
  var W = 0, H = 0;
  function resize(){
    W = window.innerWidth; H = window.innerHeight;
    cam.aspect = W / H; cam.updateProjectionMatrix();
    renderer.setSize(W, H, false);
    if (composer) composer.setSize(W, H);
  }
  resize();
  window.addEventListener('resize', resize);

  var c = { az: ST[0].az, el: ST[0].el, di: ST[0].di * 2.3, ty: ST[0].ty, ex: 0, obj: 0, veil: 0, nx: 0, ny: 0 };
  function smooth(t){ return t * t * (3 - 2 * t); }
  function lerp(a, b, t){ return a + (b - a) * t; }
  var spin = 0, live = false, cutY = .95, curSpots = 'roue', last = 0;

  function frame(now){
    requestAnimationFrame(frame);

    /* quelle section occupe le centre de l'écran, et où en sommes-nous dedans */
    var cy = H * .5, ix = 0, pr = 0, i;
    for (i = 0; i < ST.length; i++) {
      var n = ST[i].node; if (!n) continue;
      var r = n.getBoundingClientRect();
      if (r.bottom <= cy) { ix = i; pr = 1; }
      if (r.top <= cy && r.bottom > cy) { ix = i; pr = (cy - r.top) / Math.max(1, r.height); break; }
    }
    /* on tient la position de la section sur sa première moitié,
       puis on glisse vers la suivante : chaque étape a le temps d'exister */
    var A = ST[ix], B = ST[Math.min(ix + 1, ST.length - 1)];
    var t = smooth(Math.max(0, Math.min(1, (pr - .68) / .32)));

    /* position visée de la pièce à l'écran : un encadré, sinon une fraction */
    function clamp(v, a, b){ return v < a ? a : (v > b ? b : v); }
    function nxy(S){
      if (S.anchorEl) {
        var q = S.anchorEl.getBoundingClientRect();
        /* l'encadré peut être encore hors de l'écran pendant la transition :
           on borne, sinon la pièce part se cacher loin sous la page */
        if (q.width > 0) return [clamp(((q.left + q.width / 2) / W) * 2 - 1, -1.1, 1.1),
                                 clamp(-(((q.top + q.height / 2) / H) * 2 - 1), -.9, .9)];
      }
      if (small()) return [0, .06];
      return [S.ax * 2 - 1, -(S.ay * 2 - 1)];
    }
    var na = nxy(A), nb = nxy(B);

    /* L'amortissement suit le temps écoulé, pas le nombre d'images : la
       caméra met la même durée à rejoindre sa place sur un écran à 30, 60
       ou 120 Hz, et ne traîne pas quand la machine peine. */
    var dt = Math.min(100, now - (last || (now - 16.7))); last = now;
    var k = reduce ? 1 : 1 - Math.pow(.93, dt / 16.7);
    c.az = lerp(c.az, lerp(A.az, B.az, t), k);
    c.el = lerp(c.el, lerp(A.el, B.el, t), k);
    /* la scène occupe toute la fenêtre : la distance suit sa hauteur,
       pour que la pièce garde la même taille apparente qu'un encadré */
    var dScale = (H / 560) * (small() ? 1.12 : 1);
    c.di = lerp(c.di, lerp(A.di, B.di, t) * dScale, k);
    c.ty = lerp(c.ty, lerp(A.ty, B.ty, t), k);
    c.ex = lerp(c.ex, lerp(A.ex, B.ex, t), k);
    c.obj = lerp(c.obj, lerp(A.obj, B.obj, t), k);
    c.veil = lerp(c.veil, lerp(A.veil, B.veil, t), k);
    c.nx = lerp(c.nx, lerp(na[0], nb[0], t), k);
    c.ny = lerp(c.ny, lerp(na[1], nb[1], t), k);

    /* mode d'affichage : la section commande, sauf dans le hero */
    var want = A.mode === 'user' ? userMode : (t > .5 ? B.mode : A.mode);
    if (want === 'user') want = userMode;
    applyMode(want);
    if (appliedMode === 'brut') {
      cutY = lerp(.98, -.18, smooth(Math.max(0, Math.min(1, (A.vue === 'procedes' ? pr : 1)))));
      planeUp.constant = -cutY; planeDown.constant = cutY;
      /* l'outil descend : on marque sa trace et on fait gicler la matière */
      coupe.visible = etinc.visible = true;
      coupe.position.y = cutY;
      if (!reduce) etinceler(cutY);
    } else if (coupe.visible) {
      coupe.visible = etinc.visible = false;
    }

    /* rotation propre + pilotage à la souris */
    if (!reduce) { spin += (A.spin + (B.spin - A.spin) * t) * dt / 1000; idle = Math.min(1, idle + .004); }
    roue.rotation.y = spin + userAz;
    aubeG.rotation.y = -.25 + userAz + (reduce ? 0 : .5 * Math.sin(now * .00024));

    /* éclatement des pales */
    for (i = 0; i < pales.length; i++) {
      var d = pales[i].userData.dir;
      pales[i].position.set(d.x * c.ex * .55, d.y * c.ex * .55, d.z * c.ex * .55);
    }
    arbre.position.y = .18 - c.ex * .55;
    ecrou.position.y = .955 + c.ex * .40;

    /* présence des deux pièces */
    var kr = Math.max(0, 1 - c.obj * 1.9), ka = Math.max(0, c.obj * 1.9 - .9);
    sol.visible = kr > .05; sol.material.opacity = .3 * kr;
    roue.visible = kr > .02; roue.scale.setScalar(Math.max(.001, kr));
    aubeG.visible = ka > .02; aubeG.scale.setScalar(Math.max(.001, ka));

    /* caméra : placée sur une sphère, puis décalée pour viser la bonne zone */
    var ce = Math.cos(c.el + userEl + my * .06);
    cam.position.set(c.di * ce * Math.sin(c.az + mx * .09),
                     c.di * Math.sin(c.el + userEl + my * .06) + c.ty,
                     c.di * ce * Math.cos(c.az + mx * .09));
    cam.lookAt(0, c.ty, 0);
    cam.updateMatrix();
    var hh = Math.tan(cam.fov * Math.PI / 360) * c.di, hw = hh * cam.aspect;
    var right = new THREE.Vector3().setFromMatrixColumn(cam.matrix, 0);
    var up = new THREE.Vector3().setFromMatrixColumn(cam.matrix, 1);
    cam.position.addScaledVector(right, -c.nx * hw).addScaledVector(up, -c.ny * hh);

    /* voile */
    var vl = document.getElementById('veil');
    if (vl) vl.style.opacity = c.veil.toFixed(3);

    /* pastilles de cotation */
    var want2 = t > .5 ? B.spots : A.spots;
    if (want2 !== curSpots) curSpots = want2;
    var grp = { roue: roue, aube: aubeG };
    /* les cotes restent dans la fenêtre de la pièce, jamais sur le texte */
    var zx0 = 48, zx1 = W - 48, zy0 = 86, zy1 = H - 64;
    var AN = (t > .5 ? B : A).anchorEl;
    if (AN) {
      var qq = AN.getBoundingClientRect();
      if (qq.width > 60) { zx0 = qq.left + 8; zx1 = qq.right - 8; zy0 = Math.max(86, qq.top + 8); zy1 = qq.bottom - 8; }
    }
    var ocx = (c.nx * .5 + .5) * W;
    /* sans encadré de référence, on garde les cotes autour de la pièce :
       elles n'ont rien à faire de l'autre côté de l'écran, sur le texte */
    if (!AN) { zx0 = Math.max(zx0, ocx - W * .28); zx1 = Math.min(zx1, ocx + W * .28); }
    Object.keys(SPOTS).forEach(function(set){
      var on = (set === curSpots) && (set === 'roue' ? kr > .8 : ka > .8);
      SPOTS[set].forEach(function(sp){
        if (!on) { sp.el.style.opacity = '0'; return; }
        var p = sp.v3.clone(); grp[set].updateMatrixWorld(true); grp[set].localToWorld(p);
        var view = p.clone().sub(cam.position).normalize();
        var out = p.clone(); out.y -= c.ty; out.normalize();
        var vis = out.dot(view) < .18;
        p.project(cam);
        var x = (p.x * .5 + .5) * W, y = (-p.y * .5 + .5) * H;
        sp.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
        sp.el.setAttribute('data-side', x > ocx ? 'r' : 'l');
        sp.el.style.opacity = (vis && x > zx0 && x < zx1 && y > zy0 && y < zy1) ? '1' : '0';
      });
    });

    /* repère de section */
    for (i = 0; i < hudDots.length; i++) hudDots[i].className = (i === ix ? 'on' : '');

    if (composer) composer.render(); else renderer.render(scene, cam);
    if (!live) {
      live = true;
      Array.prototype.forEach.call(document.querySelectorAll('.stage'), function(s){ s.classList.add('is-live'); });
      /* l'écran d'ouverture attend ce signal : la scène est vraiment là */
      try { window.dispatchEvent(new Event('axeor:live')); } catch (e) {}
    }
  }
  requestAnimationFrame(frame);
})();

/* ============================================================================
   4. PROFONDEUR DE L'INTERFACE — les blocs s'éloignent du lecteur à mesure
   qu'ils quittent le centre de l'écran. Un seul écrivain pour la propriété
   transform : le survol dépose ses valeurs, la boucle les compose.
   ========================================================================= */
(function(){
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var els = Array.prototype.slice.call(document.querySelectorAll('.card, .sect, .step, .quote'));
  if (!els.length) return;
  var hoverOk = window.matchMedia('(hover:hover)').matches;

  els.forEach(function(el){
    el.style.transition = 'background-color .3s, opacity .9s ease';
    el._tx = 0; el._ty = 0;
    if (!hoverOk) return;
    el.addEventListener('pointermove', function(e){
      var r = el.getBoundingClientRect();
      el._tx = ((e.clientX - r.left) / r.width - .5) * 5;
      el._ty = ((e.clientY - r.top) / r.height - .5) * -5;
      /* la lueur de laiton suit le curseur sur la carte survolée */
      el.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px');
    });
    el.addEventListener('pointerleave', function(){ el._tx = 0; el._ty = 0; });
  });

  var tick = false;
  function pass(){
    tick = false;
    var h = window.innerHeight, mid = h * .5;
    for (var i = 0; i < els.length; i++) {
      var el = els[i], r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > h + 200) continue;
      var d = ((r.top + r.height * .5) - mid) / h;          /* -1 en haut, +1 en bas */
      d = Math.max(-1, Math.min(1, d));
      var dz = -Math.abs(d) * 78, rx = -d * 4.2 + (el._ty || 0), ry = (el._tx || 0);
      el.style.transform = 'perspective(1700px) translateZ(' + dz.toFixed(1) + 'px) rotateX(' +
                           rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg)';
    }
    requestAnimationFrame(pass);
  }
  requestAnimationFrame(pass);
})();

/* ============================================================================
   5. FINITION — ce bloc ne change rien au contenu : il met en scène.
   Ouverture du site, apparition des blocs au défilement, compteurs des
   chiffres clés, numéros de planche, barre d'état et viseur.
   ========================================================================= */
(function(){
  var html = document.documentElement, body = document.body;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hoverOk = window.matchMedia('(hover:hover)').matches;
  if (reduce) html.classList.add('nomo');

  function pad(n, w){ n = String(n); while (n.length < w) n = '0' + n; return n; }
  function qs(s, r){ return (r || document).querySelector(s); }
  function all(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* ------------------------------------------------ numéros de planche
     Chaque bande porte déjà son numéro dans le rail de marge : on le reprend
     en très grand, en filet creux, comme le numéro d'une planche de plan. */
  all('.band[id]').forEach(function(b){
    var rail = qs('.rail__id', b);
    if (!rail) return;
    var num = rail.textContent.trim().split('/')[0].trim();
    var s = document.createElement('span');
    s.className = 'band__num';
    s.setAttribute('aria-hidden', 'true');
    s.textContent = num;
    b.insertBefore(s, b.firstChild);
  });

  /* ------------------------------------------- les sections de CETTE page
     Même principe que pour la caméra : on lit le document au lieu de tenir
     une liste à jour à la main. Le nom affiché vient du rail de marge, ou
     de l'attribut data-titre pour les sections qui n'en ont pas. */
  var noeuds = all('[data-vue]');
  var LABELS = noeuds.map(function(n){
    var rail = qs('.rail__id', n);
    if (rail) {
      var t = rail.textContent.trim().split('/');
      return (t[1] || '').trim() || t[0].trim();
    }
    return n.getAttribute('data-titre') || 'Accueil';
  });

  /* ------------------------------------- découpe du titre en mots masqués */
  var compte = { n: 0 };
  function decouper(node){
    Array.prototype.slice.call(node.childNodes).forEach(function(n){
      if (n.nodeType === 3) {
        var frag = document.createDocumentFragment();
        n.nodeValue.split(/(\s+)/).forEach(function(p){
          if (!p) return;
          if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
          var s = document.createElement('span'), i = document.createElement('i');
          s.className = 'wd'; i.textContent = p;
          i.style.setProperty('--w', compte.n++);
          s.appendChild(i); frag.appendChild(s);
        });
        node.replaceChild(frag, n);
      } else if (n.nodeType === 1) decouper(n);
    });
  }
  var titre = qs('.hero h1');
  if (titre && !reduce) decouper(titre);

  /* le reste du premier écran suit le titre, dans l'ordre de lecture */
  if (!reduce) {
    all('.hero__copy > .eyebrow, .hero__lead, .hero__acts, .hero__note, .hero__specs')
      .forEach(function(el, i){ el.classList.add('hr-i'); el.style.setProperty('--w', i); });
  }

  /* --------------------------------------------------------- révélations */
  var obs = null;
  function marquer(){
    if (reduce) return;
    function pris(el){
      return el.hasAttribute('data-rv') || el.hasAttribute('data-rvo') ||
             (el.parentNode.closest && el.parentNode.closest('[data-rv],[data-rvo]'));
    }
    function sauter(el){
      return el.classList.contains('stage') || el.classList.contains('rail') ||
             el.classList.contains('band__num') || !!el.querySelector('.stage');
    }
    /* les blocs que la boucle de profondeur pilote déjà en transform ne
       peuvent apparaître qu'en opacité : un seul écrivain par propriété */
    all('.card, .sect, .step, .quote').forEach(function(el){ el.setAttribute('data-rvo', ''); });
    ['.cap', '.ct', '.split', '.sec-head', '.kpis', '.marks', 'tbody', '.foot__legal']
      .forEach(function(sel){
        all(sel).forEach(function(host){
          Array.prototype.slice.call(host.children).forEach(function(el, i){
            if (pris(el) || sauter(el)) return;
            el.setAttribute('data-rv', '');
            el.style.setProperty('--i', Math.min(i, 7));
          });
        });
      });
    all('.tbl, .chart').forEach(function(el){ if (!pris(el)) el.setAttribute('data-rv', ''); });

    obs = new IntersectionObserver(function(es){
      es.forEach(function(e){
        /* un bloc déjà passé au-dessus de l'écran n'entrera plus jamais :
           arrivé par une ancre ou un rechargement, il doit être visible */
        if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
        e.target.classList.add('in');
        obs.unobserve(e.target);
      });
    }, { threshold: .07, rootMargin: '0px 0px -5% 0px' });
    all('[data-rv],[data-rvo]').forEach(function(el){ obs.observe(el); });
  }

  /* ------------------------------------------- compteurs des chiffres clés */
  function compteurs(){
    all('.kpi__v').forEach(function(el){
      var tn = el.firstChild;
      if (!tn || tn.nodeType !== 3) return;
      var m = tn.nodeValue.match(/^(\D*)(\d+(?:,\d+)?)(\D*)$/);
      if (!m) return;
      var pre = m[1], str = m[2], post = m[3];
      var dec = str.indexOf(',') >= 0 ? str.split(',')[1].length : 0;
      var fin = parseFloat(str.replace(',', '.'));
      var deb = fin > 1500 ? fin - 74 : 0;          /* une année part de l'année */
      if (reduce || fin === deb) return;
      var t0 = 0;
      function fmt(v){ return dec ? v.toFixed(dec).replace('.', ',') : String(Math.round(v)); }
      tn.nodeValue = pre + fmt(deb) + post;
      function pas(now){
        if (!t0) t0 = now;
        var k = Math.min(1, (now - t0) / 1250);
        var e = 1 - Math.pow(2, -10 * k);           /* arrivée douce */
        tn.nodeValue = pre + fmt(deb + (fin - deb) * (k >= 1 ? 1 : e)) + post;
        if (k < 1) requestAnimationFrame(pas);
      }
      requestAnimationFrame(pas);
    });
  }
  (function(){
    var k = qs('.kpis');
    if (!k || reduce) return;
    var o = new IntersectionObserver(function(es){
      if (!es[0].isIntersecting) return;
      o.disconnect(); compteurs();
    }, { threshold: .3 });
    o.observe(k);
  })();

  /* ----------------------------------------------------------- OUVERTURE */
  var intro = qs('#intro'), fill = qs('#intro-fill'), pct = qs('#intro-pct'), jrn = qs('#intro-log');
  var ETAPES = ['Initialisation', 'Chargement des polices', 'Construction de la géométrie',
                '12 pales et 12 intercalaires', 'Éclairage de l’atelier', 'Prêt'];
  var fait = false;

  /* Le site compte sept pages. Rejouer les trois secondes d'ouverture à chaque
     clic serait insupportable : on la joue une fois par visite, et les pages
     suivantes s'ouvrent d'un coup. sessionStorage est refusé dans certains
     navigateurs : dans ce cas l'ouverture rejoue, ce n'est pas grave. */
  var dejaVu = false;
  try { dejaVu = window.sessionStorage.getItem('axeor-ouvert') === '1'; } catch (e) { dejaVu = false; }

  function entrer(){
    if (fait) return;
    fait = true;
    html.classList.remove('lock');
    if (intro) {
      intro.style.background = 'transparent';
      intro.classList.add('out');
      setTimeout(function(){ intro.hidden = true; }, 1300);
    }
    body.classList.add('go');
    marquer();
  }

  if (reduce || dejaVu || !intro || !fill) {
    if (intro) intro.hidden = true;
    body.classList.add('go');
    marquer();
  } else {
    try { window.sessionStorage.setItem('axeor-ouvert', '1'); } catch (e) {}
    html.classList.add('lock');
    try { window.scrollTo(0, 0); } catch (e) {}

    /* l'avancement est réel : polices, première image 3D, fin du chargement */
    var jalons = { police: 0, monde: 0, page: 0 }, cible = 0, p = 0, t0 = 0, tp = 0;
    /* quoi qu'il arrive, la page s'ouvre : si les images ne viennent pas,
       ce minuteur-là n'en dépend pas */
    setTimeout(entrer, 5200);
    function jalon(k){
      jalons[k] = 1;
      cible = Math.min(1, jalons.police * .25 + jalons.monde * .5 + jalons.page * .25);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ jalon('police'); });
    else jalon('police');
    window.addEventListener('axeor:live', function(){ jalon('monde'); });
    window.addEventListener('load', function(){
      jalon('page');
      /* pas de WebGL, ou three.js absent : on n'attend pas une image qui ne viendra pas */
      setTimeout(function(){ jalon('monde'); }, 700);
    });

    function tour(now){
      if (fait) return;
      if (!t0) { t0 = now; tp = now; }
      var dt = Math.min(200, now - tp); tp = now;
      p += (cible - p) * (1 - Math.pow(.925, dt / 16.7));
      var v = Math.max(0, Math.min(.998, p)), ecoule = now - t0;
      fill.style.transform = 'scaleX(' + v.toFixed(3) + ')';
      if (pct) pct.textContent = pad(Math.round(v * 100), 3);
      if (jrn) {
        var e = ETAPES[Math.min(ETAPES.length - 1, Math.floor(v * ETAPES.length))];
        if (jrn.textContent !== e) jrn.textContent = e;
      }
      if ((p > .97 && ecoule > 1400) || ecoule > 3600) {
        fill.style.transform = 'scaleX(1)';
        if (pct) pct.textContent = '100';
        if (jrn) jrn.textContent = ETAPES[ETAPES.length - 1];
        setTimeout(entrer, 300);
        return;
      }
      requestAnimationFrame(tour);
    }
    requestAnimationFrame(tour);
  }

  /* -------------------------------------- repère de droite et barre d'état */
  var hN = qs('#hud2-n'), hS = qs('#hud2-s'), hF = qs('#hud2-f'), hP = qs('#hud2-p'), hC = qs('#hud2-c');
  /* les liens qui pointent vers une section de la page en cours : seuls
     ceux-là peuvent s'allumer au défilement. Les liens vers une autre page
     portent déjà aria-current dans le balisage. */
  var liens = {};
  all('.nav__links a, .subnav a').forEach(function(a){
    var h = a.getAttribute('href') || '';
    if (h.indexOf('#') === 0) liens[h.slice(1)] = a;
  });

  /* les points du repère de droite sont créés par le moteur 3D : on les nomme */
  (function(){
    function nommer(){
      var dots = document.querySelectorAll('.hud b');
      if (!dots.length) return false;
      Array.prototype.forEach.call(dots, function(d, i){ d.setAttribute('data-l', LABELS[i] || ''); });
      return true;
    }
    if (!nommer()) setTimeout(nommer, 900);
  })();

  var souris = { x: 0, y: 0 }, actif = -1, bouge = false;
  window.addEventListener('pointermove', function(e){
    souris.x = e.clientX; souris.y = e.clientY; bouge = true;
  }, { passive: true });

  function etat(){
    var H = window.innerHeight, cy = H * .5, ix = 0, i, r;
    for (i = 0; i < noeuds.length; i++) {
      if (!noeuds[i]) continue;
      r = noeuds[i].getBoundingClientRect();
      if (r.bottom <= cy) ix = i;
      if (r.top <= cy && r.bottom > cy) { ix = i; break; }
    }
    if (ix !== actif) {
      actif = ix;
      if (hN) hN.textContent = pad(ix, 2);
      if (hS) hS.textContent = LABELS[ix] || '';
      all('.nav__links a, .subnav a').forEach(function(a){ a.classList.remove('on'); });
      var cle = noeuds[ix] ? (noeuds[ix].id || '') : '';
      if (liens[cle]) liens[cle].classList.add('on');
    }
    var h = document.documentElement.scrollHeight - window.innerHeight;
    var y = window.scrollY || window.pageYOffset || 0;
    var av = h > 0 ? Math.min(1, y / h) : 0;
    if (hF) hF.style.transform = 'scaleX(' + av.toFixed(3) + ')';
    if (hP) hP.textContent = pad(Math.round(av * 100), 3) + ' %';
    if (hC) hC.textContent = 'X ' + pad(Math.round(souris.x), 4) + ' · Y ' + pad(Math.round(souris.y), 4);
    requestAnimationFrame(etat);
  }
  requestAnimationFrame(etat);

  /* ------------------------------------------------------------- le viseur */
  if (hoverOk && !reduce) {
    var vis = qs('#retic');
    if (vis) {
      var vx = -100, vy = -100, cx = -100, cy2 = -100, gros = false;
      window.addEventListener('pointermove', function(e){
        vx = e.clientX; vy = e.clientY;
        vis.classList.add('on');
        var t = e.target;
        var g = !!(t && t.closest && t.closest('a, button, input, select, textarea, .card, .step, .quote, .sect, .stage__box'));
        if (g !== gros) { gros = g; vis.classList.toggle('big', g); }
      }, { passive: true });
      document.addEventListener('pointerleave', function(){ vis.classList.remove('on'); });
      (function suit(){
        cx += (vx - cx) * .19; cy2 += (vy - cy2) * .19;
        vis.style.transform = 'translate(' + cx.toFixed(1) + 'px,' + cy2.toFixed(1) + 'px)';
        requestAnimationFrame(suit);
      })();
    }
  }

})();


/* ============================================================================
   6. LE MENU DES PETITS ÉCRANS
   En dessous de 1060 px les liens du haut sont cachés. Avec une seule page
   ce n'était pas grave ; maintenant qu'il y en a sept, il faut un menu.
   ========================================================================= */
(function(){
  var bt = document.getElementById('burger');
  var mn = document.getElementById('menu');
  if (!bt || !mn) return;

  function ouvrir(oui){
    bt.setAttribute('aria-expanded', oui ? 'true' : 'false');
    mn.hidden = !oui;
    document.documentElement.classList.toggle('menu-ouvert', oui);
  }

  bt.addEventListener('click', function(){ ouvrir(mn.hidden); });

  /* un clic sur un lien ferme le menu : si le lien pointe vers la même page,
     rien ne se rechargerait et le menu resterait ouvert par-dessus */
  mn.addEventListener('click', function(e){
    if (e.target.closest && e.target.closest('a')) ouvrir(false);
  });

  document.addEventListener('keydown', function(e){
    if (e.key === 'Escape' && !mn.hidden) { ouvrir(false); bt.focus(); }
  });

  /* en élargissant la fenêtre les liens du haut réapparaissent :
     le menu plein écran n'a plus de raison de rester là */
  window.addEventListener('resize', function(){
    if (window.innerWidth > 1060 && !mn.hidden) ouvrir(false);
  });
})();
