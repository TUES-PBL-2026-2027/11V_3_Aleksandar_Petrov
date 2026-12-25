# Asset credits

## Textures (CC0 1.0 Universal, public domain)

### ambientCG

Source: ambientCG, https://ambientcg.com, author Lennart Demes. Licence: CC0 1.0 Universal, https://docs.ambientcg.com/license/ (verified on asset and licence pages). Downloaded as 1K JPG with OpenGL (`NormalGL`) normal maps, recompressed and normalized with `scripts/blender/prep_textures.py`.

| files | asset | URL | processing |
| --- | --- | --- | --- |
| `textures/grass_color.jpg`, `textures/grass_normal.jpg` | Grass 005 | https://ambientcg.com/a/Grass005 | 1K JPG recompressed |
| `textures/concrete_color.jpg`, `textures/concrete_normal.jpg` | Concrete 034 (tile 1.10 x 0.55 m) | https://ambientcg.com/a/Concrete034 | 1K JPG recompressed |
| `textures/hill_color.jpg`, `textures/hill_normal.jpg` | Grass 004 | https://ambientcg.com/a/Grass004 | 1K JPG recompressed |
| `textures/metal_color.jpg`, `textures/metal_normal.jpg`, `textures/metal_roughness.jpg` | Metal 038 (scratched steel) | https://ambientcg.com/a/Metal038 | albedo converted to neutral greyscale centered near sRGB 176 (1024 px); `NormalGL` downsampled to 512 px and renormalized; roughness downsampled to 512 px and remapped to linear 0.48–0.78 (stored identically across RGB so Three.js reads scalar roughness from green) to limit specular spikes |

### Poly Haven

Source: Poly Haven, https://polyhaven.com. Licence: CC0 1.0 Universal, https://polyhaven.com/license (verified on licence page). Downloaded as 1K JPG diffuse and OpenGL (`nor_gl`) normal maps, processed with `scripts/blender/prep_textures.py`.

| files | asset | author | URL | processing |
| --- | --- | --- | --- | --- |
| `textures/paving_color.jpg`, `textures/paving_normal.jpg` | Concrete Pavement | Charlotte Baglioni | https://polyhaven.com/a/concrete_pavement | diffuse converted to neutral greyscale centered near sRGB 148 (1024 px) for clean tinting; `nor_gl` renormalized at 1024 px |
| `textures/rubber_color.jpg`, `textures/rubber_normal.jpg` | Rubberized Track | Charlotte Baglioni | https://polyhaven.com/a/rubberized_track | diffuse downsampled to 512 px and converted from terracotta to neutral greyscale centered near sRGB 158; `nor_gl` downsampled to 512 px, damped to 0.72 strength and renormalized |

The weathered concrete of the old open-air stands (`src/scene/concrete.ts`) is painted at load time on a canvas (grain, damp blotches, rain streaks) and paired with the Concrete 034 normal map; newer stands composite Concrete 034 with lighter load-time wear and share the same Concrete 034 normal map.

`textures/minyor-graffiti.webp`: the fans' own murals and wall text at „Миньор“, redrawn from a [2021 StadiumDB photo](https://stadiumdb.com/stadiums/bul/stadion_minyor); the artwork belongs to its painters, used here only to show the real walls.

## Models

`models/seat.glb` and `models/ball.glb`: made in this repo, scripts in `scripts/blender` (`make_seat.py`, `make_ball.py`).

`models/trees/*.glb`: CommonTree_3 and CommonTree_5 from Quaternius "Stylized Nature MegaKit" (CC0), https://quaternius.com, repacked by `shots/t3-packtrees.py` in the outer project folder.

`models/player.glb`: body from Blender Studio "Human Base Meshes" v1.4.1 (CC0 1.0, https://www.blender.org/download/demo-files/ — direct bundle https://download.blender.org/demo/asset-bundles/human-base-meshes/human-base-meshes-bundle-v1.4.1.zip, object `GEO-body_male_realistic` and eye positions from `GEO-body_male_realistic.eye.L/R`), symmetrically un-subdivided, relaxed hands, low-contrast eyes, short hair, brows, draped kit regions, sculpted boots, vertex AO and rig built by `scripts/blender/make_player.py`.

## Logos

| file | asset | source | licence |
| --- | --- | --- | --- |
| `logos/cska-sofia.svg` | PFC CSKA Sofia crest | https://commons.wikimedia.org/wiki/File:CSKA_Sofia_logo.svg (unchanged download) | listed on Commons as CC BY-SA 3.0 and marked trademarked; the crest is a club trademark, used here only to show the home club on the demo's video screens |
| `logos/levski.svg` | PFC Levski Sofia crest | https://commons.wikimedia.org/wiki/File:PFC_Levski_Sofia_Logo.svg (unchanged download) | listed on Commons as public domain (simple shapes); the crest is a club trademark, used here only to show the home club on the home page, the scoreboard and the crest on the grass |
| `logos/septemvri.svg` | FC Septemvri Sofia crest | https://en.wikipedia.org/wiki/File:PFC_Septemvri_Sofia_logo.svg | club trademark, used here only to show the home club on the home page, boards and banners |
| `logos/botev-plovdiv.svg` | PFC Botev Plovdiv crest | https://commons.wikimedia.org/wiki/File:PFC_Botev_Plovdiv_logo.svg (unchanged download) | club trademark, used here only to show the home club on the home page, screens, flags and facade |
| `logos/ludogorets.svg` | PFC Ludogorets Razgrad crest | https://en.wikipedia.org/wiki/File:PFC_Ludogorets.svg (unchanged download) | non-free on Wikipedia, club trademark; used here only to show the home club on the home page, screens, boards and flags |
| `logos/lokomotiv-plovdiv.svg` | PFC Lokomotiv Plovdiv crest | https://commons.wikimedia.org/wiki/File:PFC_Lokomotiv_Plovdiv_Logo.svg (unchanged download) | listed on Commons as public domain (text logo); club trademark, used here only to show the home club on the home page, screens, flags and facade |
| `logos/cherno-more.svg` | PFC Cherno More Varna crest | https://en.wikipedia.org/wiki/File:Cherno_More_Varna.svg (unchanged download) | non-free on Wikipedia, club trademark; used here only to show the home club on the home page, screens, boards and flags |
| `logos/spartak-varna.svg` | FC Spartak Varna crest | https://en.wikipedia.org/wiki/File:FC_Spartak_Varna_logo.svg (unchanged download) | non-free on Wikipedia, club trademark; used here only to show the home club on the home page, screens, boards and flags |
| `logos/lokomotiv-sofia.svg` | PFC Lokomotiv Sofia crest | https://fclokomotiv1929.com/ (official club site download) | club trademark, used here only to show the home club on the home page, screens, boards and flags |
| `logos/slavia.svg` | PFC Slavia Sofia crest | https://commons.wikimedia.org/wiki/File:Slavia_Sofia_logo.svg | public domain (text logo), marked as a club trademark |
| `logos/minyor.png` | FC Minyor Pernik crest | https://en.wikipedia.org/wiki/FC_Minyor_Pernik (unchanged download) | non-free on Wikipedia, club trademark; used here only to show the home club on the home page, boards and banners |
| `logos/chernomorets.png` | FC Chernomorets 1919 Burgas crest | https://en.wikipedia.org/wiki/FC_Chernomorets_Burgas (unchanged download) | non-free on Wikipedia, club trademark; used here only to show the home club on the home page, boards and banners |
| `logos/cska-1948.svg` | FC CSKA 1948 Sofia crest | https://en.wikipedia.org/wiki/File:FC_CSKA_1948_Sofia_logo.svg (unchanged download) | non-free on Wikipedia, club trademark; used here only to show the home club on the home page, screens, boards and flags |
| `logos/beroe.png` | PFC Beroe Stara Zagora crest | https://commons.wikimedia.org/wiki/File:BeroeLogo.png (unchanged download) | CC BY 3.0 on Commons; club trademark, used here only to show the home club on the home page, boards and banners |
| `logos/dunav.png` | FC Dunav Ruse crest | https://fan.fcdunav.bg/ (official club site download) | club trademark, used here only to show the home club on the home page, boards and banners |
| `logos/arda.png` | PFC Arda Kardzhali crest | https://fcarda.bg/ (official club site) | club trademark, used here only to show the home club on the home page, boards and banners |
| `logos/dobrudzha.png` | FC Dobrudzha 1919 crest | https://pfcdobrudzha1919.com/wp-content/uploads/2025/08/pfcdobrudzha1919-logo-1-300x300.png (official club site download) | club trademark, no public reuse licence found |
| `logos/etar.png` | SFC Etar Veliko Tarnovo crest | https://en.wikipedia.org/wiki/File:Ofc_etar_logo.png | club trademark, used here only to show the home club on the home page, boards and banners |
| `logos/botev-vratsa.svg` | POFC Botev Vratsa crest | https://en.wikipedia.org/wiki/File:POFC_Botev_Vratsa_logo.svg | club trademark, used here only to show the home club on the home page, boards and banners |
| `logos/montana.png` | PFC Montana crest | https://en.wikipedia.org/wiki/File:PFC_Montana_logo.png | club trademark, used here only to show the home club on the home page, boards and banners |
| `logos/lovech.png` | FC Lovech crest | https://fclovech.com/ (official club site) | club trademark, used here only to show the home club on the home page, boards and banners |
| `logos/yantra.png` | FC Yantra Gabrovo crest | https://en.wikipedia.org/wiki/File:FC_Yantra_Gabrovo.png | club trademark, used here only to show the home club on the home page, boards and banners |
| `logos/pirin.png` | FC Pirin Blagoevgrad crest | https://en.wikipedia.org/wiki/File:FC_Pirin_Blagoevgrad.png | club trademark, used here only to show the home club on the home page, boards and banners |
| `logos/hebar.png` | FC Hebar Pazardzhik crest | https://marek1915.com/wp-content/uploads/2026/11/Marek-hebar-refer-scaled.jpg | club trademark, used here only to show the home club on the home page, boards and banners |
| `logos/marek.png` | FC Marek Dupnitsa crest | https://marek1915.com/wp-content/uploads/2026/11/Marek-hebar-refer-scaled.jpg | club trademark, used here only to show the home club on the home page, boards and banners |
| `logos/lokomotiv-go.png` | OFC Lokomotiv Gorna Oryahovitsa crest | https://lokogo.bg/wp-content/uploads/2023/08/logo.png (official club site) | club trademark, used here only to show the home club on the home page, boards and banners |

`logos/spartak-tunnel.png` traces the lower tunnel emblem visible in the 2024 stadium drone footage, checked against the [pitch-side tunnel photo](https://darik.bg/stadion-spartak-gotov-za-macha-sas-slavia).

the words on signs, banners and boards in every stadium (`src/scene/signFont.ts`) are set in [Montserrat](https://github.com/google/fonts/tree/main/ofl/montserrat), shipped through npm `@fontsource-variable/montserrat`, SIL Open Font License 1.1.
