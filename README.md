# 🎬 RE — Site Vitrine

> **RE** est un réseau culturel mobile qui te permet de découvrir quoi regarder, lire ou jouer… grâce aux gens qui comptent vraiment pour toi.

---

## 🌐 Ce site, c'est quoi ?

Ce dépôt est le **site vitrine** de l'application mobile **RE**.

Ce n'est **pas** une version web de l'app. Pas de feed, pas de recommandations, pas d'interactions sociales ici. Le site a deux objectifs simples :

- 📣 **Présenter RE** — l'application, ses valeurs, l'équipe derrière le projet
- ⚙️ **Administrer son compte** — quelques fonctions utiles pour les utilisateurs déjà inscrits

---

## 📱 RE, l'application mobile

Des centaines de suggestions partout… et pourtant rien à lancer.

**RE** résout ce problème d'une façon simple : plutôt qu'une boîte noire nourrie aux avis de millions d'inconnus, RE te montre ce que **tes amis aiment vraiment**.

### 💡 Les grands principes

| | |
|---|---|
| 🎭 | **Un réseau culturel, pas social** — Ici, on partage ce qu'on regarde, ce qu'on lit, ce qu'on aime. RE est centré sur une seule chose : les œuvres qui marquent. |
| 👥 | **Les bonnes personnes** — Pas besoin de 1000 contacts. Quelques proches dont tu connais vraiment les goûts valent mieux que des millions de notes anonymes. |
| 🔍 | **Zéro boîte noire** — Ici, rien ne sort de nulle part : chaque reco vient de quelqu'un que tu connais, et chaque suggestion de RE te dit pourquoi elle est là. |
| 🎮 | **Un réseau vivant** — Quiz, défis, mini-jeux… RE crée des interactions autour de la culture, pas juste une liste d'avis. |

---

## ⚙️ Ce que tu peux faire sur ce site

Bien que ce site ne soit pas l'application, les utilisateurs inscrits peuvent gérer leur compte directement depuis le navigateur :

- 🖼️ Changer sa **photo de profil**
- 👤 Modifier son **nom d'utilisateur**
- 📧 Changer son **adresse email** *(avec confirmation par lien)*
- 🔒 Mettre à jour son **mot de passe**
- 📩 Contacter l'**équipe** via le formulaire de contact

---

## 👨‍💻 L'équipe

**RE** est un projet fondé par deux développeurs, partis d'une frustration simple : ne jamais savoir quoi regarder ou lire malgré trop de choix.

| | |
|---|---|
| 🔵 **Florent** | Co-fondateur · Lead Dev Frontend — Cinéphile obsessionnel et passionné d'UX, à l'origine du projet. |
| 🟣 **Simon** | Co-fondateur · Dompteur de Backend — Passionné d'informatique, de séries et de bouquins, il a fusionné ses addictions pour créer RE. |

---

## 📲 Télécharger l'application

RE est disponible gratuitement sur iPhone et Android :

- [App Store](https://apps.apple.com/us/app/re/id6783426060)
- [Google Play](https://play.google.com/store/apps/details?id=fr.re.app)

Ce n'est que la première version : la suite se construit avec vos retours. 🚀

---

*Ce site vitrine est développé avec React + Vite.*

## Administration des jeux

Après connexion, le profil affiche « Administrer les jeux » si le backend confirme
l'accès. La page `/admin/games` contient les onglets MoviePoster et MovieYear :
ajout/modification des questions, dépôt et aperçu des affiches, réponses, activation
et ordre des questions, ainsi que les paramètres des catalogues. MoviePoster garde
ses variantes France/International ; MovieYear permet aussi de créer un catalogue.
Les modifications s'appliquent aux nouvelles parties.

L'accès n'est pas décidé par une liste d'emails dans React : configurer
`GAME_ADMIN_EMAILS` dans le backend Symfony et vérifier l'adresse du compte.
Le backend refuse les appels non autorisés même en ouvrant directement l'URL.
Déployer ce backend avant d'utiliser la nouvelle interface.

Pour travailler avec l'API Symfony locale, créer `.env.local` :

```dotenv
VITE_API_ORIGIN=http://localhost
```

Puis lancer `npm run dev`. Les chemins `/api` et `/gaming` sont transmis au backend
par le proxy Vite. Sans configuration, l'API distante existante reste utilisée.
Redémarrer Vite après un changement de configuration ; cette variable est publique
et ne doit jamais contenir de secret. En production, utiliser une origine HTTPS
et autoriser l'origine du site dans la configuration CORS du backend.

Les images (JPEG/PNG/WebP, 5 Mo et 4096 pixels maximum par dimension) sont envoyées
au stockage par l'API : il faut ensuite enregistrer la question. MoviePoster garde
quatre réponses et une seule bonne réponse ; MovieYear garde trois affiches et
une année correcte, entre les bornes fournies par le serveur.

Vérifications : `npm test`, `npm run build`.
