import { createSession } from './physics/session.ts';
import { DT } from './physics/world.ts';
import { showBench } from './render/bench.ts';

const status = document.querySelector('output')!;
const run = document.querySelector<HTMLButtonElement>('#run')!;
const reset = document.querySelector<HTMLButtonElement>('#reset')!;
const frame = document.querySelector<HTMLButtonElement>('#frame')!;

async function start() {
  const session = await createSession();
  const bench = showBench(document.querySelector('canvas')!);
  const gravity = session.gravity.toLocaleString('pt-BR');
  document.querySelector('#parameters')!.textContent = `Gravidade Y: ${gravity} m/s²  ·  Passo: 1/${session.frequency} s`;
  frame.disabled = false;
  frame.onclick = bench.frame;
  let current = session.snapshot();
  let previous = current;
  let last = 0;
  let accumulated = 0;
  let raf = 0;

  function update() {
    const { phase } = current;
    run.disabled = phase === 'solved' || phase === 'failed';
    reset.disabled = phase === 'ready';
    run.textContent = phase === 'running' ? 'Pausar' : phase === 'paused' ? 'Continuar' : 'Executar';
    status.textContent = {
      ready: 'WebGL 2 e Rapier inicializados', running: 'Bola em movimento', paused: 'Simulação pausada',
      solved: 'Bola capturada na bacia', failed: 'Fim da simulação sem captura',
    }[phase];
    bench.render(current, current, 1);
  }

  function animate(now: number) {
    // Câmera lenta 0,5× e no máximo 8 passos por frame, nunca um passo maior.
    accumulated += Math.min(Math.max(now - last, 0) / 2000, 8 * DT);
    last = now;
    while (accumulated >= DT) {
      previous = current;
      session.step();
      current = session.snapshot();
      accumulated -= DT;
      if (current.phase !== 'running') return update();
    }
    bench.render(previous, current, accumulated / DT);
    raf = requestAnimationFrame(animate);
  }

  run.onclick = () => {
    if (current.phase === 'running') {
      cancelAnimationFrame(raf);
      session.pause();
    } else {
      session.run();
      last = performance.now();
      raf = requestAnimationFrame(animate);
    }
    current = previous = session.snapshot();
    update();
  };
  reset.onclick = () => {
    cancelAnimationFrame(raf);
    session.reset();
    accumulated = 0;
    current = previous = session.snapshot();
    update();
  };
  update();
}

try {
  await start();
} catch (error) {
  status.textContent = 'Falha ao iniciar a bancada. Verifique o suporte a WebGL 2 e WebAssembly.';
  console.error(error);
}
