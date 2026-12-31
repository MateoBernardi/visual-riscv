import { h, clear, safeStorage } from './dom.js';
import { HOME, LESSONS } from '../content/index.js';

/**
 * Pantalla de inicio: la placa a sangre y el texto directamente sobre el fondo.
 * callbacks: { onPath(pathId), onLesson(lessonId) }   pathId: 'entender' | 'construir' | 'simular' | 'verificacion' | 'debug'
 */
export function createHome(root, cb = {}) {
  const store = safeStorage();
  const go = (id) => () => cb.onPath && cb.onPath(id);
  const resume = h('button', { class: 'hm-resume', type: 'button', hidden: true });
  clear(root);
  root.append(h('div', { class: 'hm' },
    h('div', { class: 'hm-text' },
      h('h1', {}, HOME.title),
      h('p', { class: 'hm-lead' }, HOME.tagline),
      h('div', { class: 'hm-cta' },
        h('button', { class: 'btn primary big', type: 'button', onclick: go('entender') }, 'Empezar'),
        h('button', { class: 'btn big', type: 'button', onclick: go('simular') }, 'Abrir el simulador')),
      resume),
    h('div', { class: 'hm-bottom' },
      h('div', { class: 'hm-paths' }, HOME.paths.map((p) => h('button', { class: 'hm-path p-' + p.id, type: 'button', onclick: go(p.id) }, h('b', {}, p.title), h('span', {}, p.text)))),
      h('div', { class: 'hm-facts' }, HOME.facts.map((f) => h('span', { class: 'hm-fact' }, h('b', {}, f.k), f.v ? ' ' + f.v : null)),
        h('a', { href: HOME.repo.href, target: '_blank', rel: 'noopener' }, HOME.repo.label + ' ↗')))));
  function update() {
    const l = LESSONS.find((x) => x.id === store.get('vr-last-lesson'));
    resume.hidden = !l;
    if (l) { resume.textContent = 'Seguí en: ' + l.title + ' ›'; resume.onclick = () => cb.onLesson && cb.onLesson(l.id); }
  }
  update();
  return { update };
}
