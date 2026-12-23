# DraftForge

DraftForge est un outil fan gratuit pour les joueurs de League of Legends. Il réunit un simulateur de draft, un créateur de tier list et un tableau stratégique.

Le site est disponible en anglais, en français et en espagnol.

**Version bêta (v0.1.0-beta)** : [essayer DraftForge](https://trix923.github.io/DraftForge/) · [signaler un bug](https://github.com/Trix923/DraftForge/issues/new)

## Fonctionnalités

- **Draft** : picks et bans tour par tour dans l'ordre compétitif, en BO1, BO3 ou BO5, avec suivi de la série et mode fearless.
- **Tier List** : glisser-déposer des champions dans des tiers dont on choisit le nom, la couleur et l'ordre, avec recherche et filtre par rôle. Sur téléphone, on touche un champion puis son tier.
- **Tableau** : placement de champions sur la carte de la Faille, dessin au crayon, zoom, annuler et rétablir. Fonctionne aussi au doigt.

## Lancer le projet

Le site est en HTML, CSS et JavaScript, sans dépendance à installer ni étape de compilation.

1. Cloner le dépôt :

   ```bash
   git clone https://github.com/Trix923/DraftForge.git
   ```

2. Ouvrir `index.html` dans un navigateur, ou utiliser l'extension Live Server de VS Code.

Une connexion internet est nécessaire : la liste et les images des champions viennent de Data Dragon, le service de données de Riot Games.

Les drafts, tier lists et tableaux sont enregistrés dans le navigateur (`localStorage`), jamais envoyés ailleurs.

## Organisation des fichiers

```
index.html, draft.html, tierlist.html, board.html   Les quatre pages
css/
  base.css           Styles communs : couleurs, menu, boutons, popup
  home.css, draft.css, tierlist.css, board.css
js/
  translations.js    Textes en anglais, français et espagnol
  common.js          Langue, menu, bas de page, popup
  champions.js       Liste des champions, rôles, recherche
  draft.js, tierlist.js, board.js
assets/
  img/  flags/  fonts/
```

### Modifications courantes

- **Nouveau champion** : il apparaît tout seul. Ajouter seulement son rôle dans `CHAMPION_ROLES` (`js/champions.js`).
- **Texte** : modifier la clé dans les trois langues de `js/translations.js`.
- **Couleurs** : modifier les variables en haut de `css/base.css`.
- **Numéro de version** : modifier `VERSION` en haut de `js/common.js`, et la ligne « Version bêta » de ce README.

## Licence

Le code est sous licence MIT (voir `LICENSE`).

Cette licence ne couvre ni les éléments de League of Legends (images des champions, carte, noms), qui appartiennent à Riot Games, ni la police Coolvetica, qui garde sa propre licence. Les drapeaux viennent de [country-flag-icons](https://gitlab.com/catamphetamine/country-flag-icons) (licence MIT).

## Mention Riot Games

DraftForge est un projet de fan réalisé dans le cadre de la politique « Legal Jibber Jabber » de Riot Games, avec des éléments dont Riot Games est propriétaire. Riot Games ne soutient pas ce projet et ne le sponsorise pas.
