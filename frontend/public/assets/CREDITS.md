# Asset credits

## Textures (CC0 1.0 Universal, public domain)

Source: ambientCG, https://ambientcg.com, author Lennart Demes. License: https://docs.ambientcg.com/license/ (all ambientCG assets are CC0). Downloaded as 1K JPG, normal maps are the OpenGL (NormalGL) variant, recompressed with `scripts/blender/prep_textures.py`.

| files | asset | URL |
| --- | --- | --- |
| `textures/grass_color.jpg`, `textures/grass_normal.jpg` | Grass 005 | https://ambientcg.com/a/Grass005 |
| `textures/concrete_color.jpg`, `textures/concrete_normal.jpg` | Concrete 034 (tile 1.10 x 0.55 m) | https://ambientcg.com/a/Concrete034 |
| `textures/hill_color.jpg`, `textures/hill_normal.jpg` | Grass 004 | https://ambientcg.com/a/Grass004 |

The dark weathered concrete of the old open-air stands (`src/scene/concrete.ts`) is painted at load time on a canvas (grain, stains, rain streaks) and uses the Concrete 034 normal map above. No third-party image is involved.

## Models

`models/seat.glb` and `models/ball.glb`: made in this repo, scripts in `scripts/blender` (`make_seat.py`, `make_ball.py`).

`models/trees/*.glb`: CommonTree_3 and CommonTree_5 from Quaternius "Stylized Nature MegaKit" (CC0), https://quaternius.com, repacked by `shots/t3-packtrees.py` in the outer project folder.

`models/player.glb`: body from Blender Studio "Human Base Meshes" v1.4.1 (CC0), https://www.blender.org/download/demo-files/ (object `GEO-body_male_realistic`), decimated, kit regions and rig added by `scripts/blender/make_player.py`.

## Logos

| file | asset | source | licence |
| --- | --- | --- | --- |
| `logos/cska-sofia.svg` | PFC CSKA Sofia crest | https://commons.wikimedia.org/wiki/File:CSKA_Sofia_logo.svg (unchanged download) | listed on Commons as CC BY-SA 3.0 and marked trademarked; the crest is a club trademark, used here only to show the home club on the demo's video screens |
| `logos/levski.svg` | PFC Levski Sofia crest | https://commons.wikimedia.org/wiki/File:PFC_Levski_Sofia_Logo.svg (unchanged download) | listed on Commons as public domain (simple shapes); the crest is a club trademark, used here only to show the home club on the home page, the scoreboard and the crest on the grass |
| `logos/septemvri.svg` | FC Septemvri Sofia crest | https://en.wikipedia.org/wiki/File:PFC_Septemvri_Sofia_logo.svg | club trademark, used here only to show the home club on the home page, boards and banners |
| `logos/botev-plovdiv.svg` | PFC Botev Plovdiv crest | https://commons.wikimedia.org/wiki/File:PFC_Botev_Plovdiv_logo.svg (unchanged download) | club trademark, used here only to show the home club on the home page, screens, flags and facade |
| `logos/ludogorets.svg` | PFC Ludogorets Razgrad crest | https://en.wikipedia.org/wiki/File:PFC_Ludogorets.svg (unchanged download) | non-free on Wikipedia, club trademark; used here only to show the home club on the home page, screens, boards and flags |
