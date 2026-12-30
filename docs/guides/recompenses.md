[← Sommaire](../../README.md#sommaire)

# 5.8 Récompenses (programme fidélité)

| Méth.   | Endpoint                                                    | Auth | Description                                                                                            | Statut       |
| ------- | ----------------------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------ | ------------ |
| `GET`   | `/accounts/{id}/rewards`                                    | C+I  | Solde de points                                                                                        | ✅           |
| `PATCH` | `/accounts/{id}/rewards` `{"autoSpend": true\|false}`       | C+I  | Utilisation automatique des points                                                                     | ✅           |
| `GET`   | `/accounts/{id}/rewards/history?page=0`                     | C+I  | Historique des mouvements de points (page Spring, 200 par page)                                        | ✅           |
| `GET`   | `/rewards/configurations`, `/rewards/configurations/{name}` | C    | Règles du programme / une seule, par son `name` (`415` sans `Accept: application/vnd.rewards.v5+json`) | ✅ / ✅ live |
| `POST`  | `/accounts/{id}/rewards/consume/promocode`                  | C+I  | Échanger des points contre un ticket « Inviter un ami »                                                | 📱 🧩        |

**Exemples :**

```bash
curl -s "https://api.cyclocity.fr/contracts/lyon/accounts/$ACCOUNT_ID/rewards" -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY" -H 'Accept: application/vnd.rewards.v5+json'
curl -s -X PATCH "https://api.cyclocity.fr/contracts/lyon/accounts/$ACCOUNT_ID/rewards" -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY" -H 'Content-Type: application/vnd.rewards.v5+json' -d '{"autoSpend":false}'
curl -s "https://api.cyclocity.fr/contracts/lyon/accounts/$ACCOUNT_ID/rewards/history?page=0" -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY" -H 'Accept: application/vnd.rewards.v5+json' | jq '.content[] | {createdAt, nature, direction, amount, reason}'
curl -s "https://api.cyclocity.fr/contracts/lyon/rewards/configurations" -H "Authorization: Taknv1 $TAKN" -H 'Accept: application/vnd.rewards.v5+json'      # 415 sans cet Accept
```

`GET /rewards` -> `{ "contractName": "lyon", "accountId": "...", "balance": 6, "autoSpend": true, "total": 30, "friendsInvitedCount": 0 }` (compte neuf -> `404 rewards.exception.notfound.account`). `PATCH` avec `Content-Type: application/vnd.rewards.v5+json` -> même objet.

`GET /rewards/history?page=0` (`Accept: application/vnd.rewards.v5+json`, app 3.6.1) -> page Spring, du plus récent au plus ancien :

```json
{
  "content": [
    {
      "id": "8b9c0d1e-...",
      "accountRewardId": "e0f1a2b3-...",
      "nature": "RULE_ACHIEVED",
      "direction": "CREDIT",
      "amount": 5,
      "reason": "RATE_BIKE",
      "reference": "null",
      "createdAt": "2026-03-02T10:11:13.127166",
      "updatedAt": "2026-03-02T10:11:13.127167",
      "readStatus": "NOT_APPLICABLE"
    },
    {
      "id": "9c0d1e2f-...",
      "accountRewardId": "e0f1a2b3-...",
      "nature": "CONSUMPTION",
      "direction": "DEBIT",
      "amount": 4,
      "reason": "REDUCTION",
      "reference": "3a4b5c6d-...",
      "referenceType": "TRIP",
      "createdAt": "2026-03-02T09:40:28.150156",
      "updatedAt": "2026-03-02T09:40:28.150157",
      "readStatus": "NOT_APPLICABLE"
    }
  ],
  "totalElements": 2,
  "totalPages": 1,
  "size": 200,
  "number": 0,
  "numberOfElements": 2,
  "first": true,
  "last": true
}
```

`nature` : `RULE_ACHIEVED` (crédit d'une règle, `reason` = son `name` : `RATE_BIKE`...) ou `CONSUMPTION` (débit, `reason: "REDUCTION"`, `reference` = id du trajet et `referenceType: "TRIP"`) ; la `reference` d'un crédit est la chaîne `"null"`. L'app 3.6.1 appelle `GET /accounts/{id}/rewards/` **avec un slash final** ; les deux formes répondent.

**Rattacher le crédit de notation à son trajet** se fait par l'heure, faute de `reference`. Dans les trois cas relevés le 15/10/2026, le crédit `RATE_BIKE` (+5) est arrivé 1 à 2 minutes après la fin du trajet noté ; la notation restant ouverte 3 heures ([§ 5.6](trajets.md)), le bon candidat est le trajet `isRated: true` terminé dans les 3 heures qui précèdent le crédit. Ce crédit **n'entre pas** dans le `rewardsEarned` du trajet : additionner ce champ ne donne pas tous les points gagnés. Le débit, lui, se rattache par sa `reference` ([§ 5.7](paiement.md), « Rattacher un trajet à ses mouvements »).

`GET /rewards/configurations` -> `[{ "id", "contractName", "name", "type": "RULE"|"VALUATION", "i18nKey", "enable", "reward" }]` :

| `name`                | `type`    | `reward` | Sens                                |
| --------------------- | --------- | -------- | ----------------------------------- |
| `START_STATION_FULL`  | RULE      | 10       | Partir d'une station pleine         |
| `END_STATION_EMPTY`   | RULE      | 10       | Arriver dans une station vide       |
| `TRIP_BONUS`          | RULE      | 10       | Bonus trajet                        |
| `RATE_BIKE`           | RULE      | 5        | Noter le vélo ([§ 5.6](trajets.md)) |
| `START_TRIP_OVERFLOW` | RULE      | 20       | Départ en débordement               |
| `MIGRATE_BONUS`       | RULE      | 0        | (désactivé)                         |
| `CURRENCY`            | VALUATION | 2        | Valeur des points                   |
| `PROMOCODE`           | VALUATION | 50       | Code promo                          |
| `BIKE_BOOKING`        | VALUATION | 10       | Coût d'une réservation              |

Plafond de crédit : 500 (`rewards.credit.maximum.amount`).

**Inviter un ami** (📱, APK 3.3.10, écran `reward/invite`, use case `sk/a` ; jamais exercé, l'appel débite les points). Contrairement à son nom, rien n'est envoyé à l'ami : la personne qui invite reçoit sur son propre compte un ticket 1 trajet, valable 24 h, qui lui permet de libérer un second vélo. Deux appels :

1. `POST /accounts/{id}/rewards/consume/promocode`, sans corps, `Accept: application/vnd.rewards.v5+json` -> `{ "promoCode", "offerId", "badgeId", "badgeType", "rewardsSpent" }`. **Les points sont débités ici.** Le prix est le `reward` de `PROMOCODE` (50) ; l'app masque l'écran si l'entrée est désactivée, grise le bouton tant que le solde ne suffit pas (« Il vous manque %d points pour profiter du service. »). Refus reconnus : `rewards.exception.insufficient.rewards`, `rewards.exception.locked.account` (« Pour inviter un ami vous devez avoir un compte actif. »), `rewards.exception.no.valid.subscription` (« …un abonnement en cours de validité. »).
2. Process `SHORT_TERM_SUBSCRIPTION_V2` ([§ 6](process.md)) sur le même compte, avec les valeurs reçues : `promocode`, `offerId` et `badgeId` typés `Long`, `badgeType`, `startDate` (maintenant), `platform: MOBILE` et les paramètres « navigateur ». Pas de `cgauVersion`. Le ticket est l'offre `579060` « Invitation ami » ([§ 5.5](abonnements.md)).

**Les points ne remplacent pas une formule** (📱, relu dans l'APK 3.6.1 le 25/10/2026). Un compte sans abonnement ni ticket en cours ne peut rien en tirer :

| Usage des points                                                       | Ce qu'il suppose                   | Où l'app le dit                                                                                              |
| ---------------------------------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Ticket « Inviter un ami » (`PROMOCODE`, 50)                            | Un abonnement en cours de validité | `rewards.exception.no.valid.subscription`, renvoyé par le serveur                                            |
| Payer le dépassement de la période gratuite (`autoSpend`, `REDUCTION`) | Un trajet, donc une formule        | Réglage « Utiliser automatiquement mes points fidélités quand mes trajets dépassent la période de gratuité » |
| Réserver un vélo (`BIKE_BOOKING`, 10)                                  | Un `subscriptionId` `ST` ou `LT`   | [§ 5.9](reservation.md), étape 5                                                                             |

- **Le contrôle de formule est fait par le serveur seul.** En 3.6.1, `InviteFriendPresenter` ne lit aucun abonnement avant l'appel : il ne vérifie que l'entrée `PROMOCODE` (présente, `enable`) et le solde, puis affiche le refus que le serveur renvoie (`Error.isInvalidSubscription`, écran « Pour inviter un ami vous devez avoir un abonnement en cours de validité. »).
- **Le ticket ami complète une formule, il n'en tient pas lieu** : il sert à libérer un second vélo, pour une autre personne, à côté de celui que la formule du compte libère déjà.
- **Non vérifié** : si un ticket court (`ST`) en cours suffit au serveur, ou s'il exige un abonnement long (`LT`). Le message dit « abonnement » ; le parrainage, lui, exige explicitement « un abonnement longue durée valide » (`sponsorship_error_no_valid_subscription`).

À ne pas confondre avec le **parrainage** de l'app (`account/sponsorship`, affiché si `Sponsorship.enable`) : il demande l'adresse du filleul et lance le process `CREATE_SPONSORSHIP_PROMOCODE`, sans points ; refus `lt.subscription.not.found` et `lt.subscription.found`.
