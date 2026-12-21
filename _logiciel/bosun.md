---
title: "Bosun : SSO Keycloak et Google pour Kubernetes"
card_title: Bosun
headline: "Bosun : un bastion SSO devant l'API Kubernetes"
description: >-
  Bosun, passerelle devant l'API Kubernetes : connexion kubectl avec Keycloak
  ou Google, RBAC par personne, journaux nominatifs. Installation pas à pas.
lede: >-
  Bosun se place entre kubectl et vos clusters. Chacun s'y connecte avec son
  compte Keycloak ou Google, chaque requête part sous son nom, et le RBAC de
  Kubernetes décide du reste. Pourquoi je l'ai écrit, et comment l'installer,
  dans le cluster ou sur une machine à côté.
kicker: Kubernetes · Sécurité
card_kicker: Passerelle Kubernetes
date: 2026-12-21
version: 0.1.0
order: 2
image: /assets/img/og/bosun.png
app_icon:
  src: /assets/img/bosun/logo.svg
  alt: "Logo de Bosun : un sifflet de maître d'équipage en laiton sur un écusson bleu marine"
  round: true
hero_visual: gateway
header_cta: { label: Installer, url: "#installer" }
ctas:
  - { label: Installer, url: "#installer", icon: download }
  - { label: Code sur GitHub, url: "https://github.com/FlogFr/bosun", style: btn-outline }
facts:
  - { label: Rôle, value: "Passerelle d'authentification devant l'API Kubernetes" }
  - { label: Connexion, value: "Keycloak · Google Workspace (OpenID Connect)" }
  - { label: Clusters, value: "Talos, Amazon EKS, tout cluster conforme" }
  - { label: Déploiement, value: "Dans le cluster (Helm) ou à côté (binaire, conteneur)" }
  - { label: Plateformes, value: "linux/amd64 · linux/arm64" }
  - { label: Langage, value: Go }
  - { label: Version, value: "0.1.0, décembre 2026" }
  - { label: Code source, value: GitHub, url: "https://github.com/FlogFr/bosun" }
  - { label: Documentation, value: "Guides complets (en anglais)", url: "https://github.com/FlogFr/bosun/tree/main/docs" }
# TODO: licence (see claude/docs/content-status.md)
features:
  - { label: Fournisseurs d'identité, text: "Keycloak et Google Workspace, plusieurs à la fois. La configuration accepte aussi d'autres fournisseurs OpenID Connect standard." }
  - { label: Validation complète, text: "Signature, algorithmes autorisés (jamais none ni HMAC), émetteur, audience, expiration, e-mail vérifié, domaine Google Workspace." }
  - { label: Identité imposée, text: "<code>kubectl --as</code> et les en-têtes d'identité forgés sont refusés : Bosun seul décide qui vous êtes." }
  - { label: Tout kubectl, text: "get, apply, watch, logs -f, exec, attach, port-forward : tout passe, sessions longues comprises." }
  - { label: Tout cluster conforme, text: "Dans le cluster ou à côté : Talos, Amazon EKS, kubeadm, k3s…" }
  - { label: Léger · Exploitable, text: "Un binaire statique d'environ 11 Mo, image distroless. Journaux JSON, sondes de santé, certificats renouvelés sans redémarrage." }
install:
  - { id: helm, name: Dans le cluster, primary: true, formats: "Chart Helm (.tgz) · image ghcr.io/flogfr/bosun", url: "https://github.com/FlogFr/bosun/releases/latest", note: "Le plus simple : Bosun parle à l'API server avec son compte de service." }
  - { id: binaire, name: À côté du cluster, formats: "Binaire linux amd64 · arm64, ou la même image", url: "https://github.com/FlogFr/bosun/releases/latest", note: "Sur une machine bastion, en service systemd ou en conteneur." }
terminals:
  helm_tls:
    - kubectl create namespace bosun
    - kubectl -n bosun create secret tls bosun-tls --cert=tls.crt --key=tls.key
  helm_install:
    - VERSION=v0.1.0
    - 'helm install bosun "https://github.com/FlogFr/bosun/releases/download/$VERSION/bosun-${VERSION#v}.tgz" --namespace bosun --values values.yaml'
    - kubectl -n bosun rollout status deployment/bosun
  out_admin:
    - "# Talos : talosctl kubeconfig --nodes 203.0.113.11 ./admin.kubeconfig"
    - "kubectl --kubeconfig ./admin.kubeconfig config view --raw -o jsonpath='{.clusters[0].cluster.server}'"
    - "kubectl --kubeconfig ./admin.kubeconfig config view --raw -o jsonpath='{.clusters[0].cluster.certificate-authority-data}' | base64 -d > ca.crt"
  out_rbac:
    - kubectl --kubeconfig ./admin.kubeconfig create namespace bosun
    - kubectl --kubeconfig ./admin.kubeconfig -n bosun create serviceaccount bosun
    - kubectl --kubeconfig ./admin.kubeconfig apply -f bosun-rbac.yaml
  out_token:
    - kubectl --kubeconfig ./admin.kubeconfig apply -f bosun-token.yaml
    - "kubectl --kubeconfig ./admin.kubeconfig -n bosun get secret bosun-token -o jsonpath='{.data.token}' | base64 -d > token"
  out_binary:
    - VERSION=v0.1.0
    - "ARCH=amd64   # ou arm64"
    - 'curl -fsSLO "https://github.com/FlogFr/bosun/releases/download/$VERSION/bosun_${VERSION}_linux_${ARCH}.tar.gz"'
    - 'curl -fsSLO "https://github.com/FlogFr/bosun/releases/download/$VERSION/SHA256SUMS"'
    - sha256sum --check --ignore-missing SHA256SUMS
    - 'tar -xzf "bosun_${VERSION}_linux_${ARCH}.tar.gz"'
    - ./bosun --version
  out_user:
    - sudo cp bosun /usr/local/bin/bosun
    - sudo useradd --system --no-create-home --shell /usr/sbin/nologin bosun
    - sudo chown -R bosun:bosun /etc/bosun
  out_start:
    - sudo systemctl daemon-reload
    - sudo systemctl enable --now bosun
    - journalctl -u bosun -f
  out_docker:
    - sudo chown -R 65532:65532 /etc/bosun
    - docker run -d --name bosun --restart unless-stopped -p 8443:8443 -v /etc/bosun:/etc/bosun:ro ghcr.io/flogfr/bosun:v0.1.0 --config /etc/bosun/config.yaml
  out_ready:
    - curl -s http://127.0.0.1:8081/readyz
  eks:
    - aws eks create-access-entry --cluster-name production --principal-arn arn:aws:iam::111122223333:role/bosun --username bosun
    - aws eks describe-cluster --name production --query cluster.endpoint --output text
    - aws eks describe-cluster --name production --query cluster.certificateAuthority.data --output text | base64 -d > ca.crt
  kubelogin:
    - kubectl krew install oidc-login
    - "# ou : brew install kubelogin"
    - kubectl oidc-login --help
  logout:
    - kubectl oidc-login clean
  eks_close:
    - aws eks update-cluster-config --name production --resources-vpc-config endpointPublicAccess=true,publicAccessCidrs=203.0.113.20/32
related:
  - /logiciel/the-art-of-kubernetes/
  - /son/meredsp206/
schema:
  "@type": SoftwareApplication
  operatingSystem: Linux
  applicationCategory: SecurityApplication
  softwareVersion: 0.1.0
  downloadUrl: https://github.com/FlogFr/bosun/releases/latest
  image: https://studio-xci.fr/assets/img/bosun/logo-512.png
  sameAs:
    - https://github.com/FlogFr/bosun
schema_name: Bosun
---

## Pourquoi Bosun {#pourquoi}

Dans beaucoup d'équipes, l'accès à un cluster Kubernetes, c'est un kubeconfig
d'administration copié d'un poste à l'autre, ou un certificat client par
personne. Ça marche, mais :

- **on ne sait pas qui fait quoi** : avec un kubeconfig partagé, l'API server
  voit le même compte pour tout le monde ;
- **on ne retire pas un accès proprement** : Kubernetes ne sait pas révoquer
  un certificat client avant son expiration, et quelqu'un qui quitte l'équipe
  garde le sien ;
- **les droits se règlent mal** : un même fichier donne les mêmes droits à
  tous ceux qui l'ont.

La bonne réponse est connue : que chacun se connecte avec son compte
d'entreprise, celui de son SSO, et que le RBAC de Kubernetes s'applique à
cette personne. Kubernetes sait valider lui-même des jetons OpenID Connect,
mais il faut alors configurer chaque API server : changer la configuration
machine sur Talos, et sur Amazon EKS se limiter à un seul fournisseur OIDC par
cluster, donc pas Keycloak et Google ensemble. Les jetons de Google, eux, ne
portent aucun groupe.

Bosun prend l'autre chemin : une passerelle placée devant l'API server, qui ne
demande aucune modification du cluster. Elle vérifie l'identité de chaque
requête, puis la transmet au nom de la personne grâce à l'emprunt d'identité
de Kubernetes (*impersonation*). Bosun devient ainsi le bastion de l'API
Kubernetes : une seule porte d'entrée, où chacun s'identifie avec son SSO, et
où chaque passage est journalisé à son nom.

Pour l'instant, Bosun est compatible avec **Keycloak** et **Google**
(comptes Google Workspace) : ce sont les deux fournisseurs documentés et
présentés ici.

## Comment ça marche {#principe}

1. **Connexion.** Au premier `kubectl`, le plugin kubelogin ouvre le
   navigateur sur la page de connexion Keycloak ou Google. Il garde ensuite la
   session et renouvelle le jeton en arrière-plan.
2. **Requête.** kubectl envoie chaque requête à Bosun avec le jeton d'identité
   (*ID token*) obtenu.
3. **Vérification.** Bosun vérifie le jeton : signature avec les clés publiées
   par le fournisseur, algorithme, émetteur, audience, expiration, e-mail
   vérifié et, pour Google, le domaine Workspace. Un jeton invalide est refusé
   (`401`) et n'atteint jamais le cluster.
4. **Transmission.** Bosun transmet la requête à l'API server avec sa propre
   identité, en demandant d'agir en tant que la personne :
   `keycloak:alice@example.com`, dans le groupe `keycloak:developers`. Le
   préfixe nomme le fournisseur, pour que deux fournisseurs ne puissent pas
   produire le même nom.
5. **Autorisation.** Le RBAC de Kubernetes décide, comme si la personne était
   connectée directement. Bosun n'ajoute aucune règle d'autorisation à lui.
6. **Journal.** Bosun écrit une ligne JSON par requête, avec l'utilisateur et
   ses groupes.
{: .numbered}

Bosun n'a ni page de connexion, ni session, ni secret client : la connexion
est l'affaire de kubelogin, Bosun ne fait que vérifier. Il reste sans état, et
plusieurs instances peuvent tourner côte à côte (le chart Helm en lance deux).

{% include features.html items=page.features %}

Côté utilisateur, rien ne change à part la connexion :

```text
$ kubectl auth whoami
ATTRIBUTE   VALUE
Username    keycloak:alice@example.com
Groups      [keycloak:developers system:authenticated]
```

Et côté administrateur, chaque requête laisse une ligne comme celle-ci
(mise en forme pour la lecture ; Bosun écrit un objet JSON par ligne) :

```json
{
  "time": "2026-12-18T09:01:12.345Z", "level": "INFO", "msg": "request",
  "remote_addr": "198.51.100.7:52114",
  "user_agent": "kubectl/v1.37.0 (linux/amd64) kubernetes/abcdef0",
  "method": "GET", "path": "/api/v1/namespaces/payments/pods",
  "status": 200, "duration_ms": 12.4,
  "idp": "keycloak", "user": "keycloak:alice@example.com",
  "groups": ["keycloak:developers"]
}
```

Bosun n'écrit jamais un jeton, un en-tête `Authorization`, une clé privée ni
la chaîne de requête (elle peut contenir les commandes d'un `kubectl exec`).

## Installer {#installer}

Un Bosun protège un cluster : pour trois clusters, trois Bosun. Il s'installe
de deux façons.

{% include install.html platforms=page.install %}

Les deux installations
{: .table-label}

| | Dans le cluster | À côté du cluster |
|---|---|---|
| Bosun tourne | en Deployment, installé par Helm | sur un hôte Linux (systemd ou conteneur), ou dans un autre cluster |
| Son identité auprès de l'API server | son compte de service, créé par le chart | un jeton, un certificat client, ou un rôle IAM sur EKS |
| À configurer côté `upstream` | rien | l'adresse de l'API server, sa CA et l'identifiant |

Chaque release publie le chart Helm (`bosun-0.1.0.tgz` pour la 0.1.0), l'image
`ghcr.io/flogfr/bosun:v0.1.0` pour amd64 et arm64, les archives
`bosun_v0.1.0_linux_amd64.tar.gz` et `bosun_v0.1.0_linux_arm64.tar.gz`, et
leurs sommes de contrôle dans `SHA256SUMS`. Une release sort à chaque
fusion dans la branche principale : remplacez `v0.1.0` par la
[dernière version](https://github.com/FlogFr/bosun/releases/latest), et
épinglez-la en production plutôt que `latest`.

Dans les deux cas, il vous faut :

- un certificat TLS pour l'adresse que vos utilisateurs joindront, par exemple
  `bosun.example.com` ;
- un fournisseur d'identité prêt : [Keycloak](#keycloak) ou [Google](#google).

## Dans le cluster, avec Helm {#dans-le-cluster}

Par défaut, le chart fait tourner Bosun dans le cluster qu'il protège. Bosun
parle à l'API server avec son compte de service, et le chart lui donne le
droit d'emprunter l'identité des utilisateurs et des groupes. Il faut Helm 3
ou plus récent.

### 1. Le certificat {#helm-certificat}

Avec cert-manager, créez le namespace `bosun`, puis appliquez :

```yaml
apiVersion: cert-manager.io/v1
kind: Certificate
metadata:
  name: bosun-tls
  namespace: bosun
spec:
  secretName: bosun-tls
  dnsNames: [bosun.example.com]
  issuerRef:
    kind: ClusterIssuer
    name: letsencrypt
```

Avec un certificat existant :

{% include terminal.html commands=page.terminals.helm_tls %}

Bosun reprend un certificat renouvelé en moins d'une minute, sans redémarrer.

### 2. Les valeurs {#helm-valeurs}

```yaml
# values.yaml
tls:
  secretName: bosun-tls
config:
  identityProviders:
    - name: keycloak
      issuerURL: https://sso.example.com/realms/acme
      clientID: kubernetes
service:
  type: LoadBalancer
```

`config` reprend les clés de la [référence de configuration](#configuration),
sauf `listen` et `health`, que le chart règle lui-même.

### 3. L'installation {#helm-installation}

Le chart d'une release lance l'image de la même release :

{% include terminal.html commands=page.terminals.helm_install %}

### 4. L'exposition {#helm-exposition}

Bosun termine le TLS lui-même. Exposez-le par un Service `LoadBalancer`, ou
par un Ingress ou une Gateway en *TLS passthrough*. Un proxy qui termine le
TLS devant Bosun cache l'adresse des clients dans ses journaux, et ajoute un
intermédiaire qui voit passer les jetons de vos utilisateurs.

### 5. Les droits {#helm-droits}

Liez vos rôles aux noms préfixés par le fournisseur :

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: developers-edit
  namespace: payments
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: edit
subjects:
  - apiGroup: rbac.authorization.k8s.io
    kind: Group
    name: keycloak:developers
```

Le chart crée :

- un Deployment de 2 réplicas, sous l'utilisateur non root `65532`, système de
  fichiers en lecture seule, sans élévation de privilèges, toutes les
  capacités Linux retirées et le profil seccomp `RuntimeDefault` (il respecte
  le standard de sécurité des pods `restricted`) ;
- des sondes : `/healthz` pour la vivacité, `/readyz` pour la disponibilité
  (un pod est prêt quand il a les clés de chaque fournisseur et son
  identifiant pour l'API server) ;
- un ConfigMap avec le fichier de configuration (le modifier relance les pods) ;
- un ServiceAccount et un ClusterRole qui n'a **que** le verbe `impersonate`
  sur `users` et `groups` : lisez [la partie sécurité](#bastion) avant
  d'installer, ce droit est puissant ;
- un Service sur le port `443`, vers le port `8443` de Bosun.

Pour mettre à jour, `helm upgrade` avec la nouvelle version, après avoir lu
les notes de version. À l'arrêt, un pod se retire et laisse 25 secondes aux
requêtes en cours : une mise à jour progressive ne coupe pas les commandes.

## À côté du cluster {#a-cote}

Bosun est un binaire statique. Il peut tourner sur n'importe quel hôte Linux,
amd64 ou arm64, hors du cluster qu'il protège : c'est le schéma du bastion,
une machine dédiée qui est seule à joindre l'API server. Il lui faut trois
choses : l'adresse de l'API server, la CA qui signe son certificat, et un
identifiant qui a le droit d'emprunter des identités.

### 1. L'adresse et la CA {#a-cote-adresse}

Elles sont dans le kubeconfig d'administration du cluster :

{% include terminal.html commands=page.terminals.out_admin %}

Ne donnez pas à Bosun l'identifiant d'administration de ce kubeconfig :
créez-lui le sien.

### 2. Le droit d'emprunter une identité {#a-cote-rbac}

```yaml
# bosun-rbac.yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: bosun-impersonator
rules:
  - apiGroups: [""]
    resources: [users, groups]
    verbs: [impersonate]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: bosun-impersonator
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: bosun-impersonator
subjects:
  - kind: ServiceAccount
    name: bosun
    namespace: bosun
  - apiGroup: rbac.authorization.k8s.io
    kind: User
    name: bosun
```

{% include terminal.html commands=page.terminals.out_rbac %}

La liaison nomme un ServiceAccount et un utilisateur `bosun` : gardez celui de
l'identifiant que vous choisissez ensuite.

### 3. L'identifiant de Bosun {#a-cote-identifiant}

Le plus simple est un jeton de compte de service :

```yaml
# bosun-token.yaml
apiVersion: v1
kind: Secret
metadata:
  name: bosun-token
  namespace: bosun
  annotations:
    kubernetes.io/service-account.name: bosun
type: kubernetes.io/service-account-token
```

{% include terminal.html commands=page.terminals.out_token %}

Ce jeton n'expire pas : supprimez le Secret pour le révoquer. Pour des jetons
courts, réécrivez le fichier régulièrement, par exemple avec
`kubectl create token bosun --duration=24h` : Bosun relit le fichier en moins
d'une minute. Bosun accepte aussi un certificat client signé par le cluster
(utilisateur `bosun`, valable un an au plus) : voir le
[guide Talos](https://github.com/FlogFr/bosun/blob/main/docs/admin/talos.md).

### 4. La configuration {#a-cote-configuration}

```yaml
# /etc/bosun/config.yaml
listen:
  address: ":8443"
  tlsCertFile: /etc/bosun/tls/tls.crt
  tlsKeyFile: /etc/bosun/tls/tls.key
health:
  # Keep the health checks on the host.
  address: "127.0.0.1:8081"
identityProviders:
  - name: keycloak
    issuerURL: https://sso.example.com/realms/acme
    clientID: kubernetes
upstream:
  server: https://203.0.113.10:6443
  caFile: /etc/bosun/upstream/ca.crt
  tokenFile: /etc/bosun/upstream/token
```

Sans `upstream.server`, Bosun refuse de démarrer hors d'un pod Kubernetes.

### 5. Le service systemd {#a-cote-systemd}

Téléchargez et vérifiez le binaire (`sha256sum` doit répondre `OK`) :

{% include terminal.html commands=page.terminals.out_binary %}

Installez-le, avec un utilisateur système pour lui seul :

{% include terminal.html commands=page.terminals.out_user %}

```ini
# /etc/systemd/system/bosun.service
[Unit]
Description=Bosun, gateway for the Kubernetes API
Wants=network-online.target
After=network-online.target

[Service]
User=bosun
ExecStart=/usr/local/bin/bosun --config /etc/bosun/config.yaml
Restart=on-failure
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
CapabilityBoundingSet=

[Install]
WantedBy=multi-user.target
```

{% include terminal.html commands=page.terminals.out_start %}

Pour écouter sur le port `443`, ajoutez au service
`AmbientCapabilities=CAP_NET_BIND_SERVICE` et
`CapabilityBoundingSet=CAP_NET_BIND_SERVICE`.

En conteneur plutôt qu'en service (l'image tourne sous l'utilisateur `65532`,
qui doit pouvoir lire les fichiers) :

{% include terminal.html commands=page.terminals.out_docker %}

### 6. La vérification {#a-cote-verification}

{% include terminal.html commands=page.terminals.out_ready %}

`/readyz` répond `ok` (`200`) quand Bosun a les clés de chaque fournisseur et
son identifiant pour l'API server, `503` sinon, avec la raison.

### Amazon EKS {#eks}

Hors d'un cluster EKS, Bosun s'authentifie avec des identifiants AWS, comme
`aws eks get-token` : variables d'environnement, profil, rôle IAM d'un
compte de service, EKS Pod Identity, rôle d'instance EC2… Il renouvelle son
jeton EKS toutes les 10 minutes. Le mieux est un rôle IAM, qui n'a besoin
d'**aucune** politique IAM. Associez-le à l'utilisateur Kubernetes `bosun`,
sans politique d'accès, et récupérez l'adresse et la CA :

{% include terminal.html commands=page.terminals.eks %}

Appliquez ensuite le même ClusterRole d'emprunt d'identité, lié à
l'utilisateur `bosun`, et remplacez le jeton par :

```yaml
upstream:
  server: https://0123456789ABCDEF0123456789ABCDEF.gr7.eu-west-1.eks.amazonaws.com
  caFile: /etc/bosun/upstream/ca.crt
  eks:
    clusterName: production
    region: eu-west-1
```

Bosun peut aussi tourner dans un cluster de gestion, devant un autre cluster :
installez le chart avec `rbac.create: false`, `config.upstream`, et les
fichiers montés par `extraVolumes` et `extraVolumeMounts`. Le
[guide EKS](https://github.com/FlogFr/bosun/blob/main/docs/admin/eks.md)
donne l'exemple complet.

## Connecter Keycloak {#keycloak}

Bosun fait confiance aux jetons que Keycloak émet pour un client de votre
realm. Dans la console d'administration, realm `acme` dans cet exemple :

1. *Clients* → *Create client* : type *OpenID Connect*, *Client ID*
   `kubernetes`.
2. *Client authentication* désactivé (un client public : kubelogin ne garde
   aucun secret), *Standard flow* activé. En option, *OAuth 2.0 Device
   Authorization Grant* pour les machines sans navigateur.
3. *Valid redirect URIs* : `http://localhost:8000` et `http://localhost:18000`
   (kubelogin écoute sur l'un des deux).
4. Les groupes dans le jeton : client `kubernetes` → *Client scopes* →
   `kubernetes-dedicated` → *Configure a new mapper* → *Group Membership*.
   *Name* et *Token Claim Name* : `groups` ; *Full group path* désactivé (le
   groupe `/developers` arrive alors en `developers`) ; *Add to ID token*
   activé.
5. Les e-mails vérifiés : Bosun prend l'e-mail comme nom d'utilisateur et
   refuse un jeton dont `email_verified` n'est pas vrai, car n'importe qui
   peut taper une adresse. Pour un annuaire (LDAP, Active Directory), activez
   *Trust Email* dans *User federation* ; pour des comptes locaux, cochez
   *Email verified* ou activez *Verify email* dans *Realm settings* →
   *Login*.
{: .numbered}

Côté Bosun :

```yaml
identityProviders:
  - name: keycloak
    issuerURL: https://sso.example.com/realms/acme
    clientID: kubernetes
    # Only if Keycloak's HTTPS certificate comes from a private CA:
    # caFile: /etc/bosun/keycloak-ca.crt
```

L'URL d'émetteur est celle du realm : ouvrez
`https://sso.example.com/realms/acme/.well-known/openid-configuration` et
copiez sa valeur `issuer`, au caractère près. Bosun doit la joindre au
démarrage. Les utilisateurs arrivent dans Kubernetes en `keycloak:<e-mail>`,
dans les groupes `keycloak:<groupe>`.

## Connecter Google {#google}

Bosun fait confiance aux jetons que Google émet pour un client OAuth de votre
projet Google Cloud. On s'y connecte avec un compte Google Workspace.

1. *APIs & Services* → *OAuth consent screen* : *User type* sur *Internal*,
   pour que seuls les comptes de votre organisation puissent se connecter.
2. *APIs & Services* → *Credentials* → *Create credentials* → *OAuth client
   ID* : *Application type* *Desktop app*, nom `Kubernetes`.
3. Notez le *Client ID* et le *Client secret*. Google exige ce secret pour une
   application de bureau, mais ne le traite pas comme un secret : il est
   partagé avec tous les utilisateurs, dans leur kubeconfig, et ne donne
   aucun accès au cluster à lui seul. Bosun n'en a pas besoin.
{: .numbered}

```yaml
identityProviders:
  - name: google
    issuerURL: https://accounts.google.com
    clientID: 123456789012-abcdef.apps.googleusercontent.com
    hostedDomains: [example.com]
```

`hostedDomains` est obligatoire : il liste les domaines Workspace autorisés.
Sans lui, n'importe quel compte Google au monde pourrait se connecter et
recevoir les droits que Kubernetes donne à tout utilisateur authentifié.
Bosun refuse de démarrer sans.

Les jetons Google ne portent aucun groupe : les utilisateurs arrivent en
`google:<e-mail>`, et on donne les droits par personne.

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: alice-edit
  namespace: payments
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: edit
subjects:
  - apiGroup: rbac.authorization.k8s.io
    kind: User
    name: google:alice@example.com
```

Pour gérer les accès par groupe, reliez Google Workspace à Keycloak et
connectez Bosun à Keycloak. Les deux fournisseurs peuvent aussi être
déclarés ensemble : Bosun choisit celui de chaque requête d'après l'émetteur
du jeton.

## Se connecter avec kubectl {#kubectl}

Pour les utilisateurs, une fois par machine. Votre administrateur vous donne
l'adresse de Bosun, l'URL d'émetteur et le client ID du fournisseur, pour
Google le secret client, et la CA de Bosun si son certificat vient d'une
autorité privée.

Installez kubelogin, le plugin de connexion de kubectl :

{% include terminal.html commands=page.terminals.kubelogin %}

Ajoutez Bosun à votre kubeconfig (`~/.kube/config`), ici avec Keycloak :

```yaml
apiVersion: v1
kind: Config
clusters:
  - name: production
    cluster:
      server: https://bosun.example.com
      # Only if Bosun uses a private certificate authority:
      # certificate-authority: /path/to/bosun-ca.crt
users:
  - name: keycloak
    user:
      exec:
        apiVersion: client.authentication.k8s.io/v1
        command: kubectl
        args:
          - oidc-login
          - get-token
          - --oidc-issuer-url=https://sso.example.com/realms/acme
          - --oidc-client-id=kubernetes
          - --oidc-extra-scope=email
        interactiveMode: IfAvailable
contexts:
  - name: production
    context:
      cluster: production
      user: keycloak
current-context: production
```

Avec Google, seuls les arguments changent :

```yaml
        args:
          - oidc-login
          - get-token
          - --oidc-issuer-url=https://accounts.google.com
          - --oidc-client-id=123456789012-abcdef.apps.googleusercontent.com
          - --oidc-client-secret=GOCSPX-example
          - --oidc-extra-scope=email
```

La première commande, par exemple `kubectl auth whoami`, ouvre le navigateur :
connectez-vous, fermez l'onglet, et la commande se termine. Tout le reste
marche comme d'habitude, `exec`, `logs -f` et `port-forward` compris ; seuls
`kubectl --as` et `--as-group` sont refusés.

Sur une machine sans navigateur, un serveur distant par exemple, Keycloak
peut vous laisser vous connecter depuis un autre appareil si l'administrateur
l'a activé : ajoutez `--grant-type=device-code` aux arguments, puis ouvrez
l'adresse affichée et tapez le code. Pour vous déconnecter :

{% include terminal.html commands=page.terminals.logout %}

## En faire le seul accès {#bastion}

Bosun ne protège que les requêtes qui passent par lui : quelqu'un qui joint
encore l'API server avec un autre identifiant échappe à sa vérification et à
ses journaux. Pour qu'il serve de bastion, il faut fermer les autres portes.

**Le réseau.** Seul Bosun doit joindre l'API server : un pare-feu sur les
nœuds du plan de contrôle (Talos), un point d'accès EKS privé, ou un accès
public limité aux adresses de sortie de Bosun, par exemple sur EKS :

{% include terminal.html commands=page.terminals.eks_close %}

**Les anciens accès.** Supprimez les kubeconfigs, certificats clients et
jetons distribués avant. Gardez un identifiant d'administration de secours en
lieu sûr.

Surtout, **l'identifiant de Bosun vaut celui d'un administrateur**. Il a le
verbe `impersonate` sur tous les utilisateurs et tous les groupes. Bosun
lui-même refuse les noms qui commencent par `system:`, mais l'identifiant,
utilisé hors de Bosun, pourrait agir en tant que n'importe qui,
`system:masters` compris. Protégez-le comme tel :

- Bosun dans son propre namespace, et seuls les administrateurs peuvent lire
  ses Secrets, faire un `exec` dans ses pods ou modifier son Deployment et son
  ServiceAccount ;
- hors cluster, des fichiers d'identifiants lisibles par l'utilisateur de
  Bosun seul ;
- de préférence un identifiant révocable ou qui expire : certificat client,
  jeton court, rôle IAM.

Ce que Bosun garantit de son côté : une requête sans jeton valide est refusée
et jamais transmise ; une requête qui porte un en-tête `Impersonate-*` est
refusée (`403`) ; les en-têtes `Authorization`, `Cookie` et `X-Remote-*` du
client sont retirés avant transmission ; TLS 1.2 minimum côté clients, HTTPS
vérifié vers les fournisseurs et l'API server, sans option pour s'en passer ;
au plus 1 000 requêtes en cours par défaut, et des en-têtes de 1 Mio au plus.

Avant la mise en service, vérifiez que :

- Bosun tourne dans son propre namespace, accessible aux seuls administrateurs ;
- seul Bosun joint l'API server ;
- les anciens accès des utilisateurs sont révoqués ;
- les préfixes de chaque fournisseur gardent leur valeur par défaut, ou sont
  uniques : deux fournisseurs ne doivent pas produire les mêmes noms ;
- Google est configuré avec `hostedDomains`, et Keycloak vérifie les e-mails ;
- le port de santé n'est pas exposé hors du cluster ou de l'hôte ;
- les RoleBindings ne donnent à chacun que ce dont il a besoin.

## Référence de la configuration {#configuration}

Bosun lit un seul fichier YAML, donné par `bosun --config <fichier>`, une fois
au démarrage : changer la configuration demande un redémarrage (le chart le
fait). Une clé inconnue ou une valeur invalide arrête Bosun, qui liste tous
les problèmes. Les fichiers de certificats, de clés, de jetons et de CA sont
différents : Bosun les surveille et prend leur nouveau contenu en moins de
60 secondes, sans redémarrer.

Écoute et limites
{: .table-label}

| Clé | Défaut | Rôle |
|---|---|---|
| `listen.address` | `:8443` | Adresse et port de la passerelle, en HTTPS seulement |
| `listen.tlsCertFile` | obligatoire | Certificat du serveur (PEM), suivi de ses intermédiaires |
| `listen.tlsKeyFile` | obligatoire | Clé privée du certificat (PEM) |
| `health.address` | `:8081` | Sondes `/healthz` et `/readyz`, en HTTP sans authentification : à ne pas exposer |
| `limits.maxInFlightRequests` | `1000` | Requêtes en cours au plus, sessions longues comprises ; au-delà, `429` |

Chaque fournisseur d'identité est une entrée de la liste `identityProviders`
(au moins une) ; Bosun choisit celui d'une requête d'après l'émetteur du jeton.

Fournisseurs d'identité
{: .table-label}

| Clé | Défaut | Rôle |
|---|---|---|
| `name` | obligatoire | Nom court (minuscules, chiffres, `-`), dans les journaux et les préfixes |
| `issuerURL` | obligatoire | Émetteur, en `https://`, identique au `iss` des jetons |
| `clientID` | obligatoire | Client de l'application de connexion ; l'audience du jeton doit le contenir |
| `caFile` | CA du système | CA du certificat HTTPS du fournisseur, s'il est privé |
| `signingAlgorithms` | `[RS256]` | Algorithmes de signature acceptés (RS, PS, ES, EdDSA) |
| `usernameClaim` | `email` | Champ du nom d'utilisateur ; avec `email`, `email_verified` doit être vrai |
| `usernamePrefix` | `<name>:` | Préfixe du nom ; ne doit pas commencer par `system:` |
| `groupsClaim` | `groups` | Champ des groupes (une chaîne ou une liste) |
| `groupsPrefix` | `<name>:` | Préfixe des groupes |
| `hostedDomains` | aucun | Domaines Google Workspace autorisés ; obligatoire pour Google |

La clé `upstream` dit où Bosun transmet les requêtes, et comment il s'y
authentifie.

API server
{: .table-label}

| Clé | Défaut | Rôle |
|---|---|---|
| `upstream.server` | le cluster du pod | URL de l'API server, en `https://` ; vide dans le cluster |
| `upstream.caFile` | CA du système | CA du certificat de l'API server |
| `upstream.tokenFile` | aucun | Jeton de Bosun, par exemple d'un compte de service |
| `upstream.clientCertificateFile`, `upstream.clientKeyFile` | aucun | Certificat client de Bosun et sa clé |
| `upstream.eks.clusterName` | aucun | Cluster EKS : Bosun s'authentifie avec ses identifiants AWS |
| `upstream.eks.region` | région AWS par défaut | Région du cluster EKS |

Avec `upstream.server`, réglez exactement un identifiant : jeton, certificat
client ou EKS. La ligne de commande se résume à `--config`, `--version` et
`--help` ; Bosun sort avec le code `0` après un arrêt propre, `1` si la
configuration est invalide, `2` pour une erreur d'usage.

## Dépannage {#depannage}

Les refus de Bosun commencent par `Bosun:` ; un message sans ce préfixe vient
du cluster lui-même.

| Message ou symptôme | Que faire |
|---|---|
| `missing bearer token` | Le kubeconfig n'envoie aucune connexion : vérifiez l'entrée `users` du contexte. |
| `token expired` | `kubectl oidc-login clean`, puis relancez la commande. Si ça revient tout de suite, vérifiez l'horloge du poste. |
| `token issuer "…" is not trusted` | `--oidc-issuer-url` n'est pas un émetteur déclaré dans Bosun. |
| `token audience does not include the client ID…` | `--oidc-client-id` n'est pas le `clientID` déclaré. |
| `token email is not verified (email_verified)` | L'e-mail n'est pas vérifié chez le fournisseur : voir l'étape 5 de Keycloak. |
| `token hosted domain (hd) is not allowed` | Connexion avec un compte Google hors de l'organisation : `kubectl oidc-login clean`, puis compte professionnel. |
| `token claim "email" is missing…` | kubelogin n'a pas demandé l'e-mail : ajoutez `--oidc-extra-scope=email`. |
| `impersonation (kubectl --as, --as-group) is not supported` | Retirez `--as`, `--as-group`, ou `as:` du kubeconfig. |
| `pods is forbidden: User "keycloak:…"` | Message de Kubernetes : la connexion marche, il manque un RoleBinding pour ce nom. |
| `the signing keys of identity provider "…" are not available yet` | Bosun ne joint pas le fournisseur : réessayez dans une minute, sinon voyez l'administrateur. |
| Pas de groupe, ou `keycloak:/developers` | Le mapper *Group Membership* manque, *Add to ID token* est désactivé, ou *Full group path* est activé. |
| Journal `the document's issuer "…" is not the configured issuerURL` | `issuerURL` diffère de l'`issuer` publié, souvent d'un `/` final ou du nom d'hôte. |

La liste complète des messages est dans le
[guide des erreurs](https://github.com/FlogFr/bosun/blob/main/docs/user/errors.md)
du dépôt.

## Où en est le projet {#etat}

Bosun en est au début : la version 0.1.0 est sortie en décembre 2026. La
connexion Keycloak et Google, les journaux de requêtes et le chart Helm sont
là ; les événements d'audit et les traces sont prévus, pas encore
disponibles. En attendant, les journaux disent qui a fait quoi, mais ce sont
des journaux d'exploitation, pas une piste d'audit : une ligne peut se perdre
si le processus s'arrête brutalement.

Chaque fusion dans la branche principale qui passe les tests devient une
release, numérotée en versionnage sémantique d'après les messages de commit
(*Conventional Commits*), et testée sur amd64 et sur arm64 avant publication.
Avant la 1.0, une version mineure peut casser la compatibilité : lisez les
notes de version avant de mettre à jour.

Le projet est écrit en Go et construit à partir de spécifications : chaque
comportement est une exigence dans `specs/`, chaque choix d'architecture une
décision argumentée dans `decisions/`, et une vérification automatique relie
le code et les tests aux exigences qu'ils couvrent. La documentation
complète, en anglais, est dans le dépôt : guide utilisateur, guide
administrateur, référence de configuration.

<p class="ctas">
  <a class="btn btn-accent" href="https://github.com/FlogFr/bosun">Bosun sur GitHub {% include icon.html name="external" %}</a>
  <a class="btn btn-outline" href="https://github.com/FlogFr/bosun/releases/latest">Dernière release {% include icon.html name="external" %}</a>
</p>

En espérant que Bosun améliore la sécurité de vos clusters.

<aside class="callout" markdown="1">
Aller plus loin
{: .callout-title}

La sécurité des clusters a son chapitre dans
[The Art Of Kubernetes](/logiciel/the-art-of-kubernetes/). Pour travailler ces
sujets avec votre équipe, en formation ou en accompagnement :

[infratelier.com ↗](https://infratelier.com/)
</aside>

## In English {#english}

<div class="lang-en" lang="en" markdown="1">
Bosun is a single sign-on gateway for the Kubernetes API. It sits between
`kubectl` and the API server: users log in with Keycloak or Google through the
kubelogin plugin, Bosun validates their ID token, then forwards each request
as that user with Kubernetes impersonation, so RBAC applies to real people
and every request is logged with their name. It needs no API server change
and runs either in the cluster (Helm chart) or next to it on any Linux host,
like a bastion, in front of Talos, Amazon EKS or any conformant cluster.
Install guides, configuration reference and troubleshooting are on
[GitHub](https://github.com/FlogFr/bosun).
</div>
