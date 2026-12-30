[← Sommaire](../../README.md#sommaire)

# 5.6 Trajets et statistiques

| Méth.  | Endpoint                                      | Auth | Description                                                                                                                                                                              | Statut  |
| ------ | --------------------------------------------- | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| `POST` | `/accounts/{id}/subscriptions/{subId}/trips`  | C+I  | **Déverrouiller un vélo**                                                                                                                                                                | ✅      |
| `GET`  | `/accounts/{id}/trips/ongoing`                | C+I  | Trajet en cours (`[]` sinon)                                                                                                                                                             | ✅      |
| `GET`  | `/accounts/{id}/trips[?status=...]`           | C+I  | Historique (les plus récents en premier) ; l'app 3.6.1 filtre `?status=FINISHED&status=ERROR&status=REVERSED`. Un trajet passé peut y perdre ses stations, puis disparaître (ci-dessous) | ✅ live |
| `GET`  | `/accounts/{id}/subscriptions/{kiwiId}/trips` | C+I  | Trajets d'un abonnement ; `200 []` en direct pour un ticket « 1 trajet » échu (15/10/2026), liste non vide jamais vue                                                                    | 📚      |
| `POST` | `/accounts/{id}/trips/{tripId}/rate`          | C+I  | Noter le vélo (5 points de fidélité)                                                                                                                                                     | 📱      |
| `GET`  | `/accounts/{id}/stats?...`                    | C+I  | Statistiques agrégées                                                                                                                                                                    | ✅      |

**Exemples :**

```bash
A="https://api.cyclocity.fr/contracts/lyon/accounts/$ACCOUNT_ID"; V='Accept: application/vnd.trip.v6+json'
curl -s -X POST "$A/subscriptions/$SUB_ID/trips" -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY" -H 'Content-Type: application/vnd.trip.v6+json' \
  -d '{"stationNumber":2002,"standNumber":1,"bikeNumber":20449,"typeFrom":"SMARTPHONE"}'   # -> {"transactionState":"OK"}
watch -n 5 "curl -s '$A/trips/ongoing' -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY" -H '$V'"                                       # polling
curl -s "$A/trips" -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY" -H "$V" | jq '.[0]'
curl -s "$A/stats?period=WEEK&startDate=2026-03-01T23:00:00&endDate=2026-03-08T22:59:59&statsType=TRIPS_COUNTS&statsType=TRIPS_DURATIONS&statsType=TRIPS_REWARDS" \
  -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY" -H 'Accept: application/vnd.stats.v1+json'
```

**Déverrouillage** : toutes les valeurs proviennent de `GET /bikes?stationNumber=...` :

```http
POST /contracts/lyon/accounts/{id}/subscriptions/{subscriptionId}/trips
Authorization: Taknv1 ...
Identity: ...
Content-Type: application/vnd.trip.v6+json

{ "stationNumber": 2002, "standNumber": 1, "bikeNumber": 20449, "typeFrom": "SMARTPHONE" }
```

-> `200 { "transactionState": "OK" }`. `{subscriptionId}` = `id` d'un abonnement courant non verrouillé (`?isLocked=0&periods=CURRENT&type=ST|LT`). Si aucun abonnement valide, l'app propose l'offre `default.short.term.offer.id` (75171).

Les en-têtes ci-dessus sont ceux de l'app Android 3.6.1 (`ug/s`, lue le 23/10/2026) : le seul `Content-Type: application/vnd.trip.v6+json`, **sans `Accept`**, les champs dans l'ordre du constructeur `ReleaseBikeRequest`. La 3.3.10 (`tg/s`) envoyait le même corps en `Content-Type: application/vnd.trip.v5+json`, et la capture iOS de la session 8 y ajoutait `Accept: application/vnd.trip.v5+json` : le serveur accepte les trois. La réponse ne porte que `transactionState`, seul champ de `ReleaseBikeResponse`. Les trois nombres sont des `Integer` nullables : `standNumber` est absent pour un vélo de station virtuelle ([§ 5.2](stations-velos.md)), ce qui n'arrive pas à Lyon.

**La requête ne porte aucune position.** Le serveur ne peut donc pas vérifier que l'utilisateur se tient devant la borne : seul le client l'empêche de libérer un vélo à distance, qu'un autre pourrait emporter sur son compte.

**Ce que fait l'app Android avant le `POST`** (use case `il/g$a`, lu dans l'APK 3.3.10, jamais capturé tel quel) :

1. Trois contrôles locaux : l'utilisateur est connecté, le compte n'est pas verrouillé (`isLocked` de `GET /accounts/{id}`), le moyen de paiement est valide (`paymentValid` de `GET /accounts/{id}/payment`, [§ 5.7](paiement.md)). Sinon, une boîte de dialogue dédiée et aucun appel.
2. Sauf si la feature `geolocation.check.disabled` vaut `true` : une position fraîche (GPS coupé : l'app ouvre les réglages ; permission refusée : « Vous devez être géolocalisé afin de pouvoir libérer un vélo. »). La distance à la station — position de `GET /stations/{n}`, à défaut celle de l'open data — ne doit pas dépasser `bike.release.distance` (200 m), sinon : « Vous y êtes presque ! Approchez-vous à moins de 200m d'une station pour pouvoir libérer un vélo. »
3. `GET /accounts/{id}/subscriptions?periods=CURRENT&typeList=ST&typeList=LT&isLocked=false` (`vnd.subscription.v6`, **une seule requête**, là où l'écran station en envoie deux avec `type=`, [§ 7.2](../app-officielle.md#72-écran-station-avant-déverrouillage)), puis `GET /offers`. L'app garde les abonnements non `locked` qui ont au moins une période. Aucun : l'offre `default.short.term.offer.id`, ou à défaut l'écran des offres. Un seul : il est pris. Plusieurs : l'utilisateur choisit.
4. Le `POST`, avec `typeFrom: SMARTPHONE`.

**Ce qu'elle affiche après** (`StationActivity`, `kq/j`). Sur `OK` : « Votre vélo vous attend au point d'attache n° 12 ! » et « Pour le retirer, appuyez sur le bouton situé sur le point d'attache. », avec un compte à rebours de 60 s qui ramène à la carte. L'écran ne polle rien lui-même : `trips/ongoing` est relu par le polling général. Sur tout autre `transactionState` (`res/values-fr/strings.xml`) :

| `transactionState` | Message                                                              |
| ------------------ | -------------------------------------------------------------------- |
| `ABORT`            | « La libération du vélo a été annulée. »                             |
| `NOK`              | « La libération du vélo a échoué. »                                  |
| `TIME_OUT`         | « Le point d'attache n'a pas répondu à temps pour libérer le vélo. » |
| `NOT_CONNECTED`    | « Aucun vélo n'est connecté à la borne… »                            |
| tout autre état    | « La libération du vélo a échoué pour une raison inconnue… »         |

**Refus métier** : le corps d'erreur standard ([§ 4.2](../conventions.md#42-erreurs-et-dépannage)) porte un `code` que l'app traduit (`ci/g`, tag `ApiErrorCodes`). Un seul a été capturé (`trips.exception.invalid.customer.credit`, `403`, ci-dessous) : le statut HTTP des autres n'est pas connu.

| `code`                                            | Message de l'app                                                |
| ------------------------------------------------- | --------------------------------------------------------------- |
| `trips.exception.invalid.customer.maxBikesRented` | « Impossible de libérer le vélo, un autre trajet est en cours » |
| `kiwi.exception.customer.rent.time.limit`         | « Délai entre deux courses non écoulé. »                        |
| `kiwi.exception.customer.insuffisant.right`       | « Abonnement hors validité. »                                   |
| `kiwi.exception.customer.paymentmode.not.valid`   | « Veuillez mettre à jour votre mode de paiement. »              |
| `kiwi.exception.no.release.bike`                  | « Problème technique lors de la libération de vélo. »           |
| `trips.exception.invalid.customer.credit`         | reconnu, sans message propre (message générique)                |
| `trips.exception.release.already.requested`       | ajouté en 3.7.1, message ci-dessous                             |

**Une libération en cours bloque la suivante : `400 trips.exception.release.already.requested`.** Le code est observé en production les 20 et 21/11/2026 ; l'app Android ne le traduit qu'à partir de la 3.7.1 (lue le 08/12/2026), par « Il y a déjà une tentative de libération en cours avec votre abonnement. Veuillez réessayer dans quelques minutes ou sélectionner une autre offre. » Après un `POST .../trips`, que sa réponse soit `OK` ou `NOK`, toute autre libération du compte est refusée pendant environ 60 s : dernier refus relevé à 59,5 s, libération acceptée à 61 s. Un refus ne prolonge pas ce délai. Il se ferme peut-être plus tôt quand le vélo quitte sa borne (non mesuré).

**Un ticket « 1 trajet » qui a servi est refusé par `403 trips.exception.invalid.customer.credit`**, mais rien d'autre ne le dit (observé le 04/11/2026). Un ticket de l'offre 75171 (« Vélo'v 1 trajet ») acheté depuis l'app, un trajet terminé dans la foulée ; le lendemain, période encore ouverte : `statuses: []`, `isLocked: false`, et `GET /subscriptions?periods=CURRENT&isLocked=false` le rend toujours. Seul `GET /trips` (un trajet `FINISHED` dont le `subscriptionId` est celui du ticket) permet de le savoir avant d'appeler la libération.

Un code absent de cette table a été observé le 06/10/2026 : `404 {"code":"trips.exception.bookings.already.reserved","message":"Bike reserved by another user"}`, en libérant un vélo réservé par un autre usager (`AVAILABLE` et `isReserved: true`, [§ 5.9](reservation.md)). L'app Android l'affiche avec le message générique : ni la 3.6.1 ni la 3.7.1 n'en ont de propre.

**Le même code peut refuser le vélo qu'on a soi-même réservé.** Observé le 22/10/2026 : un compte réserve un vélo électrique (`POST /bookings` réussi), puis le libère sept minutes plus tard, réservation encore en cours. Les quatre essais reçoivent `404 trips.exception.bookings.already.reserved`, « Bike reserved by another user ». Le compte n'avait qu'un abonnement : la réservation et la libération portaient le même `{subscriptionId}`. Le corps était celui de l'app officielle, et le même client avait libéré huit vélos réservés de la même façon entre le 08/10 et le 22/10, dont deux le jour même. Aucune requête ne contourne ce refus : l'app officielle n'envoie rien de plus pour un vélo réservé ([§ 5.9](reservation.md)). Cause inconnue, côté serveur.

Après le `200`, la borne libère le vélo quelques secondes ; si le vélo n'est pas retiré, elle se reverrouille et **aucun trajet n'est créé** (`trips/ongoing` reste `[]`). L'app **polle `trips/ongoing` toutes les ~5-10 s** ; ~10 s après le décrochage le trajet apparaît :

```json
[
  {
    "id": "3a4b5c6d-...",
    "subscriptionId": "5e6f7a8b-...",
    "subscriptionRef": "12345678",
    "contractName": "lyon",
    "accountId": "...",
    "status": "STARTED",
    "bikeNumber": 20449,
    "startDateTime": "2026-03-02T09:32:14",
    "startStation": 2002,
    "startStand": 1,
    "reducedPrice": 0,
    "litigious": false,
    "isSpecial": false,
    "isRated": false,
    "token": "ABCDEFGHIJABCDEFGHIJ",
    "bikeType": 0,
    "origin": 4,
    "createdAt": "2026-03-02T09:32:08.604245",
    "updatedAt": "2026-03-02T09:32:16.677324"
  }
]
```

À la restitution, `trips/ongoing` -> `[]` et `GET /trips` contient le trajet `FINISHED` :

```json
{
  "id": "3a4b5c6d-...",
  "movementRef": "170000000",
  "subscriptionId": "...",
  "subscriptionRef": "12345678",
  "contractName": "lyon",
  "accountId": "...",
  "status": "FINISHED",
  "bikeNumber": 20449,
  "startDateTime": "2026-03-02T09:32:14",
  "startStation": 2002,
  "endDateTime": "2026-03-02T09:34:34",
  "endStation": 2001,
  "startStand": 1,
  "endStand": 12,
  "duration": 3,
  "rewardsEarned": 0,
  "rewardsSpent": 0,
  "price": 0,
  "discount": 0,
  "reducedPrice": 0,
  "litigious": false,
  "isSpecial": false,
  "isRated": false,
  "token": "ABCDEFGHIJABCDEFGHIJ",
  "bikeType": 0,
  "origin": 4,
  "createdAt": "...",
  "updatedAt": "..."
}
```

`duration` en **minutes arrondies au supérieur** ; `bikeType` `0` = mécanique, `1` = électrique ; `price`/`discount` en centimes ; `token` = code du trajet ; `origin: 4` = smartphone (valeur constante observée) ; `isRated` pilote l'invitation à noter le vélo (règle rewards `RATE_BIKE`). Statuts de trajet connus (VLSKit) : `REQUESTED, STARTED, FINISHED, REJECTED, TIMEOUT, PAUSED, AUTO_FINISHED, ERROR, WARNING, REVERSED` (`GET /trips?status=` filtre) ; champs supplémentaires possibles : `startStationName`, `endStationName`, `elecTripsNb`, `overchargeMaxTrips`, `overchargeAmount`. `transactionState` du déverrouillage : `NOT_CONNECTED, UNKNOW, UNSTARTED, RUNNING, OK, NOK, ABORT, TIME_OUT` ; `typeFrom` : `UNKNOWN, STATION_WITH_CREDENTIALS, STATION_WITH_BADGE, WEB, SYSTEM, SMARTPHONE, CARD`.

**Version `v6` du media-type** : depuis l'app 3.6.1 (sept. 2026, iOS et Android : `ug/s`), `GET /trips` et `GET /trips/ongoing` sont demandés avec `Accept: application/vnd.trip.v6+json`, et le serveur répond dans ce type. La session 13 n'a capturé que des listes vides (`[]`). Vérifié live le 15/09/2026 sur un compte sans trajet : les deux `Accept` répondent `200` avec le type demandé en écho. Le 15/10/2026, sur un compte qui avait des trajets, `GET /trips` a rendu la même réponse, au champ près, en `v5` et en `v6` : aucune différence de shape n'est connue à ce jour. Le filtre `status` est répétable : l'app liste l'historique avec `?status=FINISHED&status=ERROR&status=REVERSED`. Les trajets facturés se relisent aussi, avec leur détail (noms de stations, surcoût électrique), dans `GET /sales?infoType=TRIP` ([§ 5.7](paiement.md)), et y restent quand `GET /trips` les a dépouillés ou perdus (ci-dessous).

**L'historique de `GET /trips` se dégrade bien avant les seuils de la configuration.** Le contrat annonce une anonymisation à 180 jours et une purge à 780 (`anonymization.threshold` et `purge.all.trips.threshold`, [§ 9](../configuration-lyon.md)). Un relevé live du 15/10/2026, sur un compte abonné aux seuls tickets « 1 trajet », montre les deux étapes bien plus tôt :

- **Un trajet de 12 jours sortait sans lieu ni vélo.** Ce trajet `FINISHED` n'avait plus que 22 champs, contre 28 dans l'exemple ci-dessus : manquaient `movementRef`, `bikeNumber`, `startStation`, `startStand`, `endStation` et `endStand`. Restaient `accountId`, `bikeType`, `contractName`, `createdAt`, `discount`, `duration`, `endDateTime`, `id`, `isRated`, `isSpecial`, `litigious`, `origin`, `price`, `reducedPrice`, `rewardsEarned`, `rewardsSpent`, `startDateTime`, `status`, `subscriptionId`, `subscriptionRef`, `token` et `updatedAt`. La réponse est la même en `Accept: application/vnd.trip.v5+json` et en `v6` : ce n'est pas une affaire de version. Le seuil de 180 jours ne l'explique pas ; hypothèse non vérifiée, le trajet est anonymisé à l'échéance de l'abonnement court (`ST`) qui l'a porté. Les clients officiels affichent alors un trajet sans stations.
- **Des trajets d'environ 13 mois ne sortaient plus du tout**, bien en deçà des 780 jours de la purge : ni par `GET /trips` filtré sur `status`, ni sans filtre, ni en `v6`, ni avec `?page=0&size=200`, ni par `GET /subscriptions/{subId}/trips`, qui répond `200 []` pour un ticket échu qui en avait porté un.
- **`GET /sales?infoType=TRIP&natures=CONSUMPTION` gardait ces mêmes trajets en entier** ([§ 5.7](paiement.md)) : stations, noms de station, bornes, vélo et heures, y compris pour ceux que `GET /trips` avait dépouillés ou ne rendait plus. Mais seul un trajet payant, avec consommation, a une vente : un trajet compris dans la formule n'en a pas, et il n'est plus retrouvable nulle part une fois sorti de `GET /trips`.

Un client qui veut un historique complet doit donc traiter `bikeNumber`, `movementRef`, les stations et les bornes comme optionnels, garder lui-même ce que `GET /trips` lui rend tant qu'il le rend, et compléter les trajets payants par `GET /sales`. Les liens qui rattachent un trajet anonymisé à sa vente, à son prélèvement, à son ticket et à ses points sont au [§ 5.7](paiement.md).

**Noter le vélo** : l'invitation n'est **pas** un push. Aucun des types de notification de l'app (`RIDE_START`, `RIDE_END`, `LONG_TRIP`, `FORGOTTEN_BATTERY`, `STATION_EVENT`) ne la déclenche ; c'est le champ `isRated: false` du dernier trajet, relu au retour dans l'app, qui l'affiche. La notation crédite **5 points** de fidélité (règle `RATE_BIKE`, [§ 5.8](recompenses.md)) et n'est possible qu'une fois par trajet.

```http
POST /contracts/lyon/accounts/{accountId}/trips/{tripId}/rate
Authorization: Taknv1 ...
Identity: ...
Content-Type: application/vnd.trip.v6+json

{ "bikeId": 20449, "recommended": false, "contract": "lyon", "rating": 30 }
```

-> `200`, le même objet en écho. C'est le corps de l'app Android 3.6.1 (📱, modèle `Rate` de `ug/c`, lu le 23/10/2026) : `Content-Type: application/vnd.trip.v6+json` seul, sans `Accept`.

| Champ         | Type             | Sens                                                                                                                                                                                                   |
| ------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `bikeId`      | entier           | **numéro** du vélo (`bikeNumber` du trajet), pas son UUID                                                                                                                                              |
| `recommended` | booléen          | l'UI officielle est binaire (« Je recommande ce vélo » / « Je déconseille ce vélo »), pas une note en étoiles                                                                                          |
| `contract`    | chaîne           | `lyon`                                                                                                                                                                                                 |
| `rating`      | entier ou `null` | `null` pour un vélo recommandé ; sinon le `rating` du motif choisi dans `GET /defect-type-groups` ([§ 5.1](contrat.md)), **30 ou 60** à Lyon. Part `null` compris, le modèle n'a pas de `@JsonInclude` |

La 3.3.10 envoyait à la place `cdrCode`, le `code` d'un motif de `GET /defect-types` (`DT_DECLARED_314`…), en `Content-Type: application/vnd.trip.v5+json`.

Effet visible ensuite : le vélo porte un `rating: { value, count, lastRatingDateTime }` dans `GET /bikes` ([§ 5.2](stations-velos.md)). **`value` n'est pas un pourcentage de recommandation** : c'est la moyenne de votes qui valent chacun **100, 60 ou 30**. Relevé sur tout le parc le 22/09/2026 (17 653 fiches) : les vélos à un seul avis ne prennent que ces trois valeurs (100 : 74 %, 60 : 13 %, 30 : 12 %), ceux à deux avis 45, 65 ou 80 — les moyennes deux à deux. 100 correspond à `recommended: true` ; 60 et 30 sont les deux degrés de « je déconseille » : le `rating` que la 3.6.1 envoie, celui du motif choisi (`GET /defect-type-groups`, [§ 5.1](contrat.md) : « Freine mal », « Freine pas », « À plat », « Ne démarre pas » et « Se coupe » valent 30, les 21 autres 60). La moyenne ne suffit donc pas à retrouver le nombre de votes négatifs, seulement un encadrement : entre `(100 - value) × count / 70` et `(100 - value) × count / 40`. Un vélo jamais noté porte `rating: { count: 0 }`, sans `value` ni `lastRatingDateTime`.

**La note repart de zéro à chaque contrôle en atelier.** `rating` ne couvre que les votes reçus depuis `lastControlDateTime` : ce n'est pas l'historique du vélo. Rien ne l'annonce ; c'est déduit du parc complet le 22/09/2026, sur les vélos ayant roulé dans les 3 derniers jours :

| Depuis `lastControlDateTime` | Vélos | `count` médian |
| ---------------------------- | ----- | -------------- |
| < 1 jour                     | 493   | 0              |
| 1 à 2 jours                  | 374   | 9              |
| 4 à 7 jours                  | 946   | 27             |
| 14 à 30 jours                | 1 096 | 99             |
| 30 à 60 jours                | 369   | 226            |

Et pour 99,3 % des vélos notés, `lastRatingDateTime` est postérieur à `lastControlDateTime`. Conséquences pour un client :

- une sortie d'atelier se voit sans historique : `lastControlDateTime` avance et `count` retombe à 0 ;
- `checked: true` dit la même chose de façon explicite : le vélo a été contrôlé et aucun avis n'est arrivé depuis. Les clients officiels l'affichent **« Révisé »** à la place des étoiles — une coche verte sur le site (`vls-station-bike-item`, clé i18n `MAPPING.SIDE-BAR.CHECKED`), la chaîne `bike_rating_checked` dans l'app Android. Le drapeau tombe au premier avis et ne dépend d'aucune durée : relevé du 23/09/2026 sur tout le parc, aucun des 2 421 vélos `checked` n'a d'avis, et 98 % des 2 314 vélos contrôlés restés sans avis sont `checked`, y compris ceux dont le contrôle remonte à plus de 30 jours. Les 2 % restants se concentrent sur des contrôles de moins de 5 jours : un décalage de mise à jour, vraisemblablement. `nextCheck` n'y joue aucun rôle ;
- une dégradation se lit entre deux relevés du même vélo, à contrôle inchangé : `(value₂ × count₂ − value₁ × count₁) / (count₂ − count₁)` est la moyenne des votes arrivés entre les deux ; comparer les `value` successives ne suffit pas, les votes récents y sont dilués ;
- `value` est arrondi à deux décimales : au-delà de quelques centaines d'avis, l'erreur (± 0,005 × `count` sur la somme) brouille un vote isolé. Et 10 à 30 % des sommes `value × count` ne tombent pas sur un multiple de 10 : d'autres valeurs de vote que 100, 60 et 30 existent peut-être.

**« Je déconseille » fait deux appels, dans cet ordre** (📱 3.6.1, `TripDefectsFragment`, `uq/w`, `uq/g`) :

1. l'écran des motifs fait choisir un **groupe** (« Frein »), puis un **motif** de ce groupe (« Freine mal »), avec un commentaire — exigé quand le motif porte `isCommentMandatory` — et la demande de retrait du vélo ; Valider lance le process `CREATE_BIKE_DEFECT` ([§ 6.4](process.md#64-signaler-un-défaut-de-vélo--create_bike_defect-)) avec l'`id` du motif ;
2. seulement si ce process réussit, il se ferme en rendant le `rating` du motif, et l'écran de fin de trajet envoie `/rate` avec `recommended: false` et ce `rating`.

Un échec du process n'envoie donc aucune note. « Je recommande » ne fait que l'appel `/rate`, `rating: null`. L'app laisse **3 heures** après la fin du trajet pour noter (`ratingExpirationMessage` : « vous disposez d'un délai de 3 heures pour évaluer votre vélo »).

Route non exercée en capture : les 13 sessions ne contiennent aucun appel à `/rate` ni aucun trajet avec `isRated: true`. Méthode, chemin, media-type et forme du corps sont lus dans les interfaces Retrofit de l'app Android, 3.3.10 puis 3.6.1 (statut 📱). Le relevé live du 15/10/2026 montre en revanche des trajets `isRated: true` et le crédit de points qui suit leur notation ([§ 5.8](recompenses.md)).

**Statistiques** : `GET /accounts/{id}/stats` (`Accept: application/vnd.stats.v1+json`) :

| Param                   | Valeurs                                                                                                |
| ----------------------- | ------------------------------------------------------------------------------------------------------ |
| `startDate`, `endDate`  | ISO 8601 (l'app envoie des bornes en UTC, ex. `2026-02-22T23:00:00` -> `2026-03-01T22:59:59`)          |
| `period`                | `WEEK` (valeurs `MONDAY`...`SUNDAY`), `MONTH` (`"1"`...`"31"`), `YEAR` (`JANUARY`...`DECEMBER`)        |
| `statsType` (répétable) | `TRIPS_COUNTS`, `TRIPS_COUNTS_MECA`, `TRIPS_COUNTS_ELEC`, `TRIPS_DURATIONS` (minutes), `TRIPS_REWARDS` |

Réponse `200` : `[{ "statsType": "TRIPS_COUNTS_MECA", "periodTotal": 1, "periodicity": "WEEK", "values": { "MONDAY": 0, "TUESDAY": 0, "WEDNESDAY": 1, ... } }, ...]`.
Aucun trajet sur la période -> `404 { "code": "stats.exception.stats.not.found", "message": "No stats found" }` (l'app remonte les années une à une jusqu'à trouver des données).
