// paralela.mjs — DUAS cargas de medição rodando AO MESMO TEMPO no GPU server
// (mesmo servidor basalt:8310, duas sessões concorrentes), via dois processos SSH
// paralelos. SOMENTE LEITURA/MEDIÇÃO. Numa chamada usa o modelo carregado (Qwen4-35B-A3B);
// na outra pede um modelo NÃO carregado para ver o comportamento de fila (falha honesta).
//
// Uso: node paralela.mjs <rotulo> [arquivo-saida-json]
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const rotulo = process.argv[2] ?? 'paralela';
const arquivoSaida = process.argv[3] ?? `medicao-${rotulo}.json`;
const SERVIDOR = 'gpu';
const PORTA = 8310;
const MODELO_CARREGADO = 'Qwen4-35B-A3B';

const CHAMADA = {
  prompt: 'Escreva uma explicação detalhada de ~200 palavras sobre tok/s, latência e throughput em inferência de LLM.',
  max_tokens: 200,
};

function sshPromise(cmd, timeoutMs) {
  return new Promise((resolve) => {
    const p = spawn('ssh', ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=10', SERVIDOR, cmd],
      { windowsHide: true });
    let saida = ''; let erro = '';
    const t = setTimeout(() => { p.kill(); resolve({ codigo: -1, saida, erro: erro || 'timeout', falha: 'timeout' }); }, timeoutMs);
    p.stdout.on('data', (d) => { saida += d; });
    p.stderr.on('data', (d) => { erro += d; });
    p.on('close', (codigo) => { clearTimeout(t); resolve({ codigo, saida, erro, falha: null }); });
    p.on('error', (e) => { clearTimeout(t); resolve({ codigo: -1, saida, erro: String(e), falha: e.message }); });
  });
}

function vram() {
  return sshPromise('nvidia-smi --query-gpu=index,memory.used,memory.total,utilization.gpu,power.draw --format=csv,noheader,nounits', 30000)
    .then((r) => {
      if (r.falha || r.codigo !== 0) return { erro: r.falha ?? `ssh_${r.codigo}` };
      return { gpu: r.saida.trim().split('\n').map((l) => {
        const [i, usada, total, util, watts] = l.split(',').map((s) => s.trim());
        return { indice: Number(i), usada_mb: Number(usada), total_mb: Number(total), util_pct: Number(util), watts: Number(watts) };
      }) };
    });
}

async function medirSessao(tag, modelo) {
  const corpo = { model: modelo, stream: true, max_tokens: CHAMADA.max_tokens,
    messages: [{ role: 'user', content: CHAMADA.prompt }] };
  const corpoJson = JSON.stringify(corpo).replace(/'/g, `'\\''`);
  const script = `date +%s%3N; curl -s -N -m 120 http://127.0.0.1:${PORTA}/v1/chat/completions -H 'Content-Type: application/json' -d '${corpoJson}' 2>/dev/null | head -c 400000; echo __FIM__; date +%s%3N`;
  const t0 = Date.now();
  const r = await sshPromise(script, 150000);
  const tTotal = Date.now() - t0;
  if (r.falha || r.codigo !== 0) return { sessao: tag, ok: false, erro: r.falha ?? `ssh_saida_${r.codigo}`, bruto_erro: r.erro.slice(0, 200) };
  const linhas = r.saida.split('\n').filter((l) => l.startsWith('data:'));
  let primeiroDeltaMs = null; let tokens = 0; let texto = ''; let erroApi = null;
  for (const l of linhas) {
    const dado = l.slice(5).trim();
    if (dado === '[DONE]') break;
    try {
      const j = JSON.parse(dado);
      if (j.error) { erroApi = JSON.stringify(j.error).slice(0, 200); break; }
      const delta = j.choices?.[0]?.delta?.content;
      if (delta) { if (primeiroDeltaMs === null) primeiroDeltaMs = Date.now() - t0; tokens += 1; texto += delta; }
    } catch { /* parcial */ }
  }
  if (erroApi) return { sessao: tag, ok: false, erro: `api:${erroApi}` };
  if (tokens === 0) return { sessao: tag, ok: false, erro: 'sem_tokens', bytes: r.saida.length, preview: r.saida.slice(0, 200) };
  return { sessao: tag, ok: true, modelo, tokens_out: tokens, ttft_ms: primeiroDeltaMs, tempo_total_ms: tTotal,
    tok_s: Math.round((tokens / (tTotal / 1000)) * 10) / 10, texto_preview: texto.slice(0, 60) };
}

const inicio = new Date().toISOString();
const vramAntes = await vram();
// Duas cargas IDÊNTICAS em paralelo: o modelo carregado responde ambas; mede-se a degradação
// de tok/s/latência sob concorrência (o servidor pode fazer batch interno ou serializar).
const [carga1, carga2] = await Promise.all([
  medirSessao('carga-1', MODELO_CARREGADO),
  medirSessao('carga-2', MODELO_CARREGADO),
]);
const vramDepois = await vram();
const fim = new Date().toISOString();

const resultado = {
  round: rotulo, tipo: 'paralela', inicio, fim, servidor: `${SERVIDOR}:${PORTA}`,
  modelo: MODELO_CARREGADO, vram_antes: vramAntes, vram_depois: vramDepois,
  cargas: [carga1, carga2],
  observacao: 'Duas cargas IDÊNTICAS e simultâneas no modelo carregado; ttft/tok_s medidos no cliente via SSE.',
};
writeFileSync(arquivoSaida, JSON.stringify(resultado, null, 2));
console.log(JSON.stringify(resultado, null, 2));