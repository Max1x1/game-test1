// Figure.js

class Figure {
  constructor({ type, color, x, y }) {
    this.type = type;
    this.color = color; // Dodano kolor, jeśli potrzebny
    this.x = x; // Pozycja X na planszy
    this.y = y; // Pozycja Y na planszy
    this.img = `/images/${color}_${type}.png`;
  }

  static movementRules = [];
  static attackRules = [];

  render() {
    const el = document.createElement('div');
    el.classList.add('pionek');
    el.style.backgroundImage = `url(${this.img})`;
    return el;
  }

  // Użyj tej metody, by przekształcić ruchy
  getTransformedRules(rules) {
    if (this.color === 'white') {
      // Odwróć Y (i opcjonalnie X, jeśli gra jest zorientowana w pionie)
      return rules.map(rule => ({
        dx: rule.dx,
        dy: -rule.dy,
      }));
    }
    return rules;
  }

  getPossibleMoves() {
    //throw new Error('getPossibleMoves must be implemented by subclass');
    return this.getTransformedRules(this.constructor.movementRules);
  }

  getPossibleAttacks() {
    return this.getTransformedRules(this.constructor.attackRules);
  }
}

//-----------------------------------------
// Przykładowe pionki
class Unit extends Figure {
  constructor({ color, x, y }) {
    super({ type: 'unit', color, x, y });
  }
  static movementRules = [
    { dx: 1, dy: 0 },
    { dx: -1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: 0, dy: -1 },
    { dx: 2, dy: 0 },
    { dx: -2, dy: 0 },
    { dx: 0, dy: 2 },
    { dx: 0, dy: -2 },
  ];

  static attackRules = [
    { dx: 1, dy: 1 },
    { dx: -1, dy: 1 },
  ];

}

//-------------------------------------------

class King extends Figure {
  constructor({ color, x, y }) {
    super({ type: 'king', color, x, y });
  }
  static movementRules = [
    { dx: 1, dy: 0 },
    { dx: -1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: 0, dy: -1 },
    { dx: 1, dy: 1 },
    { dx: -1, dy: 1 },
    { dx: 1, dy: -1 },
    { dx: -1, dy: -1 },
  ];

  static attackRules = King.movementRules;

}

//-------------------------------------------

class Knight extends Figure {
  constructor({ color, x, y }) {
    super({ type: 'knight', color, x, y });
  }
  static movementRules = [
    { dx: 1, dy: 0 }, //prawo
    { dx: -1, dy: 0 }, //lewo
    { dx: 0, dy: -1 }, //dół

    { dx: -1, dy: 1 },
    { dx: 0, dy: 1 },
    { dx: 1, dy: 1 },
    //{ dx: -1, dy: 2 },
    { dx: 0, dy: 2 },
    //{ dx: 1, dy: 2 },

  ];

  static attackRules = [
    { dx: 1, dy: 0 }, //prawo
    { dx: -1, dy: 0 }, //lewo
    { dx: 0, dy: -1 }, //dół

    { dx: -1, dy: 1 },
    { dx: 0, dy: 1 },
    { dx: 1, dy: 1 },
    { dx: -1, dy: 2 },
    { dx: 0, dy: 2 },
    { dx: 1, dy: 2 },
  ];

}

//-------------------------------------------

class Archer extends Figure {
  constructor({ color, x, y }) {
    super({ type: 'archer', color, x, y });
  }
  static movementRules = [
    { dx: 1, dy: 0 },
    { dx: -1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: 0, dy: -1 },
    { dx: 2, dy: 0 },
    { dx: -2, dy: 0 },
    { dx: 0, dy: 2 },
    { dx: 0, dy: -2 },
  ];
  static attackRules = [
    { dx: 1, dy: 0 },
    { dx: -1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: 0, dy: -1 },
    { dx: 2, dy: 0 },
    { dx: -2, dy: 0 },
    { dx: 0, dy: 2 },
    { dx: 0, dy: -2 },
  ];

}


export { Figure, Unit, Archer, Knight, King };

//-----------------------------------------

// Eksport dla Node.js (serwer)
if (typeof module !== 'undefined' && typeof module.exports !== 'undefined') {
  module.exports = Figure;
}

// Eksport dla przeglądarki (klient)
if (typeof window !== 'undefined') {
  window.Figure = Figure;
}