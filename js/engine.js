// js/engine.js

class GameEngine {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    
    // Virtual resolution
    this.width = 800;
    this.height = 450;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    
    this.active = false;
    this.gameState = 'idle'; // idle, running, boss_intro, game_over, victory
    this.world = 1;
    this.level = 1;
    
    // Level progress & data
    this.progress = 0; // 0 to 100
    this.playerHp = 3;
    this.maxHp = 3;
    this.score = 0;
    this.coinsEarned = 0;
    
    // Combat variables
    this.currentQuestion = null;
    this.streak = 0;
    this.correctAnswersCount = 0;
    this.totalQuestionsCount = 0;
    this.onComplete = null;
    
    // Game Entities
    this.player = {
      x: 100,
      y: 320,
      targetY: 320,
      vy: 0,
      isJumping: false,
      isRunning: true,
      isAttacking: false,
      attackTimer: 0,
      hitTimer: 0,
      animTime: 0
    };
    
    this.enemies = [];
    this.projectiles = [];
    this.particles = [];
    this.boss = null;
    
    // Visuals & Parallax Backgrounds
    this.bgOffset = 0;
    this.bgOffset2 = 0;
    this.actionLineIntensity = 0; // Anime speed-line effect
    this.shakeIntensity = 0; // Screen shake
    
    // Listeners for mobile/keyboard are managed in main.js, we just handle logic
    this.animationFrameId = null;
  }

  startLevel(worldNum, levelNum, onCompleteCallback) {
    this.active = true;
    this.world = parseInt(worldNum);
    this.level = parseInt(levelNum);
    this.onComplete = onCompleteCallback;
    
    // Reset level states
    this.progress = 0;
    this.playerHp = 3;
    this.maxHp = 3;
    this.score = 0;
    this.coinsEarned = 0;
    this.streak = 0;
    this.correctAnswersCount = 0;
    this.totalQuestionsCount = 0;
    this.gameState = 'running';
    
    this.enemies = [];
    this.projectiles = [];
    this.particles = [];
    this.boss = null;
    
    // Position player based on game style
    this.player.x = 100;
    this.player.isJumping = false;
    this.player.vy = 0;
    this.player.hitTimer = 0;
    this.player.isAttacking = false;
    this.player.animTime = 0;
    
    if (this.world === 2) {
      // Boat battle - player is on the boat, floating on waves
      this.player.y = 280;
      this.player.targetY = 280;
    } else if (this.world === 4) {
      // Space shooter - player is flying in the center
      this.player.y = 220;
      this.player.targetY = 220;
    } else {
      this.player.y = 320;
      this.player.targetY = 320;
    }

    // Spawn first enemy or boss
    const isBossLevel = (this.level % 25 === 0);
    if (isBossLevel) {
      this.spawnBoss();
    } else {
      this.spawnEnemy();
    }
    
    this.generateNextQuestion();
    
    // Play BGM
    if (window.gameAudio) {
      window.gameAudio.playBgm(this.world);
    }
    
    // Start loop
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
    this.gameLoop();
  }

  stop() {
    this.active = false;
    this.gameState = 'idle';
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    if (window.gameAudio) {
      window.gameAudio.stopMusicLoop();
    }
  }

  spawnEnemy() {
    let name = "Enemigo";
    let hp = 1;
    let type = 'slime';
    let size = 30;
    
    if (this.world === 1) {
      name = "Slime del Bosque";
      type = 'slime';
      size = 35;
    } else if (this.world === 2) {
      name = "Bote Pirata";
      type = 'ship';
      size = 45;
    } else if (this.world === 3) {
      name = "Ninja Sombra";
      type = 'shadow_ninja';
      size = 40;
    } else if (this.world === 4) {
      name = "Nave Alienígena";
      type = 'alien';
      size = 35;
    }
    
    this.enemies.push({
      x: 700,
      y: this.world === 4 ? 100 + Math.random() * 200 : (this.world === 2 ? 280 : 320),
      hp: hp,
      maxHp: hp,
      size: size,
      type: type,
      name: name,
      bobOffset: Math.random() * 100,
      hitTimer: 0
    });
  }

  spawnBoss() {
    this.gameState = 'boss_intro';
    let bossName = "Golem de Madera";
    let bossHp = 5;
    let type = 'golem';
    
    if (this.world === 1) {
      bossName = "Golem de Madera";
      bossHp = 5;
      type = 'golem';
    } else if (this.world === 2) {
      bossName = "Kraken Matemático";
      bossHp = 6;
      type = 'kraken';
    } else if (this.world === 3) {
      bossName = "Rey Oscuro";
      bossHp = 7;
      type = 'rey_oscuro';
    } else if (this.world === 4) {
      bossName = "El Devorador de Números";
      bossHp = 8;
      type = 'devorador';
    }
    
    this.boss = {
      x: 650,
      y: this.world === 4 ? 220 : (this.world === 2 ? 260 : 300),
      hp: bossHp,
      maxHp: bossHp,
      type: type,
      name: bossName,
      bobOffset: 0,
      attackTimer: 0,
      hitTimer: 0
    };
    
    // Announce boss intro
    setTimeout(() => {
      if (this.gameState === 'boss_intro') {
        this.gameState = 'running';
      }
    }, 2000);
  }

  generateNextQuestion() {
    this.currentQuestion = window.questionGenerator.generateQuestion(this.world, this.level);
    
    // Update main UI elements (this will be wired in main.js, we just dispatch event or call a global UI updater)
    if (window.updateQuestionUI) {
      window.updateQuestionUI(this.currentQuestion);
    }
  }

  submitAnswer(selectedAnswer) {
    if (this.gameState !== 'running') return;
    
    this.totalQuestionsCount++;
    const isCorrect = (selectedAnswer === this.currentQuestion.correctAnswer);
    
    if (isCorrect) {
      this.handleCorrectAnswer();
    } else {
      this.handleWrongAnswer();
    }
    
    window.dataManager.recordAnswer(isCorrect, this.streak);
    
    // Check game state ending
    if (this.playerHp <= 0) {
      this.triggerGameOver();
    } else {
      // Spawn new enemy if previous died (for non-boss levels, we need 3 kills to finish)
      const currentTarget = this.boss || this.enemies[0];
      if (!currentTarget) {
        if (this.progress >= 100) {
          this.triggerVictory();
        } else {
          this.spawnEnemy();
          this.generateNextQuestion();
        }
      } else {
        this.generateNextQuestion();
      }
    }
  }

  handleCorrectAnswer() {
    this.streak++;
    this.correctAnswersCount++;
    
    // Bonus coins on streak of 5
    if (this.streak > 0 && this.streak % 5 === 0) {
      this.coinsEarned += 5;
      window.dataManager.addCoins(5);
      if (window.gameAudio) window.gameAudio.playCoin();
      this.spawnTextParticles(`+5 Racha!`, this.player.x, this.player.y - 40, '#FFF59D');
    }
    
    // Player triggers attack animation
    this.player.isAttacking = true;
    this.player.attackTimer = 15;
    
    if (window.gameAudio) {
      if (this.world === 4) {
        window.gameAudio.playLaser();
      } else {
        window.gameAudio.playLaser(); // basic shooting sfx
      }
    }
    
    // Spawn projectile from Akio to target
    const target = this.boss || this.enemies[0];
    if (target) {
      const equippedWeapon = window.dataManager.state.equippedItems.arma || 'arma_default';
      const weaponData = window.shopSystem.getItem(equippedWeapon);
      const color = weaponData ? weaponData.bulletColor : '#A8E6CF';
      
      this.projectiles.push({
        x: this.player.x + 30,
        y: this.player.y - 15,
        targetX: target.x,
        targetY: this.world === 4 ? target.y : (this.world === 2 ? target.y - 20 : target.y - 30),
        speed: 15,
        color: color,
        damage: 1,
        weaponId: equippedWeapon
      });
    }
  }

  handleWrongAnswer() {
    this.streak = 0;
    this.playerHp--;
    this.player.hitTimer = 20;
    this.shakeIntensity = 12;
    
    if (window.gameAudio) {
      window.gameAudio.playWrong();
      window.gameAudio.playHit();
    }
    
    // Target attacks player
    const target = this.boss || this.enemies[0];
    if (target) {
      target.attackTimer = 20;
      
      // Spawn red hostile particle from enemy to player
      this.projectiles.push({
        x: target.x,
        y: target.y - 20,
        targetX: this.player.x,
        targetY: this.player.y - 15,
        speed: 10,
        color: '#FF8A80', // red pastel attack
        damage: 1,
        isHostile: true
      });
      
      this.spawnTextParticles("-1 Corazón!", this.player.x, this.player.y - 45, '#FF8A80');
    }
  }

  damageTarget(target, damage) {
    target.hp -= damage;
    target.hitTimer = 15;
    this.shakeIntensity = 6;
    
    // Spawn damage particles
    this.spawnSplashParticles(target.x, target.y - 20, target.color || '#F8BBD0', 15);
    
    if (target.hp <= 0) {
      // Enemy is defeated
      if (window.gameAudio) {
        window.gameAudio.playExplosion();
      }
      this.spawnSplashParticles(target.x, target.y - 20, '#FFF9A6', 30);
      
      if (target === this.boss) {
        this.boss = null;
        this.progress = 100;
        this.coinsEarned += 50;
        window.dataManager.addCoins(50);
        this.triggerVictory();
      } else {
        // Remove normal enemy
        this.enemies.shift();
        this.coinsEarned += 5;
        window.dataManager.addCoins(5);
        
        // Advance progress
        this.progress += 34; // 3 normal enemies to reach 100%
        if (this.progress >= 100) {
          this.progress = 100;
          this.triggerVictory();
        }
      }
    }
  }

  triggerVictory() {
    this.gameState = 'victory';
    
    // Calculate stars: 3 stars for no damage, 2 stars for 1 damage, 1 star for more damage
    let stars = 1;
    if (this.playerHp === 3) stars = 3;
    else if (this.playerHp === 2) stars = 2;
    
    const finalScore = this.correctAnswersCount * 100 + this.playerHp * 50;
    
    window.dataManager.completeLevel(this.level, stars, finalScore);
    
    if (window.gameAudio) {
      window.gameAudio.playLevelUp();
    }
    
    // Spawn success fireworks
    for (let i = 0; i < 5; i++) {
      setTimeout(() => {
        this.spawnSplashParticles(
          100 + Math.random() * 600,
          100 + Math.random() * 200,
          ['#A8E6CF', '#D4F1F4', '#E8D7F1', '#F3D5C0', '#FFF9A6'][Math.floor(Math.random() * 5)],
          25
        );
      }, i * 200);
    }
    
    setTimeout(() => {
      this.stop();
      if (this.onComplete) {
        this.onComplete({
          success: true,
          stars: stars,
          score: finalScore,
          coins: this.coinsEarned,
          correct: this.correctAnswersCount,
          total: this.totalQuestionsCount
        });
      }
    }, 2500);
  }

  triggerGameOver() {
    this.gameState = 'game_over';
    
    setTimeout(() => {
      this.stop();
      if (this.onComplete) {
        this.onComplete({
          success: false,
          stars: 0,
          score: 0,
          coins: 0,
          correct: this.correctAnswersCount,
          total: this.totalQuestionsCount
        });
      }
    }, 2000);
  }

  // --- Particle Systems ---

  spawnSplashParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 4;
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1,
        color: color,
        size: 3 + Math.random() * 5,
        alpha: 1,
        decay: 0.02 + Math.random() * 0.03,
        type: 'splash'
      });
    }
  }

  spawnTextParticles(text, x, y, color) {
    this.particles.push({
      x: x,
      y: y,
      vx: 0,
      vy: -1.2,
      color: color,
      text: text,
      alpha: 1,
      decay: 0.015,
      type: 'text'
    });
  }

  // --- Game Loop ---

  gameLoop() {
    if (!this.active) return;
    
    this.update();
    this.draw();
    
    this.animationFrameId = requestAnimationFrame(() => this.gameLoop());
  }

  update() {
    // Parallax background scroll speed
    if (this.gameState === 'running' && !this.enemies[0] && !this.boss) {
      // Player is running forward between encounters
      this.bgOffset -= 3;
      this.bgOffset2 -= 1.2;
    } else if (this.gameState === 'running') {
      this.bgOffset -= 0.5;
      this.bgOffset2 -= 0.2;
    } else {
      this.bgOffset -= 0.2;
      this.bgOffset2 -= 0.08;
    }
    
    // Screen shake decay
    if (this.shakeIntensity > 0) {
      this.shakeIntensity *= 0.9;
      if (this.shakeIntensity < 0.1) this.shakeIntensity = 0;
    }
    
    // Update player animation
    this.player.animTime++;
    if (this.player.hitTimer > 0) this.player.hitTimer--;
    if (this.player.isAttacking) {
      this.player.attackTimer--;
      if (this.player.attackTimer <= 0) this.player.isAttacking = false;
    }
    
    // Update Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      const dx = p.targetX - p.x;
      const dy = p.targetY - p.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      
      if (dist < p.speed) {
        // Hit target!
        if (p.isHostile) {
          // Hits player
          this.spawnSplashParticles(p.targetX, p.targetY, '#FF8A80', 10);
        } else {
          // Hits enemy
          const target = this.boss || this.enemies[0];
          if (target) {
            this.damageTarget(target, p.damage);
          }
        }
        this.projectiles.splice(i, 1);
      } else {
        p.x += (dx / dist) * p.speed;
        p.y += (dy / dist) * p.speed;
      }
    }
    
    // Update Enemies bobbing/timers
    this.enemies.forEach(e => {
      e.bobOffset += 0.05;
      if (e.hitTimer > 0) e.hitTimer--;
    });
    if (this.boss) {
      this.boss.bobOffset += 0.04;
      if (this.boss.hitTimer > 0) this.boss.hitTimer--;
    }
    
    // Update Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= p.decay;
      if (p.alpha <= 0) {
        this.particles.splice(i, 1);
      }
    }
    
    // Equipments passive: Aura particles spawning
    const equippedAura = window.dataManager.state.equippedItems.aura;
    if (equippedAura && Math.random() < 0.12) {
      const auraColor = window.shopSystem.getItem(equippedAura).color;
      this.particles.push({
        x: this.player.x + (Math.random() * 30 - 15),
        y: this.player.y - (Math.random() * 40),
        vx: (Math.random() * 0.8 - 0.4),
        vy: -(0.5 + Math.random() * 1),
        color: auraColor,
        size: 2 + Math.random() * 4,
        alpha: 1,
        decay: 0.015,
        type: 'splash'
      });
    }
  }

  // --- Rendering Canvas Methods ---

  draw() {
    this.ctx.clearRect(0, 0, this.width, this.height);
    
    this.ctx.save();
    
    // Apply screen shake
    if (this.shakeIntensity > 0) {
      const dx = (Math.random() * 2 - 1) * this.shakeIntensity;
      const dy = (Math.random() * 2 - 1) * this.shakeIntensity;
      this.ctx.translate(dx, dy);
    }
    
    // 1. Draw Background based on World
    this.drawBackground();
    
    // 2. Draw Entities
    this.drawDecorations();
    
    if (this.gameState === 'boss_intro') {
      this.drawBossIntroText();
    }
    
    this.drawPlayer();
    
    this.enemies.forEach(e => this.drawEnemy(e));
    if (this.boss) this.drawBoss();
    
    // 3. Draw Projectiles & Particles
    this.projectiles.forEach(p => this.drawProjectile(p));
    this.particles.forEach(p => this.drawParticle(p));
    
    // 4. HUD / Health bars
    this.drawHUD();
    
    this.ctx.restore();
  }

  drawBackground() {
    // Pastel skies
    let gradient = this.ctx.createLinearGradient(0, 0, 0, this.height);
    
    if (this.world === 1) {
      // World 1: Pastel Forest
      gradient.addColorStop(0, '#E0F2F1'); // very soft teal
      gradient.addColorStop(1, '#A8E6CF'); // mint green
      this.ctx.fillStyle = gradient;
      this.ctx.fillRect(0, 0, this.width, this.height);
      
      // Draw far mountains
      this.ctx.fillStyle = '#C8E6C9';
      this.drawParallaxHills(this.bgOffset2, 280, 160, 200);
      
      // Draw closer trees
      this.ctx.fillStyle = '#81C784';
      this.drawParallaxHills(this.bgOffset, 320, 100, 120);
      
      // Ground
      this.ctx.fillStyle = '#A8E6CF';
      this.ctx.fillRect(0, 350, this.width, 100);
      
      // Ground border
      this.ctx.strokeStyle = '#81C784';
      this.ctx.lineWidth = 6;
      this.ctx.beginPath();
      this.ctx.moveTo(0, 350);
      this.ctx.lineTo(this.width, 350);
      this.ctx.stroke();
      
    } else if (this.world === 2) {
      // World 2: Sea
      gradient.addColorStop(0, '#E0F7FA'); // pale cyan
      gradient.addColorStop(1, '#80DEEA'); // sky blue
      this.ctx.fillStyle = gradient;
      this.ctx.fillRect(0, 0, this.width, this.height);
      
      // Draw far clouds
      this.ctx.fillStyle = 'rgba(255,255,255,0.7)';
      this.drawParallaxClouds(this.bgOffset2);
      
      // Draw ocean waves back layer
      this.ctx.fillStyle = '#4DD0E1';
      this.drawWaves(this.bgOffset2 * 0.8, 300, 25, 12);
      
      // Draw ocean waves front layer
      this.ctx.fillStyle = '#00ACC1';
      this.drawWaves(this.bgOffset, 320, 35, 18);
      
    } else if (this.world === 3) {
      // World 3: Shadow Realm
      gradient.addColorStop(0, '#EDE7F6'); // lavender mist
      gradient.addColorStop(1, '#D1C4E9'); // soft violet
      this.ctx.fillStyle = gradient;
      this.ctx.fillRect(0, 0, this.width, this.height);
      
      // Gothic castles/gargoyles silhouettes
      this.ctx.fillStyle = '#B39DDB';
      this.drawShadowCastles(this.bgOffset2, 240);
      
      // Shadow hills
      this.ctx.fillStyle = '#9575CD';
      this.drawParallaxHills(this.bgOffset, 330, 140, 100);
      
      // Ground
      this.ctx.fillStyle = '#7E57C2';
      this.ctx.fillRect(0, 350, this.width, 100);
      this.ctx.strokeStyle = '#5E35B1';
      this.ctx.lineWidth = 6;
      this.ctx.beginPath();
      this.ctx.moveTo(0, 350);
      this.ctx.lineTo(this.width, 350);
      this.ctx.stroke();
      
    } else if (this.world === 4) {
      // World 4: Space
      gradient.addColorStop(0, '#F3D5C0'); // peach pastel
      gradient.addColorStop(1, '#CFD8DC'); // pale grey space
      this.ctx.fillStyle = gradient;
      this.ctx.fillRect(0, 0, this.width, this.height);
      
      // Draw stars and nebula dots
      this.ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      for (let i = 0; i < 40; i++) {
        const x = (Math.sin(i) * 5000 + this.bgOffset * (i % 2 === 0 ? 1 : 0.5)) % this.width;
        const y = (Math.cos(i) * 3000) % this.height;
        const starX = x < 0 ? x + this.width : x;
        const starY = y < 0 ? y + this.height : y;
        this.ctx.beginPath();
        this.ctx.arc(starX, starY, (i % 3 === 0 ? 2 : 1), 0, Math.PI * 2);
        this.ctx.fill();
      }
      
      // Space debris/planets
      this.ctx.fillStyle = '#FFF59D'; // pastel yellow planet
      this.ctx.beginPath();
      this.ctx.arc((this.bgOffset2 * 0.5 + 650) % (this.width + 200) - 100, 100, 30, 0, Math.PI*2);
      this.ctx.fill();
    }
  }

  drawParallaxHills(offset, baseHeight, hillWidth, hillHeight) {
    const totalHills = Math.ceil(this.width / hillWidth) + 2;
    const startX = offset % hillWidth;
    
    this.ctx.beginPath();
    this.ctx.moveTo(0, this.height);
    for (let i = -1; i < totalHills; i++) {
      const hX = startX + i * hillWidth;
      const hY = baseHeight - Math.sin((i + offset) * 0.1) * hillHeight * 0.15;
      
      this.ctx.quadraticCurveTo(hX - hillWidth / 2, hY - hillHeight, hX, hY);
    }
    this.ctx.lineTo(this.width, this.height);
    this.ctx.closePath();
    this.ctx.fill();
  }

  drawParallaxClouds(offset) {
    for (let i = 0; i < 5; i++) {
      const x = (offset * 0.5 + i * 220) % (this.width + 100) - 50;
      const y = 60 + Math.sin(i) * 20;
      this.ctx.beginPath();
      this.ctx.arc(x, y, 20, 0, Math.PI * 2);
      this.ctx.arc(x + 15, y - 10, 25, 0, Math.PI * 2);
      this.ctx.arc(x + 35, y, 20, 0, Math.PI * 2);
      this.ctx.closePath();
      this.ctx.fill();
    }
  }

  drawWaves(offset, yPos, waveWidth, waveHeight) {
    const startX = offset % waveWidth;
    const totalWaves = Math.ceil(this.width / waveWidth) + 2;
    
    this.ctx.beginPath();
    this.ctx.moveTo(0, this.height);
    for (let i = -1; i < totalWaves; i++) {
      const x = startX + i * waveWidth;
      const y = yPos + Math.sin((i + offset) * 0.3) * waveHeight;
      this.ctx.lineTo(x, y);
    }
    this.ctx.lineTo(this.width, this.height);
    this.ctx.closePath();
    this.ctx.fill();
  }

  drawShadowCastles(offset, yPos) {
    const spacing = 300;
    const startX = offset % spacing;
    
    for (let i = -1; i < 4; i++) {
      const cx = startX + i * spacing;
      this.ctx.fillRect(cx, yPos, 40, 200);
      this.ctx.fillRect(cx - 10, yPos + 40, 60, 10);
      // spire
      this.ctx.beginPath();
      this.ctx.moveTo(cx + 20, yPos - 30);
      this.ctx.lineTo(cx, yPos);
      this.ctx.lineTo(cx + 40, yPos);
      this.ctx.closePath();
      this.ctx.fill();
    }
  }

  drawDecorations() {
    // Add additional pastel environmental decoration like grass patches, coral reefs
    if (this.world === 1) {
      // Grass blades
      this.ctx.fillStyle = '#81C784';
      for (let i = 0; i < 8; i++) {
        const gx = (this.bgOffset + i * 180) % this.width;
        this.ctx.beginPath();
        this.ctx.moveTo(gx, 350);
        this.ctx.quadraticCurveTo(gx - 5, 335, gx - 10, 330);
        this.ctx.quadraticCurveTo(gx - 2, 340, gx + 5, 350);
        this.ctx.fill();
      }
    }
    
    if (this.world === 2) {
      // Draw Akio's player sailboat
      this.ctx.fillStyle = '#8D6E63'; // wood brown
      const boatY = this.player.y + Math.sin(this.player.animTime * 0.08) * 4;
      
      this.ctx.beginPath();
      this.ctx.moveTo(this.player.x - 30, boatY);
      this.ctx.lineTo(this.player.x + 45, boatY);
      this.ctx.lineTo(this.player.x + 35, boatY + 25);
      this.ctx.lineTo(this.player.x - 20, boatY + 25);
      this.ctx.closePath();
      this.ctx.fill();
      
      // Mast
      this.ctx.strokeStyle = '#5D4037';
      this.ctx.lineWidth = 4;
      this.ctx.beginPath();
      this.ctx.moveTo(this.player.x + 5, boatY);
      this.ctx.lineTo(this.player.x + 5, boatY - 50);
      this.ctx.stroke();
      
      // Sail (white pastel flag)
      this.ctx.fillStyle = '#F5F5F5';
      this.ctx.beginPath();
      this.ctx.moveTo(this.player.x + 7, boatY - 48);
      this.ctx.lineTo(this.player.x + 30, boatY - 33);
      this.ctx.lineTo(this.player.x + 7, boatY - 18);
      this.ctx.closePath();
      this.ctx.fill();
    }
    
    if (this.world === 4) {
      // Space Shuttle Cockpit / Rocket surrounding player
      this.ctx.fillStyle = '#FFF9A6'; // rocket yellow pastel
      const spaceY = this.player.y + Math.sin(this.player.animTime * 0.1) * 3;
      
      this.ctx.beginPath();
      this.ctx.moveTo(this.player.x - 25, spaceY - 15);
      this.ctx.lineTo(this.player.x + 20, spaceY - 5);
      this.ctx.lineTo(this.player.x + 30, spaceY); // nose cone
      this.ctx.lineTo(this.player.x + 20, spaceY + 5);
      this.ctx.lineTo(this.player.x - 25, spaceY + 15);
      this.ctx.lineTo(this.player.x - 20, spaceY);
      this.ctx.closePath();
      this.ctx.fill();
      
      // Jet fire particles
      if (Math.random() < 0.4) {
        this.particles.push({
          x: this.player.x - 25,
          y: spaceY + (Math.random() * 10 - 5),
          vx: -(2 + Math.random() * 2),
          vy: Math.random() * 0.6 - 0.3,
          color: '#FFAB91', // coral/orange pastel fire
          size: 3 + Math.random() * 4,
          alpha: 1,
          decay: 0.04,
          type: 'splash'
        });
      }
    }
  }

  // --- Dynamic Procedural Vector Stickman Drawing ---

  drawPlayer() {
    this.ctx.save();
    
    // Set line cap
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';
    
    // Flash player red when hit
    let drawColor = '#555555';
    if (this.player.hitTimer > 0 && Math.floor(this.player.hitTimer / 2) % 2 === 0) {
      drawColor = '#FF8A80';
    }
    
    this.ctx.strokeStyle = drawColor;
    this.ctx.lineWidth = 5;
    
    let px = this.player.x;
    let py = this.player.y;
    
    // Account for floating sways in water/space
    if (this.world === 2) {
      py += Math.sin(this.player.animTime * 0.08) * 4;
    } else if (this.world === 4) {
      py += Math.sin(this.player.animTime * 0.1) * 3;
    }
    
    // Retrieve equipped items
    const equip = window.dataManager.state.equippedItems;
    
    // --- 1. DRAW BACKPACK / JETPACK ---
    if (equip.mochila === 'mochila_default') {
      this.ctx.fillStyle = '#8D6E63';
      this.ctx.fillRect(px - 15, py - 32, 10, 18);
    } else if (equip.mochila === 'mochila_jetpack') {
      this.ctx.fillStyle = '#90A4AE';
      this.ctx.fillRect(px - 16, py - 35, 10, 22);
      this.ctx.fillStyle = '#FF7043';
      this.ctx.fillRect(px - 13, py - 13, 4, 6); // small fire
    }
    
    // --- 2. DRAW WINGS ---
    if (equip.alas) {
      this.drawWings(px, py, equip.alas);
    }
    
    // --- 3. STICKMAN BODY PARTS & COORDINATES ---
    // Bobbing offset when running
    const runCycle = this.player.animTime * 0.18;
    const bodyBob = this.player.isRunning && this.gameState === 'running' && this.world !== 2 && this.world !== 4 ? Math.abs(Math.sin(runCycle)) * 3 : 0;
    
    const headX = px;
    const headY = py - 35 - bodyBob;
    const neckX = px;
    const neckY = py - 23 - bodyBob;
    const hipX = px;
    const hipY = py - 10 - bodyBob;
    
    // Arms positions
    let handLeftX, handLeftY, handRightX, handRightY;
    
    if (this.player.isAttacking) {
      // Attacking stance: hold weapon pointing forward
      handRightX = px + 25;
      handRightY = py - 22;
      handLeftX = px + 15;
      handLeftY = py - 8;
    } else if (this.player.isRunning && this.world !== 2 && this.world !== 4) {
      // Running arms swinging
      handRightX = px + Math.sin(runCycle) * 12;
      handRightY = py - 20 + Math.cos(runCycle) * 4;
      handLeftX = px - Math.sin(runCycle) * 12;
      handLeftY = py - 20 - Math.cos(runCycle) * 4;
    } else {
      // Idle arms dangling
      handRightX = px + 10;
      handRightY = py - 18;
      handLeftX = px - 10;
      handLeftY = py - 18;
    }
    
    // Legs positions
    let footLeftX, footLeftY, footRightX, footRightY;
    if (this.player.isRunning && this.world !== 2 && this.world !== 4) {
      footRightX = px + Math.sin(runCycle) * 15;
      footRightY = py + Math.max(0, Math.cos(runCycle)) * 4;
      footLeftX = px - Math.sin(runCycle) * 15;
      footLeftY = py + Math.max(0, -Math.cos(runCycle)) * 4;
    } else {
      footRightX = px + 8;
      footRightY = py;
      footLeftX = px - 8;
      footLeftY = py;
    }
    
    // --- DRAW LIMBS ---
    // Right Leg
    this.ctx.beginPath();
    this.ctx.moveTo(hipX, hipY);
    this.ctx.lineTo(footRightX, footRightY);
    this.ctx.stroke();
    
    // Left Leg
    this.ctx.beginPath();
    this.ctx.moveTo(hipX, hipY);
    this.ctx.lineTo(footLeftX, footLeftY);
    this.ctx.stroke();
    
    // Torso / Ropa
    this.ctx.beginPath();
    this.ctx.moveTo(neckX, neckY);
    this.ctx.lineTo(hipX, hipY);
    this.ctx.stroke();
    
    // Dress up clothing over torso
    if (equip.ropa && equip.ropa !== 'ropa_default') {
      this.drawClothes(neckX, neckY, hipX, hipY, equip.ropa);
    }
    
    // Left Arm
    this.ctx.beginPath();
    this.ctx.moveTo(neckX, neckY - 2);
    this.ctx.lineTo(handLeftX, handLeftY);
    this.ctx.stroke();
    
    // Right Arm
    this.ctx.beginPath();
    this.ctx.moveTo(neckX, neckY - 2);
    this.ctx.lineTo(handRightX, handRightY);
    this.ctx.stroke();
    
    // Head circle
    this.ctx.fillStyle = '#FFE082'; // skin color
    this.ctx.beginPath();
    this.ctx.arc(headX, headY, 10, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.stroke();
    
    // Draw cute face
    this.ctx.fillStyle = '#333';
    this.ctx.beginPath();
    this.ctx.arc(headX + 3, headY - 2, 1.5, 0, Math.PI * 2); // eye
    this.ctx.fill();
    
    this.ctx.strokeStyle = '#333';
    this.ctx.lineWidth = 1.5;
    this.ctx.beginPath();
    this.ctx.arc(headX + 4, headY + 2, 3, 0, Math.PI, false); // happy smile
    this.ctx.stroke();
    
    // --- 4. DRAW WEAPON ---
    if (equip.arma) {
      this.drawWeapon(handRightX, handRightY, equip.arma);
    }
    
    // --- 5. DRAW HATS ---
    if (equip.sombrero) {
      this.drawHat(headX, headY, equip.sombrero);
    }
    
    // --- 6. DRAW PET ---
    if (equip.mascota) {
      this.drawPet(px, py, equip.mascota);
    }
    
    this.ctx.restore();
  }

  drawWings(px, py, id) {
    const flap = Math.sin(this.player.animTime * 0.15) * 8;
    this.ctx.save();
    
    const wingData = window.shopSystem.getItem(id);
    this.ctx.fillStyle = wingData ? wingData.color : '#FFF';
    this.ctx.strokeStyle = '#555';
    this.ctx.lineWidth = 2;
    
    const wx = px - 10;
    const wy = py - 23;
    
    if (id === 'alas_angel') {
      // Left Wing
      this.ctx.beginPath();
      this.ctx.moveTo(wx, wy);
      this.ctx.quadraticCurveTo(wx - 25, wy - 30 - flap, wx - 35, wy - 10 - flap);
      this.ctx.quadraticCurveTo(wx - 20, wy - 5, wx, wy);
      this.ctx.fill();
      this.ctx.stroke();
    } else if (id === 'alas_demonio') {
      this.ctx.fillStyle = '#4A148C';
      this.ctx.beginPath();
      this.ctx.moveTo(wx, wy);
      this.ctx.lineTo(wx - 30, wy - 20 - flap);
      this.ctx.lineTo(wx - 20, wy + 5 - flap / 2);
      this.ctx.lineTo(wx - 35, wy + 5 - flap);
      this.ctx.lineTo(wx, wy);
      this.ctx.fill();
      this.ctx.stroke();
    } else if (id === 'alas_mariposa') {
      this.ctx.fillStyle = '#F8BBD0';
      this.ctx.beginPath();
      this.ctx.moveTo(wx, wy);
      this.ctx.quadraticCurveTo(wx - 25, wy - 25 - flap, wx - 30, wy - 10 - flap);
      this.ctx.quadraticCurveTo(wx - 20, wy + 10, wx, wy);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();
    } else if (id === 'alas_dragon') {
      this.ctx.fillStyle = '#A8E6CF';
      this.ctx.beginPath();
      this.ctx.moveTo(wx, wy);
      this.ctx.lineTo(wx - 35, wy - 15 - flap);
      this.ctx.lineTo(wx - 25, wy + 10);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();
    } else if (id === 'alas_laser') {
      this.ctx.strokeStyle = '#00E5FF';
      this.ctx.lineWidth = 4;
      this.ctx.beginPath();
      this.ctx.moveTo(wx, wy);
      this.ctx.lineTo(wx - 35, wy - 18 - flap);
      this.ctx.moveTo(wx, wy + 5);
      this.ctx.lineTo(wx - 30, wy + 15 - flap / 2);
      this.ctx.stroke();
    }
    
    this.ctx.restore();
  }

  drawClothes(neckX, neckY, hipX, hipY, id) {
    this.ctx.save();
    
    const item = window.shopSystem.getItem(id);
    this.ctx.fillStyle = item ? item.color : '#888';
    
    if (id === 'ropa_escolar') {
      // Blue school vest jacket
      this.ctx.lineWidth = 8;
      this.ctx.strokeStyle = '#3A506B';
      this.ctx.beginPath();
      this.ctx.moveTo(neckX, neckY);
      this.ctx.lineTo(hipX, hipY);
      this.ctx.stroke();
      
      // Small red tie
      this.ctx.fillStyle = '#FF8A80';
      this.ctx.beginPath();
      this.ctx.moveTo(neckX, neckY + 2);
      this.ctx.lineTo(neckX - 2, neckY + 8);
      this.ctx.lineTo(neckX, neckY + 12);
      this.ctx.lineTo(neckX + 2, neckY + 8);
      this.ctx.closePath();
      this.ctx.fill();
    } else if (id === 'ropa_ninja') {
      this.ctx.lineWidth = 9;
      this.ctx.strokeStyle = '#1C1C1C';
      this.ctx.beginPath();
      this.ctx.moveTo(neckX, neckY);
      this.ctx.lineTo(hipX, hipY);
      this.ctx.stroke();
      
      // Red sash belt
      this.ctx.lineWidth = 3;
      this.ctx.strokeStyle = '#FF5252';
      this.ctx.beginPath();
      this.ctx.moveTo(hipX - 5, hipY - 2);
      this.ctx.lineTo(hipX + 5, hipY - 2);
      this.ctx.stroke();
    } else if (id === 'ropa_samurai') {
      // Thick red samurai armor plates
      this.ctx.lineWidth = 10;
      this.ctx.strokeStyle = '#D9534F';
      this.ctx.beginPath();
      this.ctx.moveTo(neckX, neckY);
      this.ctx.lineTo(hipX, hipY);
      this.ctx.stroke();
      
      // Golden lining
      this.ctx.lineWidth = 2;
      this.ctx.strokeStyle = '#FFD54F';
      this.ctx.beginPath();
      this.ctx.moveTo(neckX - 3, neckY + 5);
      this.ctx.lineTo(hipX - 3, hipY);
      this.ctx.moveTo(neckX + 3, neckY + 5);
      this.ctx.lineTo(hipX + 3, hipY);
      this.ctx.stroke();
    } else if (id === 'ropa_pirata') {
      // Red and white striped shirt / vest
      this.ctx.lineWidth = 8;
      this.ctx.strokeStyle = '#FFF';
      this.ctx.beginPath();
      this.ctx.moveTo(neckX, neckY);
      this.ctx.lineTo(hipX, hipY);
      this.ctx.stroke();
      
      this.ctx.strokeStyle = '#F0AD4E'; // orange vest
      this.ctx.lineWidth = 4;
      this.ctx.beginPath();
      this.ctx.moveTo(neckX - 3, neckY + 3);
      this.ctx.lineTo(hipX - 3, hipY - 3);
      this.ctx.moveTo(neckX + 3, neckY + 3);
      this.ctx.lineTo(hipX + 3, hipY - 3);
      this.ctx.stroke();
    } else if (id === 'ropa_astronauta') {
      this.ctx.lineWidth = 12;
      this.ctx.strokeStyle = '#EAEAEA';
      this.ctx.beginPath();
      this.ctx.moveTo(neckX, neckY);
      this.ctx.lineTo(hipX, hipY);
      this.ctx.stroke();
      
      // Blue circle badge
      this.ctx.fillStyle = '#00B0FF';
      this.ctx.beginPath();
      this.ctx.arc(neckX + 3, neckY + 8, 3, 0, Math.PI*2);
      this.ctx.fill();
    } else if (id === 'ropa_caballero') {
      this.ctx.lineWidth = 11;
      this.ctx.strokeStyle = '#CFD8DC'; // steel gray plate
      this.ctx.beginPath();
      this.ctx.moveTo(neckX, neckY);
      this.ctx.lineTo(hipX, hipY);
      this.ctx.stroke();
      
      // Blue cross coat of arms
      this.ctx.strokeStyle = '#29B6F6';
      this.ctx.lineWidth = 3;
      this.ctx.beginPath();
      this.ctx.moveTo(neckX, neckY + 4);
      this.ctx.lineTo(hipX, hipY - 2);
      this.ctx.stroke();
    }
    
    this.ctx.restore();
  }

  drawWeapon(wx, wy, id) {
    this.ctx.save();
    
    const weapon = window.shopSystem.getItem(id);
    this.ctx.fillStyle = weapon ? weapon.color : '#777';
    this.ctx.strokeStyle = '#333';
    this.ctx.lineWidth = 2;
    
    if (id === 'arma_default') {
      // Water gun
      this.ctx.fillRect(wx, wy - 4, 15, 6);
      this.ctx.fillRect(wx + 3, wy, 4, 8); // handle
      this.ctx.fillStyle = '#0288D1';
      this.ctx.fillRect(wx + 11, wy - 6, 3, 2); // cap
    } else if (id === 'arma_laser') {
      // Futuristic pink blaster
      this.ctx.fillStyle = '#FF4081';
      this.ctx.fillRect(wx, wy - 4, 20, 8);
      this.ctx.fillRect(wx + 2, wy + 2, 4, 8);
      this.ctx.fillStyle = '#00E5FF';
      this.ctx.fillRect(wx + 18, wy - 2, 4, 4); // tip
    } else if (id === 'arma_burbujas') {
      // Bubble nozzle gun
      this.ctx.fillRect(wx, wy - 5, 18, 10);
      this.ctx.fillRect(wx + 2, wy + 3, 5, 7);
      this.ctx.fillStyle = '#FFF';
      this.ctx.beginPath();
      this.ctx.arc(wx + 14, wy, 4, 0, Math.PI*2);
      this.ctx.fill();
    } else if (id === 'arma_corazones') {
      // Heart blaster
      this.ctx.fillRect(wx, wy - 5, 16, 9);
      this.ctx.fillRect(wx + 2, wy + 4, 4, 6);
      this.ctx.fillStyle = '#E91E63'; // heart shape at tip
      this.ctx.beginPath();
      this.ctx.arc(wx + 16, wy - 3, 3, 0, Math.PI*2);
      this.ctx.arc(wx + 20, wy - 3, 3, 0, Math.PI*2);
      this.ctx.moveTo(wx + 13, wy - 1);
      this.ctx.lineTo(wx + 18, wy + 6);
      this.ctx.lineTo(wx + 23, wy - 1);
      this.ctx.fill();
    } else if (id === 'arma_arco') {
      // Magic star bow
      this.ctx.strokeStyle = '#FFD54F';
      this.ctx.lineWidth = 3;
      this.ctx.beginPath();
      this.ctx.arc(wx, wy, 15, -Math.PI / 2, Math.PI / 2);
      this.ctx.stroke();
      
      // Bow string
      this.ctx.strokeStyle = '#FFF';
      this.ctx.lineWidth = 1;
      this.ctx.beginPath();
      this.ctx.moveTo(wx, wy - 15);
      this.ctx.lineTo(wx, wy + 15);
      this.ctx.stroke();
    } else if (id === 'arma_misiles') {
      // Candy rocket tube
      this.ctx.fillRect(wx - 5, wy - 6, 28, 11);
      this.ctx.fillStyle = '#FF3D00';
      this.ctx.beginPath();
      this.ctx.moveTo(wx + 23, wy - 6);
      this.ctx.lineTo(wx + 30, wy);
      this.ctx.lineTo(wx + 23, wy + 5);
      this.ctx.closePath();
      this.ctx.fill();
    }
    
    this.ctx.restore();
  }

  drawHat(hx, hy, id) {
    this.ctx.save();
    
    const hat = window.shopSystem.getItem(id);
    this.ctx.fillStyle = hat ? hat.color : '#333';
    this.ctx.strokeStyle = '#333';
    this.ctx.lineWidth = 2;
    
    if (id === 'sombrero_ninja') {
      // Red headband
      this.ctx.fillStyle = '#E91E63';
      this.ctx.fillRect(hx - 11, hy - 11, 22, 4);
      // Flowing tail on back
      const wind = Math.sin(this.player.animTime * 0.2) * 5;
      this.ctx.lineWidth = 3;
      this.ctx.strokeStyle = '#E91E63';
      this.ctx.beginPath();
      this.ctx.moveTo(hx - 10, hy - 9);
      this.ctx.quadraticCurveTo(hx - 18, hy - 11 + wind, hx - 24, hy - 6 + wind);
      this.ctx.stroke();
    } else if (id === 'sombrero_mago') {
      // Wizard hat
      this.ctx.beginPath();
      this.ctx.moveTo(hx - 15, hy - 8);
      this.ctx.lineTo(hx + 15, hy - 8);
      this.ctx.lineTo(hx, hy - 28);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();
      
      // Star ornament
      this.ctx.fillStyle = '#FFF59D';
      this.ctx.beginPath();
      this.ctx.arc(hx, hy - 28, 3, 0, Math.PI*2);
      this.ctx.fill();
    } else if (id === 'sombrero_pirata') {
      // Pirate tricorn hat
      this.ctx.beginPath();
      this.ctx.moveTo(hx - 16, hy - 8);
      this.ctx.quadraticCurveTo(hx, hy - 20, hx + 16, hy - 8);
      this.ctx.lineTo(hx + 10, hy - 16);
      this.ctx.lineTo(hx - 10, hy - 16);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();
      
      // Skull circle
      this.ctx.fillStyle = '#FFF';
      this.ctx.beginPath();
      this.ctx.arc(hx, hy - 12, 3, 0, Math.PI*2);
      this.ctx.fill();
    } else if (id === 'sombrero_samurai') {
      // Samurai kabuto
      this.ctx.beginPath();
      this.ctx.arc(hx, hy - 8, 12, Math.PI, 0, false);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();
      
      // Crescent golden horns
      this.ctx.strokeStyle = '#FFD54F';
      this.ctx.lineWidth = 3;
      this.ctx.beginPath();
      this.ctx.moveTo(hx, hy - 15);
      this.ctx.quadraticCurveTo(hx - 12, hy - 25, hx - 14, hy - 20);
      this.ctx.moveTo(hx, hy - 15);
      this.ctx.quadraticCurveTo(hx + 12, hy - 25, hx + 14, hy - 20);
      this.ctx.stroke();
    } else if (id === 'sombrero_caballero') {
      // Knight helmet top
      this.ctx.beginPath();
      this.ctx.arc(hx, hy - 7, 12, Math.PI, 0);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();
      
      // visors slots
      this.ctx.fillStyle = '#222';
      this.ctx.fillRect(hx - 4, hy - 11, 10, 3);
      
      // Plume feather
      this.ctx.fillStyle = '#FF4081';
      this.ctx.beginPath();
      this.ctx.moveTo(hx - 4, hy - 18);
      this.ctx.quadraticCurveTo(hx - 15, hy - 28, hx - 22, hy - 24);
      this.ctx.closePath();
      this.ctx.fill();
    } else if (id === 'sombrero_astronauta') {
      // Transparent bubble dome
      this.ctx.strokeStyle = '#80DEEA';
      this.ctx.lineWidth = 2;
      this.ctx.fillStyle = 'rgba(128, 222, 234, 0.25)';
      this.ctx.beginPath();
      this.ctx.arc(hx, hy - 4, 15, 0, Math.PI*2);
      this.ctx.fill();
      this.ctx.stroke();
    } else if (id === 'sombrero_corona') {
      // King gold crown
      this.ctx.fillStyle = '#FFD54F';
      this.ctx.beginPath();
      this.ctx.moveTo(hx - 12, hy - 8);
      this.ctx.lineTo(hx - 12, hy - 18);
      this.ctx.lineTo(hx - 6, hy - 13);
      this.ctx.lineTo(hx, hy - 21);
      this.ctx.lineTo(hx + 6, hy - 13);
      this.ctx.lineTo(hx + 12, hy - 18);
      this.ctx.lineTo(hx + 12, hy - 8);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();
      
      // gems dots
      this.ctx.fillStyle = '#00E5FF';
      this.ctx.beginPath();
      this.ctx.arc(hx, hy - 12, 1.5, 0, Math.PI*2);
      this.ctx.fill();
    }
    
    this.ctx.restore();
  }

  drawPet(px, py, id) {
    this.ctx.save();
    
    const pet = window.shopSystem.getItem(id);
    this.ctx.fillStyle = pet ? pet.color : '#FFF';
    this.ctx.strokeStyle = '#555';
    this.ctx.lineWidth = 1.5;
    
    // Float coordinates
    const bob = Math.sin(this.player.animTime * 0.08) * 5;
    const petX = px - 35;
    const petY = py - 40 + bob;
    
    if (id === 'mascota_slime') {
      // Squishy slime shape
      this.ctx.beginPath();
      this.ctx.moveTo(petX - 10, petY + 8);
      this.ctx.quadraticCurveTo(petX - 12, petY - 5, petX, petY - 8);
      this.ctx.quadraticCurveTo(petX + 12, petY - 5, petX + 10, petY + 8);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();
      
      // Tiny face
      this.ctx.fillStyle = '#333';
      this.ctx.beginPath();
      this.ctx.arc(petX - 3, petY, 1, 0, Math.PI*2);
      this.ctx.arc(petX + 3, petY, 1, 0, Math.PI*2);
      this.ctx.fill();
    } else if (id === 'mascota_gato') {
      // Round head
      this.ctx.beginPath();
      this.ctx.arc(petX, petY, 8, 0, Math.PI*2);
      this.ctx.fill();
      this.ctx.stroke();
      
      // Ears
      this.ctx.beginPath();
      this.ctx.moveTo(petX - 7, petY - 5);
      this.ctx.lineTo(petX - 10, petY - 12);
      this.ctx.lineTo(petX - 2, petY - 7);
      this.ctx.moveTo(petX + 7, petY - 5);
      this.ctx.lineTo(petX + 10, petY - 12);
      this.ctx.lineTo(petX + 2, petY - 7);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();
      
      // Tiny wings flapping
      const wflap = Math.sin(this.player.animTime * 0.25) * 4;
      this.ctx.fillStyle = '#FFF';
      this.ctx.beginPath();
      this.ctx.moveTo(petX - 8, petY);
      this.ctx.quadraticCurveTo(petX - 15, petY - 10 - wflap, petX - 16, petY - 2 - wflap);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();
    } else if (id === 'mascota_robot') {
      // Mechanical orb
      this.ctx.beginPath();
      this.ctx.arc(petX, petY, 9, 0, Math.PI*2);
      this.ctx.fill();
      this.ctx.stroke();
      
      // Blue eye lens
      this.ctx.fillStyle = '#00E5FF';
      this.ctx.beginPath();
      this.ctx.arc(petX, petY, 4, 0, Math.PI*2);
      this.ctx.fill();
      this.ctx.stroke();
      
      // Small antenna
      this.ctx.strokeStyle = '#555';
      this.ctx.beginPath();
      this.ctx.moveTo(petX, petY - 9);
      this.ctx.lineTo(petX, petY - 14);
      this.ctx.stroke();
    } else if (id === 'mascota_dragon') {
      // Cute dragon head
      this.ctx.beginPath();
      this.ctx.moveTo(petX - 10, petY + 5);
      this.ctx.lineTo(petX - 8, petY - 5);
      this.ctx.quadraticCurveTo(petX, petY - 9, petX + 8, petY - 5);
      this.ctx.lineTo(petX + 10, petY + 5);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();
      
      // Horns
      this.ctx.fillStyle = '#FFF59D'; // golden horns
      this.ctx.beginPath();
      this.ctx.moveTo(petX - 4, petY - 8);
      this.ctx.lineTo(petX - 7, petY - 14);
      this.ctx.lineTo(petX - 1, petY - 8);
      this.ctx.moveTo(petX + 4, petY - 8);
      this.ctx.lineTo(petX + 7, petY - 14);
      this.ctx.lineTo(petX + 1, petY - 8);
      this.ctx.fill();
    }
    
    this.ctx.restore();
  }

  // --- Enemies & Boss Drawing ---

  drawEnemy(e) {
    this.ctx.save();
    
    // Hit flash red
    let fill = e.color || '#B2DFDB';
    let stroke = '#004D40';
    if (e.hitTimer > 0 && Math.floor(e.hitTimer / 2) % 2 === 0) {
      fill = '#FF8A80';
      stroke = '#B71C1C';
    }
    
    this.ctx.fillStyle = fill;
    this.ctx.strokeStyle = stroke;
    this.ctx.lineWidth = 3;
    
    const bob = Math.sin(e.bobOffset + this.player.animTime * 0.15) * 6;
    const ey = e.y + bob;
    
    if (e.type === 'slime') {
      // Draw cute slime
      this.ctx.beginPath();
      this.ctx.moveTo(e.x - e.size, ey);
      this.ctx.quadraticCurveTo(e.x - e.size * 1.2, ey - e.size, e.x, ey - e.size * 0.9);
      this.ctx.quadraticCurveTo(e.x + e.size * 1.2, ey - e.size, e.x + e.size, ey);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();
      
      // Angry anime eyes
      this.ctx.fillStyle = '#333';
      this.ctx.beginPath();
      this.ctx.arc(e.x - 7, ey - 15, 2, 0, Math.PI*2);
      this.ctx.arc(e.x + 7, ey - 15, 2, 0, Math.PI*2);
      this.ctx.fill();
      
      this.ctx.strokeStyle = '#333';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.moveTo(e.x - 11, ey - 20);
      this.ctx.lineTo(e.x - 4, ey - 18);
      this.ctx.moveTo(e.x + 11, ey - 20);
      this.ctx.lineTo(e.x + 4, ey - 18);
      this.ctx.stroke();
      
    } else if (e.type === 'ship') {
      // Enemy wooden ship
      this.ctx.fillStyle = '#A1887F';
      this.ctx.beginPath();
      this.ctx.moveTo(e.x + 45, ey - 10);
      this.ctx.lineTo(e.x - 35, ey - 10);
      this.ctx.lineTo(e.x - 25, ey + 15);
      this.ctx.lineTo(e.x + 30, ey + 15);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();
      
      // Black sails
      this.ctx.fillStyle = '#37474F';
      this.ctx.beginPath();
      this.ctx.moveTo(e.x - 5, ey - 12);
      this.ctx.lineTo(e.x - 5, ey - 45);
      this.ctx.lineTo(e.x - 30, ey - 30);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();
      
    } else if (e.type === 'shadow_ninja') {
      // Dark shadow stickman
      this.ctx.strokeStyle = '#212121';
      this.ctx.lineWidth = 5;
      
      // Torso
      this.ctx.beginPath();
      this.ctx.moveTo(e.x, ey - 25);
      this.ctx.lineTo(e.x, ey - 8);
      this.ctx.stroke();
      
      // head
      this.ctx.fillStyle = '#424242';
      this.ctx.beginPath();
      this.ctx.arc(e.x, ey - 35, 9, 0, Math.PI*2);
      this.ctx.fill();
      this.ctx.stroke();
      
      // Glowing red eyes
      this.ctx.fillStyle = '#FF1744';
      this.ctx.beginPath();
      this.ctx.arc(e.x - 3, ey - 36, 1.5, 0, Math.PI*2);
      this.ctx.arc(e.x + 3, ey - 36, 1.5, 0, Math.PI*2);
      this.ctx.fill();
      
      // Arms pointing forward aggressively
      this.ctx.beginPath();
      this.ctx.moveTo(e.x, ey - 22);
      this.ctx.lineTo(e.x - 18, ey - 18);
      this.ctx.stroke();
      
      // legs
      this.ctx.beginPath();
      this.ctx.moveTo(e.x, ey - 8);
      this.ctx.lineTo(e.x - 8, ey);
      this.ctx.moveTo(e.x, ey - 8);
      this.ctx.lineTo(e.x + 8, ey);
      this.ctx.stroke();
      
    } else if (e.type === 'alien') {
      // UFO flying saucer
      this.ctx.fillStyle = '#ECEFF1';
      this.ctx.beginPath();
      this.ctx.ellipse(e.x, ey, e.size, e.size * 0.4, 0, 0, Math.PI*2);
      this.ctx.fill();
      this.ctx.stroke();
      
      // Glass dome
      this.ctx.fillStyle = 'rgba(128, 222, 234, 0.4)';
      this.ctx.beginPath();
      this.ctx.arc(e.x, ey - 3, 14, Math.PI, 0);
      this.ctx.fill();
      this.ctx.stroke();
      
      // Neon green light dots
      this.ctx.fillStyle = '#00E676';
      this.ctx.beginPath();
      this.ctx.arc(e.x - 15, ey, 2.5, 0, Math.PI*2);
      this.ctx.arc(e.x, ey + 3, 2.5, 0, Math.PI*2);
      this.ctx.arc(e.x + 15, ey, 2.5, 0, Math.PI*2);
      this.ctx.fill();
    }
    
    this.ctx.restore();
  }

  drawBoss() {
    this.ctx.save();
    
    let fill = '#8D6E63';
    let stroke = '#3E2723';
    
    if (this.boss.hitTimer > 0 && Math.floor(this.boss.hitTimer / 2) % 2 === 0) {
      fill = '#FF8A80';
      stroke = '#B71C1C';
    }
    
    this.ctx.fillStyle = fill;
    this.ctx.strokeStyle = stroke;
    this.ctx.lineWidth = 4;
    
    const bob = Math.sin(this.boss.bobOffset + this.player.animTime * 0.08) * 8;
    const by = this.boss.y + bob;
    
    if (this.boss.type === 'golem') {
      // Golem de Madera
      // Draw rectangular brick sections
      this.ctx.fillStyle = '#8D6E63';
      // Torso
      this.ctx.fillRect(this.boss.x - 35, by - 50, 70, 60);
      this.ctx.strokeRect(this.boss.x - 35, by - 50, 70, 60);
      
      // Head
      this.ctx.fillStyle = '#A1887F';
      this.ctx.fillRect(this.boss.x - 20, by - 80, 40, 30);
      this.ctx.strokeRect(this.boss.x - 20, by - 80, 40, 30);
      
      // Glowing green moss shoulders
      this.ctx.fillStyle = '#C8E6C9';
      this.ctx.beginPath();
      this.ctx.arc(this.boss.x - 38, by - 48, 12, 0, Math.PI*2);
      this.ctx.arc(this.boss.x + 38, by - 48, 12, 0, Math.PI*2);
      this.ctx.fill();
      this.ctx.stroke();
      
      // Angry glowing eyes
      this.ctx.fillStyle = '#00E676';
      this.ctx.fillRect(this.boss.x - 12, by - 70, 6, 6);
      this.ctx.fillRect(this.boss.x + 6, by - 70, 6, 6);
      
    } else if (this.boss.type === 'kraken') {
      // Kraken Matemático
      this.ctx.fillStyle = '#FF8A80';
      this.ctx.strokeStyle = '#C62828';
      
      // Giant head rising from bottom
      this.ctx.beginPath();
      this.ctx.ellipse(this.boss.x, by + 30, 45, 60, 0, 0, Math.PI*2);
      this.ctx.fill();
      this.ctx.stroke();
      
      // Big yellow eyes with black slit pupils
      this.ctx.fillStyle = '#FFF59D';
      this.ctx.beginPath();
      this.ctx.arc(this.boss.x - 16, by + 10, 10, 0, Math.PI*2);
      this.ctx.arc(this.boss.x + 16, by + 10, 10, 0, Math.PI*2);
      this.ctx.fill();
      this.ctx.stroke();
      
      this.ctx.fillStyle = '#333';
      this.ctx.fillRect(this.boss.x - 18, by + 5, 4, 10);
      this.ctx.fillRect(this.boss.x + 14, by + 5, 4, 10);
      
      // Multiple tentacles waving
      this.ctx.fillStyle = '#FF8A80';
      for (let i = 0; i < 4; i++) {
        const tang = this.player.animTime * 0.1 + i * 1.5;
        const tx = this.boss.x - 50 + i * 35;
        const ty = by + 40;
        
        this.ctx.beginPath();
        this.ctx.moveTo(tx, ty);
        this.ctx.quadraticCurveTo(tx + Math.sin(tang) * 15, ty - 40, tx + Math.sin(tang) * 25, ty - 70);
        this.ctx.lineTo(tx + 8 + Math.sin(tang) * 25, ty - 70);
        this.ctx.quadraticCurveTo(tx + 8 + Math.sin(tang) * 15, ty - 40, tx + 12, ty);
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.stroke();
      }
      
    } else if (this.boss.type === 'rey_oscuro') {
      // Rey Oscuro
      this.ctx.fillStyle = '#37474F';
      this.ctx.strokeStyle = '#E8D7F1';
      
      // Body cape
      this.ctx.beginPath();
      this.ctx.moveTo(this.boss.x - 30, by + 10);
      this.ctx.lineTo(this.boss.x, by - 65);
      this.ctx.lineTo(this.boss.x + 30, by + 10);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();
      
      // Head and crown
      this.ctx.fillStyle = '#212121';
      this.ctx.beginPath();
      this.ctx.arc(this.boss.x, by - 55, 14, 0, Math.PI*2);
      this.ctx.fill();
      this.ctx.stroke();
      
      this.ctx.fillStyle = '#FFD54F'; // Golden crown
      this.ctx.beginPath();
      this.ctx.moveTo(this.boss.x - 14, by - 65);
      this.ctx.lineTo(this.boss.x - 14, by - 75);
      this.ctx.lineTo(this.boss.x - 7, by - 70);
      this.ctx.lineTo(this.boss.x, by - 79);
      this.ctx.lineTo(this.boss.x + 7, by - 70);
      this.ctx.lineTo(this.boss.x + 14, by - 75);
      this.ctx.lineTo(this.boss.x + 14, by - 65);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();
      
      // Glowing purple eyes
      this.ctx.fillStyle = '#E040FB';
      this.ctx.beginPath();
      this.ctx.arc(this.boss.x - 4, by - 56, 2, 0, Math.PI*2);
      this.ctx.arc(this.boss.x + 4, by - 56, 2, 0, Math.PI*2);
      this.ctx.fill();
      
    } else if (this.boss.type === 'devorador') {
      // El Devorador de Números
      // Giant energy cloud
      this.ctx.fillStyle = 'rgba(49, 27, 146, 0.85)';
      this.ctx.strokeStyle = '#B388FF';
      
      this.ctx.beginPath();
      // Draw bumpy cloud outline
      this.ctx.arc(this.boss.x, by - 20, 25, 0, Math.PI*2);
      this.ctx.arc(this.boss.x - 30, by, 30, 0, Math.PI*2);
      this.ctx.arc(this.boss.x + 30, by, 30, 0, Math.PI*2);
      this.ctx.arc(this.boss.x - 20, by + 25, 25, 0, Math.PI*2);
      this.ctx.arc(this.boss.x + 20, by + 25, 25, 0, Math.PI*2);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();
      
      // Giant glowing red eye
      this.ctx.fillStyle = '#FF1744';
      this.ctx.beginPath();
      this.ctx.arc(this.boss.x, by, 10, 0, Math.PI*2);
      this.ctx.fill();
      
      // Inner yellow iris
      this.ctx.fillStyle = '#FFF59D';
      this.ctx.beginPath();
      this.ctx.arc(this.boss.x, by, 4, 0, Math.PI*2);
      this.ctx.fill();
      
      // Numbers orbiting in rings
      const angle = this.player.animTime * 0.05;
      this.ctx.fillStyle = '#B388FF';
      this.ctx.font = "bold 14px monospace";
      
      const numList = ["7x8", "9", "42", "5", "100", "3x3"];
      numList.forEach((n, index) => {
        const radius = 60 + Math.sin(angle + index) * 10;
        const nx = this.boss.x + Math.cos(angle + index * (Math.PI / 3)) * radius;
        const ny = by + Math.sin(angle + index * (Math.PI / 3)) * radius;
        this.ctx.fillText(n, nx - 12, ny + 4);
      });
    }
    
    this.ctx.restore();
  }

  // --- Projectiles & Particles Drawing ---

  drawProjectile(p) {
    this.ctx.save();
    
    this.ctx.fillStyle = p.color || '#FFF';
    this.ctx.shadowBlur = 10;
    this.ctx.shadowColor = p.color || '#FFF';
    
    if (p.isHostile) {
      // Enemy projectile - red pastel spark
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, 6, 0, Math.PI*2);
      this.ctx.fill();
    } else {
      // Akio's weapon-specific projectile
      const weaponId = p.weaponId || 'arma_default';
      
      if (weaponId === 'arma_default') {
        // Water drops
        this.ctx.fillStyle = '#4FC3F7';
        this.ctx.beginPath();
        this.ctx.ellipse(p.x, p.y, 8, 4, 0, 0, Math.PI*2);
        this.ctx.fill();
      } else if (weaponId === 'arma_laser') {
        // Pink laser bar
        this.ctx.strokeStyle = '#FF4081';
        this.ctx.lineWidth = 4;
        this.ctx.beginPath();
        this.ctx.moveTo(p.x - 15, p.y);
        this.ctx.lineTo(p.x, p.y);
        this.ctx.stroke();
      } else if (weaponId === 'arma_burbujas') {
        // Bubbles
        this.ctx.strokeStyle = '#81C784';
        this.ctx.fillStyle = 'rgba(255,255,255,0.4)';
        this.ctx.lineWidth = 1.5;
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, 7, 0, Math.PI*2);
        this.ctx.fill();
        this.ctx.stroke();
      } else if (weaponId === 'arma_corazones') {
        // Hearts
        this.ctx.fillStyle = '#E91E63';
        this.ctx.beginPath();
        this.ctx.arc(p.x - 3, p.y - 3, 3, 0, Math.PI*2);
        this.ctx.arc(p.x + 3, p.y - 3, 3, 0, Math.PI*2);
        this.ctx.moveTo(p.x - 6, p.y - 1);
        this.ctx.lineTo(p.x, p.y + 6);
        this.ctx.lineTo(p.x + 6, p.y - 1);
        this.ctx.closePath();
        this.ctx.fill();
      } else if (weaponId === 'arma_arco') {
        // Glowing star
        this.ctx.fillStyle = '#FFD54F';
        this.ctx.beginPath();
        for (let i = 0; i < 5; i++) {
          const angle = (i * Math.PI * 2) / 5 - Math.PI / 2;
          this.ctx.lineTo(p.x + Math.cos(angle) * 8, p.y + Math.sin(angle) * 8);
          const angle2 = angle + Math.PI / 5;
          this.ctx.lineTo(p.x + Math.cos(angle2) * 3, p.y + Math.sin(angle2) * 3);
        }
        this.ctx.closePath();
        this.ctx.fill();
      } else if (weaponId === 'arma_misiles') {
        // Rocket missile
        this.ctx.fillStyle = '#FF7043';
        this.ctx.fillRect(p.x - 10, p.y - 4, 15, 8);
        this.ctx.fillStyle = '#FF3D00';
        this.ctx.beginPath();
        this.ctx.moveTo(p.x + 5, p.y - 4);
        this.ctx.lineTo(p.x + 12, p.y);
        this.ctx.lineTo(p.x + 5, p.y + 4);
        this.ctx.closePath();
        this.ctx.fill();
      }
    }
    
    this.ctx.restore();
  }

  drawParticle(p) {
    this.ctx.save();
    this.ctx.globalAlpha = p.alpha;
    
    if (p.type === 'text') {
      this.ctx.fillStyle = p.color;
      this.ctx.font = "bold 15px Fredoka, Outfit, sans-serif";
      this.ctx.fillText(p.text, p.x - this.ctx.measureText(p.text).width / 2, p.y);
    } else {
      this.ctx.fillStyle = p.color;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.size, 0, Math.PI*2);
      this.ctx.fill();
    }
    
    this.ctx.restore();
  }

  // --- HUD Elements ---

  drawHUD() {
    this.ctx.save();
    
    // Draw Level Progress Bar
    const barWidth = 300;
    const barHeight = 12;
    const barX = this.width / 2 - barWidth / 2;
    const barY = 22;
    
    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    this.ctx.roundedRect(barX, barY, barWidth, barHeight, 6, 6, "F");
    
    this.ctx.fillStyle = '#A8E6CF'; // Mint green fill
    const progressFill = (this.progress / 100) * barWidth;
    if (progressFill > 0) {
      this.ctx.roundedRect(barX, barY, progressFill, barHeight, 6, 6, "F");
    }
    
    // Border
    this.ctx.strokeStyle = '#555';
    this.ctx.lineWidth = 2.5;
    this.ctx.roundedRect(barX, barY, barWidth, barHeight, 6, 6, "S");
    
    // Progress Label
    this.ctx.fillStyle = '#333';
    this.ctx.font = "bold 10px Outfit, sans-serif";
    const progText = `PROGRESO: ${Math.round(this.progress)}%`;
    this.ctx.fillText(progText, this.width / 2 - this.ctx.measureText(progText).width / 2, barY + 9);
    
    // Draw Health Hearts on the top left
    this.ctx.fillStyle = '#FF8A80';
    this.ctx.strokeStyle = '#333';
    this.ctx.lineWidth = 2;
    for (let i = 0; i < this.maxHp; i++) {
      const hx = 30 + i * 28;
      const hy = 25;
      
      // Draw red filled or white empty heart
      if (i < this.playerHp) {
        this.ctx.fillStyle = '#FF8A80'; // full heart
      } else {
        this.ctx.fillStyle = '#ECEFF1'; // empty heart
      }
      
      this.drawHeartShape(hx, hy, 9);
    }
    
    // Draw Coins Count on top right
    this.ctx.fillStyle = '#FFF59D'; // gold pastel
    this.ctx.beginPath();
    this.ctx.arc(710, 25, 9, 0, Math.PI*2);
    this.ctx.fill();
    this.ctx.stroke();
    
    this.ctx.fillStyle = '#333';
    this.ctx.font = "bold 15px Orbitron, Fredoka, sans-serif";
    this.ctx.fillText(`${this.coinsEarned} M`, 728, 30);
    
    // Draw World & Level title
    this.ctx.font = "bold 13px Fredoka, Outfit, sans-serif";
    this.ctx.fillStyle = '#555';
    this.ctx.fillText(`Mundo ${this.world} - Nivel ${this.level}`, 30, 60);
    
    this.ctx.restore();
  }

  drawHeartShape(x, y, size) {
    this.ctx.beginPath();
    this.ctx.arc(x - size/2, y - size/4, size/2, Math.PI, 0, false);
    this.ctx.arc(x + size/2, y - size/4, size/2, Math.PI, 0, false);
    this.ctx.lineTo(x, y + size);
    this.ctx.closePath();
    this.ctx.fill();
    this.ctx.stroke();
  }

  drawBossIntroText() {
    this.ctx.save();
    
    this.ctx.fillStyle = 'rgba(255, 138, 128, 0.15)';
    this.ctx.fillRect(0, 150, this.width, 100);
    
    this.ctx.fillStyle = '#FF8A80';
    this.ctx.font = "bold 28px Orbitron, Fredoka, sans-serif";
    const text1 = "¡¡ALERTA DE JEFE!!";
    this.ctx.fillText(text1, this.width / 2 - this.ctx.measureText(text1).width / 2, 195);
    
    this.ctx.fillStyle = '#333';
    this.ctx.font = "16px Fredoka, sans-serif";
    const text2 = `Preparate para luchar contra: ${this.boss.name}`;
    this.ctx.fillText(text2, this.width / 2 - this.ctx.measureText(text2).width / 2, 230);
    
    this.ctx.restore();
  }
}

// Canvas roundedRect polyfill helper
CanvasRenderingContext2D.prototype.roundedRect = function(x, y, width, height, radiusX, radiusY, mode) {
  this.beginPath();
  this.moveTo(x + radiusX, y);
  this.lineTo(x + width - radiusX, y);
  this.quadraticCurveTo(x + width, y, x + width, y + radiusY);
  this.lineTo(x + width, y + height - radiusY);
  this.quadraticCurveTo(x + width, y + height, x + width - radiusX, y + height);
  this.lineTo(x + radiusX, y + height - radiusX);
  this.quadraticCurveTo(x, y + height, x, y + height - radiusY);
  this.lineTo(x, y + radiusY);
  this.quadraticCurveTo(x, y, x + radiusX, y);
  this.closePath();
  if (mode === "F" || mode === "fill") {
    this.fill();
  } else if (mode === "S" || mode === "stroke") {
    this.stroke();
  }
};

window.GameEngine = GameEngine;
