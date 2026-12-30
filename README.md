# API Cyclocity (Vélo'v Lyon) : documentation communautaire non officielle

[![Statut : documentation communautaire, non officielle](https://img.shields.io/badge/statut-communautaire%2C%20non%20officielle-orange)](#avertissement) [![Sources : app Vélo'v iOS 3.6.1 (captures) et Android 3.7.1 (APK)](https://img.shields.io/badge/sources-iOS%203.6.1%20%28captures%29%20%C2%B7%20Android%203.7.1%20%28APK%29-blue)](docs/methodologie.md) [![Dernière vérification live d'ensemble : 18/08/2026](https://img.shields.io/badge/v%C3%A9rification%20live%20d%27ensemble-18%2F08%2F2026-brightgreen)](docs/routes.md) [![Licence CC BY 4.0](https://img.shields.io/badge/licence-CC%20BY%204.0-lightgrey)](#licence) [![OpenAPI 3.1 + Postman](https://img.shields.io/badge/OpenAPI%203.1-%2B%20Postman-85EA2D)](cyclocity.openapi.yaml) [![Contributions bienvenues](https://img.shields.io/badge/contributions-bienvenues-blueviolet)](CONTRIBUTING.md)

> Documentation reverse-engineered de l'API **Cyclocity** de JCDecaux (`api.cyclocity.fr`) telle qu'utilisée par l'application **Vélo'v officiel** (iOS 3.3.1, puis 3.6.1) et par le site **velov.grandlyon.com**. Elle est destinée aux développeurs qui veulent construire des outils autour du service Vélo'v (et, par extension, des autres services JCDecaux motorisés par la même plateforme : Bicloo, Villo!, Vel'oh!, dublinbikes, VélôToulouse...).
>
> **En bref** : une clé publique suffit pour lire stations, vélos, offres et configuration ; un compte Vélo'v (login Keycloak) est nécessaire pour les abonnements, trajets, paiements et le déverrouillage. Tout est vérifiable avec `curl` : voir [Démarrage en 2 minutes](#démarrage-en-2-minutes).

<a id="avertissement"></a>

> ⚠️ **Non officielle, sans garantie.** Rien de ce qui suit n'est supporté par JCDecaux ni par la Métropole de Lyon. Les endpoints, clés et formats peuvent changer ou être révoqués sans préavis. Utilisez uniquement **votre propre compte** et respectez les CGU du service. Pour de la simple donnée « stations / disponibilités », préférez l'**open data** ([§ 10](docs/open-data.md)) qui est officiel et libre.

> 📄 **Vous réutilisez un tableau, un passage ou un fichier ?** C'est libre, même pour un usage commercial, à condition de citer **Yann Lombard**, la licence **[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr)** et le lien [cyclocity-api-doc](https://github.com/yannlombard/cyclocity-api-doc), et de signaler vos modifications. Formule prête à copier : [Licence](#licence).

## Pourquoi cette documentation ?

Des ressources existent déjà : [Pikari0](https://github.com/Pikari0/doc_velov_api) (2018, décompilation Android, ancien flow `/identities`), [VLSKit](https://github.com/Fyroeo/VLSKit) (2026, client Swift reconstruit depuis l'app Android) et quelques trackers de stations par ville. Celle-ci s'en distingue sur plusieurs points :

- **Captures réseau réelles** de l'app iOS officielle et du site web : headers, corps et réponses confirmés, pas déduits du code.
- **Parcours complets de bout en bout** : login Keycloak « headless » avec le mécanisme `device_id`, création de compte, achat d'un ticket (devis puis process, avec la sérialisation typée réellement envoyée), déverrouillage d'un vélo et trajet réel avec le polling associé, logout propre.
- **Table exhaustive des routes du front web** (~110, avec leurs media-types versionnés), énumérations et paramètres obligatoires des process extraits du bundle.
- **Contenu décodé des tokens** : permissions, 21 contrats, durées de vie.
- **Configuration complète du contrat Lyon** (175 features) et catalogue des offres/prix/badges.
- **Inventaire live des 17 652 vélos** et de leurs statuts.
- **Comportements d'erreur** (`406`/`415`, shapes legacy) vérifiés par requêtes directes.
- **Statut de vérification par endpoint** (✅ observé / 🌐 déclaré / 📱 lu dans l'app Android / 📚 🧩 rapporté) pour savoir à quoi se fier (légende en tête du [§ 5](docs/routes.md)).
- Le tout **en français**, avec l'open data officiel comme alternative recommandée.

## Démarrage en 2 minutes

Prérequis : `curl` et `jq`. Aucun compte n'est nécessaire pour ces trois appels : le couple `code`/`key` ci-dessous est la **clé publique du site web** ([§ 3.1](docs/authentification.md#31-client-token-taknv1)), commune à tous les visiteurs de velov.grandlyon.com.

```bash
# 1. Obtenir un client token (valable 2 h)
TAKN=$(curl -s -X POST https://api.cyclocity.fr/auth/environments/PRD/client_tokens \
  -H 'Content-Type: application/json' \
  -d '{"code":"vls.web.lyon:PRD","key":"c3d9f5c22a9157a7cc7fe0e38269573bdd2f13ec48f867360ecdcbd35b196f87"}' \
  | jq -r .accessToken)

# 2. Une station en temps réel (bornes libres, vélos mécaniques / électriques)
curl -s "https://api.cyclocity.fr/contracts/lyon/stations/2002" \
  -H "Authorization: Taknv1 $TAKN" -H 'Accept: application/vnd.station.v4+json' \
  | jq '{name, open, availabilities: .availabilities.main}'

# 3. Les vélos garés dans cette station (numéro, borne, type, batterie)
curl -s "https://api.cyclocity.fr/contracts/lyon/bikes?stationNumber=2002" \
  -H "Authorization: Taknv1 $TAKN" -H 'Accept: application/vnd.bikes.v3+json' \
  | jq '.[] | {number, standNumber, type, battery}'
```

Et ensuite ?

- **Données de compte** (abonnements, trajets, paiement, déverrouillage) : il faut en plus un access token Keycloak dans le header `Identity` -> [§ 3.2](docs/authentification.md#32-utilisateur--keycloak-openid-connect--pkce) (login « headless »), puis [§ 3.3](docs/authentification.md#33-requêtes-authentifiées--résumé) pour résoudre son `accountId`.
- **Juste les stations pour une carte** : préférez le flux GBFS officiel, sans aucune authentification -> `curl -s https://api.cyclocity.fr/contracts/lyon/gbfs/v3/station_status.json | jq '.data.stations[0]'` ([§ 10](docs/open-data.md)).
- **Ça ne marche pas ?** Tableau de dépannage [§ 4.2](docs/conventions.md#42-erreurs-et-dépannage) (`401`, `403`, `406`, `415`...) et FAQ [§ 12](docs/faq.md).
- **Plutôt Postman / OpenAPI ?** Importez [`cyclocity.postman_collection.json`](cyclocity.postman_collection.json) (le premier appel remplit le token) ou ouvrez [`cyclocity.openapi.yaml`](cyclocity.openapi.yaml) dans Swagger UI / Redoc / Insomnia.

## Sommaire

**Commencer**

- <a id="3-authentification"></a>[Authentification](docs/authentification.md) (§ 3) : Client token, login Keycloak, en-têtes à envoyer
- <a id="4-conventions-de-lapi"></a>[Conventions de l'API](docs/conventions.md) (§ 4) : Media-types, erreurs et dépannage, limite de débit
- <a id="5-référence-des-endpoints"></a>[Toutes les routes](docs/routes.md) (§ 5) : Le tableau complet, avec le niveau de preuve de chaque route

**Guides**, par sujet

- [Contrat, configuration, contenus](docs/guides/contrat.md) (§ 5.1)
- [Stations et vélos](docs/guides/stations-velos.md) (§ 5.2)
- [Compte](docs/guides/compte.md) (§ 5.3)
- [Offres, groupes d'offres, badges](docs/guides/offres.md) (§ 5.4)
- [Abonnements](docs/guides/abonnements.md) (§ 5.5)
- [Déverrouiller un vélo, trajets, statistiques](docs/guides/trajets.md) (§ 5.6)
- [Paiement, solde, transactions](docs/guides/paiement.md) (§ 5.7)
- [Points de fidélité](docs/guides/recompenses.md) (§ 5.8)
- [Réserver un vélo](docs/guides/reservation.md) (§ 5.9)
- [Verrou Bluetooth, station virtuelle, arrêt minute](docs/guides/bluetooth.md) (§ 5.10)
- <a id="6-process-souscription-paiement-changement-de-badge"></a>[Acheter, changer de support, signaler, supprimer le compte](docs/guides/process.md) (§ 6)

**Références**

- <a id="2-architecture-générale"></a>[Architecture générale](docs/architecture.md) (§ 2)
- <a id="7-séquences-observées-dans-lapp-officielle"></a>[Séquences de l'app officielle et routes de l'APK Android](docs/app-officielle.md) (§ 7)
- <a id="8-énumérations-et-codes"></a>[Énumérations et codes](docs/enumerations.md) (§ 8)
- <a id="9-configuration-du-contrat-lyon-features"></a>[Configuration du contrat Lyon (features)](docs/configuration-lyon.md) (§ 9)
- <a id="10-open-data-et-api-officielles"></a>[Open data et API officielles](docs/open-data.md) (§ 10)
- <a id="11-autres-villes--contrats-cyclocity"></a>[Autres villes](docs/autres-villes.md) (§ 11)
- <a id="12-faq"></a>[FAQ](docs/faq.md) (§ 12)
- <a id="1-méthodologie-et-sources"></a>[Méthode de capture](docs/methodologie.md) (§ 1)
- <a id="13-sources-remerciements-contribution"></a>[Sources et projets communautaires](docs/sources.md) (§ 13)

**Fichiers**

- [`cyclocity.openapi.yaml`](cyclocity.openapi.yaml) : OpenAPI 3.1, source unique des routes, à importer dans Swagger UI, Redoc, Insomnia ou un générateur de client
- [`cyclocity.postman_collection.json`](cyclocity.postman_collection.json) : collection Postman v2.1
- [`PROTOCOLE.md`](PROTOCOLE.md) : vérifier les routes et en chercher de nouvelles
- [`CONTRIBUTING.md`](CONTRIBUTING.md) : contribuer

Les numéros de § sont stables : ils servent de renvois dans toute la documentation.

## Licence

La rédaction, l'organisation et la compilation de cette documentation (textes, guides, tableaux, diagrammes, fichiers OpenAPI et Postman) sont publiées sous licence [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/deed.fr), texte intégral dans [`LICENSE`](LICENSE) : réutilisation, modification et redistribution libres, y compris commerciales, à condition de citer la source.

**Ce que la licence ne couvre pas.** L'API elle-même, les faits techniques, les extraits de réponses, les contenus et les marques (Vélo'v, Cyclocity, JCDecaux...) et les données open data citées ([§ 10](docs/open-data.md)) restent soumis à leurs propres droits et conditions. Les projets dont viennent certaines informations sont cités au [§ 13](docs/sources.md).

**Attribution.** © 2026 Yann Lombard, CC BY 4.0. La formule complète suggérée, si vous réutilisez tout ou partie de ce document :

> « [_API Cyclocity (Vélo'v Lyon) : documentation communautaire non officielle_](https://github.com/yannlombard/cyclocity-api-doc) », Yann Lombard, sous licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr).

Si vous modifiez le contenu, indiquez-le ; l'attribution ne doit pas suggérer que je soutiens votre usage.

- **Attribution demandée** : reprendre un passage, un tableau, un diagramme ou l'un des fichiers OpenAPI et Postman, en tout ou en grande partie, y compris traduit ou converti dans un autre format.
- **Aucune attribution requise** : utiliser des faits techniques (l'URL d'un endpoint, le nom d'un champ, un code d'erreur), par exemple pour écrire votre propre client.

Cette documentation est rédigée avec l'aide d'une IA (Claude), à partir des captures, vérifications et sources décrites au [§ 1](docs/methodologie.md).

_Dernière mise à jour : décembre 2026 (captures fév.-mars 2026 avec l'app iOS 3.3.1 et 15 sept. 2026 avec la 3.6.1 ; APK Android 3.7.1 lue le 08/12/2026 ; vérification live d'ensemble du 18/08/2026, relevé des routes du 30/12/2026, puis vérifications ponctuelles datées dans le texte)._
