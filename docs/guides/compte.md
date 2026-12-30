[← Sommaire](../../README.md#sommaire)

# 5.3 Compte

| Méth.             | Endpoint                                                               | Auth | Description                                                                                                                                                                                                                                                                                                                                                                                 | Statut   |
| ----------------- | ---------------------------------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| `GET`             | `/accounts/{email}/id`                                                 | C+I  | Résolution email -> UUID (retourne une chaîne JSON)                                                                                                                                                                                                                                                                                                                                         | ✅       |
| `GET`             | `/accounts/{id}`                                                       | C+I  | Profil complet                                                                                                                                                                                                                                                                                                                                                                              | ✅       |
| `PATCH`           | `/accounts/{id}`                                                       | C+I  | Modifier le profil (adresse, téléphone, ville, pays... ; corps partiel). L'app Android 3.6.1 n'envoie que `Content-Type: application/vnd.account.v4+json`, sans `Accept`                                                                                                                                                                                                                    | ✅       |
| `DELETE`          | `/accounts/{email}`                                                    | C+I  | Supprimer le compte                                                                                                                                                                                                                                                                                                                                                                         | 📚       |
| `GET`             | `/accounts`                                                            | C    | Liste (front web, `vnd.account.v3`), usage back-office probable                                                                                                                                                                                                                                                                                                                             | 🌐       |
| `GET`             | `/accounts/{id}/alerts`                                                | C+I  | Alertes bloquantes ou non                                                                                                                                                                                                                                                                                                                                                                   | ✅       |
| `GET`             | `/accounts/{id}/cgau`                                                  | C+I  | État d'acceptation des CGU (`vlsCgauValidated`, `vldCgauValidated`, `parkingCgauValidated`), en `Accept: application/vnd.account.v4+json` dans l'app Android 3.6.1 (`ug/a.g`)                                                                                                                                                                                                               | ✅       |
| `GET`             | `/accounts/{id}/offers[?platform=WEB,PRIVATE]`                         | C+I  | **IDs** des offres accessibles au compte                                                                                                                                                                                                                                                                                                                                                    | ✅       |
| `GET`             | `/accounts/{id}/offerGroups/{groupId}/offers`                          | C+I  | Éligibilité par offre d'un groupe                                                                                                                                                                                                                                                                                                                                                           | ✅       |
| `POST` / `DELETE` | `/accounts/{id}/devices` `{"deviceToken": "{FCM}", "platform": "IOS"}` | C+I  | Enregistrer / supprimer le token push (au login / logout). Pas de `GET` : le serveur ne décrit que ces deux méthodes (30/12/2026), celui de 2018 (Pikari0) a disparu                                                                                                                                                                                                                        | ✅       |
| `POST` / `DELETE` | `/accounts/{id}/stationbookmarks/{stationNumber}`                      | C+I  | Ajouter (`POST` -> `200` avec le numéro, ex. `2002`) / retirer (`DELETE` -> `204 No Content`) une station favorite ; l'app Android 3.6.1 ajoute un slash final (`qi/m`)                                                                                                                                                                                                                     | ✅ live  |
| `GET` / `POST`    | `/accounts/{id}/bookings`                                              | C+I  | Réservations de vélo (`[]` observé) / réserver un vélo pour 15 min et 10 points ([§ 5.9](reservation.md))                                                                                                                                                                                                                                                                                   | ✅ / 📱  |
| `POST`            | `/accounts/{id}/mail`                                                  | C+I  | Message au service client (« J'ai besoin d'aide »), multipart : `complaintType` (`SUBSCRIPTION`, `PAYMENT`, `TRIP`, `PARKING`), `message`, une part `attachments` par fichier, et selon l'écran `subscriptionId`, `tripId`, `transactionId`, `date`, `amount`, `status` (l'app ajoute `parkingId`, `parkingNumber`, `parkingName`). Seconde voie pour envoyer un justificatif après l'achat | 🌐 📱 🧩 |
| `POST`            | `/accounts/{id}/documents`                                             | C+I  | Téléverser un justificatif : multipart, une part `attachment` (un fichier, PDF ou image sur le site), plus `lifeTime=44640000` sur le site -> `{ documentId }`. Le fichier part dès qu'il est choisi, avant l'achat ([§ 6.2](process.md#62-abonnement-annuel-lt--observé-partiellement))                                                                                                    | 🌐 📱    |
| `DELETE`          | `/accounts/{id}/documents`                                             | C+I  | Retirer des fichiers téléversés : corps `{ "documentIds": ["…"] }`, `Content-Type: application/vnd.document.v3+json`                                                                                                                                                                                                                                                                        | 🌐 📱    |
| `GET`             | `/accounts/{id}/documents/{id}`                                        | C+I  | Document lié au compte                                                                                                                                                                                                                                                                                                                                                                      | 🌐       |
| `GET`             | `/accounts/{id}/bikemodel`                                             | C+I  | Modèle de vélo (location longue durée)                                                                                                                                                                                                                                                                                                                                                      | 🌐       |
| `GET`             | `/tempAccesses/{phoneNumber}`                                          | C    | Accès temporaire                                                                                                                                                                                                                                                                                                                                                                            | 📚       |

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
