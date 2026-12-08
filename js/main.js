import { ONLINE, RANKING, RULES } from './config.js';
import { createOnlineDatabase } from './database.js';
import { loadDictionary } from './dictionary.js';
import { createGame } from './game.js';
import { createI18n } from './i18n.js';
import { bindBoardInput } from './input.js';
import { createNicknameMemory } from './nickname-memory.js';
import { createPlayerIdentity } from './player-identity.js';
import { nickname } from './ranking.js';
import { createLocalStore } from './stats.js';
import { createTimer, formatTime } from './timer.js';

const $ = (id) => document.getElementById(id);
const workspace = $('workspace');
const board = $('board');
const trace = $('trace');
const status = $('dictionary-status');
const online = createOnlineDatabase();
let storage;
try { storage = window.localStorage; } catch { /* Use in-memory records. */ }
const nicknameMemory = createNicknameMemory(storage);
const i18n = createI18n({ preferred: navigator.language, storage });
const { t, number } = i18n;
const textValues = new Map();
const languageButtons = document.querySelectorAll('[data-language]');
const local = createLocalStore(storage);
async function writeLocal(operation) {
  if (!navigator.locks) return operation();
  let acquired = false;
  try {
    return await navigator.locks.request('honeycomb-words-v2', () => {
      acquired = true;
      return operation();
    });
  } catch (error) {
    if (acquired) throw error;
    return operation();
  }
}
const playerIdentity = writeLocal(() => createPlayerIdentity(storage));
let mode = online.preferOnline ? 'online' : 'local';
let dictionary;
let loading = false;
let starting = false;
let startError = '';
let round;
let rankRequest = 0;
let statsRequest = 0;
let path = [];

function setText(id, render) {
  const element = $(id);
  textValues.set(element, render);
  element.textContent = render();
}

function message(id, key, values) {
  setText(id, () => key ? t(key, values) : '');
}

function showNumber(id, value) {
  setText(id, () => number(value));
}

function renderLanguage() {
  document.documentElement.lang = i18n.language;
  for (const element of document.querySelectorAll('[data-i18n]')) element.textContent = t(element.dataset.i18n);
  for (const element of document.querySelectorAll('[data-i18n-label]')) element.setAttribute('aria-label', t(element.dataset.i18nLabel));
  for (const element of document.querySelectorAll('[data-i18n-placeholder]')) element.placeholder = t(element.dataset.i18nPlaceholder);
  for (const button of languageButtons) button.setAttribute('aria-pressed', String(button.dataset.language === i18n.language));
  for (const [element, render] of textValues) element.textContent = render();
  for (const cell of document.querySelectorAll('[data-rank-number]')) cell.textContent = number(Number(cell.dataset.rankNumber));
  if (path.length) drawTrace();
}

const tiles = [];
let cellId = 0;
for (const count of RULES.rows) {
  const row = document.createElement('div');
  row.className = 'hex-row';
  for (let column = 0; column < count; column++) {
    const cell = document.createElement('div');
    const letter = document.createElement('span');
    cell.className = 'hex';
    cell.dataset.cell = cellId++;
    cell.append(letter);
    row.append(cell);
    tiles.push(cell);
  }
  board.append(row);
}

function drawBoard(letters, highlights = []) {
  tiles.forEach((tile, i) => {
    tile.firstElementChild.textContent = letters[i];
    tile.className = highlights.includes(i) ? 'hex preview-word' : 'hex';
  });
}

function preview() {
  const letters = 'CATHONESBLUWORDAINTEEDBERRYSUN';
  drawBoard(letters, [0, 1, 2]);
  feedback('preview');
}

function feedback(key, kind = '', values) {
  const element = $('feedback');
  message('feedback', key, values);
  element.className = kind;
  element.hidden = !key;
}

function drawTrace() {
  const bounds = trace.getBoundingClientRect();
  const segments = [];
  for (let i = 1; i < path.length; i++) {
    const first = tiles[path[i - 1]].getBoundingClientRect();
    const second = tiles[path[i]].getBoundingClientRect();
    const dx = second.x - first.x;
    const dy = second.y - first.y;
    const line = document.createElement('i');
    line.style.left = `${first.x + first.width / 2 - bounds.x}px`;
    line.style.top = `${first.y + first.height / 2 - bounds.y - 2}px`;
    line.style.width = `${Math.hypot(dx, dy)}px`;
    line.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
    segments.push(line);
  }
  trace.replaceChildren(...segments);
}

function drawSelection(next) {
  for (const id of path) tiles[id].classList.remove('selected', 'last');
  path = next;
  for (const id of path) tiles[id].classList.add('selected');
  if (path.length) tiles[path.at(-1)].classList.add('last');
  const output = $('selection');
  output.textContent = path.map((id) => round.model.board[id]).join('');
  output.hidden = !path.length;
  drawTrace();
}

function animate(ids, className) {
  for (const id of ids) tiles[id].classList.remove('refilling', 'shaking');
  void board.offsetWidth;
  for (const id of ids) tiles[id].classList.add(className);
}

function showView(view, focus = true) {
  workspace.dataset.view = view;
  $('home').hidden = view !== 'home';
  $('game').hidden = view !== 'playing';
  $('results').hidden = view !== 'results';
  document.querySelector('.topbar [data-rank]').hidden = view === 'playing';
  if (focus) $(view === 'home' ? 'title' : view === 'playing' ? 'game-title' : 'result-title').focus({ preventScroll: true });
}

function refreshHome() {
  const summary = local.summary();
  showNumber('best', summary.best);
  message('plays-label', mode === 'online' ? 'onlinePlays' : 'localPlays');
  if (mode === 'online') setText('total-plays', () => '—');
  else showNumber('total-plays', summary.started);
  message('footer-mode', mode === 'online' ? 'onlinePlay' : 'localPlay');
  $('toggle-mode').hidden = !online.available || (mode === 'local' && !dictionary?.hash);
  message('toggle-mode', mode === 'online' ? 'switchLocal' : 'switchOnline');
  $('start').disabled = !dictionary || starting;
  message('start', starting ? 'starting' : 'play');
  status.classList.toggle('incorrect', Boolean(startError) || (!dictionary && !loading));
  if (startError) message('dictionary-status', startError);
  else if (!dictionary) message('dictionary-status', loading ? 'dictionaryLoading' : 'dictionaryFailed');
  else if (online.configured && !online.available) message('dictionary-status', 'onlineConfiguration');
  else {
    const label = mode === 'online' ? 'onlineRankingMode' : 'localRanking';
    const persistent = local.persistent;
    setText('dictionary-status', () => t('dictionaryReady', { mode: persistent ? t(label) : t('tabOnly', { message: t(label) }) }));
  }
  $('retry-dictionary').hidden = loading || Boolean(dictionary);
}

async function refreshOnlineStats() {
  const request = ++statsRequest;
  if (mode !== 'online') return;
  try {
    const stats = await online.stats();
    if (request === statsRequest && mode === 'online') showNumber('total-plays', stats.started);
  } catch {
    if (request === statsRequest && mode === 'online') message('total-plays', 'statsFailed');
  }
}

async function prepareDictionary() {
  loading = true;
  refreshHome();
  try {
    dictionary = await loadDictionary();
    if (!dictionary.hash) mode = 'local';
  } catch {
    dictionary = undefined;
  } finally {
    loading = false;
    refreshHome();
    void refreshOnlineStats();
  }
}

function localId() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${crypto.getRandomValues(new Uint32Array(2)).join('-')}`;
}

function renderTimer(remaining) {
  const label = formatTime(remaining);
  if ($('timer').textContent !== label) $('timer').textContent = label;
  $('timer').parentElement.classList.toggle('danger', remaining <= 10_000);
  $('time-progress').style.transform = `scaleX(${remaining / RULES.durationMs})`;
}

async function startGame() {
  if (!dictionary || starting || workspace.dataset.view === 'playing') return;
  const origin = workspace.dataset.view;
  const modeAtStart = mode;
  starting = true;
  startError = '';
  $('restart').disabled = true;
  $('home-button').disabled = true;
  $('toggle-mode').disabled = true;
  refreshHome();
  let session;
  let duration = RULES.durationMs;
  const clicked = performance.now();
  try {
    const player = await playerIdentity;
    if (modeAtStart === 'online') {
      session = await online.start(player);
      if (!session.id || !session.token || !Number.isInteger(session.seed) || !Number.isFinite(session.remainingMs)) throw new Error('session');
      duration = Math.max(0, Math.min(duration, session.remainingMs - (performance.now() - clicked) / 2));
    } else {
      session = { id: localId(), seed: crypto.getRandomValues(new Uint32Array(1))[0] };
      await writeLocal(() => local.start());
    }
    const current = { session, playerId: player.id, mode: modeAtStart, model: createGame(session.seed, dictionary.words), pending: Promise.resolve() };
    round = current;
    drawBoard(current.model.board);
    drawSelection([]);
    showNumber('score', 0);
    message('playing-mode', current.mode === 'online' ? 'onlineRanking' : 'localPractice');
    feedback('linkTiles');
    showView('playing');
    current.timer = createTimer(modeAtStart === 'local' ? Math.max(0, duration - (performance.now() - clicked)) : duration,
      renderTimer, () => endRound(current));
    current.timer.check();
  } catch {
    startError = 'startFailed';
    if (origin === 'results') goHome();
  } finally {
    starting = false;
    $('restart').disabled = false;
    $('home-button').disabled = false;
    $('toggle-mode').disabled = false;
    refreshHome();
  }
}

function queueMove(current, seq, selected) {
  current.pending = current.pending.then(async () => {
    if (current.syncError) return;
    try {
      await online.move(current.session, seq, selected);
    } catch (error) {
      if (['deadline', 'invalid-move', 'version', 'session'].includes(error.message)) {
        current.syncError = true;
        return;
      }
      await delay(error.message === 'rate' ? ONLINE.minMoveIntervalMs + 50 : 200);
      try { await online.move(current.session, seq, selected); } catch { current.syncError = true; }
    }
  });
}

function submit(selected) {
  drawSelection([]);
  const current = round;
  if (workspace.dataset.view !== 'playing' || !current.timer.check()) return;
  if (selected.length < RULES.minLength) {
    feedback('shortWord');
    return;
  }
  if (current.mode === 'online' && current.model.moves.length >= ONLINE.maxMoves) {
    feedback('moveLimit');
    return;
  }
  const result = current.model.play(selected);
  if (!result.accepted) {
    feedback('unknownWord', 'incorrect', { word: result.word });
    animate(selected, 'shaking');
    return;
  }
  for (const id of selected) tiles[id].firstElementChild.textContent = current.model.board[id];
  animate(selected, 'refilling');
  showNumber('score', current.model.result().score);
  feedback('wordScored', 'correct', { word: result.word, points: result.points });
  if (current.mode === 'online') queueMove(current, result.seq, selected);
}

function showScore(result) {
  showNumber('final-score', result.score);
  showNumber('final-count', result.wordCount);
  $('final-longest').textContent = result.longest || '—';
}

function showPositions(positions, confirmed = false) {
  const periods = Object.keys(RANKING.limits).filter((period) => positions?.[period]);
  if (periods.length) {
    setText('position', () => t(confirmed ? 'rankRegistered' : 'rankEstimated', {
      ranks: periods.map((period) => t('rankItem', { period: t(period), rank: positions[period] })).join(' / '),
    }));
  } else message('position', confirmed ? 'rankRegisteredOutside' : 'rankUnqualified');
  $('rank-form').hidden = confirmed || !periods.length;
}

const isCurrentResult = (current) => round === current && workspace.dataset.view === 'results';
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function finishOnline(current) {
  message('position', 'checkingScore');
  $('retry-finish').hidden = true;
  await current.pending;
  try {
    let final;
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        final = await online.finish(current.session);
        break;
      } catch (error) {
        if (error.message !== 'too-early' || attempt === 3) throw error;
        await delay(450);
      }
    }
    const newBest = await writeLocal(() => local.noteBest(final.result.score));
    if (!isCurrentResult(current)) return;
    showScore(final.result);
    $('new-best').hidden = !newBest;
    message('result-mode', final.result.score === current.model.result().score ? 'resultVerified' : 'resultAdjusted');
    showPositions(final.positions);
  } catch {
    if (!isCurrentResult(current)) return;
    message('result-mode', 'resultFailed');
    message('position', 'retryServer');
    $('retry-finish').hidden = false;
  }
}

function endRound(current) {
  if (round !== current || workspace.dataset.view !== 'playing') return;
  input.cancel();
  drawSelection([]);
  feedback('roundOver');
  $('rank-form').reset();
  const remembered = nicknameMemory.preference();
  $('nickname').value = remembered.name;
  $('remember-nickname').checked = remembered.enabled;
  $('rank-form').hidden = true;
  $('register').disabled = false;
  $('nickname').removeAttribute('aria-invalid');
  message('name-help', 'nicknameLimit', { limit: RANKING.nicknameMax });
  $('new-best').hidden = true;
  $('retry-finish').hidden = true;
  const result = { ...current.model.result(), id: current.session.id, playerId: current.playerId, completedAt: Date.now() };
  showScore(result);
  showView('results');
  if (current.mode === 'online') {
    message('result-mode', 'resultChecking');
    void finishOnline(current);
  } else {
    message('result-mode', 'localRanking');
    message('position', 'savingLocal');
    void writeLocal(() => local.complete(result)).then((saved) => {
      if (!isCurrentResult(current)) return;
      if (!local.persistent) setText('result-mode', () => t('tabOnly', { message: t('localRanking') }));
      $('new-best').hidden = !saved.newBest;
      showPositions(saved.positions);
    });
  }
}

function goHome() {
  round?.timer.stop();
  round = undefined;
  preview();
  showView('home');
  refreshHome();
  void refreshOnlineStats();
}

const input = bindBoardInput(board, {
  canStart: () => workspace.dataset.view === 'playing' && round.timer.check(),
  onPath(next) {
    feedback();
    drawSelection(next);
  },
  onSubmit: submit,
  onCancel() {
    drawSelection([]);
    feedback('selectionCanceled');
  },
});

async function renderRank(period) {
  const request = ++rankRequest;
  const currentMode = mode;
  message('rank-mode', currentMode === 'online' ? 'onlineRankCaption' : 'localRankCaption');
  for (const button of document.querySelectorAll('[data-period]')) button.setAttribute('aria-pressed', String(button.dataset.period === period));
  $('rank-table').hidden = true;
  message('rank-status', 'rankLoading');
  try {
    const entries = currentMode === 'online' ? (await online.list(period)).entries : local.list(period);
    if (request !== rankRequest || !$('rank-dialog').open) return;
    $('rank-body').replaceChildren(...entries.map((entry, i) => {
      const row = document.createElement('tr');
      [i + 1, entry.nickname, entry.score, entry.wordCount].forEach((value) => {
        const cell = row.insertCell();
        if (typeof value === 'number') {
          cell.dataset.rankNumber = value;
          cell.textContent = number(value);
        } else cell.textContent = value;
      });
      return row;
    }));
    message('rank-status', entries.length ? 'rankTop' : 'rankEmpty', { limit: RANKING.limits[period] });
    $('rank-table').hidden = entries.length === 0;
  } catch {
    if (request === rankRequest && $('rank-dialog').open) message('rank-status', 'rankFailed');
  }
}

$('remember-nickname').addEventListener('change', (event) => nicknameMemory.setEnabled(event.target.checked));

$('rank-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const current = round;
  if (!current || !isCurrentResult(current) || $('rank-form').hidden || $('register').disabled) return;
  const name = nickname($('nickname').value);
  if (!name) {
    $('nickname').setAttribute('aria-invalid', 'true');
    message('name-help', 'nicknameInvalid', { limit: RANKING.nicknameMax });
    return;
  }
  $('nickname').removeAttribute('aria-invalid');
  message('name-help');
  $('register').disabled = true;
  try {
    const saved = current.mode === 'online' ? await online.register(current.session, name) : await writeLocal(() => local.register(current.session.id, name));
    if (saved.error) throw new Error(saved.error);
    nicknameMemory.recordSuccess(name);
    if (isCurrentResult(current)) showPositions(saved.positions, true);
  } catch (error) {
    if (!isCurrentResult(current)) return;
    if (error.message === 'rank' || error.message === 'duplicate' || error.message === 'session') {
      const labels = { rank: 'registerRank', duplicate: 'registerDuplicate', session: 'registerSession' };
      $('rank-form').hidden = true;
      message('position', labels[error.message]);
    } else message('name-help', 'nicknameRetry');
  } finally {
    if (isCurrentResult(current)) $('register').disabled = false;
  }
});

for (const button of document.querySelectorAll('[data-rank]')) button.addEventListener('click', () => {
  $('rank-dialog').showModal();
  void renderRank('day');
});
for (const button of document.querySelectorAll('[data-period]')) button.addEventListener('click', () => renderRank(button.dataset.period));
$('how').addEventListener('click', () => $('help-dialog').showModal());
$('start').addEventListener('click', startGame);
$('restart').addEventListener('click', startGame);
$('home-button').addEventListener('click', goHome);
$('retry-finish').addEventListener('click', () => finishOnline(round));
$('retry-dictionary').addEventListener('click', prepareDictionary);
$('toggle-mode').addEventListener('click', () => {
  mode = mode === 'online' ? 'local' : 'online';
  startError = '';
  refreshHome();
  void refreshOnlineStats();
});
function syncClock() {
  if (workspace.dataset.view === 'playing') round.timer.check();
}

document.addEventListener('visibilitychange', () => { if (!document.hidden) syncClock(); });
window.addEventListener('focus', syncClock);
window.addEventListener('pageshow', syncClock);
window.addEventListener('resize', () => { if (path.length) drawTrace(); });

for (const button of languageButtons) button.addEventListener('click', () => {
  if (i18n.setLanguage(button.dataset.language)) renderLanguage();
});
renderLanguage();
preview();
void prepareDictionary();
