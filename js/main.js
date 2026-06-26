// js/main.js

class GameApp {
  constructor() {
    this.engine = null;
    this.activeScreen = 'screen-menu';
    
    // Shop preview loop variable
    this.shopPreviewActive = false;
    this.shopPreviewFrameId = null;
    this.shopPreviewTime = 0;
    
    // Active Level mapping
    this.activeWorldNum = 1;
    this.activeLevelNum = 1;
  }

  init() {
    // 1. Instantiate the Canvas Game Engine
    this.engine = new GameEngine('game-canvas');
    
    // 2. Setup visual elements & event listeners
    this.setupViewRouting();
    this.setupSettingsEvents();
    this.setupMapScreen();
    this.setupShopScreen();
    this.setupParentsScreen();
    this.setupDailyReward();
    this.setupAchievementsScreen();
    this.setupStoryOverlayEvents();
    this.setupResultModalEvents();
    this.setupAudioAutostart();
    
    // 3. Override Data Manager to trigger Toast notifications on achievements
    this.overrideAchievementSystem();
    
    // 4. Update initial coins displays
    this.updateCoinsDisplays();
  }

  showScreen(screenId) {
    // Hide all screens and remove active state
    const screens = document.querySelectorAll('.screen');
    screens.forEach(s => {
      s.classList.add('hidden');
      s.classList.remove('active');
    });
    
    // Show target screen
    const target = document.getElementById(screenId);
    if (target) {
      target.classList.remove('hidden');
      target.classList.add('active');
    }
    
    this.activeScreen = screenId;
    
    // Handle screen-specific loop initializations
    if (screenId === 'screen-shop') {
      this.startShopPreviewLoop();
    } else {
      this.stopShopPreviewLoop();
    }
    
    if (screenId === 'screen-menu') {
      this.updateCoinsDisplays();
      if (window.gameAudio) {
        window.gameAudio.stopMusicLoop();
      }
    }
  }

  updateCoinsDisplays() {
    const coins = window.dataManager.state.coins;
    const ids = ['menu-coins-count', 'map-coins-count', 'shop-coins-count'];
    ids.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = coins;
    });
  }

  // --- 1. VIEW ROUTING ---
  setupViewRouting() {
    document.getElementById('btn-play').addEventListener('click', () => {
      this.renderLevelMap();
      this.showScreen('screen-map');
    });
    
    document.getElementById('btn-shop').addEventListener('click', () => {
      this.showScreen('screen-shop');
    });
    
    document.getElementById('btn-parents').addEventListener('click', () => {
      this.showScreen('screen-parents');
    });
    
    document.getElementById('btn-achievements').addEventListener('click', () => {
      this.renderAchievementsList();
      this.showScreen('screen-achievements');
    });

    document.getElementById('btn-settings').addEventListener('click', () => {
      document.getElementById('modal-settings').classList.remove('hidden');
    });
    
    // Back buttons
    document.getElementById('btn-map-back').addEventListener('click', () => this.showScreen('screen-menu'));
    document.getElementById('btn-shop-back').addEventListener('click', () => this.showScreen('screen-menu'));
    document.getElementById('btn-parents-back').addEventListener('click', () => this.showScreen('screen-menu'));
    document.getElementById('btn-achievements-back').addEventListener('click', () => this.showScreen('screen-menu'));
  }

  // --- 2. AUDIO & SETTINGS MODAL ---
  setupSettingsEvents() {
    const checkMusic = document.getElementById('check-music');
    const sliderMusic = document.getElementById('slider-music');
    const checkSfx = document.getElementById('check-sfx');
    const sliderSfx = document.getElementById('slider-sfx');
    
    // Initialize slider values from loaded data
    const settings = window.dataManager.state.settings;
    checkMusic.checked = settings.musicEnabled;
    sliderMusic.value = settings.musicVolume;
    checkSfx.checked = settings.sfxEnabled;
    sliderSfx.value = settings.sfxVolume;
    
    // Event listeners
    checkMusic.addEventListener('change', (e) => {
      window.dataManager.state.settings.musicEnabled = e.target.checked;
      window.dataManager.saveState();
      window.gameAudio.toggleMusic(e.target.checked);
    });
    
    sliderMusic.addEventListener('input', (e) => {
      const vol = parseFloat(e.target.value);
      window.dataManager.state.settings.musicVolume = vol;
      window.dataManager.saveState();
      window.gameAudio.setMusicVolume(vol);
    });
    
    checkSfx.addEventListener('change', (e) => {
      window.dataManager.state.settings.sfxEnabled = e.target.checked;
      window.dataManager.saveState();
      window.gameAudio.toggleSfx(e.target.checked);
    });
    
    sliderSfx.addEventListener('input', (e) => {
      const vol = parseFloat(e.target.value);
      window.dataManager.state.settings.sfxVolume = vol;
      window.dataManager.saveState();
      window.gameAudio.setSfxVolume(vol);
    });

    document.getElementById('btn-settings-close').addEventListener('click', () => {
      document.getElementById('modal-settings').classList.add('hidden');
    });

    // Fullscreen support
    document.getElementById('btn-fullscreen').addEventListener('click', () => {
      const docEl = document.documentElement;
      if (!document.fullscreenElement) {
        docEl.requestFullscreen().catch(err => {
          console.error("Fullscreen error:", err);
        });
      } else {
        document.exitFullscreen();
      }
    });

    // Clear Progress
    document.getElementById('btn-clear-data').addEventListener('click', () => {
      if (confirm("¿Estás seguro de que deseas borrar todo tu progreso y monedas? Esto reiniciará el juego.")) {
        window.dataManager.resetState();
        location.reload();
      }
    });
  }

  setupAudioAutostart() {
    // Start Audio Context on first click of page to comply with browser autoplay policy
    window.addEventListener('click', () => {
      if (window.gameAudio) {
        window.gameAudio.init();
        window.gameAudio.resume();
      }
    }, { once: true });
  }

  // --- 3. MAP SCREEN POPULATOR ---
  setupMapScreen() {
    // World tabs navigation
    const tabs = document.querySelectorAll('.world-tab');
    tabs.forEach(tab => {
      tab.addEventListener('click', (e) => {
        const world = e.target.getAttribute('data-world');
        
        // Update tabs active state
        tabs.forEach(t => t.classList.remove('active'));
        e.target.classList.add('active');
        
        // Update active world map visibility
        const maps = document.querySelectorAll('.world-map');
        maps.forEach(m => m.classList.remove('active'));
        document.getElementById(`world-map-${world}`).classList.add('active');
      });
    });
  }

  renderLevelMap() {
    this.updateCoinsDisplays();
    const levelsState = window.dataManager.state.levels;
    
    // Populates all 4 grids (1-25, 26-50, 51-75, 76-100)
    for (let w = 1; w <= 4; w++) {
      // Let's populate the correct grid
      const targetGrid = document.getElementById(`grid-world-${w}`);
      targetGrid.innerHTML = '';
      
      const startLevel = (w - 1) * 25 + 1;
      const endLevel = w * 25;
      
      for (let l = startLevel; l <= endLevel; l++) {
        const node = document.createElement('div');
        node.className = 'level-node';
        
        const lvlData = levelsState[l] || { completed: false, stars: 0, highScore: 0, unlocked: l === 1 };
        
        if (!lvlData.unlocked) {
          node.classList.add('locked');
        } else {
          node.innerHTML = `<span class="lvl-num">${l}</span>`;
          
          if (lvlData.completed) {
            node.classList.add('completed');
            
            // Show star symbols
            let starsStr = '';
            for (let s = 0; s < lvlData.stars; s++) starsStr += '★';
            node.innerHTML += `<span class="lvl-stars">${starsStr}</span>`;
          }
          
          if (l % 25 === 0) {
            node.classList.add('boss-node');
          }
          
          // Click event to start level
          node.addEventListener('click', () => {
            this.handleLevelClick(w, l);
          });
        }
        
        targetGrid.appendChild(node);
      }
    }
  }

  handleLevelClick(worldNum, levelNum) {
    this.activeWorldNum = worldNum;
    this.activeLevelNum = levelNum;
    
    // Determine if we need to show a Story Scene first!
    if (levelNum === 1) {
      // Intro story scene
      window.storySystem.startScene('intro_juego', () => this.launchGameEngine(worldNum, levelNum));
    } else if (levelNum === 26) {
      window.storySystem.startScene('world1_outro', () => this.launchGameEngine(worldNum, levelNum));
    } else if (levelNum === 51) {
      window.storySystem.startScene('world2_outro', () => this.launchGameEngine(worldNum, levelNum));
    } else if (levelNum === 76) {
      window.storySystem.startScene('world3_outro', () => this.launchGameEngine(worldNum, levelNum));
    } else {
      // Play immediately
      this.launchGameEngine(worldNum, levelNum);
    }
  }

  launchGameEngine(worldNum, levelNum) {
    this.showScreen('screen-game');
    
    // Bind global UI updater so the engine can update the questions box overlay
    window.updateQuestionUI = (question) => {
      const qText = document.getElementById('question-text');
      qText.textContent = question.questionText;
      
      const buttons = document.querySelectorAll('.btn-answer');
      buttons.forEach((btn, idx) => {
        btn.querySelector('span').textContent = question.options[idx];
        btn.onclick = () => {
          this.engine.submitAnswer(question.options[idx]);
        };
      });
      
      // Update streak badge
      const streakEl = document.getElementById('streak-badge');
      streakEl.textContent = `Racha: ${this.engine.streak} 🔥`;
      if (this.engine.streak > 0) {
        streakEl.classList.remove('hidden');
      } else {
        streakEl.classList.add('hidden');
      }
    };
    
    // Start Engine
    this.engine.startLevel(worldNum, levelNum, (result) => {
      // Callback on level finished
      this.showLevelResultPopup(result);
    });
  }

  // --- 4. RESULT POPUP & MODAL ---
  showLevelResultPopup(result) {
    const modal = document.getElementById('modal-result');
    const titleEl = document.getElementById('result-title');
    const coinsEl = document.getElementById('result-coins-earned');
    const precisionEl = document.getElementById('result-precision');
    const scoreEl = document.getElementById('result-score');
    const starsContainer = document.getElementById('result-stars');
    
    // Stars coloring
    starsContainer.innerHTML = '';
    
    if (result.success) {
      titleEl.textContent = "¡Nivel Completado!";
      titleEl.style.color = "var(--color-green-dark)";
      
      for (let s = 1; s <= 3; s++) {
        const starSpan = document.createElement('span');
        starSpan.className = 'star';
        starSpan.textContent = '★';
        if (s <= result.stars) {
          starSpan.classList.add('earned');
        }
        starsContainer.appendChild(starSpan);
      }
      
      // If completed Level 100, trigger World 4 outro story scene
      if (this.activeLevelNum === 100) {
        modal.classList.add('hidden'); // make sure result modal hides during story
        window.storySystem.startScene('world4_outro', () => {
          // Go back to menu when story finishes
          this.showScreen('screen-menu');
        });
        return;
      }
    } else {
      titleEl.textContent = "¡Fin de la Partida!";
      titleEl.style.color = "#D32F2F";
      
      for (let s = 1; s <= 3; s++) {
        const starSpan = document.createElement('span');
        starSpan.className = 'star';
        starSpan.textContent = '★';
        starsContainer.appendChild(starSpan);
      }
    }
    
    coinsEl.textContent = `+${result.coins}`;
    const precisionPct = result.total > 0 ? Math.round((result.correct / result.total) * 100) : 0;
    precisionEl.textContent = `${precisionPct}%`;
    scoreEl.textContent = result.score;
    
    modal.classList.remove('hidden');
  }

  setupResultModalEvents() {
    document.getElementById('btn-result-retry').addEventListener('click', () => {
      document.getElementById('modal-result').classList.add('hidden');
      this.launchGameEngine(this.activeWorldNum, this.activeLevelNum);
    });
    
    document.getElementById('btn-result-continue').addEventListener('click', () => {
      document.getElementById('modal-result').classList.add('hidden');
      this.renderLevelMap();
      this.showScreen('screen-map');
    });
  }

  // --- 5. SHOP SCREEN (La Tienda) ---
  setupShopScreen() {
    const tabs = document.querySelectorAll('.shop-tab');
    tabs.forEach(t => {
      t.addEventListener('click', (e) => {
        tabs.forEach(x => x.classList.remove('active'));
        e.target.classList.add('active');
        const cat = e.target.getAttribute('data-cat');
        this.renderShopItemsGrid(cat);
      });
    });
  }

  renderShopItemsGrid(category) {
    const grid = document.getElementById('shop-items-grid');
    grid.innerHTML = '';
    
    const items = window.shopSystem.getItemsByCategory(category);
    const unlocked = window.dataManager.state.unlockedItems;
    const equipped = window.dataManager.state.equippedItems;
    
    items.forEach(item => {
      const card = document.createElement('div');
      card.className = 'shop-card';
      
      const isOwned = unlocked.includes(item.id);
      const isEquipped = equipped[item.category] === item.id;
      
      let priceLabel = `🪙 ${item.price}`;
      let buttonHtml = `<button class="btn btn-primary btn-shop-action" onclick="app.buyStoreItem('${item.id}', '${item.category}')">Comprar</button>`;
      
      if (isOwned) {
        priceLabel = `<span class="unlocked-label">Adquirido ✓</span>`;
        if (isEquipped) {
          card.style.borderColor = 'var(--color-yellow-dark)';
          card.style.background = '#FFFDE7';
          // Check if item is optional (only optional can be unequipped)
          if (!['ropa', 'arma', 'mochila'].includes(item.category)) {
            buttonHtml = `<button class="btn btn-secondary btn-shop-action" onclick="app.unequipStoreItem('${item.category}')">Desequipar</button>`;
          } else {
            buttonHtml = `<button class="btn btn-secondary btn-shop-action" disabled style="opacity: 0.5;">Equipado</button>`;
          }
        } else {
          buttonHtml = `<button class="btn btn-secondary btn-shop-action" onclick="app.equipStoreItem('${item.id}', '${item.category}')">Equipar</button>`;
        }
      }
      
      card.innerHTML = `
        <div class="shop-card-name">${item.name}</div>
        <div class="shop-card-desc">${item.desc}</div>
        <div class="shop-card-price">${priceLabel}</div>
        <div class="shop-card-button-row">${buttonHtml}</div>
      `;
      
      // Preview descript hover
      card.addEventListener('mouseenter', () => {
        document.getElementById('preview-desc').textContent = `${item.name}: ${item.desc}`;
      });
      
      grid.appendChild(card);
    });
  }

  buyStoreItem(id, cat) {
    const res = window.shopSystem.buyItem(id);
    alert(res.msg);
    if (res.success) {
      // Auto-equip item upon buying it
      window.shopSystem.equipItem(id);
      this.updateCoinsDisplays();
      this.renderShopItemsGrid(cat);
    }
  }

  equipStoreItem(id, cat) {
    window.shopSystem.equipItem(id);
    if (window.gameAudio) window.gameAudio.playCoin();
    this.renderShopItemsGrid(cat);
  }

  unequipStoreItem(cat) {
    window.shopSystem.unequipItem(cat);
    if (window.gameAudio) window.gameAudio.playCoin();
    this.renderShopItemsGrid(cat);
  }

  startShopPreviewLoop() {
    this.shopPreviewActive = true;
    this.shopPreviewTime = 0;
    
    // Set default active tab ropa on entering shop
    const activeTab = document.querySelector('.shop-tab.active');
    const cat = activeTab ? activeTab.getAttribute('data-cat') : 'ropa';
    this.renderShopItemsGrid(cat);
    this.updateCoinsDisplays();
    
    const previewCanvas = document.getElementById('shop-preview-canvas');
    if (!previewCanvas) return;
    
    const pCtx = previewCanvas.getContext('2d');
    
    const loop = () => {
      if (!this.shopPreviewActive) return;
      
      this.shopPreviewTime++;
      
      // Clear
      pCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
      
      // Draw background
      pCtx.fillStyle = '#E8F5E9';
      pCtx.fillRect(0, 0, previewCanvas.width, previewCanvas.height);
      
      // Draw platform
      pCtx.fillStyle = '#C8E6C9';
      pCtx.fillRect(0, 185, previewCanvas.width, previewCanvas.height - 185);
      pCtx.strokeStyle = '#81C784';
      pCtx.lineWidth = 3;
      pCtx.beginPath();
      pCtx.moveTo(0, 185);
      pCtx.lineTo(previewCanvas.width, 185);
      pCtx.stroke();
      
      // Draw preview stickman centered
      pCtx.save();
      pCtx.translate(100, 175); // coordinate origin
      
      // Retrieve state
      const equip = window.dataManager.state.equippedItems;
      const breathing = Math.sin(this.shopPreviewTime * 0.08) * 2;
      
      pCtx.lineCap = 'round';
      pCtx.lineJoin = 'round';
      pCtx.lineWidth = 5;
      pCtx.strokeStyle = '#555555';
      
      // 1. Draw jetpack
      if (equip.mochila === 'mochila_default') {
        pCtx.fillStyle = '#8D6E63';
        pCtx.fillRect(-15, -30 + breathing, 9, 16);
      } else if (equip.mochila === 'mochila_jetpack') {
        pCtx.fillStyle = '#90A4AE';
        pCtx.fillRect(-15, -34 + breathing, 9, 20);
        // little flame
        pCtx.fillStyle = '#FF7043';
        pCtx.fillRect(-13, -14 + breathing + Math.sin(this.shopPreviewTime * 0.5) * 2, 4, 6);
      }
      
      // 2. Draw Wings
      if (equip.alas) {
        const flap = Math.sin(this.shopPreviewTime * 0.12) * 6;
        const wingData = window.shopSystem.getItem(equip.alas);
        pCtx.fillStyle = wingData ? wingData.color : '#FFF';
        pCtx.strokeStyle = '#555';
        pCtx.lineWidth = 2.5;
        
        if (equip.alas === 'alas_angel') {
          pCtx.beginPath();
          pCtx.moveTo(-10, -22 + breathing);
          pCtx.quadraticCurveTo(-30, -45 - flap + breathing, -38, -25 - flap + breathing);
          pCtx.quadraticCurveTo(-24, -12 + breathing, -10, -22 + breathing);
          pCtx.fill(); pCtx.stroke();
        } else if (equip.alas === 'alas_demonio') {
          pCtx.fillStyle = '#4A148C';
          pCtx.beginPath();
          pCtx.moveTo(-10, -22 + breathing);
          pCtx.lineTo(-35, -35 - flap + breathing);
          pCtx.lineTo(-24, -10 + breathing);
          pCtx.lineTo(-38, -8 - flap + breathing);
          pCtx.lineTo(-10, -22 + breathing);
          pCtx.fill(); pCtx.stroke();
        } else if (equip.alas === 'alas_mariposa') {
          pCtx.beginPath();
          pCtx.moveTo(-10, -22 + breathing);
          pCtx.quadraticCurveTo(-30, -42 - flap + breathing, -33, -25 - flap + breathing);
          pCtx.quadraticCurveTo(-22, -8 + breathing, -10, -22 + breathing);
          pCtx.fill(); pCtx.stroke();
        } else if (equip.alas === 'alas_dragon') {
          pCtx.fillStyle = '#A8E6CF';
          pCtx.beginPath();
          pCtx.moveTo(-10, -22 + breathing);
          pCtx.lineTo(-38, -30 - flap + breathing);
          pCtx.lineTo(-28, -2 + breathing);
          pCtx.closePath();
          pCtx.fill(); pCtx.stroke();
        } else if (equip.alas === 'alas_laser') {
          pCtx.strokeStyle = '#00E5FF';
          pCtx.lineWidth = 3.5;
          pCtx.beginPath();
          pCtx.moveTo(-10, -22 + breathing);
          pCtx.lineTo(-40, -32 - flap + breathing);
          pCtx.stroke();
        }
      }
      
      // Reset stick lines
      pCtx.lineWidth = 5;
      pCtx.strokeStyle = '#555555';
      
      const headX = 0;
      const headY = -34 + breathing;
      const neckX = 0;
      const neckY = -23 + breathing;
      const hipX = 0;
      const hipY = -10;
      
      // Legs
      pCtx.beginPath();
      pCtx.moveTo(hipX, hipY);
      pCtx.lineTo(-8, 0);
      pCtx.moveTo(hipX, hipY);
      pCtx.lineTo(8, 0);
      pCtx.stroke();
      
      // Torso
      pCtx.beginPath();
      pCtx.moveTo(neckX, neckY);
      pCtx.lineTo(hipX, hipY);
      pCtx.stroke();
      
      // Dress clothes
      if (equip.ropa && equip.ropa !== 'ropa_default') {
        const item = window.shopSystem.getItem(equip.ropa);
        pCtx.strokeStyle = item ? item.color : '#888';
        pCtx.lineWidth = 8;
        
        if (equip.ropa === 'ropa_escolar') {
          pCtx.strokeStyle = '#3A506B';
          pCtx.beginPath(); pCtx.moveTo(neckX, neckY); pCtx.lineTo(hipX, hipY); pCtx.stroke();
          pCtx.fillStyle = '#FF8A80'; // tie
          pCtx.beginPath(); pCtx.moveTo(neckX, neckY + 1); pCtx.lineTo(neckX - 2, neckY + 6); pCtx.lineTo(neckX, neckY + 10); pCtx.lineTo(neckX + 2, neckY + 6); pCtx.closePath(); pCtx.fill();
        } else if (equip.ropa === 'ropa_ninja') {
          pCtx.strokeStyle = '#1C1C1C';
          pCtx.beginPath(); pCtx.moveTo(neckX, neckY); pCtx.lineTo(hipX, hipY); pCtx.stroke();
          pCtx.strokeStyle = '#FF5252'; pCtx.lineWidth = 2.5; pCtx.beginPath(); pCtx.moveTo(hipX - 5, hipY - 2); pCtx.lineTo(hipX + 5, hipY - 2); pCtx.stroke();
        } else if (equip.ropa === 'ropa_samurai') {
          pCtx.strokeStyle = '#D9534F';
          pCtx.beginPath(); pCtx.moveTo(neckX, neckY); pCtx.lineTo(hipX, hipY); pCtx.stroke();
          pCtx.strokeStyle = '#FFD54F'; pCtx.lineWidth = 2; pCtx.beginPath(); pCtx.moveTo(neckX - 3, neckY + 4); pCtx.lineTo(hipX - 3, hipY); pCtx.moveTo(neckX + 3, neckY + 4); pCtx.lineTo(hipX + 3, hipY); pCtx.stroke();
        } else if (equip.ropa === 'ropa_pirata') {
          pCtx.strokeStyle = '#FFF'; pCtx.beginPath(); pCtx.moveTo(neckX, neckY); pCtx.lineTo(hipX, hipY); pCtx.stroke();
          pCtx.strokeStyle = '#F0AD4E'; pCtx.lineWidth = 4; pCtx.beginPath(); pCtx.moveTo(neckX - 3, neckY + 3); pCtx.lineTo(hipX - 3, hipY - 3); pCtx.moveTo(neckX + 3, neckY + 3); pCtx.lineTo(hipX + 3, hipY - 3); pCtx.stroke();
        } else if (equip.ropa === 'ropa_astronauta') {
          pCtx.strokeStyle = '#EAEAEA'; pCtx.lineWidth = 11; pCtx.beginPath(); pCtx.moveTo(neckX, neckY); pCtx.lineTo(hipX, hipY); pCtx.stroke();
          pCtx.fillStyle = '#00B0FF'; pCtx.beginPath(); pCtx.arc(neckX + 2, neckY + 6, 2, 0, Math.PI*2); pCtx.fill();
        } else if (equip.ropa === 'ropa_caballero') {
          pCtx.strokeStyle = '#CFD8DC'; pCtx.lineWidth = 10; pCtx.beginPath(); pCtx.moveTo(neckX, neckY); pCtx.lineTo(hipX, hipY); pCtx.stroke();
          pCtx.strokeStyle = '#29B6F6'; pCtx.lineWidth = 2.5; pCtx.beginPath(); pCtx.moveTo(neckX, neckY + 3); pCtx.lineTo(hipX, hipY - 2); pCtx.stroke();
        }
      }
      
      // Restore stroke properties
      pCtx.lineWidth = 5;
      pCtx.strokeStyle = '#555555';
      
      // Arms
      pCtx.beginPath();
      pCtx.moveTo(neckX, neckY);
      pCtx.lineTo(-10, -18 + breathing);
      pCtx.moveTo(neckX, neckY);
      pCtx.lineTo(10, -18 + breathing);
      pCtx.stroke();
      
      // Head
      pCtx.fillStyle = '#FFE082';
      pCtx.beginPath();
      pCtx.arc(headX, headY, 10, 0, Math.PI * 2);
      pCtx.fill();
      pCtx.stroke();
      
      // Eyes/Face details
      pCtx.fillStyle = '#333';
      pCtx.beginPath();
      pCtx.arc(headX + 3, headY - 2, 1.5, 0, Math.PI*2);
      pCtx.fill();
      pCtx.strokeStyle = '#333';
      pCtx.lineWidth = 1.5;
      pCtx.beginPath();
      pCtx.arc(headX + 4, headY + 2, 3, 0, Math.PI);
      pCtx.stroke();
      
      // 3. Draw Hat
      if (equip.sombrero) {
        const hat = window.shopSystem.getItem(equip.sombrero);
        pCtx.fillStyle = hat ? hat.color : '#333';
        pCtx.strokeStyle = '#333';
        pCtx.lineWidth = 2.2;
        
        if (equip.sombrero === 'sombrero_ninja') {
          pCtx.fillStyle = '#E91E63';
          pCtx.fillRect(headX - 11, headY - 11, 22, 4);
          pCtx.lineWidth = 2.5; pCtx.strokeStyle = '#E91E63';
          pCtx.beginPath(); pCtx.moveTo(headX - 10, headY - 9); pCtx.quadraticCurveTo(headX - 18, headY - 9, headX - 22, headY - 5); pCtx.stroke();
        } else if (equip.sombrero === 'sombrero_mago') {
          pCtx.beginPath(); pCtx.moveTo(headX - 14, headY - 8); pCtx.lineTo(headX + 14, headY - 8); pCtx.lineTo(headX, headY - 26); pCtx.closePath(); pCtx.fill(); pCtx.stroke();
          pCtx.fillStyle = '#FFF59D'; pCtx.beginPath(); pCtx.arc(headX, headY - 26, 2.5, 0, Math.PI*2); pCtx.fill();
        } else if (equip.sombrero === 'sombrero_pirata') {
          pCtx.beginPath(); pCtx.moveTo(headX - 15, headY - 8); pCtx.quadraticCurveTo(headX, headY - 18, headX + 15, headY - 8); pCtx.lineTo(headX + 10, headY - 15); pCtx.lineTo(headX - 10, headY - 15); pCtx.closePath(); pCtx.fill(); pCtx.stroke();
          pCtx.fillStyle = '#FFF'; pCtx.beginPath(); pCtx.arc(headX, headY - 11, 2.5, 0, Math.PI*2); pCtx.fill();
        } else if (equip.sombrero === 'sombrero_samurai') {
          pCtx.beginPath(); pCtx.arc(headX, headY - 8, 11, Math.PI, 0); pCtx.closePath(); pCtx.fill(); pCtx.stroke();
          pCtx.strokeStyle = '#FFD54F'; pCtx.lineWidth = 2.5; pCtx.beginPath(); pCtx.moveTo(headX, headY - 14); pCtx.quadraticCurveTo(headX - 10, headY - 22, headX - 12, headY - 18); pCtx.moveTo(headX, headY - 14); pCtx.quadraticCurveTo(headX + 10, headY - 22, headX + 12, headY - 18); pCtx.stroke();
        } else if (equip.sombrero === 'sombrero_caballero') {
          pCtx.beginPath(); pCtx.arc(headX, headY - 7, 11, Math.PI, 0); pCtx.closePath(); pCtx.fill(); pCtx.stroke();
          pCtx.fillStyle = '#222'; pCtx.fillRect(headX - 4, headY - 10, 8, 2.5);
          pCtx.fillStyle = '#FF4081'; pCtx.beginPath(); pCtx.moveTo(headX - 4, headY - 16); pCtx.quadraticCurveTo(headX - 12, headY - 24, headX - 18, headY - 21); pCtx.closePath(); pCtx.fill();
        } else if (equip.sombrero === 'sombrero_astronauta') {
          pCtx.strokeStyle = '#80DEEA'; pCtx.lineWidth = 1.8; pCtx.fillStyle = 'rgba(128, 222, 234, 0.2)';
          pCtx.beginPath(); pCtx.arc(headX, headY - 3, 14, 0, Math.PI*2); pCtx.fill(); pCtx.stroke();
        } else if (equip.sombrero === 'sombrero_corona') {
          pCtx.fillStyle = '#FFD54F';
          pCtx.beginPath(); pCtx.moveTo(headX - 11, headY - 8); pCtx.lineTo(headX - 11, headY - 16); pCtx.lineTo(headX - 6, headY - 12); pCtx.lineTo(headX, headY - 19); pCtx.lineTo(headX + 6, headY - 12); pCtx.lineTo(headX + 11, headY - 16); pCtx.lineTo(headX + 11, headY - 8); pCtx.closePath(); pCtx.fill(); pCtx.stroke();
          pCtx.fillStyle = '#00E5FF'; pCtx.beginPath(); pCtx.arc(headX, headY - 11, 1.2, 0, Math.PI*2); pCtx.fill();
        }
      }
      
      // 4. Draw Weapon (held in right hand)
      if (equip.arma) {
        const weapon = window.shopSystem.getItem(equip.arma);
        pCtx.fillStyle = weapon ? weapon.color : '#777';
        pCtx.strokeStyle = '#333';
        pCtx.lineWidth = 1.8;
        
        const hwx = 10;
        const hwy = -18 + breathing;
        
        if (equip.arma === 'arma_default') {
          pCtx.fillRect(hwx, hwy - 3, 13, 5); pCtx.fillRect(hwx + 2, hwy, 3, 6);
          pCtx.fillStyle = '#0288D1'; pCtx.fillRect(hwx + 9, hwy - 5, 3, 2);
        } else if (equip.arma === 'arma_laser') {
          pCtx.fillStyle = '#FF4081'; pCtx.fillRect(hwx, hwy - 3, 16, 6); pCtx.fillRect(hwx + 2, hwy + 2, 3, 6);
          pCtx.fillStyle = '#00E5FF'; pCtx.fillRect(hwx + 14, hwy - 2, 3, 3);
        } else if (equip.arma === 'arma_burbujas') {
          pCtx.fillRect(hwx, hwy - 4, 15, 8); pCtx.fillRect(hwx + 2, hwy + 2, 4, 5);
          pCtx.fillStyle = '#FFF'; pCtx.beginPath(); pCtx.arc(hwx + 12, hwy, 3, 0, Math.PI*2); pCtx.fill();
        } else if (equip.arma === 'arma_corazones') {
          pCtx.fillRect(hwx, hwy - 4, 13, 7); pCtx.fillRect(hwx + 1, hwy + 3, 3, 5);
          pCtx.fillStyle = '#E91E63'; pCtx.beginPath(); pCtx.arc(hwx + 13, hwy - 2, 2.5, 0, Math.PI*2); pCtx.arc(hwx + 16, hwy - 2, 2.5, 0, Math.PI*2); pCtx.fill();
        } else if (equip.arma === 'arma_arco') {
          pCtx.strokeStyle = '#FFD54F'; pCtx.lineWidth = 2.5; pCtx.beginPath(); pCtx.arc(hwx, hwy, 12, -Math.PI / 2, Math.PI / 2); pCtx.stroke();
          pCtx.strokeStyle = '#FFF'; pCtx.lineWidth = 0.8; pCtx.beginPath(); pCtx.moveTo(hwx, hwy - 12); pCtx.lineTo(hwx, hwy + 12); pCtx.stroke();
        } else if (equip.arma === 'arma_misiles') {
          pCtx.fillRect(hwx - 4, hwy - 5, 22, 9); pCtx.fillStyle = '#FF3D00'; pCtx.beginPath(); pCtx.moveTo(hwx + 18, hwy - 5); pCtx.lineTo(hwx + 23, hwy - 0.5); pCtx.lineTo(hwx + 18, hwy + 4); pCtx.closePath(); pCtx.fill();
        }
      }
      
      // 5. Draw Pet
      if (equip.mascota) {
        const pet = window.shopSystem.getItem(equip.mascota);
        pCtx.fillStyle = pet ? pet.color : '#FFF';
        pCtx.strokeStyle = '#555';
        pCtx.lineWidth = 1.5;
        
        const pb = Math.sin(this.shopPreviewTime * 0.08) * 4;
        const px2 = -30;
        const py2 = -32 + pb + breathing;
        
        if (equip.mascota === 'mascota_slime') {
          pCtx.beginPath(); pCtx.moveTo(px2 - 8, py2 + 6); pCtx.quadraticCurveTo(px2 - 10, py2 - 4, px2, py2 - 6); pCtx.quadraticCurveTo(px2 + 10, py2 - 4, px2 + 8, py2 + 6); pCtx.closePath(); pCtx.fill(); pCtx.stroke();
          pCtx.fillStyle = '#333'; pCtx.beginPath(); pCtx.arc(px2 - 2, py2, 0.8, 0, Math.PI*2); pCtx.arc(px2 + 2, py2, 0.8, 0, Math.PI*2); pCtx.fill();
        } else if (equip.mascota === 'mascota_gato') {
          pCtx.beginPath(); pCtx.arc(px2, py2, 7, 0, Math.PI*2); pCtx.fill(); pCtx.stroke();
          pCtx.beginPath(); pCtx.moveTo(px2 - 6, py2 - 4); pCtx.lineTo(px2 - 8, py2 - 10); pCtx.lineTo(px2 - 2, py2 - 6); pCtx.moveTo(px2 + 6, py2 - 4); pCtx.lineTo(px2 + 8, py2 - 10); pCtx.lineTo(px2 + 2, py2 - 6); pCtx.closePath(); pCtx.fill(); pCtx.stroke();
          const wflap = Math.sin(this.shopPreviewTime * 0.2) * 3;
          pCtx.fillStyle = '#FFF'; pCtx.beginPath(); pCtx.moveTo(px2 - 6, py2); pCtx.quadraticCurveTo(px2 - 12, py2 - 8 - wflap, px2 - 13, py2 - 1 - wflap); pCtx.closePath(); pCtx.fill(); pCtx.stroke();
        } else if (equip.mascota === 'mascota_robot') {
          pCtx.beginPath(); pCtx.arc(px2, py2, 8, 0, Math.PI*2); pCtx.fill(); pCtx.stroke();
          pCtx.fillStyle = '#00E5FF'; pCtx.beginPath(); pCtx.arc(px2, py2, 3.5, 0, Math.PI*2); pCtx.fill(); pCtx.stroke();
          pCtx.strokeStyle = '#555'; pCtx.beginPath(); pCtx.moveTo(px2, py2 - 8); pCtx.lineTo(px2, py2 - 12); pCtx.stroke();
        } else if (equip.mascota === 'mascota_dragon') {
          pCtx.beginPath(); pCtx.moveTo(px2 - 8, py2 + 4); pCtx.lineTo(px2 - 6, py2 - 4); pCtx.quadraticCurveTo(px2, py2 - 7, px2 + 6, py2 - 4); pCtx.lineTo(px2 + 8, py2 + 4); pCtx.closePath(); pCtx.fill(); pCtx.stroke();
          pCtx.fillStyle = '#FFF59D'; pCtx.beginPath(); pCtx.moveTo(px2 - 3, py2 - 6); pCtx.lineTo(px2 - 5, py2 - 11); pCtx.lineTo(px2 - 1, py2 - 6); pCtx.moveTo(px2 + 3, py2 - 6); pCtx.lineTo(px2 + 5, py2 - 11); pCtx.lineTo(px2 + 1, py2 - 6); pCtx.fill();
        }
      }
      
      pCtx.restore();
      
      this.shopPreviewFrameId = requestAnimationFrame(loop);
    };
    
    // Launch preview loop
    loop();
  }

  stopShopPreviewLoop() {
    this.shopPreviewActive = false;
    if (this.shopPreviewFrameId) {
      cancelAnimationFrame(this.shopPreviewFrameId);
      this.shopPreviewFrameId = null;
    }
  }

  // --- 6. PARENTS SCREEN (Descargas PDF) ---
  setupParentsScreen() {
    // 1. Template downloads
    const dlButtons = document.querySelectorAll('.btn-parents-download');
    dlButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const type = e.target.getAttribute('data-template');
        window.pdfGenerator.generatePDF(type);
      });
    });
    
    // 2. Custom PDF generator download
    document.getElementById('btn-generate-custom-pdf').addEventListener('click', () => {
      // Gather inputs
      const checkboxes = document.querySelectorAll('input[name="pdf-table"]:checked');
      if (checkboxes.length === 0) {
        alert("Debes seleccionar al menos una tabla de multiplicar.");
        return;
      }
      
      const tables = Array.from(checkboxes).map(c => parseInt(c.value));
      const count = parseInt(document.getElementById('pdf-count').value);
      const difficulty = document.getElementById('pdf-difficulty').value;
      const includeAnswers = document.getElementById('pdf-answers').checked;
      
      let color = [168, 230, 207]; // green pastel
      let themeName = "Práctica Personalizada";
      if (difficulty === "medio") {
        color = [232, 215, 241]; // lavender pastel
      } else if (difficulty === "dificil") {
        color = [243, 213, 192]; // peach pastel
      }
      
      const customConfig = {
        title: "Ficha Personalizada de Multiplicación",
        subtitle: `Tablas seleccionadas: ${tables.join(", ")}`,
        tables: tables,
        count: count,
        difficulty: difficulty,
        color: color,
        themeName: themeName,
        includeAnswers: includeAnswers
      };
      
      window.pdfGenerator.generatePDF('custom', customConfig);
    });

    // 3. Interactive live preview card click listener
    const cards = document.querySelectorAll('.pdf-template-card');
    cards.forEach(card => {
      card.style.cursor = 'pointer';
      card.addEventListener('click', (e) => {
        // Prevent click if we clicked on the download button itself
        if (e.target.classList.contains('btn-parents-download')) return;
        const btn = card.querySelector('.btn-parents-download');
        const type = btn.getAttribute('data-template');
        this.updateWorksheetPreview(type);
      });
    });

    // 4. Custom generator interactive changes to trigger live A4 update
    const inputs = document.querySelectorAll('input[name="pdf-table"], #pdf-count, #pdf-difficulty');
    inputs.forEach(input => {
      input.addEventListener('change', () => {
        this.updateCustomPreview();
      });
    });

    // 5. Initialize Parents Screen with Bosque Mágico preview on load
    this.updateWorksheetPreview('bosque');
  }

  // --- 7. ACHIEVEMENTS & STATS SCREEN ---
  setupAchievementsScreen() {
    // Click events and layouts are handled in common setups
  }

  renderAchievementsList() {
    // 1. Populate stats panel
    document.getElementById('stat-accuracy').textContent = `${window.dataManager.getAccuracy()}%`;
    document.getElementById('stat-rank').textContent = window.dataManager.getRank();
    document.getElementById('stat-streak').textContent = window.dataManager.state.maxStreak;
    document.getElementById('stat-solved').textContent = window.dataManager.state.totalQuestions;
    
    // 2. Populate achievements list
    const list = document.getElementById('achievements-list');
    list.innerHTML = '';
    
    const achievements = window.dataManager.state.achievements;
    
    for (let id in achievements) {
      const ach = achievements[id];
      const row = document.createElement('div');
      
      if (ach.unlocked) {
        row.className = 'achievement-row unlocked';
        row.innerHTML = `
          <div class="ach-icon">${ach.icon}</div>
          <div class="ach-info">
            <div class="ach-title">${ach.title}</div>
            <div class="ach-desc">${ach.desc}</div>
          </div>
          <div class="ach-date">Desbloqueado<br>${ach.unlockDate}</div>
        `;
      } else {
        row.className = 'achievement-row locked';
        row.innerHTML = `
          <div class="ach-icon">🔒</div>
          <div class="ach-info">
            <div class="ach-title">${ach.title}</div>
            <div class="ach-desc">${ach.desc}</div>
          </div>
        `;
      }
      
      list.appendChild(row);
    }
  }

  // --- 8. STORY MODE OVERLAY ---
  setupStoryOverlayEvents() {
    document.getElementById('btn-story-next').addEventListener('click', () => {
      window.storySystem.nextDialogue();
    });
    
    document.getElementById('btn-story-skip').addEventListener('click', () => {
      window.storySystem.skipScene();
    });
  }

  // --- 9. OVERRIDE ACHIEVEMENT TOAST SYSTEM ---
  overrideAchievementSystem() {
    const originalUnlock = window.dataManager.unlockAchievement;
    
    // Bind unlock call to show toast notifications in main screen
    window.dataManager.unlockAchievement = (id) => {
      const success = originalUnlock.call(window.dataManager, id);
      if (success) {
        const ach = window.dataManager.state.achievements[id];
        this.showAchievementToast(ach.title, ach.desc, ach.icon);
        this.updateCoinsDisplays();
      }
      return success;
    };
  }

  showAchievementToast(title, desc, icon) {
    const toast = document.getElementById('toast-achievement');
    const tIcon = document.getElementById('toast-ach-icon');
    const tDesc = document.getElementById('toast-ach-desc');
    
    tIcon.textContent = icon;
    tDesc.textContent = `${title}: ${desc}`;
    
    // Play correct BGM fanfare
    if (window.gameAudio) {
      window.gameAudio.playCoin();
    }
    
    toast.classList.remove('hidden');
    
    setTimeout(() => {
      toast.classList.add('hidden');
    }, 4000);
  }

  // --- 10. DAILY REWARDS & WORKSHEET PREVIEW HELPER METHODS ---

  setupDailyReward() {
    const btnDailyGift = document.getElementById('btn-daily-gift');
    if (btnDailyGift) {
      btnDailyGift.addEventListener('click', () => {
        this.showDailyRewardModal();
      });
    }

    const btnCloseDaily = document.getElementById('btn-close-daily');
    if (btnCloseDaily) {
      btnCloseDaily.addEventListener('click', () => {
        document.getElementById('modal-daily-reward').classList.add('hidden');
      });
    }

    const btnClaimDaily = document.getElementById('btn-claim-daily');
    if (btnClaimDaily) {
      btnClaimDaily.addEventListener('click', () => {
        const claimResult = window.dataManager.claimDailyReward();
        if (claimResult.success) {
          alert(claimResult.msg);
          this.updateCoinsDisplays();
          this.renderDailyRewardModalGrid();
          this.updateDailyGiftButtonState();
        } else {
          alert(claimResult.msg);
        }
      });
    }

    // Delay startup automatic daily reward check for screen transition smoothness
    setTimeout(() => {
      if (window.dataManager.checkDailyRewardAvailable()) {
        this.showDailyRewardModal();
      }
      this.updateDailyGiftButtonState();
    }, 1000);
  }

  showDailyRewardModal() {
    this.renderDailyRewardModalGrid();
    document.getElementById('modal-daily-reward').classList.remove('hidden');
    if (window.gameAudio) {
      window.gameAudio.playCoin();
    }
  }

  renderDailyRewardModalGrid() {
    const grid = document.getElementById('daily-reward-grid');
    if (!grid) return;
    const cards = grid.querySelectorAll('.daily-day-card');
    
    const currentStreak = window.dataManager.state.dailyRewardStreak || 0;
    const isAvailable = window.dataManager.checkDailyRewardAvailable();
    
    let todayClaimDay = 1;
    if (isAvailable) {
      todayClaimDay = (currentStreak % 7) + 1;
    } else {
      todayClaimDay = currentStreak;
    }

    cards.forEach(card => {
      const day = parseInt(card.getAttribute('data-day'));
      card.classList.remove('claimed', 'active-today');
      
      if (day < todayClaimDay || (day === todayClaimDay && !isAvailable)) {
        card.classList.add('claimed');
      } else if (day === todayClaimDay && isAvailable) {
        card.classList.add('active-today');
      }
    });

    const claimBtn = document.getElementById('btn-claim-daily');
    if (claimBtn) {
      if (isAvailable) {
        claimBtn.disabled = false;
        claimBtn.style.opacity = '1';
        claimBtn.querySelector('span').textContent = '🎁 Reclamar Regalo';
      } else {
        claimBtn.disabled = true;
        claimBtn.style.opacity = '0.5';
        claimBtn.querySelector('span').textContent = '✓ Ya Reclamado Hoy';
      }
    }
  }

  updateDailyGiftButtonState() {
    const btnDailyGift = document.getElementById('btn-daily-gift');
    if (!btnDailyGift) return;
    
    const isAvailable = window.dataManager.checkDailyRewardAvailable();
    if (isAvailable) {
      btnDailyGift.classList.add('btn-daily-reward-pulsing');
      btnDailyGift.querySelector('span').textContent = '📅 REGALO 🔥';
    } else {
      btnDailyGift.classList.remove('btn-daily-reward-pulsing');
      btnDailyGift.querySelector('span').textContent = '📅 REGALO';
    }
  }

  updateWorksheetPreview(type, customConfig = null) {
    const titleEl = document.getElementById('preview-title');
    const subtitleEl = document.getElementById('preview-subtitle');
    const headerEl = document.getElementById('preview-header');
    const gridEl = document.getElementById('preview-questions-grid');
    
    if (!titleEl || !subtitleEl || !headerEl || !gridEl) return;
    
    let title = "";
    let subtitle = "";
    let color = "#A8E6CF"; // mint green default
    let difficulty = "facil";
    let tables = [1, 2, 3, 4, 5];
    
    if (customConfig) {
      title = customConfig.title;
      subtitle = customConfig.subtitle;
      color = `rgb(${customConfig.color.join(",")})`;
      difficulty = customConfig.difficulty;
      tables = customConfig.tables;
    } else {
      switch (type) {
        case 'bosque':
          title = "Ficha Bosque Mágico";
          subtitle = "Tablas del 1 al 5";
          color = "#A8E6CF";
          difficulty = "facil";
          tables = [1, 2, 3, 4, 5];
          break;
        case 'oceano':
          title = "Ficha Aventura Marina";
          subtitle = "Tablas del 6 al 8";
          color = "#75E6DA";
          difficulty = "facil";
          tables = [6, 7, 8];
          break;
        case 'sombras':
          title = "Ficha Batalla de Sombras";
          subtitle = "Tablas 9, 10 y Prioridades";
          color = "#E8D7F1";
          difficulty = "medio";
          tables = [9, 10];
          break;
        case 'galaxia':
          title = "Ficha Galaxia Numérica";
          subtitle = "Complejas y Combinadas";
          color = "#F3D5C0";
          difficulty = "dificil";
          tables = [8, 9, 10, 11, 12];
          break;
        case 'desafio':
          title = "El Gran Desafío de Akio";
          subtitle = "Tablas del 1 al 10 - Examen General";
          color = "#FFF9A6";
          difficulty = "medio";
          tables = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
          break;
      }
    }
    
    titleEl.textContent = title;
    subtitleEl.textContent = subtitle;
    headerEl.style.backgroundColor = color;
    
    gridEl.innerHTML = '';
    const sampleExercises = [];
    
    for (let i = 0; i < 12; i++) {
      let equation = "";
      if (difficulty === "facil") {
        const a = tables[Math.floor(Math.random() * tables.length)];
        const b = Math.floor(Math.random() * 10) + 1;
        equation = `${a} × ${b}`;
      } else if (difficulty === "medio") {
        if (Math.random() < 0.6) {
          const a = tables[Math.floor(Math.random() * tables.length)];
          const b = Math.floor(Math.random() * 10) + 1;
          equation = `${a} × ${b}`;
        } else {
          const a = Math.floor(Math.random() * 5) + 2;
          const b = Math.floor(Math.random() * 5) + 3;
          const c = Math.floor(Math.random() * 9) + 2;
          equation = Math.random() > 0.5 ? `(${a}×${b})+${c}` : `(${a}×${b})-${c}`;
        }
      } else {
        const type = Math.floor(Math.random() * 3);
        if (type === 0) {
          const a = Math.floor(Math.random() * 5) + 3;
          const b = Math.floor(Math.random() * 5) + 1;
          const c = Math.floor(Math.random() * 5) + 1;
          equation = `${a}×(${b}+${c})`;
        } else if (type === 1) {
          const a = Math.floor(Math.random() * 8) + 4;
          const b = Math.floor(Math.random() * 6) + 4;
          const c = Math.floor(Math.random() * 15) + 2;
          equation = `${a}×${b}-${c}`;
        } else {
          const a = Math.floor(Math.random() * 5) + 11;
          const b = Math.floor(Math.random() * 9) + 3;
          equation = `${a} × ${b}`;
        }
      }
      sampleExercises.push(equation);
    }
    
    sampleExercises.forEach((eq, idx) => {
      const qDiv = document.createElement('div');
      qDiv.className = 'preview-question';
      qDiv.innerHTML = `${idx + 1}) ${eq} = <span>__</span>`;
      gridEl.appendChild(qDiv);
    });
  }

  updateCustomPreview() {
    const checkboxes = document.querySelectorAll('input[name="pdf-table"]:checked');
    if (checkboxes.length === 0) return;
    
    const tables = Array.from(checkboxes).map(c => parseInt(c.value));
    const count = parseInt(document.getElementById('pdf-count').value);
    const difficulty = document.getElementById('pdf-difficulty').value;
    
    let color = [168, 230, 207]; // green pastel
    let themeName = "Práctica Personalizada";
    if (difficulty === "medio") {
      color = [232, 215, 241]; // lavender pastel
    } else if (difficulty === "dificil") {
      color = [243, 213, 192]; // peach pastel
    }
    
    const customConfig = {
      title: "Ficha Personalizada",
      subtitle: `Tablas seleccionadas: ${tables.join(", ")}`,
      tables: tables,
      count: count,
      difficulty: difficulty,
      color: color,
      themeName: themeName
    };
    
    this.updateWorksheetPreview('custom', customConfig);
  }
}

// Instantiate and start app on DOM content loaded
let app;
window.addEventListener('DOMContentLoaded', () => {
  app = new GameApp();
  app.init();
  window.app = app; // expose globally
});
