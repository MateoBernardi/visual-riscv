import { h, STAGE_COLORS } from './dom.js';

const NAMES = { IF: 'Búsqueda', ID: 'Decodificación', EX: 'Ejecución', MEM: 'Memoria', WB: 'Escritura' };

/** Tira de etapas sobre la placa: qué instrucción ocupa cada una en este ciclo. */
export function createStageStrip(root) {
  const cells = {};
  root.append(...Object.keys(NAMES).map((s) => {
    const asm = h('span', { class: 'ss-asm mono' }, '—');
    const c = h('div', { class: 'ss-cell', style: { '--c': STAGE_COLORS[s] } }, h('span', { class: 'ss-h' }, h('b', {}, s), h('span', { class: 'ss-n' }, NAMES[s])), asm);
    cells[s] = { c, asm };
    return c;
  }));
  return {
    // quiet: no marca stall ni flush (una pregunta de la lección todavía sin responder)
    update(snap, { quiet = false } = {}) {
      const sg = snap.signals || {};
      for (const [s, { c, asm }] of Object.entries(cells)) {
        const o = snap.stages[s], empty = !o || o.kind === 'bubble' || o.id == null;
        const front = s === 'IF' || s === 'ID';
        const kind = empty ? 'bubble' : !quiet && front && sg.stall ? 'stall' : !quiet && front && sg.redirect ? 'flush' : '';
        const text = empty ? 'burbuja' : o.asm || '?';
        c.className = 'ss-cell' + (kind ? ' ' + kind : '');
        c.title = `${s}: ${text}` + (kind === 'stall' ? ' (frenada)' : kind === 'flush' ? ' (se descarta)' : '');
        const i = text.indexOf(' ');
        asm.replaceChildren(h('span', {}, i < 0 ? text : text.slice(0, i)), h('span', { class: 'ss-args' }, i < 0 ? '' : text.slice(i)));
      }
    },
  };
}
