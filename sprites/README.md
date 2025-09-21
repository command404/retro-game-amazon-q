# Sprite Assets

This folder contains placeholder files for game sprites. For a complete game, you can download free sprites from:

## Recommended Sources (Free & Open Source):
- **OpenGameArt.org** - Large collection of free game assets
- **Kenney.nl** - High-quality free game assets
- **itch.io** - Many free sprite packs available

## Sprite Requirements:
- **player.png**: 32x32 pixel Mario-like character sprite sheet
- **enemies.png**: 32x32 pixel enemy sprites (Goomba, Koopa)
- **coins.png**: 16x16 pixel animated coin sprites
- **tilesets/ground.png**: Ground and platform tiles
- **tilesets/platforms.png**: Floating platform tiles

## Current Implementation:
The game currently uses simple colored rectangles as placeholders. Replace these files with actual sprite images and update the drawing functions in `js/game.js` to use `drawImage()` instead of `fillRect()`.
