// Página principal e hub de desafios CogRoll (tema Hum, i18n pt-BR/en):
// galeria oficial + desafios criados pelo usuário (localStorage), import/export JSON,
// alternância de idioma PT/EN, alternância de imagem do hero e inspetor das 7 peças.
import { PLACEABLE_IDS } from './domain/catalog.ts';
import type { LevelDocument } from './domain/scene.ts';
import {
  assetLabel, getLocale, initLocale, levelObjective, levelTitle, onLocaleChange,
  pieceFact, setLocale, t, type Locale, type MessageKey,
} from './i18n/index.ts';
import { challenge1Level } from './levels/challenge1.ts';
import { sandboxLevel } from './levels/sandbox.ts';
import { tutorialLevel } from './levels/tutorial.ts';
import { windLevel } from './levels/wind.ts';
import { pack2Level } from './levels/pack2-challenge.ts';
import { deleteCustomLevel, listCustomLevels, saveCustomLevel } from './persistence/custom-levels.ts';
import { exportLevel, importAssembly } from './persistence/save.ts';

type FilterKind = 'all' | 'official' | 'custom';

type HubEntry = {
  id: string;
  title: string;
  objective: string;
  kindLabel: string;
  kindClass: string;
  isCustom: boolean;
  playUrl: string;
  inventory: Array<{ assetId: string; quantity: number }>;
  level?: LevelDocument;
};

let activeFilter: FilterKind = 'all';
let selectedPieceId = 'spring_launcher';
let stageKind: 'art' | 'live' = 'art';

const gridEl = document.querySelector<HTMLDivElement>('#challenge-grid')!;
const messageEl = document.querySelector<HTMLParagraphElement>('#hub-message')!;
const importInput = document.querySelector<HTMLInputElement>('#hub-import')!;
const stageImg = document.querySelector<HTMLImageElement>('#stage-img')!;
const builderImg = document.querySelector<HTMLImageElement>('#builder-img')!;
const piecesStrip = document.querySelector<HTMLDivElement>('#pieces-strip')!;
const pieceDetail = document.querySelector<HTMLDivElement>('#piece-detail')!;

function setMessage(text: string) {
  messageEl.textContent = text;
}

function downloadJson(filename: string, text: string) {
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function buildOfficialEntries(): HubEntry[] {
  return [
    {
      id: tutorialLevel.id,
      title: levelTitle(tutorialLevel),
      objective: levelObjective(tutorialLevel),
      kindLabel: t('landing.kind.beginner'),
      kindClass: 'challenge-kind',
      isCustom: false,
      playUrl: `/editor.html?level=${tutorialLevel.id}`,
      inventory: tutorialLevel.inventory,
      level: tutorialLevel,
    },
    {
      id: challenge1Level.id,
      title: levelTitle(challenge1Level),
      objective: levelObjective(challenge1Level),
      kindLabel: t('landing.kind.spring'),
      kindClass: 'challenge-kind',
      isCustom: false,
      playUrl: `/editor.html?level=${challenge1Level.id}`,
      inventory: challenge1Level.inventory,
      level: challenge1Level,
    },
    {
      id: windLevel.id,
      title: levelTitle(windLevel),
      objective: levelObjective(windLevel),
      kindLabel: t('landing.kind.wind'),
      kindClass: 'challenge-kind',
      isCustom: false,
      playUrl: `/editor.html?level=${windLevel.id}`,
      inventory: windLevel.inventory,
      level: windLevel,
    },
    {
      id: pack2Level.id,
      title: levelTitle(pack2Level),
      objective: levelObjective(pack2Level),
      kindLabel: t('landing.kind.pack2'),
      kindClass: 'challenge-kind challenge-kind--featured',
      isCustom: false,
      playUrl: `/editor.html?level=${pack2Level.id}`,
      inventory: pack2Level.inventory,
      level: pack2Level,
    },
    {
      id: 'grand_tour',
      title: t('landing.grandTour.title'),
      objective: t('landing.grandTour.objective'),
      kindLabel: t('landing.kind.featured'),
      kindClass: 'challenge-kind challenge-kind--featured',
      isCustom: false,
      playUrl: '/editor.html?level=sandbox_free&preset=grand_tour',
      inventory: [
        { assetId: 'straight_track', quantity: 3 },
        { assetId: 'slope_track', quantity: 2 },
        { assetId: 'curved_track', quantity: 6 },
        { assetId: 'spring_launcher', quantity: 2 },
        { assetId: 'bridge', quantity: 1 },
        { assetId: 'transparent_tube', quantity: 1 },
        { assetId: 'fan', quantity: 2 },
      ],
    },
    {
      id: sandboxLevel.id,
      title: levelTitle(sandboxLevel),
      objective: levelObjective(sandboxLevel),
      kindLabel: t('landing.kind.free'),
      kindClass: 'challenge-kind',
      isCustom: false,
      playUrl: `/editor.html?level=${sandboxLevel.id}`,
      inventory: sandboxLevel.inventory,
      level: sandboxLevel,
    },
  ];
}

function buildCustomEntries(): HubEntry[] {
  return listCustomLevels().map(level => {
    const total = level.inventory.reduce((s, slot) => s + slot.quantity, 0);
    const unit = total === 1 ? t('landing.unit.pieceOne') : t('landing.unit.pieceMany');
    return {
      id: level.id,
      title: level.title,
      objective: level.objective,
      kindLabel: total > 0 ? t('landing.kind.customCount', { count: total, unit }) : t('landing.kind.custom'),
      kindClass: 'challenge-kind challenge-kind--custom',
      isCustom: true,
      playUrl: `/editor.html?level=${encodeURIComponent(level.id)}`,
      inventory: level.inventory,
      level,
    };
  });
}

function renderChallenges() {
  const all = [...buildOfficialEntries(), ...buildCustomEntries()];
  const filtered = all.filter(entry =>
    activeFilter === 'all' ? true : activeFilter === 'custom' ? entry.isCustom : !entry.isCustom,
  );
  gridEl.replaceChildren();

  if (filtered.length === 0) {
    const empty = document.createElement('p');
    empty.textContent = t('landing.empty');
    gridEl.appendChild(empty);
    return;
  }

  for (const entry of filtered) {
    const card = document.createElement('article');
    card.className = 'challenge-card';

    const tag = document.createElement('span');
    tag.className = entry.kindClass;
    tag.textContent = entry.kindLabel;

    const title = document.createElement('h3');
    title.textContent = entry.title;

    const desc = document.createElement('p');
    desc.textContent = entry.objective;

    card.append(tag, title, desc);

    if (entry.inventory.length > 0) {
      const list = document.createElement('ul');
      list.className = 'budget-list';
      for (const slot of entry.inventory) {
        const li = document.createElement('li');
        li.innerHTML = `<img src="/assets/thumbnails/${slot.assetId}.png" alt="" width="24" height="24" /><span>${slot.quantity}× ${assetLabel(slot.assetId)}</span>`;
        list.appendChild(li);
      }
      card.appendChild(list);
    }

    const actions = document.createElement('div');
    actions.className = 'card-actions';

    const play = document.createElement('a');
    play.className = 'btn btn--primary btn--compact';
    play.href = entry.playUrl;
    play.textContent = t('landing.card.play');
    actions.appendChild(play);

    if (entry.level) {
      const exp = document.createElement('button');
      exp.type = 'button';
      exp.className = 'btn btn--compact';
      exp.textContent = t('landing.card.export');
      exp.addEventListener('click', () => {
        downloadJson(`${entry.id}.json`, exportLevel(entry.level!));
        setMessage(t('landing.card.exported', { title: entry.title }));
      });
      actions.appendChild(exp);
    }

    if (entry.isCustom) {
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'btn btn--compact';
      del.textContent = t('landing.card.delete');
      del.addEventListener('click', () => {
        deleteCustomLevel(entry.id);
        setMessage(t('landing.card.deleted', { title: entry.title }));
        renderChallenges();
      });
      actions.appendChild(del);
    }

    card.appendChild(actions);
    gridEl.appendChild(card);
  }
}

function renderPieces() {
  piecesStrip.replaceChildren();
  for (const id of PLACEABLE_IDS) {
    const label = assetLabel(id);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'piece-tile';
    btn.setAttribute('aria-pressed', String(id === selectedPieceId));
    btn.innerHTML = `<img src="/assets/thumbnails/${id}.png" alt="" width="64" height="64" /><span>${label}</span>`;
    btn.addEventListener('click', () => {
      selectedPieceId = id;
      renderPieces();
    });
    piecesStrip.appendChild(btn);
  }
  const activeLabel = assetLabel(selectedPieceId);
  pieceDetail.innerHTML = `<img src="/assets/thumbnails/${selectedPieceId}.png" alt="${activeLabel}" width="92" height="92" /><div><h3>${activeLabel}</h3><p>${pieceFact(selectedPieceId)}</p></div>`;
}

function applyTranslations() {
  document.title = t('landing.title');
  const descMeta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
  if (descMeta) descMeta.content = t('landing.description');
  for (const node of document.querySelectorAll<HTMLElement>('[data-i18n]')) {
    const key = node.dataset.i18n as MessageKey;
    node.textContent = t(key);
  }
  stageImg.alt = stageKind === 'live' ? t('landing.stage.altLive') : t('landing.stage.altArt');
  builderImg.alt = t('landing.builder.alt');
  const locale = getLocale();
  for (const btn of document.querySelectorAll<HTMLButtonElement>('#lang-toggle button')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.lang === locale));
  }
  importInput.setAttribute('aria-label', t('landing.import'));
  renderChallenges();
  renderPieces();
}

for (const btn of document.querySelectorAll<HTMLButtonElement>('#lang-toggle button')) {
  btn.addEventListener('click', () => {
    setLocale(btn.dataset.lang as Locale);
  });
}

for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-stage]')) {
  btn.addEventListener('click', () => {
    stageImg.src = btn.dataset.stage!;
    stageKind = btn.dataset.stageKind === 'live' ? 'live' : 'art';
    stageImg.alt = stageKind === 'live' ? t('landing.stage.altLive') : t('landing.stage.altArt');
    for (const other of document.querySelectorAll<HTMLButtonElement>('[data-stage]')) {
      other.setAttribute('aria-pressed', String(other === btn));
    }
  });
}

for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-filter]')) {
  btn.addEventListener('click', () => {
    activeFilter = btn.dataset.filter as FilterKind;
    for (const other of document.querySelectorAll<HTMLButtonElement>('[data-filter]')) {
      other.setAttribute('aria-pressed', String(other === btn));
    }
    renderChallenges();
  });
}

importInput.addEventListener('change', () => {
  const file = importInput.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const res = importAssembly(String(reader.result));
    if (!res.ok) {
      setMessage(t('landing.import.invalid', { error: res.errors[0] ?? '' }));
      return;
    }
    if (res.kind === 'level') {
      const saved = saveCustomLevel(res.level);
      if (!saved.ok) {
        setMessage(t('landing.import.saveErr', { error: saved.error ?? '' }));
        return;
      }
      setMessage(t('landing.import.ok', { title: res.level.title }));
      renderChallenges();
    } else {
      setMessage(t('landing.import.assemblyHint', { levelId: res.save.levelId }));
    }
  };
  reader.readAsText(file);
  importInput.value = '';
});

initLocale();
onLocaleChange(applyTranslations);
applyTranslations();
