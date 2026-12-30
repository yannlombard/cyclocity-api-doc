[← Sommaire](../../README.md#sommaire)

# 6. Process (souscription, paiement, changement de badge)

Les opérations « transactionnelles » (souscrire, renouveler, enregistrer une CB, changer de badge, régulariser un paiement) passent par un moteur de **process** générique :

| Méth.    | Endpoint                                                                | Description                                                                                                                                 | Statut |
| -------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| `POST`   | `/accounts/{id}/processes[?returns=]` `{ "type", "parameters": {...} }` | Lancer un process ; `returns` répétable, demande une valeur calculée en retour ([§ 6.3](#63-selfcare--le-verdict-revient-dans-la-réponse-)) | ✅     |
| `PATCH`  | `/accounts/{id}/processes/{processId}`                                  | Confirmer / reprendre un process (`toResume`)                                                                                               | 🌐 📚  |
| `DELETE` | `/accounts/{id}/processes/{processId}`                                  | Annuler                                                                                                                                     | 📚     |

**Exemples :**

```bash
P="https://api.cyclocity.fr/contracts/lyon/accounts/$ACCOUNT_ID/processes"; V='application/vnd.processes.v2+json'
curl -s -X POST "$P" -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY" -H "Content-Type: $V" -d @process.json      # corps : voir § 6.1 (l'app iOS ajoute Accept: $V)
curl -s -X PATCH "$P/$EXECUTION_ID" -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY" -H "Content-Type: $V" -H "Accept: $V" -d '{}'  # confirmer / reprendre (toResume)
curl -s -X DELETE "$P/$EXECUTION_ID" -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY"                                                  # annuler (📚)
```

Headers : `Content-Type` et `Accept: application/vnd.processes.v2+json`. Query optionnelle `?returns=...` (Pikari0/VLSKit).

**Dans l'app Android 3.6.1** (📱, `ug/m`, `pg/q`, `Process$a`, `zg/m`, lus le 23/10/2026) :

- le `POST` ne porte que `Content-Type: application/vnd.processes.v2+json`, **sans `Accept`** ; `returns` ne part que pour `SELFCARE_RETURNED_BIKE` et `SELFCARE_TRIP_AMOUNT` (`?returns=incident_type`) et `SELFCARE_RESCIND_SUBSCRIPTION` (`?returns=subscription_condition_status`) ;
- son constructeur **écarte toute chaîne vide et toute valeur `null`** des `parameters`, mais garde les listes vides : `supplements` et `proofs` partent en `[]` ;
- `platform: "MOBILE"` est ajouté à tous les process sauf `REGISTER_PAYMENT_METHOD` et `CREATE_BIKE_DEFECT` (qui porte le sien) ; les paramètres « navigateur » ci-dessous accompagnent les souscriptions et `REGISTER_PAYMENT_METHOD` ;
- **souscription** (`SHORT_TERM_SUBSCRIPTION_V2`, `LONG_TERM_SUBSCRIPTION_V2`, `fl/a.h`) : `offerId`, `cgauVersion`, `optionIds`, `supplements`, `proofs`, `promocode`, `optInSystem`, `optInPartner`, `tacitResubscription` (le `renewal.isAuto` de l'offre), l'adresse du compte (`address`, `city`, `zipcode`), `badgeId` et `badgeType`, `startDate` s'il est choisi, `subscriptionId` pour un renouvellement, `nbTickets` (nombre nu) pour plusieurs tickets. **Aucun `orderCard`**, que le front web déclare pourtant obligatoire pour `LONG_TERM_SUBSCRIPTION_V2` ;
- **`REGISTER_PAYMENT_METHOD`** (`pg/q.i`) : `amount: 0`, `orphan` (vrai pour une carte changée hors de tout achat, `isEditCB`), `checkoutId`, et les paramètres « navigateur ». ✅ live le 24/10/2026 : après une saisie de carte, `inError: false`, `results: {}` (~4 s), et `GET .../payment` rend la nouvelle carte. Sur un checkout **annulé** (aucune carte saisie), la réponse est `200` avec `inError: true` et `error: { "type": "FUNCTIONAL", "message": "404:pay.exception.checkout.payment-infos.not.found:Payment Infos cannot be found for given checkout ID", "complement": "[PayException] Transition : State(name=accountInfoGot) -> State(name=paymentInfoGot) executing : GetCheckoutInfosAction" }` ; la carte enregistrée reste inchangée. Sur une carte **refusée** par la page Worldline (relevé du 28/10/2026, numéro fictif : « Le paiement est refusé », motif « Système d'authentification temporairement indisponible… » — un 3-DS impossible, pas un refus de la banque, qui reste à relever —, boutons « Réessayer » et « Annuler », sans « Continuer » ; « Annuler » revient directement sur `returnUrl`), la réponse est `200` avec `inError: true` et `error: { "type": "FUNCTIONAL", "code": "throwExceptionAction.general.exception", "complement": "[ActionException] Transition : State(name=paymentInfoGot) -> State(name=ExceptionThrown) executing : ThrowExceptionAction" }`, sans `message` ; la carte enregistrée reste inchangée.
- **`CHANGE_BADGE`** (`fl/a.h`, `ChangeBadgeActivity`) : les paramètres d'une souscription (ci-dessus, adresse du compte comprise) avec le support choisi (`badgeId`, `badgeType`) et l'abonnement visé (`subscriptionId`) ; `processOrigin: "Selfcare"` en plus quand l'écran s'ouvre depuis l'aide de l'app (« Je souhaite déclarer le vol ou la perte de ma carte », `EXTRA_COME_FROM_SELFCARE`). Le prix n'est pas devisé : c'est le `amountReedit` du badge (Carte Vélo'v `OWNER` 5 €, cartes partenaires `EXTERNAL` gratuites), débité sur la carte enregistrée s'il dépasse zéro. Les supports proposés sont les badges de l'offre valides le jour même, le support actuel compris (`fq/p.r2`, `Badge.f`). Une carte partenaire choisie laisse l'abonnement en `BADGE_WAITING_ASSOCIATION` jusqu'à son passage à une borne ([§ 5.4](offres.md)). Non exercé.

**Types de process** (énumération du front web) et **paramètres obligatoires** déclarés :

| `type`                                                                                                                                                                                                                             | Paramètres obligatoires (front)                                                                                                                                                                           | Usage                                                                                                                     |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `SHORT_TERM_SUBSCRIPTION_V2`                                                                                                                                                                                                       | _(aucun contrôle côté front)_                                                                                                                                                                             | Achat d'un ticket / pass ([§ 6.1](#61-achat-dun-ticket-st--flow-complet-observé))                                         |
| `LONG_TERM_SUBSCRIPTION_V2`                                                                                                                                                                                                        | `badgeId`, `cgauVersion`, `orderCard`, `offerId`, `platform`, `subscriptionId`                                                                                                                            | Abonnement annuel                                                                                                         |
| `MANUAL_RESUBSCRIPTION_V2`                                                                                                                                                                                                         | `offerId`, `badgeId`, `cgauVersion`, `subscriptionId`, `platform`                                                                                                                                         | Réabonnement manuel                                                                                                       |
| `CHANGE_BADGE`                                                                                                                                                                                                                     | `offerId`, `badgeId`, `badgeType`, `subscriptionId`                                                                                                                                                       | Changer le support d'un abonnement                                                                                        |
| `REGISTER_CB` / `REGISTER_ADP` / `REGISTER_PAYMENT_METHOD`                                                                                                                                                                         | ADP : `billingTitle`, `billingLastName`, `billingFirstName`, `billingCountryCode`, `billingZipCode`, `billingCity`, `billingStreet`, `iban` ; `REGISTER_PAYMENT_METHOD` : `checkoutId`, `remoteAddressIp` | Enregistrer un moyen de paiement                                                                                          |
| `ADP_SUBSCRIPTION`                                                                                                                                                                                                                 | -                                                                                                                                                                                                         | Souscription par prélèvement                                                                                              |
| `INVOICE_TRANSACTION`                                                                                                                                                                                                              | `transactionId`, `creditMotif`, `amount`, `subscriptionId`                                                                                                                                                | Régularisation / geste commercial                                                                                         |
| `BATTERY_SUBSCRIPTION`                                                                                                                                                                                                             | -                                                                                                                                                                                                         | Batterie amovible e-Vélo'v                                                                                                |
| `VLD_SUBSCRIPTION` / `VLD_RESUBSCRIPTION`                                                                                                                                                                                          | `offerId`, `cgauVersion`, `subscriptionId`, `platform`                                                                                                                                                    | Location longue durée                                                                                                     |
| `PARKING_SUBSCRIPTION` / `PARKING_RESUBSCRIPTION`                                                                                                                                                                                  | `offerId`, `startDate`, `cgauVersion`                                                                                                                                                                     | Parkings                                                                                                                  |
| `CREATE_BIKE_DEFECT`                                                                                                                                                                                                               | `bikeDefectTypeId`, `bikeNumber`, `bikeDefectDomain`, `bikeDefectUserType`, `accountId`, `platform` ([§ 6.4](#64-signaler-un-défaut-de-vélo--create_bike_defect-))                                        | Signaler un défaut de vélo, avec ou sans demande de retrait                                                               |
| `ACCOUNT_UNSUBSCRIBE`, `STATION_SUBSCRIPTION`, `CREATE_CAB`, `CREATE_SALESFORCE_CASE`, `SELFCARE_RETURNED_BIKE`, `SELFCARE_TRIP_AMOUNT`, `SELFCARE_RESCIND_SUBSCRIPTION`, `REDEFINE_ACCOUNT_EMAIL`, `CREATE_SPONSORSHIP_PROMOCODE` | (app mobile, VLSKit 🧩)                                                                                                                                                                                   | Suppression de compte, signalement de défaut / vélo abandonné, selfcare (contestation de trajet, résiliation), parrainage |

Paramètres « navigateur » ajoutés systématiquement (3-DS) : `browserColorDepth`, `browserJavaEnabled`, `browserScreenHeight`, `browserScreenWidth`, `browserTimeZone` (offset en minutes, `-60` pour UTC+1), plus `remoteAddressIp` côté web. Les identifiants sont **sérialisés avec préfixe de type** ([§ 4.4](../conventions.md#44-paramètres--typés--des-process)).

Réponse commune : `{ "executionId": 519000000, "type": "...", "inError": false, "toResume": false, "startTime": "2026-03-01T10:13:29.755+00:00", "endTime": "...", "results": {} }`. Vérifier `inError: false` ; `toResume: true` signifie qu'un `PATCH .../processes/{executionId}` est attendu (ex. retour de 3-DS).

## 6.1 Achat d'un ticket (ST) : flow complet observé

Contexte : offre 75171 « Vélo'v 1 trajet » (1,80 €), badge 22 « Ticket », CB déjà enregistrée.

```mermaid
sequenceDiagram
    autonumber
    participant App as App mobile
    participant API as api.cyclocity.fr
    Note over App,API: Pré-requis (chargés à l'ouverture de l'écran)
    App->>API: GET /cgau/VLS/valid, renvoie cgauVersion « 003.002 »
    App->>API: GET /accounts/{id}/offers, /offers/75171, /payment, /subscriptions?periods=...
    Note over App,API: Étape 1 (devis, aucun débit)
    App->>API: POST /offers/75171/supplements/badges/22/packages { paymentMethod, birthDate, subscriptionStart? }
    API-->>App: 200 { initialPrice 180, finalPrice 180, subscriptionEndDate, itemSales[] }
    Note over App,API: Étape 2 (process, débit sur la CB enregistrée)
    App->>API: POST /accounts/{id}/processes { type: SHORT_TERM_SUBSCRIPTION_V2, parameters { offerId, badgeId, startDate, cgauVersion, ... } }
    API-->>App: 200 { executionId, inError: false, toResume: false } (~3 s)
    App->>API: GET /subscriptions?isLocked=0&periods=CURRENT&type=ST
    API-->>App: 200 [ nouvel abonnement, statuses: [BADGE_WAITING_ASSOCIATION] ]
    App->>API: GET /transactions
    API-->>App: 200 [ SUBSCRIPTION 180 c PAID ]
```

**Pré-requis chargés par l'app** : `GET /accounts/{id}`, `/cgau`, `/cgau/VLS/valid` (-> `cgauVersion` `003.002`), `/accounts/{id}/offers`, `/offers/75171/supplements?isValid=true`, `/subscriptions?periods=PAST,CURRENT,FUTURE`, `/payment`, `/offers/75171/`.

**Étape 1, devis (`packages`)** : l'app le rappelle à chaque changement de date de début (jusqu'à 5 fois en capture) :

```http
POST /contracts/lyon/offers/75171/supplements/badges/22/packages
Content-Type: application/json
Authorization: Taknv1 ...
Identity: ...

{ "paymentMethod": "CB", "birthDate": "1984-09-12T00:00:00", "supplements": [], "subscriptionStart": "2026-03-01T10:12:00", "promocode": "..." }
```

(`subscriptionStart` et `promocode` optionnels ; le web envoie `birthDate` sans heure.)

```json
{
  "offerId": 75171,
  "subtypeKiwiId": 15,
  "initialPrice": 180,
  "reductionAmount": 0,
  "finalPrice": 180,
  "optionOnlinePrice": 0,
  "optionShopPrice": 0,
  "subscriptionEndDate": "2026-03-02T10:12:49.7123924",
  "isBlocking": false,
  "paymentMethods": ["CB"],
  "deferreds": [],
  "deferredsShop": [],
  "sight": {
    "initialPrice": 180,
    "reductionAmount": 0,
    "finalPrice": 180,
    "optionOnlinePrice": 0,
    "optionShopPrice": 0,
    "items": []
  },
  "supplements": [],
  "itemSales": [
    {
      "amount": 180,
      "nature": "SUBSCRIPTION",
      "date": "2026-03-01T10:12:49.711237417",
      "direction": "DEBIT"
    }
  ]
}
```

> Cet appel **ne débite pas** : c'est un calcul de prix (le même appel sur l'offre annuelle 1101252 renvoie `9900` sans effet). Le débit intervient à l'étape 2.

**Étape 2, process `SHORT_TERM_SUBSCRIPTION_V2`** :

```http
POST /contracts/lyon/accounts/{id}/processes
Content-Type: application/vnd.processes.v2+json
Accept: application/vnd.processes.v2+json

{
  "type": "SHORT_TERM_SUBSCRIPTION_V2",
  "parameters": {
    "platform": "MOBILE",
    "badgeType": "EXTERNAL",
    "badgeId": "<[Format : java.lang.Long]>22",
    "offerId": "<[Format : java.lang.Long]>75171",
    "startDate": "<[Format : java.util.Date]>1772562420000",
    "cgauVersion": "003.002",
    "supplements": [], "optionIds": [],
    "optInPartner": false, "optInSystem": false,
    "browserJavaEnabled": true, "browserTimeZone": -60, "browserColorDepth": 32,
    "browserScreenWidth": 390, "browserScreenHeight": 844
  }
}
```

**Plusieurs tickets d'un coup** (lu dans l'APK Android 3.3.10, jamais exercé en capture) : l'écran d'offre propose un sélecteur de quantité pour une offre `ST` dont `nbTickets > 1` (de 1 à `nbTickets`, 5 pour « 1 trajet » et « 24 heures »). La quantité part dans le process en **nombre nu**, sans format typé : `"nbTickets": 3`, et l'app ne l'envoie que si l'abonné a touché au sélecteur. Le devis `packages` reste celui d'un ticket : l'app calcule elle-même le total, `finalPrice + (nbTickets - 1) × initialPrice` — une réduction ne vaut qu'une fois.

-> `200 { "executionId": 519000000, "type": "SHORT_TERM_SUBSCRIPTION_V2", "inError": false, "toResume": false, ... }` (~3 s). Ensuite :

- `GET /subscriptions?isLocked=0&periods=CURRENT&type=ST` renvoie le nouvel abonnement (`statuses: [BADGE_WAITING_ASSOCIATION]`, `platform: MOBILE`) ;
- `GET /transactions` contient une transaction `SUBSCRIPTION` de 180 c `PAID` (`paymentRef`, `pankey`), débitée sur la CB enregistrée sans 3-DS.

## 6.2 Abonnement annuel (LT) : observé partiellement

Parcours web/mobile : `GET /offerGroups/603560/offers` + `/accounts/{id}/offerGroups/603560/offers` (éligibilité) -> choix d'un badge (`GET /badges/{id}/logo` pour 40/41/43/44/94077/1009355) -> `POST /offers/1101252/supplements/badges/{badgeId}/packages` (devis 9 900 c) -> si le moyen de paiement doit être (ré)enregistré : `POST /pay/checkout` -> page Worldline -> retour -> process `REGISTER_PAYMENT_METHOD` (`checkoutId`) -> process `LONG_TERM_SUBSCRIPTION_V2` (`badgeId`, `orderCard` (commander une carte Vélo'v ?), `offerId`, `cgauVersion`, `platform`, `subscriptionId` (renouvellement)). Les offres jeunes/solidaires demandent un justificatif (`proofs`, `POST /accounts/{id}/documents`, alerte `PROOF_WAITING`).

**Étapes du site** (bundle relu et parcours suivi connecté le 28/10/2026, sans achat). Après « Support », le site ajoute ou retire des étapes selon l'offre et le badge choisis :

| Étape                  | Quand elle apparaît                                                           | Ce qu'elle ajoute au process ou appelle                                                                                                                           |
| ---------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Formule                | toujours                                                                      | —                                                                                                                                                                 |
| Support                | offres `LT` et `PARKING`                                                      | `badgeId`, `badgeType` ; logos par `GET /badges/{id}/logo`                                                                                                        |
| Commander la carte ?   | badge `EXTERNAL` avec `canBeOrdered: true`                                    | « oui » : `orderCard: true`, puis justificatifs du badge (`proofIds`) et adresse ; « non » : `orderCard: false`, puis justificatifs de l'offre et numéro de carte |
| Numéro, nom, naissance | réponse « non » ci-dessus, ou offre `PARKING` avec une Carte Vélo'v (`OWNER`) | contrôle `GET /cards/search` ([§ 5.4](offres.md)), puis `semitanBadgeId`, `semitanFirstname`, `semitanLastname`, `semitanBirthdate`                               |
| Numéro seul            | offre `PARKING`, badge ni commandable, ni `OWNER`, ni `NO_BADGE`              | `badgeDisplayRef`                                                                                                                                                 |
| Adresse de livraison   | badge `OWNER` (Carte Vélo'v, 44)                                              | adresse pré-remplie depuis le profil, enregistrée dans le profil si elle change (requête non relevée)                                                             |
| Justificatifs          | `offer.proofs` non vide après filtre d'âge ([§ 5.1](contrat.md))              | `POST /accounts/{id}/documents` au choix du fichier, puis `proofs: [{ type, documentId }]`                                                                        |
| Paiement               | toujours                                                                      | code promo, carte enregistrée ou « Nouvelle carte » (`/pay/checkout`), puis le process                                                                            |

**À Lyon, aucune étape de numéro ne s'affiche** : `GET /offers` (28/10/2026) ne contient aucun badge `canBeOrdered: true` ni aucune offre `PARKING`. Choisir la carte TCL, OùRA!, parking ou Citiz n'envoie que `badgeId` et `badgeType: EXTERNAL` ; la carte s'associe ensuite à une borne ([§ 5.4](offres.md)). Seule la Carte Vélo'v ajoute l'adresse. Observé sur les offres 161 (Formule, Support, Justificatif, Paiement) et 172 (Formule, Support, Adresse, Paiement) : sur un compte qui a déjà accepté les CGU, « Valider » est actif d'emblée et achète.

**Justificatifs** : la ligne de chaque pièce a un bouton « Télécharger » (`accept="application/pdf,image/*"`, un fichier). Le fichier part tout de suite en `POST /accounts/{id}/documents` ; le retirer appelle `DELETE` avec son `documentId`. À la validation de l'étape, le process reçoit `proofs: [{ "type": <typeReference>, "documentId": "<[Format:java.util.UUID]>…" }]` (préfixe du [§ 4.4](../conventions.md#44-paramètres--typés--des-process)), et le compte affiche ensuite l'alerte `PROOF_WAITING`. Après l'achat, un justificatif peut aussi partir en pièce jointe de « J'ai besoin d'aide » (`POST /accounts/{id}/mail`, [§ 5.3](compte.md)).

## 6.3 Selfcare : le verdict revient dans la réponse (📱)

Les parcours « Besoin d'aide » ([§ 7.4](../app-officielle.md#74-onglet-profil--abonnements--paiements---besoin-daide-)) passent par cette même route, avec une particularité : **le paramètre de requête `returns` demande au serveur de calculer une valeur et de la rendre dans `results`**. C'est ainsi que la contestation du montant d'un trajet obtient une décision immédiate, sans second appel.

Le type de process et le `returns` sont choisis à partir du dossier construit par l'écran (classe `vk/d$a`, méthode `n()`) :

| Dossier construit par l'app                             | `type`                          | `returns`                       |
| ------------------------------------------------------- | ------------------------------- | ------------------------------- |
| `AmountDisagree` avec `status != SOLVED` (contestation) | `SELFCARE_TRIP_AMOUNT`          | `incident_type`                 |
| `AmountDisagree` avec `status == SOLVED` (acceptation)  | `CREATE_SALESFORCE_CASE`        | _(aucun)_                       |
| `ReturnedBike` (« j'ai déjà rendu mon vélo »)           | `SELFCARE_RETURNED_BIKE`        | `incident_type`                 |
| `SubscriptionTerminate` (résiliation)                   | `SELFCARE_RESCIND_SUBSCRIPTION` | `subscription_condition_status` |
| tous les autres                                         | `CREATE_SALESFORCE_CASE`        | _(aucun)_                       |

**Contestation du montant d'un trajet** — l'utilisateur corrige sa station d'arrivée et/ou son heure de fin, puis :

```http
POST /contracts/lyon/accounts/{accountId}/processes?returns=incident_type
Content-Type: application/vnd.processes.v2+json
Authorization: Taknv1 {clientToken}
Identity: {accessToken}
```

```json
{
  "type": "SELFCARE_TRIP_AMOUNT",
  "parameters": {
    "tripId": "<[Format : java.util.UUID]>00000000-0000-0000-0000-000000000000",
    "subscriptionId": "<[Format : java.util.UUID]>00000000-0000-0000-0000-000000000000",
    "saleId": "<[Format : java.util.UUID]>00000000-0000-0000-0000-000000000000",
    "stationId": "2002",
    "endDate": "<[Format : java.util.Date]>1772562420000",
    "origin": "WEBFORM_APPLI",
    "platform": "MOBILE"
  }
}
```

`parameters` est une **map plate** sérialisée par Jackson, pas un objet typé par process ; les valeurs non scalaires portent les préfixes du [§ 4.4](../conventions.md#44-paramètres--typés--des-process). `tripId`, `subscriptionId`, `saleId` et `origin` partent toujours ; `stationId` (numéro de station d'arrivée, en chaîne) et `endDate` (epoch ms) seulement si l'utilisateur les a saisis ; `platform: MOBILE` est ajouté par le dépôt. Le `saleId` vient de `GET /sales?infoType=TRIP` ([§ 5.7](paiement.md)), c'est-à-dire de l'écran qui liste les trajets contestables.

La réponse est un `ProcessResult` ordinaire, **le verdict dans `results`** :

```json
{
  "executionId": 519000000,
  "type": "SELFCARE_TRIP_AMOUNT",
  "inError": false,
  "toResume": false,
  "startTime": "...",
  "endTime": "...",
  "results": { "incident_type": "PAID_AND_NO_INCIDENT" },
  "error": null
}
```

`error` (quand `inError: true`) porte `{ type, code, message, complement }` : certaines erreurs n'ont qu'un `message` (statut et code métier en tête), d'autres un `code` sans `message` (carte refusée sur `REGISTER_PAYMENT_METHOD`, relevé du 28/10/2026). L'app lit `results.incident_type` en clair — sans préfixe de format — et n'émet aucun appel supplémentaire : l'écran de résultat est rendu localement.

**Les dix valeurs d'`incident_type`** : `TECHNICAL_INCIDENT`, `POORLY_HANGED_BIKE`, `NO_INCIDENT`, puis les six combinaisons `NOT_PAID_AND_*` / `PAID_AND_*` (`TECHNICAL_INCIDENT`, `POORLY_HANGED_BIKE`, `NO_INCIDENT`), et `NO_COMMERCIAL_GESTURE`. Ce sont elles qui commandent les huit textes de décision du [§ 7.4](../app-officielle.md#74-onglet-profil--abonnements--paiements---besoin-daide-) : annulation ou remboursement immédiat sur incident technique, geste commercial « à titre exceptionnel » la première fois, montant maintenu ensuite.

**Acceptation du montant** (l'utilisateur renonce, depuis l'écran de détail) : même route, **sans** `returns`, avec `type: CREATE_SALESFORCE_CASE` et les cinq champs de qualification en plus dans `parameters` — `status: SOLVED`, `qualification: TRIP`, `subtype: FACTURATION`, `resolution: TRIP_BILLING_NO_ANOMALIES`, `subject: INCORRECT_TRIP_AMOUNT` (noter `subtype` en minuscules dans le corps, là où le modèle l'appelle `subType`).

Le parcours « j'ai déjà rendu mon vélo » suit le même schéma, avec son propre jeu de valeurs : `TECHNICAL_INCIDENT`, `POORLY_HANGED_BIKE`, `NO_INCIDENT`, `TOO_MANY_SELFCARE_RETURNED_BIKE_CALLS` — ce dernier étant le plafond `max.selfcare.returned.bike.per.account` ([§ 9](../configuration-lyon.md)), qui vaut **1** sur Lyon.

Deux réserves sur cette section : elle est **lue dans le binaire Android 3.3.10, jamais exercée** — aucune de nos sessions ne contient un `POST /processes` de selfcare — et l'app ne déclare **aucun en-tête `Accept`** sur cette route, seulement le `Content-Type`.

## 6.4 Signaler un défaut de vélo : `CREATE_BIKE_DEFECT` (📱)

C'est l'écran « Pourquoi déconseillez-vous ce vélo ? » de l'app Android, ouvert par « Je déconseille ce vélo » en fin de trajet ([§ 5.6](trajets.md)). En 3.6.1 : deux listes, le groupe puis le motif (`GET /defect-type-groups`, [§ 5.1](contrat.md) ; le groupe « Assistance électrique », `isElectrical`, n'est proposé que sur un vélo électrique), un champ « Commentaires » — Valider reste grisé tant qu'il est vide pour un motif `isCommentMandatory` — et un interrupteur « Ne plus proposer ce vélo aux utilisateurs ». La 3.3.10 montrait une grille d'icônes des motifs de `GET /defect-types`. « Valider » lance ce process ; la notation ne part qu'après son succès, avec le `rating` du motif.

```http
POST /contracts/lyon/accounts/{accountId}/processes
Content-Type: application/vnd.processes.v2+json
Authorization: Taknv1 {clientToken}
Identity: {accessToken}
```

```json
{
  "type": "CREATE_BIKE_DEFECT",
  "parameters": {
    "bikeDefectTypeId": "<[Format : java.util.UUID]>00000000-0000-0000-0000-000000000000",
    "bikeNumber": "<[Format : java.lang.Long]>20449",
    "bikeDefectDomain": "BIKE",
    "bikeDefectIsClosed": false,
    "bikeDefectComment": "Frein arrière qui frotte",
    "bikeDefectUserType": "CUSTOMER",
    "accountId": "<[Format : java.util.UUID]>00000000-0000-0000-0000-000000000000",
    "bikeDefectDeclaredBlocked": true,
    "platform": "MOBILE",
    "contract": "lyon"
  }
}
```

| Paramètre                   | Valeur                                                                                                                                                                                                                        |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bikeDefectTypeId`          | `id` (UUID) du **motif** choisi dans `GET /defect-type-groups` (3.6.1 ; en 3.3.10, du type de `GET /defect-types`), préfixé                                                                                                   |
| `bikeNumber`                | **numéro** du vélo, préfixé `java.lang.Long`                                                                                                                                                                                  |
| `bikeDefectDomain`          | `BIKE`, constant ici                                                                                                                                                                                                          |
| `bikeDefectIsClosed`        | `false`, constant : le signalement s'ouvre                                                                                                                                                                                    |
| `bikeDefectComment`         | le texte libre, tel que saisi ; **absent** quand il est vide (le constructeur écarte les chaînes vides, [§ 6](#6-process-souscription-paiement-changement-de-badge))                                                          |
| `bikeDefectUserType`        | `CUSTOMER`                                                                                                                                                                                                                    |
| `accountId`                 | l'UUID du compte, préfixé — en plus de celui du chemin                                                                                                                                                                        |
| `bikeDefectDeclaredBlocked` | l'interrupteur « Ne plus proposer ce vélo aux utilisateurs »                                                                                                                                                                  |
| `platform`                  | `MOBILE`                                                                                                                                                                                                                      |
| `contract`                  | `lyon`, ajouté par le dépôt                                                                                                                                                                                                   |
| `processOrigin`             | `Selfcare`, **seulement** quand le signalement part de « Besoin d'aide » (« Signaler un vélo défectueux », [§ 7.4](../app-officielle.md#74-onglet-profil--abonnements--paiements---besoin-daide-)) et non de la fin de trajet |

Le corps ne contient **aucun identifiant de trajet** : le défaut est rattaché au vélo et au compte, pas au trajet. Pas de `returns`, pas d'`Accept` déclaré. La réponse est un `ProcessResult` ordinaire ([§ 6](#6-process-souscription-paiement-changement-de-badge)) dont l'app ne lit que le succès ; aucun résultat n'est affiché.

Même réserve que [§ 6.3](#63-selfcare--le-verdict-revient-dans-la-réponse-) : lu dans le binaire Android 3.3.10 (`fm/a` pour les paramètres, `Process$a` pour leurs clés, `og/q` pour le type et la route), relu identique dans la 3.6.1 le 23/10/2026 (`zl/a`, `pg/q`), **jamais exercé** en capture.

**Les motifs de Lyon** (`GET /defect-type-groups?locale=fr&withDefectTypes=true`, relevé le 23/10/2026 avec le client token de l'app Android, 9 groupes et 26 motifs). Le `rating` est celui que porte ensuite `/rate` ([§ 5.6](trajets.md)) ; ✍ = commentaire obligatoire :

| Groupe                   | Motifs (`rating`)                                                               |
| ------------------------ | ------------------------------------------------------------------------------- |
| 1. Assistance électrique | Autre (60 ✍), Ne démarre pas (30), Se coupe (30) — vélos électriques seulement |
| 2. Frein                 | Autre (60 ✍), Bruit (60), Freine mal (30), Freine pas (30), Freine sec (60)    |
| 3. Feu                   | Ne fonctionne pas (60)                                                          |
| 4. Roue                  | A plat (30), A-coup (60), Autre (60 ✍)                                         |
| 5. Selle                 | Réglage impossible (60), Tourne (60 ✍)                                         |
| 6. Sonnette              | Manquante (60), Ne sonne pas (60)                                               |
| 7. Bruit                 | Autre (60 ✍), Frein (60)                                                       |
| 8. Passage des vitesses  | Autre (60 ✍), Bloqué (60), Qui saute (60)                                      |
| 9. Autre problème        | Autre (60 ✍), Garde boue (60), Guidon (60), Pédale (60), Verrou (60 ✍)        |

Les motifs n'ont ni `code` ni `order` dans cette réponse : l'ordre des groupes est celui du numéro de leur `label`, celui des motifs celui de la réponse. Un appel réel ouvre un signalement chez l'opérateur, et `bikeDefectDeclaredBlocked: true` peut retirer un vélo du service : ne pas l'essayer sur un vélo en bon état.

## 6.5 Supprimer le compte : `ACCOUNT_UNSUBSCRIBE` (📱)

« Supprimer le compte » dans « Mon compte » de l'app Android, et « Supprimer son compte » dans son selfcare ([§ 7.4](../app-officielle.md#74-onglet-profil--abonnements--paiements---besoin-daide-)). La suppression est en **libre-service** : aucun passage par le service client, sauf si l'opérateur refuse.

```http
POST /contracts/lyon/accounts/{accountId}/processes
Content-Type: application/vnd.processes.v2+json
Authorization: Taknv1 {clientToken}
Identity: {accessToken}
```

```json
{
  "type": "ACCOUNT_UNSUBSCRIBE",
  "parameters": {
    "platform": "MOBILE"
  }
}
```

| Paramètre       | Valeur                                                                                                |
| --------------- | ----------------------------------------------------------------------------------------------------- |
| `platform`      | `MOBILE`, ajouté par le dépôt (`pg/q.f`)                                                              |
| `processOrigin` | `Selfcare`, **seulement** depuis le selfcare (`aj/f`, `Process$a.P()`) ; absent depuis « Mon compte » |

Lu dans l'APK 3.6.1 le 29/10/2026 (`aj/f`, `pg/q.f`, `AccountFragment.Q8`, `selfcare/unsubscribe/SelfCareUnsubscribeFragment`). Pas de `returns`, pas d'`Accept`. L'app ne lit de la réponse (`ProcessResult`, [§ 6](#6-process-souscription-paiement-changement-de-badge)) que `inError` : vrai, elle lève `AccountsException.NotUnsubscribed` et affiche « Nous n'avons pas pu vous désinscrire. Il semble qu'il vous reste des paiements engagés ou des équipements en cours de location », avec un renvoi au service client « pour les clôtures pour raisons exceptionnelles ». Faux, elle déconnecte et revient à l'accueil.

Avant l'appel, une seule confirmation oui / non : « Voulez-vous vraiment vous désinscrire, clôturer vos abonnements et supprimer toutes vos informations de nos systèmes ? », avec en rouge « la procédure est définitive. Elle clôture vos services et éventuelles réclamations en cours ».

✅ **Exercé le 29/10/2026** depuis Lové, avec ces paramètres, sur six comptes jetables : `200` en 1,2 à 1,6 s, `inError: false`, puis un email « Confirmation de la désinscription utilisateur - Vélov » : « vos données personnelles ont été purgées, tous vos abonnements sont clôturés, et votre compte est supprimé ». La forme de l'`error` d'un refus reste inconnue (aucun compte n'avait de paiement dû ni de vélo en location).

**Savoir après coup si le compte existe encore** — quand la réponse au process s'est perdue. Relevé le 30/10/2026 sur un compte jetable, avec l'access token encore valable :

| Requête                                                                                                             | Compte supprimé                                | Session Keycloak fermée, compte présent |
| ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | --------------------------------------- |
| `GET /contracts/lyon/accounts/{accountId}` ([§ 5.3](compte.md))                                                     | `403`, page HTML sans `code`                   | `200`                                   |
| refresh (`grant_type=refresh_token`, [§ 3.2](../authentification.md#32-utilisateur--keycloak-openid-connect--pkce)) | `400 invalid_grant` « Session not active »     | idem                                    |
| `GET …/protocol/openid-connect/userinfo`                                                                            | `401 invalid_token` « user_session_not_found » | idem                                    |
| `GET /realms/vls-default/account`                                                                                   | `401`                                          | idem                                    |

Seule la lecture du compte tranche : l'API lit le jeton sans consulter la session Keycloak, que la suppression efface comme une déconnexion. Un access token expiré donne le même `403` ([§ 4.2](../conventions.md#42-erreurs-et-dépannage)) : ne relire qu'avec un jeton encore valable.
