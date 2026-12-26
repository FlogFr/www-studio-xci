# Overview

## What the site is

studio-xci.fr is Florian Grignon's library, directory and documentation of all
his projects — web or not. It is a catch-all on purpose, so the structure has to
make it easy to know where you are: the site is split into five **universes**,
each with its own visual identity.

| # | Universe | Slug | Content | Main audience |
|---|----------|------|---------|---------------|
| I | Son | `/son/` | MereDSP206 app, the sound system, the constant-directivity horn (B&C DE750TN on a 3D-printed OS-SE waveguide) | Public / DJs / DSP 206 owners — MereDSP206 is promoted |
| II | Logiciel | `/logiciel/` | Free software, Linux, infrastructure, *The Art Of Kubernetes* book, Bosun (SSO gateway for the Kubernetes API), Infratelier | Tech peers, recruiters, training clients |
| III | Motion | `/motion/` | Blender, 2D/3D animation, renders | Portfolio |
| IV | Web | `/web/` | Websites made for others (emrire.fr, pouleup.org), own sites (studio-xci.fr, infratelier.com, theartofkubernetes.com, hydrocamp.fr) and pages hosted here: Mocassin ouvert (a 3D product-page concept for a friend) and Météo glisse (Florian's weather dashboard: Nantes today, wind and surf tomorrow) | Professional references (LinkedIn); the dashboard is for Florian himself |
| V | Others | `/others/` | Shaping (foils, boards, composites — hydrocamp.fr) and anything else | Curious visitors, makers |

## The name

**XCI** is 91 in Roman numerals (XC = 90, I = 1): Florian's year of birth. The
Roman numerals are reused to number the universes (I → V), and 404 is "CDIV".

## The owner (facts usable on the site)

- Florian Grignon, independent Cloud / Linux / Kubernetes infrastructure expert
  and trainer, Certified Kubernetes Administrator (CKA), based in Nantes.
- Freelance company: Infratelier SASU — https://infratelier.com/
  (tagline: « L'infrastructure Cloud & Linux sur mesure, de A à Z. »).
- Author of *The Art Of Kubernetes* (French edition), written over ~6 months in
  2024, 350 pages, Kindle on Amazon.fr — https://theartofkubernetes.com/ ,
  Amazon: https://www.amazon.fr/dp/B0DMHYT348 . English edition in progress.
- Shaping: https://hydrocamp.fr/ « Atelier Amateur de Shape Nantais » — foil
  boards (FloBoard pumping board, quad pumping board, skimboard, beginner surf
  foil), pumping stabiliser, custom carbon masts, MPCNC for polystyrene.
- GitHub: https://github.com/FlogFr (repo of this site: FlogFr/www-studio-xci).
- MereDSP206: public source at https://github.com/FlogFr/meredsp206 (Rust
  GTK 4 app + `dsp206` CLI for Linux, Kotlin / Jetpack Compose app for
  Android), version 1.0.0. The GitHub release `v1.0` carries a `.deb`, a
  Linux tarball and the Android APK; Google Play publication is in
  preparation (developer account in verification, listing ready). Demo video:
  https://youtu.be/og2okyIQpkQ . The repository's README and `claude/docs/`
  are the source of truth for the user guide on `/son/meredsp206/`.
- Thomann gave its agreement to distribute MereDSP206 publicly and wished the
  project success.
- Bosun: https://github.com/FlogFr/bosun , a gateway in front of the
  Kubernetes API (Go): users log in with Keycloak or Google through kubelogin,
  Bosun validates the ID token and forwards each request with Kubernetes
  impersonation, so RBAC applies per person and requests are logged by name.
  Runs in the cluster (Helm chart) or next to it (binary, container), as the
  single way in, like a bastion. v0.1.0 (December 2026), early development;
  a release on every merge to `main`. Florian's brief: compatible with
  Keycloak and Google for now. The repository's README and `docs/` are the
  source of truth for `/logiciel/bosun/`.

## Goals

1. Promote MereDSP206 so DSP 206 owners find it (Google, "t.racks DSP 206 Linux /
   Android").
2. Give professional references (web sites, book, infra) a link-able home.
3. Document personal projects (sound system, horn, shaping) for the community.
4. Be pleasant to browse and well ranked: fast static pages, clean semantics,
   structured data.
