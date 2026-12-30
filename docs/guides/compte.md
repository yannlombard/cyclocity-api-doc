[← Sommaire](../../README.md#sommaire)

# 5.3 Compte

Routes de ce sujet : [tableau](../routes.md#compte), avec la preuve et les précisions de chacune.

**Exemples :**

```bash
A="https://api.cyclocity.fr/contracts/lyon/accounts/$ACCOUNT_ID"
curl -s "$A" -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY" -H 'Accept: application/vnd.account.v4+json'
curl -s -X PATCH "$A" -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY" -H 'Content-Type: application/vnd.account.v4+json' \
  -d '{"country":"FR","zipCode":"69008","city":"Lyon","phoneNumber":"+33600000000","address":{"name":"1 rue Exemple","complement":""}}'
curl -s "$A/alerts" -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY" -H 'Accept: application/vnd.account.v4+json'
curl -s "$A/cgau" -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY" -H 'Accept: application/vnd.account.v4+json'
curl -s "$A/offers" -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY" -H 'Accept: application/vnd.account.v4+json'                       # -> [161, 170, 171, ...]
curl -s "$A/offerGroups/603560/offers" -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY" -H 'Accept: application/vnd.account.v4+json'   # éligibilité
curl -s -X POST "$A/devices" -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY" -H 'Content-Type: application/vnd.message.v2+json' -d '{"platform":"IOS","deviceToken":"<token FCM>"}'
curl -s -X POST "$A/stationbookmarks/2002/" -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY" -H 'Accept: application/vnd.account.v4+json'   # POST -> 200 "2002" ; DELETE -> 204
curl -s "$A/bookings" -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY"
```

**Profil** (`Accept: application/vnd.account.v4+json`) :

```json
{
  "type": "END_USER",
  "id": "0f1e2d3c-...",
  "email": "user@example.com",
  "createdAt": "2019-04-02T10:20:34.345",
  "updatedAt": "2019-04-02T19:39:25.622",
  "contractCode": "lyon",
  "firstName": "Jean",
  "lastName": "Dupont",
  "sex": "M",
  "phoneNumber": "+33600000000",
  "birthDate": "1984-09-12",
  "address": { "name": "1 rue Exemple", "complement": "" },
  "zipCode": "69008",
  "city": "Lyon",
  "country": "FR",
  "defaultLocale": "fr",
  "optInSystem": "SEEN",
  "optInPartner": "SEEN",
  "children": [],
  "completion": 1.0,
  "paymentInfosId": "a1b2c3d4-...",
  "stations": [],
  "isAnonymous": false,
  "isLocked": false,
  "tags": []
}
```

`type` : `END_USER | ENTERPRISE | VIP` ; `optIn*` : `UNSEEN | SEEN | ...` ; `completion` (0->1) pilote l'écran « compléter mon profil » ; `stations` = favoris.

**`PATCH /accounts/{id}`** (`Content-Type: application/vnd.account.v4+json`), corps observé :

```json
{
  "country": "FR",
  "zipCode": "69008",
  "city": "Lyon",
  "phoneNumber": "+33600000000",
  "address": { "name": "1 rue Exemple", "complement": "" }
}
```

-> `200` profil complet mis à jour. Longueur max adresse : 38 caractères (feature `max.length.address`).

**Compléter un compte neuf.** Un compte créé par Google ou Apple naît à `completion: 0.4`. L'app Android (`CompleteAccountActivity`, 3.3.10) fait compléter cinq champs par ce même `PATCH` :

```json
{
  "sex": "M",
  "firstName": "Jean",
  "lastName": "Dupont",
  "birthDate": "1984-09-12",
  "phoneNumber": "+33600000000"
}
```

- Ces cinq champs suffisent à porter `completion` à `1.0`, **sans adresse** (vérifié sur un compte de test le 2026-10-02). L'adresse se demande plus tard, dans le parcours d'abonnement.
- `sex` vaut `M` ou `F` ; `O` n'est proposé que si la feature `gender.other.enabled` du contrat est vraie (absente à Lyon). Un compte neuf porte `UNKNOWN`.
- `personalIdentifier` s'ajoute si le contrat porte `account.personal.identifier.type` (absente à Lyon).
- Le téléphone est validé comme le fait libphonenumber, que l'app utilise côté client (`isValidNumberForRegion`) : un numéro d'une plage non attribuée — même la plage fictive mobile de l'ARCEP, 06 39 98 — rend `400 accounts.exception.validation.failed` (« Account invalid phone number »).
- L'app officielle bloque elle-même un abonnement tant que `completion` n'est pas `1.0` (`AccountsException.NotCompleted`, levée côté client) ; qu'un achat soit refusé par l'API sans profil complet n'a pas été observé.

**Alertes** : `[{ "value": "NO_VALID_SUBSCRIPTIONS", "key": "no.valid.subscriptions", "isBlockingStatus": true, "blockingStatus": true }]`. Valeurs connues (front) : `NO_VALID_SUBSCRIPTIONS`, `POST_PAYMENT_REJECTED`, `INVALID_CB`, `EXPIRING_CB`, `PROOF_WAITING`.

**Éligibilité** : `[{ "offerId": 1101252, "eligible": true, "eligibilityDetails": "ELIGIBLE" }, { "offerId": 1101203, "eligible": false, "eligibilityDetails": "OFFER_AGE_INVALID" }]`. Valeurs : `ELIGIBLE`, `OFFER_AGE_INVALID`, `ALREADY_VALID_SUBSCRIPTION`, `BATTERY_SUBSCRIPTION_INELIGIBLE`.

**Devices** : `POST .../devices` `Content-Type: application/vnd.message.v2+json` `{"platform":"IOS","deviceToken":"<token FCM>"}` -> `200` echo. `DELETE` avec le même corps -> `200` echo. L'app 3.3.1 le fait **avant** le logout Keycloak, la 3.6.1 une seconde **après** ([§ 7.5](../app-officielle.md#75-déconnexion-session-312)) : les deux ordres passent.

---

© 2026 Yann Lombard, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr). Réutilisation libre en citant l'auteur, la licence et [la source](https://github.com/yannlombard/cyclocity-api-doc) ; ce que la licence couvre : [Licence](../../README.md#licence).
