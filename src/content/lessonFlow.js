// lessonFlow.js - cómo se recorre cada lección paso a paso, con la simulación al lado. Sin DOM.
//
// El texto largo vive en lessons.js (sections); acá está el ritmo:
//   { recap: [término del glosario], quiz?, extra?: [paso], steps: [{ sum, cycle, focus }] }
// - recap: conceptos previos que se pueden abrir sin salir de la lección.
// - quiz: { title, q, cycle, focus, sum, opts: [{ t, ok?, fb }] }  pregunta para predecir antes de ver la respuesta.
// - extra: pasos propios { title, html, sum, cycle, focus } que van entre la pregunta y las secciones.
// - steps: uno por cada sección de la lección, en el mismo orden. `sum` queda a la vista cuando el paso ya se vio.
// `cycle` es el ciclo del ejemplo de la lección que muestra la placa en ese paso (null = no cambia).
// tests/content.test.js comprueba que los ciclos existan y no retrocedan.
export const LESSON_FLOW = {
  // ============================================================ ENTENDER
  isa: {
    recap: [],
    quiz: {
      title: '¿Qué puede cambiar entre dos CPUs?', cycle: 0, focus: 'control', sum: 'Cambia cuánto tarda, no el resultado.',
      q: 'Dos CPUs distintos cumplen RV32I. ¿Qué puede ser diferente al correr el mismo programa?',
      opts: [
        { t: 'Cuántos ciclos tarda', ok: true, fb: 'Sí. El tiempo depende de la microarquitectura; el resultado, de la ISA.' },
        { t: 'El resultado de una suma', fb: 'No: eso lo fija la ISA, y tiene que dar igual en los dos.' },
        { t: 'Qué instrucción es cada código', fb: 'No: la codificación es parte de la ISA. Si cambiara, no correrían el mismo binario.' },
      ],
    },
    steps: [
      { sum: 'La microarquitectura cambia cuándo pasan las cosas, nunca qué resultado dan.', cycle: 1, focus: 'control' },
      { sum: 'Lo que no implementás también necesita un comportamiento definido.', cycle: 1, focus: 'illegal' },
      { sum: 'rs1, rs2 y rd están siempre en los mismos bits: se pueden leer antes de decodificar.', cycle: 2, focus: 'regfile' },
    ],
  },
  sistema: {
    recap: ['Debug unit', 'UART 8N1'],
    quiz: {
      title: '¿Quién entiende los comandos?', cycle: 0, focus: 'uart', sum: 'Cada bloque sabe una sola cosa.',
      q: 'La PC manda un comando por el cable. ¿Por qué conviene que la UART no lo interprete?',
      opts: [
        { t: 'Para poder probar cada bloque solo', ok: true, fb: 'Sí. La UART mueve bytes y la debug unit los entiende: cada una se prueba por separado.' },
        { t: 'Porque la spec de RISC-V lo prohíbe', fb: 'La spec no habla de la UART: es una decisión de diseño tuya.' },
      ],
    },
    steps: [
      { sum: 'PC → UART → debug unit → CPU, y cada bloque se prueba solo.', cycle: 0, focus: 'debug' },
      { sum: 'La frecuencia se busca implementando, y todo queda parametrizado por ella.', cycle: 0, focus: 'clkrst' },
      { sum: 'Si el dato llega en el mismo ciclo o en el siguiente se decide antes de diseñar IF y MEM.', cycle: 0, focus: 'imem' },
    ],
  },
  pipeline: {
    recap: ['Microarquitectura'],
    quiz: {
      title: '¿Cuántas terminan por ciclo?', cycle: 0, focus: 'pc', sum: 'Hasta una por ciclo, aunque cada una tarde cinco.',
      q: 'Una instrucción tarda cinco ciclos en cruzar el pipeline. Con el pipeline lleno, ¿cuántas terminan?',
      opts: [
        { t: 'Hasta una por ciclo', ok: true, fb: 'Sí. Hay cinco en vuelo y en cada ciclo sale la que está en WB.' },
        { t: 'Una cada cinco ciclos', fb: 'Eso pasaría si esperaras a que salga una para meter la siguiente.' },
        { t: 'Cinco por ciclo', fb: 'Hay cinco en vuelo, pero solo termina la que está en WB.' },
      ],
    },
    steps: [
      { sum: 'Cinco etapas, cinco instrucciones en vuelo, y un ciclo tan corto como la etapa más lenta.', cycle: 4, focus: 'ifid' },
      { sum: 'WB usa el rd que viajó con su instrucción, no el de la que está en ID.', cycle: 5, focus: 'memwb' },
      { sum: 'Memorias separadas y un banco con bypass evitan los hazards estructurales.', cycle: 6, focus: 'regfile' },
    ],
  },
  forwarding: {
    recap: ['Registro de pipeline', 'Hazard RAW'],
    quiz: {
      title: 'El dato existe, pero no está escrito', cycle: 4, focus: 'regfile', sum: 'Se avanza y se toma el dato del registro de pipeline.',
      q: 'El <code>add x3, x1, x2</code> está en ID y necesita x2, que recién va por MEM. ¿Qué conviene hacer?',
      opts: [
        { t: 'Avanzar y tomarlo del registro de pipeline', ok: true, fb: 'Sí. El valor ya está calculado: alcanza con llevarlo hasta la ALU.' },
        { t: 'Frenar hasta que se escriba', fb: 'Funciona, pero cuesta ciclos en casi todas las dependencias.' },
        { t: 'Leer x2 del banco igual', fb: 'Leería el valor viejo: x2 todavía no se escribió.' },
      ],
    },
    steps: [
      { sum: 'Esperar a la escritura costaría 2 o 3 ciclos por dependencia.', cycle: 4, focus: 'regfile' },
      { sum: 'Tres fuentes: EX/MEM, MEM/WB y el bypass del banco. Gana la más reciente.', cycle: 5, focus: 'forward' },
      { sum: 'No cuesta ciclos, pero suma un mux justo en el camino crítico.', cycle: 6, focus: 'fwdMuxB' },
    ],
  },
  'load-use': {
    recap: ['Forwarding', 'Burbuja'],
    quiz: {
      title: '¿Qué hace el pipeline ahora?', cycle: 4, focus: 'idex', sum: 'El dato del load llega un ciclo tarde.',
      q: 'El <code>lw</code> está en EX y el <code>addi</code>, en ID, necesita su dato. ¿Qué pasa en el próximo ciclo?',
      opts: [
        { t: 'Frena un ciclo', ok: true, fb: 'Sí. El dato todavía no existe: hay que esperar un ciclo.' },
        { t: 'Sigue: el dato ya está', fb: 'Todavía no: el dato del lw recién aparece al final de MEM.' },
        { t: 'El compilador lo evita', fb: 'Eso era el load delay slot del MIPS I. RISC-V no lo permite: lo resuelve el hardware.' },
      ],
    },
    extra: [
      { title: 'Frenar un ciclo', html: '<p>Hazard congeló PC e IF/ID y metió una burbuja en ID/EX. El <code>addi</code> sigue en ID y el <code>lw</code> ya está en MEM, leyendo el 42.</p>', sum: 'PC e IF/ID se congelan y entra una burbuja.', cycle: 5, focus: 'idex' },
      { title: 'Adelantar el dato', html: '<p>El <code>lw</code> llegó a WB y el <code>addi</code> entra a EX. Forward elige MEM/WB, y el 42 va directo a la ALU sin esperar al banco de registros.</p>', sum: 'El 42 pasa de MEM/WB a la ALU por el mux A.', cycle: 6, focus: 'forward' },
    ],
    steps: [
      { sum: 'Frenar, adelantar desde MEM o dejarlo al compilador (RISC-V no lo permite).', cycle: 6, focus: 'fwdMuxA' },
      { sum: 'Con stall el reloj sube de 60 a 70 MHz: ganó en todos los programas.', cycle: 6, focus: 'alu' },
      { sum: 'Comparar los campos crudos frena de más, pero acá casi nunca pasa.', cycle: 6, focus: 'hazard' },
    ],
  },
  saltos: {
    recap: ['Hazard de control', 'Burbuja'],
    quiz: {
      title: 'Dos instrucciones de más', cycle: 4, focus: 'branch', sum: 'Se descartan: todavía no escribieron nada.',
      q: 'El <code>beq</code> se toma en EX, pero ya entraron dos instrucciones detrás. ¿Qué se hace con ellas?',
      opts: [
        { t: 'Descartarlas', ok: true, fb: 'Sí. Están en IF e ID: todavía no escribieron nada.' },
        { t: 'Dejarlas terminar', fb: 'Eso sería un delay slot, y RISC-V no tiene.' },
        { t: 'Deshacer lo que escribieron', fb: 'No hace falta: están en IF e ID, así que no llegaron a escribir.' },
      ],
    },
    extra: [
      { title: 'Dos burbujas', html: '<p>Las dos instrucciones del camino equivocado se convirtieron en burbujas y el PC ya cargó el destino del salto. Esos dos ciclos son el costo del salto tomado.</p>', sum: 'Un salto tomado que se resuelve en EX cuesta 2 ciclos.', cycle: 5, focus: 'flush' },
    ],
    steps: [
      { sum: 'En EX cuesta 2 ciclos, en ID cuesta 1 y predecir puede costar 0.', cycle: 5, focus: 'branch' },
      { sum: 'Descartar no deja rastro porque nada llegó a escribir.', cycle: 5, focus: 'flush' },
      { sum: 'Primero medí cuántos ciclos se pierden en saltos.', cycle: 7, focus: 'branch' },
    ],
  },
  traps: {
    recap: ['Alineación', 'Flush'],
    quiz: {
      title: '¿Qué pasa con lo anterior?', cycle: 5, focus: 'trap', sum: 'Lo anterior a la falla siempre termina.',
      q: 'El <code>lw</code> de EX apunta a una dirección desalineada. ¿Qué pasa con el <code>sw</code> que va adelante, en MEM?',
      opts: [
        { t: 'Termina normalmente', ok: true, fb: 'Sí. Es anterior a la falla, así que tiene que completarse.' },
        { t: 'Se cancela junto con el lw', fb: 'No: en una excepción precisa, todo lo anterior se completa.' },
        { t: 'Depende de si ya escribió', fb: 'El resultado no puede depender del momento: lo anterior termina siempre.' },
      ],
    },
    steps: [
      { sum: 'Lo anterior termina, la que falla no escribe y nada posterior se ejecuta.', cycle: 6, focus: 'trap' },
      { sum: 'Cada causa se detecta donde está la información, pero se actúa en una sola etapa.', cycle: 6, focus: 'illegal' },
      { sum: 'Lo que no definís, una herramienta formal lo encuentra.', cycle: 7, focus: 'trap' },
      { sum: 'Se pausa con un enable, nunca cortando el reloj.', cycle: 7, focus: 'clkrst' },
    ],
  },
  'debug-uart': {
    recap: ['FSM', 'Dump'],
    quiz: {
      title: '¿Cuándo leer el estado?', cycle: 4, focus: 'debug', sum: 'Con el CPU congelado, para tener una foto coherente.',
      q: 'Volcar el estado por la UART tarda muchos miles de ciclos. ¿Cuándo conviene hacerlo?',
      opts: [
        { t: 'Con el CPU congelado', ok: true, fb: 'Sí. Todas las palabras del volcado son del mismo ciclo.' },
        { t: 'Mientras corre', fb: 'Mezclarías valores de ciclos distintos en el mismo volcado.' },
      ],
    },
    steps: [
      { sum: 'Comandos de un byte, y una respuesta por comando.', cycle: 6, focus: 'debug' },
      { sum: 'El divisor es entero: calculá el error para tu reloj.', cycle: 6, focus: 'uart' },
      { sum: 'Una cola desacopla los ritmos y dos flip-flops sincronizan la línea RX.', cycle: 6, focus: 'uart' },
    ],
  },
  rendimiento: {
    recap: ['CPI', 'Camino crítico'],
    quiz: {
      title: '¿Es una mejora?', cycle: 10, focus: 'alu', sum: 'Menos ciclos no alcanza si cada ciclo dura más.',
      q: 'Un cambio baja el CPI un 8 %, pero también baja la frecuencia un 15 %. ¿Conviene?',
      opts: [
        { t: 'No: el programa tarda más', ok: true, fb: 'Sí. 0,92 ÷ 0,85 da 1,08: tarda un 8 % más.' },
        { t: 'Sí: usa menos ciclos', fb: 'Usa menos ciclos, pero más largos: en total tarda un 8 % más.' },
      ],
    },
    steps: [
      { sum: 'Mirá el CPI separado por causa, y siempre con la frecuencia al lado.', cycle: 12, focus: 'branch' },
      { sum: 'Revisá cómo se implementó cada memoria: define latencia y reset.', cycle: 12, focus: 'dmem' },
    ],
  },

  // ============================================================ CONSTRUIR
  'build-isa': {
    recap: ['RV32I'],
    steps: [
      { sum: 'RV32I sin CSRs, con un trap para lo que queda afuera.', cycle: 1, focus: 'illegal' },
      { sum: 'Una tabla de codificación y una de inmediatos, hechas desde la spec.', cycle: 1, focus: 'control' },
      { sum: 'Si vas a usar riscv-formal, agregá RVFI mientras escribís el CPU.', cycle: 1, focus: 'memwb' },
    ],
  },
  'build-monociclo': {
    recap: ['Registro de pipeline', 'Burbuja'],
    steps: [
      { sum: 'Con un monociclo que anda, cualquier diferencia es culpa del pipeline.', cycle: 0, focus: 'alu' },
      { sum: 'Reset, enable, flush y stall: las mismas reglas en las cuatro fronteras.', cycle: 4, focus: 'idex' },
    ],
  },
  'build-hazards': {
    recap: ['Forwarding', 'Stall', 'Flush'],
    steps: [
      { sum: 'Las unidades solo deciden; los muxes y registros están en el datapath.', cycle: 5, focus: 'forward' },
      { sum: 'Cuidado con x0, con reg_write y con la prioridad de EX/MEM.', cycle: 5, focus: 'fwdMuxB' },
      { sum: 'Cada mejora cambia ciclos y frecuencia: medí las dos.', cycle: 6, focus: 'hazard' },
    ],
  },
  'build-memorias': {
    recap: ['Byte lanes', 'Alineación'],
    steps: [
      { sum: 'BRAM: grande, pero un ciclo después. LUTRAM: en el mismo ciclo, pero gasta LUTs.', cycle: 4, focus: 'dmem' },
      { sum: 'sb y sh necesitan habilitación por byte; los loads extienden el signo o ceros.', cycle: 6, focus: 'dmem' },
    ],
  },
  'build-debug': {
    recap: ['Debug unit', 'Dump'],
    steps: [
      { sum: 'Pocos comandos y una respuesta para cada uno, con los casos borde pensados.', cycle: 6, focus: 'debug' },
      { sum: 'Dirección → palabra, siempre agregando al final.', cycle: 6, focus: 'debug' },
      { sum: 'Interfaz, protocolo y puerto serie, cada uno por su lado.', cycle: 6, focus: 'uart' },
    ],
  },
  'build-timing': {
    recap: ['Camino crítico', 'Slack'],
    steps: [
      { sum: 'Un camino sin restricción "pasa" sin haberse mirado.', cycle: 0, focus: 'clkrst' },
      { sum: 'Implementá subiendo la frecuencia hasta que falle.', cycle: 0, focus: 'clkrst' },
      { sum: 'El camino crítico te dice qué decisión está costando.', cycle: 6, focus: 'alu' },
    ],
  },
  'build-verif': {
    recap: ['riscv-formal', 'Mutante'],
    steps: [
      { sum: 'De las propiedades formales por módulo hasta la placa.', cycle: 0, focus: 'memwb' },
      { sum: 'Compará contra la spec, Sail o el propio RTL, no contra valores a mano.', cycle: 0, focus: 'memwb' },
      { sum: 'Inyectá errores a propósito y exigí que las pruebas fallen.', cycle: 0, focus: 'memwb' },
    ],
  },
};

/** Pasos completos de una lección: pregunta, pasos propios y secciones, con la misma forma. */
export function lessonSteps(lesson) {
  const f = LESSON_FLOW[lesson.id] || {};
  const out = [];
  if (f.quiz) out.push({ ...f.quiz, quiz: true });
  for (const e of f.extra || []) out.push(e);
  (lesson.sections || []).forEach((s, i) => out.push({ title: s.heading, html: s.html, sum: '', cycle: null, focus: lesson.focus, ...(f.steps || [])[i] }));
  return out;
}
export const lessonRecap = (lesson) => (LESSON_FLOW[lesson.id] || {}).recap || [];
