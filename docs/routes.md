[← Sommaire](../README.md#sommaire)

# 5. Référence des endpoints

Les tableaux de cette page sont générés depuis [`cyclocity.openapi.yaml`](../cyclocity.openapi.yaml), la seule source des routes : une correction se fait là, puis `npm run generer`. Les corps, les exemples et les parcours sont dans les [guides](../README.md#sommaire).

**Lire une ligne** : la route est relative à `https://api.cyclocity.fr/contracts/{contract}` (`lyon` pour Vélo'v), sauf quand elle commence par `/contracts`, `/auth`, `/documents` ou `/open-data-platform-webapp`. **Auth** : `C` = client token seul, `C+I` = client token + `Identity`, `C (+I)` = `Identity` facultatif. **404** = le serveur ne servait plus la route au relevé du 30/12/2026.

**Légende de la colonne Preuve** (à quoi se fier) :

| Statut  | Signification                                                                                                                                                                                                                                                                                                                                                                      | Niveau de confiance                                          |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| ✅      | **Observé** en capture réseau de l'app iOS officielle ou du site web : méthode, headers, corps et réponse confirmés                                                                                                                                                                                                                                                                | Élevé                                                        |
| ✅ live | **Vérifié par requête directe** le 18/08/2026, ou à la date indiquée, le 30/12/2026 pour les routes ajoutées ce jour-là, avec le client token web (comportement reproduit hors de l'app)                                                                                                                                                                                           | Élevé                                                        |
| ⚠️ live | Testé en direct, mais réponse inattendue (voir la description : media-type inconnu, `406`...)                                                                                                                                                                                                                                                                                      | À creuser                                                    |
| 🌐      | **Déclaré** dans la configuration du front web `velov.grandlyon.com` (route et media-type existent, non exercée en capture)                                                                                                                                                                                                                                                        | Moyen                                                        |
| 📱      | **Lu dans le binaire de l'app Android officielle** (interfaces Retrofit décompilées) : la 3.6.1 depuis le 23/10/2026 (table complète au [§ 7.8](app-officielle.md#78-toutes-les-routes-de-lapp-android-361)), la 3.3.10 auparavant (mars 2026, la version est dite quand elle compte). Route, méthode, media-type et forme du corps confirmés dans le code, non exercés en capture | Élevé sur la forme, non exercé                               |
| 📚      | **Documenté par Pikari0** (app Android décompilée, 2018), non revérifié ici                                                                                                                                                                                                                                                                                                        | Faible (peut avoir changé)                                   |
| 🧩      | **Documenté par VLSKit** (client Swift communautaire, 2026), non revérifié ici                                                                                                                                                                                                                                                                                                     | Moyen                                                        |
| 🧾      | **Décrit par le serveur** : la route figure dans sa réponse à `OPTIONS` ([`PROTOCOLE.md`](../PROTOCOLE.md), relevé du 30/12/2026), jamais lue avec succès                                                                                                                                                                                                                          | Existence et méthode sûres ; corps, droits et effet inconnus |

Le premier symbole donne la meilleure preuve ; les suivants, les autres sources qui citent la même route.

<!-- Généré par outils/generer-routes.mjs : ne rien modifier sous cette ligne. -->

## Client token

Guide : [§ 3.1](authentification.md#31-client-token-taknv1).

| Méthode | Route | Auth | Résumé | Preuve |
| --- | --- | --- | --- | --- |
| `POST` | `/auth/access_tokens` | aucune | Renouveler le client token | ✅ 📱 |
| `POST` | `/auth/environments/PRD/account_tokens` | C | Token de compte | 🌐 🧩 |
| `POST` | `/auth/environments/PRD/client_tokens` | aucune | Obtenir un client token (Taknv1) | ✅ 📱 |

<details>
<summary>Précisions, route par route</summary>

- **`POST` `/auth/environments/PRD/account_tokens`** : Déclaré par le front web et par VLSKit, jamais observé.
- **`POST` `/auth/environments/PRD/client_tokens`** : Le couple `code`/`key` est une constante des clients officiels (non liée à un compte). Celui du site web est public (dans le bundle Angular) : `vls.web.lyon:PRD`. Le token dure 2 h ; le `refreshToken` permet de le renouveler via `POST /auth/access_tokens`. L'app Android 3.6.1 (`pg/b`) l'envoie en `application/json; charset=UTF-8` et ne le redemande qu'à l'expiration du token.

</details>

## Contrat, configuration, contenus

Guide : [§ 5.1](guides/contrat.md).

| Méthode | Route | Auth | Résumé | Preuve |
| --- | --- | --- | --- | --- |
| `GET` | `/contracts` | C | Liste des 21 contrats de la plateforme (objets complets, features incluses) | ✅ live |
| `GET` | `/contracts/{contract}` | C | Métadonnées du contrat + features (175 sur Lyon) | ✅ 📱 |
| `GET` | `/assets/{documentId}` | C | Asset (image...) en base64 | ✅ 📱 |
| `GET` | `/bikemodels?isValid=` | C | Modèles de vélo en location longue durée (« MyVélo'v ») | ✅ 📱 |
| `GET` | `/bikemodels/{bikeModelId}` | C | Un modèle de vélo | ✅ live |
| `GET` | `/bikemodels/{bikeModelId}/picture` | C | Image d'un modèle de vélo | 🌐 |
| `GET` | `/campaigns` | C | Campagnes promotionnelles (36 sur Lyon, dont des codes génériques) | ✅ live |
| `GET` | `/campaigns/{campaignId}` | C | Une campagne promotionnelle | ✅ live 📱 |
| `GET` | `/cgau` | C | Toutes les versions des CGU | ✅ live 📱 |
| `GET` | `/cgau/{documentId}/file` | C | PDF de CGU par identifiant | 🌐 |
| `GET` | `/cgau/{type}/valid` | C | Version valide des CGU d'un type (à renvoyer dans les process, `cgauVersion`) | ✅ 📱 |
| `GET` | `/cgau/{type}/valid/file` | C | PDF des CGU valides d'un type, en base64 dans une enveloppe JSON | ✅ live 📱 |
| `GET` | `/cgau/{type}/versions/{version}` | C | Une version des CGU | 🌐 |
| `GET` | `/cgau/{type}/versions/{version}/file` | C | PDF d'une version donnée des CGU (même enveloppe que `.../valid/file`) | ✅ live 📱 |
| `GET` | `/cgau/valid` | C | CGU valides, tous types | 🌐 |
| `GET` | `/contents?contentType=` | C | Contenus éditoriaux HTML | ✅ live 📱 |
| `GET` | `/defect-type-groups?locale=&withDefectTypes=` | C | Motifs de « Je déconseille » par groupe (app Android 3.6.1, `Accept: application/vnd.defect-type-group.v1+json`) | ✅ live 📱 |
| `GET` | `/defect-types?domain=&category=&active=` | C | Types de défauts signalables (exige `Accept: application/vnd.defect-type.v1+json`) | ✅ live 📱 |
| `GET` | `/defect-types/{defectTypeId}` | C | Un type de défaut | ✅ live 📱 |
| `GET` | `/defects?valid=` | C | Défauts (obsolète) | 📚 |
| `GET` | `/documents/{documentId}` | C | Document (CGU, justificatif) | 🌐 |
| `GET` | `/events?page=&size=` | C | Événements stations (fermetures, travaux), page Spring | ✅ 📱 |
| `GET` | `/events/{eventId}` | C | Un événement station | ✅ live 📱 |
| `GET` | `/faqs/{faqId}` | C | Une question de la FAQ | 🌐 |
| `POST` | `/faqs/search` | C | FAQ d'un topic (`GET /faqs` -> 405) | ✅ 📱 |
| `GET` | `/features` | C | Les features seules | ✅ |
| `GET` | `/features/{name}` | C | Une feature | ✅ live |
| `GET` | `/items?isValid=` | C | Articles (`[]` sur Lyon) | ✅ live |
| `GET` | `/items/{itemId}/logo` | C | Logo d'un article | 🌐 📱 |
| `GET` | `/locales` | C | Langues du contrat | ✅ live |
| `GET` | `/locales/{locale}` | C | Une langue du contrat | ✅ live |
| `GET` | `/locales/{locale}/proofs` | C | Justificatifs que les offres peuvent demander | ✅ live |
| `GET` | `/locales/{locale}/proofs/{proofId}` | C | Un justificatif | ✅ live |
| `GET` | `/migrations` | C | Migration VLS1 vers VLS2 (historique) | 🌐 · **404** |
| `GET` | `/migrations/{kiwiId}/login` | C | Login d'un ancien abonné (historique) | 🌐 · **404** |
| `PATCH` | `/migrations/{migrationId}` | C | Modifier une migration (historique) | 🌐 · **404** |
| `GET` | `/news?page=&size=` | C | Actualités actives (page Spring, vide sur Lyon) | ✅ live |
| `GET` | `/news/feed/{platform}` | C | Fil RSS d'actualités | ✅ 📱 |
| `GET` | `/options` | C | Options et suppléments (location longue durée) | ✅ live 📱 |
| `GET` | `/options/{optionId}` | C | Une option (location longue durée) | ✅ live |
| `GET` | `/options/{optionId}/logo` | C | Logo d'une option | 🌐 |
| `GET` | `/parkings?number=` | C (+I) | Parkings vélo sécurisés | ✅ live 📱 |
| `GET` | `/parkings/{parkingId}` | C (+I) | Un parking | 🧩 |
| `GET` | `/parks` | C | Parkings, forme non servie | ⚠️ live · **404** |
| `GET` | `/proofs/{proofId}` | C | Un justificatif, sans langue | 🌐 |
| `GET` | `/proofs/{proofId}/content` | C | Contenu d'un justificatif | 🌐 📱 |
| `GET` | `/shops` | C | Points de vente physiques | ✅ 📱 |
| `GET` | `/shops/{shopId}` | C | Une boutique | ✅ live |
| `GET` | `/sponsoring?platform=&type=&active=` | C | Bannières / splash screen | ✅ 📱 |
| `GET` | `/topics` | C | Topics de FAQ (Lyon : RIDE, ABO, PAY, REWARDS) | ✅ live |
| `POST` | `/documents` | C | Téléverser un document, forme de 2018 | 📚 · **404** |
| `GET` | `/documents/{documentId}` | C | Document, forme de 2018 | 📚 · **404** |
| `POST` | `/documents/{documentId}` | C | Modifier un document, forme de 2018 | 📚 · **404** |
| `DELETE` | `/documents/{documentId}` | C | Supprimer un document, forme de 2018 | 📚 · **404** |

<details>
<summary>Précisions, route par route</summary>

- **`GET` `/contracts/{contract}`** : Les 175 `features` sont décrites au [§ 9](configuration-lyon.md).
- **`GET` `/campaigns`** : Notes sur les campagnes : [§ 5.1](guides/contrat.md).
- **`GET` `/campaigns/{campaignId}`** : Notes sur les campagnes : [§ 5.1](guides/contrat.md).
- **`GET` `/cgau`** : Notes sur les CGU : [§ 5.1](guides/contrat.md).
- **`GET` `/cgau/{documentId}/file`** : Notes sur les CGU : [§ 5.1](guides/contrat.md).
- **`GET` `/cgau/{type}/valid/file`** : Pas de PDF brut : le document est dans `translations.content` (base64). `Accept: application/vnd.cgau.v2+json` est exigé ; sans `Accept` ou avec `*/*` -> `415`, avec `application/json` ou `application/pdf` -> `406`. Sans client token -> `403 role.not.allowed`. Même réponse sur `/cgau/{type}/versions/{version}/file`.
- **`GET` `/cgau/{type}/versions/{version}`** : Notes sur les CGU : [§ 5.1](guides/contrat.md).
- **`GET` `/cgau/valid`** : Notes sur les CGU : [§ 5.1](guides/contrat.md).
- **`GET` `/contents`** : `?contentType=` filtre. Réponse : `[{ id, locale, contentType, contractName, object (HTML), createdAt, lastEditionAt… }]`. Types de Lyon : `LEGAL_NOTICE`, `PRIVACY_POLICY`, `ACCESSIBILITY_REPORT_WEB`, `ACCESSIBILITY_REPORT_IOS`, `ACCESSIBILITY_REPORT_ANDROID`, `INV_DETAILS`, `JUSTIF_ABO`.
- **`GET` `/defect-type-groups`** : La route de l'app Android 3.6.1 (`qi/b`), à la place de `/defect-types` : un groupe (« Frein ») puis un motif (« Freine mal »). L'`id` du motif part dans le process `CREATE_BIKE_DEFECT` (`bikeDefectTypeId`), son `rating` (30 ou 60 à Lyon) dans `POST .../trips/{tripId}/rate`. **Refusé au client token web** (`403 role.not.allowed`) ; lu avec celui de l'app Android le 23/10/2026 : 9 groupes, 26 motifs. Réponse : `[{ id, label: "2. Frein", translation: "Frein", isElectrical, defectTypes: [{ id, value: "Freine mal", isCommentMandatory, rating: 30 }] }]`. Suite du parcours : [§ 6.4](guides/process.md#64-signaler-un-défaut-de-vélo--create_bike_defect-).
- **`GET` `/defect-types`** : Alimente le motif d'une notation négative : c'est le `code` de l'entrée retenue qui part dans le corps de `POST .../trips/{tripId}/rate` (`cdrCode`), et son `id` qui part dans le process `CREATE_BIKE_DEFECT` (`bikeDefectTypeId`). **Refusé au client token web** (`403 role.not.allowed`, avec ou sans `Identity`, vérifié le 03/10/2026) ; ceux des apps iOS et Android la lisent sans compte. `category=DECLARED_CUSTOMER` correspond à ce que déclare un client, `DECLARED_AGENT` à ce que saisit un agent. Pour un vélo qui n'est pas `ELECTRICAL`, l'app Android retire les entrées `isElectricBike: true` avant de les afficher. `domain` : `BIKE`, `STAND`, `STATION`, `UNKNOWN`. `category` : `DECLARED_CUSTOMER`, `DECLARED_AGENT`. Notation : [§ 5.6](guides/trajets.md).
- **`GET` `/defect-types/{defectTypeId}`** : Un seul objet de la liste, avec le même refus au client token web (30/12/2026).
- **`GET` `/defects`** : Route de 2018, absente du site actuel comme de l'app Android 3.3.10, qui lisent `/defect-types`. Répond `415` ou `406` sans le bon media-type. Ne pas s'y appuyer.
- **`GET` `/events/{eventId}`** : L'objet seul. `GET /events/search` répond `404` : le serveur y attend `POST`.
- **`POST` `/faqs/search`** : Réponses en texte brut, `language: "fr"` seulement ; 35 questions sur Lyon au 16/09/2026 (`RIDE` 10, `ABO` 20, `PAY` 5, `REWARDS` 0). Rendue par le site (page tutoriels et espace client) ; aucune session Charles ne montre un client appeler cet endpoint, et le menu « Besoin d'aide » de l'app ne l'affiche pas. L'app Android 3.6.1 envoie `{"topicId":null,"language":"fr","code":"RIDE"}` sans `Accept`, `code` parmi `PAY`, `ABO`, `RIDE`, `VLS`, `PARKING` selon l'écran (`ug/i`, `zg/h`).
- **`GET` `/features`** : 176 entrées.
- **`GET` `/locales`** : 2 langues sur Lyon.
- **`GET` `/locales/{locale}/proofs`** : Les offres portent les leurs dans `offer.proofs`, sous la même forme. Le site ne demande que ceux dont la tranche d'âge contient l'âge du compte (`ageMin` ≤ âge < `ageMax`, borne absente = sans limite). Correspondance des offres de Lyon et des justificatifs : [§ 5.1](guides/contrat.md) ; envoi des fichiers : `POST /accounts/{accountId}/documents`.
- **`GET` `/migrations`** : 404 de routage au relevé du 30/12/2026.
- **`GET` `/migrations/{kiwiId}/login`** : 404 de routage au relevé du 30/12/2026.
- **`PATCH` `/migrations/{migrationId}`** : 404 de routage au relevé du 30/12/2026.
- **`GET` `/news/feed/{platform}`** : `platform` : `MOBILE` ; vide sur Lyon (`news.activated.onmobile=false`). `WEB` -> `404`.
- **`GET` `/options`** : Réponse : `[{ id, name, description, optionType, paymentPlace, amount, paymentFrequency, validityStart }]`, `optionType: EQUIPMENT…`, `paymentPlace` : `SHOP` ou `ONLINE`. 8 sur Lyon : panier, antivol…
- **`GET` `/parkings`** : `[]` sur Lyon.
- **`GET` `/parkings/{parkingId}`** : Documenté par VLSKit.
- **`GET` `/parks`** : `404` en direct. 404 de routage au relevé du 30/12/2026. La route servie est `GET /parkings`.
- **`GET` `/proofs/{proofId}`** : Forme lue en direct : `GET /locales/{locale}/proofs/{proofId}`.
- **`GET` `/shops/{shopId}`** : `id` lu dans `GET /shops`.
- **`GET` `/sponsoring`** : L'app Android 3.6.1 (`qi/l`) envoie `?platform=MOBILE&type=WELCOME_IMAGE&active=true`, dans cet ordre, sans `Accept`. Sans filtre : tout l'historique, 55 entrées. `platform` : `WEB` ou `MOBILE` ; `type` : `BANNER` ou `WELCOME_IMAGE`.
- **`GET` `/topics`** : Route du site web : l'app Android 3.6.1 n'a pas d'interface `/topics`, elle connaît ses codes (`PAY`, `ABO`, `RIDE`, `VLS`, `PARKING`). Réponse : `[{ id, code, contractName }]`, `Accept: application/vnd.topic.v2+json`.
- **`POST` `/documents`** : Voir `POST /accounts/{accountId}/documents` ([§ 5.3](guides/compte.md)). 404 de routage au relevé du 30/12/2026.
- **`GET` `/documents/{documentId}`** : Citée par Pikari0. 404 de routage au relevé du 30/12/2026.
- **`POST` `/documents/{documentId}`** : Le site et l'app Android 3.6.1 passent par le compte : `POST /accounts/{accountId}/documents` ([§ 5.3](guides/compte.md)). 404 de routage au relevé du 30/12/2026.
- **`DELETE` `/documents/{documentId}`** : Voir `DELETE /accounts/{accountId}/documents` ([§ 5.3](guides/compte.md)). 404 de routage au relevé du 30/12/2026.

</details>

## Stations et vélos

Guide : [§ 5.2](guides/stations-velos.md).

| Méthode | Route | Auth | Résumé | Preuve |
| --- | --- | --- | --- | --- |
| `GET` | `/bikes?stationNumber=&number=` | C | Vélos d'une station / un vélo / tout le parc | ✅ live 📱 |
| `GET` | `/bikes/{bikeNumber}` | C | Un vélo, par numéro ou par UUID | ✅ live |
| `GET` | `/bikes/{bikeNumber}/ratings` | C | Note d'un vélo, par numéro seulement | ✅ live |
| `GET` | `/bikes/ratings?id=` | C | Notes de vélos (exige `Accept: application/vnd.bikes.v4+json`, sinon 415/406) | ✅ live |
| `GET` | `/stations?bonus=` | C | Toutes les stations | ✅ live 📱 |
| `GET` | `/stations/{number}` | C | Détail temps réel d'une station | ✅ 📱 |
| `GET` | `/stations/{number}/bikes` | C | Vélos accrochés à une station, forme courte | ✅ live |
| `GET` | `/stations/{number}/info` | C | Infos station (label, code, country, agency, district) | ⚠️ live · **404** |
| `GET` | `/stations/arrival?latitude=&longitude=` | C | Contrôle d'arrivée à une position, sens de `valid` inconnu | ✅ live |
| `GET` | `/stations/departure?latitude=&longitude=` | C | Contrôle de départ à une position, sens de `valid` inconnu | ✅ live |
| `GET` | `/open-data-platform-webapp/vls/v3/stations` | C | Proxy open data du site | 🌐 · **404** |

<details>
<summary>Précisions, route par route</summary>

- **`GET` `/bikes`** : `?stationNumber=` -> vélos garés dans la station (c'est de là que viennent `bikeNumber`/`standNumber` du déverrouillage). `?number=` -> un vélo (tableau à 1 élément). Sans filtre -> **tout le parc** (17 652 entrées, ~1,3 Mo, tous statuts). Un `User-Agent` littéralement `node` est bloqué par le WAF (403). `v4` (site web) est un sur-ensemble de `v3` (app mobile officielle) : mêmes champs, plus `lastTripDateTime`, `lastControlDateTime`, `nextCheck`, `lastRevisionDateTime`, `nextReview`, `isReserved` et `energySource` (comparé le 24/09/2026). Statuts : [§ 8](enumerations.md).
- **`GET` `/bikes/{bikeNumber}`** : Un objet et non un tableau. Accepte le numéro ou l'`id` (UUID) ; `415` sans `Accept: application/vnd.bikes.v4+json`.
- **`GET` `/bikes/{bikeNumber}/ratings`** : Le numéro seulement (`404` avec l'UUID) ; même `Accept` obligatoire que `GET /bikes/{bikeNumber}`.
- **`GET` `/bikes/ratings`** : `[]` observé.
- **`GET` `/stations`** : Sans `Accept` versionné -> `application/station+json`, mêmes champs que `vnd.station.v4` (inclut des stations de test) ; la shape legacy `StationLegacy` est retirée au 23/10/2026. Avec `vnd.station.v4` et `?bonus=true` -> `[]` sur Lyon. Pour la carte, préférez le GBFS ([§ 10](open-data.md)) ou l'API JCDecaux v3. Stations de test : « DEMO UX », « CYCLOBURO », « TEST BEE ».
- **`GET` `/stations/{number}`** : Sans `Accept: application/vnd.station.v4+json`, `application/station+json` aux mêmes champs que la v4 (relevé du 23/10/2026) ; la shape legacy avec la liste des vélos (`bikes[]`) est retirée.
- **`GET` `/stations/{number}/bikes`** : Exemple au [§ 5.2](guides/stations-velos.md). `403 role.not.allowed` au client token Android, accepté avec celui du site.
- **`GET` `/stations/{number}/info`** : Lue le 18/08/2026 ; `404` de routage le 30/12/2026, sans doute retirée (à confirmer). Avec ou sans `Accept`.
- **`GET` `/stations/arrival`** : `{ "valid": false }` à la position exacte de la station 2002 (30/12/2026) ; ce que `valid` contrôle est inconnu.
- **`GET` `/stations/departure`** : `{ "valid": false }` à la position exacte de la station 2002 (30/12/2026) ; ce que `valid` contrôle est inconnu.
- **`GET` `/open-data-platform-webapp/vls/v3/stations`** : Déclaré dans le front web ; `404` sur `api.cyclocity.fr` le 30/12/2026. Voir l'open data officiel ([§ 10](open-data.md)).

</details>

## Compte

Guide : [§ 5.3](guides/compte.md).

| Méthode | Route | Auth | Résumé | Preuve |
| --- | --- | --- | --- | --- |
| `GET` | `/accounts` | C | Liste de comptes | 🌐 |
| `GET` | `/accounts/{accountId}` | C+I | Profil complet | ✅ 📱 |
| `PATCH` | `/accounts/{accountId}` | C+I | Modifier le profil (corps partiel) | ✅ 📱 |
| `DELETE` | `/accounts/{accountId}` | C+I | Supprimer le compte | 📚 |
| `GET` | `/accounts/{accountId}/alerts` | C+I | Alertes (bloquantes ou non) | ✅ 📱 |
| `GET` | `/accounts/{accountId}/bikemodel` | C+I | Modèle de vélo du compte (location longue durée) | 🌐 |
| `GET` | `/accounts/{accountId}/bookings` | C+I | Réservations en cours du compte (`[]` observé) | ✅ 📱 |
| `POST` | `/accounts/{accountId}/bookings` | C+I | Réserver un vélo (15 min, 10 points de fidélité) | 📱 |
| `GET` | `/accounts/{accountId}/cgau` | C+I | État d'acceptation des CGU | ✅ 📱 |
| `POST` | `/accounts/{accountId}/devices` | C+I | Enregistrer le token push (au login) | ✅ 📱 |
| `DELETE` | `/accounts/{accountId}/devices` | C+I | Supprimer le token push (avant le logout Keycloak) | ✅ 📱 |
| `POST` | `/accounts/{accountId}/documents` | C+I | Téléverser un justificatif | 📱 🌐 |
| `DELETE` | `/accounts/{accountId}/documents` | C+I | Retirer des justificatifs téléversés | 📱 🌐 |
| `GET` | `/accounts/{accountId}/documents/{documentId}` | C+I | Document lié au compte | 🌐 |
| `POST` | `/accounts/{accountId}/mail` | C+I | Écrire au service client (« J'ai besoin d'aide »), pièces jointes comprises | 📱 🌐 🧩 |
| `GET` | `/accounts/{accountId}/offerGroups/{groupId}/offers` | C+I | Éligibilité par offre d'un groupe | ✅ 📱 |
| `GET` | `/accounts/{accountId}/offers?platform=` | C+I | IDs des offres accessibles au compte | ✅ 📱 |
| `POST` | `/accounts/{accountId}/parkings/{parkingId}/open` | C+I | Ouvrir un parking sécurisé | 🧩 📱 |
| `POST` | `/accounts/{accountId}/stationbookmarks/{stationNumber}` | C+I | Ajouter une station favorite | ✅ live 📱 |
| `DELETE` | `/accounts/{accountId}/stationbookmarks/{stationNumber}` | C+I | Retirer une station favorite | ✅ live 📱 |
| `GET` | `/accounts/{email}/id` | C+I | Résolution email -> accountId (chaîne JSON) | ✅ 📱 |
| `GET` | `/tempAccesses/{phoneNumber}` | C | Accès temporaire | 📚 |

<details>
<summary>Précisions, route par route</summary>

- **`GET` `/accounts`** : Media-type `application/vnd.account.v3+json` dans le front web, usage back-office probable. À ne pas appeler : elle porterait sur les comptes d'autrui.
- **`GET` `/accounts/{accountId}`** : Répond `403` (page HTML, sans `code`) pour un compte supprimé, quand une session Keycloak simplement fermée garde `200` : de quoi savoir après coup si `ACCOUNT_UNSUBSCRIBE` a abouti ([§ 6.5](guides/process.md#65-supprimer-le-compte--account_unsubscribe-), relevé du 30/10/2026). Un access token expiré donne le même `403`.
- **`PATCH` `/accounts/{accountId}`** : L'app Android 3.6.1 n'envoie que `Content-Type: application/vnd.account.v4+json`, sans `Accept` (`ug/a.c`, `ug/a.h`). Sert aussi à compléter le profil d'un compte neuf (`CompleteAccountActivity` de l'app Android) : `sex`, `firstName`, `lastName`, `birthDate`, `phoneNumber`, plus `personalIdentifier` si le contrat porte la feature `account.personal.identifier.type` (absente à Lyon). Ces cinq champs suffisent à porter `completion` à 1.0, sans adresse (vérifié sur un compte de test le 2026-10-02). Le téléphone est validé comme le fait libphonenumber : un numéro d'une plage non attribuée est refusé.
- **`DELETE` `/accounts/{accountId}`** : Citée par Pikari0 avec l'adresse à la place de l'identifiant. La voie actuelle est le process `ACCOUNT_UNSUBSCRIBE` ([§ 6.5](guides/process.md#65-supprimer-le-compte--account_unsubscribe-)).
- **`GET` `/accounts/{accountId}/bookings`** : Capturé sur l'app iOS avec `Accept: */*`, toujours vide. L'app Android croise la liste avec `GET /bikes` par `bikeId` : un vélo `RESERVED` absent de la liste est réservé par un autre usager, et l'app refuse de le libérer. En station, un vélo réservé reste pourtant `AVAILABLE` avec `isReserved: true` (`bikes.v4`) : c'est ce champ qu'il faut croiser. [§ 5.9](guides/reservation.md).
- **`POST` `/accounts/{accountId}/bookings`** : Lu dans le binaire Android 3.3.10 (`tg/d`, `CreateBooking`, `il/a$a`), relu identique dans la 3.6.1 (`ug/d`, `cl/a`) ; refus observés, réponse de succès jamais relevée telle quelle. L'appel coûte des points et retire le vélo aux autres usagers pendant la durée de la feature `bike.booking.duration` (900 s à Lyon). Aucun en-tête déclaré : le corps part en `application/json; charset=UTF-8` (Jackson), sans `Accept`. Avant l'appel, l'app vérifie le solde (`GET .../rewards`) contre le `reward` de l'entrée `BIKE_BOOKING` de `GET /rewards/configurations`, puis choisit un abonnement ST ou LT en cours. Pas de route d'annulation. [§ 5.9](guides/reservation.md).
- **`GET` `/accounts/{accountId}/cgau`** : `vlsCgauValidated`, `vldCgauValidated`, `parkingCgauValidated`. L'app Android 3.6.1 envoie `Accept: application/vnd.account.v4+json` (`ug/a.g`).
- **`POST` `/accounts/{accountId}/devices`** : Pas de `GET` sur cette ressource : le serveur ne décrit que `POST` et `DELETE` (30/12/2026), et non le `GET` cité par Pikari0 en 2018.
- **`POST` `/accounts/{accountId}/documents`** : Appelé par le site dès qu'un fichier est choisi à l'étape « Justificatifs », avant l'achat, et par l'app Android 3.6.1 (`qi/d.c`). Le `documentId` rendu part ensuite dans le process de souscription : `proofs: [{ type: <typeReference>, documentId: "<[Format:java.util.UUID]>…" }]` ([§ 4.4](conventions.md#44-paramètres--typés--des-process) et [§ 6.2](guides/process.md#62-abonnement-annuel-lt--observé-partiellement)). Non exercé : relu dans le bundle du site et dans l'APK le 28/10/2026. Multipart : une part `attachment` (un fichier), plus `lifeTime=44640000` sur le site ; réponse `{ documentId }`.
- **`DELETE` `/accounts/{accountId}/documents`** : Le site l'appelle quand on retire un fichier avant l'achat ; l'app Android 3.6.1 aussi (`qi/d.b`). Corps `{ "documentIds": ["…"] }`, `Content-Type: application/vnd.document.v3+json`.
- **`POST` `/accounts/{accountId}/mail`** : Ouvert depuis un abonnement, un paiement ou un trajet, sur le site comme dans l'app Android 3.6.1 (`qi/e.a`, `Accept: multipart/form-data`). C'est aussi la voie pour envoyer un justificatif après l'achat. Non exercé : relu dans le bundle du site et dans l'APK le 28/10/2026. Multipart : `complaintType` (`SUBSCRIPTION`, `PAYMENT`, `TRIP`, `PARKING`), `message`, une part `attachments` par fichier, et selon l'écran `subscriptionId`, `tripId`, `transactionId`, `date`, `amount`, `status` (l'app ajoute `parkingId`, `parkingNumber`, `parkingName`).
- **`POST` `/accounts/{accountId}/parkings/{parkingId}/open`** : Documenté par VLSKit. Action réelle.
- **`POST` `/accounts/{accountId}/stationbookmarks/{stationNumber}`** : L'app Android 3.6.1 écrit le chemin avec un slash final, `/stationbookmarks/{stationNumber}/` (`qi/m`). `200` avec le numéro de la station, `2002` par exemple.
- **`DELETE` `/accounts/{accountId}/stationbookmarks/{stationNumber}`** : `204 No Content`.
- **`GET` `/tempAccesses/{phoneNumber}`** : Citée par Pikari0 en 2018.

</details>

## Offres et badges

Guide : [§ 5.4](guides/offres.md).

| Méthode | Route | Auth | Résumé | Preuve |
| --- | --- | --- | --- | --- |
| `GET` | `/badges/{badgeId}` | C | Détail d'un badge (support d'accès) | ✅ 📱 |
| `GET` | `/badges/{badgeId}/logo` | C | Logo (base64) d'un badge | ✅ 📱 |
| `POST` | `/cards` | C | Activer / associer une carte partenaire (CardAction) | ⚠️ live 📱 |
| `DELETE` | `/cards` | C | Désactiver une carte partenaire (CardAction DEACTIVATE) | ✅ live 📱 |
| `GET` | `/cards/search?badgeId=&firstName=&lastName=&birthDate=` | C | Vérifier qu'une carte partenaire existe au nom du titulaire | 🌐 |
| `GET` | `/offerGroups?platform=` | C | Groupes d'offres (rubriques) | ✅ 📱 |
| `GET` | `/offerGroups/{groupId}` | C | Un groupe d'offres | ✅ live |
| `GET` | `/offerGroups/{groupId}/offers` | C | Offres d'un groupe | ✅ 📱 |
| `GET` | `/offerGroups/{groupId}/picture` | C | Image d'un groupe d'offres | ✅ |
| `GET` | `/offers` | C | Toutes les offres du contrat (48 sur Lyon, y compris PRIVATE/TERMINAL) | ✅ 📱 |
| `GET` | `/offers/{offerId}` | C | Détail d'une offre | ✅ 📱 |
| `POST` | `/offers/{offerId}/badges/{badgeId}/packages` | C | Devis d'une offre pour un badge, sans supplément | 📱 |
| `POST` | `/offers/{offerId}/packages` | C | Devis d'une offre, sans supplément ni badge | 📱 |
| `GET` | `/offers/{offerId}/supplements?isValid=` | C | Suppléments (assurance, livraison... VLD), `[]` sur les offres VLS | ✅ 📱 |
| `GET` | `/offers/{offerId}/supplements/{supplementId}` | C | Un supplément d'une offre | 🌐 |
| `GET` | `/offers/{offerId}/supplements/{supplementId}/items?isValid=` | C | Articles d'un supplément | 🌐 📱 |
| `POST` | `/offers/{offerId}/supplements/badges/{badgeId}/packages` | C (+I) | Devis / pré-achat d'une offre pour un badge (ne débite pas) | ✅ 📱 |
| `POST` | `/offers/{offerId}/supplements/packages` | C+I | Devis d'une offre, sans badge | 🌐 📱 |

<details>
<summary>Précisions, route par route</summary>

- **`POST` `/cards`** : Route de `model/cards/CardAction` lue dans l'APK Android 3.6.1 (sans appelant : code mort côté app), confirmée en direct par son en-tête `Allow: DELETE, POST, OPTIONS` (un `GET` renvoie `405`). Seul `application/vnd.card.v3+json` est accepté (`v1`, `v2`, `cards.v3` → `415`). Testé le 29/10/2026 avec un faux numéro : **couple client mobile → `403 role.not.allowed`** (il n'a aucun rôle `cards`) ; **couple web → `404`** — son rôle `cards:read` ([§ 3.1](authentification.md#31-client-token-taknv1)) suffit à franchir le contrôle d'accès de `POST`, l'échec est métier (l'ASSOCIATION exige une vraie carte / un contexte de compte). Le site ne l'expose nulle part à Lyon ([§ 6.2](guides/process.md#62-abonnement-annuel-lt--observé-partiellement)). Forme du succès non observée. Corps `CardAction` (noms Jackson) : `cardAction` ∈ `ACTIVATE`, `ASSOCIATION`, `DEACTIVATE` ; `cardType` ∈ `OWNER`, `EXTERNAL`, `TICKET` ; `offerId`, `cardId`, `cardNumber`, `prefix`, `comment`, `printedRfidTicket`, `reversedCardNumber` ; réponse `{ cardState, cardErrorMessage }`. Refait le 30/10/2026 avec un corps correct et un vrai numéro TCL : toujours `404 cards.exception.notfound.card`. Le mur n'est donc pas la forme du corps mais la résolution de la carte (lookup Semitan absent à Lyon, ou contexte de compte manquant sans `Identity`).
- **`DELETE` `/cards`** : Même media-type et même modèle que `POST /cards`. Contrairement à `POST`, **`DELETE` est refusé même au couple web** (`403 role.not.allowed`, testé le 29/10/2026) : il exige un rôle `cards` d'écriture absent des trois couples publics ; le couple mobile aussi `403`.
- **`GET` `/cards/search`** : Appelé par l'étape « numéro de carte » du site, qui n'apparaît que pour un badge `EXTERNAL` commandable (`canBeOrdered`) ou une offre `PARKING` ; aucune offre de Lyon ne remplit ces conditions au 28/10/2026. Si la carte existe, le process reçoit `semitanBadgeId`, `semitanFirstname`, `semitanLastname` et `semitanBirthdate` ([§ 6.2](guides/process.md#62-abonnement-annuel-lt--observé-partiellement)). `404` = carte inconnue ; `500` sans les bons paramètres ; `502` à Lyon (30/10/2026).
- **`GET` `/offerGroups`** : L'app Android 3.6.1 l'appelle sans `Accept` (`ug/k.l`) ; la capture iOS envoie `application/vnd.offer.v2+json`.
- **`GET` `/offerGroups/{groupId}/picture`** : `404 document.exception.notfound` sur Lyon.
- **`POST` `/offers/{offerId}/badges/{badgeId}/packages`** : Corps `PackageOptions` ; variantes du devis : [§ 5.4](guides/offres.md).
- **`POST` `/offers/{offerId}/packages`** : Corps `PackageOptions` ; variantes du devis : [§ 5.4](guides/offres.md).
- **`POST` `/offers/{offerId}/supplements/badges/{badgeId}/packages`** : L'app le rappelle à chaque changement de date de début. Le débit intervient dans le process `SHORT_TERM_SUBSCRIPTION_V2` ([§ 6.1](guides/process.md#61-achat-dun-ticket-st--flow-complet-observé)). L'app iOS y joint `Identity` ; l'app Android 3.6.1 non (pas de segment `accounts` dans le chemin), avec le corps `OfferSupplements` entier, `null` compris, en `application/json; charset=UTF-8` et sans `Accept` (`ul/b`, `fl/a`). Parcours complet : [§ 6.1](guides/process.md#61-achat-dun-ticket-st--flow-complet-observé).
- **`POST` `/offers/{offerId}/supplements/packages`** : Équivalent du devis avec badge pour les offres VU et VLD. Corps `OfferSupplements`.

</details>

## Abonnements

Guide : [§ 5.5](guides/abonnements.md).

| Méthode | Route | Auth | Résumé | Preuve |
| --- | --- | --- | --- | --- |
| `GET` | `/accounts/{accountId}/periods?periodIds=` | C+I | Périodes d'abonnement par identifiants | ✅ 📱 |
| `GET` | `/accounts/{accountId}/subscriptions?periods=&type=&typeList=&noStatus=&isLocked=&sort=` | C+I | Liste des abonnements | ✅ 📱 |
| `GET` | `/accounts/{accountId}/subscriptions/{subscriptionId}` | C+I | Détail d'un abonnement | ✅ 📱 |
| `PATCH` | `/accounts/{accountId}/subscriptions/{subscriptionId}` | C+I | Modifier l'auto-renouvellement | 📚 📱 |
| `POST` | `/accounts/{accountId}/subscriptions/{subscriptionId}/badges` | C+I | Changer de badge, forme de 2018 | 📚 · **404** |
| `POST` | `/accounts/{accountId}/subscriptions/{subscriptionId}/periods/{periodId}/reports` | C+I | Reçu PDF d'une période (sans corps) | ✅ live 📱 |
| `GET` | `/accounts/{accountId}/subscriptions/{subscriptionId}/receipts` | C+I | Reçu, forme de 2018 | 📚 · **404** |
| `GET` | `/accounts/{accountId}/subscriptions/{subscriptionId}/renewaloffers` | C+I | Offres de renouvellement possibles | 🌐 📱 |
| `GET` | `/accounts/{accountId}/subscriptions/{subscriptionId}/rentbike` | C+I | Une location est-elle en cours ? (booléen) | 🌐 📚 |
| `GET` | `/accounts/{accountId}/subscriptions/{subscriptionId}/statuses` | C+I | Statuts d'un abonnement | ✅ 📱 |
| `GET` | `/accounts/{accountId}/subscriptions/{subscriptionId}/statuses/{status}` | C+I | Un statut d'un abonnement | 🌐 |
| `POST` | `/accounts/{accountId}/subscriptions/{subscriptionId}/via` | C+I | « 15 minutes de plus » quand la station d'arrivée est pleine | 🧩 📱 |
| `GET` | `/subscriptions/{kiwiId}/email` | C | Adresse liée à un abonnement | 📚 |

<details>
<summary>Précisions, route par route</summary>

- **`GET` `/accounts/{accountId}/periods`** : Appelé par l'app 3.6.1 sur l'écran « justificatif d'abonnement » de son menu « Besoin d'aide », avec les `periodId` de `GET .../sales?infoType=PERIOD` et un `Content-Type: application/vnd.subscription.v6+json` sans `Accept`. Seule réponse observée : `404 accounts.exception.notfound.searched.periods` (périodes de tickets clos) ; la forme du `200` n'est pas connue.
- **`GET` `/accounts/{accountId}/subscriptions`** : **Sans `periods`, seuls les abonnements courants sont renvoyés** (`[]` si aucun). Pour trouver l'abonnement utilisable pour déverrouiller, l'app iOS envoie `?isLocked=0&periods=CURRENT&type=ST` puis `type=LT` ; l'app Android 3.6.1 une seule requête, `?periods=CURRENT&typeList=ST&typeList=LT&isLocked=false` (`ug/r.c`), dont elle écarte ensuite les abonnements `locked` et ceux sans période.
- **`PATCH` `/accounts/{accountId}/subscriptions/{subscriptionId}`** : Citée par Pikari0 en 2018.
- **`POST` `/accounts/{accountId}/subscriptions/{subscriptionId}/badges`** : Le front web passe par un process `CHANGE_BADGE` ([§ 6](guides/process.md)). 404 de routage au relevé du 30/12/2026.
- **`POST` `/accounts/{accountId}/subscriptions/{subscriptionId}/periods/{periodId}/reports`** : Avec `Accept: application/json` -> document base64 ; sans `Accept`, le PDF brut est renvoyé. L'app Android 3.6.1 (`ug/n`) envoie le `POST` sans corps ni `Content-Type`, avec `Accept: application/json`.
- **`GET` `/accounts/{accountId}/subscriptions/{subscriptionId}/receipts`** : Voir `POST .../periods/{periodId}/reports`. 404 de routage au relevé du 30/12/2026.
- **`GET` `/accounts/{accountId}/subscriptions/{subscriptionId}/renewaloffers`** : `Accept: application/vnd.renewalOffer.v2+json`.
- **`POST` `/accounts/{accountId}/subscriptions/{subscriptionId}/via`** : Documenté par VLSKit. Corps `{ "stationId" }`.
- **`GET` `/subscriptions/{kiwiId}/email`** : Citée par Pikari0 en 2018. À ne pas appeler : elle porterait sur l'adresse d'autrui.

</details>

## Trajets et statistiques

Guide : [§ 5.6](guides/trajets.md).

| Méthode | Route | Auth | Résumé | Preuve |
| --- | --- | --- | --- | --- |
| `GET` | `/accounts/{accountId}/stats?startDate=&endDate=&period=&statsType=` | C+I | Statistiques agrégées | ✅ 📱 |
| `GET` | `/accounts/{accountId}/subscriptions/{subscriptionId}/trips` | C+I | Trajets d'un abonnement | 📚 |
| `POST` | `/accounts/{accountId}/subscriptions/{subscriptionId}/trips` | C+I | Déverrouiller un vélo | ✅ 📱 |
| `GET` | `/accounts/{accountId}/trips?status=` | C+I | Historique des trajets (les plus récents en premier) | ✅ live 📱 |
| `POST` | `/accounts/{accountId}/trips/{tripId}/rate` | C+I | Noter le vélo d'un trajet (crédite 5 points de fidélité) | 📱 |
| `GET` | `/accounts/{accountId}/trips/{tripId}/route` | C+I | Trace GPS du trajet | 🧩 📱 |
| `POST` | `/accounts/{accountId}/trips/{tripId}/route` | C+I | Envoyer la trace GPS du trajet | 🧩 📱 |
| `GET` | `/accounts/{accountId}/trips/ongoing` | C+I | Trajet en cours (`[]` sinon) | ✅ live 📱 |

<details>
<summary>Précisions, route par route</summary>

- **`GET` `/accounts/{accountId}/subscriptions/{subscriptionId}/trips`** : `200 []` en direct pour un ticket « 1 trajet » échu (15/10/2026) ; liste non vide jamais vue.
- **`POST` `/accounts/{accountId}/subscriptions/{subscriptionId}/trips`** : Toutes les valeurs proviennent de `GET /bikes?stationNumber=...`. `{subscriptionId}` = `id` d'un abonnement courant non verrouillé. Après le `200`, la borne libère le vélo quelques secondes ; s'il n'est pas retiré, elle se reverrouille et aucun trajet n'est créé. L'app polle ensuite `GET .../trips/ongoing` toutes les 5-10 s. **Action réelle et potentiellement payante.** La requête ne porte aucune position : c'est le client qui vérifie, avant l'appel, que l'utilisateur est à moins de `bike.release.distance` (200 m) de la station, que le compte n'est pas verrouillé (`isLocked`) et que le moyen de paiement est valide (`paymentValid` de `GET .../payment`). L'app Android 3.6.1 n'envoie que le `Content-Type: application/vnd.trip.v6+json`, sans `Accept`, champs dans l'ordre stationNumber, standNumber, bikeNumber, typeFrom ; la 3.3.10 envoyait le même corps en `v5`, accepté aussi. Un vélo réservé par le compte se libère par la même requête, sans référence à la réservation. Contrôles, messages par `transactionState` et codes de refus : [§ 5.6](guides/trajets.md).
- **`GET` `/accounts/{accountId}/trips`** : L'app 3.6.1 (sept. 2026) filtre `?status=FINISHED&status=ERROR&status=REVERSED` et demande `application/vnd.trip.v6+json`. Les deux `Accept` et le filtre répondent `200` (vérifié live le 15/09/2026) ; le 15/10/2026, la même liste de trajets est sortie identique en v5 et en v6. **L'historique se dégrade bien avant `anonymization.threshold` (180 j) et `purge.all.trips.threshold` (780 j)** (relevé live du 15/10/2026, tickets « 1 trajet ») : un trajet `FINISHED` de 12 jours sortait sans `movementRef`, `bikeNumber`, `startStation`, `startStand`, `endStation` ni `endStand` (22 champs, quel que soit l'`Accept` ; hypothèse non vérifiée : anonymisation à l'échéance du ticket `ST`), et des trajets d'environ 13 mois ne sortaient plus du tout, avec ou sans filtre, en v6, ni avec `?page=0&size=200`. `GET .../sales?infoType=TRIP` garde en entier les trajets payants, y compris ceux-là ; un trajet sans vente n'est plus retrouvable. Un trajet passé peut perdre ses stations, puis disparaître de la liste : [§ 5.6](guides/trajets.md).
- **`POST` `/accounts/{accountId}/trips/{tripId}/rate`** : L'invitation à noter n'est pas un push : c'est le champ `isRated: false` du trajet, relu au retour dans l'app, qui la déclenche. La notation est binaire (`recommended`), possible une seule fois par trajet, et crédite la règle `RATE_BIKE` (5 points). En cas de `recommended: false`, `rating` porte le `rating` (30 ou 60) du motif choisi dans `GET /contracts/{contract}/defect-type-groups`. « Je déconseille » fait deux appels : l'app lance d'abord le process `CREATE_BIKE_DEFECT` (motif, commentaire, demande de retrait du vélo ; voir `startProcess` et le [§ 6.4](guides/process.md#64-signaler-un-défaut-de-vélo--create_bike_defect-) de la doc), puis, seulement s'il réussit, cette notation avec `recommended: false` et ce `rating`. La notation reste possible 3 heures après la fin du trajet. Route non exercée en capture : méthode, media-type et forme du corps viennent des interfaces Retrofit de l'app Android officielle 3.6.1 (`ug/c`, modèle `Rate`) : `Content-Type: application/vnd.trip.v6+json` seul, sans `Accept`. La 3.3.10 envoyait `cdrCode` (le `code` d'un `GET /defect-types`) en `trip.v5`.
- **`GET` `/accounts/{accountId}/trips/{tripId}/route`** : GeoJSON ou points, documenté par VLSKit ; l'app officielle enregistre le GPS (`tracking_gps.enabled`).
- **`POST` `/accounts/{accountId}/trips/{tripId}/route`** : Documenté par VLSKit.
- **`GET` `/accounts/{accountId}/trips/ongoing`** : Les apps 3.6.1 (sept. 2026, iOS et Android `ug/s.e`) demandent `application/vnd.trip.v6+json`. Les deux `Accept` répondent `200` (vérifié live le 15/09/2026) ; le 15/10/2026, `GET /trips` a rendu la même réponse en v5 et en v6.

</details>

## Paiement

Guide : [§ 5.7](guides/paiement.md).

| Méthode | Route | Auth | Résumé | Preuve |
| --- | --- | --- | --- | --- |
| `GET` | `/accounts/{accountId}/balance` | C+I | Solde (centimes) | ✅ 📱 |
| `POST` | `/accounts/{accountId}/pay/checkout` | C+I | Ouvrir une page de paiement hébergée Worldline (enregistrement / changement de CB, 3-DS) | ✅ 📱 |
| `POST` | `/accounts/{accountId}/pay/payment-infos/register` | C+I | Enregistrer les infos de paiement | 🌐 |
| `GET` | `/accounts/{accountId}/payment` | C+I | Moyen de paiement enregistré | ✅ 📱 |
| `GET` | `/accounts/{accountId}/payment/mandate` | C+I | Mandat SEPA (PDF) | 🌐 · **404** |
| `GET` | `/accounts/{accountId}/sales?infoType=&natures=&saleDateAfter=&status=&direction=` | C+I | Lignes de vente, avec le trajet facturé si `infoType=TRIP` | ✅ live 📱 |
| `GET` | `/accounts/{accountId}/subscriptions/{subscriptionId}/balance` | C+I | Solde par abonnement | 📚 |
| `GET` | `/accounts/{accountId}/transactions?showRegulationId=` | C+I | Transactions (prélèvements CB) | ✅ 📱 |
| `GET` | `/accounts/{accountId}/transactions/{transactionId}` | C+I | Détail d'une transaction + lignes `sales` | ✅ 📱 |
| `GET` | `/accounts/{accountId}/transactions/{transactionId}/bill` | C+I | Facture PDF | ⚠️ live 📱 🌐 |

<details>
<summary>Précisions, route par route</summary>

- **`GET` `/accounts/{accountId}/balance`** : `due`, `dueToControl`, `credit`.
- **`POST` `/accounts/{accountId}/pay/checkout`** : L'utilisateur saisit sa carte sur `redirectUrl` puis revient sur `returnUrl` ; le front confirme ensuite via un process `REGISTER_PAYMENT_METHOD` (`checkoutId`). L'app Android 3.6.1 (`qi/i`) n'envoie que le `Content-Type`, sans `Accept`, avec `{ paymentMethods: [CB], returnUrl }`. Vérifié le 24/10/2026 : Worldline revient sur `returnUrl` avec les mêmes paramètres (`RETURNMAC`, `hostedCheckoutId`) que la page ait été validée ou annulée ; seul `REGISTER_PAYMENT_METHOD` les distingue (`inError` avec `pay.exception.checkout.payment-infos.not.found` après une annulation). Vérifié le 28/10/2026 : une carte refusée par la page (« Le paiement est refusé », boutons « Réessayer » et « Annuler ») revient aussi sur `returnUrl` après « Annuler », et `REGISTER_PAYMENT_METHOD` répond `inError` avec `error.code` `throwExceptionAction.general.exception` (état `paymentInfoGot`), sans `message`. Montant affiché par la page et par le 3-DS : 0,00 €.
- **`GET` `/accounts/{accountId}/payment/mandate`** : 404 de routage au relevé du 30/12/2026.
- **`GET` `/accounts/{accountId}/sales`** : L'app 3.6.1 envoie `Content-Type: application/vnd.sale.v1+json` avec `Accept: */*` ; la réponse est en `application/vnd.sale.v1+json` (le même type en `Accept` fonctionne aussi, vérifié live le 15/09/2026). Les trois requêtes observées sont les trois écrans de son menu « Besoin d'aide » (session 13), pas l'historique des trajets, qui se lit par `GET /trips` : `?direction=DEBIT&infoType=TRIP&natures=CONSUMPTION&status=PAID` = « j'ai besoin d'un justificatif de paiement » ; `?infoType=TRIP&natures=CONSUMPTION&saleDateAfter={now - 6 mois}&status=PAID&status=TO_INVOICE&status=TO_CONTROL` = « je ne suis pas d'accord avec le montant », d'où la fenêtre de six mois et les trois `status` ; `?infoType=PERIOD&natures=SUBSCRIPTION&status=PAID` = « justificatif d'abonnement », dont les `periodId` alimentent `GET /periods`. L'app Android 3.6.1 (`qi/f.b`) envoie les mêmes filtres dans l'ordre de son interface, celui des paramètres ci-dessous : `infoType`, `natures`, `saleDateAfter`, `status`, `direction`. Relevé live du 15/10/2026 : avec `infoType=TRIP&natures=CONSUMPTION`, la vente garde le trajet en entier (31 champs, stations et vélo compris), y compris quand `GET /trips` l'a anonymisé ou ne le rend plus ; seuls les trajets payants ont une vente. `saleAdditionnalInfo.additionalInfos.id` = `id` du trajet ; `subscriptionId` d'un trajet = celui de la vente `SUBSCRIPTION` d'achat du ticket (`infoType=PERIOD`, qui rend aussi les tickets « 1 trajet »).
- **`GET` `/accounts/{accountId}/subscriptions/{subscriptionId}/balance`** : Citée par Pikari0 en 2018.
- **`GET` `/accounts/{accountId}/transactions/{transactionId}/bill`** : L'app Android (`@Streaming`) et le site (réponse lue en `blob`) l'appellent avec `Content-Type: application/vnd.transaction.v1+json` et sans `Accept` versionné ; `Accept: application/pdf` répond `406`. Jamais capturée. Le reçu d'abonnement passe par `POST .../periods/{periodId}/reports`.

</details>

## Récompenses

Guide : [§ 5.8](guides/recompenses.md).

| Méthode | Route | Auth | Résumé | Preuve |
| --- | --- | --- | --- | --- |
| `GET` | `/accounts/{accountId}/rewards` | C+I | Solde de points | ✅ 📱 |
| `PATCH` | `/accounts/{accountId}/rewards` | C+I | Utilisation automatique des points | ✅ 📱 |
| `POST` | `/accounts/{accountId}/rewards/consume/promocode` | C+I | Échanger des points contre un ticket « Inviter un ami » | 📱 🧩 |
| `GET` | `/accounts/{accountId}/rewards/history?page=` | C+I | Historique des mouvements de points (page Spring, 200 par page) | ✅ 📱 |
| `GET` | `/rewards/configurations` | C | Règles du programme fidélité (415 sans l'`Accept` versionné) | ✅ 📱 |
| `GET` | `/rewards/configurations/{name}` | C | Une règle du programme fidélité | ✅ live |

<details>
<summary>Précisions, route par route</summary>

- **`PATCH` `/accounts/{accountId}/rewards`** : Corps `{ "autoSpend": true }` ou `false`.
- **`POST` `/accounts/{accountId}/rewards/consume/promocode`** : Lu dans le binaire Android 3.3.10 (`qi/j.b()`, écran `reward/invite`, use case `sk/a`), jamais exercé : l'appel débite les points. `POST` sans corps, `Accept: application/vnd.rewards.v5+json`. Le prix est le `reward` de l'entrée `PROMOCODE` de `GET /rewards/configurations` (50) ; l'app masque l'écran si cette entrée est désactivée et grise le bouton quand le solde ne suffit pas. La réponse ne crée pas le ticket : l'app enchaîne un process `SHORT_TERM_SUBSCRIPTION_V2` (`startProcess`) **sur le compte même**, avec `promocode`, `offerId` et `badgeId` typés `Long`, `badgeType`, `startDate` (maintenant), `platform: MOBILE` et les paramètres « navigateur ». Le ticket obtenu est l'offre 579060 « Invitation ami » : 1 trajet, valable 24 h, pour libérer un second vélo. [§ 5.8](guides/recompenses.md). Refus reconnus par l'app : `rewards.exception.insufficient.rewards`, `rewards.exception.locked.account`, `rewards.exception.no.valid.subscription`. Les points ne remplacent pas une formule (APK 3.6.1, relue le 25/10/2026) : sans abonnement en cours, le serveur refuse en `rewards.exception.no.valid.subscription`. L'app ne vérifie pas l'abonnement avant l'appel, seulement l'entrée `PROMOCODE` et le solde. Non vérifié : si un ticket `ST` en cours suffit. [§ 5.8](guides/recompenses.md).
- **`GET` `/rewards/configurations/{name}`** : Par son `name`, lu dans la liste ; `415` sans `Accept: application/vnd.rewards.v5+json`.

</details>

## Process

Guide : [§ 6](guides/process.md).

| Méthode | Route | Auth | Résumé | Preuve |
| --- | --- | --- | --- | --- |
| `POST` | `/accounts/{accountId}/processes?returns=` | C+I | Lancer un process (souscription, paiement, changement de badge...) | ✅ 📱 |
| `PATCH` | `/accounts/{accountId}/processes/{executionId}` | C+I | Confirmer / reprendre un process (`toResume`, ex. retour 3-DS) | 🌐 📚 |
| `DELETE` | `/accounts/{accountId}/processes/{executionId}` | C+I | Annuler un process, rapporté par Pikari0 | 📚 |

<details>
<summary>Précisions, route par route</summary>

- **`POST` `/accounts/{accountId}/processes`** : Certains paramètres sont sérialisés en chaînes **préfixées par un type Java** ([§ 4.4](conventions.md#44-paramètres--typés--des-process)) : `"<[Format:java.lang.Long]>75171"` (offerId, badgeId, kiwiId, bikeModelId), `"<[Format:java.util.Date]>1772562420000"` (startDate, subscriptionStart, timestamp ms), `"<[Format:java.util.UUID]>..."` (subscriptionId, transactionId, parkingId, deliveryShopId, tripId, saleId). Vérifier `inError: false` ; `toResume: true` signifie qu'un `PATCH .../processes/{executionId}` est attendu. `parameters` est une map plate sérialisée par Jackson, sans objet typé par process. Le paramètre de requête `returns` demande une valeur calculée en retour, rendue dans `results` : les parcours selfcare l'utilisent pour obtenir un verdict immédiat (`SELFCARE_TRIP_AMOUNT` et `SELFCARE_RETURNED_BIKE` -> `incident_type`, `SELFCARE_RESCIND_SUBSCRIPTION` -> `subscription_condition_status`). Voir [§ 6.3](guides/process.md#63-selfcare--le-verdict-revient-dans-la-réponse-) de la doc. `CREATE_BIKE_DEFECT` signale un défaut de vélo ([§ 6.4](guides/process.md#64-signaler-un-défaut-de-vélo--create_bike_defect-)) : sans `returns` ni identifiant de trajet ; `bikeDefectTypeId` est l'`id` d'un motif de `GET .../defect-type-groups` (3.6.1 ; d'un type de `GET .../defect-types` en 3.3.10), `bikeDefectDeclaredBlocked` demande que le vélo ne soit plus proposé, `bikeDefectComment` est absent quand il est vide. Lu dans le binaire Android, jamais exercé. L'app Android 3.6.1 (`ug/m`, `pg/q`, `Process$a`) n'envoie que le `Content-Type`, sans `Accept` ; elle écarte des `parameters` les chaînes vides et les `null`, garde `supplements: []` et `proofs: []`, ajoute `platform: MOBILE` (sauf à `REGISTER_PAYMENT_METHOD`) et, aux souscriptions, `tacitResubscription`, `address`, `city`, `zipcode`, sans `orderCard`. `REGISTER_PAYMENT_METHOD` y porte `amount: 0`, `orphan` (carte changée hors achat) et `checkoutId`. Détail au [§ 6](guides/process.md) de la doc. Un `SHORT_TERM_SUBSCRIPTION_V2` peut aussi souscrire le code de `POST .../rewards/consume/promocode` (`promocode`, `offerId`, `badgeId`, `badgeType`, `startDate`), sans `cgauVersion` : le ticket « Inviter un ami » (📱, jamais exercé). Parcours et paramètres : [§ 6](guides/process.md).

</details>

## Open data (GBFS)

Guide : [§ 10.1](open-data.md#101-gbfs-jcdecaux-servi-par-lapi-cyclocity-elle-même).

| Méthode | Route | Auth | Résumé | Preuve |
| --- | --- | --- | --- | --- |
| `GET` | `/gbfs/gbfs_versions.json` | aucune | Versions disponibles (2.3 -> `/gbfs/v2/`, 3.0 -> `/gbfs/v3/gbfs.json`) | ✅ live |
| `GET` | `/gbfs/gbfs.json` | aucune | Index GBFS 2.3 (sans authentification) | ✅ live |
| `GET` | `/gbfs/v2/{file}` | aucune | Fichier GBFS 2.3 | ✅ live |
| `GET` | `/gbfs/v3/{file}` | aucune | Fichier GBFS 3.0 (`station_status` TTL 5 s, `station_information` 300 s, autres 3600 s) | ✅ live 📱 |

<details>
<summary>Précisions, route par route</summary>

- **`GET` `/gbfs/v3/{file}`** : Répond sans authentification ; l'app Android 3.6.1 (`ug/j`) l'appelle quand même avec `Taknv1`. `station_status` est produit à chaque lecture et compressé à la demande (7,7 Ko en gzip) ; c'est le compteur le plus à jour ([§ 5.2](guides/stations-velos.md)). Soumis à la limite de débit commune (`429`, [§ 4.6](conventions.md#46-limite-de-débit)).

</details>

## 5.11 Routes décrites par le serveur, jamais exercées (🧾)

Le serveur décrit ces routes en réponse à `OPTIONS`, sans dire leur corps, leurs droits ni leur effet. **N'envoyez pas une écriture de cette liste pour voir** : certaines touchent au paiement, au trajet ou à la connexion d'un compte. Le nom côté serveur est un indice, pas une preuve. Les routes de gestion réservées à l'exploitant ne sont pas listées.

**Contrat, configuration, contenus**

| Méthode | Route | Auth | Nom côté serveur | Media-types | Ce qu'on en sait |
| --- | --- | --- | --- | --- | --- |
| `POST` | `/assets/search` | C | `search` | `vnd.document.v2+json`, `vnd.document.v3+json` | Recherche, critères inconnus. |
| `GET` | `/cgau/{type}` | C | `getOne` | `vnd.cgau.v1+json` | `404 cgau.exception.notfound.cgau` avec `VLS`. |
| `POST` | `/defect-types/search` | C | `searchByContractNameAndCriteria` | `vnd.defect-type.v1+json`, `vnd.defect-type.v2+json` | Recherche, critères inconnus. |
| `POST` | `/documents` | C | `post` | `application/json` | Les clients téléversent sous le compte ([§ 5.3](guides/compte.md)). Effet réel possible : ne l'appelez pas pour voir. |
| `POST` | `/events/search` | C | `get` | `application/json` | Recherches, critères inconnus. |
| `GET` | `/items/{itemId}` | C | `getOne` | `application/json` | `500` avec un identifiant inventé ; `GET /items` est vide à Lyon. |
| `GET` | `/news/{newsId}` | C | `get` | `application/json` | Aucune actualité à Lyon pour essayer. |
| `POST` | `/news/search` | C | `get` | `application/json` | Recherches, critères inconnus. |
| `GET` | `/newsimages/{imageId}` | C | `get` | `image/png`, `image/jpeg` | Vue dans un projet sur Dublin ([§ 13](sources.md)). |

**Stations et vélos**

| Méthode | Route | Auth | Nom côté serveur | Media-types | Ce qu'on en sait |
| --- | --- | --- | --- | --- | --- |
| `POST` | `/bikes/{bikeNumber}/ratings` | C | `create`, `rate` | `vnd.bikes.v2+json`, `vnd.bikes.v3+json`, `vnd.bikes.v4+json`, `vnd.bikes.v5+json` | Note un vélo sans passer par un trajet ; l'app utilise `/trips/{tripId}/rate` ([§ 5.6](guides/trajets.md)). Effet réel possible : ne l'appelez pas pour voir. |
| `POST` | `/bikes/search` | C | `search` | `vnd.bikes.v1+json`, `vnd.bikes.v3+json`, `vnd.bikes.v4+json`, `vnd.bikes.v5+json` | Recherche, critères inconnus. |
| `GET` | `/stations/location?latitude=&longitude=` | C | `findByLocation` | `vnd.station.v4+json` | `404 stations.exception.notfound.error`, même à la position exacte de la station 2002. |

**Compte**

| Méthode | Route | Auth | Nom côté serveur | Media-types | Ce qu'on en sait |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/accounts/{accountId}/cases?page=&size=` | C+I | `getCases` | `vnd.account.v4+json` | Sans doute les dossiers ouverts au service client. |
| `DELETE` | `/accounts/{accountId}/devices/account` | C+I | `unregisterDevicesByAccount` | `vnd.message.v2+json` | Retire tous les tokens push du compte. Effet réel possible : ne l'appelez pas pour voir. |
| `HEAD` | `/accounts/{accountId}/patchMail` | C+I | `headPatchMail` | - | Contrôle du droit de changer d'adresse, d'après son nom. Le serveur ne décrit que `HEAD`. |
| `POST` | `/accounts/{accountId}/tempAccesses` | C+I | `post` | `vnd.account.v3+json`, `vnd.account.v4+json` | Accès temporaire ; la lecture citée en 2018 est `GET /tempAccesses/{phoneNumber}`. Effet réel possible : ne l'appelez pas pour voir. |
| `GET` | `/accounts/{accountId}/user` | C+I | `getIdentityProviderAccountInfo` | `vnd.account.v4+json` | Informations du compte côté Keycloak. |
| `PATCH` | `/accounts/{accountId}/users/mail` | C+I | `changeUserEmail` | `vnd.account.v4+json` | Change l'adresse de connexion. Effet réel possible : ne l'appelez pas pour voir. |
| `POST` | `/accounts/{accountId}/users/password` | C+I | `updatePassword` | `vnd.account.v4+json` | Change le code secret. Effet réel possible : ne l'appelez pas pour voir. |
| `POST` | `/accounts/{accountId}/users/reset` | C+I | `sendUpdatePasswordMail` | - | Envoie un e-mail de réinitialisation. Effet réel possible : ne l'appelez pas pour voir. |
| `HEAD` | `/accounts/{accountId}/write` | C+I | `headWrite` | - | Contrôle de droit d'écriture, d'après son nom. Le serveur ne décrit que `HEAD`. |
| `HEAD` | `/accounts/{email}/read` | C+I | `headRead` | - | Contrôle de droit de lecture, d'après son nom. Le serveur ne décrit que `HEAD`. |

**Offres et badges**

| Méthode | Route | Auth | Nom côté serveur | Media-types | Ce qu'on en sait |
| --- | --- | --- | --- | --- | --- |
| `POST` | `/cards/bind` | C | `bind` | `vnd.card.v3+json` | Associe sans doute une carte ; voir `POST /cards` ([§ 5.4](guides/offres.md)). Effet réel possible : ne l'appelez pas pour voir. |
| `POST` | `/offers/{offerId}/price` | C | `getPrice` | `vnd.offer.v2+json` | Prix calculé, corps de forme inconnue ; `GET` -> `405`. |
| `POST` | `/offers/{offerId}/reports` | C | `sendOfferApplication` | `application/json` | Envoie sans doute un dossier de souscription, et non un reçu. Le site déclarait la route sans qu'on l'ait vue servir. Ne l'appelez pas pour voir. |

**Abonnements**

| Méthode | Route | Auth | Nom côté serveur | Media-types | Ce qu'on en sait |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/accounts/{accountId}/periods/{periodId}` | C+I | `findOne` | `vnd.subscription.v5+json` | Une période ; la liste est au [§ 5.5](guides/abonnements.md). |
| `GET` | `/accounts/{accountId}/subscriptions/{subscriptionId}/offers?platform=` | C+I | `getOffersRenewSubscription` | `vnd.offer.v1+json`, `vnd.offer.v2+json` | Offres de renouvellement ; déjà citée par Pikari0 en 2018. |
| `POST` | `/accounts/{accountId}/subscriptions/{subscriptionId}/periods` | C+I | `create` | `vnd.subscription.v4+json`, `vnd.subscription.v5+json` | Crée une période. Effet réel possible : ne l'appelez pas pour voir. |
| `POST` | `/accounts/{accountId}/subscriptions/{subscriptionId}/promocode/associate` | C+I | `associatePromocode` | `vnd.subscription.v6+json` | Associe un code promotionnel. Effet réel possible : ne l'appelez pas pour voir. |

**Trajets et statistiques**

| Méthode | Route | Auth | Nom côté serveur | Media-types | Ce qu'on en sait |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/accounts/{accountId}/subscriptions/{subscriptionId}/trips/ongoing` | C+I | `findOngoing` | `vnd.trip.v5+json`, `vnd.trip.v6+json` | Trajet en cours d'un abonnement. |
| `HEAD` | `/accounts/{accountId}/trips/{tripId}` | C+I | `head` | - | Existence d'un trajet, d'après son nom. Le serveur ne décrit que `HEAD`. |
| `POST` | `/accounts/{accountId}/trips/{tripId}/resume` | C+I | `resumeTrip` | `vnd.trip.v5+json`, `vnd.trip.v6+json` | Reprend un trajet ; lien avec l'arrêt minute ([§ 5.10](guides/bluetooth.md)) non établi. Effet réel possible : ne l'appelez pas pour voir. |
| `POST` | `/accounts/{accountId}/trips/{tripId}/reversal` | C+I | `reversal` | `vnd.trip.v5+json`, `vnd.trip.v6+json` | Annule sans doute un trajet facturé ; rôle probable : exploitant. Effet réel possible : ne l'appelez pas pour voir. |

**Paiement**

| Méthode | Route | Auth | Nom côté serveur | Media-types | Ce qu'on en sait |
| --- | --- | --- | --- | --- | --- |
| `POST` | `/accounts/{accountId}/pay` | C+I | `pay` | `vnd.pay.v1+json` | Paiement : débite sans doute. Effet réel possible : ne l'appelez pas pour voir. |
| `GET` | `/accounts/{accountId}/pay/payment-infos` | C+I | `find` | `vnd.pay.v1+json`, `vnd.pay.v2+json` | Moyen de paiement enregistré. |
| `POST` | `/accounts/{accountId}/pay/payment-infos` | C+I | `create` | `vnd.pay.v1+json`, `vnd.pay.v2+json` | Moyen de paiement enregistré. Effet réel possible : ne l'appelez pas pour voir. |
| `DELETE` | `/accounts/{accountId}/pay/payment-infos` | C+I | `delete` | - | Moyen de paiement enregistré. Effet réel possible : ne l'appelez pas pour voir. |
| `POST` | `/accounts/{accountId}/payment/invalidate` | C+I | `invalidate` | `vnd.payment.v3+json` | Invalide sans doute le moyen de paiement. Effet réel possible : ne l'appelez pas pour voir. |
| `GET` | `/accounts/{accountId}/sales/{saleId}` | C+I | `findOne` | `vnd.sale.v1+json` | Une vente ; la liste est au [§ 5.7](guides/paiement.md). |

---

© 2026 Yann Lombard, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr). Réutilisation libre en citant l'auteur, la licence et [la source](https://github.com/yannlombard/cyclocity-api-doc) ; ce que la licence couvre : [Licence](../README.md#licence).
