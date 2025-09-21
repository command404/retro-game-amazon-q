// Game setup
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game state
let gameState = {
    score: 0,
    coins: 0,
    lives: 3,
    camera: { x: 0, y: 0 },
    keys: {},
    gameRunning: true
};

// Player object
const player = {
    x: 100,
    y: 200,
    width: 32,
    height: 32,
    velX: 0,
    velY: 0,
    speed: 4,
    jumpPower: 12,
    onGround: false,
    facing: 1, // 1 = right, -1 = left
    animFrame: 0,
    animTimer: 0
};

// Game objects arrays
let platforms = [];
let coins = [];
let enemies = [];
let particles = [];

// Initialize game
function init() {
    createLevel();
    gameLoop();
    setupEventListeners();
}

// Create level layout
function createLevel() {
    // Ground platforms
    for (let i = 0; i < 50; i++) {
        platforms.push({
            x: i * 32,
            y: canvas.height - 32,
            width: 32,
            height: 32,
            type: 'ground'
        });
    }
    
    // Floating platforms
    platforms.push(
        { x: 300, y: 280, width: 96, height: 16, type: 'platform' },
        { x: 500, y: 220, width: 96, height: 16, type: 'platform' },
        { x: 750, y: 180, width: 96, height: 16, type: 'platform' },
        { x: 1000, y: 240, width: 96, height: 16, type: 'platform' },
        { x: 1200, y: 160, width: 96, height: 16, type: 'platform' }
    );
    
    // Pipes
    platforms.push(
        { x: 600, y: canvas.height - 96, width: 64, height: 96, type: 'pipe' },
        { x: 900, y: canvas.height - 128, width: 64, height: 128, type: 'pipe' }
    );
    
    // Coins
    coins.push(
        { x: 200, y: 300, collected: false, animFrame: 0 },
        { x: 250, y: 300, collected: false, animFrame: 0 },
        { x: 330, y: 240, collected: false, animFrame: 0 },
        { x: 370, y: 240, collected: false, animFrame: 0 },
        { x: 530, y: 180, collected: false, animFrame: 0 },
        { x: 570, y: 180, collected: false, animFrame: 0 },
        { x: 780, y: 140, collected: false, animFrame: 0 },
        { x: 1030, y: 200, collected: false, animFrame: 0 },
        { x: 1230, y: 120, collected: false, animFrame: 0 }
    );
    
    // Enemies
    enemies.push(
        { x: 400, y: canvas.height - 64, width: 32, height: 32, velX: -1, type: 'goomba', alive: true },
        { x: 700, y: canvas.height - 64, width: 32, height: 32, velX: 1, type: 'koopa', alive: true },
        { x: 1100, y: canvas.height - 64, width: 32, height: 32, velX: -1, type: 'goomba', alive: true }
    );
    
    // Goal flag
    platforms.push({ x: 1500, y: canvas.height - 160, width: 16, height: 160, type: 'flag' });
}

// Game loop
function gameLoop() {
    if (!gameState.gameRunning) return;
    
    update();
    render();
    requestAnimationFrame(gameLoop);
}

// Update game logic
function update() {
    updatePlayer();
    updateEnemies();
    updateParticles();
    updateCamera();
    checkCollisions();
    updateAnimations();
}

// Update player
function updatePlayer() {
    // Horizontal movement
    if (gameState.keys['ArrowLeft']) {
        player.velX = -player.speed;
        player.facing = -1;
    } else if (gameState.keys['ArrowRight']) {
        player.velX = player.speed;
        player.facing = 1;
    } else {
        player.velX *= 0.8; // Friction
    }
    
    // Jumping
    if (gameState.keys[' '] && player.onGround) {
        player.velY = -player.jumpPower;
        player.onGround = false;
        createParticles(player.x + player.width/2, player.y + player.height, 'dust');
    }
    
    // Gravity
    player.velY += 0.5;
    if (player.velY > 15) player.velY = 15;
    
    // Update position
    player.x += player.velX;
    player.y += player.velY;
    
    // Keep player in bounds
    if (player.x < 0) player.x = 0;
    if (player.y > canvas.height) {
        loseLife();
    }
}

// Update enemies
function updateEnemies() {
    enemies.forEach(enemy => {
        if (!enemy.alive) return;
        
        enemy.x += enemy.velX;
        
        // Simple AI - turn around at edges or walls
        let onPlatform = false;
        platforms.forEach(platform => {
            if (platform.type === 'ground' && 
                enemy.x + enemy.width > platform.x && 
                enemy.x < platform.x + platform.width &&
                enemy.y + enemy.height >= platform.y - 5 &&
                enemy.y + enemy.height <= platform.y + 5) {
                onPlatform = true;
            }
        });
        
        if (!onPlatform || enemy.x <= 0 || enemy.x >= 1600 - enemy.width) {
            enemy.velX *= -1;
        }
    });
}

// Update particles
function updateParticles() {
    particles = particles.filter(particle => {
        particle.x += particle.velX;
        particle.y += particle.velY;
        particle.velY += 0.2;
        particle.life--;
        return particle.life > 0;
    });
}

// Update camera
function updateCamera() {
    gameState.camera.x = player.x - canvas.width / 2;
    if (gameState.camera.x < 0) gameState.camera.x = 0;
    if (gameState.camera.x > 1600 - canvas.width) gameState.camera.x = 1600 - canvas.width;
}

// Check collisions
function checkCollisions() {
    player.onGround = false;
    
    // Platform collisions
    platforms.forEach(platform => {
        if (isColliding(player, platform)) {
            if (platform.type === 'flag') {
                winGame();
                return;
            }
            
            // Top collision (landing)
            if (player.velY > 0 && player.y < platform.y) {
                player.y = platform.y - player.height;
                player.velY = 0;
                player.onGround = true;
            }
            // Bottom collision
            else if (player.velY < 0 && player.y > platform.y) {
                player.y = platform.y + platform.height;
                player.velY = 0;
            }
            // Side collisions
            else if (player.velX > 0) {
                player.x = platform.x - player.width;
            } else if (player.velX < 0) {
                player.x = platform.x + platform.width;
            }
        }
    });
    
    // Coin collisions
    coins.forEach(coin => {
        if (!coin.collected && isColliding(player, { x: coin.x, y: coin.y, width: 16, height: 16 })) {
            coin.collected = true;
            gameState.coins++;
            gameState.score += 100;
            createParticles(coin.x + 8, coin.y + 8, 'coin');
            updateHUD();
        }
    });
    
    // Enemy collisions
    enemies.forEach(enemy => {
        if (!enemy.alive) return;
        
        if (isColliding(player, enemy)) {
            // Check if player is stomping enemy
            if (player.velY > 0 && player.y < enemy.y - 10) {
                enemy.alive = false;
                player.velY = -8; // Bounce
                gameState.score += 200;
                createParticles(enemy.x + enemy.width/2, enemy.y + enemy.height/2, 'enemy');
                updateHUD();
            } else {
                loseLife();
            }
        }
    });
}

// Collision detection
function isColliding(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
}

// Create particle effects
function createParticles(x, y, type) {
    const colors = {
        dust: ['#8B4513', '#A0522D'],
        coin: ['#FFD700', '#FFA500'],
        enemy: ['#FF4500', '#FF6347']
    };
    
    for (let i = 0; i < 6; i++) {
        particles.push({
            x: x,
            y: y,
            velX: (Math.random() - 0.5) * 4,
            velY: Math.random() * -3 - 1,
            color: colors[type][Math.floor(Math.random() * colors[type].length)],
            life: 30
        });
    }
}

// Update animations
function updateAnimations() {
    player.animTimer++;
    if (player.animTimer > 8) {
        player.animFrame = (player.animFrame + 1) % 4;
        player.animTimer = 0;
    }
    
    coins.forEach(coin => {
        coin.animFrame = (coin.animFrame + 0.2) % 4;
    });
}

// Render game
function render() {
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Save context for camera
    ctx.save();
    ctx.translate(-gameState.camera.x, -gameState.camera.y);
    
    // Draw background elements
    drawBackground();
    
    // Draw platforms
    platforms.forEach(platform => drawPlatform(platform));
    
    // Draw coins
    coins.forEach(coin => {
        if (!coin.collected) drawCoin(coin);
    });
    
    // Draw enemies
    enemies.forEach(enemy => {
        if (enemy.alive) drawEnemy(enemy);
    });
    
    // Draw player
    drawPlayer();
    
    // Draw particles
    particles.forEach(particle => drawParticle(particle));
    
    // Restore context
    ctx.restore();
}

// Draw background
function drawBackground() {
    // Clouds
    ctx.fillStyle = '#FFFFFF';
    drawCloud(200, 50);
    drawCloud(600, 80);
    drawCloud(1000, 60);
    drawCloud(1400, 40);
    
    // Hills
    ctx.fillStyle = '#90EE90';
    drawHill(150, canvas.height - 100, 100);
    drawHill(800, canvas.height - 120, 150);
    drawHill(1300, canvas.height - 80, 120);
}

function drawCloud(x, y) {
    ctx.beginPath();
    ctx.arc(x, y, 20, 0, Math.PI * 2);
    ctx.arc(x + 25, y, 25, 0, Math.PI * 2);
    ctx.arc(x + 50, y, 20, 0, Math.PI * 2);
    ctx.arc(x + 25, y - 15, 15, 0, Math.PI * 2);
    ctx.fill();
}

function drawHill(x, y, width) {
    ctx.beginPath();
    ctx.arc(x, y, width/2, Math.PI, 0);
    ctx.fill();
}

// Draw platform
function drawPlatform(platform) {
    switch(platform.type) {
        case 'ground':
            ctx.fillStyle = '#8B4513';
            ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
            ctx.fillStyle = '#90EE90';
            ctx.fillRect(platform.x, platform.y, platform.width, 4);
            break;
        case 'platform':
            ctx.fillStyle = '#D2691E';
            ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
            break;
        case 'pipe':
            ctx.fillStyle = '#228B22';
            ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
            ctx.fillStyle = '#32CD32';
            ctx.fillRect(platform.x, platform.y, platform.width, 8);
            break;
        case 'flag':
            ctx.fillStyle = '#8B4513';
            ctx.fillRect(platform.x, platform.y, 4, platform.height);
            ctx.fillStyle = '#FF0000';
            ctx.fillRect(platform.x + 4, platform.y, 32, 24);
            break;
    }
}

// Draw coin
function drawCoin(coin) {
    const frame = Math.floor(coin.animFrame);
    ctx.fillStyle = frame % 2 === 0 ? '#FFD700' : '#FFA500';
    ctx.fillRect(coin.x + 2, coin.y + 2, 12, 12);
    ctx.fillStyle = '#FFFF00';
    ctx.fillRect(coin.x + 4, coin.y + 4, 8, 8);
}

// Draw enemy
function drawEnemy(enemy) {
    if (enemy.type === 'goomba') {
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(enemy.x, enemy.y, enemy.width, enemy.height);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(enemy.x + 8, enemy.y + 8, 4, 4);
        ctx.fillRect(enemy.x + 20, enemy.y + 8, 4, 4);
    } else if (enemy.type === 'koopa') {
        ctx.fillStyle = '#228B22';
        ctx.fillRect(enemy.x, enemy.y, enemy.width, enemy.height);
        ctx.fillStyle = '#90EE90';
        ctx.fillRect(enemy.x + 4, enemy.y + 4, enemy.width - 8, enemy.height - 8);
    }
}

// Draw player
function drawPlayer() {
    ctx.fillStyle = '#FF0000';
    ctx.fillRect(player.x, player.y, player.width, player.height);
    
    // Simple animation based on movement
    if (Math.abs(player.velX) > 0.1) {
        ctx.fillStyle = '#0000FF';
        ctx.fillRect(player.x + 8, player.y + 8, 16, 8);
    }
    
    // Eyes
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(player.x + 8, player.y + 8, 4, 4);
    ctx.fillRect(player.x + 20, player.y + 8, 4, 4);
}

// Draw particle
function drawParticle(particle) {
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x, particle.y, 2, 2);
}

// Game state functions
function loseLife() {
    gameState.lives--;
    updateHUD();
    
    if (gameState.lives <= 0) {
        gameOver();
    } else {
        // Reset player position
        player.x = 100;
        player.y = 200;
        player.velX = 0;
        player.velY = 0;
    }
}

function winGame() {
    gameState.gameRunning = false;
    document.getElementById('winScreen').classList.remove('hidden');
}

function gameOver() {
    gameState.gameRunning = false;
    document.getElementById('gameOver').classList.remove('hidden');
}

function restartGame() {
    // Reset game state
    gameState = {
        score: 0,
        coins: 0,
        lives: 3,
        camera: { x: 0, y: 0 },
        keys: {},
        gameRunning: true
    };
    
    // Reset player
    player.x = 100;
    player.y = 200;
    player.velX = 0;
    player.velY = 0;
    player.onGround = false;
    
    // Reset level
    platforms = [];
    coins = [];
    enemies = [];
    particles = [];
    
    // Hide screens
    document.getElementById('gameOver').classList.add('hidden');
    document.getElementById('winScreen').classList.add('hidden');
    
    // Recreate level and restart
    createLevel();
    updateHUD();
    gameLoop();
}

// Update HUD
function updateHUD() {
    document.getElementById('score').textContent = gameState.score.toString().padStart(6, '0');
    document.getElementById('coins').textContent = gameState.coins.toString().padStart(2, '0');
    document.getElementById('lives').textContent = gameState.lives.toString();
}

// Event listeners
function setupEventListeners() {
    document.addEventListener('keydown', (e) => {
        gameState.keys[e.key] = true;
        e.preventDefault();
    });
    
    document.addEventListener('keyup', (e) => {
        gameState.keys[e.key] = false;
        e.preventDefault();
    });
}

// Start the game
init();
