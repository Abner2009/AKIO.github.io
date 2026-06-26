// js/story.js

class StorySystem {
  constructor() {
    this.currentScene = null;
    this.currentDialogueIndex = 0;
    this.callback = null;
    this.typingInterval = null;
    
    this.scenes = {
      'intro_juego': {
        background: 'linear-gradient(135deg, #FFF59D, #A8E6CF)', // Peaceful sunny garden
        music: 1,
        dialogues: [
          { speaker: "Narrador", text: "En el patio del Colegio Gerardo Patiño López N°39, más conocido como Comercio, el joven comercialino Akio y su hermano Takuya jugaban alegremente..." },
          { speaker: "Takuya", text: "¡Mira, hermano! Como comercialinos en acción, si junto 3 manzanas de ese árbol y las multiplico por 4, ¡tengo 12 manzanas en total! ¡Las matemáticas son divertidas en Comercio!" },
          { speaker: "Akio", text: "¡Jaja! Así es, Takuya. Los comercialinos somos muy hábiles. Algún día serás el mejor estudiante del colegio." },
          { speaker: "Narrador", text: "De repente, el cielo se oscureció sobre el Colegio Comercio. Del portal de la ignorancia emergió una sombra gigantesca con ojos brillantes..." },
          { speaker: "El Devorador de Números", text: "¡JAJAJA! ¡El orden matemático del Colegio Comercio me pertenece! Me llevaré al pequeño comercialino para robar su poder de cálculo. ¡Adiós!" },
          { speaker: "Takuya", text: "¡Hermano Akio! ¡Ayúdame! ¡Llama a los profesores de Comercio! ¡Tengo miedooo!" },
          { speaker: "Akio", text: "¡¡TAKUYA!! ¡Suéltalo, monstruo cobarde! ¡No te llevarás a mi hermano comercialino!" },
          { speaker: "Narrador", text: "El Devorador desapareció en el portal, dejando caer fragmentos mágicos por el colegio. El portal se cerró, sellado por 4 guardianes..." },
          { speaker: "Akio", text: "¡No me rendiré! ¡Somos comercialinos en acción y las matemáticas son nuestra fuerza! Cruzaré todos los mundos y te salvaré, Takuya!" }
        ]
      },
      'world1_outro': {
        background: 'linear-gradient(135deg, #A8E6CF, #D4F1F4)', // Transition Forest -> Ocean
        music: 1,
        dialogues: [
          { speaker: "Golem de Madera", text: "Graaaar... has demostrado... que los alumnos de Comercio... son invencibles en cálculo..." },
          { speaker: "Narrador", text: "El Golem se desmoronó pacíficamente en hojas y ramas, revelando el primer Fragmento de Comercio: el Fragmento Esmeralda Verde." },
          { speaker: "Akio", text: "¡Lo logré! Tengo el primer fragmento de Comercio. Pero puedo escuchar la voz de Takuya resonando desde el portal..." },
          { speaker: "Takuya (Voz lejana)", text: "¡Akio... el mar es gigante y está lleno de barcos piratas! ¡Como comercialinos en acción, no te rindas!" },
          { speaker: "Akio", text: "El Océano de Comercio me espera. ¡Debo conseguir un barco y cruzar las tormentas!" }
        ]
      },
      'world2_outro': {
        background: 'linear-gradient(135deg, #D4F1F4, #E8D7F1)', // Transition Ocean -> Shadows
        music: 2,
        dialogues: [
          { speaker: "Kraken Matemático", text: "Glup, glup... ninguna mente comercialina había resuelto mis cálculos tan rápido... me hundo..." },
          { speaker: "Narrador", text: "El Kraken se sumergió en las profundidades, liberando el segundo Fragmento de Comercio: el Fragmento Zafiro Azul." },
          { speaker: "Akio", text: "¡Dos fragmentos conmigo! El honor de Comercio N°39 está a salvo. Pero el portal me succiona hacia una dimensión oscura..." },
          { speaker: "Takuya (Voz lejana)", text: "¡Hermano, ten cuidado! El tercer mundo es de sombras... ¡Demuestra tu espíritu de comercialino en acción!" },
          { speaker: "Akio", text: "El Reino de las Sombras. Prepárate, Rey Oscuro. ¡Akio está en camino!" }
        ]
      },
      'world3_outro': {
        background: 'linear-gradient(135deg, #E8D7F1, #F3D5C0)', // Transition Shadows -> Space
        music: 3,
        dialogues: [
          { speaker: "Rey Oscuro", text: "Argh... mis tinieblas matemáticas se desvanecen ante la luz del Colegio Comercio... ¡Imposible!" },
          { speaker: "Narrador", text: "El Rey Oscuro se disolvió en polvo estelar, revelando el tercer Fragmento de Comercio: el Fragmento Amatista Morado." },
          { speaker: "Akio", text: "¡Solo falta uno! Las piezas de Comercio están casi completas. Siento una enorme gravedad... ¿estoy flotando?" },
          { speaker: "Takuya (Voz lejana)", text: "¡Akio! ¡Puedo ver las estrellas! ¡El Devorador me tiene en el centro de la Galaxia Infinita!" },
          { speaker: "Akio", text: "¡Aguanta, hermano! Equiparé mi mejor nave espacial. ¡La batalla final en la Galaxia de Comercio está por comenzar!" }
        ]
      },
      'world4_outro': {
        background: 'linear-gradient(135deg, #F3D5C0, #FFF59D)', // Victory golden theme
        music: 4,
        dialogues: [
          { speaker: "El Devorador de Números", text: "¡¡NOOO!! ¡Las ecuaciones del Colegio Comercio N°39 han sido resueltas! ¡Mi imperio colapsa! ¡¡Aaaargh!!" },
          { speaker: "Narrador", text: "El Devorador de Números explotó en una brillante lluvia de estrellas de colores. La energía oscura desapareció y Takuya fue liberado de su jaula." },
          { speaker: "Takuya", text: "¡¡HERMANOOO!! ¡Sabía que vendrías a salvarme! ¡Los comercialinos de Comercio somos los mejores!" },
          { speaker: "Akio", text: "¡¡TAKUYA!! ¡Qué alivio! Demostramos que los comercialinos en acción nunca retroceden." },
          { speaker: "Narrador", text: "Con el Devorador derrotado y los fragmentos reunidos, el portal se abrió, devolviendo a los hermanos al patio del Gerardo Patiño López N°39." },
          { speaker: "Akio", text: "Las matemáticas y el orgullo de Comercio nos salvaron, Takuya." },
          { speaker: "Takuya", text: "¡Sí! ¡Estudiar en Comercio N°39 es la mejor combinación del mundo! ¡Fin de la Aventura!" }
        ]
      }
    };
  }

  startScene(sceneKey, callback) {
    this.currentScene = this.scenes[sceneKey];
    if (!this.currentScene) {
      if (callback) callback();
      return;
    }
    
    this.currentDialogueIndex = 0;
    this.callback = callback;
    
    // Switch background and show UI
    const storyScreen = document.getElementById('screen-story');
    if (storyScreen) {
      storyScreen.classList.remove('hidden');
      storyScreen.classList.add('active');
    }
    
    const storyPanel = document.getElementById('story-panel');
    storyPanel.style.background = this.currentScene.background;
    storyPanel.classList.remove('hidden');
    
    // Play story BGM if audio is available
    if (window.gameAudio) {
      window.gameAudio.playBgm(this.currentScene.music);
    }
    
    this.renderDialogue();
  }

  renderDialogue() {
    if (this.typingInterval) {
      clearInterval(this.typingInterval);
    }

    const dialogue = this.currentScene.dialogues[this.currentDialogueIndex];
    
    const speakerEl = document.getElementById('story-speaker');
    const textEl = document.getElementById('story-text');
    const avatarEl = document.getElementById('story-avatar');
    
    speakerEl.textContent = dialogue.speaker;
    
    // Set avatar based on speaker name
    avatarEl.innerHTML = '';
    avatarEl.className = 'story-avatar-container';
    
    if (dialogue.speaker === "Akio") {
      avatarEl.classList.add('avatar-akio');
      // Draw Akio stickman head/face in SVG
      avatarEl.innerHTML = `
        <svg viewBox="0 0 100 100" width="80" height="80">
          <circle cx="50" cy="45" r="22" fill="#FFE082" stroke="#555" stroke-width="4" />
          <circle cx="43" cy="42" r="3" fill="#333" />
          <circle cx="57" cy="42" r="3" fill="#333" />
          <path d="M 40 55 Q 50 63 60 55" fill="none" stroke="#333" stroke-width="3" stroke-linecap="round" />
          <path d="M 30 25 L 45 35 M 70 25 L 55 35" stroke="#333" stroke-width="4" stroke-linecap="round" />
        </svg>
      `;
    } else if (dialogue.speaker === "Takuya" || dialogue.speaker === "Takuya (Voz lejana)") {
      avatarEl.classList.add('avatar-takuya');
      avatarEl.innerHTML = `
        <svg viewBox="0 0 100 100" width="80" height="80">
          <circle cx="50" cy="48" r="18" fill="#FFF59D" stroke="#555" stroke-width="4" />
          <circle cx="44" cy="46" r="2.5" fill="#333" />
          <circle cx="56" cy="46" r="2.5" fill="#333" />
          <path d="M 43 56 Q 50 62 57 56" fill="none" stroke="#333" stroke-width="2.5" stroke-linecap="round" />
          <path d="M 35 32 L 44 38 M 65 32 L 56 38" stroke="#FF8A80" stroke-width="3" stroke-linecap="round" />
        </svg>
      `;
    } else if (dialogue.speaker === "El Devorador de Números") {
      avatarEl.classList.add('avatar-devorador');
      avatarEl.innerHTML = `
        <svg viewBox="0 0 100 100" width="80" height="80">
          <circle cx="50" cy="50" r="30" fill="#311B92" stroke="#B388FF" stroke-width="4" />
          <path d="M 35 40 Q 43 32 45 42 M 65 40 Q 57 32 55 42" fill="none" stroke="#B388FF" stroke-width="4" />
          <polygon points="40,42 43,45 40,48" fill="#FF1744" />
          <polygon points="60,42 57,45 60,48" fill="#FF1744" />
          <path d="M 35 65 Q 50 80 65 65" fill="none" stroke="#FF1744" stroke-width="4" stroke-linecap="round" />
          <text x="32" y="32" fill="#B388FF" font-size="10" font-family="monospace">9 x 8</text>
        </svg>
      `;
    } else if (dialogue.speaker === "Golem de Madera") {
      avatarEl.classList.add('avatar-golem');
      avatarEl.innerHTML = `
        <svg viewBox="0 0 100 100" width="80" height="80">
          <rect x="25" y="25" width="50" height="50" rx="10" fill="#8D6E63" stroke="#4E342E" stroke-width="4" />
          <rect x="35" y="40" width="8" height="8" fill="#A8E6CF" />
          <rect x="57" y="40" width="8" height="8" fill="#A8E6CF" />
          <path d="M 40 62 L 60 62" stroke="#4E342E" stroke-width="4" stroke-linecap="round" />
        </svg>
      `;
    } else if (dialogue.speaker === "Kraken Matemático") {
      avatarEl.classList.add('avatar-kraken');
      avatarEl.innerHTML = `
        <svg viewBox="0 0 100 100" width="80" height="80">
          <path d="M 20 60 Q 50 15 80 60" fill="#00ACC1" stroke="#006064" stroke-width="4" />
          <circle cx="40" cy="50" r="5" fill="#FFE082" stroke="#006064" stroke-width="2" />
          <circle cx="60" cy="50" r="5" fill="#FFE082" stroke="#006064" stroke-width="2" />
          <path d="M 30 75 C 32 65 38 65 40 75 C 42 65 48 65 50 75" stroke="#00ACC1" stroke-width="4" fill="none" />
        </svg>
      `;
    } else if (dialogue.speaker === "Rey Oscuro") {
      avatarEl.classList.add('avatar-reyoscuro');
      avatarEl.innerHTML = `
        <svg viewBox="0 0 100 100" width="80" height="80">
          <circle cx="50" cy="52" r="24" fill="#37474F" stroke="#E8D7F1" stroke-width="4" />
          <polygon points="30,30 38,42 50,25 62,42 70,30 65,50 35,50" fill="#FFD54F" stroke="#37474F" stroke-width="2" />
          <circle cx="43" cy="48" r="3" fill="#E8D7F1" />
          <circle cx="57" cy="48" r="3" fill="#E8D7F1" />
          <path d="M 40 60 Q 50 56 60 60" fill="none" stroke="#E8D7F1" stroke-width="3" stroke-linecap="round" />
        </svg>
      `;
    } else {
      // Narrator / other
      avatarEl.classList.add('avatar-narrator');
      avatarEl.innerHTML = `
        <svg viewBox="0 0 100 100" width="80" height="80">
          <circle cx="50" cy="50" r="28" fill="#ECEFF1" stroke="#90A4AE" stroke-width="4" stroke-dasharray="4" />
          <text x="42" y="60" fill="#90A4AE" font-size="32" font-family="serif" font-weight="bold">?</text>
        </svg>
      `;
    }
    
    // Typing effect
    let charIndex = 0;
    textEl.textContent = '';
    
    this.typingInterval = setInterval(() => {
      if (charIndex < dialogue.text.length) {
        textEl.textContent += dialogue.text.charAt(charIndex);
        charIndex++;
      } else {
        clearInterval(this.typingInterval);
        this.typingInterval = null;
      }
    }, 25);
  }

  nextDialogue() {
    // If text is currently typing, skip typing effect and show full text immediately
    if (this.typingInterval) {
      clearInterval(this.typingInterval);
      this.typingInterval = null;
      const dialogue = this.currentScene.dialogues[this.currentDialogueIndex];
      document.getElementById('story-text').textContent = dialogue.text;
      return;
    }
    
    this.currentDialogueIndex++;
    if (this.currentDialogueIndex < this.currentScene.dialogues.length) {
      this.renderDialogue();
    } else {
      this.endScene();
    }
  }

  skipScene() {
    this.endScene();
  }

  endScene() {
    if (this.typingInterval) {
      clearInterval(this.typingInterval);
      this.typingInterval = null;
    }
    
    const storyScreen = document.getElementById('screen-story');
    if (storyScreen) {
      storyScreen.classList.add('hidden');
      storyScreen.classList.remove('active');
    }
    
    document.getElementById('story-panel').classList.add('hidden');
    
    if (this.callback) {
      const cb = this.callback;
      this.callback = null;
      cb();
    }
  }
}

const storySystem = new StorySystem();
window.storySystem = storySystem;
