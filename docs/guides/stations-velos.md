[← Sommaire](../../README.md#sommaire)

# 5.2 Stations et vélos

| Méth.          | Endpoint                                                                                            | Auth         | Description                                                                                                                                                                                                                                                                                                                        | Statut       |
| -------------- | --------------------------------------------------------------------------------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| `GET`          | `/contracts/lyon/stations/{number}`                                                                 | C            | Détail temps réel d'une station                                                                                                                                                                                                                                                                                                    | ✅           |
| `GET`          | `/contracts/lyon/stations[?bonus=true]`                                                             | C            | Toutes les stations : sans `Accept` versionné -> `application/station+json`, mêmes champs que `vnd.station.v4` (la shape legacy `[{ label, nbBikeBases, nbBikes… }]` est retirée au 23/10/2026) ; inclut des stations de test (« DEMO UX », « CYCLOBURO », « TEST BEE ») ; avec `vnd.station.v4` et `?bonus=true` -> `[]` sur Lyon | ✅ live      |
| `GET`          | `/contracts/lyon/stations/{number}/bikes`                                                           | C            | Vélos accrochés à la station, en une forme courte (ci-dessous). `403 role.not.allowed` au client token Android, accepté avec celui du site                                                                                                                                                                                         | ✅ live      |
| `GET`          | `/contracts/lyon/stations/departure?latitude=&longitude=`, `/stations/arrival?latitude=&longitude=` | C            | `{ "valid": false }` à la position exacte de la station 2002 ; ce que `valid` contrôle est inconnu                                                                                                                                                                                                                                 | ✅ live      |
| `GET`          | `/contracts/lyon/bikes?stationNumber={n}`, `?number={bikeNumber}`, sans filtre                      | C            | Vélos d'une station / un vélo (renvoie un tableau) / **tout le parc** (17 652 entrées, ~1,3 Mo, tous statuts, voir [§ 8](../enumerations.md))                                                                                                                                                                                      | ✅ / ✅ live |
| `GET`          | `/contracts/lyon/bikes/{bikeNumber}`                                                                | C            | Un vélo, en objet et non en tableau. Accepte le numéro ou l'`id` (UUID) ; `415` sans `Accept: application/vnd.bikes.v4+json`                                                                                                                                                                                                       | ✅ live      |
| `GET`          | `/contracts/lyon/bikes/{bikeNumber}/ratings`                                                        | C            | Note d'un vélo : `{ bikeId, ratingCount, value, lastRatingDate }`. Le numéro seulement (`404` avec l'UUID) ; même `Accept` obligatoire                                                                                                                                                                                             | ✅ live      |
| `GET`          | `/contracts/lyon/bikes/ratings?id=...`                                                              | C            | Notes de vélos, exige `Accept: application/vnd.bikes.v4+json` (sinon 415/406) ; `[]` observé                                                                                                                                                                                                                                       | ✅ live      |
| `POST`         | `/contracts/lyon/accounts/{id}/trips/{tripId}/rate`                                                 | C+I          | Noter le vélo d'un trajet : `{ bikeId, recommended, contract, rating }` en `application/vnd.trip.v6+json` ([§ 5.6](trajets.md) ; `cdrCode` en `v5` dans la 3.3.10)                                                                                                                                                                 | 📱           |
| `GET`          | `/contracts/lyon/gbfs/gbfs.json`, `/gbfs/v2/...`, `/gbfs/v3/...`                                    | **aucune**   | Flux GBFS officiels (2.3 et 3.0) servis par l'API, voir [§ 10](../open-data.md)                                                                                                                                                                                                                                                    | ✅ (live)    |
| `GET`          | `/contracts/lyon/stations/{number}/info`                                                            | C            | `{ label, code, country, agency, district }` le 18/08/2026. **`404` de routage le 30/12/2026**, avec ou sans `Accept` : sans doute retirée, un second relevé doit le confirmer                                                                                                                                                     | ⚠️ live      |
| `GET` / `POST` | `/accounts/{id}/trips/{tripId}/route`                                                               | C+I          | Trace GPS du trajet (GeoJSON / points) ; l'app enregistre le GPS (`tracking_gps.enabled`)                                                                                                                                                                                                                                          | 🧩           |
| `GET`          | `https://api.jcdecaux.com/vls/v3/stations?contract=lyon&apiKey={votre clé}`                         | clé JCDecaux | **Utilisé par l'app iOS pour afficher la carte** (440 stations, rafraîchi en continu)                                                                                                                                                                                                                                              | ✅           |
| `GET`          | `/open-data-platform-webapp/vls/v3/stations`                                                        | -            | Proxy open data déclaré dans le front web ; `404` sur `api.cyclocity.fr` le 30/12/2026                                                                                                                                                                                                                                             | 🌐           |

**Exemples :**

```bash
curl -s "https://api.cyclocity.fr/contracts/lyon/stations/2002" -H "Authorization: Taknv1 $TAKN" -H 'Accept: application/vnd.station.v4+json' | jq .availabilities.main
curl -s "https://api.cyclocity.fr/contracts/lyon/stations/2002" -H "Authorization: Taknv1 $TAKN"                       # sans Accept versionné -> application/station+json, mêmes champs que v4
curl -s "https://api.cyclocity.fr/contracts/lyon/bikes?stationNumber=2002" -H "Authorization: Taknv1 $TAKN" -H 'Accept: application/vnd.bikes.v3+json' | jq '.[] | {number, standNumber, type, battery}'
curl -s "https://api.cyclocity.fr/contracts/lyon/bikes?number=20449" -H "Authorization: Taknv1 $TAKN" -H 'Accept: application/vnd.bikes.v4+json'
curl -s "https://api.cyclocity.fr/contracts/lyon/bikes" -H "Authorization: Taknv1 $TAKN" -H 'Accept: application/vnd.bikes.v4+json' | jq 'group_by(.status) | map({(.[0].status): length}) | add'   # tout le parc (~1,3 Mo)
curl -s "https://api.jcdecaux.com/vls/v3/stations?contract=lyon&apiKey=$JCDECAUX_KEY" | jq '.[0]'
curl -s https://api.cyclocity.fr/contracts/lyon/gbfs/v3/station_status.json | jq '.data.stations[0]'          # sans auth
```

**`GET /stations/2002/bikes`** (`Accept: application/vnd.station.v4+json`), valeurs d'exemple :

```json
[
  {
    "number": 20449,
    "type": "ELECTRICAL",
    "stationNumber": 2002,
    "standNumber": 12,
    "status": "AVAILABLE",
    "battery": { "type": "INTERNAL", "percentage": 87 }
  }
]
```

**`GET /stations/2002`** (`Accept: application/vnd.station.v4+json`) :

```json
{
  "id": "01390e5e-...",
  "contractName": "lyon",
  "number": 2002,
  "name": "2002 - BELLECOUR / ST EXUPÉRY",
  "open": true,
  "connected": true,
  "connectionState": "CONNECTED",
  "maintenance": false,
  "active": true,
  "furnitureId": { "country": 0, "agency": 8, "district": 1 },
  "capacity": { "main": 40, "overflow": 0 },
  "bonus": false,
  "address": "PLACE BELLECOUR Côté rue Lintier",
  "location": { "latitude": 45.758149, "longitude": 4.830428 },
  "hasShape": false,
  "overflow": false,
  "availabilities": {
    "main": {
      "stands": 11,
      "bikes": {
        "mechanical": 17,
        "electrical": 12,
        "electricalInternalBattery": 12,
        "electricalRemovableBattery": 0
      }
    },
    "overflow": {
      "stands": 0,
      "bikes": {
        "mechanical": 0,
        "electrical": 0,
        "electricalInternalBattery": 0,
        "electricalRemovableBattery": 0
      }
    }
  },
  "lastComm": "2026-02-25T02:09:34",
  "paymentTerminal": false,
  "metricsEnabled": true,
  "createdAt": "2018-12-10T21:30:25.065",
  "updatedAt": "2026-02-25T16:01:22.726558"
}
```

**`GET /bikes?stationNumber=2002`** (`Accept: application/vnd.bikes.v3+json`) -> tableau :

```json
{
  "id": "5732c21f-...",
  "number": 22743,
  "contractName": "lyon",
  "type": "MECHANICAL",
  "frameId": "LP18130420",
  "stationNumber": 2002,
  "standNumber": 40,
  "status": "AVAILABLE",
  "statusLabel": "Accroché",
  "hasBattery": false,
  "hasLock": false,
  "rating": { "value": 100.0, "count": 4, "lastRatingDateTime": "2026-02-24T22:47:54.198684" },
  "checked": false,
  "createdAt": "2018-12-10T22:09:17.651776",
  "updatedAt": "2026-02-25T16:01:22.738007709",
  "lastDataFrameDate": "2026-02-24T12:43:28",
  "bikeBatteryMv": 2792,
  "bikeTopSwVersion": "002.017",
  "bikeTopHwVersion": "C",
  "zedSwVersion": "004.003"
}
```

**Quel compteur voit un vélo en premier.** Relevés du 01/12/2026 sur quatre stations à fort trafic, lues toutes les 6 à 8 s (84 lectures, 43 mouvements) : `num_vehicles_available` du GBFS ([§ 10.1](../open-data.md#101-gbfs-jcdecaux-servi-par-lapi-cyclocity-elle-même)) vaut le nombre de vélos `AVAILABLE` et non réservés de `GET /bikes?stationNumber=`, à la lecture près. `GET /stations/{n}` donne le même chiffre, sauf sur un **retour**, qu'il compte parfois plus tard que le GBFS : de 6 à 44 s dans un relevé, 8 s dans l'autre, un retour sur trois ; jamais plus tôt. Les départs et les réservations sortent dans la même lecture des deux côtés. La liste `GET /stations` suit `GET /stations/{n}` (0,1 % de lectures différentes sur 20 stations pendant 5 min). L'open data JCDecaux ([§ 10.2](../open-data.md#102-jcdecaux-developer-developerjcdecauxcom)) est loin derrière : 36 s de retard médian, 223 s au pire, sur les mêmes stations.

**Un vélo tout juste rendu passe par un état intermédiaire.** En `bikes.v4`, il sort d'abord avec son `stationNumber` mais `status: RENTED`, `statusLabel: "Loué"`, puis devient `AVAILABLE` / « Accroché » à la lecture suivante (moins de 8 s ; 4 retours sur 9). Le GBFS le compte dès la première. En `bikes.v3`, le même état a été vu `status: AVAILABLE` avec `statusLabel: "Loué"`. **`v3` et `v4` ne disent pas non plus une réservation de la même façon** : `v3` rend `status: RESERVED` (libellé « Accroché ») là où `v4` laisse `AVAILABLE` et lève `isReserved`. Les deux versions n'ont pas été lues côte à côte au même instant.

**Les vélos hors service n'y figurent pas.** Le 28/09/2026, sur six stations où le GBFS comptait de 1 à 2 vélos accrochés mais indisponibles (`num_vehicles_disabled`, [§ 10.1](../open-data.md#101-gbfs-jcdecaux-servi-par-lapi-cyclocity-elle-même)), `GET /bikes?stationNumber=` n'a rendu que des vélos `AVAILABLE`, et un tableau vide là où aucun n'était disponible. Pour savoir qu'une station porte des vélos en panne, seul le GBFS le dit, sans leur numéro.

`GET /stations/{n}` **sans** `Accept` versionné renvoyait une shape legacy qui contenait encore la liste des vélos : `{ label, open, connected, code, country, agency, district, nbBikeBases, nbBikes, bikes: [{ bikeType, bikeBaseNo, bikeNo, bikeAvailable }], bonus }`. **Retirée au 23/10/2026** (relevé par les tests live) : sans `Accept`, la réponse est en `application/station+json`, avec exactement les champs de `vnd.station.v4` et sans la liste des vélos ; la liste `GET /stations` suit le même changement. Les vélos d'une station se lisent par `GET /bikes?stationNumber=`.

Vélos électriques : `type: "ELECTRICAL"`, `hasBattery: true`, `battery: { percentage, type, level }` avec `type` à `INTERNAL` ou `REMOVABLE`, plus `motorControllerSwVersion/HwVersion`, `bmsSwVersion`. Seuils d'affichage batterie dans les features (`BATTERY.HIGH/LOW.THRESHOLD.ELECTRICAL` = 60 % / 10 %). `level` est un palier calculé, `ceil(percentage / 25)` : 0 à vide, puis 1 à 4 par quart (vérifié sur les 4 061 vélos électriques du parc le 23/09/2026) ; l'app Android dessine un palier par `level` de 0 à 4 et une pile en erreur (`ic_pile_error`) à partir de 5 ; le site n'affiche l'icône que pour un `level` entre 0 et 5. Les deux clients ne montrent la batterie que d'un vélo `INTERNAL` : celle d'un `REMOVABLE` n'est jamais affichée. **`percentage` n'est pas toujours un pourcentage** : 353 vélos ce jour-là, dont 331 `REMOVABLE`, portaient des valeurs de 2 059 à 3 691, et donc un `level` de 83 à 148 par la même formule — une tension en millivolts, vraisemblablement. Écarter toute valeur hors de 0-100. Aucun client officiel ne lit `percentage` : l'app Android et le site n'utilisent que `level`. `number` (entier) est le numéro à utiliser pour déverrouiller ; `frameId` est le numéro de cadre. `rating` est la note des usagers (moyenne de votes à 100, 60 ou 30, [§ 5.6](trajets.md)). Sur le parc sans filtre, `status: AVAILABLE` ne dit pas qu'un vélo roule : le 22/09/2026, 14 564 fiches étaient `AVAILABLE` ou `RENTED` mais 4 798 seulement avaient un `lastTripDateTime` de moins de 30 jours ; les autres sont des fiches dormantes du référentiel. Le vélo n° 1 (`MECHANICAL`, sans station) cumule plus de 5 600 avis : un numéro de test ou par défaut, à écarter de toute statistique. Dates d'entretien, présentes sur une partie du parc seulement : `lastControlDateTime` (dernier contrôle, qui remet `rating` à zéro, [§ 5.6](trajets.md)) et `nextCheck`, fixé à contrôle + 5 jours ; `lastRevisionDateTime` (révision complète) et `nextReview`, fixé à révision + 730 jours ; `lastTripDateTime`, le dernier trajet — le seul champ qui dise si un vélo roule vraiment. `checked` s'affiche « Révisé » ([§ 5.6](trajets.md)) : il marque un vélo contrôlé qui n'a reçu aucun avis depuis. Un vélo hors station porte `stationNumber = 101010` (feature `bike.station.disabled`). **Champs propres à `bikes.v4`** (le site ; l'app mobile demande `v3`, sans eux) : `isReserved`, `energySource`, les quatre dates d'entretien et `lastTripDateTime`. Comparé le 24/09/2026 sur une même station : `v4` rend tous les champs de `v3` et ces sept-là en plus, rien de moins — un client qui veut qualifier l'état d'un vélo a donc intérêt à demander `v4`. **`application/vnd.bikes.v5+json` répond aussi `200`** (balayage des versions du 29/10/2026) — `v1` à `v5` sont tous acceptés, `v6` renvoie `406` ; ce que `v5` ajoute à `v4` n'a pas été relevé, et aucun client officiel ne la demande (l'app mobile est en `v3`, le site en `v4`). **`isReserved` dit qu'un vélo est réservé, et c'est la seule façon de le savoir en station** : une réservation laisse le statut à `AVAILABLE` (`statusLabel` « Accroché ») et lève `isReserved`. Le 07/10/2026 à 17 h UTC, 234 vélos accrochés étaient `AVAILABLE` avec `isReserved: true`, aucun `RESERVED` ; 89 % étaient électriques, la plupart rendus depuis moins de 15 min. Suivis 5 min plus tard (relevé de 20 h 16 UTC) : sur 76 vélos dans ce cas, 46 l'étaient encore, 9 étaient revenus à `false` au même point d'attache (réservation expirée), 21 étaient partis, et 23 autres étaient apparus — le roulement de réservations de 15 min. Les 14 vélos `RESERVED` du parc étaient alors tous hors station, sans `isReserved`. Réserver ou libérer un tel vélo depuis un autre compte est refusé ([§ 5.9](reservation.md)). Aucun client officiel ne le lit : l'app Android demande `v3`, qui ne l'a pas, et ne le connaît que sur les vélos cargo (`Cargo.isReserved`). Le 23/09/2026, 880 vélos du parc entier le portaient, dont 434 `RENTED` : le champ peut rester levé quelque temps sur un vélo libéré par la personne qui l'avait réservé. `energySource` vaut `0` sur un vélo mécanique, `1` ou `2` sur un électrique ; il manque sur les 483 vélos à batterie `REMOVABLE` — ceux-là mêmes dont `percentage` déraille. Ce sont les e-Vélo'v à batterie amovible, le modèle de référence : l'abonné apporte la batterie (option `BATTERY`, [§ 5.4](offres.md)). Le 24/09/2026, aucun de ces 483 vélos n'était accroché en station : 370 étaient `AVAILABLE` mais sans `stationNumber`, et `electricalRemovableBattery` valait 0 sur toutes les stations. Aucun client ne le lit. `hasLock` vaut `false` sur tout le parc lyonnais (17 651 vélos) et n'apporte rien à Lyon. L'app Android le lit avec un objet `lock: { latitude, longitude, batteryPercentage }` — un cadenas connecté et géolocalisé — qu'aucun écran n'affiche.

**Ce qu'est un vélo à batterie `REMOVABLE`** : un e-Vélo'v dont la batterie n'est pas sur le vélo. L'abonné la reçoit avec l'option « e-Vélo'v (batterie amovible) » (offre 599360, type `BATTERY`, 7 €/mois, adossée au support 75860, [§ 5.4](offres.md)), la charge chez lui et l'emboîte lui-même ; le cadre est rouge, comme celui d'un mécanique, et non vert. Sans la batterie, le vélo roule sans assistance — c'est pourquoi un client a intérêt à le présenter comme un mécanique plutôt que comme un électrique, et pourquoi aucune charge n'est à en tirer (`percentage` y porte des millivolts, ci-dessus). Rien dans l'API ne réserve ces vélos aux détenteurs de l'option : le `POST /bookings` ([§ 5.9](reservation.md)) n'envoie que `bikeId` et un `subscriptionId` de type `ST` ou `LT`, et le déverrouillage ([§ 5.6](trajets.md)) ne regarde pas non plus le type du vélo — non vérifié côté serveur, le `POST` n'ayant jamais été exercé. Le contrat lyonnais laisse `bike.electrical.removable.battery.enabled` à `false` ([§ 9](../configuration-lyon.md)) : le filtre dédié n'est pas proposé, alors que les disponibilités d'une station les comptent à part (`electricalRemovableBattery`, [§ 5.2](#52-stations-et-vélos)).

**`GET api.jcdecaux.com/vls/v3/stations`** (élément) :

```json
{
  "number": 2010,
  "contractName": "lyon",
  "name": "2010 - CONFLUENCE / DARSE",
  "address": "...",
  "position": { "latitude": 45.743317, "longitude": 4.815747 },
  "banking": true,
  "bonus": false,
  "status": "OPEN",
  "lastUpdate": "2026-03-02T13:09:30Z",
  "connected": true,
  "overflow": false,
  "shape": null,
  "totalStands": {
    "availabilities": {
      "bikes": 14,
      "stands": 7,
      "mechanicalBikes": 6,
      "electricalBikes": 8,
      "electricalInternalBatteryBikes": 8,
      "electricalRemovableBatteryBikes": 0
    },
    "capacity": 22
  },
  "mainStands": { "...": "idem" },
  "overflowStands": null
}
```

**Stations bonus et stations virtuelles.** Ni l'une ni l'autre n'a de liste ou d'endpoint à part : ce sont deux drapeaux portés par chaque station, lus dans l'app Android 3.3.10 (📱, modèles `OpenDataStation` et `Station`, mappers `yg/l` et `yg/o`).

| Station                                   | `vls/v3/stations` (carte de l'app)                                                                                 | `stations/{n}` en `vnd.station.v4`                                                                  | Ce qu'en fait l'app Android                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Bonus** (la repose rapporte des points) | `bonus: true`                                                                                                      | `bonus: true`                                                                                       | Pastille `ic_bonus` (repère de carte marqué d'un « + ») à côté du nom, sur l'écran station seulement : le repère de la carte ne change pas. En fin de trajet, la notification push porte `isBonus` et l'app écrit « en déposant votre vélo dans une station bonus, vous gagnez +N PTS » ; la règle de fidélité est `TRIP_BONUS`, 10 points ([§ 5.8](recompenses.md))                                                                                                                                                                                                                                                                                                |
| **Virtuelle** (`overflow`, débordement)   | `overflow: true`, `overflowStands: { capacity, availabilities }`, `shape: { vertices: [{ latitude, longitude }] }` | `overflow: true`, `capacity.overflow`, `availabilities.overflow`, `hasShape`, `shape: { vertices }` | Repère `ic_marker_open_overflow` à la place de `ic_marker_open`, mais seulement si la feature `overflow.enabled` est vraie ([§ 9](../configuration-lyon.md)) et la station ouverte et connectée. Sur l'écran station, un compteur de places virtuelles (`ic_places_overflow`) et une section « Station virtuelle » qui regroupe les vélos sans `standNumber`. La zone est le polygone `shape.vertices`, gardé en base locale mais dessiné par aucun écran. Rendre un vélo dans la zone (« arrêt définitif en station virtuelle ») se fait en Bluetooth, avec le verrou du vélo ([§ 5.10](bluetooth.md)) ; en reprendre un rapporte `START_TRIP_OVERFLOW`, 20 points |

Le GBFS ([§ 10.1](../open-data.md#101-gbfs-jcdecaux-servi-par-lapi-cyclocity-elle-même)) ne transmet ni l'un ni l'autre : `station_information` s'arrête à `address, capacity, lat, lon, name, station_id`, et aucune station n'y porte `is_virtual_station`. Il faut donc l'API JCDecaux v3, `stations/{n}` ou l'`all.json` de la Métropole ([§ 10.3](../open-data.md#103-métropole-de-lyon-et-transportdatagouvfr)), qui en garde les deux champs.

**À Lyon, aucune station n'est ni bonus ni virtuelle.** Le 24/09/2026, les 458 stations de l'`all.json` portaient toutes `bonus: false` et `overflow: false`, `?bonus=true` renvoie `[]` et la feature `overflow.enabled` vaut `false`. Les deux règles de fidélité restent pourtant configurées. L'écran station décrit la pastille par `station_bonus`, « This station can grant you reward points », une chaîne jamais traduite en français.
