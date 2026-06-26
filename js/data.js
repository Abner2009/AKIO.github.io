// js/data.js

const SAVE_KEY = 'akio_anime_multiplication_save_v1';

class GameDataManager {
  constructor() {
    this.state = this.getDefaultState();
    this.loadState();
  }

  getDefaultState() {
    // 100 levels tracker. Level 1 is unlocked by default.
    const levels = {};
    for (let i = 1; i <= 100; i++) {
      levels[i] = {
        completed: false,
        stars: 0,
        highScore: 0,
        unlocked: i === 1 // Only level 1 is unlocked initially
      };
    }

    return {
      coins: 0,
      streakCount: 0,
      maxStreak: 0,
      totalCorrect: 0,
      totalQuestions: 0,
      levels: levels,
      unlockedItems: ['ropa_default', 'arma_default', 'mochila_default'], // initial items
      equippedItems: {
        ropa: 'ropa_default',
        arma: 'arma_default',
        alas: null,
        sombrero: null,
        mascota: null,
        mochila: 'mochila_default',
        aura: null,
        efecto: null
      },
      lastClaimedDailyReward: null,
      dailyRewardStreak: 0,
      achievements: {
        'primer_paso': { unlocked: false, title: 'Primer Paso', desc: 'Completa el nivel 1', icon: '🌱' },
        'golem_defeated': { unlocked: false, title: 'Héroe del Bosque', desc: 'Derrota al Golem de Madera', icon: '🪵' },
        'kraken_defeated': { unlocked: false, title: 'Señor de los Mares', desc: 'Derrota al Kraken Matemático', icon: '🐙' },
        'rey_oscuro_defeated': { unlocked: false, title: 'Guerrero de las Sombras', desc: 'Derrota al Rey Oscuro', icon: '👑' },
        'devorador_defeated': { unlocked: false, title: 'Salvador del Universo', desc: 'Salva a tu hermano de El Devorador', icon: '🌌' },
        'comprador': { unlocked: false, title: 'Cliente Frecuente', desc: 'Compra tu primer artículo en la tienda', icon: '🛍️' },
        'coleccionista': { unlocked: false, title: 'Coleccionista', desc: 'Desbloquea 10 artículos en la tienda', icon: '🏆' },
        'precision_perfecta': { unlocked: false, title: 'Precisión Perfecta', desc: 'Completa un nivel con 100% de precisión', icon: '🎯' },
        'racha_imparable': { unlocked: false, title: 'Racha Imparable', desc: 'Consigue una racha de 15 respuestas correctas', icon: '🔥' },
        'millonario': { unlocked: false, title: 'Ahorrador', desc: 'Acumula 500 monedas', icon: '💰' }
      },
      settings: {
        musicVolume: 0.4,
        sfxVolume: 0.5,
        musicEnabled: true,
        sfxEnabled: true
      }
    };
  }

  loadState() {
    try {
      const saved = localStorage.getItem(SAVE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Merge with default state to handle new keys in future versions
        this.state = {
          ...this.getDefaultState(),
          ...parsed,
          settings: { ...this.getDefaultState().settings, ...parsed.settings },
          equippedItems: { ...this.getDefaultState().equippedItems, ...parsed.equippedItems }
        };
        // Hand-merge levels and achievements to avoid overwriting nested properties
        if (parsed.levels) {
          for (let lvl in parsed.levels) {
            if (this.state.levels[lvl]) {
              this.state.levels[lvl] = { ...this.state.levels[lvl], ...parsed.levels[lvl] };
            }
          }
        }
        if (parsed.achievements) {
          for (let ach in parsed.achievements) {
            if (this.state.achievements[ach]) {
              this.state.achievements[ach].unlocked = parsed.achievements[ach].unlocked;
              this.state.achievements[ach].unlockDate = parsed.achievements[ach].unlockDate;
            }
          }
        }
      }
    } catch (e) {
      console.error('Error loading game state:', e);
      this.state = this.getDefaultState();
    }
  }

  saveState() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.state));
    } catch (e) {
      console.error('Error saving game state:', e);
    }
  }

  resetState() {
    this.state = this.getDefaultState();
    this.saveState();
  }

  checkDailyRewardAvailable() {
    if (!this.state.lastClaimedDailyReward) {
      return true; // Never claimed
    }
    const today = new Date().toLocaleDateString();
    return this.state.lastClaimedDailyReward !== today;
  }

  claimDailyReward() {
    if (!this.checkDailyRewardAvailable()) {
      return { success: false, msg: 'Ya has reclamado tu recompensa de hoy.' };
    }

    const today = new Date().toLocaleDateString();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toLocaleDateString();

    let newStreak = this.state.dailyRewardStreak || 0;
    // Check if the last claim was yesterday to maintain streak, otherwise reset streak to 1
    if (this.state.lastClaimedDailyReward === yesterdayStr) {
      newStreak = (newStreak % 7) + 1;
    } else {
      newStreak = 1;
    }

    // Determine coin reward based on streak day
    const rewards = {
      1: 10,
      2: 15,
      3: 20,
      4: 25,
      5: 30,
      6: 40,
      7: 75
    };

    const coinsToEarn = rewards[newStreak] || 10;
    this.addCoins(coinsToEarn);

    this.state.dailyRewardStreak = newStreak;
    this.state.lastClaimedDailyReward = today;
    this.saveState();

    return {
      success: true,
      day: newStreak,
      coins: coinsToEarn,
      msg: `¡Has reclamado tu recompensa del Día ${newStreak}! Recibes 🪙 ${coinsToEarn} monedas.`
    };
  }

  addCoins(amount) {
    this.state.coins += amount;
    if (this.state.coins >= 500) {
      this.unlockAchievement('millonario');
    }
    this.saveState();
  }

  subtractCoins(amount) {
    if (this.state.coins >= amount) {
      this.state.coins -= amount;
      this.saveState();
      return true;
    }
    return false;
  }

  completeLevel(levelNum, stars, score) {
    const lvl = parseInt(levelNum);
    if (!this.state.levels[lvl]) return;

    this.state.levels[lvl].completed = true;
    this.state.levels[lvl].stars = Math.max(this.state.levels[lvl].stars, stars);
    this.state.levels[lvl].highScore = Math.max(this.state.levels[lvl].highScore, score);

    // Unlock next level if exists
    if (lvl < 100) {
      this.state.levels[lvl + 1].unlocked = true;
    }

    // Level-specific achievements
    if (lvl === 1) this.unlockAchievement('primer_paso');
    if (lvl === 25) this.unlockAchievement('golem_defeated');
    if (lvl === 50) this.unlockAchievement('kraken_defeated');
    if (lvl === 75) this.unlockAchievement('rey_oscuro_defeated');
    if (lvl === 100) this.unlockAchievement('devorador_defeated');

    if (stars === 3) {
      this.unlockAchievement('precision_perfecta');
    }

    this.saveState();
  }

  unlockItem(itemId) {
    if (!this.state.unlockedItems.includes(itemId)) {
      this.state.unlockedItems.push(itemId);
      
      // Achievement for shop purchases
      this.unlockAchievement('comprador');
      
      // Check for collector achievement (10 items including starting items)
      if (this.state.unlockedItems.length >= 10) {
        this.unlockAchievement('coleccionista');
      }

      this.saveState();
      return true;
    }
    return false;
  }

  equipItem(category, itemId) {
    if (this.state.equippedItems.hasOwnProperty(category)) {
      // Allow unequipping optional accessories (but not default clothes/weapons)
      if (itemId === null && ['ropa', 'arma', 'mochila'].includes(category)) {
        return false; // must keep some clothing/weapon/backpack
      }
      this.state.equippedItems[category] = itemId;
      this.saveState();
      return true;
    }
    return false;
  }

  unlockAchievement(id) {
    if (this.state.achievements[id] && !this.state.achievements[id].unlocked) {
      this.state.achievements[id].unlocked = true;
      this.state.achievements[id].unlockDate = new Date().toLocaleDateString();
      this.saveState();
      
      // Return true to signal triggering a toast notification in main UI
      return true;
    }
    return false;
  }

  recordAnswer(correct, racha) {
    this.state.totalQuestions++;
    if (correct) {
      this.state.totalCorrect++;
      this.state.streakCount = racha;
      this.state.maxStreak = Math.max(this.state.maxStreak, racha);
      if (racha >= 15) {
        this.unlockAchievement('racha_imparable');
      }
    } else {
      this.state.streakCount = 0;
    }
    this.saveState();
  }

  getAccuracy() {
    if (this.state.totalQuestions === 0) return 100;
    return Math.round((this.state.totalCorrect / this.state.totalQuestions) * 100);
  }

  getRank() {
    const acc = this.getAccuracy();
    if (this.state.totalQuestions < 10) return 'Sin Rango';
    if (acc >= 95) return 'S';
    if (acc >= 85) return 'A';
    if (acc >= 75) return 'B';
    if (acc >= 65) return 'C';
    return 'D';
  }
}

// Global instance
const dataManager = new GameDataManager();
window.dataManager = dataManager;
