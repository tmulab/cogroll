// Helpers de DOM do editor CogRoll (i18n pt-BR/en): controles, inventário, mensagens temporárias e aria-pressed.
import { PLACEABLE_IDS } from '../domain/catalog.ts';
import { clampParam, effectiveParam, paramSpecs } from '../domain/params.ts';
import { assetLabel, paramLabel, t } from '../i18n/index.ts';
import type { UserPreferences } from './preferences.ts';

export type EditorMode = 'editing' | 'running' | 'paused' | 'solved' | 'failed';

export function editorStatus(mode: EditorMode): string {
  return t(`editor.status.${mode}`);
}

export const EDITOR_STATUS: Record<EditorMode, string> = {
  editing: 'Modo edição — monte o percurso',
  running: 'Bola em movimento',
  paused: 'Simulação pausada',
  solved: 'Sucesso! Bola capturada na chegada!',
  failed: 'Sem captura — ajuste e tente de novo',
};

export function queryEditorElements() {
  return {
    homeLink: document.querySelector<HTMLAnchorElement>('#home-link')!,
    canvas: document.querySelector<HTMLCanvasElement>('canvas')!,
    celebrationBanner: document.querySelector<HTMLDivElement>('#celebration-banner')!,
    output: document.querySelector('output')!,
    parameters: document.querySelector<HTMLElement>('#parameters')!,
    run: document.querySelector<HTMLButtonElement>('#run')!,
    prove: document.querySelector<HTMLButtonElement>('#prove')!,
    proveFixture: document.querySelector<HTMLButtonElement>('#prove-fixture')!,
    showSolution: document.querySelector<HTMLButtonElement>('#show-solution')!,
    reset: document.querySelector<HTMLButtonElement>('#reset')!,
    undo: document.querySelector<HTMLButtonElement>('#undo')!,
    redo: document.querySelector<HTMLButtonElement>('#redo')!,
    rotate: document.querySelector<HTMLButtonElement>('#rotate')!,
    heightUp: document.querySelector<HTMLButtonElement>('#height-up')!,
    heightDown: document.querySelector<HTMLButtonElement>('#height-down')!,
    remove: document.querySelector<HTMLButtonElement>('#remove')!,
    frame: document.querySelector<HTMLButtonElement>('#frame')!,
    inventory: document.querySelector<HTMLDivElement>('#inventory')!,
    objective: document.querySelector<HTMLElement>('#objective')!,
    save: document.querySelector<HTMLButtonElement>('#save')!,
    export: document.querySelector<HTMLButtonElement>('#export')!,
    importText: document.querySelector<HTMLSpanElement>('#import-text')!,
    import: document.querySelector<HTMLInputElement>('#import')!,
    levelSelect: document.querySelector<HTMLSelectElement>('#level-select')!,
    cameraSelect: document.querySelector<HTMLSelectElement>('#camera-select')!,
    toggleSound: document.querySelector<HTMLButtonElement>('#toggle-sound')!,
    toggleMotion: document.querySelector<HTMLButtonElement>('#toggle-motion')!,
    toggleLang: document.querySelector<HTMLButtonElement>('#toggle-lang')!,
    newLevel: document.querySelector<HTMLButtonElement>('#new-level')!,
    editLevel: document.querySelector<HTMLButtonElement>('#edit-level')!,
    authoringPanel: document.querySelector<HTMLDivElement>('#authoring-panel')!,
    budgetPanel: document.querySelector<HTMLDivElement>('#budget-panel')!,
    budgetHeading: document.querySelector<HTMLElement>('#budget-heading')!,
    budgetMaxHLabel: document.querySelector<HTMLSpanElement>('#budget-max-h-label')!,
    budgetGrid: document.querySelector<HTMLDivElement>('#budget-grid')!,
    budgetMaxH: document.querySelector<HTMLInputElement>('#budget-max-h')!,
    budgetProofStatus: document.querySelector<HTMLSpanElement>('#budget-proof-status')!,
    playtestBtn: document.querySelector<HTMLButtonElement>('#playtest-btn')!,
    backAuthoringBtn: document.querySelector<HTMLButtonElement>('#back-authoring-btn')!,
    paramPanel: document.querySelector<HTMLDivElement>('#param-panel')!,
    nlForm: document.querySelector<HTMLFormElement>('#nl-form')!,
    nlIdLabel: document.querySelector<HTMLSpanElement>('#nl-id-label')!,
    nlTitleLabel: document.querySelector<HTMLSpanElement>('#nl-title-label')!,
    nlObjectiveLabel: document.querySelector<HTMLSpanElement>('#nl-objective-label')!,
    nlColsLabel: document.querySelector<HTMLSpanElement>('#nl-cols-label')!,
    nlRowsLabel: document.querySelector<HTMLSpanElement>('#nl-rows-label')!,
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
  el.toggleSound.textContent = prefs.sound ? t('editor.sound.on') : t('editor.sound.off');
  el.toggleMotion.setAttribute('aria-pressed', String(prefs.reducedMotion));
  el.toggleMotion.textContent = prefs.reducedMotion ? t('editor.motion.reduced') : t('editor.motion.normal');
  el.toggleLang.textContent = t('editor.langToggle');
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
    button.innerHTML = `<img class="inv-thumb" src="/assets/thumbnails/${assetId}.png" alt="" width="44" height="44" /><span>${assetLabel(assetId)}</span><span class="count"></span>`;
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
    if (count) {
      count.textContent = remaining === 1
        ? t('editor.remainingOne', { count: remaining })
        : t('editor.remainingMany', { count: remaining });
    }
  }
}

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
    span.textContent = `${paramLabel(spec.key)} (${spec.unit})`;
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
        output.textContent = editorStatus(getMode());
      }, ms);
    },
  };
}
