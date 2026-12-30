[← Sommaire](../README.md#sommaire)

# 10. Open data et API officielles

Pour tout ce qui concerne les **stations et disponibilités**, il existe des sources officielles, libres (Licence Ouverte / Etalab) et sans authentification utilisateur, à privilégier :

| Source                                                                               | Point d'entrée                                                                                                                        | Auth             | Pour quoi faire                                                        |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | ---------------------------------------------------------------------- |
| **GBFS JCDecaux** ([§ 10.1](#101-gbfs-jcdecaux-servi-par-lapi-cyclocity-elle-même))  | `https://api.cyclocity.fr/contracts/lyon/gbfs/gbfs.json`                                                                              | aucune           | Temps réel standardisé (GBFS 2.3 et 3.0), TTL 5 s sur `station_status` |
| **JCDecaux Developer** ([§ 10.2](#102-jcdecaux-developer-developerjcdecauxcom))      | `https://api.jcdecaux.com/vls/v3/stations?contract=lyon&apiKey={clé}`                                                                 | clé API gratuite | Le même schéma que l'app officielle utilise pour sa carte              |
| **Métropole de Lyon** ([§ 10.3](#103-métropole-de-lyon-et-transportdatagouvfr))      | `https://download.data.grandlyon.com/.../jcd_jcdecaux.jcdvelov/...`                                                                   | aucune           | Miroir GBFS, `all.json`, WFS GeoJSON/CSV/SHP                           |
| **transport.data.gouv.fr** ([§ 10.3](#103-métropole-de-lyon-et-transportdatagouvfr)) | [fiche « VLS Vélo'v Lyon »](https://transport.data.gouv.fr/datasets/stations-velov-de-la-metropole-de-lyon-disponibilites-temps-reel) | aucune           | Référencement national (et d'autres contrats Cyclocity)                |
| **Agrégateurs** ([§ 10.4](#104-agrégateurs))                                         | pybikes, MobilityData, jcdecaux_gbfs                                                                                                  | -                | Bibliothèques et archives                                              |

## 10.1 GBFS JCDecaux (servi par l'API Cyclocity elle-même)

- Index 2.3 : `https://api.cyclocity.fr/contracts/lyon/gbfs/gbfs.json` -> `.../gbfs/v2/{station_information,station_status,system_information,vehicle_types,gbfs_versions}.json`.
- `.../gbfs/gbfs_versions.json` liste **2.3** (`/gbfs/v2/`) et **3.0** (`/gbfs/v3/gbfs.json`).
- TTL : `station_status` **5 s** (`ttl: 5`, `Cache-Control: max-age=5`, relevé du 30/11/2026 ; 0/1 s auparavant), `station_information` 300 s, autres 3600 s. Le fichier est pourtant produit à chaque lecture : 51 `last_updated` distincts sur 51 lectures espacées de 8 s (01/12/2026). Il est désormais compressé à la demande (`Accept-Encoding: gzip`) : 7,7 Ko au lieu de 156 Ko, 479 stations. `num_vehicles_available` ne compte pas un vélo réservé ([§ 5.2](guides/stations-velos.md)).
- v2 : `num_bikes_available`, `vehicle_types_available[{vehicle_type_id: mechanical|electrical, count}]`, `num_bikes_disabled`, `num_docks_available`, `num_docks_disabled`, `is_installed/is_renting/is_returning`, `last_reported` (epoch).
- v3 : `num_vehicles_available`, `num_vehicles_disabled`, `last_reported` ISO, `name: [{text, language}]`, 465 stations. `num_vehicles_disabled` compte les vélos accrochés mais que l'opérateur a rendus indisponibles (335 sur le réseau le 23/09/2026) : c'est le seul signal de panne public, par station et sans numéro de vélo. Aucun flux `vehicle_status` : le détail par vélo, notes et dates d'entretien comprises, n'est que dans `GET /bikes` ([§ 5.2](guides/stations-velos.md)).
- `system_information` : `system_id lyon`, `purchase_url .../fr/offers/groups`, `phone +33130793340`, `feed_contact_email developer@...` (adresse publique JCDecaux, dans le flux GBFS), `terms_url .../fr/documents/cgau/vls`.
- `vehicle_types` : `mechanical` (`default_reserve_time 900`, `return_constraint any_station`), `electrical` (`max_range_meters 40000`).
- Doc officielle : [gbfs-usage-fr.md](https://developer.jcdecaux.com/views/doc/gbfs-usage-fr.md) (20 contrats).
- Le flux répond sans authentification. L'app Android 3.6.1 le lit pourtant par son client principal (`ug/j`, `station_information` et `station_status` en v3) : la requête part avec `Taknv1`, `Accept-Language` et son User-Agent ([§ 4.5](conventions.md#45-en-têtes-posés-par-lapp-android-361)), sans `Accept`.

```bash
curl -s https://api.cyclocity.fr/contracts/lyon/gbfs/v3/station_status.json | jq '.data.stations[0]'   # sans auth
```

## 10.2 JCDecaux Developer ([developer.jcdecaux.com](https://developer.jcdecaux.com/))

- Endpoints : `GET https://api.jcdecaux.com/vls/v3/contracts`, `/vls/v3/stations?contract=lyon&apiKey={clé}`, `/vls/v3/stations/{number}?contract=lyon`, `/vls/v1/stations...` (legacy), `/parking/v1/contracts/{c}/parks[/{n}]`.
- Auth : clé API gratuite (`403` sans clé). Données « rafraîchies toutes les minutes » ; aucun quota chiffré publié.
- Une station : `GET /vls/v3/stations/{number}?contract=lyon&apiKey={clé}` rend le même objet qu'un élément de la liste, environ 650 octets au lieu de ~310 Ko pour le réseau ; `404` pour un numéro inconnu (vérifié le 28/09/2026).
- Fichier statique **sans clé** : `https://developer.jcdecaux.com/rest/vls/stations/Lyon.json` (ou `.csv`), ~60 Ko, `[{number, name, address, latitude, longitude}]` — positions et noms, aucune disponibilité. Le portail le propose au téléchargement après acceptation de la licence.
- « Fichiers de trajets » : historiques mensuels par contrat, listés par `GET https://developer.jcdecaux.com/rest/ftv/{contrat}/files` (liens temporaires, dont le portail affiche le compte à rebours avant expiration). Réservés aux comptes du portail dotés du module `ftv` : `401` sans session, à demander à JCDecaux. Contenu non observé.
- Schéma v3 (exemple [§ 5.2](guides/stations-velos.md)) : `totalStands/mainStands/overflowStands{availabilities{bikes, stands, mechanicalBikes, electricalBikes, electricalInternalBatteryBikes, electricalRemovableBatteryBikes}, capacity}`, `status OPEN|CLOSED`, `lastUpdate` ISO.
- Changelog : v1 2013, v2 08/2018 (`latitude/longitude`, `connected`, `overflow`, `shape`), v3 04/2019 (camelCase, détail par type de vélo).
- Doc : [opendata-dynamic-fr.md](https://developer.jcdecaux.com/views/doc/opendata-dynamic-fr.md), [opendata-getstarted-fr.md](https://developer.jcdecaux.com/views/doc/opendata-getstarted-fr.md), [opendata-changelog-fr.md](https://developer.jcdecaux.com/views/doc/opendata-changelog-fr.md).
- C'est cette API v3 qui alimente la carte de l'app officielle, avec une clé embarquée commune à tous les utilisateurs (`opendata_key` dans `strings.xml` de l'APK, `openData.stations.apiKey` dans le bundle web, ou visible en query string dans toute capture) : préférez **créer votre propre clé gratuite** sur developer.jcdecaux.com plutôt que de réutiliser celle de l'app.

## 10.3 Métropole de Lyon et transport.data.gouv.fr

- **Miroir GBFS Grand Lyon** : `https://download.data.grandlyon.com/files/rdata/jcd_jcdecaux.jcdvelov/gbfs.json` (+ les mêmes 5 fichiers), même flux republié par la Métropole (licence lov2).
- **`all.json`** : `https://download.data.grandlyon.com/ws/rdata/jcd_jcdecaux.jcdvelov/all.json` -> `number, name, address, commune, bonus, pole, bike_stands, available_bike_stands, available_bikes, availability, status, banking, lat, lng, last_update, code_insee, overflow, total_stands, main_stands, overflow_stands...`.
- **WFS** (GeoJSON / CSV / SHP) : `https://data.grandlyon.com/geoserver/metropole-de-lyon/ows?SERVICE=WFS&VERSION=2.0.0&request=GetFeature&typename=metropole-de-lyon:jcd_jcdecaux.jcdvelov&outputFormat=application/json&SRSNAME=EPSG:4326`.
- **transport.data.gouv.fr** : [fiche « VLS Vélo'v Lyon »](https://transport.data.gouv.fr/datasets/stations-velov-de-la-metropole-de-lyon-disponibilites-temps-reel) (Métropole de Lyon, licence lov2). D'autres contrats Cyclocity y sont aussi référencés : Nantes, Toulouse, Nancy, Amiens, Besançon.

## 10.4 Agrégateurs

- [pybikes](https://github.com/eskerda/pybikes) : `pybikes/cyclocity.py`, classe `Cyclocity(Gbfs)`.
- [MobilityData/gbfs `systems.csv`](https://github.com/MobilityData/gbfs) : 20 flux `api.cyclocity.fr/contracts/{c}/gbfs/v3/gbfs.json`.
- [ceferra/jcdecaux_gbfs](https://github.com/ceferra/jcdecaux_gbfs) : archives quotidiennes.

Ces sources ne donnent **pas** accès aux données de compte (abonnements, trajets, paiements) : pour cela, seule l'API Cyclocity documentée ici est utilisable.

---

© 2026 Yann Lombard, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr). Réutilisation libre en citant l'auteur, la licence et [la source](https://github.com/yannlombard/cyclocity-api-doc) ; ce que la licence couvre : [Licence](../README.md#licence).
