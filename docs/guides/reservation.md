[← Sommaire](../../README.md#sommaire)

# 5.9 Réservation d'un vélo (📱)

| Méth.  | Endpoint                  | Auth | Description                                                     | Statut |
| ------ | ------------------------- | ---- | --------------------------------------------------------------- | ------ |
| `GET`  | `/accounts/{id}/bookings` | C+I  | Réservations en cours du compte (`[]` sans réservation)         | ✅     |
| `POST` | `/accounts/{id}/bookings` | C+I  | Réserver un vélo accroché à une borne, pour 15 min et 10 points | 📱     |

Le binaire Android 3.3.10 ne déclare ni `DELETE` ni `PATCH` sur cette ressource : une réservation ne s'annule pas depuis l'app. Elle expire, ou se consomme en libérant le vélo.

```http
POST /contracts/lyon/accounts/{accountId}/bookings
Content-Type: application/json; charset=UTF-8
Authorization: Taknv1 {clientToken}
Identity: {accessToken}
```

```json
{
  "stationId": "00000000-0000-0000-0000-000000000000",
  "stationNumber": 2002,
  "standNumber": 12,
  "subscriptionId": "00000000-0000-0000-0000-000000000000",
  "bikeId": "00000000-0000-0000-0000-000000000000"
}
```

| Champ            | Valeur                                                                                                                     |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `stationId`      | `id` (UUID) de la station, lu dans `GET /stations/{n}` ([§ 5.2](stations-velos.md)). Pas son numéro                        |
| `stationNumber`  | numéro de la station                                                                                                       |
| `standNumber`    | numéro de la borne. L'app refuse de réserver un vélo sans borne                                                            |
| `subscriptionId` | UUID d'un abonnement `ST` ou `LT` en cours et non verrouillé ([§ 5.5](abonnements.md))                                     |
| `bikeId`         | `id` (UUID) du vélo, lu dans `GET /bikes`. Pas son **numéro**, à l'inverse de `/trips/{tripId}/rate` ([§ 5.6](trajets.md)) |

L'interface Retrofit ne déclare **aucun en-tête** : le corps part en `application/json; charset=UTF-8` (convertisseur Jackson), sans `Accept`, les champs dans l'ordre du constructeur `CreateBooking` ci-dessus. Inchangé dans l'app 3.6.1 (`ug/d`, `cl/a`). Le `GET`, capturé sur l'app iOS avec `Accept: */*`, répond `Content-Type: application/booking+json`.

Réponse du `POST`, et forme de chaque élément du `GET` :

```json
{
  "id": "00000000-0000-0000-0000-000000000000",
  "contractName": "lyon",
  "accountId": "00000000-0000-0000-0000-000000000000",
  "subscriptionId": "00000000-0000-0000-0000-000000000000",
  "stationId": "00000000-0000-0000-0000-000000000000",
  "stationNumber": 2002,
  "standNumber": 12,
  "bikeId": "00000000-0000-0000-0000-000000000000",
  "endTime": "2026-03-02T09:47:14"
}
```

`endTime` est la fin de la réservation. Son format n'a jamais été capturé : l'exemple suppose la convention des autres dates ([§ 4.3](../conventions.md#43-formats)).

**Ce que fait l'app Android avant le `POST`** (`il/a$a`) :

1. Trois contrôles locaux : l'utilisateur est connecté, le compte n'est pas verrouillé, le moyen de paiement est valide.
2. `GET /accounts/{id}/rewards` (`vnd.rewards.v5`). Une erreur, par exemple le `404` d'un compte sans points, vaut un solde vide.
3. `GET /rewards/configurations` (`vnd.rewards.v5`). L'app y cherche l'entrée `BIKE_BOOKING` ([§ 5.8](recompenses.md)). Absente ou `enable: false` : la réservation est indisponible. Solde inférieur à son `reward` : « Vous n'avez pas encore suffisamment de points de fidélité pour réserver un vélo ».
4. Une confirmation : « Votre vélo sera réservé pendant 15mn. Cette réservation vous coûtera 10 points de fidélité. » Les 15 min viennent de la feature `bike.booking.duration` ([§ 9](../configuration-lyon.md)), les 10 points du `reward` de `BIKE_BOOKING`.
5. `GET /accounts/{id}/subscriptions?periods=CURRENT&typeList=ST&typeList=LT&isLocked=false` (`vnd.subscription.v6`), puis `GET /offers` (`vnd.offer.v2`) pour les libellés. L'app ne garde que les abonnements non `locked` qui ont au moins une période. Aucun : erreur « pas d'abonnement ». Un seul : il est pris. Plusieurs : l'utilisateur choisit.
6. Le `POST` ci-dessus.
7. « Votre vélo vous attend au point d'attache n°12 pendant 15mn. », puis la station se recharge.

L'app n'appelle rien pour débiter les points : c'est le serveur qui les retire.

**L'affichage.** L'app croise `GET /bookings` et `GET /bikes` par `bikeId` (`gh/b`) :

- un vélo `RESERVED` réservé par le compte affiche « Vite ! Votre vélo vous attend » et le temps restant jusqu'à `endTime`. Il se libère **exactement** comme un autre, par `POST .../trips` ([§ 5.6](trajets.md)) : ni l'`id` de la réservation ni son `subscriptionId` ne sont envoyés. Le modèle de l'app ne lit d'une réservation que `bikeId`, `endTime` et `standNumber` (`lh/a` en 3.3.10, `mh/a` en 3.6.1, `kj/a` en 3.7.1). Le serveur peut pourtant refuser ce vélo en `404 trips.exception.bookings.already.reserved` ([§ 5.6](trajets.md), observé le 22/10/2026) ;
- un vélo `RESERVED` sans réservation du compte affiche « Réservé par un utilisateur ». L'app refuse de le libérer sans appeler l'API ;
- une fois `endTime` passé, l'app tient la réservation pour expirée, même si le vélo porte encore le statut `RESERVED`.

**Ce croisement ne voit plus les réservations en station.** Un vélo réservé y reste `AVAILABLE` et porte `isReserved: true`, champ de `bikes.v4` que l'app, en `v3`, ne reçoit pas ([§ 5.2](stations-velos.md), mesuré le 07/10/2026). Elle propose donc de réserver ou de libérer un vélo déjà réservé par un autre usager, et le serveur refuse. Un client doit tenir pour réservé un vélo `RESERVED`, **ou** `AVAILABLE` avec `isReserved: true`, puis l'écarter s'il ne figure pas dans `GET /bookings`. Le champ ne vaut que sur un vélo `AVAILABLE` : il reste levé sur des vélos partis ou en maintenance (parc du 01/12/2026 : 153 vélos `RENTED` et 2 `MAINTENANCE` portaient `isReserved: true`).

« Réserver ce vélo » n'est proposé que si trois conditions sont réunies : le contrat déclare la feature `bike.booking.duration` (sa seule présence suffit, la valeur n'est pas lue), le vélo est à une borne, et il n'est pas déjà réservé.

Lu dans le binaire Android 3.3.10, et relu identique dans la 3.6.1 le 23/10/2026 (qui reste en `bikes.v3`) : `tg/d` pour les routes, `CreateBooking` et `Booking` pour les corps, `il/a$a` pour le parcours, `iq/d$b` pour l'affichage. Seul le `GET` a été capturé, et seulement vide ([§ 7.2](../app-officielle.md#72-écran-station-avant-déverrouillage)). Le `POST` n'a été relevé que par ses refus, ci-dessous : sa réponse de succès n'a jamais été notée telle quelle. Il coûte des points et retire le vélo aux autres usagers pendant 15 min. La table des codes d'erreur de l'app ne contient aucun code propre aux réservations : tout échec y affiche « La réservation de votre vélo n'a pas fonctionné. » (`booking_bike_failed`), sans recharger la station. Un refus a été observé le 06/10/2026, quatre fois de suite sur un vélo réservé par un autre usager : `400 {"code":"booking.exception.bike.already.reserved","message":"The requested bike is already reserved"}`. Un second refus a été observé le 12/10/2026, quatre fois de suite, dix minutes après une réservation réussie du même compte encore en cours : `400 {"code":"bookings.exception.not.authorized","message":"The booking is not authorized"}` (notez le pluriel `bookings`). Rien ne le documente, mais aucune seconde réservation n'a abouti pendant qu'une autre courait : un compte n'a qu'**une réservation à la fois**.
