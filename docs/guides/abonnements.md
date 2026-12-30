[← Sommaire](../../README.md#sommaire)

# 5.5 Abonnements

| Méth.   | Endpoint                                                                    | Auth | Description                                                                                                   | Statut   |
| ------- | --------------------------------------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------------- | -------- |
| `GET`   | `/accounts/{id}/subscriptions[?periods=...&type=...&isLocked=...&sort=...]` | C+I  | Liste des abonnements                                                                                         | ✅       |
| `GET`   | `/accounts/{id}/subscriptions/{subId}`                                      | C+I  | Détail                                                                                                        | ✅       |
| `GET`   | `/accounts/{id}/subscriptions/{subId}/statuses`, `/statuses/{status}`       | C+I  | Statuts                                                                                                       | ✅ / 🌐  |
| `GET`   | `/accounts/{id}/subscriptions/{subId}/rentbike`                             | C+I  | « Une location est-elle en cours ? » (booléen)                                                                | 🌐 📚    |
| `GET`   | `/accounts/{id}/subscriptions/{subId}/renewaloffers`                        | C+I  | Offres de renouvellement possibles (`vnd.renewalOffer.v2`)                                                    | 🌐       |
| `PATCH` | `/accounts/{id}/subscriptions/{subId}`                                      | C+I  | Auto-renouvellement                                                                                           | 📚       |
| `POST`  | `/accounts/{id}/subscriptions/{subId}/badges`                               | C+I  | Changer de badge (le front web passe par un process `CHANGE_BADGE`). `404` de routage au relevé du 30/12/2026 | 📚       |
| `POST`  | `/accounts/{id}/subscriptions/{subId}/periods/{periodId}/reports`           | C+I  | **Reçu PDF** d'une période (base64), sans corps                                                               | ✅       |
| `GET`   | `/accounts/{id}/subscriptions/{subId}/receipts`                             | C+I  | Reçu. `404` de routage au relevé du 30/12/2026                                                                | 📚       |
| `GET`   | `/subscriptions/{kiwiId}/email`                                             | C    | Email lié à un abonnement                                                                                     | 📚       |
| `POST`  | `/accounts/{id}/subscriptions/{subId}/via` `{ "stationId" }`                | C+I  | « 15 minutes de plus » quand la station d'arrivée est pleine                                                  | 🧩       |
| `GET`   | `/accounts/{id}/periods?periodIds=a,b,c`                                    | C+I  | Périodes par identifiants ; seul un `404 accounts.exception.notfound.searched.periods` a été observé          | ✅ (404) |

**Exemples :**

```bash
S="https://api.cyclocity.fr/contracts/lyon/accounts/$ACCOUNT_ID/subscriptions"; V='Accept: application/vnd.subscription.v6+json'
curl -s "$S?periods=PAST,CURRENT,FUTURE" -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY" -H "$V" | jq '.[] | {id, type, isLocked, statuses, validity: .periods[-1].validityEnd}'
curl -s "$S?isLocked=0&periods=CURRENT&type=ST" -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY" -H "$V"     # abonnement utilisable pour déverrouiller
curl -s "$S/$SUB_ID" -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY" -H "$V"
curl -s "$S/$SUB_ID/statuses" -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY" -H "$V"
curl -s -X POST "$S/$SUB_ID/periods/$PERIOD_ID/reports" -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY" | jq -r .translations.content | base64 -d > recu.pdf
```

**Paramètres de requête** :

- `periods` = `CURRENT`, `PAST`, `FUTURE`, combinables (`periods=PAST,CURRENT,FUTURE`). **Sans `periods`, seuls les abonnements courants sont renvoyés** (`[]` si aucun).
- `type` = `ST` | `LT` | `UB` | `BATTERY` | `PARKING` (les quatre derniers sont interrogés un à un par l'app 3.6.1).
- `typeList` (répétable) : plusieurs types en une requête, la forme de l'app Android (`typeList=ST&typeList=LT`, `ug/r.c`), là où l'app iOS répète la requête avec `type=`. L'Android écrit aussi `isLocked=false` plutôt que `0`.
- `noStatus` (répétable) : exclut les abonnements portant ce statut ; observé avec `CLOSED`, `INCOMPLETE_FILE` et `NOT_VALID_YET` (`?noStatus=CLOSED&noStatus=INCOMPLETE_FILE&noStatus=NOT_VALID_YET&periods=CURRENT&type=LT`, app 3.6.1).
- `isLocked=0` : exclut les abonnements verrouillés (expirés/clos).
- `sort=DESC` (front web).

Patterns de l'app : écran station -> `?isLocked=0&periods=CURRENT&type=ST` **et** `...&type=LT` en parallèle ; onglet « mes abonnements » -> `?periods=FUTURE`, `?periods=CURRENT`, `?periods=PAST` en parallèle ; site web -> `?periods=CURRENT,FUTURE,PAST&sort=DESC`. L'app 3.6.1 (sept. 2026) ajoute à l'ouverture du profil `?noStatus=CLOSED&periods=CURRENT|FUTURE&type=LT|BATTERY|PARKING|UB` (8 requêtes en parallèle) puis `?noStatus=CLOSED&noStatus=INCOMPLETE_FILE&noStatus=NOT_VALID_YET&periods=CURRENT|PAST&type=LT|PARKING` (4 requêtes) ; toutes ont répondu `[]` sur un compte sans abonnement annuel.

**Objet abonnement** (`Accept: application/vnd.subscription.v6+json`) :

```json
{
  "id": "5e6f7a8b-...",
  "externalRef": "12345678",
  "externalSrc": "KIWI",
  "displayRef": "S0AB",
  "accountEmail": "user@example.com",
  "accountId": "0f1e2d3c-...",
  "contractCode": "lyon",
  "type": "ST",
  "badgeId": 22,
  "periods": [
    {
      "id": "9c0d1e2f-...",
      "subscriptionId": "5e6f7a8b-...",
      "offerId": 75171,
      "renewalDetails": {
        "autoRenewalValue": false,
        "autoRenewalBtn": false,
        "autoRenewalMsg": false,
        "manuRenewalBtn": false
      },
      "validityStart": "2026-03-01T10:13:00",
      "validityEnd": "2026-03-02T10:13:00",
      "platform": "MOBILE",
      "subscriptionOptions": { "offerId": 75171 },
      "createdAt": "...",
      "updatedAt": "..."
    }
  ],
  "statuses": [{ "value": "BADGE_WAITING_ASSOCIATION", "locking": false }],
  "isLocked": false
}
```

- `externalRef` = identifiant Kiwi (`kiwiId`) ; `displayRef` = référence courte affichée (4 caractères).
- **Statuts** (`statuses[].value`, `locking` = bloque l'usage) : `BADGE_WAITING_ASSOCIATION` (ticket/app sans carte : normal, non bloquant ; sur un abonnement porté par une carte `EXTERNAL` ou `OWNER`, la carte n'est pas encore liée à une borne — l'app Android 3.6.1 en tire `PeriodItem.isWaitingCardAssociation` sans l'afficher, et aucun endpoint ne signale l'activation : la disparition du statut à l'activation est attendue, pas encore observée), `EXPIRED`, `CLOSED`, `NOT_VALID_YET`, `INCOMPLETE_FILE`, `ADDRESS_EMPTY`, `BADGE_ORDER_IN_PROGRESS` (+ VLSKit : `BADGE_WAITING_MANDATORY_ASSOCIATION`, `BADGE_TEMPORARY_ASSOCIATED`).
- Renouvellement des offres annuelles (objet offre `renewal`) : `{ isAuto: true, isManual: true, defaultIsAuto: true, earlyPeriod: 30, expiredRenewalPeriod: 457 }` (jours). Un abonnement ST expiré passe `EXPIRED` puis `CLOSED` après 15 jours (`st.close.delay`).
- Un abonnement peut avoir plusieurs `periods` (renouvellements).

**Reçu PDF** : `POST .../periods/{periodId}/reports`. Avec `Accept: application/json` -> `{ "id": 0, "filename": "{periodId}-period-receipt.pdf", "mimeType": "application/pdf", "translations": { "id": 0, "locale": "fr_FR", "content": "<PDF base64>" } }` ; sans `Accept`, le PDF brut (`%PDF-...`) est renvoyé directement. Vérifié live.

**Périodes par identifiants** : `GET /accounts/{id}/periods?periodIds={id1},{id2},...` (virgules encodées `%2C`). L'app 3.6.1 l'appelle avec les `periodId` tirés de `GET /sales?infoType=PERIOD&natures=SUBSCRIPTION&status=PAID` ([§ 5.7](paiement.md)), en envoyant `Content-Type: application/vnd.subscription.v6+json` sans `Accept` précis. Seule réponse observée : `404 { "code": "accounts.exception.notfound.searched.periods", "message": "Listed periods for account could not be found" }` pour cinq périodes de tickets `ST` clos ; la forme du `200` reste à observer.
