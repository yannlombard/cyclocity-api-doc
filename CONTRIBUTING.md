# Contribuer

Corrections, endpoints supplémentaires, autres contrats : ouvrez une issue ou une PR sur ce dépôt. Pour qu'une contribution soit facile à relire et à vérifier :

1. **Dites d'où vient l'information** et utilisez le bon statut (légende [§ 5](docs/routes.md)) : ✅ si vous l'avez observée en capture ou rejouée en `curl` (indiquez la date et la version de l'app), 🌐 si elle vient du bundle web, 📚 / 🧩 si elle est reprise d'un autre projet (citez-le). Une hypothèse non testée doit être annoncée comme telle.
2. **Joignez de quoi reproduire** : la commande `curl` complète (headers `Accept`/`Content-Type` compris) et un extrait de réponse. Les exemples de [`docs/guides/`](docs/guides) (`curl`, puis JSON) sont le modèle à suivre.
3. **Anonymisez tout** avant de partager : email, `accountId`, tokens (`Taknv1`, access/refresh/id token Keycloak, cookies `KEYCLOAK_*`), `deviceToken` push, numéro de téléphone, adresse, `pankey`/4 derniers chiffres de carte, `paymentRef`. Remplacez par des `{placeholders}` ou des valeurs fictives comme dans ce document. Les clés privées iOS/Android **ne doivent pas** être publiées ; la clé web est déjà publique.
4. **Pour vérifier une route ou en chercher de nouvelles** : suivez [`PROTOCOLE.md`](PROTOCOLE.md), qui dit quelle preuve donne quel statut.
5. **Pour une capture** : suivez la méthodologie du [§ 1.1](docs/methodologie.md#11-méthodologie-de-capture-charles-proxy) (une session Charles par scénario, app au premier plan, heures des actions physiques notées) et convertissez en `.chlsj` pour extraire méthode/chemin/headers/corps.
6. **Pour une autre ville** : précisez le `name` du contrat, le couple `vls.web.{contract}:PRD`, les clients Keycloak, le `redirect_uri` et ce qui diffère de Lyon ([§ 11](docs/autres-villes.md)).
7. **Style** : français, tableaux courts (les détails de shape vont sous le tableau, pas dans la cellule), blocs de code annotés (`bash`, `http`, `json`, `text`, `mermaid`), références internes en `§ n.m`.
8. **Routes** : elles ont une seule source, [`cyclocity.openapi.yaml`](cyclocity.openapi.yaml). Modifiez-la, puis lancez `npm ci`, `npm run generer` (réécrit [`docs/routes.md`](docs/routes.md)), `npm run verifier` et `npx @redocly/cli lint cyclocity.openapi.yaml`. Si la route est utile à la main, ajoutez-la à [`cyclocity.postman_collection.json`](cyclocity.postman_collection.json).

Toute correction, même d'une ligne, est utile : cette API n'est pas documentée officiellement et évolue sans préavis.
