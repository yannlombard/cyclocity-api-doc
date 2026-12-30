[← Sommaire](../README.md#sommaire)

# 11. Autres villes / contrats Cyclocity

`GET https://api.cyclocity.fr/contracts` (client token suffisant) renvoie les **21 contrats** de la plateforme, la même liste que les tenants du client token ([§ 3.1](authentification.md#31-client-token-taknv1)). Toutes les routes `/contracts/{contract}/...` de cette documentation s'appliquent en remplaçant `lyon` ; les fronts web officiels de toutes ces villes embarquent **le même bundle Angular** (config `backend.host: api.cyclocity.fr`, `oAuth.clientCode: vls.web.{contract}:PRD`, `iam.client: vls-web-{contract}`, realm `vls-default`, redirection `{origin}/openid_connect_login`) :

| `name`         | Service (`commercialName`) | Front web                 | Notes                                                                                                                 |
| -------------- | -------------------------- | ------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `lyon`         | Vélo'v                     | velov.grandlyon.com       | cette documentation                                                                                                   |
| `nantes`       | Naolib (ex-Bicloo)         | velo.naolib.fr            | GBFS aussi sur transport.data.gouv.fr                                                                                 |
| `toulouse`     | VélôToulouse               | velotoulouse.tisseo.fr    |                                                                                                                       |
| `nancy`        | vélOstan'lib               | velostanlib.fr            |                                                                                                                       |
| `besancon`     | Ginko VéloCité             | velocite.ginko.voyage     |                                                                                                                       |
| `amiens`       | Velam                      | velam.amiens.fr           |                                                                                                                       |
| `mulhouse`     | VéloCité / Compte Mobilité |                           |                                                                                                                       |
| `cergy`        | vélO2                      | velo2.cyclocity.fr        |                                                                                                                       |
| `valence`      | Valenbisi (Espagne)        | valenbisi.es              | clients `vls.android.valence:PRD` / `vls-android-valence` ([valenbisi-mcp](https://github.com/galimru/valenbisi-mcp)) |
| `seville`      | Sevici                     | sevici.es                 |                                                                                                                       |
| `bruxelles`    | Villo!                     | villo.be                  | [villo-tracker](https://github.com/lopagela/villo-tracker)                                                            |
| `namur`        | Li Bia Vélo                |                           |                                                                                                                       |
| `luxembourg`   | vel'OH!                    | myveloh.lu                |                                                                                                                       |
| `dublin`       | dublinbikes                | dublinbikes.ie            | `vls.web.dublin:PRD`, iOS `id1539150180` ([dublinbikes](https://github.com/haylinmoore/dublinbikes))                  |
| `ljubljana`    | BicikeLJ                   | bicikelj.si               | [bicikelj_scraper](https://github.com/felixwoestmann/bicikelj_scraper)                                                |
| `maribor`      | MBajk                      |                           |                                                                                                                       |
| `vilnius`      | Cyclocity Vilnius          | cyclocity.lt              |                                                                                                                       |
| `lund`         | Lundahoj (SEK)             |                           |                                                                                                                       |
| `lillestrom`   | Bysykkel (NOK)             |                           |                                                                                                                       |
| `toyama`       | CyclOcity Toyama (JPY)     |                           |                                                                                                                       |
| `jcdecauxbike` | JCDecaux Bike              | jcdecauxbike.cyclocity.fr | absent de la doc GBFS officielle                                                                                      |

Chaque contrat expose ses propres `features` (Lyon : 175-185 selon la date), offres, badges et clients Keycloak. Les listes plus anciennes (Wikipedia : Paris Vélib' 2007-2017, Marseille, Rouen, Créteil, Vienne, Göteborg, Brisbane...) ne reflètent plus la plateforme actuelle. La feature `user.multiple.contracts: true` indique qu'un même email peut avoir un compte sur plusieurs villes.

---

© 2026 Yann Lombard, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr). Réutilisation libre en citant l'auteur, la licence et [la source](https://github.com/yannlombard/cyclocity-api-doc) ; ce que la licence couvre : [Licence](../README.md#licence).
