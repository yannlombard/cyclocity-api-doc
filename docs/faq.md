[← Sommaire](../README.md#sommaire)

# 12. FAQ

**Faut-il un compte Vélo'v pour utiliser cette API ?**

Non pour les stations, vélos, offres, FAQ, contrat et configuration : le client token obtenu avec la clé publique du site web suffit ([§ 3.1](authentification.md#31-client-token-taknv1)). Oui pour tout ce qui touche à un compte (abonnements, trajets, paiement, déverrouillage) : il faut un access token Keycloak dans le header `Identity` ([§ 3.2](authentification.md#32-utilisateur--keycloak-openid-connect--pkce)). Ce compte doit être **le vôtre**.

**Est-ce que je peux l'utiliser pour une autre ville (Nantes, Bruxelles, Dublin, Valence...) ?**

Oui : les 21 contrats de la plateforme partagent la même API et le même bundle web. Remplacez `lyon` par le `name` du contrat ([§ 11](autres-villes.md)), utilisez le couple `vls.web.{contract}:PRD` et le client Keycloak `vls-web-{contract}` / `vls-{ios|android}-{contract}`, et le `redirect_uri` du site de la ville. Les offres, badges, features et statuts propres à chaque ville diffèrent.

**Je veux juste afficher les stations sur une carte : quelle source choisir ?**

L'**open data** ([§ 10](open-data.md)) : GBFS 3.0 servi par `api.cyclocity.fr/contracts/lyon/gbfs/...` (aucune authentification, `station_status` produit à chaque lecture, `ttl` de 5 s) ou l'API JCDecaux v3 avec votre propre clé gratuite. C'est officiel, libre et sans risque de rupture. Le `GET /stations/{n}` de l'API Cyclocity n'apporte en plus que le détail par borne (`GET /bikes?stationNumber=`) et les stations de test.

**Est-ce légal ? Est-ce que je risque quelque chose ?**

Cette documentation décrit des échanges observés entre les clients officiels et leur propre API ; elle n'a rien d'officiel et n'est ni supportée ni approuvée par JCDecaux ou la Métropole de Lyon. Utilisez uniquement votre propre compte, respectez les CGU du service (`GET /cgau/VLS/valid`, [§ 5.1](guides/contrat.md)), ne partagez jamais de tokens ni de clés privées, et n'automatisez pas d'actions payantes (achat, déverrouillage) sans être sûr de ce que vous faites. Les endpoints, clés et formats peuvent changer ou être révoqués sans préavis.

**Quelle clé `code`/`key` utiliser ?**

Celle du **site web** (`vls.web.lyon:PRD`, dans le bundle Angular, donc publique) : elle est reproduite au [§ 3.1](authentification.md#31-client-token-taknv1) et donne un peu plus de permissions que celles des apps. Les clés iOS/Android sont différentes et ne sont pas reproduites ici. Pour l'API JCDecaux open data, créez votre propre clé gratuite.

**Pourquoi mes appels renvoient `406`, `415` ou une réponse d'une autre forme ?**

L'API négocie les versions par le header `Accept` (`application/vnd.{ressource}.v{n}+json`, [§ 4.1](conventions.md#41-négociation-de-contenu-versionnée)). Sans le bon media-type, certains endpoints refusent (`406`/`415`) et d'autres répondent avec une shape legacy. Le tableau de dépannage du [§ 4.2](conventions.md#42-erreurs-et-dépannage) liste les cas rencontrés.

**Le login « headless » échoue avec « déjà en cours d'utilisation sur un autre appareil ». Pourquoi ?**

Keycloak applique une politique _1 compte = 1 appareil connecté_, identifiée par le champ `device_id` du second formulaire. Il faut envoyer un `device_id` **stable** par appareil et se déconnecter proprement (`logout` avec `id_token_hint`, [§ 3.2](authentification.md#32-utilisateur--keycloak-openid-connect--pkce)). Fermer la session dans l'app officielle libère aussi l'association.

**Combien de temps les tokens durent-ils ?**

Client token : 2 h (renouvelable avec son `refreshToken`). Access token Keycloak : 30 min (15 min avant le 18/11/2026). Refresh token Keycloak : ~30 jours. Détail [§ 3](authentification.md).

**Puis-je déverrouiller un vélo depuis mon propre programme ?**

Techniquement, `POST /accounts/{id}/subscriptions/{subId}/trips` ([§ 5.6](guides/trajets.md)) est ce que fait l'app ; il faut un abonnement courant non verrouillé et les valeurs `bikeNumber`/`standNumber` de `GET /bikes?stationNumber=`. L'app ajoute un contrôle de distance (`bike.release.distance` = 200 m) que l'API ne vérifie pas. C'est une action **payante et réelle** : testez avec discernement, sur votre compte.

**Comment savoir si une information de ce document est encore vraie ?**

Chaque endpoint porte un statut (légende [§ 5](routes.md)) ; les lignes ✅ live ont été rejouées le 18/08/2026, puis le 15/09/2026 pour `sales`, `rewards/history` et les trajets en `v5`/`v6`, et le 15/10/2026 pour l'anonymisation de l'historique des trajets ([§ 5.6](guides/trajets.md)) et ce que `sales` en garde ([§ 5.7](guides/paiement.md)). Les captures datent de février-mars 2026 (app 3.3.1) et du 15 septembre 2026 (app 3.6.1). En cas de doute, rejouez la commande `curl` correspondante : c'est le meilleur test.

**Y a-t-il une spec OpenAPI ou une collection Postman ?**

Oui, les deux, dans ce dossier : [`cyclocity.openapi.yaml`](../cyclocity.openapi.yaml) (OpenAPI 3.1, environ 190 opérations, schémas des objets, extension `x-status` reprenant la légende du [§ 5](routes.md) ; validée avec `redocly lint`) et [`cyclocity.postman_collection.json`](../cyclocity.postman_collection.json) (Postman v2.1, une centaine de requêtes en 9 dossiers, importable dans Postman, Insomnia, Bruno ou Hoppscotch ; le premier appel remplit `{{takn}}` automatiquement). L'OpenAPI contient toutes les routes connues, chacune avec son niveau de preuve ; c'est la source unique, et le tableau du § 5 en est généré. La collection se limite aux routes utiles à la main.

---

© 2026 Yann Lombard, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr). Réutilisation libre en citant l'auteur, la licence et [la source](https://github.com/yannlombard/cyclocity-api-doc) ; ce que la licence couvre : [Licence](../README.md#licence).
