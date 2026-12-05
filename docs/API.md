# API, règles d'accès et synchronisation

Retour au [guide de démarrage](../README.md).

## Architecture et source des contrats

```text
src/routes/ → middleware d'authentification et validation Joi
            → controllers/ → services/ → Prisma → MongoDB
```

- `src/index.ts` charge la configuration, déclare les routes et démarre Express après connexion à la base.
- `src/validators/` contient les contrats d'entrée Joi ; `validate-request.ts` les applique avant les contrôleurs.
- `src/controllers/` adapte HTTP aux services et produit les réponses.
- `src/services/` contient les opérations métier. Les factories acceptent des dépendances simulées pour les tests.
- `src/utils/permissions.ts` définit les droits par projet.
- `src/utils/controller-errors.ts` traduit les erreurs métier en codes HTTP.
- `src/config/swagger.ts` et les annotations des contrôleurs décrivent l'API dans Swagger.
- `prisma/schema.prisma` définit les collections, relations et index MongoDB.

Swagger est accessible sur <http://localhost:8000/api-docs/>. Les requêtes lancées depuis cette interface modifient réellement la base ciblée. Les adresses de production `example.com` figurant dans Swagger sont des exemples, pas des services livrés. En cas d'écart descriptif, vérifier les routes, les schémas Joi et le service concerné.

## Authentification

L'inscription et la connexion renvoient notamment `data.user` et `data.token`. Les autres routes métier demandent :

```http
Authorization: Bearer <JWT obtenu par connexion ou inscription>
Content-Type: application/json
```

Dans Swagger, coller le JWT dans **Authorize** pour le schéma `bearerAuth`. Le backend attend le jeton dans l'en-tête, pas dans l'URL. Ne pas l'insérer dans une capture, un dépôt ou un journal partagé.

Le frontend conserve ce JWT dans un cookie HttpOnly sur l'origine Next.js et le transmet au backend depuis ses routes serveur. Le backend ne crée pas de session serveur persistante et ne reçoit pas directement ce cookie.

La durée des jetons est de `7d` par défaut, via `JWT_EXPIRES_IN`. Il n'existe pas de refresh token, de route de déconnexion ou de liste de révocation. La déconnexion du frontend efface son cookie et ses états locaux ; elle ne révoque pas un JWT déjà copié ailleurs. Une modification de profil ou de mot de passe n'invalide pas automatiquement tous les JWT déjà émis. Changer `JWT_SECRET` invalide tous les jetons signés avec l'ancienne valeur.

À l'inscription et au changement de mot de passe : au moins huit caractères, une majuscule, une minuscule, un chiffre et un caractère parmi `@$!%*?&`. Seuls les lettres non accentuées, chiffres et caractères spéciaux de cette liste sont autorisés. La connexion vérifie un mot de passe existant sans lui réappliquer cette politique de création.

## Routes disponibles

Toutes les routes ci-dessous sont relatives à `http://localhost:8000`. Les paramètres `:id`, `:taskId`, `:commentId` et `:userId` sont des identifiants MongoDB hexadécimaux de 24 caractères.

| Méthode                | Route                                             | Usage                                                                |
| ---------------------- | ------------------------------------------------- | -------------------------------------------------------------------- |
| `POST`                 | `/auth/register`                                  | Inscription publique : `email`, `password`, `name` facultatif.       |
| `POST`                 | `/auth/login`                                     | Connexion publique : `email`, `password`.                            |
| `GET`                  | `/auth/profile`                                   | Profil du compte connecté.                                           |
| `PUT`                  | `/auth/profile`                                   | Modifier `name` et/ou `email`.                                       |
| `PUT`                  | `/auth/password`                                  | Modifier le mot de passe avec `currentPassword` et `newPassword`.    |
| `GET`, `POST`          | `/projects`                                       | Lister les projets accessibles ou créer un projet.                   |
| `GET`, `PUT`, `DELETE` | `/projects/:id`                                   | Lire, modifier ou supprimer un projet.                               |
| `POST`                 | `/projects/:id/contributors`                      | Ajouter un utilisateur existant par `email`, avec `role` facultatif. |
| `DELETE`               | `/projects/:id/contributors/:userId`              | Retirer un membre, à l'exception du propriétaire.                    |
| `GET`, `POST`          | `/projects/:id/tasks`                             | Lister ou créer les tâches d'un projet.                              |
| `GET`, `PUT`, `DELETE` | `/projects/:id/tasks/:taskId`                     | Lire, modifier ou supprimer une tâche.                               |
| `GET`, `POST`          | `/projects/:id/tasks/:taskId/comments`            | Lister ou publier des commentaires.                                  |
| `GET`, `PUT`, `DELETE` | `/projects/:id/tasks/:taskId/comments/:commentId` | Lire, modifier ou supprimer un commentaire.                          |
| `GET`                  | `/users/search?query=&page=1`                     | Annuaire authentifié, recherche facultative et pagination.           |
| `GET`                  | `/dashboard/assigned-tasks`                       | Tâches assignées à l'utilisateur connecté.                           |
| `GET`                  | `/dashboard/projects-with-tasks`                  | Projets contenant des tâches assignées à l'utilisateur.              |
| `GET`                  | `/dashboard/stats`                                | Compteurs personnels de tâches et de projets.                        |
| `GET`                  | `/events/projects`                                | Flux SSE authentifié de notifications de changement.                 |

Les routes publiques techniques sont `GET /`, `GET /health` et la documentation `/api-docs/`. Elles ne nécessitent pas de JWT.

### Données d'entrée principales

| Ressource              | Contrat backend                                                                                                                                                    |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Projet                 | `name` de 2 à 100 caractères, `description` de 500 caractères maximum, `contributors` sous forme d'emails à la création.                                           |
| Membre                 | `email` d'un compte existant ; rôles `ADMIN` ou `CONTRIBUTOR`, avec `CONTRIBUTOR` par défaut.                                                                      |
| Tâche                  | `title` de 2 à 200 caractères, `description` de 1 000 caractères maximum, `dueDate` en ISO 8601, `assigneeIds` sous forme d'identifiants d'utilisateurs du projet. |
| Statut                 | `TODO`, `IN_PROGRESS`, `DONE`, `CANCELLED`. Une création démarre à `TODO` ; le statut se modifie via `PUT`.                                                        |
| Priorité               | `LOW`, `MEDIUM`, `HIGH`, `URGENT`, avec `MEDIUM` par défaut.                                                                                                       |
| Commentaire            | `content` non vide, de 2 000 caractères maximum.                                                                                                                   |
| Recherche utilisateurs | `query` facultatif, 100 caractères maximum ; `page` entier de 1 à 10 000. Réponse `data.users` et `data.hasMore`, vingt utilisateurs par page.                     |

Le backend autorise notamment une description ou une échéance absente pour une tâche ; le frontend demande davantage d'informations lors de la création. Ces contraintes d'interface ne remplacent pas la validation du backend.

Les entrées JSON ne sont pas converties automatiquement en types métier, à l'exception de la pagination de recherche. Les espaces de début et fin sont retirés des champs de texte concernés ; les mots de passe restent inchangés. Les champs inconnus sont retirés par la validation Joi.

La mise à jour des informations d'un projet et celle de sa liste de membres sont des opérations API distinctes. Le frontend les enchaîne ; cet ensemble n'est pas une transaction atomique. Un échec intermédiaire peut donc laisser une modification partielle à relire avant de réessayer.

Lorsqu'un `PUT` de tâche contient `assigneeIds`, le service recrée les affectations et leurs dates `assignedAt`. Le frontend omet ce champ si l'ensemble des assignés n'a pas changé, pour préserver ces dates.

### Réponses

Une opération métier réussie renvoie habituellement :

```json
{
  "success": true,
  "message": "Description de l'opération",
  "data": {}
}
```

Le contenu de `data` dépend de la route : `user`, `token`, `projects`, `project`, `tasks`, `task`, `comments`, `comment`, `users`, `hasMore` ou `stats`. Les routes techniques `/` et `/health` ont un format différent, sans enveloppe `data`.

| Code HTTP    | Cas courant                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------ |
| `200`, `201` | Lecture ou opération réussie, création.                                                                      |
| `400`        | JSON ou champs invalides, affectation refusée, retrait du propriétaire impossible.                           |
| `401`        | JWT absent/invalide/expiré, identifiants ou mot de passe courant incorrects.                                 |
| `403`        | Utilisateur authentifié sans le droit requis.                                                                |
| `404`        | Ressource ou route introuvable. Un contrôle d'accès peut produire un `403` avant une recherche de ressource. |
| `409`        | Email déjà utilisé ou utilisateur déjà membre.                                                               |
| `500`        | Échec technique côté backend.                                                                                |

Les erreurs de validation fournissent des détails par champ dans `data.errors`. Les codes d'erreur métier sont centralisés dans `src/constants/business-error-codes.ts` ; les clients ne doivent pas dépendre du texte exact d'un message.

## Droits par projet

Il n'existe pas de rôle administrateur global. Le créateur d'un projet en est le propriétaire et dispose des droits `ADMIN` sur ce projet. Un utilisateur peut avoir des droits différents dans chacun de ses projets.

| Action                                                      | Propriétaire / membre ADMIN       | CONTRIBUTOR                       | Non-membre |
| ----------------------------------------------------------- | --------------------------------- | --------------------------------- | ---------- |
| Lire le projet, ses tâches et commentaires                  | Oui                               | Oui                               | Non        |
| Modifier/supprimer le projet, ajouter/retirer des membres   | Oui                               | Non                               | Non        |
| Créer/supprimer des tâches du projet                        | Oui                               | Oui                               | Non        |
| Modifier une tâche, sa priorité, ses assignés ou son statut | Oui                               | Non                               | Non        |
| Publier un commentaire                                      | Oui                               | Oui                               | Non        |
| Modifier un commentaire                                     | Son propre commentaire uniquement | Son propre commentaire uniquement | Non        |
| Supprimer un commentaire                                    | Tous les commentaires du projet   | Son propre commentaire uniquement | Non        |

Le propriétaire ne peut pas être retiré de son projet. Le rôle d'un membre est facultatif lors de son ajout par l'API ; l'interface actuelle d'ajout de contributeurs n'est pas un écran de gestion fine des rôles.

Les compteurs du Dashboard sont calculés à partir des assignations du compte. `urgent` inclut les priorités `HIGH` et `URGENT`, tous statuts confondus. `overdue` inclut les tâches à échéance dépassée dont le statut diffère de `DONE`, y compris une tâche `CANCELLED`. Les groupes de statut absents de `byStatus` représentent zéro. Le frontend précise que cette synthèse est indépendante des filtres et du mois affiché.

## Synchronisation SSE

`GET /events/projects` est un flux HTTP long authentifié par Bearer. Il émet :

- `ready` à l'ouverture, pour demander au client de relire ses données et rattraper les changements survenus avant la connexion ;
- `project-changed` après une écriture réussie sur un projet, une tâche, un commentaire ou une contribution, avec `{ "projectId": "…", "actorId": "…" }` ;
- `session-expired` à l'expiration du JWT, suivi de la fermeture du flux.

Les notifications sont adressées aux comptes concernés. Elles ne contiennent ni contenu métier ni jeton. Des lignes de maintien de connexion sont émises toutes les trente secondes sans interroger la base.

Le flux signale qu'une lecture est nécessaire ; il ne remplace ni les réponses REST ni les contrôles d'accès. Il ne conserve pas d'historique et ne rejoue pas d'événements après une reconnexion. Le frontend relit alors les ressources, invalide son cache et ferme le flux lorsque l'onglet est masqué, hors ligne ou déconnecté.

Le transport est en mémoire dans **une seule instance Node**. Plusieurs instances nécessiteraient un bus partagé avant de garantir la diffusion entre elles. Une écriture effectuée directement dans MongoDB ne déclenche pas ce mécanisme. Les éditions simultanées restent soumises aux règles du backend : il n'existe pas de contrôle de version empêchant automatiquement l'écrasement d'une modification concurrente.
