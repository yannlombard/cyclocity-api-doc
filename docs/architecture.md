[← Sommaire](../README.md#sommaire)

# 2. Architecture générale

```mermaid
flowchart LR
    subgraph clients["Clients officiels"]
        app["App iOS / Android<br/><i>Vélo'v officiel</i>"]
        web["Site velov.grandlyon.com<br/><i>Angular</i>"]
    end

    iam["<b>iam.cyclocity.fr</b><br/>Keycloak, realm <code>vls-default</code>"]

    subgraph api["<b>api.cyclocity.fr</b><br/>Apache + Spring/Tomcat, erreurs « Bloot »"]
        auth["/auth/...<br/>tokens applicatifs (Taknv1)"]
        contracts["/contracts/{contract}/...<br/>ressources métier, multi-tenant (contract = ville)"]
        identities["/identities/...<br/>ancien service d'identité (pré-Keycloak), encore actif"]
        documents["/documents/...<br/>CGU, justificatifs"]
    end

    jcd["api.jcdecaux.com/vls/v3<br/>open data officiel (carte de l'app)"]
    worldline["payment.direct.worldline-solutions.com<br/>paiement CB hébergé (Worldline/Ogone)"]
    matomo["matomo.jcdecaux.com<br/>analytics"]

    app & web -- "OIDC / PKCE, puis access + refresh token" --> iam
    app & web -- "Authorization: Taknv1 {clientToken}<br/>Identity: {keycloakAccessToken}" --> api
    app -- "apiKey" --> jcd
    app & web -. "redirection checkout" .-> worldline
    app & web -.-> matomo
```

- **Base URL** : `https://api.cyclocity.fr`
- **Contrat Lyon** : `lyon` -> toutes les routes métier sont préfixées `/contracts/lyon/...`
- **Identité** : Keycloak, `https://iam.cyclocity.fr/realms/vls-default`
- **Backend** : le contrat Lyon est de type `VLS2` (feature `vls.type`), l'ancien système « Kiwi » subsiste comme référentiel externe (`externalSrc: "KIWI"`, `kiwiId`, `subtypeKiwiId`).
- **User-Agent** de l'app officielle : `Velov/3.3.1 (com.jcdecaux.vls.lyon; build:030301; iOS 26.3.0) Alamofire/5.10.2`, puis `Velov/3.6.1 (com.jcdecaux.vls.lyon; build:030601; iOS 27.0.0) Alamofire/5.10.2` en septembre 2026 (aucun contrôle de User-Agent constaté). Les appels au token endpoint Keycloak partent hors Alamofire, en `Velov/030601 CFNetwork/... Darwin/27.0.0`.

---

© 2026 Yann Lombard, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr). Réutilisation libre en citant l'auteur, la licence et [la source](https://github.com/yannlombard/cyclocity-api-doc) ; ce que la licence couvre : [Licence](../README.md#licence).
