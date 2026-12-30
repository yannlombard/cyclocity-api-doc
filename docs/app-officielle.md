[← Sommaire](../README.md#sommaire)

# 7. Séquences observées dans l'app officielle

## 7.1 Démarrage à froid (connecté)

```text
GET  /sponsoring?active=true&platform=MOBILE&type=WELCOME_IMAGE   -> documentId du splash
GET  /assets/{documentId}                                         -> image base64
GET  /contracts/lyon  x3 (parallèle)                              -> config
POST iam .../token grant_type=refresh_token  x4 (parallèle)       -> nouveaux access tokens
GET  /shops | /events?page=0&size=100 | /news/feed/MOBILE         (parallèle)
GET  /accounts/{id}/trips/ongoing | /accounts/{id} | /alerts | /trips | /payment   (parallèle)
GET  api.jcdecaux.com/vls/v3/stations?contract=lyon&apiKey=...    -> carte (puis rafraîchi régulièrement)
```

Si le client token est périmé : `POST /auth/access_tokens` -> `401 expiredRefreshToken` -> `POST /auth/environments/PRD/client_tokens`.

Après un login (app 3.6.1) : `GET /accounts/{email}/id` **x4 en parallèle** (chaque module résout l'id de son côté), `POST /accounts/{id}/devices`, puis `trips/ongoing`, `/accounts/{id}`, `/alerts`, `/trips?status=FINISHED&status=ERROR&status=REVERSED`, `/payment`, `/rewards/`.

## 7.2 Écran station (avant déverrouillage)

```text
GET /accounts/{id}  |  GET /accounts/{id}/payment
GET /subscriptions?isLocked=0&periods=CURRENT&type=ST  +  ...&type=LT   (parallèle)
GET /accounts/{id}/bookings  |  GET /bikes?stationNumber={n}      (croisés par bikeId, § 5.9)
GET /stations/{n}
(GET /offers si aucun abonnement valide -> proposition d'achat)
```

Rafraîchi toutes les 6-9 s tant que l'écran est ouvert (« polling home » : `trips/ongoing`, `account`, `shops`, `alerts`, `events`, `news`, `payment`).

## 7.3 Déverrouillage et trajet (session 8, vélo 20449, de 2002 à 2001)

```mermaid
sequenceDiagram
    participant App as App mobile
    participant API as api.cyclocity.fr
    participant Borne as Station / vélo
    App->>API: 10:32:08 POST /subscriptions/{subId}/trips { stationNumber 2002, bikeNumber 20449, standNumber 1, typeFrom SMARTPHONE }
    API-->>App: 200 { transactionState: OK }
    API->>Borne: ordre de libération (quelques secondes)
    Borne-->>API: vélo décroché (startDateTime 09:32:14, UTC)
    loop toutes les 5-10 s
        App->>API: GET /trips/ongoing
        API-->>App: 10:32:18 [ { status STARTED, startDateTime 09:32:14 } ]
    end
    Note over App,Borne: trajet (hors Wi-Fi : non capturé)
    Borne-->>API: vélo restitué en 2001 (endDateTime 09:34:34)
    App->>API: 10:34:41 GET /trips/ongoing
    API-->>App: []
    App->>API: 10:37:38 GET /trips
    API-->>App: [ { status FINISHED, duration 3, endStation 2001, price 0 } ]
```

Timeline brute (heure de Paris pour la capture ; les `startDateTime` de l'API sont en UTC, une heure de moins en hiver) :

```text
10:32:08  POST /subscriptions/{subId}/trips {stationNumber:2002, bikeNumber:20449, standNumber:1, typeFrom:"SMARTPHONE"} -> {transactionState:"OK"}
10:32:18  GET  /trips/ongoing -> [{status:"STARTED", startDateTime:"...09:32:14"}]  (+10 s)
10:34:41  GET  /trips/ongoing -> []                                                 (vélo restitué 09:34:34)
10:37:38  GET  /trips -> [{status:"FINISHED", duration:3, endStation:2001, price:0}]
```

## 7.4 Onglet profil / abonnements / paiements / « besoin d'aide »

App 3.3.1 (sessions 7 à 10) :

```text
GET /rewards -> /accounts/{id} -> /payment -> /alerts         (séquentiel, ~0,2 s d'écart)
GET /subscriptions?periods=FUTURE + CURRENT + PAST + /offers  (parallèle)
GET /subscriptions/{subId} + /subscriptions/{subId}/statuses -> GET /badges/{badgeId}
GET /balance + /transactions -> GET /transactions/{txId} + /offers/{offerId}/
POST /subscriptions/{subId}/periods/{periodId}/reports        (reçu PDF)
GET /stats?period=WEEK... -> MONTH -> YEAR
```

App 3.6.1 (session 13, compte sans abonnement en cours) :

```text
GET /offerGroups?platform=MOBILE                                                        (« s'abonner »)
GET /subscriptions?periods=FUTURE + ?periods=CURRENT + ?periods=PAST + /offers          (parallèle, « mes abonnements »)
GET /transactions?showRegulationId=true                                                 (« mes paiements »)
GET /sales?direction=DEBIT&infoType=TRIP&natures=CONSUMPTION&status=PAID                (aide : « justificatif de paiement »)
GET /sales?infoType=TRIP&natures=CONSUMPTION&saleDateAfter={now - 6 mois}&status=PAID&status=TO_INVOICE&status=TO_CONTROL
                                                                                        (aide : « je ne suis pas d'accord avec le montant »)
GET /subscriptions?noStatus=CLOSED&periods=CURRENT&type=LT  +  ...&periods=FUTURE&type=LT
GET /subscriptions?noStatus=CLOSED&noStatus=INCOMPLETE_FILE&noStatus=NOT_VALID_YET&periods=CURRENT|PAST&type=LT|PARKING   (x4)
GET /subscriptions?noStatus=CLOSED&periods=CURRENT|FUTURE&type=LT|BATTERY|PARKING|UB                                     (x8)
                                                                                        (aide : « mes abonnements », un appel par type)
GET /sales?infoType=PERIOD&natures=SUBSCRIPTION&status=PAID -> GET /periods?periodIds={ids}      (404, § 5.5)
                                                                                        (aide : « justificatif d'abonnement »)
GET /balance -> GET /transactions/{txId} + /offers/{offerId}/ + /subscriptions/{subId}          (détail d'un paiement)
GET /rewards/history?page=0 -> GET /rewards/configurations                                      (« mes points »)
GET /accounts/{id}/cgau + /cgau/VLS/valid + /accounts/{id}/offers + /subscriptions?periods=PAST,CURRENT,FUTURE
    + /offers/{offerId}/supplements?isValid=true -> POST /offers/{offerId}/supplements/badges/{badgeId}/packages x2   (devis avant achat)
                                                                                        (aide : « mon support d'accès »)
```

Entre deux écrans, le « polling home » ([§ 7.2](#72-écran-station-avant-déverrouillage)) continue, `trips` compris.

### Le menu « Besoin d'aide » (app 3.6.1, session 13)

Le cinquième onglet de l'app porte ce nom, mais ce n'est pas un service client : c'est un **menu d'actions en libre-service**, entièrement construit à partir des données du compte. Chaque branche est une lecture déjà documentée ailleurs dans ce fichier ; aucune n'est un écran web (la session 13 ne contacte aucun hôte web, seulement `api.cyclocity.fr`, `api.jcdecaux.com`, `iam.cyclocity.fr` et Matomo).

| Branche du menu         | Sous-écran                                    | Requête                                                                                                                                                                                                                                                                     |
| ----------------------- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Un trajet passé**     | « J'ai besoin d'un justificatif de paiement » | `GET /sales?direction=DEBIT&infoType=TRIP&natures=CONSUMPTION&status=PAID` ([§ 5.7](guides/paiement.md)) ; le téléchargement du PDF lui-même n'a pas été capturé ; l'app Android et le site le font par `GET /transactions/{txId}/bill` ([§ 5.7](guides/paiement.md))       |
|                         | « Je ne suis pas d'accord avec le montant »   | `GET /sales?infoType=TRIP&natures=CONSUMPTION&saleDateAfter={now - 6 mois}&status=PAID&status=TO_INVOICE&status=TO_CONTROL` — d'où la fenêtre de six mois                                                                                                                   |
| **Mes abonnements**     | liste par type                                | `GET /subscriptions?noStatus=CLOSED&periods=…&type=LT\|UB\|BATTERY\|PARKING` (un appel par type), puis `GET /sales?infoType=PERIOD&natures=SUBSCRIPTION&status=PAID` -> `GET /periods?periodIds={ids}` pour le justificatif                                                 |
| **Mon support d'accès** | remplacement / perte                          | `GET /accounts/{id}/cgau`, `/cgau/VLS/valid`, `/accounts/{id}/offers`, `/offers/{offerId}/supplements?isValid=true`, puis le devis `POST /offers/{offerId}/supplements/badges/{badgeId}/packages` ([§ 6.1](guides/process.md#61-achat-dun-ticket-st--flow-complet-observé)) |
| **Mes paiements**       | « mettre à jour ma carte de paiement »        | `GET /balance`, `/transactions/{txId}`, `/subscriptions/{subId}` ; l'écran prévient d'une pré-autorisation de 150 € puis redirige vers le prestataire — la suite (process `REGISTER_PAYMENT_METHOD`, [§ 6](guides/process.md)) n'a pas été capturée ici                     |
| **Mon compte**          | « supprimer son compte »                      | process `ACCOUNT_UNSUBSCRIBE` ([§ 6.5](guides/process.md#65-supprimer-le-compte--account_unsubscribe-)), lu dans l'APK, exercé depuis Lové le 29/10/2026                                                                                                                    |
| **D'autres demandes**   | —                                             | **non capturé** ; probablement `POST /accounts/{id}/mail` ([§ 5.3](guides/compte.md))                                                                                                                                                                                       |

Deux points à retenir :

- **La FAQ n'apparaît nulle part dans ce menu.** Aucune des treize sessions ne montre l'app appeler `POST /faqs/search` ni `GET /topics` : les questions-réponses sont un contenu du **site** ([§ 5.1](guides/contrat.md)).
- **Aucun `POST .../processes` dans la session 13.** Le parcours se contente de lire ; tout ce qui engage le compte (contestation, résiliation, désinscription) reste à capturer.

### L'arborescence complète du menu (📱 binaire Android 3.3.10)

Une capture ne montre que les branches parcourues. L'arbre entier, lui, est écrit en dur dans l'app : les libellés dans `res/values-fr/strings.xml` (177 chaînes `selfcare_*`), la structure dans l'énumération `SelfCareQuestion` (`com/jcdecaux/vls/app/selfcare/utils/`), qui porte pour chaque entrée un titre, une icône, la liste de ses enfants, l'action de navigation et un nom d'événement Matomo. Vingt-sept entrées, sept racines :

```text
Un trajet passé                         Mon compte
  - J'ai besoin d'un justificatif          - Supprimer son compte
    de paiement                            - Modifier son code secret
  - Je ne suis pas d'accord avec           - Modifier son email
    le montant
                                        D'autres demandes
Mes abonnements                            - Signaler un vélo défectueux
  - Je souhaite changer de formule         - Signaler un vélo abandonné       (cab.enabled)
  - Je souhaite renouveler mon             - Nous contacter                   (contactus.enabled)
    abonnement
  - J'ai besoin d'un justificatif        Un trajet en cours   [trajet en cours seulement]
    d'abonnement                           - Je ne trouve pas de place pour
  - Je souhaite résilier mon                 restituer mon vélo
    abonnement                             - J'ai déjà rendu mon vélo
                                           - Je me suis fait voler mon vélo
Mon support d'accès   [conditionnel]
  - Je souhaite changer de support       Mes paiements
    d'abonnement                           - Je souhaite mettre à jour ma
  - Je souhaite déclarer le vol ou           carte de paiement
    la perte de ma carte                   - Je souhaite régulariser un impayé
```

La racine rendue par `SelfCareListFragment` est `PAST_TRIP, SUBSCRIPTIONS, PAYMENT_METHODS, ACCOUNT, OTHER` ; « Mon support d'accès » s'y insère sous condition, et « Un trajet en cours » n'apparaît que pendant un trajet. Le menu entier est commandé par `selfcare.enabled` ([§ 9](configuration-lyon.md)). La vingt-septième entrée, `LOCK_BLOCKED` (« L'antivol de mon vélo est bloqué »), n'est l'enfant d'aucune branche : elle s'atteint ailleurs, depuis l'écran d'un trajet en cours.

**Les dossiers partent par les process** (`processesRepository` dans le binaire), et le vocabulaire des corps est celui des modèles `domain/model/selfcare/` :

| Champ           | Valeurs                                                                                                                                                                                                                                                                                                                          |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `qualification` | `TRIP`, `SUBSCRIPTION`, `ACCOUNT`                                                                                                                                                                                                                                                                                                |
| `subType`       | `STOLEN_BIKE`, `LOOKING_FOR_AVAILABLE_SPOTS`, `FACTURATION`, `LOOKING_FOR_INVOICE`, `LOOKING_FOR_SUBSCRIPTION_INVOICE`, `ACCOUNT_CREDENTIALS`, `PAYMENT_INFORMATION`, `RENEWAL`                                                                                                                                                  |
| `subject`       | `STOLEN_BIKE`, `VIA_GRANTED`, `VIA_NOT_GRANTED`, `STATION_NOT_FULL`, `ALL_STATIONS_ARE_FULL`, `EMPTY`, `INCORRECT_TRIP_AMOUNT`, `TRIPS_INVOICE_REQUEST`, `SUBSCRIPTION_INVOICE_REQUEST`, `ACCOUNT_FORGOT_PASSWORD`, `SETTLE_PAYMENT`, `RENEWAL`                                                                                  |
| `resolution`    | `EMPTY`, `THEFT`, `ROBBERY`, `BREAKING_AND_ENTERING`, `REMAINING_SLOTS_IN_NEAR_STAT`, `ALL_STATIONS_ARE_FULL`, `STATION_NOT_FULL`, `NONE_INCIDENT`, `INVOICE_DOWNLOADED`, `TRIP_BILLING_NO_ANOMALIES`, `INVOICE_SUBSCRIPTION_DOWNLOADED`, `ACCOUNT_PASSWORD`, `SETTLE_PAYMENT`, `SETTLE_PAYMENT_KO`, `CUSTOMER_IN_TACIT_RENEWAL` |
| `status`        | `UNKNOWN`, `SOLVED`                                                                                                                                                                                                                                                                                                              |
| `actionName`    | `VIA`, `TRIPS_INVOICE_DOWNLOADED`, `SUBSCRIPTION_PROOF_DOWNLOADED`, `DEACTIVATION_OF_TACIT_RENEWAL`                                                                                                                                                                                                                              |

Chaque branche a son modèle : `SelfCareCreateCaseAmountDisagree` (`tripId`, `subscriptionId`, `saleId`, `arrivalStationNumber`, `endDate`), `…ReturnedBike` (`tripId`, `stationId`, `subscriptionId`), `…StolenBike` (`comment`, `proofIds`), `…SubscriptionTerminate` (`subscriptionId`, `comment`), `…RegularizePayment`, `…Password`, `…UpdateAutoRenewal`, `…PaymentProof`, `…SubscriptionProof`, `…NoStandAvailable`. Aux dix types de process du [§ 6](guides/process.md) s'ajoutent, lus dans ce binaire : **`SELFCARE_CREATE_CASE`, `SELFCARE_VIA`, `SELFCARE_UNSUBSCRIBE`**.

### La contestation de montant est arbitrée automatiquement

C'est le point le moins évident du menu : « Je ne suis pas d'accord avec le montant » n'ouvre pas un formulaire libre. L'utilisateur choisit un motif (station de restitution incorrecte, durée incorrecte, autre), ressaisit ses heures et stations réelles, et **la réponse tombe immédiatement**. Le verdict est décidé côté serveur : l'app reçoit un `SelfCareCreateCaseAmountDisagree.IncidentType` et se contente d'afficher le texte correspondant. La table ci-dessous n'est pas déduite des noms : elle est lue dans le `when` de `SelfCareAmountDisagreeModifyFragment` et dans sa table de correspondance Kotlin.

| `IncidentType`                    | Décision affichée                                                                                             |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `NOT_PAID_AND_TECHNICAL_INCIDENT` | Incident technique à la restitution -> **annulation immédiate** de la facturation                             |
| `PAID_AND_TECHNICAL_INCIDENT`     | Incident technique -> **remboursement immédiat** (24 à 48 h selon les banques)                                |
| `NOT_PAID_AND_POORLY_HANGED_BIKE` | Alarme « vélo mal accroché » : montant conforme, mais **annulation à titre exceptionnel, première fois**      |
| `NOT_PAID_AND_NO_INCIDENT`        | Aucun incident détecté : montant conforme, **annulation à titre exceptionnel, première fois**                 |
| `PAID_AND_POORLY_HANGED_BIKE`     | Alarme « vélo mal accroché » : montant conforme, **annulation à titre exceptionnel, première fois**           |
| `PAID_AND_NO_INCIDENT`            | Aucun incident détecté : montant conforme, **remboursement à titre exceptionnel, première fois**              |
| `NO_COMMERCIAL_GESTURE`           | Alarme « vélo mal accroché » ou aucun incident : **montant maintenu**, aucun geste (le geste a déjà été fait) |
| _(autre)_                         | « Merci de vérifier que les éléments communiqués sont corrects et de contacter le service clientèle. »        |

Les trois causes nues existent aussi dans l'énumération (`TECHNICAL_INCIDENT`, `POORLY_HANGED_BIKE`, `NO_INCIDENT`), sans le préfixe de facturation. Le parcours « J'ai déjà rendu mon vélo » a la sienne, `SelfCareCreateCaseReturnedBike.IncidentType`, avec un quatrième cas : `TOO_MANY_SELFCARE_RETURNED_BIKE_CALLS` — c'est le plafond `max.selfcare.returned.bike.per.account` ([§ 9](configuration-lyon.md)), qui vaut **1** sur Lyon.

## 7.5 Déconnexion (session 3/12)

```text
1. DELETE /accounts/{id}/devices  {deviceToken, platform:"IOS"}       (nécessite un access token valide)
2. GET iam .../logout?id_token_hint={id_token}&post_logout_redirect_uri=cyclocity-kc://https://velov.grandlyon.com/openid_connect_logout&state=...  -> 302
3. purge locale ; l'app repasse en mode anonyme (GET /shops, /events, /news continuent avec le seul Taknv1)
```

L'app 3.6.1 (session 13) inverse les deux premières étapes : `GET iam .../logout` d'abord, `DELETE /devices` une seconde après avec le même access token, et l'API répond encore `200`. Elle accepte donc un access token dont la session Keycloak vient d'être fermée, vraisemblablement jusqu'à son expiration (15 min).

## 7.6 Site web `velov.grandlyon.com` (Angular)

Au chargement : `GET /contracts/lyon`, `/features`, `/offerGroups`, `/sponsoring?platform=WEB&type=BANNER|WELCOME_IMAGE`, `/shops`, `/assets/{id}`, `/offerGroups/{g}/picture` (404), et **`GET /accounts/null/alerts` -> 403** (bug du front quand l'utilisateur n'est pas connecté). Puis `silent-check-sso.html` (iframe `prompt=none`) ; si connecté, `openid_connect_login#code=...` -> token exchange `vls-web-lyon` -> `GET /accounts/{email}/id` -> `GET /accounts/{id}/` etc. Le web utilise `POST /auth/environments/PRD/client_tokens` avec `vls.web.lyon:PRD` **depuis le navigateur** (la clé est donc publique).

## 7.7 Connexion par Google (session 13, app 3.6.1)

Détail du flow au [§ 3.2](authentification.md#32-utilisateur--keycloak-openid-connect--pkce) ; heure locale de la capture :

```text
16:20:13  GET  iam /auth?client_id=vls-ios-lyon&...                       -> page de login (liens broker/lyon-google, broker/lyon-apple)
16:20:15  GET  iam /broker/lyon-google/login?...                          -> 303 accounts.google.com
16:20:26  GET  iam /broker/lyon-google/endpoint?state=...&code=...        -> 302 first-broker-login -> 302 after-first-broker-login -> 302 post-broker-login
16:20:27  GET  iam /login-actions/post-broker-login                       -> 200 formulaire vls-form-device-id
16:20:27  POST iam /login-actions/post-broker-login  device_id=...        -> 302 after-post-broker-login -> 302 .../openid_connect_login?code=...
16:20:29  POST iam /token                                                 -> access/refresh/id tokens
16:20:29  GET  /accounts/{email}/id x4, POST /devices, GET /accounts/{id}  -> compte créé à l'instant (createdAt 16:20:27, completion 0.4)
16:20:37  GET  iam /logout?id_token_hint=... -> DELETE /devices            (déconnexion, § 7.5)
```

Apple (16:20:41 -> 16:20:55) suit le même chemin, avec `POST .../broker/lyon-apple/endpoint` (`response_mode=form_post`) et sans étape `first-broker-login` : ce compte avait déjà été créé lors d'une connexion précédente.

## 7.8 Toutes les routes de l'app Android 3.6.1

Les 89 routes `api.cyclocity.fr` que déclarent les interfaces Retrofit de l'APK 3.6.1 (`com.jcdecaux.vls.lyon`, `versionCode` 3060199), lues le 23/10/2026 dans les paquets `ug` et `qi` décompilés par `jadx`. Les chemins sont relatifs à `/contracts/{contract}` sauf ceux de `/auth`. La colonne « En-têtes déclarés » ne liste que ceux de l'interface : les en-têtes communs (`Accept-Language`, `Taknv1`, `Identity` sous `/accounts/`, `User-Agent`) sont au [§ 4.5](conventions.md#45-en-têtes-posés-par-lapp-android-361), et un corps sans `Content-Type` déclaré part en `application/json; charset=UTF-8`. Les paramètres de query sont dans l'ordre où Retrofit les écrit ; une liste se répète (`status=A&status=B`), une valeur `null` est omise. Les valeurs que l'app y met sont données route par route au [§ 5](routes.md).

| Méth.    | Route                                                                             | En-têtes déclarés                        | Query                                                         | Corps                                                                                                                                 | Interface |
| -------- | --------------------------------------------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| `GET`    | `/contracts/lyon`                                                                 | —                                        | —                                                             | —                                                                                                                                     | `ug/h.a`  |
| `POST`   | `/accounts/{accountId}/subscriptions/{subscriptionId}/periods/{periodId}/reports` | `Accept: json`                           | —                                                             | —                                                                                                                                     | `ug/n.a`  |
| `GET`    | `/accounts/{accountId}`                                                           | `Accept: vnd.account.v4+json`            | —                                                             | —                                                                                                                                     | `ug/a.a`  |
| `PATCH`  | `/accounts/{accountId}`                                                           | `Content-Type: vnd.account.v4+json`      | —                                                             | `PatchAccount`                                                                                                                        | `ug/a.c`  |
| `PATCH`  | `/accounts/{accountId}`                                                           | `Content-Type: vnd.account.v4+json`      | —                                                             | `CompleteAccount`                                                                                                                     | `ug/a.h`  |
| `GET`    | `/accounts/{accountId}/alerts`                                                    | `Accept: vnd.account.v4+json`            | —                                                             | —                                                                                                                                     | `ug/a.f`  |
| `GET`    | `/accounts/{accountId}/balance`                                                   | `Accept: vnd.balance.v1+json`            | —                                                             | —                                                                                                                                     | `qi/f.d`  |
| `GET`    | `/accounts/{accountId}/bookings`                                                  | —                                        | —                                                             | —                                                                                                                                     | `ug/d.c`  |
| `POST`   | `/accounts/{accountId}/bookings`                                                  | —                                        | —                                                             | `CreateBooking`                                                                                                                       | `ug/d.d`  |
| `GET`    | `/accounts/{accountId}/cgau`                                                      | `Accept: vnd.account.v4+json`            | —                                                             | —                                                                                                                                     | `ug/a.g`  |
| `DELETE` | `/accounts/{accountId}/devices`                                                   | `Content-Type: vnd.message.v2+json`      | —                                                             | `Device`                                                                                                                              | `qi/c.b`  |
| `POST`   | `/accounts/{accountId}/devices`                                                   | `Content-Type: vnd.message.v2+json`      | —                                                             | `Device`                                                                                                                              | `qi/c.a`  |
| `DELETE` | `/accounts/{accountId}/documents`                                                 | `Content-Type: vnd.document.v3+json`     | —                                                             | `DeleteDocuments`                                                                                                                     | `qi/d.b`  |
| `POST`   | `/accounts/{accountId}/documents`                                                 | —                                        | —                                                             | `multipart`                                                                                                                           | `qi/d.c`  |
| `POST`   | `/accounts/{accountId}/mail`                                                      | `Accept: multipart/form-data`            | —                                                             | `multipart champs : complaintType,message,subscriptionId,tripId,transactionId,amount,date,status,parkingId,parkingNumber,parkingName` | `qi/e.a`  |
| `GET`    | `/accounts/{accountId}/offerGroups/{group}/offers`                                | `Accept: vnd.account.v4+json`            | —                                                             | —                                                                                                                                     | `ug/a.b`  |
| `GET`    | `/accounts/{accountId}/offers`                                                    | `Accept: vnd.account.v4+json`            | —                                                             | —                                                                                                                                     | `ug/k.c`  |
| `POST`   | `/accounts/{accountId}/parkings/{parkId}/open`                                    | `Accept: vnd.parkings.v2+json`           | —                                                             | —                                                                                                                                     | `qi/h.c`  |
| `POST`   | `/accounts/{accountId}/pay/checkout`                                              | `Content-Type: vnd.pay.v1+json`          | —                                                             | `GetCheckoutInfosBody`                                                                                                                | `qi/i.a`  |
| `GET`    | `/accounts/{accountId}/payment`                                                   | `Accept: vnd.payment.v3+json`            | —                                                             | —                                                                                                                                     | `ug/a.e`  |
| `GET`    | `/accounts/{accountId}/periods`                                                   | `Accept: vnd.subscription.v6+json`       | `periodIds`                                                   | —                                                                                                                                     | `ug/r.i`  |
| `POST`   | `/accounts/{accountId}/processes`                                                 | `Content-Type: vnd.processes.v2+json`    | `returns`                                                     | `Process`                                                                                                                             | `ug/m.a`  |
| `GET`    | `/accounts/{accountId}/rewards`                                                   | `Accept: vnd.rewards.v5+json`            | —                                                             | —                                                                                                                                     | `qi/j.a`  |
| `PATCH`  | `/accounts/{accountId}/rewards`                                                   | `Content-Type: vnd.rewards.v5+json`      | —                                                             | `UpdateReward`                                                                                                                        | `qi/j.e`  |
| `POST`   | `/accounts/{accountId}/rewards/consume/promocode`                                 | `Accept: vnd.rewards.v5+json`            | —                                                             | —                                                                                                                                     | `qi/j.b`  |
| `GET`    | `/accounts/{accountId}/rewards/history`                                           | `Accept: vnd.rewards.v5+json`            | `page`, `limit`                                               | —                                                                                                                                     | `qi/j.c`  |
| `GET`    | `/accounts/{accountId}/sales`                                                     | `Accept: vnd.sale.v1+json`               | `infoType`, `natures`, `saleDateAfter`, `status`, `direction` | —                                                                                                                                     | `qi/f.b`  |
| `DELETE` | `/accounts/{accountId}/stationbookmarks/{stationId}/`                             | `Accept: vnd.account.v4+json`            | —                                                             | —                                                                                                                                     | `qi/m.a`  |
| `POST`   | `/accounts/{accountId}/stationbookmarks/{stationId}/`                             | `Accept: vnd.account.v4+json`            | —                                                             | —                                                                                                                                     | `qi/m.b`  |
| `GET`    | `/accounts/{accountId}/stats`                                                     | `Accept: vnd.stats.v1+json`              | `startDate`, `endDate`, `period`, `statsType`                 | —                                                                                                                                     | `ug/q.a`  |
| `GET`    | `/accounts/{accountId}/subscriptions`                                             | `Accept: vnd.subscription.v6+json`       | `periods`, `typeList`, `isLocked`                             | —                                                                                                                                     | `ug/r.c`  |
| `GET`    | `/accounts/{accountId}/subscriptions`                                             | `Accept: vnd.subscription.v6+json`       | `periods`                                                     | —                                                                                                                                     | `ug/r.d`  |
| `GET`    | `/accounts/{accountId}/subscriptions`                                             | `Accept: vnd.subscription.v6+json`       | `periods`, `typeList`, `noStatus`, `isLocked`                 | —                                                                                                                                     | `ug/r.e`  |
| `GET`    | `/accounts/{accountId}/subscriptions/{id}`                                        | `Accept: vnd.subscription.v6+json`       | `periods`                                                     | —                                                                                                                                     | `ug/r.b`  |
| `PATCH`  | `/accounts/{accountId}/subscriptions/{id}`                                        | `Content-Type: vnd.subscription.v6+json` | —                                                             | `SubscriptionAutoRenewal`                                                                                                             | `ug/r.h`  |
| `GET`    | `/accounts/{accountId}/subscriptions/{id}/statuses`                               | `Accept: vnd.subscription.v6+json`       | —                                                             | —                                                                                                                                     | `ug/r.a`  |
| `GET`    | `/accounts/{accountId}/subscriptions/{subscriptionId}/renewaloffers`              | `Accept: vnd.renewalOffer.v2+json`       | `platform`                                                    | —                                                                                                                                     | `ug/k.p`  |
| `POST`   | `/accounts/{accountId}/subscriptions/{subscriptionId}/trips`                      | `Content-Type: vnd.trip.v6+json`         | —                                                             | `ReleaseBikeRequest`                                                                                                                  | `ug/s.d`  |
| `POST`   | `/accounts/{accountId}/subscriptions/{subscriptionId}/via`                        | `Content-Type: vnd.subscription.v6+json` | —                                                             | `CreateVia`                                                                                                                           | `ug/r.g`  |
| `GET`    | `/accounts/{accountId}/transactions`                                              | `Accept: vnd.transaction.v1+json`        | `showRegulationId`                                            | —                                                                                                                                     | `qi/f.c`  |
| `GET`    | `/accounts/{accountId}/transactions/{transactionId}`                              | `Accept: vnd.transaction.v1+json`        | —                                                             | —                                                                                                                                     | `qi/f.e`  |
| `GET`    | `/accounts/{accountId}/transactions/{transactionId}/bill`                         | `Content-Type: vnd.transaction.v1+json`  | —                                                             | —                                                                                                                                     | `qi/f.a`  |
| `GET`    | `/accounts/{accountId}/trips`                                                     | `Accept: vnd.trip.v6+json`               | `status`                                                      | —                                                                                                                                     | `ug/s.a`  |
| `GET`    | `/accounts/{accountId}/trips/ongoing`                                             | `Accept: vnd.trip.v6+json`               | —                                                             | —                                                                                                                                     | `ug/s.e`  |
| `POST`   | `/accounts/{accountId}/trips/{tripId}/rate`                                       | `Content-Type: vnd.trip.v6+json`         | —                                                             | `Rate`                                                                                                                                | `ug/c.c`  |
| `GET`    | `/accounts/{accountId}/trips/{tripId}/route`                                      | `Content-Type: vnd.trip.v6+json`         | —                                                             | —                                                                                                                                     | `ug/s.b`  |
| `POST`   | `/accounts/{accountId}/trips/{tripId}/route`                                      | `Content-Type: vnd.trip.v6+json`         | —                                                             | `List<Point>`                                                                                                                         | `ug/s.c`  |
| `GET`    | `/accounts/{email}/id`                                                            | `Accept: json`                           | —                                                             | —                                                                                                                                     | `ug/a.d`  |
| `GET`    | `/assets/{documentId}`                                                            | `Accept: vnd.document.v3+json`           | —                                                             | —                                                                                                                                     | `qi/d.a`  |
| `POST`   | `/auth/access_tokens`                                                             | —                                        | —                                                             | `CreateAccessToken`                                                                                                                   | `ug/b.a`  |
| `POST`   | `/auth/environments/{environment}/client_tokens`                                  | —                                        | —                                                             | `CreateClientRefreshToken`                                                                                                            | `ug/b.b`  |
| `GET`    | `/badges/{badgeId}`                                                               | —                                        | —                                                             | —                                                                                                                                     | `ug/k.t`  |
| `GET`    | `/badges/{badgeId}/logo`                                                          | —                                        | —                                                             | —                                                                                                                                     | `ug/k.g`  |
| `GET`    | `/bikemodels`                                                                     | —                                        | `isValid`                                                     | —                                                                                                                                     | `ug/k.f`  |
| `GET`    | `/bikes`                                                                          | `Accept: vnd.bikes.v3+json`              | `number`                                                      | —                                                                                                                                     | `ug/c.a`  |
| `GET`    | `/bikes`                                                                          | `Accept: vnd.bikes.v3+json`              | `stationNumber`                                               | —                                                                                                                                     | `ug/c.b`  |
| `GET`    | `/campaigns/{id}`                                                                 | —                                        | —                                                             | —                                                                                                                                     | `ug/e.b`  |
| `GET`    | `/cgau`                                                                           | `Accept: vnd.cgau.v2+json`               | —                                                             | —                                                                                                                                     | `ug/k.n`  |
| `GET`    | `/cgau/{type}/valid`                                                              | `Accept: vnd.cgau.v2+json`               | —                                                             | —                                                                                                                                     | `ug/k.i`  |
| `GET`    | `/cgau/{type}/valid/file`                                                         | `Accept: vnd.cgau.v2+json`               | —                                                             | —                                                                                                                                     | `ug/k.k`  |
| `GET`    | `/cgau/{type}/versions/{version}/file`                                            | `Accept: vnd.cgau.v2+json`               | —                                                             | —                                                                                                                                     | `ug/k.d`  |
| `GET`    | `/contents`                                                                       | —                                        | `contentType`                                                 | —                                                                                                                                     | `qi/a.a`  |
| `GET`    | `/defect-type-groups`                                                             | `Accept: vnd.defect-type-group.v1+json`  | `locale`, `withDefectTypes`                                   | —                                                                                                                                     | `qi/b.a`  |
| `GET`    | `/events`                                                                         | —                                        | `page`, `size`                                                | —                                                                                                                                     | `ug/o.b`  |
| `GET`    | `/events/{eventId}`                                                               | —                                        | —                                                             | —                                                                                                                                     | `ug/o.a`  |
| `POST`   | `/faqs/search`                                                                    | —                                        | —                                                             | `FaqsCriterias`                                                                                                                       | `ug/i.a`  |
| `GET`    | `/gbfs/v3/station_information.json`                                               | —                                        | —                                                             | —                                                                                                                                     | `ug/j.a`  |
| `GET`    | `/gbfs/v3/station_status.json`                                                    | —                                        | —                                                             | —                                                                                                                                     | `ug/j.b`  |
| `GET`    | `/items/{itemId}/logo`                                                            | —                                        | —                                                             | —                                                                                                                                     | `ug/k.m`  |
| `GET`    | `/news/feed/{platform}`                                                           | `Accept: rss+xml`                        | —                                                             | —                                                                                                                                     | `qi/g.a`  |
| `GET`    | `/offerGroups`                                                                    | —                                        | `platform`                                                    | —                                                                                                                                     | `ug/k.l`  |
| `GET`    | `/offerGroups/{group}/offers`                                                     | `Accept: vnd.offer.v2+json`              | —                                                             | —                                                                                                                                     | `ug/k.o`  |
| `GET`    | `/offers`                                                                         | `Accept: vnd.offer.v2+json`              | —                                                             | —                                                                                                                                     | `ug/k.a`  |
| `GET`    | `/offers/{offerId}`                                                               | `Accept: vnd.offer.v2+json`              | —                                                             | —                                                                                                                                     | `ug/k.b`  |
| `POST`   | `/offers/{offerId}/badges/{badgeId}/packages`                                     | —                                        | —                                                             | `PackageOptions`                                                                                                                      | `ug/k.s`  |
| `POST`   | `/offers/{offerId}/packages`                                                      | —                                        | —                                                             | `PackageOptions`                                                                                                                      | `ug/k.e`  |
| `GET`    | `/offers/{offerId}/supplements`                                                   | —                                        | `isValid`                                                     | —                                                                                                                                     | `ug/k.j`  |
| `POST`   | `/offers/{offerId}/supplements/badges/{badgeId}/packages`                         | —                                        | —                                                             | `OfferSupplements`                                                                                                                    | `ug/k.v`  |
| `POST`   | `/offers/{offerId}/supplements/packages`                                          | —                                        | —                                                             | `OfferSupplements`                                                                                                                    | `ug/k.u`  |
| `GET`    | `/offers/{offerId}/supplements/{supplementId}/items`                              | —                                        | `isValid`                                                     | —                                                                                                                                     | `ug/k.h`  |
| `GET`    | `/options`                                                                        | —                                        | `offerId`, `optionType`, `isValid`                            | —                                                                                                                                     | `ug/k.q`  |
| `GET`    | `/parkings`                                                                       | —                                        | —                                                             | —                                                                                                                                     | `qi/h.a`  |
| `GET`    | `/parkings`                                                                       | —                                        | `number`                                                      | —                                                                                                                                     | `qi/h.b`  |
| `GET`    | `/proofs/{proofId}/content`                                                       | —                                        | —                                                             | —                                                                                                                                     | `ug/k.r`  |
| `GET`    | `/rewards/configurations`                                                         | `Accept: vnd.rewards.v5+json`            | —                                                             | —                                                                                                                                     | `qi/j.d`  |
| `GET`    | `/shops`                                                                          | —                                        | —                                                             | —                                                                                                                                     | `qi/k.a`  |
| `GET`    | `/sponsoring`                                                                     | —                                        | `platform`, `type`, `active`                                  | —                                                                                                                                     | `qi/l.a`  |
| `GET`    | `/stations`                                                                       | `Accept: vnd.station.v4+json`            | —                                                             | —                                                                                                                                     | `ug/p.a`  |
| `GET`    | `/stations/{number}`                                                              | `Accept: vnd.station.v4+json`            | —                                                             | —                                                                                                                                     | `ug/p.b`  |

L'app appelle aussi, hors de cette API : l'open data JCDecaux (`api.jcdecaux.com/vls/v3/stations?contract=&apiKey=`, `/vls/v3/stations/{id}`, `parking/v1/contracts/{contract}/parks`, avec le même client et donc `Taknv1`), le service d'itinéraires `compute-itineraries` (`i9/a`), Cargoroo (`auth/token/`, `operator/available-assets`) et la messagerie Salesforce du support.

---

© 2026 Yann Lombard, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr). Réutilisation libre en citant l'auteur, la licence et [la source](https://github.com/yannlombard/cyclocity-api-doc) ; ce que la licence couvre : [Licence](../README.md#licence).
