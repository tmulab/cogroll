// medicao.mjs — rodada de medição de tok/s + latência contra o servidor de inferência
// do GPU server (basalt, porta 8310), via SSH. SOMENTE LEITURA/MEDIÇÃO: não altera
// modo, não reinicia serviços, não muta recursos protegidos.
//
// Uso: node medicao.mjs <rotulo> [arquivo-saida-json]
//   <rotulo>       ex.: rodada-1 (aparece no registro como "round")
//
// Produz números brutos por chamada: ttft_ms (latência), tok_s, tokens_out, e usa
// nvidia-smi para VRAM antes/depois de cada chamada.
//
// Regras de segurança: nunca imprime segredos; nunca chama ~/bin/modo-*; nunca
// reinicia serviços; falha honesta → JSON com erro registrado.
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const rotulo = process.argv[2] ?? 'rodada';
const arquivoSaida = process.argv[3] ?? `medicao-${rotulo}.json`;
const SERVIDOR = 'gpu';           // ssh config host
const PORTA = 8310;               // basalt serve.server
const MODELO = 'Qwen4-35B-A3B';
const CHAMADAS = [
  { nome: 'curta', prompt: 'Responda com a palavra OK.', max_tokens: 32 },
  { nome: 'media', prompt: 'Escreva um parágrafo de ~100 palavras sobre o uso de GPUs em pesquisa acadêmica.', max_tokens: 256 },
  { nome: 'longa', prompt: 'Escreva um texto detalhado de ~400 palavras explicando diferenças entre tok/s e latência em servidores de inferência de LLM.', max_tokens: 1024 },
];

function ssh(cmd, timeoutMs = 30000) {
  const r = spawnSync('ssh', ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=10', SERVIDOR, cmd],
    { encoding: 'utf8', timeout: timeoutMs, windowsHide: true });
  return { codigo: r.status ?? -1, saida: (r.stdout ?? '').trim(), erro: (r.stderr ?? '').trim(), falha: r.error?.message ?? null };
}

function vram() {
  const r = ssh('nvidia-smi --query-gpu=index,memory.used,memory.total,utilization.gpu,power.draw --format=csv,noheader,nounits');
  if (r.falha || r.codigo !== 0) return { erro: r.falha ?? `ssh_${r.codigo}`, bruto: r.erro.slice(0, 200) };
  return {
    gpu: r.saida.split('\n').map((l) => {
      const [i, usada, total, util, watts] = l.split(',').map((s) => s.trim());
      return { indice: Number(i), usada_mb: Number(usada), total_mb: Number(total), util_pct: Number(util), watts: Number(watts) };
    }),
  };
}

function gerarMedida(nome, prompt, maxTokens) {
  const corpo = {
    model: MODELO, stream: true, max_tokens: maxTokens,
    messages: [{ role: 'user', content: prompt }],
  };
  const corpoJson = JSON.stringify(corpo).replace(/'/g, `'\\''`);
  // No servidor: curl -N (stream) com timestamps por token; medimos ttft e tok/s.
  const script = `curl -s -N -m 120 http://127.0.0.1:${PORTA}/v1/chat/completions -H 'Content-Type: application/json' -d '${corpoJson}' 2>/dev/null | head -c 400000`;
  const t0 = Date.now();
  const r = ssh(script, 150000);
  const tTotal = Date.now() - t0;
  if (r.falha || r.codigo !== 0) {
    return { chamada: nome, ok: false, erro: r.falha ?? `ssh_saida_${r.codigo}`, bruto_erro: r.erro.slice(0, 300) };
  }
  // Parseia SSE: pega tokens de conteúdo e o primeiro delta de conteúdo (ttft aproximado
  // pelo tempo da primeira linha de dados — o servidor não carimba por token; medimos
  // ttft via primeira linha recebida e tok_s via tokens/tempo total da resposta).
  const linhas = r.saida.split('\n').filter((l) => l.startsWith('data:'));
  let primeiroDeltaMs = null;
  let tokens = 0;
  let texto = '';
  let erroApi = null;
  for (const l of linhas) {
    const dado = l.slice(5).trim();
    if (dado === '[DONE]') break;
    try {
      const j = JSON.parse(dado);
      if (j.error) { erroApi = JSON.stringify(j.error).slice(0, 200); break; }
      const delta = j.choices?.[0]?.delta?.content;
      if (delta) {
        if (primeiroDeltaMs === null) primeiroDeltaMs = Date.now() - t0;
        tokens += 1;
        texto += delta;
      }
    } catch { /* linha parcial */ }
  }
  if (erroApi) return { chamada: nome, ok: false, erro: `api:${erroApi}` };
  if (tokens === 0) return { chamada: nome, ok: false, erro: 'sem_tokens', bytes: r.saida.length };
  return {
    chamada: nome, ok: true, tokens_out: tokens,
    ttft_ms: primeiroDeltaMs, tempo_total_ms: tTotal,
    tok_s: Math.round((tokens / (tTotal / 1000)) * 10) / 10,
    texto_preview: texto.slice(0, 60),
  };
}

const inicio = new Date().toISOString();
const vramAntes = vram();
const medidas = [];
for (const c of CHAMADAS) {
  medidas.push(gerarMedida(c.nome, c.prompt, c.max_tokens));
}
const vramDepois = vram();
const fim = new Date().toISOString();

const resultado = {
  round: rotulo, inicio, fim, servidor: `${SERVIDOR}:${PORTA}`, modelo: MODELO,
  vram_antes: vramAntes, vram_depois: vramDepois, medidas,
  observacao: 'ttft_ms e tok_s medidos no cliente via SSE; sem timestamps por token no servidor.',
};
writeFileSync(arquivoSaida, JSON.stringify(resultado, null, 2));
console.log(JSON.stringify(resultado, null, 2));