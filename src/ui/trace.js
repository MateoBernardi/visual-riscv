// Recorrido previo del programa: qué evento notable tiene cada ciclo. Alimenta la línea de ciclos, "Próximo evento" y "Qué sigue".
import { Pipeline } from '../sim/index.js';

// de más a menos importante cuando un ciclo tiene varios
export const NOTABLE = {
  trap: { label: 'trap', tone: 'stall' },
  loadUseStall: { label: 'stall por load-use', tone: 'stall' },
  rawStallNoFwd: { label: 'stall por dependencia', tone: 'stall' },
  falseStall: { label: 'stall falso', tone: 'stall' },
  branchTaken: { label: 'salto tomado', tone: 'jump' },
  jump: { label: 'salto incondicional', tone: 'jump' },
  fwdExMem: { label: 'forwarding desde EX/MEM', tone: 'fwd' },
  fwdMemWb: { label: 'forwarding desde MEM/WB', tone: 'fwd' },
  haltDetected: { label: 'halt detectado', tone: 'halt' },
};
const ORDER = Object.keys(NOTABLE);

/** Evento notable de un snapshot (o null). */
export function notableOf(snap) {
  const types = new Set((snap.events || []).map((e) => e.type));
  const t = ORDER.find((k) => types.has(k));
  return t ? snap.events.find((e) => e.type === t) : null;
}

/** [{ cycle, type|null, halted }] desde el ciclo 0 hasta que el CPU se detiene (o `max`). */
export function traceProgram(words, { forwarding = true, max = 200 } = {}) {
  const p = new Pipeline({ forwarding });
  p.load(words);
  const out = [];
  for (;;) {
    const s = p.snapshot(), ev = notableOf(s);
    out.push({ cycle: s.cycle, type: ev ? ev.type : null, halted: !!s.halted });
    if (s.halted || out.length > max) return out;
    p.step();
  }
}
export const nextEvent = (trace, cycle) => trace.find((t) => t.cycle > cycle && t.type) || null;
