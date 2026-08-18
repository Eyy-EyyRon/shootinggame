const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

let width, height;
function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
}
window.addEventListener('resize', resize);
resize();

const state = {
    score: 0,
    gameOver: false,
    particles: [],
    arrows: [],
    enemies: [],
    mouse: { x: width / 2, y: height / 2, isDown: false },
    bow: {
        x: 100,
        y: height / 2,
        targetY: height / 2,
        pull: 0,
        maxPull: 100,
        angle: 0
    },
    spawnTimer: 0,
    spawnRate: 2000, // ms
    lastTime: performance.now()
};

// UI Elements
const scoreEl = document.getElementById('score');
const gameOverEl = document.getElementById('game-over');
const finalScoreEl = document.getElementById('final-score');
const restartBtn = document.getElementById('restart-btn');

window.addEventListener('mousemove', e => {
    state.mouse.x = e.clientX;
    state.mouse.y = e.clientY;
});

window.addEventListener('mousedown', () => {
    if(!state.gameOver) state.mouse.isDown = true;
});

window.addEventListener('mouseup', () => {
    if(!state.gameOver && state.mouse.isDown) {
        state.mouse.isDown = false;
        shootArrow();
    }
});

restartBtn.addEventListener('click', () => {
    state.score = 0;
    state.gameOver = false;
    state.arrows = [];
    state.enemies = [];
    state.particles = [];
    state.spawnRate = 2000;
    state.bow.pull = 0;
    state.mouse.isDown = false;
    gameOverEl.classList.add('hidden');
    scoreEl.innerText = `Score: ${state.score}`;
    state.lastTime = performance.now();
    requestAnimationFrame(gameLoop);
});

function shootArrow() {
    if (state.bow.pull < 15) return; // Minimum pull required
    const power = state.bow.pull / state.bow.maxPull;
    const speed = power * 35; // Max speed
    
    // Add some screen shake effect proportional to power
    addScreenShake(power * 5);

    state.arrows.push({
        x: state.bow.x,
        y: state.bow.y,
        vx: Math.cos(state.bow.angle) * speed,
        vy: Math.sin(state.bow.angle) * speed,
        active: true
    });
    state.bow.pull = 0;
}

function spawnEnemy() {
    const size = 30 + Math.random() * 30;
    const isTough = size > 50;
    state.enemies.push({
        x: width + size,
        y: Math.random() * (height - 150) + 75,
        size: size,
        vx: -(1.5 + Math.random() * 2 + (state.score * 0.05)), // Difficulty scaling
        maxHp: isTough ? 3 : 1,
        hp: isTough ? 3 : 1,
        wobblePhase: Math.random() * Math.PI * 2
    });
}

function createParticles(x, y, color, count, speedMod = 1) {
    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (Math.random() * 5 + 2) * speedMod;
        state.particles.push({
            x, y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 1,
            decay: Math.random() * 0.02 + 0.01,
            color: color
        });
    }
}

let screenShake = 0;
function addScreenShake(amount) {
    screenShake = Math.max(screenShake, amount);
}

function update(dt) {
    if (state.gameOver) return;

    // Bow mechanics - follow mouse Y with smooth interpolation
    state.bow.targetY = state.mouse.y;
    // Bound the bow Y to screen to prevent going off-screen
    state.bow.targetY = Math.max(50, Math.min(height - 50, state.bow.targetY));
    state.bow.y += (state.bow.targetY - state.bow.y) * (dt * 0.01);
    
    // Aiming calculation
    state.bow.angle = Math.atan2(state.mouse.y - state.bow.y, state.mouse.x - state.bow.x);
    
    if (state.mouse.isDown) {
        state.bow.pull = Math.min(state.bow.pull + (dt * 0.15), state.bow.maxPull);
    } else {
        state.bow.pull = Math.max(state.bow.pull - (dt * 0.5), 0);
    }

    // Arrows
    for (let i = state.arrows.length - 1; i >= 0; i--) {
        let a = state.arrows[i];
        a.vy += dt * 0.02; // Gravity (scaled by dt)
        a.x += a.vx * (dt * 0.06);
        a.y += a.vy * (dt * 0.06);

        // Ground/bounds collision
        if (a.y > height + 100 || a.x > width + 100 || a.x < -100) {
            state.arrows.splice(i, 1);
        }
    }

    // Enemies
    state.spawnTimer += dt;
    if (state.spawnTimer >= state.spawnRate) {
        spawnEnemy();
        state.spawnTimer = 0;
        state.spawnRate = Math.max(500, state.spawnRate - 40); // Fast difficulty curve
    }

    const time = performance.now();

    for (let i = state.enemies.length - 1; i >= 0; i--) {
        let e = state.enemies[i];
        
        // Wobble motion
        e.y += Math.sin(time * 0.003 + e.wobblePhase) * 1.5;
        e.x += e.vx * (dt * 0.06);
        
        // Player damage (enemy reaches base)
        if (e.x < 50) {
            state.gameOver = true;
            finalScoreEl.innerText = state.score;
            gameOverEl.classList.remove('hidden');
            addScreenShake(20);
            createParticles(50, e.y, '#ff4757', 50, 2);
        }

        // Collision with arrows
        let hit = false;
        for (let j = state.arrows.length - 1; j >= 0; j--) {
            let a = state.arrows[j];
            if (!a.active) continue;
            
            // Box/Circle hybrid collision
            const distX = Math.abs(a.x - e.x);
            const distY = Math.abs(a.y - e.y);
            
            if (distX < e.size/2 + 20 && distY < e.size/2 + 5) {
                // Hit
                a.active = false;
                e.hp--;
                
                // Knockback
                e.x += 15;
                
                createParticles(a.x, a.y, '#ffffff', 10);
                if (e.hp <= 0) {
                    hit = true;
                    state.score += (e.maxHp === 3 ? 30 : 10);
                    scoreEl.innerText = `Score: ${state.score}`;
                    createParticles(e.x, e.y, e.maxHp === 3 ? '#ffa502' : '#ff4757', 30, 1.5);
                    addScreenShake(e.maxHp === 3 ? 8 : 4);
                    break;
                }
            }
        }
        
        if (hit) {
            state.enemies.splice(i, 1);
        }
    }

    // Cleanup inactive arrows
    state.arrows = state.arrows.filter(a => a.active);

    // Particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
        let p = state.particles[i];
        p.x += p.vx * (dt * 0.06);
        p.y += p.vy * (dt * 0.06);
        p.life -= dt * 0.001 * (p.decay * 100);
        if (p.life <= 0) state.particles.splice(i, 1);
    }
    
    // Screen shake decay
    if (screenShake > 0) {
        screenShake *= 0.9;
        if (screenShake < 0.1) screenShake = 0;
    }
}

function draw() {
    ctx.clearRect(0, 0, width, height);
    
    ctx.save();
    
    // Apply screen shake
    if (screenShake > 0) {
        const dx = (Math.random() - 0.5) * screenShake;
        const dy = (Math.random() - 0.5) * screenShake;
        ctx.translate(dx, dy);
    }

    // Draw Indie Background grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
    ctx.lineWidth = 1;
    for(let i=0; i<width; i+=80) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, height); ctx.stroke();
    }
    for(let i=0; i<height; i+=80) {
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(width, i); ctx.stroke();
    }
    
    // Draw Safe Zone line
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(255, 71, 87, 0.4)';
    ctx.lineWidth = 2;
    ctx.setLineDash([15, 15]);
    ctx.moveTo(50, 0);
    ctx.lineTo(50, height);
    ctx.stroke();
    ctx.setLineDash([]);
    
    // Draw Safe Zone Glow
    ctx.shadowBlur = 20;
    ctx.shadowColor = 'rgba(255, 71, 87, 0.2)';
    ctx.beginPath();
    ctx.moveTo(50, 0);
    ctx.lineTo(50, height);
    ctx.stroke();
    ctx.shadowBlur = 0; // reset

    // Draw Bow
    ctx.save();
    ctx.translate(state.bow.x, state.bow.y);
    ctx.rotate(state.bow.angle);
    
    // Bow arc
    ctx.beginPath();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    // Bending based on pull
    const bend = state.bow.pull * 0.4;
    ctx.moveTo(-bend, -60);
    ctx.quadraticCurveTo(40 - bend, 0, -bend, 60);
    
    // Bow Glow
    ctx.shadowBlur = 10;
    ctx.shadowColor = 'rgba(255, 255, 255, 0.5)';
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Bow string
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2;
    ctx.moveTo(-bend, -60);
    ctx.lineTo(-state.bow.pull, 0);
    ctx.lineTo(-bend, 60);
    ctx.stroke();

    // Arrow being drawn
    if (state.mouse.isDown || state.bow.pull > 0) {
        ctx.beginPath();
        ctx.strokeStyle = '#dfe4ea';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.moveTo(-state.bow.pull, 0);
        ctx.lineTo(-state.bow.pull + 60, 0);
        ctx.stroke();
        
        // Arrowhead
        ctx.beginPath();
        ctx.fillStyle = '#ff4757';
        ctx.moveTo(-state.bow.pull + 60, 0);
        ctx.lineTo(-state.bow.pull + 45, -6);
        ctx.lineTo(-state.bow.pull + 45, 6);
        ctx.fill();
    }
    
    ctx.restore();

    // Draw Arrows
    for (let a of state.arrows) {
        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.rotate(Math.atan2(a.vy, a.vx));
        
        // Trail effect
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.lineWidth = 2;
        ctx.moveTo(-40, 0);
        ctx.lineTo(-20, 0);
        ctx.stroke();

        // Arrow shaft
        ctx.beginPath();
        ctx.strokeStyle = '#dfe4ea';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.moveTo(-20, 0);
        ctx.lineTo(20, 0);
        ctx.stroke();
        
        // Arrowhead
        ctx.beginPath();
        ctx.fillStyle = '#ff4757';
        ctx.shadowBlur = 12;
        ctx.shadowColor = '#ff4757';
        ctx.moveTo(20, 0);
        ctx.lineTo(5, -6);
        ctx.lineTo(5, 6);
        ctx.fill();
        ctx.shadowBlur = 0;
        
        ctx.restore();
    }

    // Draw Enemies
    const time = performance.now();
    for (let e of state.enemies) {
        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.rotate(time * 0.002 * (e.vx * 0.2)); // Dynamic rotation
        
        const isTough = e.maxHp === 3;
        
        ctx.beginPath();
        ctx.fillStyle = isTough ? '#ffa502' : '#ff4757';
        
        // Damage flash
        if (e.hp < e.maxHp && Math.floor(time / 80) % 2 === 0) {
            ctx.fillStyle = '#ffffff';
        }

        ctx.shadowBlur = 20;
        ctx.shadowColor = ctx.fillStyle;
        ctx.roundRect(-e.size/2, -e.size/2, e.size, e.size, 10);
        ctx.fill();
        
        // Eye/core
        ctx.beginPath();
        ctx.fillStyle = '#2f3542';
        ctx.shadowBlur = 0;
        if (isTough) {
            ctx.arc(-e.size/6, -e.size/6, e.size/6, 0, Math.PI*2);
            ctx.arc(e.size/6, e.size/6, e.size/6, 0, Math.PI*2);
        } else {
            ctx.arc(0, 0, e.size/4, 0, Math.PI*2);
        }
        ctx.fill();
        
        ctx.restore();
    }

    // Draw Particles
    for (let p of state.particles) {
        ctx.beginPath();
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.life;
        ctx.shadowBlur = 12;
        ctx.shadowColor = p.color;
        ctx.arc(p.x, p.y, 4 * p.life, 0, Math.PI*2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    
    ctx.restore(); // Restore from screen shake
}

function gameLoop(now) {
    const dt = Math.min(now - state.lastTime, 32);
    state.lastTime = now;
    
    update(dt);
    draw();
    
    if (!state.gameOver || state.particles.length > 0 || screenShake > 0.1) {
        requestAnimationFrame(gameLoop);
    }
}

// Ensure fonts load then start
document.fonts.ready.then(() => {
    state.lastTime = performance.now();
    requestAnimationFrame(gameLoop);
});
