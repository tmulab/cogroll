// Helpers de DOM do editor (pt-BR): controles, inventário, mensagens temporárias e aria-pressed.
import { CATALOG, PLACEABLE_IDS } from '../domain/catalog.ts';
import { clampParam, effectiveParam, paramSpecs } from '../domain/params.ts';
import type { UserPreferences } from './preferences.ts';

export type EditorMode = 'editing' | 'running' | 'paused' | 'solved' | 'failed';

export const EDITOR_STATUS: Record<EditorMode, string> = {
  editing: 'Modo edição — monte o percurso',
  running: 'Bola em movimento',
  paused: 'Simulação pausada',
  solved: 'Bola capturada na chegada',
  failed: 'Sem captura — ajuste e tente de novo',
};

export function queryEditorElements() {
  return {
    canvas: document.querySelector<HTMLCanvasElement>('canvas')!,
    output: document.querySelector('output')!,
    parameters: document.querySelector<HTMLElement>('#parameters')!,
    run: document.querySelector<HTMLButtonElement>('#run')!,
    prove: document.querySelector<HTMLButtonElement>('#prove')!,
    proveFixture: document.querySelector<HTMLButtonElement>('#prove-fixture')!,
    reset: document.querySelector<HTMLButtonElement>('#reset')!,
    undo: document.querySelector<HTMLButtonElement>('#undo')!,
    redo: document.querySelector<HTMLButtonElement>('#redo')!,
    rotate: document.querySelector<HTMLButtonElement>('#rotate')!,
    remove: document.querySelector<HTMLButtonElement>('#remove')!,
    frame: document.querySelector<HTMLButtonElement>('#frame')!,
    inventory: document.querySelector<HTMLDivElement>('#inventory')!,
    objective: document.querySelector<HTMLElement>('#objective')!,
    save: document.querySelector<HTMLButtonElement>('#save')!,
    export: document.querySelector<HTMLButtonElement>('#export')!,
    import: document.querySelector<HTMLInputElement>('#import')!,
    levelSelect: document.querySelector<HTMLSelectElement>('#level-select')!,
    cameraSelect: document.querySelector<HTMLSelectElement>('#camera-select')!,
    toggleSound: document.querySelector<HTMLButtonElement>('#toggle-sound')!,
    toggleMotion: document.querySelector<HTMLButtonElement>('#toggle-motion')!,
    newLevel: document.querySelector<HTMLButtonElement>('#new-level')!,
    editLevel: document.querySelector<HTMLButtonElement>('#edit-level')!,
    authoringPanel: document.querySelector<HTMLDivElement>('#authoring-panel')!,
    paramPanel: document.querySelector<HTMLDivElement>('#param-panel')!,
    nlForm: document.querySelector<HTMLFormElement>('#nl-form')!,
    nlId: document.querySelector<HTMLInputElement>('#nl-id')!,
    nlTitle: document.querySelector<HTMLInputElement>('#nl-title')!,
    nlObjective: document.querySelector<HTMLInputElement>('#nl-objective')!,
    nlCols: document.querySelector<HTMLInputElement>('#nl-cols')!,
    nlRows: document.querySelector<HTMLInputElement>('#nl-rows')!,
    nlCreate: document.querySelector<HTMLButtonElement>('#nl-create')!,
    nlCancel: document.querySelector<HTMLButtonElement>('#nl-cancel')!,
  };
}

export function updatePreferenceButtons(
  el: ReturnType<typeof queryEditorElements>,
  prefs: UserPreferences,
) {
  el.cameraSelect.value = prefs.cameraPreset;
  el.toggleSound.setAttribute('aria-pressed', String(prefs.sound));
  el.toggleSound.textContent = prefs.sound ? 'Som: ligado' : 'Som: desligado';
  el.toggleMotion.setAttribute('aria-pressed', String(prefs.reducedMotion));
  el.toggleMotion.textContent = prefs.reducedMotion ? 'Movimento: reduzido' : 'Movimento: normal';
}

export function buildInventory(
  container: HTMLDivElement,
  onSelect: (assetId: string) => void,
  assetIds: readonly string[] = PLACEABLE_IDS,
) {
  container.replaceChildren();
  for (const assetId of assetIds) {
    const button = document.createElement('button');
    button.className = 'inv-item';
    button.dataset.asset = assetId;
    button.setAttribute('aria-pressed', 'false');
    button.innerHTML = `<img class="inv-thumb" src="/assets/thumbnails/${assetId}.png" alt="" width="44" height="44" /><span>${CATALOG[assetId].label}</span><span class="count"></span>`;
    button.addEventListener('click', () => onSelect(assetId));
    container.appendChild(button);
  }
}

export function buildLevelSelect(select: HTMLSelectElement, levels: Array<{ id: string; title: string }>, onChange: (id: string) => void) {
  select.replaceChildren();
  for (const level of levels) {
    const option = document.createElement('option');
    option.value = level.id;
    option.textContent = level.title;
    select.appendChild(option);
  }
  // O listener é registrado uma única vez; reconstruir a lista (novos níveis custom)
  // não duplica o handler.
  if (select.dataset.levelSelectBound !== 'true') {
    select.dataset.levelSelectBound = 'true';
    select.addEventListener('change', () => onChange(select.value));
  }
}

export function updateInventory(
  container: HTMLDivElement,
  mode: EditorMode,
  selectedAsset: string | null,
  available: (assetId: string) => number,
  assetIds: readonly string[] = PLACEABLE_IDS,
) {
  for (const assetId of assetIds) {
    const remaining = available(assetId);
    const item = container.querySelector<HTMLButtonElement>(`[data-asset="${assetId}"]`);
    if (!item) continue;
    const active = selectedAsset === assetId;
    item.disabled = mode !== 'editing' || remaining <= 0;
    item.classList.toggle('selected', active);
    item.setAttribute('aria-pressed', String(active));
    const count = item.querySelector('.count');
    if (count) count.textContent = `${remaining} restante${remaining === 1 ? '' : 's'}`;
  }
}

// Painel de parâmetros da peça selecionada (P8): um input por spec (faixas de
// spring.ts/wind.ts). Parâmetros travados pelo nível (rules.parameterLocks) ficam
// desabilitados. onChange recebe o valor já dentro da faixa (clamp).
export function buildParamPanel(
  container: HTMLDivElement,
  assetId: string,
  params: Record<string, unknown>,
  locks: Record<string, Record<string, unknown>> | undefined,
  onChange: (key: string, value: number) => void,
) {
  container.replaceChildren();
  const locked = locks?.[assetId] ?? {};
  for (const spec of paramSpecs(assetId)) {
    const label = document.createElement('label');
    label.className = 'param-item';
    const span = document.createElement('span');
    span.textContent = `${spec.label} (${spec.unit})`;
    const input = document.createElement('input');
    input.type = 'number';
    input.min = String(spec.min);
    input.max = String(spec.max);
    input.step = String(spec.step);
    input.value = String(effectiveParam(assetId, spec.key, params, locked));
    input.disabled = spec.key in locked;
    input.setAttribute('aria-label', span.textContent);
    input.addEventListener('input', () => {
      onChange(spec.key, clampParam(spec, Number(input.value)));
    });
    // Ao sair do campo, o display volta ao valor digitado dentro da faixa (corrige
    // digitação fora da faixa; o valor efetivo já foi aplicado no input).
    input.addEventListener('change', () => {
      input.value = String(clampParam(spec, Number(input.value)));
    });
    label.appendChild(span);
    label.appendChild(input);
    container.appendChild(label);
  }
}

export function createStatusFlash(output: HTMLOutputElement, getMode: () => EditorMode) {
  let timer = 0;
  return {
    set(text: string) {
      if (timer) { clearTimeout(timer); timer = 0; }
      output.textContent = text;
    },
    flash(text: string, ms = 1800) {
      if (timer) clearTimeout(timer);
      output.textContent = text;
      timer = window.setTimeout(() => {
        timer = 0;
        output.textContent = EDITOR_STATUS[getMode()];
      }, ms);
    },
  };
}
