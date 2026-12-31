import { h, clear } from './dom.js';
import { glossify } from './glossary.js';
import { EVENT_THEORY, ALTERNATIVES } from '../content/index.js';
import { NOTABLE, notableOf, nextEvent } from './trace.js';

const asmAt = (snap, s) => { const o = snap.stages[s]; return o && o.kind !== 'bubble' && o.id != null ? o.asm : null; };
const prose = (html) => glossify(h('div', { class: 'prose', html }));

/**
 * Panel "Qué pasa en este ciclo" del simulador.
 * callbacks: { onAlternatives(blockId) }
 * update({ snap, example, trace })
 */
export function createCyclePanel(root, cb = {}) {
  const box = h('div', { class: 'cyc-panel', 'aria-live': 'polite' });
  root.append(box);
  let key = null;

  function nextText(snap, trace) {
    if (snap.halted) return 'El programa terminó. Mirá la pestaña Verificación o volvé a cualquier ciclo.';
    const n = nextEvent(trace, snap.cycle);
    if (!n) return 'No quedan eventos: las instrucciones que faltan terminan sin demoras.';
    const what = NOTABLE[n.type].label;
    return n.cycle === snap.cycle + 1 ? `En el próximo ciclo: ${what}.` : `Próximo evento: ${what}, en el ciclo ${n.cycle}.`;
  }

  function update({ snap, example, trace = [] }) {
    const steps = ((example && example.steps) || []).filter((s) => s.cycle === snap.cycle);
    const ev = notableOf(snap), th = ev && EVENT_THEORY[ev.type];
    const next = nextText(snap, trace);
    const k = [snap.cycle, example && example.id, ev && ev.type, snap.halted, asmAt(snap, 'ID'), asmAt(snap, 'EX'), next].join('|');
    if (k === key) return;
    key = k;
    const title = snap.halted ? 'El CPU se detuvo' : th ? th.title : snap.cycle === 0 ? 'Entra la primera instrucción' : 'El pipeline avanza';
    let body;
    if (steps.length) body = steps.map((s) => s.note).join('');
    else if (th) body = typeof th.what === 'function' ? th.what(ev, snap) : th.what;
    else {
      const id = asmAt(snap, 'ID'), wb = asmAt(snap, 'WB'), parts = [];
      const c = (t) => { const e = document.createElement('code'); e.textContent = t; return e.outerHTML; };
      if (id) parts.push(`${c(id)} está en ID.`);
      if (wb) parts.push(`${c(wb)} termina en WB.`);
      body = `<p>${snap.halted ? 'La última instrucción llegó a WB.' : 'Cada instrucción pasó a la etapa siguiente, sin conflictos.'} ${parts.join(' ')}</p>`;
    }
    const block = ev && (ev.block || (th && th.block));
    clear(box).append(
      h('span', { class: 'cy-n' }, `Ciclo ${snap.cycle}`),
      h('h2', {}, title),
      prose(body),
      h('p', { class: 'cy-next' }, h('b', {}, 'Qué sigue: '), next));
    const more = (t, html) => h('details', { class: 'fold' }, h('summary', {}, t), prose(html));
    if (th && th.resolver) box.append(more('¿Cómo se resuelve?', th.resolver.html));
    if (th && th.why) box.append(more('¿Por qué se hace así?', th.why + (th.cost ? `<p><b>Costo:</b> ${th.cost}</p>` : '')));
    if (block && ALTERNATIVES[block] && cb.onAlternatives) box.append(h('button', { class: 'btn small ghost', type: 'button', onclick: () => cb.onAlternatives(block) }, 'Ver otras soluciones'));
    const sc = box.closest('.panel'); if (sc) sc.scrollTop = 0;
  }
  return { update };
}
