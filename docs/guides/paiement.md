[← Sommaire](../../README.md#sommaire)

# 5.7 Paiement, solde, transactions

| Méth.  | Endpoint                                                                      | Auth | Description                                                                                                                                                                                                                                                                                                | Statut          |
| ------ | ----------------------------------------------------------------------------- | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| `GET`  | `/accounts/{id}/payment`                                                      | C+I  | Moyen de paiement enregistré                                                                                                                                                                                                                                                                               | ✅              |
| `GET`  | `/accounts/{id}/payment/mandate`                                              | C+I  | Mandat SEPA (PDF). `404` de routage au relevé du 30/12/2026                                                                                                                                                                                                                                                | 🌐              |
| `GET`  | `/accounts/{id}/balance`                                                      | C+I  | Solde (`due`, `dueToControl`, `credit`, en centimes)                                                                                                                                                                                                                                                       | ✅              |
| `GET`  | `/accounts/{id}/transactions[?showRegulationId=true]`                         | C+I  | Transactions (prélèvements CB)                                                                                                                                                                                                                                                                             | ✅              |
| `GET`  | `/accounts/{id}/transactions/{txId}`                                          | C+I  | Détail + lignes `sales`                                                                                                                                                                                                                                                                                    | ✅              |
| `GET`  | `/accounts/{id}/transactions/{txId}/bill`                                     | C+I  | Facture PDF. L'app Android (`@Streaming`) et le site (réponse lue en `blob`) l'appellent avec **`Content-Type: application/vnd.transaction.v1+json` et sans `Accept` versionné** ; `Accept: application/pdf` répond `406`. Jamais capturée. Le reçu d'abonnement passe par `POST .../periods/{id}/reports` | ⚠️ live / 📱 🌐 |
| `GET`  | `/accounts/{id}/sales[?infoType=&natures=&saleDateAfter=&status=&direction=]` | C+I  | Lignes de vente (`vnd.sale.v1`) ; avec `infoType=TRIP`, chaque ligne embarque le **trajet facturé** ; alimente les trois écrans « Besoin d'aide » (ci-dessous)                                                                                                                                             | ✅ live         |
| `GET`  | `/accounts/{id}/subscriptions/{kiwiId}/balance`                               | C+I  | Solde par abonnement                                                                                                                                                                                                                                                                                       | 📚              |
| `POST` | `/accounts/{id}/pay/checkout`                                                 | C+I  | Ouvre une **page de paiement hébergée Worldline** (enregistrement/changement de CB, 3-DS)                                                                                                                                                                                                                  | ✅              |
| `POST` | `/accounts/{id}/pay/payment-infos/register`                                   | C+I  | Enregistrement des infos de paiement                                                                                                                                                                                                                                                                       | 🌐              |

**Exemples :**

```bash
A="https://api.cyclocity.fr/contracts/lyon/accounts/$ACCOUNT_ID"
curl -s "$A/payment" -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY" -H 'Accept: application/vnd.payment.v3+json'
curl -s "$A/balance" -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY" -H 'Accept: application/vnd.balance.v1+json'
curl -s "$A/transactions" -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY" -H 'Accept: application/vnd.transaction.v1+json' | jq '.[] | {createdAt, nature, amount, status}'
curl -s "$A/transactions/$TX_ID" -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY" -H 'Accept: application/vnd.transaction.v1+json' | jq .sales
curl -s "$A/sales?direction=DEBIT&infoType=TRIP&natures=CONSUMPTION&status=PAID" -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY" -H 'Content-Type: application/vnd.sale.v1+json' \
  | jq '.[] | .saleAdditionnalInfo.additionalInfos | {startDateTime, startStationName, endStationName, duration, price}'     # trajets facturés
curl -s "$A/sales?infoType=PERIOD&natures=SUBSCRIPTION&status=PAID" -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY" -H 'Content-Type: application/vnd.sale.v1+json' \
  | jq '.[] | {date, amount, periodId: .saleAdditionnalInfo.additionalInfos.periodId}'                                      # périodes payées
curl -s "$A/transactions/$TX_ID/bill" -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY" -H 'Accept: application/pdf' -H 'Accept-Language: fr' -o facture.pdf
curl -s -X POST "$A/pay/checkout" -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY" -H 'Content-Type: application/vnd.pay.v1+json' \
  -d '{"returnUrl":"https://velov.grandlyon.com/","paymentMethods":["CB"]}'     # -> { id, redirectUrl } Worldline
```

**Moyen de paiement** : `{ "id": "a1b2c3d4-...", "paymentMethod": "CB", "paymentProvider": "CB_OGONE", "paymentValid": true, "cardNumber": "************1234", "cardExpirationDate": "2028-01-31", "createdAt": "...", "updatedAt": "..." }`. Compte neuf : `{ id, paymentValid: false, createdAt, updatedAt }`. Méthodes disponibles sur Lyon : `["CB","ADP"]` (ADP = prélèvement SEPA). Provider : Worldline/Ogone (`enable.ogone.groups.cards`).

**Transactions** (`Accept: application/vnd.transaction.v1+json`) :

```json
{
  "id": "7e8f9a0b-...",
  "contractCode": "lyon",
  "accountEmail": "...",
  "accountId": "...",
  "status": "PAID",
  "nature": "SUBSCRIPTION",
  "amount": 180,
  "pankey": "a1b2c3d4xxxx",
  "createdAt": "2026-03-01T10:13:32.898885",
  "updatedAt": "...",
  "offerId": 75171,
  "paymentRef": "9300000000_1",
  "paymentProvider": "CB_OGONE",
  "submissionNumber": 0,
  "paybackAmount": 0
}
```

Le détail ajoute `sales[]` : `{ id, contractCode, accountId, accountEmail, subscriptionId, externalRef, nature, date, createdAt, updatedAt, amount, direction: DEBIT|CREDIT, status, transactionId, subscriptionType, pankey, accountType, paybackAmount }`.
`nature` (transaction et vente) : `SUBSCRIPTION` (achat), `RENEWAL` (renouvellement), `CONSUMPTION` (dépassement de temps), `CONSUMPTION_REDUCTION` (remise, `direction: CREDIT`, ex. points fidélité). Une transaction `CONSUMPTION` peut porter les deux lignes dans `sales[]` ; exemple observé : dépassement 100 c - remise par points 2 c -> transaction de 98 c prélevés.

**Ventes** (`GET /accounts/{id}/sales`, observé avec l'app 3.6.1) : une ligne par vente, la même shape que `sales[]` du détail de transaction, **plus** `saleAdditionnalInfo` et `platform`. L'app envoie `Content-Type: application/vnd.sale.v1+json` avec `Accept: */*` ; la réponse est en `application/vnd.sale.v1+json`. Le même media-type en `Accept` fonctionne aussi (vérifié live le 15/09/2026). Paramètres (tous optionnels) :

| Param           | Valeurs observées                                                                                           |
| --------------- | ----------------------------------------------------------------------------------------------------------- |
| `infoType`      | `TRIP` (ventes de consommation, avec le trajet) ou `PERIOD` (achats et renouvellements, avec le `periodId`) |
| `natures`       | `CONSUMPTION`, `SUBSCRIPTION`                                                                               |
| `status`        | `PAID`, `TO_INVOICE`, `TO_CONTROL` (répétable : `&status=PAID&status=TO_INVOICE&status=TO_CONTROL`)         |
| `direction`     | `DEBIT` (ou `CREDIT`)                                                                                       |
| `saleDateAfter` | ISO 8601 local sans zone (`2026-03-15T16:21:45`) ; l'app demande les six derniers mois                      |

L'app Android 3.6.1 (📱, `qi/f.b`, appelée par `oo/l`, `zo/p` et `jp/p`) envoie les trois mêmes requêtes, mais dans l'ordre de son interface Retrofit : `infoType`, `natures`, `saleDateAfter`, `status` répété, puis `direction` (`?infoType=TRIP&natures=CONSUMPTION&status=PAID&direction=DEBIT`). Elle les déclare en `Accept: application/vnd.sale.v1+json`.

**Les trois requêtes de l'app sont les trois écrans de son menu « Besoin d'aide »** ([§ 7.4](../app-officielle.md#74-onglet-profil--abonnements--paiements---besoin-daide-)), et non l'historique des trajets, qui se lit par `GET /trips` ([§ 5.6](trajets.md) ; `/sales` garde pourtant les trajets payants que `/trips` dépouille ou perd, ci-dessous) :

| Requête                                                                                                           | Écran                                         | Ce qu'elle liste                                                                             |
| ----------------------------------------------------------------------------------------------------------------- | --------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `?direction=DEBIT&infoType=TRIP&natures=CONSUMPTION&status=PAID`                                                  | « J'ai besoin d'un justificatif de paiement » | Les trajets déjà payés, chacun avec un bouton de téléchargement                              |
| `?infoType=TRIP&natures=CONSUMPTION&saleDateAfter={now - 6 mois}&status=PAID&status=TO_INVOICE&status=TO_CONTROL` | « Je ne suis pas d'accord avec le montant »   | Les trajets contestables : six mois glissants, prélevés ou non (d'où les trois `status`)     |
| `?infoType=PERIOD&natures=SUBSCRIPTION&status=PAID`                                                               | « Justificatif d'abonnement »                 | Les périodes payées, dont les `periodId` alimentent `GET /periods` ([§ 5.5](abonnements.md)) |

```json
{
  "id": "6a7b8c9d-...",
  "contractCode": "lyon",
  "accountId": "0f1e2d3c-...",
  "accountEmail": "user@example.com",
  "subscriptionId": "5e6f7a8b-...",
  "externalRef": "12345678",
  "nature": "CONSUMPTION",
  "date": "2026-03-02T09:38:12",
  "createdAt": "2026-03-02T09:38:14.76424",
  "updatedAt": "2026-03-05T09:05:23.426392",
  "amount": 100,
  "direction": "DEBIT",
  "status": "PAID",
  "transactionId": "7e8f9a0b-...",
  "subscriptionType": "ST",
  "saleAdditionnalInfo": {
    "id": "170000001",
    "type": "TRIP",
    "additionalInfos": {
      "id": "3a4b5c6d-...",
      "movementRef": "170000001",
      "subscriptionId": "5e6f7a8b-...",
      "subscriptionRef": "12345678",
      "contractName": "lyon",
      "accountId": "0f1e2d3c-...",
      "status": "FINISHED",
      "bikeNumber": 22743,
      "bikeType": 1,
      "startDateTime": "2026-03-02T09:32:14",
      "startStation": 2002,
      "startStationName": "2002 - BELLECOUR / ST EXUPÉRY",
      "startStand": 12,
      "endDateTime": "2026-03-02T09:38:12",
      "endStation": 2001,
      "endStationName": "2001 - BELLECOUR / RÉPUBLIQUE",
      "endStand": 1,
      "duration": 6,
      "elecTripsNb": 1,
      "price": 100,
      "discount": 0,
      "reducedPrice": 100,
      "overchargeAmount": 100,
      "overchargeMaxTrips": 0,
      "rewardsEarned": 0,
      "rewardsSpent": 0,
      "offerId": 75171,
      "litigious": false,
      "isSpecial": false,
      "isRated": false,
      "token": "ABCDEFGHIJABCDEFGHIJ"
    }
  },
  "pankey": "a1b2c3d4xxxx",
  "accountType": "END_USER",
  "paybackAmount": 0
}
```

`saleAdditionnalInfo.type` vaut `TRIP` (`id` = `movementRef` du trajet, `additionalInfos` = le trajet, avec `startStationName`, `endStationName`, `elecTripsNb`, `overchargeAmount` et `overchargeMaxTrips` que `GET /trips` ne renvoie pas) ou `PERIOD` (`additionalInfos: { "periodId": "..." }`, la vente portant alors `platform: "MOBILE"`). Ici un trajet à Vélo'v électrique sur un ticket 1 trajet : 1 € dès la première minute (`overchargeAmount: 100`).

**`/sales` garde les trajets que `/trips` a perdus.** Relevé le 15/10/2026 : `?infoType=TRIP&natures=CONSUMPTION` rendait en entier, avec les 31 champs de l'exemple ci-dessus, des trajets que `GET /trips` avait dépouillés de leurs stations, de leurs bornes et de leur vélo, ou ne rendait plus du tout ([§ 5.6](trajets.md)). Seuls les trajets payants ont une vente : un trajet compris dans la formule, sans consommation, n'y figure pas.

**Rattacher un trajet à ses mouvements.** Le `movementRef` que porte `saleAdditionnalInfo.id` disparaît du trajet anonymisé ; ces liens-là survivent :

| Depuis                | Vers                                     | Par                                                                                                                                                                                                       |
| --------------------- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| trajet (`GET /trips`) | sa vente `TRIP`                          | `id` du trajet = `saleAdditionnalInfo.additionalInfos.id`                                                                                                                                                 |
| vente                 | prélèvement (`GET /transactions`)        | `transactionId` de la vente ; le prélèvement suit en général de quelques jours                                                                                                                            |
| trajet                | achat de son ticket                      | `subscriptionId` du trajet = `subscriptionId` de la vente `SUBSCRIPTION`. `?infoType=PERIOD&natures=SUBSCRIPTION` rend bien les achats de tickets « 1 trajet », avec `saleAdditionnalInfo.type: "PERIOD"` |
| trajet                | débit de points (`GET /rewards/history`) | `reference` du mouvement `CONSUMPTION` / `REDUCTION` = `id` du trajet ([§ 5.8](recompenses.md)) ; la remise correspondante est la ligne `CONSUMPTION_REDUCTION` de la transaction (ci-dessus)             |
| trajet                | crédit `RATE_BIKE` de sa notation        | aucun champ : un rapprochement par l'heure seulement ([§ 5.8](recompenses.md))                                                                                                                            |

**Checkout** (`Content-Type/Accept: application/vnd.pay.v1+json` dans la capture iOS ; l'app Android 3.6.1 n'envoie que le `Content-Type`, `qi/i`, avec le corps `{ paymentMethods: ["CB"], returnUrl }`) :

```json
// mobile
{ "returnUrl": "https://velov.grandlyon.com/", "paymentMethods": ["CB"] }
// web (plus complet)
{ "paymentMethods": ["CB"], "returnUrl": "https://velov.grandlyon.com/ogone_redirect_accept",
  "customer": { "ipAddress": "...", "browser": { "browserColorDepth", "browserJavaEnabled", "browserScreenHeight", "browserScreenWidth", "browserTimeZone", "browserUserAgent", "browserLanguage" },
                "details": { "billingAddressCity", "billingAddressCountryCode", "billingAddressStreet", "billingAddressZip", "email", "phoneNumber" } } }
```

-> `200 { "id": "9300000000", "redirectUrl": "https://payment.direct.worldline-solutions.com/hostedcheckout/Payment/Form/..." }`. L'utilisateur saisit sa carte sur la page Worldline puis revient sur `returnUrl` (`ogone_redirect_accept|decline|exception` côté web) ; le front confirme ensuite via un process `REGISTER_PAYMENT_METHOD` avec `checkoutId` ([§ 6](process.md)). Les textes du site annoncent une pré-autorisation de 150 € (`amount.cb.authorization.to.ask`) ; relevé le 24/10/2026 sur deux cartes Mastercard, la page Worldline et l'écran 3-DS de la banque affichent **0,00 €**.

**Retour sur `returnUrl`, vérifié le 24/10/2026** avec un `returnUrl` unique : Worldline y revient avec les **mêmes paramètres** (`RETURNMAC`, `hostedCheckoutId`), que la carte ait été saisie ou que la page ait été annulée (« Annuler » mène à une page « Cancelled », puis au même retour). Rien dans l'URL ne distingue les deux cas : seul le process `REGISTER_PAYMENT_METHOD` le dit ([§ 6](process.md)). **Carte refusée, vérifié le 28/10/2026** : la page affiche « Le paiement est refusé » avec son motif et les boutons « Réessayer » et « Annuler », sans « Continuer » ; « Annuler » revient directement sur le même `returnUrl`, et `REGISTER_PAYMENT_METHOD` répond `inError` avec `error.code` `throwExceptionAction.general.exception` ([§ 6](process.md)). Les champs du formulaire portent les `autocomplete` standard (`cc-number`, `cc-name`, `cc-exp-month`, `cc-exp-year`, `cc-csc`), sans iframe : la saisie automatique des cartes du navigateur s'y applique.
