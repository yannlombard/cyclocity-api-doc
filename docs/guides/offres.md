[← Sommaire](../../README.md#sommaire)

# 5.4 Offres, groupes d'offres, badges

Routes de ce sujet : [tableau](../routes.md#offres-et-badges), avec la preuve et les précisions de chacune.

**Exemples :**

```bash
curl -s "https://api.cyclocity.fr/contracts/lyon/offerGroups?platform=MOBILE" -H "Authorization: Taknv1 $TAKN" -H 'Accept: application/vnd.offer.v2+json' | jq '.[] | {id, title, offerIds}'
curl -s "https://api.cyclocity.fr/contracts/lyon/offerGroups/190/offers" -H "Authorization: Taknv1 $TAKN" -H 'Accept: application/vnd.offer.v2+json' | jq '.[] | {id, title, price, type}'
curl -s "https://api.cyclocity.fr/contracts/lyon/offers/75171" -H "Authorization: Taknv1 $TAKN" -H 'Accept: application/vnd.offer.v2+json'
curl -s "https://api.cyclocity.fr/contracts/lyon/offers" -H "Authorization: Taknv1 $TAKN" -H 'Accept: application/vnd.offer.v2+json' | jq 'map(select(.platforms | index("MOBILE"))) | length'
curl -s "https://api.cyclocity.fr/contracts/lyon/offers/75171/supplements?isValid=true" -H "Authorization: Taknv1 $TAKN"
curl -s "https://api.cyclocity.fr/contracts/lyon/badges/22" -H "Authorization: Taknv1 $TAKN"
curl -s "https://api.cyclocity.fr/contracts/lyon/badges/40/logo" -H "Authorization: Taknv1 $TAKN" | jq -r .translations.content | base64 -d > tcl.png
# Devis (ne débite pas), corps de l'app Android 3.6.1 : toutes les clés, null compris
curl -s -X POST "https://api.cyclocity.fr/contracts/lyon/offers/75171/supplements/badges/22/packages" -H "Authorization: Taknv1 $TAKN" -H 'Content-Type: application/json; charset=UTF-8' \
  -d '{"supplements":[],"promocode":null,"subscriptionStart":"2026-03-01T10:12:00","birthDate":"1990-01-01","paymentMethod":"CB","deliveryType":null,"bikeModelId":null,"renewal":false}'
```

**Le corps du devis dans l'app Android 3.6.1** (📱, `ul/b`, `fl/a`, `OfferSupplements`) : sans option choisie, c'est cette route, avec `supplements, promocode, subscriptionStart, birthDate, paymentMethod, deliveryType, bikeModelId, renewal`, les `null` sérialisés. `subscriptionStart` (`yyyy-MM-dd'T'HH:mm:ss`, heure locale) est **toujours** présent : le début choisi pour un ticket, sinon la fin de la période en cours ou maintenant. `birthDate` (`yyyy-MM-dd`) et `paymentMethod` (`CB`) ne sont remplis que pour un compte complet qui a un moyen de paiement ; `renewal` vaut `false` hors renouvellement. Avec des options, l'app passe par `POST /offers/{offerId}/badges/{badgeId}/packages` et un corps `PackageOptions`.

**Groupes d'offres Lyon** (`GET /offerGroups`) :

| `id`   | `title`                         | `offerIds`                                                    | `platforms`                    |
| ------ | ------------------------------- | ------------------------------------------------------------- | ------------------------------ |
| 180    | Au quotidien : Vélo'v Classique | 172, 1101101, 160, 1101102, 161, 1101151                      | MOBILE, PRIVATE, TERMINAL, WEB |
| 603560 | Au quotidien : Vélo'v Plus      | 1101252, 1101253, 1101203, 1101251, 1101204, 1101202, 1100201 | idem                           |
| 190    | À l'occasion                    | 75171, 171, 170                                               | idem                           |

Structure : `{ id, contractCode, title, description (HTML), platforms[], offerIds[], position }`.

**Offres grand public Lyon** (extrait de `GET /offers`, prix en centimes, `duration` en jours pour `IMMEDIATE`, en mois pour `MONTHLY`) :

| `id`                      | Titre                                             | `type`  | `price`     | `duration` | `paymentFrequency` | `platforms`           | Badges                         | `nbTickets` | Auto-renouv. |
| ------------------------- | ------------------------------------------------- | ------- | ----------- | ---------- | ------------------ | --------------------- | ------------------------------ | ----------- | ------------ |
| 75171                     | Vélo'v 1 trajet                                   | ST      | 180         | 1          | IMMEDIATE          | MOBILE, WEB           | 22                             | 5           | non          |
| 171                       | Vélo'v 24 heures                                  | ST      | 400         | 1          | IMMEDIATE          | MOBILE, WEB           | 22                             | 5           | non          |
| 170                       | Vélo'v Lyon City Card                             | ST      | 500         | 3          | IMMEDIATE          | MOBILE, WEB           | 42                             | 1           | non          |
| 172                       | Vélo'v 1 an, paiement comptant                    | LT      | 3900        | 365        | IMMEDIATE          | MOBILE, WEB           | 40, 41, 43, 44, 94077, 1009355 | 1           | oui          |
| 1101101                   | Vélo'v 1 an, paiement mensualisé                  | LT      | 325         | 12         | MONTHLY            | MOBILE, WEB           | idem                           | 1           | oui          |
| 160                       | Vélo'v 1 an Jeunes, comptant                      | LT      | 1950        | 365        | IMMEDIATE          | MOBILE, WEB           | idem                           | 1           | oui          |
| 1101102                   | Vélo'v 1 an Jeunes, mensualisé                    | LT      | 163         | 12         | MONTHLY            | MOBILE, WEB           | idem                           | 1           | oui          |
| 161                       | Vélo'v 1 an Solidaire, comptant                   | LT      | 1500        | 365        | IMMEDIATE          | MOBILE, WEB           | idem                           | 1           | non          |
| 1101151                   | Vélo'v 1 an Solidaire, mensualisé                 | LT      | 125         | 12         | MONTHLY            | MOBILE, WEB           | idem                           | 1           | non          |
| 1101252                   | Vélo'v Plus 1 an, comptant                        | LT      | 9900        | 365        | IMMEDIATE          | MOBILE, WEB           | idem                           | 1           | oui          |
| 1101253                   | Vélo'v Plus 1 an, mensualisé                      | LT      | 825         | 12         | MONTHLY            | MOBILE, WEB           | idem                           | 1           | oui          |
| 1101251                   | Vélo'v Plus 1 an Jeunes, comptant                 | LT      | 7800        | 365        | IMMEDIATE          | MOBILE, WEB           | idem                           | 1           | oui          |
| 1101203                   | Vélo'v Plus 1 an Jeunes, mensualisé               | LT      | 650         | 12         | MONTHLY            | MOBILE, WEB           | idem                           | 1           | oui          |
| 1101202                   | Vélo'v Plus 1 an Solidaire, comptant              | LT      | 4920        | 365        | IMMEDIATE          | MOBILE, WEB           | idem                           | 1           | non          |
| 1101204                   | Vélo'v Plus 1 an Solidaire, mensualisé            | LT      | 410         | 12         | MONTHLY            | MOBILE, WEB           | idem                           | 1           | non          |
| 1100201                   | Vélo'v Offre Découverte Mobilités                 | LT      | 2475        | 92         | IMMEDIATE          | MOBILE, PRIVATE, WEB  | idem                           | 1           | non          |
| 599360                    | e-Vélo'v (batterie amovible)                      | BATTERY | 700         | 1          | MONTHLY            | MOBILE, WEB           | 75860                          | 1           | oui          |
| 75740 / 75794 / 255048... | MyVélo'v (location longue durée)                  | UB      | 3500-6000   | 1-12       | MONTHLY            | WEB                   | 75860                          | 1           | non          |
| 579060                    | Invitation ami                                    | ST      | 100         | 1          | IMMEDIATE          | PRIVATE               | 22                             | 1           | non          |
| 75790 / 75791 / 75800     | Vélo'v 1 trajet / 1 jour « pollution » (gratuits) | ST      | 0           | 1          | IMMEDIATE          | PRIVATE / MOBILE, WEB | 22 / 75130                     |             |              |
| 75090 / 75091 / 1101751   | Offres entreprises 39/49/99 €                     | LT      | 3900-9900   | 365        | IMMEDIATE          | PRIVATE               | 44                             | 1           |              |
| 75170 / 75180 / 75200     | 24 h / 7 jours / 1 trajet **borne**               | ST      | 400/500/180 | 1/7/1      | IMMEDIATE          | TERMINAL              | 75130                          |             |              |

**Objet offre** (`GET /offers/75171`, `Accept: application/vnd.offer.v2+json`) :

```json
{
  "accountType": "END_USER",
  "id": 75171,
  "contractCode": "lyon",
  "title": "Vélo'v 1 trajet",
  "description": "Ticket valable pour UN SEUL TRAJET, incluant les 30 premières minutes gratuites...",
  "shortDescription": "...",
  "duration": 1,
  "invoicingLag": 0,
  "price": 180,
  "type": "ST",
  "validityStart": "2018-05-31",
  "badges": [
    {
      "id": 22,
      "name": "Ticket",
      "description": "...",
      "type": "EXTERNAL",
      "paymentMethods": ["CB"],
      "validityStart": "2018-01-18",
      "ratePlanId": "41d21d78-...",
      "amountReedit": 0,
      "isControlledPlugIn": false,
      "badgeOrder": 1,
      "canBeOrdered": false,
      "proofIds": []
    }
  ],
  "hasCampaigns": true,
  "platforms": ["MOBILE", "WEB"],
  "paymentMethods": ["CB"],
  "paymentFrequency": "IMMEDIATE",
  "proofs": [],
  "renewal": {
    "isAuto": false,
    "isManual": false,
    "defaultIsAuto": false,
    "defaultIsManual": false,
    "manualOffers": [],
    "autoOffers": []
  },
  "nbTickets": 5,
  "optionIds": [],
  "relatedOffers": [],
  "offersMigration": [],
  "creditedOffer": false,
  "supplementIds": [],
  "ageMin": null,
  "ageMax": null
}
```

Types d'offre (`type`) : `ST` (courte durée : ticket, pass), `LT` (longue durée : abonnement annuel), `CT`, `VU`, `UB` (location longue durée « MyVélo'v »), `BATTERY` (batterie amovible e-Vélo'v), `PARKING`. Comptes : `END_USER`, `ENTERPRISE`, `VIP`.

**Badges / supports** (`GET /badges/{id}`) : un badge est le support physique ou virtuel qui porte l'abonnement :

| `id`            | Nom                                       | `type`   | Commentaire                                                                     |
| --------------- | ----------------------------------------- | -------- | ------------------------------------------------------------------------------- |
| 22              | Ticket                                    | EXTERNAL | Ticket dématérialisé (offres ST mobiles/web)                                    |
| 42              | (Lyon City Card)                          | EXTERNAL | offre 170                                                                       |
| 40              | Carte TCL                                 | EXTERNAL | 45 min gratuites au lieu de 30, abonnement annuel                               |
| 41              | Carte OùRA!                               | EXTERNAL | 45 min gratuites au lieu de 30, abonnement annuel                               |
| 43              | Carte parking (LPA, Q-Park, Vinci, Effia) | EXTERNAL | 45 min gratuites au lieu de 30, abonnement annuel                               |
| 44              | Carte Vélo'v                              | OWNER    | Carte propre au service, envoyée à domicile (~7 j), `paymentMethods: [ADP, CB]` |
| 94077           | Carte Citiz                               | EXTERNAL | 45 min gratuites au lieu de 30, abonnement annuel                               |
| 1009355         | Je ne souhaite pas de carte               | EXTERNAL | Accès app uniquement                                                            |
| 20 / 21 / 76690 | Carte Vélo'v Express / bluely / trabool   | EXTERNAL | historiques                                                                     |
| 75130           | (ticket borne)                            | -        | offres `TERMINAL`                                                               |
| 75860           | (support VLD/batterie)                    | -        | offres `UB`/`BATTERY`                                                           |
| 454532 / 454543 | (Benur)                                   | -        | offres PMR                                                                      |

Structure : `{ id, name, description, type: OWNER|EXTERNAL|TICKET|NO_BADGE, paymentMethods[], validityStart, amountReedit, isControlledPlugIn, badgeOrder, canBeOrdered, proofIds[] }`. `GET /badges/{id}/logo` -> `{ id, filename, mimeType, translations: { id, content: "<base64>" } }`.

**Minutes gratuites des supports partenaires** : la `description` des badges 40, 41 et 94077 dit « Je bénéficie de 45 premières minutes offertes à chaque trajet au lieu de 30 si je suis abonné(e) à l'année », celle du badge 43 « Je bénéficie de 45 min gratuites au lieu de 30 min » (relu le 2026-10-05). Aucun champ chiffré ne le porte : le bonus se déduit du `badgeId` de l'abonnement ([§ 5.5](abonnements.md)), pour un abonnement `LT`. Les fiches ne disent pas s'il s'étend au vélo électrique.

---

© 2026 Yann Lombard, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr). Réutilisation libre en citant l'auteur, la licence et [la source](https://github.com/yannlombard/cyclocity-api-doc) ; ce que la licence couvre : [Licence](../../README.md#licence).
