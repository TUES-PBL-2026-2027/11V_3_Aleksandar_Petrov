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
| `textures/grain_hard.jpg`, red | Concrete Wall 008 | Dario Barresi, Charlotte Baglioni | https://polyhaven.com/a/concrete_wall_008 | brightness only, large stains filtered out, packed with `scripts/blender/prep_grain.py` (the same for every grain below) |
| `textures/grain_hard.jpg`, green | Asphalt 04 | Jenelle van Heerden, Sergej Majboroda | https://polyhaven.com/a/asphalt_04 | same |
| `textures/grain_hard.jpg`, blue | Plastered Wall | Amal Kumar | https://polyhaven.com/a/plastered_wall | same |
| `textures/grain_soft.jpg`, red | Gravel Floor | Jenelle van Heerden, Matterfield | https://polyhaven.com/a/gravel_floor | same |
| `textures/grain_soft.jpg`, blue | Gravelly Sand | Dario Barresi | https://polyhaven.com/a/gravelly_sand | same |

`textures/grain_soft.jpg`, green is the brightness of Grass 004 from ambientCG above.

The ground pictures, made with `scripts/blender/prep_ground.py` (large patches filtered out, colour kept), all CC0 1.0 Universal:

| File | Asset | Author | Source |
| --- | --- | --- | --- |
| `textures/ground_lawn.webp` | Grass 004 | Lennart Demes | https://ambientcg.com/a/Grass004 |
| `textures/ground_wild.webp` | Ground 037 | Lennart Demes | https://ambientcg.com/a/Ground037 |
| `textures/ground_wood.webp` | Forrest Ground 01 | Rob Tuytel | https://polyhaven.com/a/forrest_ground_01 |
| `textures/ground_soil.webp` | Park Dirt | Christopher Melani | https://polyhaven.com/a/park_dirt |
| `textures/ground_gravel.webp` | Gravel Ground 01 | Rob Tuytel | https://polyhaven.com/a/gravel_ground_01 |
| `textures/ground_aerial.webp` | Aerial Grass Rock | Rob Tuytel | https://polyhaven.com/a/aerial_grass_rock |

The concrete of the stands (`src/scene/concrete.ts`) is Concrete 034, darker on the old open-air stands, with thin formwork joints drawn at load time and the concrete grain over it.

`textures/minyor-graffiti.webp`: the fans' own murals and wall text at „Миньор“, redrawn from a [2021 StadiumDB photo](https://stadiumdb.com/stadiums/bul/stadion_minyor); the artwork belongs to its painters, used here only to show the real walls.

The same for these, each redrawn from photos of the real wall, tent or board because no typeface has those letters: `textures/beroe-graffiti.webp`, `textures/georgi-asparuhov-slogan.webp` and `textures/georgi-asparuhov-sector-b.webp` (the ultras' own), `textures/ivaylo-tent.webp` (sport-vt.com), `textures/ogosta-arms.webp` and `textures/ogosta-bfu.webp` (the arms of Монтана and the mark of the Bulgarian Football Union on its boards), `textures/slavia-gate-left.webp` and `textures/slavia-gate-right.webp` (the painted cups, years, crest and portrait on the east gate of „Александър Шаламанов“, traced from `euro-10.jpg`), `textures/yantra-motto.webp` and `textures/yantra-word.webp` (the club's own lettering). They belong to their owners.

## Models

`models/seat.glb`, `models/ball.glb` and `models/cars.glb`: made in this repo, scripts in `scripts/blender` (`make_seat.py`, `make_ball.py`, `make_cars.py`).

`models/player.glb`: body from Blender Studio "Human Base Meshes" v1.4.1 (CC0 1.0, https://www.blender.org/download/demo-files/ — direct bundle https://download.blender.org/demo/asset-bundles/human-base-meshes/human-base-meshes-bundle-v1.4.1.zip, object `GEO-body_male_realistic` and eye positions from `GEO-body_male_realistic.eye.L/R`), symmetrically un-subdivided, relaxed hands, low-contrast eyes, short hair, brows, draped kit regions, sculpted boots, vertex AO and rig built by `scripts/blender/make_player.py`.

## Surroundings

`world/<stadium>.json`, what stands round each stadium, put together by `scripts/world.py` from open data:

| what | source | licence |
| --- | --- | --- |
| buildings, streets, ground, water | © OpenStreetMap contributors, https://www.openstreetmap.org/copyright | ODbL 1.0 |
| buildings OpenStreetMap does not have, and the town further out | Microsoft Global ML Building Footprints, https://github.com/microsoft/GlobalMLBuildingFootprints | ODbL 1.0 |
| trees | Meta and World Resources Institute, High Resolution Canopy Height Maps, https://registry.opendata.aws/dataforgood-fb-forests/ | CC BY 4.0 |
| hills | Terrain Tiles, https://registry.opendata.aws/terrain-tiles/ (attribution list: https://github.com/tilezen/joerd/blob/master/docs/attribution.md) | open data, credited per source |
| kinds of land further out | © ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by the ESA WorldCover consortium, https://esa-worldcover.org | CC BY 4.0 |
| heights of buildings without a floor count | DLR World Settlement Footprint 3D, https://geoservice.dlr.de | CC BY 4.0 |

`world/trees.webp`: pictures of trees rendered by `scripts/blender/make_trees.py` from Poly Haven models (CC0, https://polyhaven.com): Tree Small 02 (its twigs, on crowns grown by the script), Fir Tree 01 and Pine Tree 01.

`world/facade-*.webp`: modelled and rendered by `scripts/blender/make_facades.py`.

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
| `logos/minyor.webp` | FC Minyor Pernik crest | https://en.wikipedia.org/wiki/FC_Minyor_Pernik (repacked as lossless webp) | non-free on Wikipedia, club trademark; used here only to show the home club on the home page, boards and banners |
| `logos/chernomorets.webp` | FC Chernomorets 1919 Burgas crest | https://en.wikipedia.org/wiki/FC_Chernomorets_Burgas (repacked as lossless webp) | non-free on Wikipedia, club trademark; used here only to show the home club on the home page, boards and banners |
| `logos/cska-1948.svg` | FC CSKA 1948 Sofia crest | https://en.wikipedia.org/wiki/File:FC_CSKA_1948_Sofia_logo.svg (unchanged download) | non-free on Wikipedia, club trademark; used here only to show the home club on the home page, screens, boards and flags |
| `logos/beroe.webp` | PFC Beroe Stara Zagora crest | https://commons.wikimedia.org/wiki/File:BeroeLogo.png (repacked as lossless webp) | CC BY 3.0 on Commons; club trademark, used here only to show the home club on the home page, boards and banners |
| `logos/dunav.webp` | FC Dunav Ruse crest | https://fan.fcdunav.bg/ (official club site download) | club trademark, used here only to show the home club on the home page, boards and banners |
| `logos/arda.webp` | PFC Arda Kardzhali crest | https://fcarda.bg/ (official club site) | club trademark, used here only to show the home club on the home page, boards and banners |
| `logos/dobrudzha.webp` | FC Dobrudzha 1919 crest | https://pfcdobrudzha1919.com/wp-content/uploads/2025/08/pfcdobrudzha1919-logo-1-300x300.png (official club site download) | club trademark, no public reuse licence found |
| `logos/etar.webp` | SFC Etar Veliko Tarnovo crest | https://en.wikipedia.org/wiki/File:Ofc_etar_logo.png | club trademark, used here only to show the home club on the home page, boards and banners |
| `logos/botev-vratsa.svg` | POFC Botev Vratsa crest | https://en.wikipedia.org/wiki/File:POFC_Botev_Vratsa_logo.svg | club trademark, used here only to show the home club on the home page, boards and banners |
| `logos/montana.webp` | PFC Montana crest | https://en.wikipedia.org/wiki/File:PFC_Montana_logo.png | club trademark, used here only to show the home club on the home page, boards and banners |
| `logos/lovech.webp` | FC Lovech crest | https://fclovech.com/ (official club site) | club trademark, used here only to show the home club on the home page, boards and banners |
| `logos/yantra.webp` | FC Yantra Gabrovo crest | https://en.wikipedia.org/wiki/File:FC_Yantra_Gabrovo.png | club trademark, used here only to show the home club on the home page, boards and banners |
| `logos/pirin.webp` | FC Pirin Blagoevgrad crest | https://en.wikipedia.org/wiki/File:FC_Pirin_Blagoevgrad.png | club trademark, used here only to show the home club on the home page, boards and banners |
| `logos/hebar.webp` | FC Hebar Pazardzhik crest | https://marek1915.com/wp-content/uploads/2026/11/Marek-hebar-refer-scaled.jpg | club trademark, used here only to show the home club on the home page, boards and banners |
| `logos/marek.webp` | FC Marek Dupnitsa crest | https://marek1915.com/wp-content/uploads/2026/11/Marek-hebar-refer-scaled.jpg | club trademark, used here only to show the home club on the home page, boards and banners |
| `logos/lokomotiv-go.webp` | OFC Lokomotiv Gorna Oryahovitsa crest | https://lokogo.bg/wp-content/uploads/2023/08/logo.png (official club site) | club trademark, used here only to show the home club on the home page, boards and banners |
| `logos/fratria.webp` | FC Fratria crest | https://commons.wikimedia.org/wiki/File:FC_Fratria_logo.png (made smaller) | listed on Commons as CC BY-SA 4.0; club trademark, used here only to show the visiting club on the scoreboards |
| `logos/nesebar.webp` | OFC Nesebar crest | https://en.wikipedia.org/wiki/File:Nesebar_logo.png (cropped) | non-free on Wikipedia, club trademark; used here only to show the visiting club on the scoreboards |
| `logos/rilski-sportist.webp` | FC Rilski Sportist Samokov crest | https://en.wikipedia.org/wiki/File:Rilski-sportist_small.png (white background removed) | non-free on Wikipedia, club trademark; used here only to show the visiting club on the scoreboards |
| `logos/spartak-pleven.webp` | OFC Spartak Pleven crest | https://en.wikipedia.org/wiki/File:OFC_Spartak.png | non-free on Wikipedia, club trademark; used here only to show the visiting club on the scoreboards |
| `logos/sportist.webp` | FC Sportist Svoge crest | https://en.wikipedia.org/wiki/File:Sportist_svoge.png (cropped) | non-free on Wikipedia, club trademark; used here only to show the visiting club on the scoreboards |
| `logos/vihren.webp` | OFC Vihren Sandanski crest | https://en.wikipedia.org/wiki/File:Vihren_logo_old.png (cropped) | non-free on Wikipedia, club trademark; used here only to show the visiting club on the scoreboards |

`logos/spartak-tunnel.webp` traces the lower tunnel emblem visible in the 2024 stadium drone footage, checked against the [pitch-side tunnel photo](https://darik.bg/stadion-spartak-gotov-za-macha-sas-slavia).

the words on signs, banners and boards in every stadium (`src/scene/signFont.ts`) are set in [Montserrat](https://github.com/google/fonts/tree/main/ofl/montserrat), shipped through npm `@fontsource-variable/montserrat`, SIL Open Font License 1.1.
