// home.js - texto de la pantalla de inicio. Sin DOM.
// HOME = { title, tagline, paths: [{id, title, text}], facts: [{k, v}], repo: {label, href} }
import { REPO } from './repo.js';

export const HOME = {
  title: 'Cómo se construye un CPU RISC-V',
  tagline: 'Qué hay que decidir, por qué, y cómo saber que funciona.',
  paths: [
    { id: 'entender', title: 'Cómo funciona un CPU segmentado', text: 'Nueve lecciones: cada problema de diseño, sus soluciones y cómo elegir.' },
    { id: 'construir', title: 'Construí tu propio RISC-V', text: 'Siete pasos, en el orden en que conviene darlos.' },
    { id: 'verificacion', title: 'Cómo verificar un CPU', text: 'Qué prueba cada capa, de la spec a la placa, y con qué herramientas.' },
    { id: 'debug', title: 'Debug por UART', text: 'Un protocolo para cargar y observar un CPU, byte a byte.' },
  ],
  facts: [
    { k: '70 MHz', v: '' },
    { k: 'CPI 1,34–1,62', v: 'medido en la placa' },
    { k: '45/45', v: 'chequeos de riscv-formal' },
    { k: '39/39', v: 'tests oficiales de RV32I' },
  ],
  repo: { label: 'Ver Repo en GitHub', href: `https://github.com/${REPO.owner}/${REPO.repo}` },
};
