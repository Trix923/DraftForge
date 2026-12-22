# DraftForge

DraftForge est un outil fan gratuit pour les joueurs de League of Legends. Il réunit un simulateur de draft, un créateur de tier list et un tableau stratégique.

Le site est disponible en anglais, en français et en espagnol.

## Fonctionnalités

- **Draft** : picks et bans tour par tour dans l'ordre compétitif, en BO1, BO3 ou BO5, avec suivi de la série et mode fearless.
- **Tier List** : glisser-déposer des champions dans des tiers dont on choisit le nom et la couleur, avec recherche et filtre par rôle.
- **Tableau** : placement de champions sur la carte de la Faille, dessin au crayon, zoom, annuler et rétablir.

## Lancer le projet

Le site est en HTML, CSS et JavaScript, sans dépendance à installer ni étape de compilation.

1. Cloner le dépôt :

   ```bash
   git clone https://github.com/Trix923/DraftForge.git
   ```

2. Ouvrir `index.html` dans un navigateur, ou utiliser l'extension Live Server de VS Code.

Une connexion internet est nécessaire : la liste et les images des champions viennent de Data Dragon, le service de données de Riot Games.

## Organisation des fichiers

| Fichiers | Rôle |
| --- | --- |
| `index.html`, `home.css` | Page d'accueil |
| `draft.html`, `draft.css`, `draft.js` | Simulateur de draft |
| `tierlist.html`, `tierlist.css`, `tierlist.js` | Tier list |
| `board.html`, `board.css`, `board.js` | Tableau stratégique |
| `shared.js` | Traductions, rôles des champions, navigation |
| `style.css` | Styles communs aux quatre pages |

## Licence

Le code est sous licence MIT (voir `LICENSE`).

Cette licence ne couvre ni les éléments de League of Legends (images des champions, carte, noms), qui appartiennent à Riot Games, ni la police Coolvetica, qui garde sa propre licence.

## Mention Riot Games

DraftForge est un projet de fan réalisé dans le cadre de la politique « Legal Jibber Jabber » de Riot Games, avec des éléments dont Riot Games est propriétaire. Riot Games ne soutient pas ce projet et ne le sponsorise pas.
