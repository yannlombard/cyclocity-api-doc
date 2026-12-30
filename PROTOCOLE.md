# Protocole de vérification des routes

Deux buts : vérifier que chaque route décrite dans la [documentation](README.md) existe toujours, et documenter celles qui manquent. Chaque étape apporte une preuve plus forte que la précédente ; on s'arrête dès que la preuve suffit.

| Étape | Ce qu'on fait                              | Ce qu'on apprend                             | Compte            | Durée               |
| ----- | ------------------------------------------ | -------------------------------------------- | ----------------- | ------------------- |
| 1     | Demander au serveur ses routes (`OPTIONS`) | Existence, méthodes, paramètres, media-types | aucun             | 10 min              |
| 2     | Lire les routes publiques (`GET`)          | Réponse réelle, refus, droits                | aucun             | 1 min par route     |
| 3     | Lire les routes d'un compte (`GET`)        | Forme des données d'un compte                | compte de test    | 15 min              |
| 4     | Capturer l'app ou le site officiels        | Écritures : corps envoyé et réponse          | son propre compte | 10 min par parcours |
| 5     | Décider et mettre à jour la doc            |                                              |                   |                     |

## Règles

1. **Aucune écriture envoyée à la main.** `POST`, `PATCH`, `PUT` et `DELETE` s'observent en capture (étape 4). Seule exception : obtenir ou renouveler un client token ([§ 3.1](docs/authentification.md#31-client-token-taknv1)).
2. **Seulement ses propres données.** Un `GET` de compte ne vise que `/accounts/{son compte}/…`. Une route qui liste plusieurs comptes ou cherche une personne ne s'appelle pas, même si le serveur l'accepte. Si une réponse contient les données de quelqu'un d'autre : arrêter, ne rien garder, prévenir JCDecaux en privé.
3. **Les routes d'exploitant restent hors de la doc** : blocage de vélos, contrôle des stations, défauts, exports, recherche de comptes. L'outil écarte celles qu'il reconnaît ; relire les autres avant de les ajouter.
4. **Une requête par seconde au plus, depuis une connexion personnelle.** Arrêt au premier `429`, au deuxième `403` sans `code` ou à la deuxième connexion perdue, puis une heure d'attente ([§ 4.6](docs/conventions.md#46-limite-de-débit)).
5. **Rien de personnel dans une note** : ni token, ni adresse, ni identifiant de compte, ni position, ni carte. On garde les noms de champs et leurs types, avec les valeurs d'exemple de la doc (station 2002, vélo 20449).

## Avant l'étape 1 : recenser les routes connues ailleurs

Le serveur ne nomme que les routes voisines d'un chemin déjà connu. Les autres projets et les clients officiels fournissent les chemins manquants.

1. **Chercher les projets.** GitHub plafonne à 100 résultats par recherche : découper par langage, et chercher aussi `iam.cyclocity.fr`, `vnd.station.v4+json`, `vnd.bikes.v4+json` et `vls.web.`.

   ```bash
   for l in Python JavaScript TypeScript Java Kotlin Swift Go PHP; do
     gh search code 'api.cyclocity.fr' --language "$l" --limit 100 \
       --json repository,path --jq '.[]|[.repository.nameWithOwner,.path]|@tsv'; sleep 6
   done | sort -u
   ```

2. **Écarter** les projets qui ne lisent que `/gbfs/` (104 sur 132 le 30/12/2026), puis cloner les autres sans rien exécuter.
3. **Extraire** les chaînes qui contiennent un nom de ressource (`stations`, `accounts`, `trips`…), remplacer les valeurs par `{…}`, retirer ce que contient déjà l'OpenAPI.
4. **Lire les clients officiels** : la table de routes du site ([§ 1](docs/methodologie.md)) dans plusieurs villes, et les interfaces de l'app Android ([§ 7.8](docs/app-officielle.md#78-toutes-les-routes-de-lapp-android-361)). Ils connaissent des routes qu'aucun projet ne cite.
5. **Écrire chaque chemin inconnu** dans `outils/candidates.txt`, un par ligne (`/contracts/{contract}/…`), avec sa source en commentaire `#`. L'étape 1 dit s'il existe.

Restent hors d'atteinte : les dépôts privés, les apps fermées et les routes qu'aucun client n'appelle.

## Étape 1 : demander au serveur

Le serveur décrit ses routes en réponse à `OPTIONS` (format WADL). L'outil interroge chaque route de [`cyclocity.openapi.yaml`](cyclocity.openapi.yaml) et ses chemins parents, suit les routes voisines que le serveur nomme, puis compare. Il faut Node 20 ou plus récent, et `npm ci` une première fois (une seule dépendance, `yaml`).

```bash
node outils/releve-routes.mjs --essai   # 3 routes : stations, station, parks
node outils/releve-routes.mjs           # relevé complet
```

1. Lancer l'essai. `stations` doit être « servie » et `parks` « non servie, déjà signalée » (elle répond `404`). Sinon, s'arrêter : la méthode ne marche plus.
2. Lancer le relevé complet, puis lire `releves/AAAA-MM-JJ.md`.
3. Après un arrêt, attendre une heure et ajouter `--reprendre` (le même jour).
4. Refaire un relevé au moins 24 h plus tard avant de déclarer une route disparue.

`releves/` n'est pas versionné : le fichier `.json` contient aussi les routes d'exploitant.

**Limites.** Le serveur ne décrit ni les corps, ni les droits, ni l'effet d'une route. Ses media-types peuvent différer de ceux que l'API accepte vraiment. Une route sans lien avec un chemin déjà connu reste invisible : quand un autre projet en cite une, l'ajouter à `outils/candidates.txt`.

## Étape 2 : lire les routes publiques

À faire pour : les `GET` hors compte absents de la doc, ceux « sans description » ou « non servis », et ceux dont le statut est 🌐, 📚, 🧩 ou ⚠️.

```bash
TAKN=$(curl -s -X POST https://api.cyclocity.fr/auth/environments/PRD/client_tokens \
  -H 'Content-Type: application/json' \
  -d '{"code":"vls.web.lyon:PRD","key":"c3d9f5c22a9157a7cc7fe0e38269573bdd2f13ec48f867360ecdcbd35b196f87"}' \
  | jq -r .accessToken)

# Statut, media-type et code d'erreur, puis forme de la réponse sans ses valeurs
R='/contracts/lyon/stations/2002/bikes'; ACCEPT='application/vnd.station.v4+json'
curl -s -D - -o /tmp/r.json "https://api.cyclocity.fr$R" -H "Authorization: Taknv1 $TAKN" -H "Accept: $ACCEPT" \
  | grep -iE '^(HTTP|content-type|bloot-error-code)'
jq '(if type == "array" then .[0] else . end) | if type == "object" then map_values(type) else type end' /tmp/r.json
```

Quatre essais par route, dans cet ordre :

1. avec l'`Accept` relevé à l'étape 1 ;
2. sans `Accept`, pour savoir s'il est obligatoire (`406` ou `415`) ;
3. sans `Authorization`, pour savoir si la route est ouverte ;
4. avec le token d'une app mobile, si on en a un : certaines routes le refusent (`403 role.not.allowed`).

Pour un paramètre inconnu, partir d'une valeur neutre : la place Bellecour (`latitude=45.7578`, `longitude=4.8320`) plutôt que sa position.

## Étape 3 : lire les routes d'un compte

Le login coûte cher : Keycloak lie un compte à un seul appareil et bloque après quelques refus ([§ 3.2](docs/authentification.md#32-utilisateur--keycloak-openid-connect--pkce)).

1. Utiliser un compte de test, jamais ouvert dans l'app officielle.
2. Préparer toutes les lectures avant de se connecter : **un seul login pour la séance**, avec toujours le même `device_id`.
3. Lire d'abord les listes (`/periods`, `/sales`, `/subscriptions`), puis le détail d'un élément qu'elles contiennent. Une liste vide se note « vide », pas « inexistante ».
4. Se déconnecter avec `id_token_hint`, même après un échec, et vérifier la réponse.

Si le formulaire de login revient, s'arrêter : c'est un refus, il ne se rejoue pas.

## Étape 4 : capturer les écritures

Méthode du [§ 1.1](docs/methodologie.md#11-méthodologie-de-capture-charles-proxy) : une session Charles par parcours, l'heure de chaque action notée. On ne fait que des actions dont on a vraiment besoin, et on laisse l'app envoyer la requête.

Une écriture qu'aucun client officiel n'envoie ne peut pas être observée. Elle garde le statut 🧾 et la mention « effet inconnu ».

## Étape 5 : décider

**Routes déjà dans la doc**

| Constat                                                                       | Décision                                                  |
| ----------------------------------------------------------------------------- | --------------------------------------------------------- |
| Servie, mêmes méthodes                                                        | Garder le statut ; noter la date du relevé                |
| Servie, autre méthode                                                         | Corriger la méthode, statut 🧾                            |
| Réponse réelle à l'étape 2 ou 3                                               | ✅ live, avec la date                                     |
| Non servie, mais une lecture réussit                                          | La lecture l'emporte : garder la route                    |
| Non servie dans deux relevés espacés de 24 h, et lecture en `404` sans `code` | `x-not-served` et `deprecated` ; garder la route six mois |
| `404` avec un `code`, `401`, `403`, `405`, `406`, `415`                       | La route existe : chercher le bon appel                   |

**Routes absentes de la doc**

| Preuve obtenue                           | Statut                                                                                              |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Capture de l'app ou du site              | ✅                                                                                                  |
| Lecture réussie                          | ✅ live                                                                                             |
| Décrite par le serveur seulement         | 🧾, dans le tableau du [§ 5.11](docs/routes.md#511-routes-décrites-par-le-serveur-jamais-exercées-) |
| Citée par un autre projet, non retrouvée | Ne pas l'ajouter                                                                                    |

Le nom d'une méthode du serveur est un indice. Un rôle qu'on en déduit s'écrit « rôle probable ».

### Fiche à remplir pour chaque route

```text
Route           GET /contracts/lyon/…
Statut          ✅ live | ✅ | 🧾            Date : AAAA-MM-JJ
Preuve          relevé | curl | capture (app et version)
Nom serveur     findBy…
Auth            aucune | C | C+I             Token mobile : accepté | refusé | non testé
Accept          application/vnd.…            Sans Accept : 200 | 406 | 415
Paramètres      nom:type, obligatoire ou non
Réponse         { champ: type, … }
Erreurs         statut + code
Reste inconnu   …
```

### Mise à jour

1. `cyclocity.openapi.yaml`, la seule source des routes : chemin, `x-status`, autres sources dans `x-also`, précisions dans `description`. Une route retirée reçoit `deprecated: true` et `x-not-served` avec la date.
2. Le guide du sujet, dans `docs/guides/`, si la route change un parcours ou mérite un exemple ; les media-types au [§ 4.1](docs/conventions.md#41-négociation-de-contenu-versionnée).
3. `cyclocity.postman_collection.json`, sauf pour une route 🧾.
4. Puis, sans rien envoyer à l'API :

   ```bash
   npm run generer    # réécrit les tableaux de docs/routes.md
   npm run verifier   # liens, tableaux à jour, collection Postman
   npx @redocly/cli lint cyclocity.openapi.yaml
   ```

5. Relire le diff à la recherche de données personnelles avant de commiter.

Pour une route repérée grâce à un autre projet, citer ce projet ([§ 13](docs/sources.md)) et refaire la preuve soi-même. Ne pas recopier son texte ni ses tableaux si sa licence n'est pas compatible avec CC BY 4.0, ce qui est le cas de la GPL.

## Quand le refaire

- À chaque nouvelle version de l'app officielle : étape 1, puis les écarts.
- Tous les trois mois sinon.
- Dès qu'une route documentée répond `404`, `405`, `406` ou `415`.
