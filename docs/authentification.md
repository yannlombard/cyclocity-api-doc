[← Sommaire](../README.md#sommaire)

# 3. Authentification

Deux systèmes de tokens **indépendants et cumulatifs** :

| Token                                                | Émetteur                                                    | Identifie             | Header                          | Durée de vie observée                                      |
| ---------------------------------------------------- | ----------------------------------------------------------- | --------------------- | ------------------------------- | ---------------------------------------------------------- |
| **Client token** (JWT `RS256`, compressé `zip: DEF`) | `POST api.cyclocity.fr/auth/environments/PRD/client_tokens` | l'application cliente | `Authorization: Taknv1 {token}` | **2 h** (`exp` - émission), renouvelable                   |
| **Access token** Keycloak (JWT)                      | `iam.cyclocity.fr`                                          | l'utilisateur         | `Identity: {token}`             | `expires_in: 1800` -> **30 min** (900 avant le 18/11/2026) |
| **Refresh token** Keycloak (JWT `HS512`)             | `iam.cyclocity.fr`                                          | -                     | (interne)                       | `refresh_expires_in ~2 590 000` -> **~30 jours**           |

- Endpoints **publics** (contrat, stations, offres, FAQ, vélos...) -> `Authorization: Taknv1` suffit.
- Endpoints **compte** (`/accounts/{id}/...`) -> `Authorization: Taknv1` **et** `Identity` obligatoires.

## 3.1 Client token (`Taknv1`)

```http
POST https://api.cyclocity.fr/auth/environments/PRD/client_tokens
Content-Type: application/json

{ "code": "vls.web.lyon:PRD", "key": "c3d9f5c22a9157a7cc7fe0e38269573bdd2f13ec48f867360ecdcbd35b196f87" }
```

Réponse `200` :

```json
{
  "refreshToken": "f5f2f35f-...",
  "accessToken": "eyJhbGciOiJSUzI1NiIsInppcCI6IkRFRiJ9.eJzV..."
}
```

En ligne de commande :

```bash
# Obtenir un client token (clé publique du site web) et le garder dans $TAKN
TAKN=$(curl -s -X POST https://api.cyclocity.fr/auth/environments/PRD/client_tokens \
  -H 'Content-Type: application/json' \
  -d '{"code":"vls.web.lyon:PRD","key":"c3d9f5c22a9157a7cc7fe0e38269573bdd2f13ec48f867360ecdcbd35b196f87"}' \
  | jq -r .accessToken)

# Premier appel public
curl -s "https://api.cyclocity.fr/contracts/lyon" -H "Authorization: Taknv1 $TAKN" | jq '{name, commercialName, type, features: (.features | length)}'

# Renouveler avec le refreshToken reçu (valable tant qu'il n'a pas expiré)
curl -s -X POST https://api.cyclocity.fr/auth/access_tokens \
  -H 'Content-Type: application/json' -d '{"refreshToken":"f5f2f35f-..."}'
```

Deux couples `code`/`key` circulent, un par front (les deux donnent des tokens quasi identiques) :

| `code`                                      | Utilisé par                                                                                                           | Différences de permissions                                                    |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `vls.web.lyon:PRD`                          | site `velov.grandlyon.com` (clé publique, dans le bundle JS)                                                          | + `cards:read`, `pricing:read`, `stationbikes:read`, `processes.patch.mail:*` |
| `vls.ios.lyon:PRD` / `vls.android.lyon:PRD` | app iOS / app Android (clés embarquées, distinctes ; non reproduites ici, voir « Où trouver les couples » ci-dessous) | permissions de base                                                           |

Le JWT (payload zlib-compressé) contient : `sub` (= code), `aud: "urn:takn-domain:cyclo:PRD"`, `exp`, `ver: "1"` et une map `prm` de permissions par micro-service (`com.jcdecaux.cyclocity.<service>` -> `ten` (tenants/contrats autorisés), `rol` (rôles)) :

```text
contracts:read, faqs:read, documents:{read,write,delete}, bikes:read, shops:read, stationevents:read
offers:read, contents:read, rewards:read, accounts:client, identities:client, news:read
parkings:read, defects:read, stations:read, events:read  (+ web : cards:read, pricing:read, stationbikes:read, processes.patch.mail:*)
```

Les tenants listés sont les **21 contrats** de la plateforme (voir [§ 11](autres-villes.md)).

### Où trouver les couples `code`/`key`

Ce sont des constantes de configuration des clients officiels (identiques pour tous les utilisateurs, **non liées à un compte**) ; JCDecaux peut les faire tourner à tout moment.

- **Site web** (`vls.web.lyon:PRD`) : dans le bundle Angular de `velov.grandlyon.com`, ouvrir `main-*.js` et chercher `clientKey:"..."` (objet `oAuth:{authHost, env:"PRD", clientKey, clientCode}`). Un simple `curl` du bundle suffit ; c'est la clé utilisée par la plupart des projets communautaires (et par le [Démarrage en 2 minutes](../README.md#démarrage-en-2-minutes)).
- **App Android** (`vls.android.lyon:PRD`) : décompiler l'APK (`apktool d com.jcdecaux.vls.lyon.apk`) ; `res/values/strings.xml` contient `auth_code`, `auth_key`, `auth_url`, `iam_client` (`vls-android-lyon`), `iam_url`, `iam_scope`, `redirect_uri`, `api_url`, ainsi que `opendata_url`/`opendata_key` (clé JCDecaux). La clé Android est **différente** de la clé iOS.
- **App iOS** (`vls.ios.lyon:PRD`) : pas de fichier de ressources lisible sans jailbreak ; la voie simple est une **capture réseau** de la requête `POST /auth/environments/PRD/client_tokens` (Charles Proxy / mitmproxy, avec le certificat racine du proxy installé et approuvé dans _Réglages > Général > Informations > Réglages des certificats_ ; l'app n'utilise pas de certificate pinning). Le couple n'est envoyé qu'à ce moment-là (au premier lancement ou quand le refresh token client a expiré, cf. ci-dessous) : il faut donc capturer un démarrage « à froid » ou provoquer l'expiration.

Sur Android récent, une capture MITM nécessite en plus que l'app fasse confiance aux certificats utilisateur : soit un appareil rooté, soit repackager l'APK avec un `network_security_config` autorisant `<certificates src="user" />` (méthode utilisée pour ces captures), soit Frida. Le `client_id` Keycloak et les `redirect_uri` sont dans les mêmes ressources.

**Renouvellement** (utilisé par l'app iOS quand le token approche de l'expiration) :

```http
POST /auth/access_tokens
Content-Type: application/json

{ "refreshToken": "f5f2f35f-..." }
```

-> `200 { "accessToken": "..." }` (le refresh token reste le même). Si le refresh token a expiré :

```http
HTTP/1.1 401
Bloot-Error-Code: auth.error.token.expiredRefreshToken

{ "code": "auth.error.token.expiredRefreshToken", "message": "Expired refresh token" }
```

-> l'app refait alors un `POST /auth/environments/PRD/client_tokens`.

**L'app Android 3.6.1** (📱, `pg/b`, `wg/g`, `og/c`) envoie ces deux `POST` en `Content-Type: application/json; charset=UTF-8` (son convertisseur Jackson), avec `Accept-Language` et son User-Agent mais sans `Taknv1` ([§ 4.5](conventions.md#45-en-têtes-posés-par-lapp-android-361)). Elle relit le token à chaque requête et ne le renouvelle qu'une fois son `exp` passé, sans marge. Elle passe alors par `access_tokens` si elle a un refresh token, par `client_tokens` sinon ; mais elle n'enregistre jamais le refresh token reçu (la même préférence est écrite deux fois, `ah/a.c()`), si bien qu'en pratique elle refait `client_tokens` à chaque expiration.

## 3.2 Utilisateur : Keycloak (OpenID Connect + PKCE)

Découverte OIDC : `https://iam.cyclocity.fr/realms/vls-default/.well-known/openid-configuration`

| Endpoint                   | URL                                                    |
| -------------------------- | ------------------------------------------------------ |
| authorization              | `/realms/vls-default/protocol/openid-connect/auth`     |
| token                      | `/realms/vls-default/protocol/openid-connect/token`    |
| logout (end_session)       | `/realms/vls-default/protocol/openid-connect/logout`   |
| userinfo                   | `/realms/vls-default/protocol/openid-connect/userinfo` |
| jwks                       | `/realms/vls-default/protocol/openid-connect/certs`    |
| introspection / revocation | `.../token/introspect`, `.../revoke`                   |

`code_challenge_methods_supported: [plain, S256]` ; grants : `authorization_code`, `refresh_token`, `password`, `client_credentials`, `device_code`, `ciba` (déclarés par Keycloak, seuls `authorization_code` et `refresh_token` sont observés côté clients publics).

**Clients OIDC** (publics, sans secret) :

| `client_id`                         | Front                                                 | `redirect_uri`                                                                                                                              | Particularités                                                            |
| ----------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `vls-ios-lyon` / `vls-android-lyon` | app iOS / app Android (VLSKit : `scope=openid email`) | `https://velov.grandlyon.com/openid_connect_login` (l'app intercepte la redirection)                                                        | scope `openid`, `ui_locales=fr`, `response_type=code`, PKCE S256, `nonce` |
| `vls-web-lyon`                      | site web                                              | `https://velov.grandlyon.com/openid_connect_login` (`response_mode=fragment`) et `.../assets/silent-check-sso.html` (`prompt=none`, iframe) | scope `openid`, PKCE S256                                                 |

Rôles realm présents dans l'access token : `contract-lyon-user`, `default-roles-vls-default`, `offline_access`, `uma_authorization`. Claims utiles : `sub` = **email** de l'utilisateur, `preferred_username` = email, `email_verified`, `locale`, `sid`, `azp` (client), `allowed-origins` (`https://velov.grandlyon.com`, `https://www.velov.grandlyon.com`, `https://velov.cyclocity.fr`). **Ni l'access token ni l'id token ne portent de claim `email`** (relevé du 18/11/2026) : l'adresse s'y lit dans `sub`/`preferred_username`, qui sont en fait l'**identifiant** Keycloak. Pour certains comptes (origine non établie), cet identifiant peut être un nom d'utilisateur sans `@` (observé en production le 18/11/2026), alors que le formulaire accepte l'adresse ; `GET /realms/vls-default/account` (access token en `Authorization: Bearer`, `Accept: application/json`) rend alors l'adresse dans son champ `email`, à côté de `username`.

### Flow de connexion (tel que le réalise l'app mobile, en « headless »)

```mermaid
sequenceDiagram
    autonumber
    participant App as App mobile
    participant KC as iam.cyclocity.fr (Keycloak)
    participant API as api.cyclocity.fr
    App->>KC: GET /auth?client_id=vls-ios-lyon&code_challenge=S256(verifier)&redirect_uri=.../openid_connect_login
    KC-->>App: 200 HTML, formulaire kc-form-login (username, password, credentialId)
    App->>KC: POST {action}&kc_locale=fr avec username, password (6 chiffres)
    alt compte déjà connecté ailleurs
        KC-->>App: 400 « déjà en cours d'utilisation sur un autre appareil »
    else identifiants invalides
        KC-->>App: 200 HTML, formulaire de login avec message d'erreur
    else OK
        KC-->>App: 200 HTML, formulaire vls-form-device-id
    end
    App->>KC: POST {action} avec device_id={identifiant stable de l'appareil}
    KC-->>App: 302 Location: .../openid_connect_login?code={authorization_code} + cookies KEYCLOAK_*
    App->>KC: POST /token avec grant_type=authorization_code, code, code_verifier, client_id
    KC-->>App: 200 { access_token (30 min), refresh_token (30 j), id_token }
    App->>API: GET /contracts/lyon/accounts/{email}/id avec Authorization: Taknv1, Identity: access_token
    API-->>App: 200 "{accountId}"
```

Détail des requêtes et des réponses HTML :

```text
1. GET  https://iam.cyclocity.fr/realms/vls-default/protocol/openid-connect/auth
        ?client_id=vls-ios-lyon&response_type=code&scope=openid&ui_locales=fr
        &redirect_uri=https://velov.grandlyon.com/openid_connect_login
        &code_challenge={S256(code_verifier)}&code_challenge_method=S256
        &state={state}&nonce={nonce}
   <- 200 HTML : <form id="kc-form-login" action="https://iam.cyclocity.fr/realms/vls-default/login-actions/authenticate?session_code=...&execution=...&client_id=vls-ios-lyon&tab_id=...&client_data=...">
        champs : username, password (placeholder « Votre code secret (6 chiffres) »), credentialId (hidden, vide)
        liens : .../login-actions/reset-credentials (mot de passe oublié), .../login-actions/registration (créer un compte),
                .../broker/lyon-google/login et .../broker/lyon-apple/login (connexion Google / Apple, voir plus bas)

2. POST {action du formulaire}&kc_locale=fr           (application/x-www-form-urlencoded)
        username={email}&password={code 6 chiffres}&credentialId=
   <- 200 HTML : <form id="vls-form-device-id" action=".../login-actions/authenticate?session_code=...&execution=...">
        champ caché device_id (rempli côté navigateur par device.js -> empreinte broprint.js)
     ou <- 400 HTML « Accès refusé. Ce compte est déjà en cours d'utilisation sur un autre appareil. »
     ou <- 200 HTML formulaire de login avec message d'erreur (identifiants invalides)

3. POST {action du formulaire device}                  device_id={identifiant stable de l'appareil}
   <- 302 Location: https://velov.grandlyon.com/openid_connect_login?state=...&session_state=...&iss=...&code={authorization_code}
        + cookies KEYCLOAK_SESSION / KEYCLOAK_IDENTITY (Max-Age 2 592 000 s = 30 j)

4. POST https://iam.cyclocity.fr/realms/vls-default/protocol/openid-connect/token
        grant_type=authorization_code&code={code}&code_verifier={verifier}
        &redirect_uri=https://velov.grandlyon.com/openid_connect_login&client_id=vls-ios-lyon
   <- 200 { access_token, expires_in: 1800, refresh_expires_in: 2591998, refresh_token,
           token_type: "Bearer", id_token, "not-before-policy": 0, session_state, scope: "openid profile email" }
```

Points importants :

- Le **mot de passe est un code à 6 chiffres** (contrainte du realm, placeholder du formulaire).
- Le **`device_id` doit être stable** par appareil : Keycloak applique une politique _1 compte = 1 appareil connecté_. Un `device_id` différent à chaque login (ou une session non fermée ailleurs) déclenche `400 « Ce compte est déjà en cours d'utilisation sur un autre appareil »`. Sur le web, `device.js` calcule une empreinte navigateur (broprint.js) ; l'app mobile envoie un identifiant numérique persistant.
- `client_data` (base64url JSON `{ru: redirect_uri, rt: "code", st: state}`) et `tab_id` sont générés par Keycloak et doivent être renvoyés tels quels.
- Le formulaire de login inclut `authChecker.js` : un polling de session toutes les 2 s vers `.../login-actions/restart?...&skip_logout=true`.
- Le token endpoint est aussi appelé avec un **double slash** par l'app (`//realms/vls-default/...`), toléré par le serveur.
- Un `redirect_uri` sans le chemin `/openid_connect_login` est refusé (`400 Paramètre invalide : redirect_uri`, VLSKit). Le domaine de redirection dépend de la ville (`www.dublinbikes.ie`, `www.valenbisi.es`...).
- Le front web (et VLSKit) déclare un endpoint `POST /auth/environments/PRD/account_tokens` (non observé).

En ligne de commande (une fois le `code` obtenu par le flow ci-dessus) :

```bash
# Échange code -> tokens (PKCE)
curl -s -X POST https://iam.cyclocity.fr/realms/vls-default/protocol/openid-connect/token \
  -H 'Content-Type: application/x-www-form-urlencoded' \
  --data-urlencode grant_type=authorization_code \
  --data-urlencode client_id=vls-ios-lyon \
  --data-urlencode redirect_uri=https://velov.grandlyon.com/openid_connect_login \
  --data-urlencode "code=$CODE" \
  --data-urlencode "code_verifier=$CODE_VERIFIER"
# -> { access_token, expires_in: 1800, refresh_expires_in, refresh_token, id_token, ... } ; IDENTITY=access_token

# Refresh
curl -s -X POST https://iam.cyclocity.fr/realms/vls-default/protocol/openid-connect/token \
  --data-urlencode grant_type=refresh_token --data-urlencode client_id=vls-ios-lyon \
  --data-urlencode "refresh_token=$REFRESH_TOKEN"

# Logout (RP-initiated)
curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' \
  "https://iam.cyclocity.fr/realms/vls-default/protocol/openid-connect/logout?id_token_hint=$ID_TOKEN&post_logout_redirect_uri=cyclocity-kc%3A%2F%2Fhttps%3A%2F%2Fvelov.grandlyon.com%2Fopenid_connect_logout"
```

**Refresh** :

```http
POST /realms/vls-default/protocol/openid-connect/token
Content-Type: application/x-www-form-urlencoded

grant_type=refresh_token&refresh_token={refresh_token}&client_id=vls-ios-lyon
```

L'app officielle envoie jusqu'à **4 refresh en parallèle** au démarrage (chaque module rafraîchit de son côté) ; tous répondent 200 (rotation de refresh token désactivée ou tolérante).

**Logout** (RP-initiated, tel que fait par l'app), voir aussi [§ 7.5](app-officielle.md#75-déconnexion-session-312) :

```text
GET /realms/vls-default/protocol/openid-connect/logout
    ?id_token_hint={id_token}
    &post_logout_redirect_uri=cyclocity-kc://https://velov.grandlyon.com/openid_connect_logout
    &state={state}
<- 302 Location: cyclocity-kc://https://velov.grandlyon.com/openid_connect_logout?state=...
```

Le schéma custom `cyclocity-kc://` est intercepté par l'app ; la 3.6.1 raccourcit la valeur en `post_logout_redirect_uri=cyclocity-kc://openid_connect_logout` (les deux formes sont acceptées, `302` vers la valeur envoyée). Un logout par `POST .../logout` avec `refresh_token` fonctionne aussi mais **ne libère pas toujours l'association device**, d'où l'erreur « déjà en cours d'utilisation » à la reconnexion : utilisez `id_token_hint`.

**L'app Android 3.6.1** (📱, lue le 23/10/2026 : `pg/o`, bibliothèque AppAuth, `res/values/strings.xml`) passe tout le parcours dans un Custom Tab du navigateur, sans formulaire natif ni WebView. Ses requêtes :

| Étape        | Requête de l'app Android 3.6.1                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Autorisation | `GET /auth?client_id=vls-android-lyon&response_type=code&scope=openid email&redirect_uri=https://velov.grandlyon.com/openid_connect_login&ui_locales={langue du téléphone}&state&nonce&code_challenge&code_challenge_method=S256`, **sans `prompt`** ni `kc_idp_hint` (Google et Apple sont les boutons de la page). Inscription : `prompt=create`. Changement de code : `kc_action=UPDATE_PASSWORD` ; d'email : `kc_action=UPDATE_EMAIL` et `redirect_uri=…/openid_connect_email` |
| Code         | `POST /token` : `grant_type=authorization_code`, `code`, `redirect_uri`, `code_verifier`, `client_id`, sans authentification du client                                                                                                                                                                                                                                                                                                                                             |
| Refresh      | `POST /token` : `grant_type=refresh_token`, `refresh_token`, `client_id` ; seulement une fois l'access token expiré, sans marge                                                                                                                                                                                                                                                                                                                                                    |
| Logout       | `GET /logout?id_token_hint={id_token}&post_logout_redirect_uri=https://velov.grandlyon.com/openid_connect_logout&state={state}` dans le Custom Tab -> `302` vers cette URL. Ni `POST /logout` ni révocation. Le `DELETE /accounts/{id}/devices` vient **après**, au retour du navigateur                                                                                                                                                                                           |

Le client `vls-ios-lyon` accepte lui aussi `scope=openid email` et ce `post_logout_redirect_uri` en `https` (vérifié le 23/10/2026, page de login servie et `302` vers `https://velov.grandlyon.com/openid_connect_logout?state=…`). L'app n'appelle ni `/userinfo`, ni `/token/introspect`, ni `.well-known` : la configuration AppAuth est écrite en dur.

### Création de compte (observée, session 12)

L'inscription se fait **entièrement dans Keycloak** ; le compte Cyclocity est créé automatiquement au premier login :

```text
1. GET  /realms/vls-default/login-actions/registration?client_id=vls-ios-lyon&tab_id=...&client_data=...&kc_locale=fr
   <- formulaire kc-register-form : email, password, password-confirm
2. POST /realms/vls-default/login-actions/registration?session_code=...&execution=...&client_id=...&tab_id=...&client_data=...&kc_locale=fr
        email={email}&password={6 chiffres}&password-confirm={6 chiffres}
   <- 302 .../login-actions/required-action?execution=VERIFY_EMAIL&...
3. GET  .../required-action?execution=VERIFY_EMAIL     <- « Un email avec des instructions... a été envoyé »
4. (clic sur le lien du mail) GET .../login-actions/action-token?key={jwt}&client_id=...&tab_id=...&client_data=...
   <- page « Confirmez la validité de l'adresse mail » puis « Votre email a été vérifié. »
5. Retour dans l'app : le flow reprend, redirection avec ?code=... ; si le flow a expiré :
   .../login-actions/restart -> 302 .../openid_connect_login?error=temporarily_unavailable&error_description=authentication_expired
6. Login normal -> GET /contracts/lyon/accounts/{email}/id retourne un nouvel UUID ; le compte est créé « vide » :
   { type:"END_USER", email, address:{}, defaultLocale:"fr", optInSystem:"UNSEEN", optInPartner:"UNSEEN",
     completion:0.0, paymentInfosId, isAnonymous:false, isLocked:false, children:[], stations:[], tags:[] }
   GET .../payment -> { paymentValid:false } ; GET .../rewards -> 404 rewards.exception.notfound.account ;
   GET .../alerts -> [NO_VALID_SUBSCRIPTIONS]
```

La complétion du profil (nom, prénom, date de naissance, adresse, téléphone) passe ensuite par `PATCH /contracts/lyon/accounts/{id}` ([§ 5.3](guides/compte.md)) et l'enregistrement d'une CB par un process `REGISTER_PAYMENT_METHOD` ([§ 6](guides/process.md)).

### Connexion par Google ou Apple (observée, session 13, app 3.6.1)

La page de login Keycloak propose deux **identity providers** (brokers), `lyon-google` et `lyon-apple`. Le flow reste celui de l'app (PKCE, `client_id=vls-ios-lyon`, même `redirect_uri`) ; seule l'étape « formulaire de login » est remplacée par un aller-retour chez le fournisseur, et **le formulaire `device_id` est rejoué après le retour** (`post-broker-login`) : la politique « 1 compte = 1 appareil » s'applique aussi aux comptes sociaux.

```text
1. GET  /realms/vls-default/protocol/openid-connect/auth?client_id=vls-ios-lyon&...          (comme ci-dessus)
   <- 200 HTML, liens <a href="/realms/vls-default/broker/lyon-google/login?client_id=vls-ios-lyon&tab_id=...&client_data=...&session_code=...">
2. GET  /realms/vls-default/broker/lyon-google/login?client_id=...&tab_id=...&client_data=...&session_code=...
   <- 303 Location: https://accounts.google.com/o/oauth2/v2/auth?scope=openid+profile+email&state={state Keycloak}&...
      (Apple : 303 Location: https://appleid.apple.com/auth/authorize?response_mode=form_post&scope=openid+name+email&...)
3. (consentement chez le fournisseur)
   Google : GET  /realms/vls-default/broker/lyon-google/endpoint?state=...&code=...&scope=...   -> 302
   Apple  : POST /realms/vls-default/broker/lyon-apple/endpoint  state=...&code=...  (form_post) -> 302
4. Première connexion avec ce fournisseur seulement :
   GET /realms/vls-default/login-actions/first-broker-login?client_id=...&tab_id=...&client_data=...  -> 302
   GET /realms/vls-default/broker/after-first-broker-login?session_code=...&client_id=...&tab_id=...   -> 302
   (aucun formulaire ni vérification d'email : l'utilisateur Keycloak est créé sans intervention)
5. GET  /realms/vls-default/login-actions/post-broker-login?client_id=...&tab_id=...&client_data=...
   <- 200 HTML : le même <form id="vls-form-device-id"> qu'au login par mot de passe
   POST /realms/vls-default/login-actions/post-broker-login?session_code=...&execution=...   device_id={identifiant stable}
   <- 302 Location: .../broker/after-post-broker-login?session_code=...&client_id=...&client_data=...
   GET  .../broker/after-post-broker-login?...
   <- 302 Location: https://velov.grandlyon.com/openid_connect_login?state=...&session_state=...&iss=...&code={authorization_code}
6. POST /token (grant_type=authorization_code, code, code_verifier...)   -> tokens, comme au login par mot de passe
```

Côté API, le compte Cyclocity est créé **au premier `GET /accounts/{email}/id`** qui suit (`createdAt` = l'instant du login), pré-rempli avec ce que le fournisseur transmet :

- `email` = celui du profil Google, ou l'**adresse relais** `xxxxxxxxxx@privaterelay.appleid.com` si l'utilisateur a choisi « Masquer mon adresse » chez Apple : c'est cette adresse que porte le token Keycloak et que l'app résout avec `/accounts/{email}/id`, pas l'adresse Apple réelle ;
- `firstName` / `lastName` remplis, `defaultLocale` repris du fournisseur (`"en"` observé via Google), `completion: 0.4`, `optInSystem` / `optInPartner: "UNSEEN"`, `address: {}` ;
- `GET .../payment` -> `{ paymentValid: false }`, `GET .../rewards/` -> `404 rewards.exception.notfound.account`, `GET .../alerts` -> `[NO_VALID_SUBSCRIPTIONS]` (comme un compte créé par le formulaire, § précédent).

Un compte créé ainsi n'a vraisemblablement pas de code secret tant que l'utilisateur n'en définit pas un via `.../login-actions/reset-credentials` (comportement standard de Keycloak, non testé) : le formulaire `kc-form-login` ne le connecte donc pas. Le logout est le même (`GET .../logout?id_token_hint=...`, [§ 7.5](app-officielle.md#75-déconnexion-session-312)).

Pour sauter la page de login et partir directement chez le fournisseur, `GET .../auth` accepte le paramètre standard `kc_idp_hint=lyon-google` ou `kc_idp_hint=lyon-apple` : Keycloak répond alors `303 Location: .../broker/{alias}/login?session_code=...&client_id=vls-ios-lyon&tab_id=...` sans servir le formulaire (vérifié par requête directe le 15/09/2026). Le `redirect_uri` reste le seul autorisé, `https://velov.grandlyon.com/openid_connect_login` : tout schéma custom (`cyclocity-kc://...`, `love://...`) est refusé (`400 Paramètre invalide : redirect_uri`), même si l'app utilise `cyclocity-kc://` en `post_logout_redirect_uri`.

## 3.3 Requêtes authentifiées : résumé

```http
GET /contracts/lyon/accounts/{accountId}
Authorization: Taknv1 {clientToken}
Identity: {keycloakAccessToken}
Accept: application/vnd.account.v4+json
```

```bash
# Résoudre son accountId puis lire son profil
ACCOUNT_ID=$(curl -s "https://api.cyclocity.fr/contracts/lyon/accounts/user%40example.com/id" -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY" | tr -d '"')
curl -s "https://api.cyclocity.fr/contracts/lyon/accounts/$ACCOUNT_ID" -H "Authorization: Taknv1 $TAKN" -H "Identity: $IDENTITY" -H 'Accept: application/vnd.account.v4+json' | jq .
```

- L'`accountId` (UUID) se résout depuis l'email : `GET /contracts/lyon/accounts/{email}/id` -> `"0f1e2d3c-..."` (chaîne JSON). L'app appelle cet endpoint (deux fois !) juste après le token exchange.
- L'UUID est accepté **en majuscules ou minuscules** (l'app iOS envoie en majuscules).
- Sans `Identity` (ou avec un `accountId` invalide comme `null`) -> `403` HTML Tomcat.
- Comportements rapportés par VLSKit (non revérifiés) : `Identity` seul suffit à certaines lectures, mais `POST .../trips` sans `Taknv1` -> `401 {"code":"accounts.exception.unauthorized.access"}` ; JWT Keycloak mis dans `Authorization` -> `403 {"message":"Invalid Takn"}` ; aucun `Authorization` -> `403 {"code":"role.not.allowed"}` ; refresh token Keycloak envoyé à `/auth/access_tokens` -> `401 auth.error.token.badRefreshToken` ; `Authorization: Bearer {clientToken}` accepté comme alias de `Taknv1`.
- Certains endpoints répondent **`415 Unsupported Media Type`** avec `Accept: */*` et **`406 Not Acceptable`** avec un mauvais `Accept` (`rewards/configurations`, `bikes/ratings`, `defects`, `transactions`) : il faut le media-type versionné exact ; d'autres basculaient sur une **shape legacy** (`stations/{n}` sans `Accept` -> `{label, open, connected, code, country, agency, district, nbBikeBases, nbBikes, bikes:[{bikeType, bikeBaseNo, bikeNo, bikeAvailable}], bonus}`). **Retirée au 23/10/2026** : sans `Accept`, `stations` et `stations/{n}` répondent désormais en `application/station+json`, avec les mêmes champs que `vnd.station.v4`.

## 3.4 Ancien service d'identité `/identities/...` (pré-Keycloak)

Toujours déployé et déclaré dans le front web (feature `keycloak.enabled: true` sur Lyon -> non utilisé, mais d'autres contrats peuvent encore l'utiliser) :

| Méthode            | Endpoint                                                                                  | Rôle                                                                                                     | Statut             |
| ------------------ | ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------ |
| `GET`              | `/identities/users/login?takn={clientToken}&email=&password=&redirect_uri=`               | login legacy -> `302 {redirect_uri}?error=401&error_description=identities.exception.bad.logon` si échec | ✅ (échec observé) |
| `GET`              | `/identities/contracts/{contract}/users/login`                                            | login sur un contrat                                                                                     | 🌐                 |
| `POST`             | `/identities/token`                                                                       | échange de token                                                                                         | 🌐 📚              |
| `POST`             | `/identities/contracts/{contract}/users`                                                  | créer un utilisateur                                                                                     | 🌐 📚              |
| `GET/PATCH/DELETE` | `/identities/contracts/{contract}/users/{email}/`                                         | lire / modifier / supprimer                                                                              | 🌐 📚              |
| `GET`              | `/identities/contracts/{contract}/users/{email}/verify`                                   | vérifier l'existence                                                                                     | 🌐                 |
| `POST`             | `/identities/contracts/{contract}/users/{email}/reset`                                    | reset mot de passe                                                                                       | 🌐 📚              |
| `GET`              | `/identities/contracts/{contract}/verify/{email}/registration`, `/reset`, `/redefineMail` | liens de validation par email                                                                            | 🌐                 |
| `GET`              | `/identities/users/{email}`, `/identities/users/{email}/reset`                            | contrôle email / reset (multi-contrats)                                                                  | 🌐                 |
| `GET`              | `/identities/contracts/{contract}/anonymous?password=&stationId=&redirect_uri=`           | accès anonyme (borne)                                                                                    | 📚                 |

Flow legacy complet (Pikari0 2018, encore utilisé par [konnectors/velov](https://github.com/konnectors/velov) en 2024 et [haylinmoore/dublinbikes](https://github.com/haylinmoore/dublinbikes)) : `GET /identities/users/login?takn={clientToken}&email=...&password=...&redirect_uri=https://velov.grandlyon.com/openid_connect_login` -> `302 .../openid_connect_login?code={code}` -> `POST /identities/token?grant_type=authorization_code&code={code}&redirect_uri=...` (header `Authorization: Taknv1`, corps vide) -> `{ access_token, token_type, refresh_token, expires_in, scope, id_token }` ; l'**`id_token`** servait alors de header `Identity` ; refresh via `POST /identities/token?grant_type=refresh_token&refresh_token=...&redirect_uri=...`. Sur Lyon (`keycloak.enabled: true`) c'est le flow Keycloak ([§ 3.2](#32-utilisateur--keycloak-openid-connect--pkce)) qui fait foi.

```bash
# Login legacy (suivre la redirection et lire ?code=... ou ?error=... dans l'URL finale)
curl -s -o /dev/null -w '%{redirect_url}\n' \
  "https://api.cyclocity.fr/identities/users/login?takn=$TAKN&email=user%40example.com&password=123456&redirect_uri=https%3A%2F%2Fvelov.grandlyon.com%2Fopenid_connect_login"
# -> https://velov.grandlyon.com/openid_connect_login?code=...   (ou ?error=401&error_description=identities.exception.bad.logon)
curl -s -X POST "https://api.cyclocity.fr/identities/token?grant_type=authorization_code&code=$CODE&redirect_uri=https%3A%2F%2Fvelov.grandlyon.com%2Fopenid_connect_login" -H "Authorization: Taknv1 $TAKN"
```

Codes d'erreur `identities.exception.*` : `bad.logon`, `bad.token`, `generic`, `notfound.user`, `conflict.user.email`, `internal.send.mail`, `token.invalid`, `token.invalid.contract`, `email.token.expired`, `email.validation.done`, `email.not.verified`, `email.validation.errorRedirect.failed`, `password.validation.failed`, `login.too_many_attempts`.

---

© 2026 Yann Lombard, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr). Réutilisation libre en citant l'auteur, la licence et [la source](https://github.com/yannlombard/cyclocity-api-doc) ; ce que la licence couvre : [Licence](../README.md#licence).
