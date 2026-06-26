// js/math.js

class MathQuestionGenerator {
  generateQuestion(world, level) {
    let questionText = "";
    let correctAnswer = 0;

    switch (world) {
      case 1:
        // World 1: Tables 1 to 5
        ({ questionText, correctAnswer } = this.generateSimpleMultiplication([1, 2, 3, 4, 5], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]));
        break;
      case 2:
        // World 2: Tables 6 to 8
        ({ questionText, correctAnswer } = this.generateSimpleMultiplication([6, 7, 8], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]));
        break;
      case 3:
        // World 3: Table 9, 10 and operations with parentheses
        // Level 25 of world 3 (absolute level 75) is boss, let's mix.
        if (Math.random() < 0.4) {
          ({ questionText, correctAnswer } = this.generateSimpleMultiplication([9, 10], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]));
        } else {
          ({ questionText, correctAnswer } = this.generateParenthesesOperation());
        }
        break;
      case 4:
        // World 4: Complex multiplications, combined operations, and word problems
        const rand = Math.random();
        if (rand < 0.3) {
          ({ questionText, correctAnswer } = this.generateComplexMultiplication());
        } else if (rand < 0.6) {
          ({ questionText, correctAnswer } = this.generateCombinedOperation());
        } else {
          ({ questionText, correctAnswer } = this.generateWordProblem());
        }
        break;
      default:
        ({ questionText, correctAnswer } = this.generateSimpleMultiplication([1, 2, 3, 4, 5], [1, 2, 3, 4, 5]));
    }

    const options = this.generateOptions(correctAnswer);

    return {
      questionText,
      correctAnswer,
      options
    };
  }

  generateSimpleMultiplication(listA, listB) {
    const a = listA[Math.floor(Math.random() * listA.length)];
    const b = listB[Math.floor(Math.random() * listB.length)];
    return {
      questionText: `${a} × ${b}`,
      correctAnswer: a * b
    };
  }

  generateParenthesesOperation() {
    const type = Math.floor(Math.random() * 4);
    let a, b, c;
    let questionText = "";
    let correctAnswer = 0;

    switch (type) {
      case 0:
        // a × (b + c)
        a = Math.floor(Math.random() * 5) + 2; // 2..6
        b = Math.floor(Math.random() * 5) + 1; // 1..5
        c = Math.floor(Math.random() * 5) + 1; // 1..5
        questionText = `${a} × (${b} + ${c})`;
        correctAnswer = a * (b + c);
        break;
      case 1:
        // (a × b) + c
        a = Math.floor(Math.random() * 5) + 2; // 2..6
        b = Math.floor(Math.random() * 8) + 2; // 2..9
        c = Math.floor(Math.random() * 15) + 1; // 1..15
        questionText = `(${a} × ${b}) + ${c}`;
        correctAnswer = (a * b) + c;
        break;
      case 2:
        // a × (b - c)
        a = Math.floor(Math.random() * 5) + 2; // 2..6
        b = Math.floor(Math.random() * 6) + 5; // 5..10
        c = Math.floor(Math.random() * 4) + 1; // 1..4 (b > c)
        questionText = `${a} × (${b} - ${c})`;
        correctAnswer = a * (b - c);
        break;
      case 3:
        // (a - b) × c
        a = Math.floor(Math.random() * 6) + 6; // 6..11
        b = Math.floor(Math.random() * 4) + 1; // 1..4
        c = Math.floor(Math.random() * 8) + 2; // 2..9
        questionText = `(${a} - ${b}) × ${c}`;
        correctAnswer = (a - b) * c;
        break;
    }

    return { questionText, correctAnswer };
  }

  generateComplexMultiplication() {
    // 11x11 to 15x12 or similar
    const listA = [11, 12, 13, 14, 15, 20];
    const listB = [3, 4, 5, 6, 7, 8, 9, 11, 12];
    const a = listA[Math.floor(Math.random() * listA.length)];
    const b = listB[Math.floor(Math.random() * listB.length)];
    return {
      questionText: `${a} × ${b}`,
      correctAnswer: a * b
    };
  }

  generateCombinedOperation() {
    // a × b + c or a × b - c (without parentheses, normal operator hierarchy)
    const a = Math.floor(Math.random() * 8) + 3; // 3..10
    const b = Math.floor(Math.random() * 8) + 3; // 3..10
    const isAdd = Math.random() > 0.5;
    let c = 0;
    let questionText = "";
    let correctAnswer = 0;

    if (isAdd) {
      c = Math.floor(Math.random() * 30) + 5; // 5..35
      questionText = `${a} × ${b} + ${c}`;
      correctAnswer = a * b + c;
    } else {
      c = Math.floor(Math.random() * (a * b - 5)) + 1; // 1.. (a*b-5)
      questionText = `${a} × ${b} - ${c}`;
      correctAnswer = a * b - c;
    }

    return { questionText, correctAnswer };
  }

  generateWordProblem() {
    const problems = [
      {
        template: "Si un comercialino en acción de Comercio tiene {a} cuadernos y cada uno contiene {b} tareas de multiplicación, ¿cuántas tareas tiene en total?",
        math: (a, b) => a * b
      },
      {
        template: "Un barco de la marina de Comercio tiene {a} cañones en cada lado. Si el barco tiene 2 lados, ¿cuántos cañones tiene?",
        math: (a, b) => a * 2,
        fixedB: 2
      },
      {
        template: "En la galaxia de Gerardo Patiño López, {a} naves de Comercio disparan {b} rayos láser cada una. ¿Cuántos rayos disparan en total?",
        math: (a, b) => a * b
      },
      {
        template: "Si un comercialino compra {a} reglas en la cooperativa de Comercio por {b} monedas cada una, ¿cuántas monedas gasta?",
        math: (a, b) => a * b
      },
      {
        template: "Para defender el Colegio Comercio, Akio debe lanzar {a} shurikens de tiza {b} veces. ¿Cuántos shurikens lanzará?",
        math: (a, b) => a * b
      },
      {
        template: "Hay {a} aulas en Comercio N°39 y cada una tiene {b} carpetas de colores pastel. ¿Cuántas carpetas hay en total?",
        math: (a, b) => a * b
      },
      {
        template: "Un comercialino en acción resuelve {a} exámenes con {b} preguntas matemáticas cada uno. ¿Cuántas preguntas resolvió en total?",
        math: (a, b) => a * b
      }
    ];

    const prob = problems[Math.floor(Math.random() * problems.length)];
    const a = Math.floor(Math.random() * 8) + 3; // 3..10
    const b = prob.fixedB !== undefined ? prob.fixedB : Math.floor(Math.random() * 8) + 3; // 3..10

    const questionText = prob.template.replace("{a}", a).replace("{b}", b);
    const correctAnswer = prob.math(a, b);

    return { questionText, correctAnswer };
  }

  generateOptions(correctAnswer) {
    const optionsSet = new Set();
    optionsSet.add(correctAnswer);

    // Keep adding options until we have 4 unique values
    while (optionsSet.size < 4) {
      let offset = 0;
      const optionType = Math.floor(Math.random() * 4);

      if (optionType === 0) {
        // close numbers (+- 1 or 2)
        offset = (Math.random() > 0.5 ? 1 : -1) * (Math.floor(Math.random() * 2) + 1);
      } else if (optionType === 1) {
        // decade shift (+- 10)
        offset = (Math.random() > 0.5 ? 10 : -10);
      } else if (optionType === 2) {
        // multiplication table mistake (e.g. nearby product, like if 7x8=56, give 63 or 49)
        const possibleError = [1, 2, -1, -2, 5, -5];
        const errorVal = possibleError[Math.floor(Math.random() * possibleError.length)];
        offset = errorVal;
      } else {
        // random nearby number
        const maxRange = Math.max(5, Math.floor(correctAnswer * 0.3));
        offset = Math.floor(Math.random() * maxRange * 2) - maxRange;
      }

      const candidate = correctAnswer + offset;

      // Ensure option is positive, not equal to 0, and not already in set
      if (candidate > 0 && candidate !== correctAnswer) {
        optionsSet.add(candidate);
      }
    }

    // Convert to array and shuffle
    const optionsArray = Array.from(optionsSet);
    return this.shuffle(optionsArray);
  }

  shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }
}

const questionGenerator = new MathQuestionGenerator();
window.questionGenerator = questionGenerator;
