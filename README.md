# Nexora — site web

Site de **Nexora**, mini-entreprise belge qui crée des sites web.
« Créez. Vendez. Grandissez. »

Instagram : [@nexorabe](https://www.instagram.com/nexorabe/)

## Comment c'est fait

Sept pages HTML, une feuille de style, un script. Pas de framework, pas d'étape
de compilation : les fichiers sont servis tels quels.

| Fichier | Rôle |
|---|---|
| `index.html` | Accueil |
| `services.html` | Les prestations en détail |
| `forfaits.html` | Les trois forfaits, le comparatif, les options |
| `methode.html` | Les quatre étapes d'un projet |
| `a-propos.html` | Qui est Nexora |
| `contact.html` | Coordonnées et générateur de message |
| `404.html` | Page affichée sur une adresse inconnue |
| `styles.css` | Tous les styles, pilotés par des variables en haut du fichier |
| `script.js` | Menu mobile, boutons « copier », générateur de message |

Thème sombre par défaut, thème clair automatique selon le réglage du visiteur.
Le logo est un PNG blanc sur fond transparent, inversé en thème clair par CSS.

## Voir le site en local

```
python -m http.server 8765
```

Puis ouvrir `http://localhost:8765`.

## Où modifier quoi

- **Les couleurs et les polices** : bloc `:root` en haut de `styles.css`. Une
  seule modification s'applique aux sept pages, thème clair compris.
- **Les prix des forfaits** : `forfaits.html`, `services.html` et `index.html`.
- **Les prix des options** : `forfaits.html` et `services.html`.
- **L'adresse e-mail** : `contact.html`, un seul endroit.
- **Le domaine** dans `robots.txt` (1 ligne) et `sitemap.xml` (6 lignes).

## Notes techniques

- `_headers` est lu par Netlify uniquement (en-têtes de sécurité, cache du logo).
  GitHub Pages l'ignore.
- `.nojekyll` empêche GitHub Pages de passer les fichiers dans Jekyll, qui
  supprimerait les fichiers commençant par un tiret bas.
- Le formulaire de contact n'envoie rien tout seul : il n'y a pas de serveur
  derrière. Il rédige le message, que le visiteur copie et envoie par Instagram
  ou par e-mail.
