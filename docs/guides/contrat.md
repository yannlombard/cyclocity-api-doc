[← Sommaire](../../README.md#sommaire)

# 5.1 Contrat, configuration, contenus

Routes de ce sujet : [tableau](../routes.md#contrat-configuration-contenus), avec la preuve et les précisions de chacune.

**Exemples :**

```bash
curl -s "https://api.cyclocity.fr/contracts/lyon" -H "Authorization: Taknv1 $TAKN" | jq '.features[] | select(.name=="bike.release.distance")'
curl -s "https://api.cyclocity.fr/contracts/lyon/features/default.short.term.offer.id" -H "Authorization: Taknv1 $TAKN"
curl -s "https://api.cyclocity.fr/contracts/lyon/sponsoring?active=true&platform=MOBILE&type=WELCOME_IMAGE" -H "Authorization: Taknv1 $TAKN"
curl -s "https://api.cyclocity.fr/contracts/lyon/assets/d01af98e-..." -H "Authorization: Taknv1 $TAKN" -H 'Accept: application/vnd.document.v3+json' | jq -r .content | base64 -d > splash.jpg
curl -s "https://api.cyclocity.fr/contracts/lyon/events?page=0&size=100" -H "Authorization: Taknv1 $TAKN" | jq '.content[] | {type, nature, startDate, stations}'
curl -s "https://api.cyclocity.fr/contracts/lyon/cgau/VLS/valid" -H "Authorization: Taknv1 $TAKN" -H 'Accept: application/vnd.cgau.v2+json'
curl -s "https://api.cyclocity.fr/contracts/lyon/cgau/VLS/valid/file" -H "Authorization: Taknv1 $TAKN" -H 'Accept: application/vnd.cgau.v2+json' | jq -r .translations.content | base64 -d > cgau.pdf
curl -s "https://api.cyclocity.fr/contracts/lyon/topics" -H "Authorization: Taknv1 $TAKN" -H 'Accept: application/vnd.topic.v2+json'
curl -s -X POST "https://api.cyclocity.fr/contracts/lyon/faqs/search" -H "Authorization: Taknv1 $TAKN" -H 'Content-Type: application/json; charset=UTF-8' -d '{"topicId":null,"language":"fr","code":"RIDE"}'
curl -s "https://api.cyclocity.fr/contracts/lyon/shops" -H "Authorization: Taknv1 $TAKN" -H 'Accept: application/vnd.shop.v1+json'
curl -s "https://api.cyclocity.fr/contracts/lyon/campaigns" -H "Authorization: Taknv1 $TAKN" | jq 'map(select(.genericPromoCode)) | .[] | {name, discount, promo: .genericPromoCode.value}'
```

**`GET /contracts/lyon`** (extrait) :

```json
{
  "id": 1,
  "name": "lyon",
  "commercialName": "Vélov",
  "language": "fr",
  "kiwiName": "GRAND LYON",
  "currency": "EUR",
  "timezone": "Europe/Paris",
  "url": "https://velov.grandlyon.com/",
  "type": "VLS2",
  "inMaintenance": false,
  "aliases": [],
  "contractLanguages": [
    { "locale": "fr", "defaultLanguage": true },
    { "locale": "en", "defaultLanguage": false }
  ],
  "geoPosition": { "latitude": "45.758436", "longitude": "4.8537" },
  "features": [
    {
      "active": true,
      "name": "bike.release.distance",
      "description": "...",
      "parameter": { "name": "...", "defaultValue": "...", "value": "200" }
    },
    "..."
  ]
}
```

**`GET /sponsoring`** -> `[{ id, contractCode, platform, type, documentId, active, link?, clickable: "NO"|"YES", color?, colorBtn?, createdAt, updatedAt }]`.
**`GET /assets/{id}`** -> `{ id, filename, mimeType, content: "<base64>" }` (splash screen : `image/jpeg`).
**`GET /shops`** -> `[{ id, contractName, name, address{street, zipCode, city, country}, businessHours[], services[{service{name: shop.crc|shop.batteries|shop.vld}, activated}], status: OPEN|CLOSED, content[], updatedAt }]`.
**`GET /events`** -> page Spring `{ content: [{ id, type: "CLOSING", nature: "WORKS"|"DETERIORATION", startDate, endDate?, highPriority?, stations[{code,label}], content{language,title,description} }], pageable, totalPages, totalElements, size, number, sort, numberOfElements }`.
**`POST /faqs/search`** -> `[{ id, topicId, topicCode, contractName, rank, contents[{question, response, language}] }]`. Réponses en **texte brut**, `language: "fr"` seulement ; 35 questions sur Lyon au 16/09/2026 (`RIDE` 10, `ABO` 20, `PAY` 5, `REWARDS` 0). Plusieurs décrivent des gestes de l'app officielle (« cliquez sur la notification de fin de trajet »), ce qui se voit dans un autre client. **Aucune session Charles ne montre un client appeler cet endpoint** : la FAQ est rendue par le site (composant `vls-faq-list-container`, page tutoriels et espace client), et le menu « Besoin d'aide » de l'app ne l'affiche pas ([§ 7.4](../app-officielle.md#74-onglet-profil--abonnements--paiements---besoin-daide-)).
**`GET /cgau/VLS/valid`** -> `{ "version": "003.002", "type": "VLS", "amendmentLevel": "MINOR", "validityStart": "2025-06-13", "isValid": true, "documentId": "34428d07-..." }` ; la `version` est à renvoyer dans les process (`cgauVersion`).
**`GET /bikemodels?isValid=true`** -> `[{ id: 75870, name: "myvélo'v", description, characteristics, price: 0, availabilityStart, supply: 604, availabilityEstimation, contractCode }]`.
**`GET /cgau`** -> liste toutes les versions des CGU (`003.002` MINOR 2025-06-13 valide, `003.001` MAJOR 2025-01-01, `002.001` 2020-01-24...) ; `/cgau/{VLS|VLD|PARKING}/valid` renvoie la version valide d'un type.
**`GET /cgau/{type}/valid/file`** et **`.../versions/{v}/file`** -> **pas le PDF brut** mais une enveloppe JSON, comme `/badges/{id}/logo` : `{ id: "<documentId>", filename: "20250101_CGAU Vélo'v 2.pdf", mimeType: "application/pdf", translations: { id, locale: "fr", content: "<PDF base64>" } }` (~450 Ko). Le media-type est exigé : `Accept: application/vnd.cgau.v2+json` -> `200` ; sans `Accept` ou avec `*/*` -> `415` ; `application/json` ou `application/pdf` -> `406` (pages HTML Tomcat). Sans client token -> `403 role.not.allowed`. `/cgau/valid/file` et `/cgau/{documentId}/file` répondent `404 cgau.exception.notfound.cgau` ; `/cgau/valid` (sans type) répond en `application/json` mais `406` en `vnd.cgau.v2+json`. Vérifié live le 22/09/2026.
**`GET /locales/{locale}/proofs`** -> `[{ id, contractCode, name, tacitRenewal, ageMin?, ageMax?, blocking, modelId?, typeReference? }]`. Une offre porte les siens dans `offer.proofs`, sous la même forme. Le site n'en demande que ceux dont la tranche d'âge contient l'âge du compte : `ageMin` ≤ âge < `ageMax`, une borne absente ne limite rien. `modelId` désigne un modèle à remplir, que le site propose par « Voir un exemple » (`GET /assets/{modelId}`). `typeReference` vaut `null` pour 140, 141, 150, 1100551 et 1100601, une chaîne vide pour les autres ; c'est lui que le process renvoie en `proofs[].type` ([§ 6.2](process.md#62-abonnement-annuel-lt--observé-partiellement)). Sur Lyon, relevé du 28/10/2026 :

| Justificatif                                                       | `id`                   | Âge      | Offres qui le demandent                                |
| ------------------------------------------------------------------ | ---------------------- | -------- | ------------------------------------------------------ |
| Pièce d'identité                                                   | 140                    | < 25 ans | Jeunes (160, 1101102, 1101203, 1101251), Solidaire 161 |
| Autorisation parentale (`blocking: true`, modèle)                  | 150                    | < 17 ans | Jeunes (160, 1101102, 1101203, 1101251), Solidaire 161 |
| Attestation RSA                                                    | 141                    | tout âge | Solidaire (161, 1101151, 1101202, 1101204)             |
| Justificatif d'éligibilité Toodego                                 | 1100151                | ≥ 18 ans | Découverte Mobilités 1100201                           |
| Justificatif de domicile, fiche contact (modèle), pièce d'identité | 967115, 967121, 967122 | ≥ 18 ans | MyVélo'v 3 mois (255048, 255049), site seulement       |
| RIB et pièce d'identité pour un paiement IBAN                      | 1100551, 1100601       | ≥ 14 ans | aucune offre ne les cite                               |

Un compte de plus de 25 ans ne voit donc, sur l'offre 161, que l'attestation RSA (vérifié le 28/10/2026 sur le site, connecté).
**`GET /campaigns`** -> `[{ id, name, campaignType: UNIQUE|GENERIC, promotionType: PERCENTAGE|FIX_AMOUNT, discount, genericPromoCode?: { id, value, lastUpdate }, validityStart, validityEnd?, offersIds[], friend, sponsorship }]`.
**`GET /defect-types`** -> `[{ id, contractName, label, domain, category, active, rating, order, code, isElectricBike, priority, occurrenceLimit, recurrencePeriodDays, isCommentMandatory, isBlocking, skills[], defectTypeGroup?, createdAt, updatedAt }]`. Vérifié live le 03/10/2026 : **le client token web est refusé** (`403 role.not.allowed`), avec ou sans `Identity` ; ceux des apps iOS et Android lisent la route sans compte. Le champ s'appelle `code` (l'app Android le range dans `cdrCode`, `@SerializedName("code")`). Sur Lyon, 34 entrées : les 8 motifs de premier niveau, avec un `order` et un `code` `DT_DECLARED_*`, et 26 sous-motifs (« Frein - Freine mal », « Roue - A plat »…), sans `order`, de `code` `ONE_STAR` ou `TWO_STARS`. Le `label` existe côté serveur (« Frein », « Assistance électrique »…) ; l'app officielle ne l'affiche pas et montre une icône par code (📱, `gr/a`, `res/drawable/ic_defect_*`) :

| `code`            | `label` (serveur)     | `order` | Icône de l'app officielle       |
| ----------------- | --------------------- | ------- | ------------------------------- |
| `DT_DECLARED_399` | Autre                 | 30      | `ic_defect_other` (par défaut)  |
| `DT_DECLARED_317` | Selle                 | 40      | `ic_defect_selle`               |
| `DT_DECLARED_316` | Guidon                | 50      | `ic_defect_guidon`              |
| `DT_DECLARED_315` | Pédale                | 60      | `ic_defect_pedale`              |
| `DT_DECLARED_314` | Frein                 | 70      | `ic_defect_frein`               |
| `DT_DECLARED_313` | Roue                  | 80      | `ic_defect_roue`                |
| `DT_DECLARED_312` | Feu                   | 90      | `ic_defect_feu`                 |
| `DT_DECLARED_441` | Assistance électrique | 100     | `ic_defect_electric_assistance` |

`441` est l'assistance électrique (`isElectricBike: true`), et non « autre » : tout code hors de la table d'icônes, `399` compris, prend `ic_defect_other`.

**La liste dépend du vélo noté.** Avant de l'afficher, l'app Android relit le vélo et, s'il n'est pas `ELECTRICAL`, retire tous les types `isElectricBike: true` (📱, `hm/b`, méthode `r`). Un vélo électrique voit donc la liste complète, un mécanique seulement les motifs communs. C'est l'`id` du type retenu, et non son `code`, que demande le signalement de défaut ([§ 6.4](process.md#64-signaler-un-défaut-de-vélo--create_bike_defect-)) ; le `code`, lui, partait dans la notation ([§ 5.6](trajets.md)), sous le nom `cdrCode`. C'était le parcours de la 3.3.10 : la 3.6.1 lit `GET /defect-type-groups` (tableau ci-dessus), filtre de même le groupe `isElectrical`, et envoie l'`id` et le `rating` d'un motif.

---

© 2026 Yann Lombard, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr). Réutilisation libre en citant l'auteur, la licence et [la source](https://github.com/yannlombard/cyclocity-api-doc) ; ce que la licence couvre : [Licence](../../README.md#licence).
