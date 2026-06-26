// js/shop.js

class ShopSystem {
  constructor() {
    this.items = {
      // --- CLOTHES (ropa) ---
      'ropa_default': { id: 'ropa_default', name: 'Ropa Básica', category: 'ropa', price: 0, desc: 'Ropa cómoda de stickman.', color: '#555555' },
      'ropa_escolar': { id: 'ropa_escolar', name: 'Uniforme Escolar', category: 'ropa', price: 50, desc: 'Uniforme de Akio para clases.', color: '#3A506B' },
      'ropa_ninja': { id: 'ropa_ninja', name: 'Traje Ninja', category: 'ropa', price: 100, desc: 'Para moverte en las sombras.', color: '#1C1C1C' },
      'ropa_samurai': { id: 'ropa_samurai', name: 'Armadura Samurai', category: 'ropa', price: 150, desc: 'Coraza tradicional escarlata.', color: '#D9534F' },
      'ropa_pirata': { id: 'ropa_pirata', name: 'Traje de Pirata', category: 'ropa', price: 200, desc: 'Chaleco a rayas y cinturón marinero.', color: '#F0AD4E' },
      'ropa_astronauta': { id: 'ropa_astronauta', name: 'Traje Espacial', category: 'ropa', price: 250, desc: 'Traje presurizado color blanco pastel.', color: '#EAEAEA' },
      'ropa_caballero': { id: 'ropa_caballero', name: 'Armadura de Caballero', category: 'ropa', price: 300, desc: 'Placas de metal pulido brillante.', color: '#B0BEC5' },

      // --- WEAPONS (arma) ---
      'arma_default': { id: 'arma_default', name: 'Pistola de Agua', category: 'arma', price: 0, desc: 'Dispara chorros de agua limpia.', color: '#4FC3F7', bulletColor: '#80DEEA', dps: 1 },
      'arma_laser': { id: 'arma_laser', name: 'Pistola Láser', category: 'arma', price: 100, desc: 'Pistola de rayos de energía rosa pastel.', color: '#FF4081', bulletColor: '#FF80AB', dps: 2 },
      'arma_burbujas': { id: 'arma_burbujas', name: 'Lanza Burbujas', category: 'arma', price: 200, desc: 'Dispara esferas de jabón de colores.', color: '#81C784', bulletColor: '#E8F5E9', dps: 2 },
      'arma_corazones': { id: 'arma_corazones', name: 'Cañón de Corazones', category: 'arma', price: 300, desc: 'El poder del amor hecho burbuja.', color: '#E91E63', bulletColor: '#F8BBD0', dps: 3 },
      'arma_arco': { id: 'arma_arco', name: 'Arco Estelar', category: 'arma', price: 400, desc: 'Lanza flechas mágicas de estrellas.', color: '#FFD54F', bulletColor: '#FFF59D', dps: 4 },
      'arma_misiles': { id: 'arma_misiles', name: 'Cohete Caramelo', category: 'arma', price: 500, desc: 'Lanza dulces explosivos de largo alcance.', color: '#FF7043', bulletColor: '#FFCC80', dps: 5 },

      // --- HATS (sombrero) ---
      'sombrero_ninja': { id: 'sombrero_ninja', name: 'Cinta Ninja', category: 'sombrero', price: 60, desc: 'Banda roja que ondea con el viento.', color: '#E91E63' },
      'sombrero_mago': { id: 'sombrero_mago', name: 'Sombrero de Mago', category: 'sombrero', price: 100, desc: 'Gorro puntiagudo morado con estrellas.', color: '#9575CD' },
      'sombrero_pirata': { id: 'sombrero_pirata', name: 'Gorro Pirata', category: 'sombrero', price: 120, desc: 'Sombrero de capitán con estrella pastel.', color: '#795548' },
      'sombrero_samurai': { id: 'sombrero_samurai', name: 'Casco Samurai', category: 'sombrero', price: 150, desc: 'Casco con cuernos dorados de luna.', color: '#37474F' },
      'sombrero_caballero': { id: 'sombrero_caballero', name: 'Casco de Caballero', category: 'sombrero', price: 180, desc: 'Visera de acero con pluma rosa.', color: '#90A4AE' },
      'sombrero_astronauta': { id: 'sombrero_astronauta', name: 'Casco Espacial', category: 'sombrero', price: 200, desc: 'Burbuja de vidrio para ver las estrellas.', color: '#B2EBF2' },
      'sombrero_corona': { id: 'sombrero_corona', name: 'Corona de Héroe', category: 'sombrero', price: 250, desc: 'Corona de oro con diamantes celestes.', color: '#FFD54F' },

      // --- WINGS (alas) ---
      'alas_mariposa': { id: 'alas_mariposa', name: 'Alas Mariposa', category: 'alas', price: 150, desc: 'Alas de hada de colores degradados.', color: '#F8BBD0' },
      'alas_angel': { id: 'alas_angel', name: 'Alas de Ángel', category: 'alas', price: 180, desc: 'Alas de plumas blancas y esponjosas.', color: '#FFFFFF' },
      'alas_demonio': { id: 'alas_demonio', name: 'Alas de Demonio', category: 'alas', price: 180, desc: 'Alas de murciélago moradas oscuras.', color: '#4A148C' },
      'alas_dragon': { id: 'alas_dragon', name: 'Alas de Dragón', category: 'alas', price: 220, desc: 'Alas verdes de reptil volador.', color: '#C8E6C9' },
      'alas_laser': { id: 'alas_laser', name: 'Alas de Luz', category: 'alas', price: 250, desc: 'Haces de energía cian brillante.', color: '#00E5FF' },

      // --- PETS (mascota) ---
      'mascota_slime': { id: 'mascota_slime', name: 'Slime Saltarín', category: 'mascota', price: 100, desc: 'Una adorable gota de gelatina verde.', color: '#A8E6CF' },
      'mascota_gato': { id: 'mascota_gato', name: 'Gatito Volador', category: 'mascota', price: 120, desc: 'Gato amarillo con alitas de ángel.', color: '#FFE082' },
      'mascota_robot': { id: 'mascota_robot', name: 'Mini Robot', category: 'mascota', price: 150, desc: 'Ojo mecánico flotante de apoyo.', color: '#B0BEC5' },
      'mascota_dragon': { id: 'mascota_dragon', name: 'Dragón Bebé', category: 'mascota', price: 180, desc: 'Pequeño dragón rosa pastel.', color: '#F8BBD0' },

      // --- BACKPACKS (mochila) ---
      'mochila_default': { id: 'mochila_default', name: 'Mochila Escolar', category: 'mochila', price: 0, desc: 'Mochila para guardar cuadernos.', color: '#8D6E63' },
      'mochila_jetpack': { id: 'mochila_jetpack', name: 'Jetpack Escolar', category: 'mochila', price: 200, desc: '¡Propulsor de doble tanque a propulsión!', color: '#90A4AE' },

      // --- AURAS (aura) ---
      'aura_brillo': { id: 'aura_brillo', name: 'Aura Brillante', category: 'aura', price: 120, desc: 'Chispas doradas flotando alrededor.', color: '#FFF59D' },
      'aura_mariposas': { id: 'aura_mariposas', name: 'Aura Mariposa', category: 'aura', price: 140, desc: 'Mariposas pastel volando cerca.', color: '#F8BBD0' },
      'aura_chispas': { id: 'aura_chispas', name: 'Aura de Rayos', category: 'aura', price: 160, desc: 'Relámpagos eléctricos color rosa.', color: '#F06292' }
    };
  }

  getItemsByCategory(category) {
    return Object.values(this.items).filter(item => item.category === category);
  }

  getItem(id) {
    return this.items[id] || null;
  }

  buyItem(id) {
    const item = this.getItem(id);
    if (!item) return { success: false, msg: 'Artículo no encontrado.' };

    const isUnlocked = window.dataManager.state.unlockedItems.includes(id);
    if (isUnlocked) return { success: false, msg: 'Ya posees este artículo.' };

    if (window.dataManager.state.coins >= item.price) {
      window.dataManager.subtractCoins(item.price);
      window.dataManager.unlockItem(id);
      if (window.gameAudio) window.gameAudio.playBuy();
      return { success: true, msg: `¡Compraste ${item.name}!` };
    } else {
      return { success: false, msg: 'Monedas insuficientes.' };
    }
  }

  equipItem(id) {
    const item = this.getItem(id);
    if (!item) return false;

    // Check if player actually owns it
    const isUnlocked = window.dataManager.state.unlockedItems.includes(id);
    if (!isUnlocked) return false;

    window.dataManager.equipItem(item.category, id);
    return true;
  }

  unequipItem(category) {
    // Only optional items can be unequipped
    if (['ropa', 'arma', 'mochila'].includes(category)) {
      return false; // required
    }
    window.dataManager.equipItem(category, null);
    return true;
  }
}

// Global instance
const shopSystem = new ShopSystem();
window.shopSystem = shopSystem;
