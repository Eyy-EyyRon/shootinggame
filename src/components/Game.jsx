import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Coins, Shield, Zap, Sparkles, Heart, Zap as DashIcon } from 'lucide-react';

export default function Game({ onBack, stats, addCoins, mode }) {
  const canvasRef = useRef(null);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [sessionCoins, setSessionCoins] = useState(0);
  const [currentLevel, setCurrentLevel] = useState(1);
  const [powerupUI, setPowerupUI] = useState(null);
  const [playerHp, setPlayerHp] = useState(3);
  const [maxHp, setMaxHp] = useState(3);
  const [dashReady, setDashReady] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    let width = window.innerWidth;
    let height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;

    const handleResize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    };
    window.addEventListener('resize', handleResize);

    const state = {
      score: 0,
      gameOver: false,
      level: 1,
      levelState: 'playing',
      enemiesToSpawn: 3,
      enemiesSpawned: 0,
      transitionTimer: 0,
      particles: [],
      arrows: [],
      enemies: [],
      powerups: [],
      permanentCores: [],
      enemyBullets: [],
      activePowerup: null,
      powerupTimer: 0,
      playerHp: 3,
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
      spawnRate: 3000,
      lastTime: performance.now(),
      sessionCoins: 0,
      bossActive: false,
      dashCooldown: 0,
      dashInvincibility: 0,
      perfectChargeTimer: 0,
      gunTimer: 0,
      runStats: {
        maxHp: 3,
        drones: 0,
        hasShield: false,
        shieldActive: false,
      },
      dronesList: [],
    };

    const handleMouseMove = (e) => {
      state.mouse.x = e.clientX;
      state.mouse.y = e.clientY;
    };
    const handleMouseDown = () => {
      if(!state.gameOver) state.mouse.isDown = true;
    };
    const handleMouseUp = () => {
      if(!state.gameOver && state.mouse.isDown) {
        state.mouse.isDown = false;
        if (mode === 'archer') shootArrow();
      }
    };
    const handleKeyDown = (e) => {
      if (e.code === 'Space' && !state.gameOver && state.dashCooldown <= 0) {
        state.dashCooldown = 2000;
        state.dashInvincibility = 400;
        setDashReady(false);
        state.bow.y += (state.bow.targetY - state.bow.y) * 0.8;
        createParticles(state.bow.x, state.bow.y, mode === 'gunship' ? '#00d2d3' : '#ffffff', 20, 3);
        addScreenShake(5);
      }
      if (e.code === 'Escape' && !state.gameOver) {
        state.gameOver = true;
        addCoins(state.sessionCoins);
        onBack();
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('keydown', handleKeyDown);

    let screenShake = 0;
    const addScreenShake = (amount) => {
      screenShake = Math.max(screenShake, amount);
    };

    const takeDamage = () => {
      if (state.dashInvincibility > 0) return;
      
      if (state.runStats.shieldActive) {
        state.runStats.shieldActive = false;
        addScreenShake(15);
        createParticles(state.bow.x, state.bow.y, '#00d2d3', 40, 4);
        return; // Protected
      }

      state.playerHp--;
      setPlayerHp(state.playerHp);
      addScreenShake(30);
      createParticles(state.bow.x, state.bow.y, '#ff4757', 40, 3);
      if (state.playerHp <= 0) {
        state.gameOver = true;
        setGameOver(true);
        addCoins(state.sessionCoins);
      }
    };

    const spawnPermanentCore = (x, y) => {
      const types = ['core_hp', 'core_drone', 'core_shield'];
      state.permanentCores.push({
        x: x,
        y: y,
        vy: 0.5 + Math.random(),
        vx: -1 - Math.random(),
        type: types[Math.floor(Math.random() * types.length)],
        size: 20,
        wobblePhase: Math.random() * Math.PI * 2
      });
    };

    const createArrow = (angleOffset = 0, power, isPiercing = false) => {
      const speed = power * 40 + 10;
      const finalAngle = state.bow.angle + angleOffset;
      const damage = stats.bowDamage * (0.2 + 0.8 * power) * (isPiercing ? 1.5 : 1);
      
      state.arrows.push({
        x: state.bow.x,
        y: state.bow.y,
        vx: Math.cos(finalAngle) * speed,
        vy: Math.sin(finalAngle) * speed,
        active: true,
        damage: damage,
        isExplosive: state.activePowerup === 'explosion',
        isPiercing: isPiercing,
        hitEnemies: new Set(),
        isGunBullet: false
      });
    };

    const shootArrow = () => {
      if (state.bow.pull < 15) {
        state.perfectChargeTimer = 0;
        return;
      }
      const power = state.bow.pull / state.bow.maxPull;
      const isPerfect = state.perfectChargeTimer > 0 && power >= 0.99;
      
      if (isPerfect) {
        addScreenShake(15);
        createParticles(state.bow.x, state.bow.y, '#feca57', 30, 4);
      } else {
        addScreenShake(power * 5);
      }

      if (state.activePowerup === 'multishot') {
        createArrow(0, power, isPerfect);
        createArrow(-0.15, power, isPerfect);
        createArrow(0.15, power, isPerfect);
      } else {
        createArrow(0, power, isPerfect);
      }
      
      state.bow.pull = 0;
      state.perfectChargeTimer = 0;
    };

    const spawnEnemy = () => {
      const isBossWave = state.level % 5 === 0;
      const isMiniBossWave = state.level % 3 === 0 && !isBossWave;

      if (isBossWave && state.enemiesSpawned === 0) {
        state.enemiesToSpawn = 1;
        state.bossActive = true;
        state.enemies.push({
          x: width + 100,
          y: height / 2,
          size: 150,
          maxHp: 20 + state.level * 5,
          hp: 20 + state.level * 5,
          type: 'boss',
          wobblePhase: 0,
          coinValue: 50,
          attackTimer: 2000
        });
        state.enemiesSpawned = 1;
        return;
      }

      if (isMiniBossWave && state.enemiesSpawned === 0) {
        state.enemies.push({
          x: width + 50,
          y: height / 2,
          targetX: width * 0.7,
          targetY: height / 2,
          size: 80,
          maxHp: 8 + state.level * 3,
          hp: 8 + state.level * 3,
          type: 'miniboss',
          wobblePhase: 0,
          coinValue: 15,
          attackTimer: 1500
        });
        state.enemiesSpawned++;
        return;
      }

      const rand = Math.random();
      let type = 'normal';
      let size = 40;
      let hp = 1 + Math.floor((state.level - 1) / 3); 
      let coinValue = 2;

      if (state.level >= 2 && rand > 0.7) {
        type = 'tank';
        size = 60;
        hp = 3 + Math.floor((state.level - 1) / 3);
        coinValue = 5;
      } else if (state.level >= 3 && rand < 0.2) {
        type = 'fast';
        size = 30;
        hp = 1 + Math.floor((state.level - 1) / 4);
        coinValue = 3;
      }

      const fireDelay = Math.max(0, 4000 - (state.level * 300)); 

      state.enemies.push({
        x: width + size,
        y: Math.random() * (height - 200) + 100,
        targetX: width * 0.5 + Math.random() * (width * 0.4),
        targetY: 100 + Math.random() * (height - 200),
        size: size,
        maxHp: hp,
        hp: hp,
        type: type,
        wobblePhase: Math.random() * Math.PI * 2,
        coinValue: coinValue,
        attackTimer: fireDelay + Math.random() * 2000 + 1000
      });
      state.enemiesSpawned++;
    };

    const spawnPowerup = () => {
      const types = ['multishot', 'rapidfire', 'explosion'];
      state.powerups.push({
        x: width / 2 + Math.random() * (width / 4),
        y: -50,
        vy: 1.5 + Math.random(),
        type: types[Math.floor(Math.random() * types.length)],
        size: 30,
        active: true,
        wobblePhase: Math.random() * Math.PI * 2
      });
    };

    const createParticles = (x, y, color, count, speedMod = 1) => {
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
    };

    let animationId;

    const update = (dt) => {
      if (state.gameOver) return;
      const time = performance.now();

      if (state.dashCooldown > 0) {
        state.dashCooldown -= dt;
        if (state.dashCooldown <= 0) setDashReady(true);
      }
      if (state.dashInvincibility > 0) state.dashInvincibility -= dt;
      if (state.perfectChargeTimer > 0) state.perfectChargeTimer -= dt;

      if (state.activePowerup) {
        state.powerupTimer -= dt;
        if (state.powerupTimer <= 0) {
          state.activePowerup = null;
          setPowerupUI(null);
        }
      }

      if (state.levelState === 'playing') {
        state.spawnTimer += dt;
        if (state.spawnTimer >= state.spawnRate && state.enemiesSpawned < state.enemiesToSpawn) {
          spawnEnemy();
          state.spawnTimer = 0;
          state.spawnRate = Math.max(500, 3000 - (state.level * 150));
        }

        if (state.enemiesSpawned >= state.enemiesToSpawn && state.enemies.length === 0) {
          state.levelState = 'transition';
          state.transitionTimer = 3000;
          state.bossActive = false;
          setCurrentLevel(state.level + 1);
          
          // Recharge shield at end of wave
          if (state.runStats.hasShield) state.runStats.shieldActive = true;
        }
        
        if (Math.random() < 0.001 * dt && state.powerups.length === 0 && !state.activePowerup && state.level > 1) {
          spawnPowerup();
        }
      } else if (state.levelState === 'transition') {
        state.transitionTimer -= dt;
        if (state.transitionTimer <= 0) {
          state.level++;
          state.levelState = 'playing';
          state.enemiesSpawned = 0;
          const isBossWave = state.level % 5 === 0;
          state.enemiesToSpawn = isBossWave ? 1 : 3 + Math.floor(state.level * 2);
        }
      }

      // Player Movement
      state.bow.targetY = state.mouse.y;
      state.bow.targetY = Math.max(50, Math.min(height - 50, state.bow.targetY));
      
      const isDrawing = state.mouse.isDown;
      const moveSpeed = (isDrawing && mode === 'archer') ? (dt * 0.006) : (dt * 0.02); 
      
      state.bow.y += (state.bow.targetY - state.bow.y) * moveSpeed; 
      state.bow.angle = Math.atan2(state.mouse.y - state.bow.y, state.mouse.x - state.bow.x);

      // Firing Mechanics based on Mode
      if (mode === 'gunship') {
        if (state.mouse.isDown) {
          state.gunTimer -= dt;
          if (state.gunTimer <= 0) {
            const damage = stats.bowDamage * 0.5; // lower damage per hit for rapid fire
            const speed = 25;
            
            const fireBullet = (angleOffset) => {
              const finalAngle = state.bow.angle + angleOffset;
              state.arrows.push({
                x: state.bow.x + 20,
                y: state.bow.y,
                vx: Math.cos(finalAngle) * speed,
                vy: Math.sin(finalAngle) * speed,
                active: true,
                damage: damage,
                isExplosive: state.activePowerup === 'explosion',
                isPiercing: false,
                hitEnemies: new Set(),
                isGunBullet: true
              });
            };

            if (state.activePowerup === 'multishot') {
               fireBullet(0); fireBullet(-0.15); fireBullet(0.15);
            } else {
               fireBullet(0);
            }

            let baseCooldown = 250 / stats.drawSpeed;
            if (state.activePowerup === 'rapidfire') baseCooldown = 50;
            state.gunTimer = baseCooldown;
            addScreenShake(1);
          }
        } else {
          state.gunTimer = 0;
        }
      } else {
        if (state.mouse.isDown) {
          let oldPull = state.bow.pull;
          let pullSpeed = dt * 0.15 * stats.drawSpeed;
          if (state.activePowerup === 'rapidfire') pullSpeed *= 3;
          
          state.bow.pull = Math.min(state.bow.pull + pullSpeed, state.bow.maxPull);
          
          if (oldPull < state.bow.maxPull && state.bow.pull >= state.bow.maxPull) {
            state.perfectChargeTimer = 300;
          }
        } else {
          state.bow.pull = Math.max(state.bow.pull - (dt * 0.5), 0);
        }
      }

      // Drone Logic
      for (let i = 0; i < state.dronesList.length; i++) {
        let d = state.dronesList[i];
        d.angle += dt * 0.003;
        let dx = state.bow.x + Math.cos(d.angle) * 60;
        let dy = state.bow.y + Math.sin(d.angle) * 60;
        
        d.reload -= dt;
        if (d.reload <= 0 && state.enemies.length > 0) {
            let closestE = null;
            let closestDist = 10000;
            for (let e of state.enemies) {
                let dist = Math.hypot(e.x - dx, e.y - dy);
                if (dist < closestDist) { closestDist = dist; closestE = e; }
            }
            
            if (closestE && closestDist < 800) {
                let angle = Math.atan2(closestE.y - dy, closestE.x - dx);
                state.arrows.push({
                    x: dx, y: dy,
                    vx: Math.cos(angle) * 15,
                    vy: Math.sin(angle) * 15,
                    active: true,
                    damage: stats.bowDamage * 0.3,
                    isExplosive: false,
                    isPiercing: false,
                    hitEnemies: new Set(),
                    isGunBullet: true
                });
                d.reload = 1000; 
                createParticles(dx, dy, '#00d2d3', 5, 1);
            }
        }
      }

      for (let i = state.powerups.length - 1; i >= 0; i--) {
        let p = state.powerups[i];
        p.y += p.vy * (dt * 0.06);
        p.x += Math.sin(time * 0.002 + p.wobblePhase) * 1;
        if (p.y > height + 50) state.powerups.splice(i, 1);
      }

      for (let i = state.permanentCores.length - 1; i >= 0; i--) {
        let p = state.permanentCores[i];
        p.x += p.vx * (dt * 0.06);
        p.y += p.vy * (dt * 0.06) + Math.sin(time * 0.005 + p.wobblePhase) * 1;
        
        if (Math.hypot(p.x - state.bow.x, p.y - state.bow.y) < p.size + 30) {
            if (p.type === 'core_hp') {
                state.runStats.maxHp++;
                state.playerHp = state.runStats.maxHp;
                setPlayerHp(state.playerHp);
                setMaxHp(state.runStats.maxHp);
                createParticles(p.x, p.y, '#ff4757', 50, 4);
            } else if (p.type === 'core_drone') {
                state.runStats.drones++;
                state.dronesList.push({ angle: Math.random() * Math.PI * 2, reload: 0 });
                createParticles(p.x, p.y, '#00d2d3', 50, 4);
            } else if (p.type === 'core_shield') {
                state.runStats.hasShield = true;
                state.runStats.shieldActive = true;
                createParticles(p.x, p.y, '#8e44ad', 50, 4);
            }
            addScreenShake(10);
            state.permanentCores.splice(i, 1);
            continue;
        }
        
        if (p.y > height + 50 || p.x < -50) state.permanentCores.splice(i, 1);
      }

      for (let i = state.enemyBullets.length - 1; i >= 0; i--) {
        let b = state.enemyBullets[i];
        b.x += b.vx * (dt * 0.06);
        b.y += b.vy * (dt * 0.06);

        if (Math.hypot(b.x - state.bow.x, b.y - state.bow.y) < 15) {
          takeDamage();
          state.enemyBullets.splice(i, 1);
          continue;
        }

        if (b.x < -50 || b.y < -50 || b.y > height + 50 || b.x > width + 50) {
          state.enemyBullets.splice(i, 1);
        }
      }

      // Projectiles (Arrows or Gun Bullets)
      for (let i = state.arrows.length - 1; i >= 0; i--) {
        let a = state.arrows[i];
        if (!a.isGunBullet) {
          a.vy += dt * 0.02; // Gravity only for archer mode
        }
        a.x += a.vx * (dt * 0.06);
        a.y += a.vy * (dt * 0.06);

        if (a.y > height + 100 || a.x > width + 100 || a.x < -100) {
          a.active = false;
        }

        for (let j = state.powerups.length - 1; j >= 0; j--) {
          let p = state.powerups[j];
          if (Math.hypot(a.x - p.x, a.y - p.y) < p.size + 10) {
            state.activePowerup = p.type;
            state.powerupTimer = 8000;
            setPowerupUI(p.type);
            createParticles(p.x, p.y, '#00d2d3', 30, 2);
            state.powerups.splice(j, 1);
            a.active = false;
            break;
          }
        }
      }
      
      for (let i = state.enemies.length - 1; i >= 0; i--) {
        let e = state.enemies[i];

        if (e.type === 'boss') {
          e.y = height / 2 + Math.sin(time * 0.001) * (height / 3);
          e.x += (width - 200 - e.x) * (dt * 0.002);
          
          e.attackTimer -= dt;
          if (e.attackTimer <= 0) {
            addScreenShake(5);
            for(let a = -0.4; a <= 0.4; a += 0.2) {
              const angle = Math.atan2(state.bow.y - e.y, state.bow.x - e.x) + a;
              state.enemyBullets.push({
                x: e.x, y: e.y,
                vx: Math.cos(angle) * 8,
                vy: Math.sin(angle) * 8,
                color: '#ff4757',
                size: 10
              });
            }
            e.attackTimer = 1500 - Math.min(1000, state.level * 50);
          }
        } else if (e.type === 'miniboss') {
          e.x += (e.targetX - e.x) * (dt * 0.002);
          e.y += (e.targetY - e.y) * (dt * 0.002);
          if (Math.random() < 0.005) e.targetY = 100 + Math.random() * (height - 200);

          e.attackTimer -= dt;
          if (e.attackTimer <= 0) {
            for(let a = -0.15; a <= 0.15; a += 0.15) {
              const angle = Math.atan2(state.bow.y - e.y, state.bow.x - e.x) + a;
              state.enemyBullets.push({
                x: e.x, y: e.y,
                vx: Math.cos(angle) * 10,
                vy: Math.sin(angle) * 10,
                color: '#ffa502',
                size: 8
              });
            }
            e.attackTimer = 2000;
          }
        } else {
          e.x += (e.targetX - e.x) * (dt * 0.002);
          e.y += (e.targetY - e.y) * (dt * 0.002);
          
          if (Math.random() < 0.01) {
             e.targetX = width * 0.5 + Math.random() * (width * 0.4);
             e.targetY = 100 + Math.random() * (height - 200);
          }

          e.attackTimer -= dt;
          if (e.attackTimer <= 0) {
            const angle = Math.atan2(state.bow.y - e.y, state.bow.x - e.x);
            const bulletSpeed = e.type === 'fast' ? 10 : Math.min(8, 4 + state.level * 0.5);
            state.enemyBullets.push({
              x: e.x, y: e.y,
              vx: Math.cos(angle) * bulletSpeed,
              vy: Math.sin(angle) * bulletSpeed,
              color: e.type === 'fast' ? '#00d2d3' : '#ffffff',
              size: 5
            });
            e.attackTimer = 2000 + Math.random() * 2000;
          }
        }

        let hit = false;
        for (let j = state.arrows.length - 1; j >= 0; j--) {
          let a = state.arrows[j];
          if (!a.active || a.hitEnemies.has(e)) continue; 
          
          const distX = Math.abs(a.x - e.x);
          const distY = Math.abs(a.y - e.y);
          let colSize = e.type === 'boss' ? e.size/2 : e.size/2 + 20;

          if (distX < colSize && distY < colSize) {
            a.hitEnemies.add(e);
            if (!a.isPiercing) a.active = false;
            
            e.hp -= a.damage;
            
            if (a.isExplosive) {
              addScreenShake(10);
              createParticles(a.x, a.y, '#ff9f43', 30, 3);
              for (let k = 0; k < state.enemies.length; k++) {
                if (k !== i) {
                  let e2 = state.enemies[k];
                  if (Math.hypot(e2.x - e.x, e2.y - e.y) < 150) {
                    e2.hp -= a.damage * 0.5;
                  }
                }
              }
            } else {
              createParticles(a.x, a.y, '#ffffff', 10);
            }
            
            if (e.hp <= 0) {
              hit = true;
              let points = e.type === 'boss' ? 500 : (e.type === 'miniboss' ? 100 : (e.type === 'tank' ? 50 : 10));
              state.score += points;
              state.sessionCoins += e.coinValue;
              setScore(state.score);
              setSessionCoins(state.sessionCoins);
              
              if (e.type === 'boss') {
                  spawnPermanentCore(e.x, e.y);
              } else if (e.type === 'miniboss' && Math.random() < 0.5) {
                  spawnPermanentCore(e.x, e.y);
              }

              let explosionColor = e.type === 'boss' ? '#8e44ad' : '#ff4757';
              createParticles(e.x, e.y, explosionColor, e.size, e.size > 40 ? 3 : 1.5);
              addScreenShake(e.type === 'boss' ? 30 : 8);
              break;
            }
          }
        }
        
        if (hit) {
          state.enemies.splice(i, 1);
        }
      }
      
      state.arrows = state.arrows.filter(a => a.active);

      for (let i = state.particles.length - 1; i >= 0; i--) {
        let p = state.particles[i];
        p.x += p.vx * (dt * 0.06);
        p.y += p.vy * (dt * 0.06);
        p.life -= dt * 0.001 * (p.decay * 100);
        if (p.life <= 0) state.particles.splice(i, 1);
      }
      
      if (screenShake > 0) {
        screenShake *= 0.9;
        if (screenShake < 0.1) screenShake = 0;
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      
      if (screenShake > 0) {
        const dx = (Math.random() - 0.5) * screenShake;
        const dy = (Math.random() - 0.5) * screenShake;
        ctx.translate(dx, dy);
      }

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.02)';
      ctx.lineWidth = 1;
      for(let i=0; i<width; i+=100) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, height); ctx.stroke();
      }
      for(let i=0; i<height; i+=100) {
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(width, i); ctx.stroke();
      }

      for (let b of state.enemyBullets) {
        ctx.beginPath();
        ctx.fillStyle = b.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = b.color;
        ctx.arc(b.x, b.y, b.size, 0, Math.PI*2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      if (mode === 'archer' && state.mouse.isDown && state.bow.pull > 15 && state.levelState === 'playing') {
        const power = state.bow.pull / state.bow.maxPull;
        const isPerfect = state.perfectChargeTimer > 0 && power >= 0.99;
        
        const speed = power * 40 + 10;
        let simX = state.bow.x;
        let simY = state.bow.y;
        let simVx = Math.cos(state.bow.angle) * speed;
        let simVy = Math.sin(state.bow.angle) * speed;
        
        ctx.beginPath();
        ctx.strokeStyle = isPerfect ? '#feca57' : `rgba(255, 255, 255, ${power * 0.6})`;
        ctx.lineWidth = isPerfect ? 4 : 2;
        ctx.setLineDash(isPerfect ? [] : [5, 10]);
        ctx.moveTo(simX, simY);
        
        for (let i = 0; i < 20; i++) {
          simVy += 32 * 0.02;
          simX += simVx * (32 * 0.06);
          simY += simVy * (32 * 0.06);
          ctx.lineTo(simX, simY);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }

      for (let p of state.powerups) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(performance.now() * 0.001);
        ctx.beginPath();
        if (p.type === 'multishot') ctx.fillStyle = '#00d2d3';
        if (p.type === 'rapidfire') ctx.fillStyle = '#feca57';
        if (p.type === 'explosion') ctx.fillStyle = '#ff9f43';
        ctx.shadowBlur = 15; ctx.shadowColor = ctx.fillStyle;
        ctx.moveTo(0, -p.size); ctx.lineTo(p.size, 0); ctx.lineTo(0, p.size); ctx.lineTo(-p.size, 0); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.shadowBlur = 0;
        ctx.beginPath(); ctx.arc(0, 0, p.size/3, 0, Math.PI*2); ctx.fill();
        ctx.restore();
      }

      for (let p of state.permanentCores) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(performance.now() * 0.002);
        
        ctx.shadowBlur = 20;
        
        if (p.type === 'core_hp') {
            ctx.fillStyle = '#ff4757'; ctx.shadowColor = '#ff4757';
        } else if (p.type === 'core_drone') {
            ctx.fillStyle = '#00d2d3'; ctx.shadowColor = '#00d2d3';
        } else if (p.type === 'core_shield') {
            ctx.fillStyle = '#8e44ad'; ctx.shadowColor = '#8e44ad';
        }
        
        ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(15, 0); ctx.lineTo(0, 15); ctx.lineTo(-15, 0); ctx.fill();
        
        ctx.fillStyle = '#fff';
        ctx.shadowBlur = 0;
        ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI*2); ctx.fill();
        
        ctx.restore();
      }

      for (let i = 0; i < state.dronesList.length; i++) {
        let d = state.dronesList[i];
        let dx = state.bow.x + Math.cos(d.angle) * 60;
        let dy = state.bow.y + Math.sin(d.angle) * 60;
        
        ctx.save();
        ctx.translate(dx, dy);
        ctx.rotate(d.angle);
        ctx.fillStyle = '#00d2d3';
        ctx.shadowBlur = 10; ctx.shadowColor = '#00d2d3';
        ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.shadowBlur = 0;
        ctx.beginPath(); ctx.arc(4, 0, 4, 0, Math.PI*2); ctx.fill();
        ctx.restore();
      }

      if (state.runStats.shieldActive) {
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(0, 210, 211, 0.5)';
        ctx.lineWidth = 4;
        ctx.arc(state.bow.x, state.bow.y, 50, 0, Math.PI*2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(0, 210, 211, 0.05)';
        ctx.fill();
      }

      ctx.save();
      ctx.translate(state.bow.x, state.bow.y);
      ctx.rotate(state.bow.angle);

      if (mode === 'gunship') {
        ctx.beginPath();
        ctx.fillStyle = '#00d2d3';
        ctx.shadowBlur = 15; ctx.shadowColor = '#00d2d3';
        if (state.dashInvincibility > 0) {
            ctx.fillStyle = '#ffffff';
            ctx.shadowColor = '#ffffff';
            ctx.shadowBlur = 25;
        }
        
        ctx.moveTo(-20, -15);
        ctx.lineTo(30, 0);
        ctx.lineTo(-20, 15);
        ctx.lineTo(-10, 0);
        ctx.fill();
        
        ctx.beginPath();
        ctx.fillStyle = '#ffffff';
        ctx.shadowBlur = 0;
        ctx.arc(5, 0, 5, 0, Math.PI*2);
        ctx.fill();

        ctx.beginPath();
        ctx.fillStyle = state.mouse.isDown ? '#ff4757' : '#feca57';
        ctx.shadowBlur = 15; ctx.shadowColor = ctx.fillStyle;
        ctx.arc(-15, 0, 8 + Math.random()*2, 0, Math.PI*2);
        ctx.fill();
        
        ctx.beginPath();
        ctx.fillStyle = state.dashInvincibility > 0 ? '#fff' : '#ff4757';
        ctx.shadowBlur = 10;
        ctx.shadowColor = ctx.fillStyle;
        ctx.arc(0, 0, 6, 0, Math.PI*2);
        ctx.fill();

      } else {
        let bowColor = '#fff';
        let bowGlow = 'rgba(255, 255, 255, 0.5)';
        if (stats.equippedBow === 'neon') { bowColor = '#ff9ff3'; bowGlow = '#feca57'; }
        if (stats.equippedBow === 'void') { bowColor = '#8e44ad'; bowGlow = '#2c3e50'; }

        let arrowColor = '#dfe4ea';
        let arrowGlow = '#fff';
        if (stats.equippedArrow === 'plasma') { arrowColor = '#10ac84'; arrowGlow = '#1dd1a1'; }
        if (stats.equippedArrow === 'laser') { arrowColor = '#ee5253'; arrowGlow = '#ff6b6b'; }

        const bend = state.bow.pull * 0.5;
        
        ctx.beginPath();
        ctx.strokeStyle = '#2f3542';
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.moveTo(-bend, -70);
        ctx.quadraticCurveTo(40 - bend, 0, -bend, 70);
        ctx.stroke();

        ctx.beginPath();
        ctx.strokeStyle = bowColor;
        ctx.lineWidth = 3;
        ctx.moveTo(-bend, -65);
        ctx.quadraticCurveTo(40 - bend, 0, -bend, 65);
        
        if (state.dashInvincibility > 0) {
          ctx.shadowBlur = 20;
          ctx.shadowColor = '#ffffff';
          ctx.strokeStyle = '#ffffff';
        } else {
          ctx.shadowBlur = 15;
          ctx.shadowColor = bowGlow;
        }
        
        ctx.stroke();
        ctx.shadowBlur = 0;

        ctx.fillStyle = '#576574';
        ctx.beginPath(); ctx.arc(-bend, -70, 8, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(-bend, 70, 8, 0, Math.PI*2); ctx.fill();

        ctx.beginPath();
        ctx.strokeStyle = state.activePowerup ? '#00d2d3' : 'rgba(255,255,255,0.4)';
        ctx.lineWidth = 2;
        ctx.moveTo(-bend, -70);
        ctx.lineTo(-state.bow.pull, 0);
        ctx.lineTo(-bend, 70);
        ctx.stroke();

        if (state.mouse.isDown || state.bow.pull > 0) {
          const isPerfect = state.perfectChargeTimer > 0 && state.bow.pull >= state.bow.maxPull;
          
          ctx.beginPath();
          ctx.strokeStyle = isPerfect ? '#feca57' : arrowColor;
          ctx.lineWidth = 4;
          ctx.lineCap = 'round';
          ctx.shadowBlur = 10;
          ctx.shadowColor = isPerfect ? '#feca57' : arrowGlow;
          ctx.moveTo(-state.bow.pull, 0);
          ctx.lineTo(-state.bow.pull + 70, 0);
          ctx.stroke();
          
          ctx.beginPath();
          ctx.strokeStyle = state.activePowerup === 'explosion' ? '#ff9f43' : '#ff4757';
          ctx.lineWidth = 2;
          ctx.moveTo(-state.bow.pull + 10, 0); ctx.lineTo(-state.bow.pull, -6);
          ctx.moveTo(-state.bow.pull + 10, 0); ctx.lineTo(-state.bow.pull, 6);
          ctx.stroke();

          ctx.beginPath();
          ctx.fillStyle = state.activePowerup === 'explosion' ? '#ff9f43' : (stats.equippedArrow === 'laser' ? '#ff6b6b' : '#00d2d3');
          ctx.moveTo(-state.bow.pull + 75, 0); ctx.lineTo(-state.bow.pull + 60, -6); ctx.lineTo(-state.bow.pull + 60, 6);
          ctx.fill();
          ctx.shadowBlur = 0;
        }

        ctx.beginPath();
        ctx.fillStyle = state.dashInvincibility > 0 ? '#fff' : (state.perfectChargeTimer > 0 ? '#feca57' : '#ff4757');
        ctx.shadowBlur = 10;
        ctx.shadowColor = ctx.fillStyle;
        ctx.arc(0, 0, 8, 0, Math.PI*2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI*2);
        ctx.fill();
      }
      ctx.restore();

      for (let a of state.arrows) {
        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.rotate(Math.atan2(a.vy, a.vx));
        
        if (a.isGunBullet) {
          ctx.beginPath();
          ctx.fillStyle = a.isExplosive ? '#ff9f43' : '#00d2d3';
          ctx.shadowBlur = 12; ctx.shadowColor = ctx.fillStyle;
          ctx.arc(0, 0, 6, 0, Math.PI*2);
          ctx.fill();
          
          ctx.beginPath();
          ctx.strokeStyle = ctx.fillStyle;
          ctx.lineWidth = 4;
          ctx.moveTo(-15, 0);
          ctx.lineTo(0, 0);
          ctx.stroke();
        } else {
          let arrowColor = '#dfe4ea';
          let arrowGlow = '#fff';
          if (stats.equippedArrow === 'plasma') { arrowColor = '#10ac84'; arrowGlow = '#1dd1a1'; }
          if (stats.equippedArrow === 'laser') { arrowColor = '#ee5253'; arrowGlow = '#ff6b6b'; }

          ctx.beginPath();
          ctx.strokeStyle = a.isPiercing ? 'rgba(254, 202, 87, 0.4)' : (a.isExplosive ? 'rgba(255, 159, 67, 0.3)' : arrowGlow);
          ctx.lineWidth = a.isPiercing ? 6 : 3;
          ctx.moveTo(-50, 0); ctx.lineTo(-20, 0);
          ctx.stroke();

          ctx.beginPath();
          ctx.strokeStyle = a.isPiercing ? '#feca57' : arrowColor;
          ctx.lineWidth = 4;
          ctx.lineCap = 'round';
          ctx.moveTo(-20, 0); ctx.lineTo(20, 0);
          ctx.stroke();

          ctx.beginPath();
          ctx.strokeStyle = '#ff4757';
          ctx.lineWidth = 2;
          ctx.moveTo(-10, 0); ctx.lineTo(-20, -6);
          ctx.moveTo(-10, 0); ctx.lineTo(-20, 6);
          ctx.stroke();
          
          ctx.beginPath();
          ctx.fillStyle = a.isPiercing ? '#feca57' : (a.isExplosive ? '#ff9f43' : (stats.equippedArrow === 'laser' ? '#ff6b6b' : '#00d2d3'));
          ctx.shadowBlur = 12; ctx.shadowColor = ctx.fillStyle;
          ctx.moveTo(25, 0); ctx.lineTo(10, -6); ctx.lineTo(10, 6);
          ctx.fill();
        }
        ctx.shadowBlur = 0;
        ctx.restore();
      }

      const time = performance.now();
      for (let e of state.enemies) {
        ctx.save();
        ctx.translate(e.x, e.y);
        
        if (e.type === 'boss') {
          ctx.beginPath();
          ctx.fillStyle = '#8e44ad';
          if (e.hp < e.maxHp && Math.floor(time / 80) % 2 === 0) ctx.fillStyle = '#ffffff';
          ctx.shadowBlur = 30; ctx.shadowColor = '#8e44ad';
          ctx.beginPath(); ctx.arc(0, 0, e.size/2, 0, Math.PI*2); ctx.fill();
          
          ctx.shadowBlur = 0;
          ctx.strokeStyle = '#9b59b6';
          ctx.lineWidth = 8;
          ctx.beginPath(); ctx.arc(0, 0, e.size/2 + 20, time*0.001, time*0.001 + Math.PI*1.5); ctx.stroke();
          ctx.beginPath(); ctx.arc(0, 0, e.size/2 + 40, -time*0.001, -time*0.001 + Math.PI*1.5); ctx.stroke();
          
          ctx.fillStyle = '#000';
          ctx.beginPath(); ctx.arc(-20, 0, 30, 0, Math.PI*2); ctx.fill();
          ctx.fillStyle = '#ff4757';
          ctx.beginPath(); ctx.arc(-20 + Math.sin(time*0.005)*5, 0, 10, 0, Math.PI*2); ctx.fill();

          ctx.fillStyle = 'rgba(0,0,0,0.5)';
          ctx.fillRect(-e.size/2, -e.size/2 - 40, e.size, 10);
          ctx.fillStyle = '#ff4757';
          ctx.fillRect(-e.size/2, -e.size/2 - 40, e.size * (e.hp / e.maxHp), 10);

        } else if (e.type === 'miniboss') {
          ctx.beginPath();
          ctx.fillStyle = '#ffa502';
          if (e.hp < e.maxHp && Math.floor(time / 80) % 2 === 0) ctx.fillStyle = '#ffffff';
          ctx.shadowBlur = 20; ctx.shadowColor = '#ffa502';
          ctx.moveTo(-e.size/2, 0); ctx.lineTo(0, -e.size/2); ctx.lineTo(e.size/2, 0); ctx.lineTo(0, e.size/2); ctx.fill();
          ctx.fillStyle = '#2f3542'; ctx.shadowBlur = 0;
          ctx.beginPath(); ctx.arc(-10, 0, 15, 0, Math.PI*2); ctx.fill();
        } else {
          const isTough = e.type === 'tank';
          const isFast = e.type === 'fast';
          ctx.beginPath();
          ctx.fillStyle = isTough ? '#ff7f50' : (isFast ? '#00d2d3' : '#ff4757');
          if (e.hp < e.maxHp && Math.floor(time / 80) % 2 === 0) ctx.fillStyle = '#ffffff';
          ctx.shadowBlur = 15; ctx.shadowColor = ctx.fillStyle;
          if (isFast) {
            ctx.moveTo(-e.size/2, -e.size/2); ctx.lineTo(e.size/2, 0); ctx.lineTo(-e.size/2, e.size/2); ctx.fill();
          } else if (isTough) {
            ctx.roundRect(-e.size/2, -e.size/2, e.size, e.size, 4); ctx.fill();
          } else {
            ctx.roundRect(-e.size/2, -e.size/2, e.size, e.size, 10); ctx.fill();
          }
          ctx.shadowBlur = 0; ctx.fillStyle = '#fff';
          const eyeOffset = -e.size/6;
          if (isTough) {
            ctx.fillRect(eyeOffset - 10, -10, 8, 8); ctx.fillRect(eyeOffset - 10, 2, 8, 8);
            ctx.fillStyle = '#ff4757'; ctx.fillRect(eyeOffset - 8, -8, 4, 4); ctx.fillRect(eyeOffset - 8, 4, 4, 4);
          } else if (isFast) {
            ctx.fillStyle = '#fff'; ctx.fillRect(eyeOffset - 5, -5, 10, 10);
            ctx.fillStyle = '#000'; ctx.fillRect(eyeOffset - 3, -3, 4, 6);
          } else {
            ctx.beginPath(); ctx.arc(eyeOffset, -e.size/6, e.size/8, 0, Math.PI*2); ctx.fill();
            ctx.beginPath(); ctx.arc(eyeOffset, e.size/6, e.size/8, 0, Math.PI*2); ctx.fill();
            ctx.fillStyle = '#000';
            ctx.beginPath(); ctx.arc(eyeOffset - 2, -e.size/6, e.size/16, 0, Math.PI*2); ctx.fill();
            ctx.beginPath(); ctx.arc(eyeOffset - 2, e.size/6, e.size/16, 0, Math.PI*2); ctx.fill();
          }
        }
        ctx.restore();
      }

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
      
      if (state.levelState === 'transition') {
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, state.transitionTimer / 1000)})`;
        ctx.font = '900 64px Outfit';
        ctx.textAlign = 'center';
        ctx.shadowBlur = 20;
        ctx.shadowColor = '#00d2d3';
        ctx.fillText(state.bossActive ? 'BOSS DEFEATED!' : `WAVE ${state.level} CLEAR!`, width / 2, height / 2);
        ctx.font = '700 32px Outfit';
        ctx.fillStyle = '#a4b0be';
        ctx.shadowBlur = 0;
        ctx.fillText(state.level % 5 === 4 ? `WARNING: BOSS APPROACHING` : `Prepare for Wave ${state.level + 1}`, width / 2, height / 2 + 50);
      }

      ctx.restore();
    };

    const gameLoop = (now) => {
      const dt = Math.min(now - state.lastTime, 32);
      state.lastTime = now;
      
      update(dt);
      draw();
      
      if (!state.gameOver || state.particles.length > 0 || screenShake > 0.1) {
        animationId = requestAnimationFrame(gameLoop);
      }
    };

    animationId = requestAnimationFrame(gameLoop);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('keydown', handleKeyDown);
      cancelAnimationFrame(animationId);
    };
  }, [stats, mode]);

  const getPowerupIcon = () => {
    switch(powerupUI) {
      case 'multishot': return <><Sparkles className="text-cyan-400" /> Multi-Shot Active!</>;
      case 'rapidfire': return <><Zap className="text-yellow-400" /> Rapid Fire Active!</>;
      case 'explosion': return <><Shield className="text-orange-400" /> {mode === 'gunship' ? 'Explosive Rounds!' : 'Explosive Arrows!'}</>;
      default: return null;
    }
  };

  return (
    <div className="relative w-full h-full cursor-crosshair">
      <div className="absolute top-6 left-6 flex flex-col gap-3 pointer-events-none z-10">
        <div className="flex gap-2">
          {Array.from({length: maxHp}).map((_, i) => {
            const heart = i + 1;
            return (
              <Heart 
                key={heart} 
                size={36} 
                className={`transition-all ${heart <= playerHp ? 'text-red-500 fill-red-500 drop-shadow-[0_0_10px_rgba(239,68,68,0.8)]' : 'text-gray-600'}`} 
              />
            )
          })}
        </div>
        <div className="text-5xl font-black text-white text-glow tracking-wider mt-2">
          {score}
        </div>
        <div className="text-2xl font-bold text-cyan-400 drop-shadow-md">
          WAVE {currentLevel}
        </div>
      </div>

      <div className="absolute top-6 right-6 flex flex-col items-end gap-4 z-10 pointer-events-none">
        <div className="flex items-center gap-2 text-yellow-400 font-bold bg-yellow-400/10 px-5 py-3 rounded-full shadow-[0_0_20px_rgba(250,204,21,0.2)] text-xl border border-yellow-400/20">
          <Coins size={24} />
          +{sessionCoins}
        </div>
        
        <div className={`flex items-center gap-2 px-4 py-2 rounded-full font-bold text-sm transition-all ${dashReady ? 'bg-white/10 text-white border border-white/30 shadow-[0_0_15px_rgba(255,255,255,0.2)]' : 'bg-black/40 text-gray-600 border border-white/5'}`}>
          <DashIcon size={16} className={dashReady ? 'text-cyan-400' : ''} />
          {dashReady ? 'SPACE TO DASH' : 'DASH RECHARGING'}
        </div>
        
        <div className="flex items-center gap-2 px-4 py-2 rounded-full font-bold text-sm text-gray-400 bg-black/40 border border-white/5">
          ESC TO QUIT
        </div>
      </div>

      {powerupUI && (
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-white/10 backdrop-blur-md px-6 py-3 rounded-full border border-white/20 text-white font-bold text-xl animate-bounce shadow-xl pointer-events-none">
          {getPowerupIcon()}
        </div>
      )}
      
      <canvas ref={canvasRef} className="block w-full h-full" />

      {gameOver && (
        <div className="absolute inset-0 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center z-20">
          <h2 className="text-7xl font-black text-[#ff4757] mb-6 text-glow tracking-tighter drop-shadow-2xl">GAME OVER</h2>
          <p className="text-3xl text-white mb-2 font-bold">Waves Survived: <span className="text-cyan-400">{currentLevel}</span></p>
          <p className="text-3xl text-white mb-6 font-bold">Final Score: <span className="text-[#ff4757]">{score}</span></p>
          <div className="flex items-center gap-3 text-yellow-400 font-bold text-2xl mb-12 bg-yellow-400/10 px-8 py-4 rounded-2xl border border-yellow-400/20 shadow-[0_0_30px_rgba(250,204,21,0.2)]">
            Total Earned: <Coins size={32} /> {sessionCoins}
          </div>
          <button 
            onClick={onBack}
            className="group flex items-center gap-3 px-10 py-5 bg-white/10 hover:bg-white/20 text-white rounded-2xl font-bold text-xl transition-all border border-white/10 hover:border-white/30 shadow-2xl pointer-events-auto"
          >
            <ArrowLeft className="group-hover:-translate-x-2 transition-transform" /> Return to Menu
          </button>
        </div>
      )}
    </div>
  );
}
