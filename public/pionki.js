// pionki.js

export class Pionek {
  constructor({ typ, img, siła, zasięg }) {
    this.typ = typ;
    this.img = img;
    this.siła = siła;
    this.zasięg = zasięg;
  }

  render() {
    const el = document.createElement('div');
    el.classList.add('pionek');
    el.style.backgroundImage = `url(${this.img})`;
    el.title = `${this.typ} (Siła: ${this.siła}, Zasięg: ${this.zasięg})`;
    return el;
  }
}

// Przykładowe pionki
export const Knight = new Pionek({
  typ: 'Rycerz',
  img: 'assets/rycerz.png',
  siła: 10,
  zasięg: 1
});

export const Archer = new Pionek({
  typ: 'Łucznik',
  img: 'assets/lucznik.png',
  siła: 6,
  zasięg: 3
});
