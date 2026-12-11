# Abricot — API backend

API REST de gestion de projets collaboratifs : comptes, projets, contributeurs, tâches, commentaires et tableau de bord. Le backend utilise Express, TypeScript (cible ES2020), Prisma 6 et MongoDB. Le frontend Next.js se lance depuis son propre dépôt.

Dépôt de cette version modifiée : [ViTj4/saas-de-gestion-de-taches-backend](https://github.com/ViTj4/saas-de-gestion-de-taches-backend).

Pour récupérer les sources :

```sh
git clone https://github.com/ViTj4/saas-de-gestion-de-taches-backend.git
cd saas-de-gestion-de-taches-backend
```

Utiliser la version du backend correspondant au frontend livré. Le dépôt OpenClassrooms d’origine est conservé comme historique de départ ; il ne remplace pas cette version modifiée.

## Parcours de démarrage

1. Récupérer le dépôt backend livré et ouvrir un terminal à sa racine, là où se trouvent `package.json` et `compose.yaml`.
2. Choisir **un seul** mode ci-dessous : Docker pour toute l'API, ou Node local avec MongoDB dans Docker.
3. Vérifier `/health`, puis lancer le frontend selon son README.
4. Créer les comptes depuis la page d'inscription. Aucun compte préexistant n'est nécessaire.

| Service                          | Adresse locale                    |
| -------------------------------- | --------------------------------- |
| Frontend, lancé séparément       | <http://localhost:3000>           |
| API REST                         | <http://localhost:8000>           |
| Swagger interactif               | <http://localhost:8000/api-docs/> |
| État de l'API                    | <http://localhost:8000/health>    |
| MongoDB, accès depuis la machine | `127.0.0.1:27017`                 |

## Prérequis

- Git ou une archive contenant la version livrée complète.
- Télécharger et installer [MongoDB Compass depuis le site officiel](https://www.mongodb.com/try/download/compass), en choisissant la version adaptée à son système, pour consulter la base avec une interface graphique. Voir [la connexion à MongoDB Compass](docs/EXPLOITATION.md#accès-avec-mongodb-compass). Compass est un client : le serveur MongoDB reste démarré par Docker.
- Docker Desktop démarré, avec les conteneurs Linux et Docker Compose v2 (`docker compose version`). Sous Windows, Docker Desktop utilise généralement WSL 2.
- Node.js **24 LTS recommandé** et npm pour le développement local, les tests et la génération de secrets. L'image Docker fournie utilise Node.js 22 et npm 12.2.3.
- Ports `8000` et `27017` disponibles. Prévoir aussi le port `3000` pour le frontend.

Les commandes se lancent depuis la racine du backend. Les chemins qui contiennent des espaces doivent être entourés de guillemets lors d'un `cd`.

## 1. Configurer l'environnement

Créer `.env` à partir du modèle versionné `.env.example`.

PowerShell :

```powershell
Copy-Item .env.example .env
```

macOS / Linux :

```sh
cp .env.example .env
```

Sur une installation existante, conserver le `.env` présent au lieu de l'écraser. Remplacer toutes les valeurs `REPLACE_*` nécessaires au mode choisi ; ne pas versionner `.env`.

Générer trois valeurs distinctes en lançant cette commande trois fois : une pour `JWT_SECRET`, une pour `MONGO_ROOT_PASSWORD`, une pour `MONGO_APP_PASSWORD`.

```sh
node -p "require('node:crypto').randomBytes(32).toString('hex')"
```

Générer ensuite `MONGO_REPLICA_KEY` :

```sh
node -p "require('node:crypto').randomBytes(96).toString('base64')"
```

Copier chaque résultat dans la variable correspondante du `.env`. Le mot de passe applicatif en hexadécimal peut être inséré dans une URI MongoDB sans encodage supplémentaire. Avec d'autres caractères, encoder les caractères réservés de l'URI.

| Variable              | Utilisation                                                                                                                                                 |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `JWT_SECRET`          | Obligatoire pour signer et vérifier les JWT, dans les deux modes.                                                                                           |
| `MONGO_ROOT_PASSWORD` | Obligatoire pour Docker : administration MongoDB et initialisation.                                                                                         |
| `MONGO_APP_PASSWORD`  | Obligatoire pour Docker : compte `abricot`, limité à la base `abricot`.                                                                                     |
| `MONGO_REPLICA_KEY`   | Obligatoire pour Docker : clé interne du replica set MongoDB.                                                                                               |
| `DATABASE_URL`        | Obligatoire pour Node local. Docker construit sa propre URI avec le service `mongodb`.                                                                      |
| `PORT`                | Port du serveur Node local, `8000` par défaut. Compose fixe le port à `8000`.                                                                               |
| `NODE_ENV`            | Mode Node local, `development` conseillé. Compose fixe `production`.                                                                                        |
| `JWT_EXPIRES_IN`      | Durée des JWT, `7d` par défaut. Cette variable n'est pas transmise au backend par le Compose fourni ; elle est configurable directement en mode Node local. |

`DATABASE_URL` doit pointer sur **MongoDB avec un replica set initialisé**. Une instance MongoDB autonome sans replica set ne convient pas aux transactions Prisma. Le Compose fourni initialise automatiquement `rs0`.

## 2A. Démarrer l'ensemble du backend avec Docker

Ce mode ne nécessite pas `npm ci` sur la machine pour faire fonctionner l'API.

```sh
docker compose up -d --build
docker compose ps -a
docker compose logs --tail=80 backend
```

Attendre que le service `backend` soit sain (`healthy`) ou que `GET /health` réponde avant de lancer les parcours du frontend.

Le premier démarrage télécharge les images et installe les dépendances dans l'image ; une connexion Internet est nécessaire. Le service `mongodb-init` doit terminer avec le code **0** : son état `Exited (0)` est normal.

Ordre de démarrage automatique :

1. MongoDB démarre avec authentification.
2. `mongodb-init` initialise `rs0`, attend un nœud primaire, puis crée l'utilisateur applicatif s'il n'existe pas déjà.
3. Le backend génère son client Prisma pendant la construction de l'image ; au démarrage, il exécute `prisma db push --skip-generate`, puis lance le code compilé.

Pour suivre les erreurs d'initialisation :

```sh
docker compose logs --tail=80 mongodb-init
docker compose logs --tail=80 mongodb
```

Après modification du code backend, reconstruire l'image :

```sh
docker compose up -d --build backend
```

Le Compose ne monte pas les sources en direct. Un simple `restart` ne prend donc pas en compte une modification du code.

## 2B. Développer l'API avec Node local et MongoDB dans Docker

Ce mode conserve l'initialisation automatique de MongoDB et permet le rechargement du serveur avec Nodemon.

Si le backend Docker est déjà lancé, l'arrêter pour libérer le port `8000` :

```sh
docker compose stop backend
```

Démarrer uniquement la base et son initialisation :

```sh
docker compose up -d mongodb mongodb-init
docker compose ps -a
```

Attendre que `mongodb-init` soit terminé en `Exited (0)` avant de continuer. `docker compose up -d` rend la main avant la fin de l'initialisation ; vérifier l'état avec `docker compose ps -a` et les journaux si nécessaire.

Dans `.env`, compléter `DATABASE_URL` avec le **même** `MONGO_APP_PASSWORD` que celui configuré pour Docker :

```text
mongodb://abricot:MOT_DE_PASSE_APPLICATIF@127.0.0.1:27017/abricot?authSource=abricot&replicaSet=rs0&directConnection=true
```

`directConnection=true` permet au processus local d'utiliser le port publié, sans tenter de résoudre le nom interne Docker `mongodb` annoncé par le replica set. Le serveur MongoDB doit tout de même appartenir à `rs0`.

Puis installer et préparer l'API :

```sh
npm ci
npm run db:generate
npm run db:push
npm run dev
```

`npm ci` respecte le `package-lock.json`. Le client Prisma doit être régénéré après une modification de `prisma/schema.prisma`. `db:push` synchronise les collections et index avec ce schéma ; Prisma Migrate et les migrations SQL ne sont pas utilisés ici.

Le processus garde le terminal ouvert. L'arrêter avec `Ctrl+C`. Pour une exécution compilée à la place du serveur de développement :

```sh
npm run build
npm start
```

Pour utiliser une autre instance MongoDB, remplacer `DATABASE_URL` par une URI authentifiée adaptée à son replica set. Les variables `MONGO_*` sont propres au Compose fourni et ne configurent pas une base distante.

## 3. Vérifier l'installation et raccorder le frontend

Ouvrir <http://localhost:8000/health> : la réponse doit avoir `success: true`. Le serveur établit sa connexion Prisma avant d'ouvrir son port. `/health` ne constitue cependant pas une vérification continue de la base de données.

Ouvrir <http://localhost:8000/api-docs/> pour accéder à Swagger. Pour les routes privées, s'inscrire ou se connecter, puis utiliser le JWT retourné dans le bouton **Authorize** de Swagger, ou l'en-tête `Authorization: Bearer <token>` dans un client HTTP.

Dans le dépôt frontend, définir dans `.env.local` :

```dotenv
BACKEND_URL=http://127.0.0.1:8000
```

Cette adresse est utilisée **par le serveur Next.js**. Le navigateur appelle les routes `/api/...` du frontend ; Next relaie les appels au backend. Aucun `NEXT_PUBLIC_*` ni partage de `JWT_SECRET` avec le frontend n'est nécessaire.

Le frontend lancé sur la machine utilise `127.0.0.1`. Si Next est ultérieurement conteneurisé, cette adresse devra être remplacée par une adresse joignable depuis son conteneur.

## Commandes disponibles

| Commande              | Effet                                                                                                  |
| --------------------- | ------------------------------------------------------------------------------------------------------ |
| `npm run dev`         | Serveur TypeScript avec rechargement Nodemon.                                                          |
| `npm run build`       | Compilation de `src/` vers `dist/`.                                                                    |
| `npm start`           | Exécution de `dist/index.js`, après compilation.                                                       |
| `npm run db:generate` | Génération du client Prisma.                                                                           |
| `npm run db:push`     | Synchronisation du schéma MongoDB ciblé par `DATABASE_URL`.                                            |
| `npm run db:studio`   | Lancement de l'outil Prisma Studio configuré par le projet. Compass est aussi utilisable pour MongoDB. |
| `npm test`            | Compilation, vérification du typage des tests, puis Jest avec couverture.                              |
| `npm run seed`        | **Remplacement destructif** des données par les données de démonstration ; voir ci-dessous.            |

### Vérifier le code

Pour exécuter les tests sur la machine, installer d'abord les dépendances avec `npm ci`, puis lancer :

```sh
npm run db:generate
npm test
```

Les tests utilisent des dépendances simulées, ne demandent pas de MongoDB démarré et ne modifient pas les données de l'application. La commande compile le backend et les types des tests, puis exécute Jest en série. Les seuils configurés sont de 100 % sur les statements, branches, fonctions et lignes de `src/`. Le rapport HTML est généré dans `coverage/lcov-report/index.html`. Cela ne remplace pas un test d'intégration avec MongoDB.

### Données de démonstration facultatives

Le démarrage normal ne lance **jamais** le seed. Préférer l'inscription depuis le frontend pour une première installation.

`npm run seed` supprime d'abord **tous les commentaires, affectations, tâches, membres, projets et utilisateurs** de la base visée par `DATABASE_URL`, puis crée les données définies dans `scripts/seed.ts`. L'utiliser uniquement sur une base de démonstration dédiée dont on accepte de perdre le contenu, après vérification de l'URI et sauvegarde si nécessaire.

Les comptes et leur mot de passe public de démonstration sont définis dans ce script. Les échéances de démonstration datent de 2024 : un Kanban filtré sur le mois courant pourra donc rester vide. Le seed ne fait pas partie de l'image Docker fournie ; les scripts ne sont pas copiés par le Dockerfile.

## Suite de la documentation

- [API, authentification, rôles et synchronisation](docs/API.md)
- [Arrêt, données, diagnostic et limites de déploiement](docs/EXPLOITATION.md)

Le projet ne propose pas de route de réinitialisation de mot de passe, de génération IA, de suppression de compte ou de révocation des JWT. Les interfaces IA et « mot de passe oublié » du frontend ne constituent pas des services backend opérationnels.
