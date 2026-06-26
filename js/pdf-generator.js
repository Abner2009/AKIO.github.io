// js/pdf-generator.js

class PDFGenerator {
  generatePDF(type, customConfig = null) {
    // Check if jsPDF is loaded
    if (!window.jspdf || !window.jspdf.jsPDF) {
      alert("Error: Biblioteca de PDF (jsPDF) no cargada. Verifica tu conexión a internet.");
      return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    let config = {
      title: "Ejercicios de Multiplicación",
      subtitle: "Ficha de Práctica",
      tables: [1, 2, 3, 4, 5],
      count: 30,
      difficulty: "facil", // facil, medio, dificil
      color: [168, 230, 207], // green pastel [R, G, B]
      themeName: "Bosque Mágico",
      includeAnswers: true
    };

    // Set configuration based on template type or custom config
    if (customConfig) {
      config = { ...config, ...customConfig };
    } else {
      switch (type) {
        case 'bosque':
          config.title = "Ficha Comercio: Bosque Mágico";
          config.subtitle = "Tablas del 1 al 5";
          config.tables = [1, 2, 3, 4, 5];
          config.count = 30;
          config.difficulty = "facil";
          config.color = [168, 230, 207]; // mint green pastel
          config.themeName = "Bosque Mágico";
          break;
        case 'oceano':
          config.title = "Ficha Comercio: Océano";
          config.subtitle = "Tablas del 6 al 8";
          config.tables = [6, 7, 8];
          config.count = 30;
          config.difficulty = "facil";
          config.color = [117, 230, 218]; // sky blue pastel
          config.themeName = "Océano de Multiplicación";
          break;
        case 'sombras':
          config.title = "Ficha Comercio: Sombras";
          config.subtitle = "Tablas 9, 10 y Prioridades";
          config.tables = [9, 10];
          config.count = 30;
          config.difficulty = "medio";
          config.color = [232, 215, 241]; // lavender pastel
          config.themeName = "Reino de las Sombras";
          break;
        case 'galaxia':
          config.title = "Ficha Comercio: Galaxia López";
          config.subtitle = "Multiplicaciones Complejas y Combinadas";
          config.tables = [8, 9, 10, 11, 12];
          config.count = 30;
          config.difficulty = "dificil";
          config.color = [243, 213, 192]; // peach/apricot pastel
          config.themeName = "Galaxia Infinita";
          break;
        case 'desafio':
          config.title = "Gran Desafío Comercialino";
          config.subtitle = "Tablas del 1 al 10 - Examen General";
          config.tables = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
          config.count = 45;
          config.difficulty = "medio";
          config.color = [255, 249, 166]; // light yellow pastel
          config.themeName = "Prueba de Maestría";
          break;
      }
    }

    // 1. Generate equations and answers
    const exercises = this.generateExercises(config);

    // 2. Draw Sheet Page
    this.drawPageHeader(doc, config);
    this.drawStudentInfo(doc);
    this.drawExercisesGrid(doc, exercises, false);
    this.drawPageFooter(doc, 1, config.includeAnswers ? 2 : 1);

    // 3. Draw Answer Key Page if requested
    if (config.includeAnswers) {
      doc.addPage();
      this.drawAnswerKeyHeader(doc, config);
      this.drawExercisesGrid(doc, exercises, true);
      this.drawPageFooter(doc, 2, 2);
    }

    // 4. Download file
    const filename = `${config.title.toLowerCase().replace(/ /g, "_")}.pdf`;
    doc.save(filename);
  }

  generateExercises(config) {
    const list = [];
    const used = new Set();

    while (list.length < config.count) {
      let equation = "";
      let answer = 0;

      if (config.difficulty === "facil") {
        // A x B
        const a = config.tables[Math.floor(Math.random() * config.tables.length)];
        const b = Math.floor(Math.random() * 10) + 1; // 1..10
        equation = `${a} x ${b}`;
        answer = a * b;
      } else if (config.difficulty === "medio") {
        // mix of normal multiplication, slightly higher (up to 12), and simple addition/subtraction
        if (Math.random() < 0.6) {
          const a = config.tables[Math.floor(Math.random() * config.tables.length)];
          const b = Math.floor(Math.random() * 12) + 1; // 1..12
          equation = `${a} x ${b}`;
          answer = a * b;
        } else {
          // (a x b) + c or (a x b) - c
          const a = Math.floor(Math.random() * 5) + 2; // 2..6
          const b = Math.floor(Math.random() * 5) + 3; // 3..7
          const c = Math.floor(Math.random() * 9) + 2; // 2..10
          if (Math.random() > 0.5) {
            equation = `(${a} x ${b}) + ${c}`;
            answer = (a * b) + c;
          } else {
            equation = `(${a} x ${b}) - ${c}`;
            answer = (a * b) - c;
          }
        }
      } else {
        // dificil: complex operations (parentheses, combined)
        const type = Math.floor(Math.random() * 3);
        if (type === 0) {
          // a x (b + c)
          const a = Math.floor(Math.random() * 5) + 3; // 3..7
          const b = Math.floor(Math.random() * 5) + 1; // 1..5
          const c = Math.floor(Math.random() * 5) + 1; // 1..5
          equation = `${a} x (${b} + ${c})`;
          answer = a * (b + c);
        } else if (type === 1) {
          // combined: a x b - c
          const a = Math.floor(Math.random() * 8) + 4; // 4..11
          const b = Math.floor(Math.random() * 6) + 4; // 4..9
          const c = Math.floor(Math.random() * 15) + 2; // 2..16
          equation = `${a} x ${b} - ${c}`;
          answer = a * b - c;
        } else {
          // complex double digit multiplication
          const a = Math.floor(Math.random() * 5) + 11; // 11..15
          const b = Math.floor(Math.random() * 9) + 3; // 3..11
          equation = `${a} x ${b}`;
          answer = a * b;
        }
      }

      // Avoid duplicates where possible
      if (!used.has(equation) || list.length > 100) {
        used.add(equation);
        list.push({ equation, answer });
      }
    }

    return list;
  }

  drawPageHeader(doc, config) {
    const pastelColor = config.color;
    
    // Header Banner
    doc.setFillColor(pastelColor[0], pastelColor[1], pastelColor[2]);
    doc.roundedRect(15, 15, 180, 28, 4, 4, "F");
    
    // Header Text
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.setTextColor(50, 50, 50); // Dark grey text
    doc.text(config.title.toUpperCase(), 22, 27);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(80, 80, 80);
    doc.text(`Temática: ${config.themeName} | ${config.subtitle}`, 22, 37);

    // Decorative title ribbon side element
    doc.setFillColor(255, 255, 255, 0.4);
    doc.roundedRect(150, 20, 35, 18, 2, 2, "F");
    doc.setFontSize(9);
    doc.setTextColor(60, 60, 60);
    doc.text("Comercio", 154, 27);
    doc.text("N°39", 154, 33);
  }

  drawAnswerKeyHeader(doc, config) {
    const pastelColor = config.color;
    
    // Header Banner
    doc.setFillColor(pastelColor[0], pastelColor[1], pastelColor[2]);
    doc.roundedRect(15, 15, 180, 22, 4, 4, "F");
    
    // Header Text
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.setTextColor(50, 50, 50);
    doc.text(`CLAVE DE RESPUESTAS (Para Padres)`, 22, 26);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(80, 80, 80);
    doc.text(`Respuestas correctas de la ficha: ${config.title}`, 22, 32);
  }

  drawStudentInfo(doc) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(60, 60, 60);
    
    // Student fields
    doc.text("Nombre del Estudiante: _______________________________", 18, 55);
    doc.text("Fecha: ______________", 130, 55);
    doc.text("Aciertos: _____ / _____", 18, 64);
    
    // Border line separators
    doc.setDrawColor(220, 220, 220);
    doc.setLineWidth(0.5);
    doc.line(15, 72, 195, 72);
  }

  drawExercisesGrid(doc, exercises, showAnswers) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(12);
    doc.setTextColor(40, 40, 40);

    const startX = 20;
    const startY = showAnswers ? 50 : 85;
    const colWidth = 60;
    const rowHeight = 13;
    const colsCount = 3;

    exercises.forEach((item, index) => {
      const col = index % colsCount;
      const row = Math.floor(index / colsCount);

      const x = startX + col * colWidth;
      const y = startY + row * rowHeight;

      // Draw number prefix e.g. "1) "
      doc.setFont("helvetica", "bold");
      doc.setTextColor(150, 150, 150);
      doc.setFontSize(10);
      doc.text(`${index + 1})`, x, y);

      // Draw math text e.g. "5 x 7 = "
      doc.setFont("helvetica", "normal");
      doc.setTextColor(50, 50, 50);
      doc.setFontSize(13);
      doc.text(`  ${item.equation} = `, x + 3, y);

      // Draw answer or line space
      if (showAnswers) {
        doc.setFont("helvetica", "bold");
        doc.setTextColor(34, 139, 34); // Forest green for answers
        doc.text(` ${item.answer}`, x + colWidth - 23, y);
      } else {
        doc.setFont("helvetica", "normal");
        doc.setTextColor(200, 200, 200);
        doc.text("______", x + colWidth - 25, y - 1);
      }
    });
  }

  drawPageFooter(doc, currentPage, totalPages) {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(9);
    doc.setTextColor(150, 150, 150);
    
    doc.text("Colegio Gerardo Patiño López N°39 - Comercio - ¡Comercialinos en acción!", 18, 285);
    doc.text(`Página ${currentPage} de ${totalPages}`, 175, 285);
  }
}

// Global instance
const pdfGenerator = new PDFGenerator();
window.pdfGenerator = pdfGenerator;
