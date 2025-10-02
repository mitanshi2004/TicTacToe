/* script.js
   How it works (short):
   - Game state: an array of 9 cells holds '', 'X', or 'O'.
   - currentPlayer toggles between 'X' and 'O'.
   - When Start or Continue is pressed, the board is (re)initialized but scores are preserved on Continue.
   - Reset clears board and sets scores to 0.
   - After each move we check all winning combos. If a win occurs, we show the winner, increment their score, and reveal a "Continue" button.
   - Keyboard navigation: arrow keys move focus; Enter/Space places a mark on the focused cell.
*/

/* ====== DOM nodes ====== */
const cells = Array.from(document.querySelectorAll('.cell'));
const boardEl = document.getElementById('board');
const statusEl = document.getElementById('status');
const startBtn = document.getElementById('startBtn');
const continueBtn = document.getElementById('continueBtn');
const resetBtn = document.getElementById('resetBtn');
const scoreXEl = document.getElementById('scoreX');
const scoreOEl = document.getElementById('scoreO');

/* ====== Game variables ====== */
let boardState = Array(9).fill('');
let currentPlayer = 'X';
let running = false;      // whether moves are accepted
let scores = { X: 0, O: 0 };

/* All winning index combos */
const winningCombos = [
  [0,1,2], [3,4,5], [6,7,8], // rows
  [0,3,6], [1,4,7], [2,5,8], // cols
  [0,4,8], [2,4,6]           // diagonals
];

/* ====== Utility functions ====== */

/* Update status text */
function setStatus(text){
  statusEl.textContent = text;
}

/* Render scores to UI */
function renderScores(){
  scoreXEl.textContent = scores.X;
  scoreOEl.textContent = scores.O;
}

/* Clear board UI and state */
function clearBoard(){
  boardState.fill('');
  cells.forEach(cell => {
    cell.textContent = '';
    cell.classList.remove('x','o','win');
    cell.setAttribute('aria-pressed','false');
    cell.tabIndex = -1;
  });
}

/* Start a brand new match (keep/clear scores based on arg) */
function startGame({ resetScores = false } = {}){
  if(resetScores){
    scores = { X:0, O:0 };
    renderScores();
  }
  clearBoard();
  currentPlayer = 'X';
  running = true;
  continueBtn.hidden = true;
  startBtn.hidden = true;
  setStatus(`${currentPlayer}'s turn`);
  // enable focus on first empty cell
  focusCell(0);
}

/* Prepare next round while keeping scores */
function continueRound(){
  clearBoard();
  running = true;
  continueBtn.hidden = true;
  setStatus(`${currentPlayer}'s turn`);
  focusCell(0);
}

/* Reset everything (board + scores) */
function resetAll(){
  startGame({ resetScores: true });
  startBtn.hidden = false;
  continueBtn.hidden = true;
  running = false;
  setStatus('Press Start to begin');
}

/* Check winner or draw. Returns {winner: 'X'|'O'|null, combo: [...]|null, isDraw: boolean} */
function evaluateBoard(){
  for(const combo of winningCombos){
    const [a,b,c] = combo;
    if(boardState[a] && boardState[a] === boardState[b] && boardState[a] === boardState[c]){
      return { winner: boardState[a], combo, isDraw: false };
    }
  }
  const isDraw = boardState.every(cell => cell !== '');
  return { winner: null, combo: null, isDraw };
}

/* After a win: highlight cells, increment score, and stop accepting moves */
function handleWin(winner, combo){
  combo.forEach(i => cells[i].classList.add('win'));
  scores[winner]++;
  renderScores();
  setStatus(`${winner} wins!`);
  running = false;
  continueBtn.hidden = false;
  startBtn.hidden = false; // allow starting fresh match
}

/* On draw */
function handleDraw(){
  setStatus(`It's a draw!`);
  running = false;
  continueBtn.hidden = false;
  startBtn.hidden = false;
}

/* Focus management: move focus to cell index */
function focusCell(index){
  const idx = Math.max(0, Math.min(8, index));
  cells.forEach(c => c.tabIndex = -1);
  const target = cells[idx];
  target.tabIndex = 0;
  target.focus();
  target.setAttribute('aria-current', 'true');
  // remove aria-current from others
  cells.filter(c => c !== target).forEach(c => c.removeAttribute('aria-current'));
}

/* Find index of currently focused cell (or 0) */
function focusedIndex(){
  const el = document.activeElement;
  if(!el || !el.classList.contains('cell')) return 0;
  return Number(el.dataset.index);
}

/* ====== Event handlers ====== */

/* Handle a player placing at index */
function placeAt(index){
  if(!running) return;
  if(boardState[index] !== '') return; // already filled
  // update state & UI
  boardState[index] = currentPlayer;
  const cell = cells[index];
  cell.textContent = currentPlayer;
  cell.classList.add(currentPlayer === 'X' ? 'x' : 'o');
  cell.setAttribute('aria-pressed','true');

  // check for win/draw
  const result = evaluateBoard();
  if(result.winner){
    handleWin(result.winner, result.combo);
    return;
  }
  if(result.isDraw){
    handleDraw();
    return;
  }

  // switch player
  currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
  setStatus(`${currentPlayer}'s turn`);
}

/* Click on cell */
cells.forEach(cell => {
  cell.addEventListener('click', (e) => {
    const idx = Number(cell.dataset.index);
    if(!running && startBtn.hidden === false){
      // if game hasn't started, start it automatically when first tap
      startGame({ resetScores: false });
    }
    placeAt(idx);
  });

  /* allow focusing cell with touch / click */
  cell.addEventListener('focus', (e) => {
    // optional: visual focus handled by CSS
  });

  /* keyboard on the cell: Enter/Space to place */
  cell.addEventListener('keydown', (e) => {
    if(e.key === 'Enter' || e.key === ' '){
      e.preventDefault();
      const idx = Number(cell.dataset.index);
      placeAt(idx);
    }
  });
});

/* Buttons */
startBtn.addEventListener('click', () => startGame({ resetScores: false }));
continueBtn.addEventListener('click', () => continueRound());
resetBtn.addEventListener('click', () => {
  // confirm reset to avoid accidental score loss
  const proceed = confirm('Reset board and scores?');
  if(proceed) resetAll();
});

/* Global keyboard navigation: arrow keys move focus on board */
document.addEventListener('keydown', (e) => {
  // If the focused element is an input or button (not our board cells), ignore
  const ignoreTags = ['INPUT','TEXTAREA','SELECT'];
  if(ignoreTags.includes(document.activeElement.tagName)) return;

  const key = e.key;
  const current = focusedIndex();

  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(key)){
    e.preventDefault();
    let next = current;
    if(key === 'ArrowLeft') next = (current % 3 === 0) ? current+2 : current-1;
    if(key === 'ArrowRight') next = (current % 3 === 2) ? current-2 : current+1;
    if(key === 'ArrowUp') next = (current < 3) ? current+6 : current-3;
    if(key === 'ArrowDown') next = (current > 5) ? current-6 : current+3;
    focusCell(next);
    return;
  }

  if(key === 'Enter' || key === ' '){
    // If focused on board cell, place
    if(document.activeElement && document.activeElement.classList.contains('cell')){
      e.preventDefault();
      const idx = Number(document.activeElement.dataset.index);
      if(!running && startBtn.hidden === false){
        // start on first keyboard placement
        startGame({ resetScores: false });
      }
      placeAt(idx);
    }
  }
});

/* Prevent double-focus by clicking outside: when page loads, set tab indices */
window.addEventListener('load', () => {
  clearBoard();
  renderScores();
  setStatus('Press Start to begin');

  // set first cell tabbable so keyboard users can start
  cells.forEach((c, i) => {
    c.tabIndex = -1;
    c.dataset.index = i;
  });
  cells[0].tabIndex = 0;
});

/* Expose function to developer console for quick testing (optional) */
window._ticTacToe = { startGame, resetAll, continueRound, placeAt, evaluateBoard };
