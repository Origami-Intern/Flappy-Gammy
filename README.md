# Flappy Gami

A Flappy Bird-style game built with p5.js featuring custom pipe variations and unlockable pipe skins.

## Features

### Custom Pipe Variations
The game now supports 5 different custom pipe body variations:
- **Classic** (pipe_body.png) - Default green pipes
- **Icy** (pipe_body1.png) - Blue ice-themed pipes  
- **Jungle** (pipe_body2.png) - Dark green jungle pipes
- **Neon** (pipe_body3.png) - Bright neon pipes
- **Lava** (pipe_body4.png) - Red lava-themed pipes

### Pipe Skin System
- Unlock new pipe skins by achieving higher Final Yield scores
- Each skin uses a different custom pipe body asset
- Preview images in the skin menu show the actual custom pipe textures
- Skins are automatically unlocked and saved to localStorage

### Unlock Requirements
- **Classic**: Available from start
- **Icy**: Unlock at Final Yield 10
- **Jungle**: Unlock at Final Yield 20  
- **Neon**: Unlock at Final Yield 30
- **Lava**: Unlock at Final Yield 40

## Controls

- **Space/Tap**: Flap bird
- **Arrow Keys**: Select bird type (on start screen)
- **U**: Unlock all pipe skins (debug)
- **P**: Cycle through pipe skins (debug)

## Assets

The game uses custom pipe body assets located in the `assets/` folder:
- `pipe_body.png` - Main classic pipe texture
- `pipe_body1.png` - Icy pipe variation
- `pipe_body2.png` - Jungle pipe variation  
- `pipe_body3.png` - Neon pipe variation
- `pipe_body4.png` - Lava pipe variation

## How to Play

1. Open `index.html` in a web browser
2. Select your preferred bird type using arrow keys
3. Tap the "Pipe Skins" button to view available skins
4. Tap or press Space to start the game
5. Navigate through pipes and collect coins to increase your score
6. Unlock new pipe skins by achieving higher scores

## Technical Details

- Built with p5.js
- Responsive design optimized for mobile
- Local storage for saving progress and unlocked skins
- Custom pipe rendering with texture tiling
- Parallax background system


