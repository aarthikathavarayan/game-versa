/* ═══════════════════════════════════════════
   GAMEVERSE — script.js
   Full Game Logic + Save System + Confetti
═══════════════════════════════════════════ */

/* ══════════════════════════════════════════
   STATE
══════════════════════════════════════════ */
let state = {
  playerName: 'Hero',
  currentLevel: 0,
  totalStars: 0,
  levelStars: [0, 0, 0, 0, 0, 0, 0],   // stars per level (0-3)
  levelDone:  [false,false,false,false,false,false,false],
  score: 0,
  lives: 3,
  timer: 60,
  timerInterval: null,
};

/* ══════════════════════════════════════════
   SAVE / LOAD
══════════════════════════════════════════ */
function saveGame() {
  localStorage.setItem('gameverse', JSON.stringify({
    playerName: state.playerName,
    totalStars: state.totalStars,
    levelStars: state.levelStars,
    levelDone:  state.levelDone,
  }));
}

function loadGame() {
  const raw = localStorage.getItem('gameverse');
  if (!raw) return;
  const s = JSON.parse(raw);
  state.playerName = s.playerName || 'Hero';
  state.totalStars = s.totalStars || 0;
  state.levelStars = s.levelStars || [0,0,0,0,0,0,0];
  state.levelDone  = s.levelDone  || [false,false,false,false,false,false,false];
}

/* ══════════════════════════════════════════
   SCREEN ROUTER
══════════════════════════════════════════ */
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

/* ══════════════════════════════════════════
   SOUND (Web Audio API — no files needed)
══════════════════════════════════════════ */
const AudioCtx = window.AudioContext || window.webkitAudioContext;
let ctx;
function getCtx() { if (!ctx) ctx = new AudioCtx(); return ctx; }

function playTone(freq, type='sine', dur=0.12, vol=0.18) {
  try {
    const ac = getCtx();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.connect(gain); gain.connect(ac.destination);
    osc.type = type; osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.start(); osc.stop(ac.currentTime + dur);
  } catch(e) {}
}

function sfxCorrect() { playTone(660,'sine',0.15,0.2); setTimeout(()=>playTone(880,'sine',0.15,0.2),100); }
function sfxWrong()   { playTone(200,'sawtooth',0.25,0.18); }
function sfxClick()   { playTone(440,'sine',0.07,0.1); }
function sfxWin()     {
  [523,659,784,1047].forEach((f,i) => setTimeout(()=>playTone(f,'sine',0.2,0.22), i*120));
}
function sfxStar()    { playTone(1046,'sine',0.18,0.25); }

/* ══════════════════════════════════════════
   CONFETTI
══════════════════════════════════════════ */
function launchConfetti() {
  const canvas = document.getElementById('confetti-canvas');
  const W = canvas.width  = canvas.offsetWidth;
  const H = canvas.height = canvas.offsetHeight;
  const ctx2 = canvas.getContext('2d');
  const colors = ['#7c3aed','#a855f7','#06b6d4','#f59e0b','#10b981','#ef4444','#fff'];
  const pieces = Array.from({length:120}, () => ({
    x: Math.random()*W, y: -20,
    w: 6+Math.random()*8, h: 10+Math.random()*12,
    color: colors[Math.floor(Math.random()*colors.length)],
    angle: Math.random()*360,
    spin: (Math.random()-0.5)*6,
    vx: (Math.random()-0.5)*4,
    vy: 3+Math.random()*4,
  }));
  let frame;
  function draw() {
    ctx2.clearRect(0,0,W,H);
    pieces.forEach(p => {
      ctx2.save();
      ctx2.translate(p.x, p.y);
      ctx2.rotate(p.angle * Math.PI/180);
      ctx2.fillStyle = p.color;
      ctx2.fillRect(-p.w/2, -p.h/2, p.w, p.h);
      ctx2.restore();
      p.x += p.vx; p.y += p.vy; p.angle += p.spin;
    });
    if (pieces.some(p => p.y < H)) frame = requestAnimationFrame(draw);
    else ctx2.clearRect(0,0,W,H);
  }
  cancelAnimationFrame(frame);
  draw();
}

/* ══════════════════════════════════════════
   TIMER
══════════════════════════════════════════ */
function startTimer(seconds, onTick, onEnd) {
  clearInterval(state.timerInterval);
  state.timer = seconds;
  onTick(state.timer);
  state.timerInterval = setInterval(() => {
    state.timer--;
    onTick(state.timer);
    if (state.timer <= 10) document.getElementById('game-timer').classList.add('timer-danger');
    if (state.timer <= 0) { clearInterval(state.timerInterval); onEnd(); }
  }, 1000);
}
function stopTimer() { clearInterval(state.timerInterval); }

function updateTimerDisplay(t) {
  document.getElementById('game-timer').textContent = t;
}

/* ══════════════════════════════════════════
   LIVES
══════════════════════════════════════════ */
function setLives(n) {
  state.lives = n;
  const hearts = ['','❤️','❤️❤️','❤️❤️❤️'];
  document.getElementById('game-lives').textContent = hearts[Math.max(0,n)] || '💔';
}

/* ══════════════════════════════════════════
   HOME SCREEN
══════════════════════════════════════════ */
function initHome() {
  loadGame();
  document.getElementById('player-name').value = state.playerName !== 'Hero' ? state.playerName : '';
  document.getElementById('home-star-count').textContent = state.totalStars;
}

document.getElementById('btn-start').addEventListener('click', () => {
  sfxClick();
  const name = document.getElementById('player-name').value.trim();
  if (!name) { document.getElementById('player-name').focus(); return; }
  state.playerName = name;
  saveGame();
  showScreen('screen-levels');
  renderLevelMap();
});

document.getElementById('btn-trophies').addEventListener('click', () => {
  sfxClick();
  const name = document.getElementById('player-name').value.trim();
  if (name) state.playerName = name;
  showScreen('screen-trophy');
  renderTrophyRoom();
});

/* ══════════════════════════════════════════
   LEVEL MAP
══════════════════════════════════════════ */
const LEVEL_NAMES  = ['Memory Match','Rock Paper Scissors','Tic Tac Toe','Reaction Time','Color Match','Math Quiz','Final Boss'];
const LEVEL_ICONS  = ['🧠','✊','❌⭕','⚡','🎨','➕','👾'];

function renderLevelMap() {
  document.getElementById('header-player-name').textContent = state.playerName;
  document.getElementById('header-star-count').textContent  = state.totalStars;

  const done = state.levelDone.filter(Boolean).length;
  document.getElementById('progress-text').textContent = `${done} / 7`;
  document.getElementById('progress-bar').style.width  = `${(done/7)*100}%`;

  for (let i = 1; i <= 7; i++) {
    const card   = document.getElementById(`level-card-${i}`);
    const stat   = document.getElementById(`lstat-${i}`);
    const unlocked = i === 1 || state.levelDone[i-2];

    card.classList.toggle('locked', !unlocked);
    card.classList.toggle('completed', state.levelDone[i-1]);

    stat.textContent = !unlocked ? '🔒' : state.levelDone[i-1] ? '✅ DONE' : 'PLAY';

    for (let s = 1; s <= 3; s++) {
      const el = document.getElementById(`l${i}s${s}`);
      el.textContent = s <= state.levelStars[i-1] ? '⭐' : '☆';
      el.classList.toggle('earned', s <= state.levelStars[i-1]);
    }
  }
}

document.querySelectorAll('.level-card').forEach(card => {
  card.addEventListener('click', () => {
    if (card.classList.contains('locked')) return;
    sfxClick();
    const lvl = parseInt(card.dataset.level);
    startLevel(lvl);
  });
});

document.getElementById('back-to-home').addEventListener('click', () => {
  sfxClick(); showScreen('screen-home'); initHome();
});

/* ══════════════════════════════════════════
   START LEVEL
══════════════════════════════════════════ */
function startLevel(lvl) {
  state.currentLevel = lvl;
  state.score = 0;
  setLives(3);
  document.getElementById('game-timer').classList.remove('timer-danger');
  document.getElementById('game-level-title').textContent = LEVEL_NAMES[lvl-1];
  document.getElementById('game-level-icon').textContent  = LEVEL_ICONS[lvl-1];
  document.getElementById('game-stars').textContent = state.totalStars;
  document.getElementById('game-score').textContent = 0;

  // Hide all game boards
  document.querySelectorAll('.game-board').forEach(b => b.classList.add('hidden'));

  showScreen('screen-game');

  const games = [null, initMemory, initRPS, initTTT, initReaction, initColor, initMath, initBoss];
  games[lvl]();
}

document.getElementById('back-to-levels').addEventListener('click', () => {
  sfxClick(); stopTimer(); showScreen('screen-levels'); renderLevelMap();
});

/* ══════════════════════════════════════════
   WIN SCREEN
══════════════════════════════════════════ */
function showWin(score, starsEarned, emoji='🎉', title='Level Complete!') {
  stopTimer();
  sfxWin();

  const prev = state.levelStars[state.currentLevel - 1];
  if (starsEarned > prev) {
    state.totalStars += (starsEarned - prev);
    state.levelStars[state.currentLevel - 1] = starsEarned;
  }
  state.levelDone[state.currentLevel - 1] = true;
  saveGame();

  document.getElementById('win-emoji').textContent   = emoji;
  document.getElementById('win-title').textContent   = title;
  document.getElementById('win-subtitle').textContent = `Well done, ${state.playerName}!`;
  document.getElementById('win-score').textContent   = score;
  document.getElementById('win-earned').textContent  = `${starsEarned} ⭐`;
  document.getElementById('win-total').textContent   = `${state.totalStars} ⭐`;

  // Animate stars
  for (let s = 1; s <= 3; s++) {
    const el = document.getElementById(`ws${s}`);
    el.style.animation = 'none';
    el.classList.remove('dim');
    el.textContent = s <= starsEarned ? '⭐' : '☆';
    if (s > starsEarned) el.classList.add('dim');
    void el.offsetWidth;
    el.style.animation = '';
    setTimeout(() => sfxStar(), (s-1)*350 + 200);
  }

  const isLast = state.currentLevel === 7;
  document.getElementById('btn-next-level').style.display = isLast ? 'none' : '';

  showScreen('screen-win');
  launchConfetti();
}

document.getElementById('btn-next-level').addEventListener('click', () => {
  sfxClick();
  startLevel(state.currentLevel + 1);
});
document.getElementById('btn-win-home').addEventListener('click', () => {
  sfxClick(); showScreen('screen-home'); initHome();
});

/* ══════════════════════════════════════════
   GAME 1 — MEMORY MATCH
══════════════════════════════════════════ */
const MEM_EMOJIS = ['🐶','🐱','🦊','🐸','🦋','🌸','🍕','⚡'];

function initMemory() {
  document.getElementById('game-memory').classList.remove('hidden');
  let mem = { flipped:[], matched:0, lock:false, moves:0 };
  const cards = [...MEM_EMOJIS,...MEM_EMOJIS].sort(()=>Math.random()-0.5);
  const grid  = document.getElementById('memory-grid');
  grid.innerHTML = '';
  state.score = 0;
  document.getElementById('game-score').textContent = 0;

  cards.forEach((emoji,i) => {
    const el = document.createElement('div');
    el.className = 'memory-card';
    el.innerHTML = `<div class="card-back">?</div><span>${emoji}</span>`;
    el.dataset.emoji = emoji;
    el.dataset.index = i;
    el.addEventListener('click', () => {
      if (mem.lock || el.classList.contains('flipped') || el.classList.contains('matched')) return;
      sfxClick();
      el.classList.add('flipped');
      mem.flipped.push(el);
      if (mem.flipped.length === 2) {
        mem.lock = true; mem.moves++;
        const [a,b] = mem.flipped;
        if (a.dataset.emoji === b.dataset.emoji) {
          a.classList.add('matched'); b.classList.add('matched');
          mem.matched += 2; mem.flipped = []; mem.lock = false;
          sfxCorrect();
          state.score += 10;
          document.getElementById('game-score').textContent = state.score;
          if (mem.matched === cards.length) {
            stopTimer();
            const stars = mem.moves <= 12 ? 3 : mem.moves <= 18 ? 2 : 1;
            setTimeout(() => showWin(state.score, stars,'🧠','Memory Master!'), 600);
          }
        } else {
          sfxWrong();
          setTimeout(() => {
            a.classList.remove('flipped'); b.classList.remove('flipped');
            mem.flipped = []; mem.lock = false;
          }, 900);
        }
      }
    });
    grid.appendChild(el);
  });

  startTimer(90, updateTimerDisplay, () => {
    const stars = mem.matched >= 12 ? 2 : mem.matched >= 8 ? 1 : 0;
    if (stars > 0) showWin(state.score, stars,'⏱','Time\'s Up!');
    else { sfxWrong(); showScreen('screen-levels'); renderLevelMap(); }
  });
}

/* ══════════════════════════════════════════
   GAME 2 — ROCK PAPER SCISSORS
══════════════════════════════════════════ */
function initRPS() {
  document.getElementById('game-rps').classList.remove('hidden');
  const MOVES = { rock:'✊', paper:'✋', scissors:'✌️' };
  const BEATS = { rock:'scissors', paper:'rock', scissors:'paper' };
  let rps = { player:0, cpu:0, round:0, lock:false };

  function updateScores() {
    document.getElementById('rps-player-score').textContent = rps.player;
    document.getElementById('rps-cpu-score').textContent    = rps.cpu;
    document.getElementById('game-score').textContent = rps.player * 10;
  }

  function setHands(playerMove, cpuMove, outcome) {
    const ph = document.getElementById('rps-player-hand');
    const ch = document.getElementById('rps-cpu-hand');
    ph.textContent = MOVES[playerMove];
    ch.textContent = MOVES[cpuMove];
    ph.className = `rps-hand ${outcome === 'win' ? 'win' : outcome === 'lose' ? 'lose' : 'draw'}`;
    ch.className = `rps-hand cpu ${outcome === 'win' ? 'lose' : outcome === 'lose' ? 'win' : 'draw'}`;
  }

  function play(playerMove) {
    if (rps.lock) return;
    rps.lock = true;
    sfxClick();

    // Shake animation before reveal
    const ph = document.getElementById('rps-player-hand');
    const ch = document.getElementById('rps-cpu-hand');
    ph.classList.add('shake'); ch.classList.add('shake');
    ph.textContent = '✊'; ch.textContent = '✊';

    const result = document.getElementById('rps-result');
    result.className = 'rps-result';
    result.textContent = '3... 2... 1...';

    setTimeout(() => {
      const cpuMove = Object.keys(MOVES)[Math.floor(Math.random()*3)];
      ph.classList.remove('shake'); ch.classList.remove('shake');

      let outcome, msg;
      if (playerMove === cpuMove) {
        outcome = 'draw'; msg = "🤝 It's a Draw!"; rps.round++;
      } else if (BEATS[playerMove] === cpuMove) {
        outcome = 'win'; msg = '🎉 You Win this round!';
        rps.player++; rps.round++;
        sfxCorrect();
      } else {
        outcome = 'lose'; msg = '😤 CPU Wins this round!';
        rps.cpu++; rps.round++;
        sfxWrong();
      }

      setHands(playerMove, cpuMove, outcome);
      result.textContent = msg;
      result.classList.add(outcome);
      updateScores();

      // Check game over (first to 3)
      if (rps.player >= 3 || rps.cpu >= 3) {
        stopTimer();
        if (rps.player >= 3) {
          const stars = rps.cpu === 0 ? 3 : rps.cpu === 1 ? 2 : 1;
          setTimeout(() => showWin(rps.player * 10, stars, '✊', 'Rock Star!'), 800);
        } else {
          setTimeout(() => { sfxWrong(); showScreen('screen-levels'); renderLevelMap(); }, 1500);
        }
      } else {
        setTimeout(() => {
          result.textContent = 'Choose your move!';
          result.className = 'rps-result';
          ph.className = 'rps-hand'; ch.className = 'rps-hand cpu';
          ph.textContent = '✊'; ch.textContent = '✊';
          rps.lock = false;
        }, 1200);
      }
    }, 900);
  }

  document.querySelectorAll('.rps-btn').forEach(btn => {
    btn.addEventListener('click', () => play(btn.dataset.move));
  });

  startTimer(90, updateTimerDisplay, () => {
    const stars = rps.player >= 2 ? 2 : rps.player >= 1 ? 1 : 0;
    if (stars > 0) showWin(rps.player * 10, stars, '⏱', "Time's Up!");
    else { sfxWrong(); showScreen('screen-levels'); renderLevelMap(); }
  });

  updateScores();
}

/* ══════════════════════════════════════════
   GAME 3 — TIC TAC TOE
══════════════════════════════════════════ */
function initTTT() {
  document.getElementById('game-ttt').classList.remove('hidden');
  let board = Array(9).fill('');
  let playerTurn = true;
  let wins = 0, losses = 0, roundScore = 0;
  const WINS = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

  function checkWin(b,p) { return WINS.find(c => c.every(i => b[i]===p)) || null; }
  function isFull(b)     { return b.every(c=>c!==''); }

  function render() {
    document.querySelectorAll('.ttt-cell').forEach((el,i) => {
      el.textContent = board[i];
      el.className = 'ttt-cell' + (board[i]==='X'?' x-cell':board[i]==='O'?' o-cell':'');
    });
  }

  function setStatus(msg) { document.getElementById('ttt-status').textContent = msg; }
  function updateScore()  { document.getElementById('game-score').textContent = roundScore; }

  function aiMove() {
    // Simple minimax-lite: try to win, block, else random
    for (const mark of ['O','X']) {
      for (let i=0;i<9;i++) {
        if (board[i]==='') {
          board[i]=mark;
          if (checkWin(board,mark)) { if(mark==='O') return; board[i]=''; break; }
          board[i]='';
        }
      }
    }
    // Center > corners > edges
    const pref=[4,0,2,6,8,1,3,5,7];
    for (const i of pref) { if(board[i]==='') { board[i]='O'; return; } }
  }

  function afterMove() {
    render();
    const winLine = checkWin(board,'X');
    const loseL   = checkWin(board,'O');
    if (winLine) {
      winLine.forEach(i=>document.querySelectorAll('.ttt-cell')[i].classList.add('win-cell'));
      sfxCorrect(); wins++; roundScore+=10; updateScore();
      setStatus(`🎉 You win! (${wins}W-${losses}L)`);
      playerTurn = false;
      if (wins >= 2) {
        const stars = wins >= 3 ? 3 : 2;
        setTimeout(() => showWin(roundScore, stars,'❌⭕','Strategist!'), 700);
      } else {
        setTimeout(resetRound, 1500);
      }
      return;
    }
    if (loseL || isFull(board)) {
      if (loseL) { sfxWrong(); losses++; setStatus(`😤 AI wins! (${wins}W-${losses}L)`); }
      else        { setStatus(`🤝 Draw! (${wins}W-${losses}L)`); }
      playerTurn = false;
      setTimeout(resetRound, 1500);
      return;
    }
    setStatus(playerTurn ? 'Your turn (X)' : 'AI thinking...');
    if (!playerTurn) {
      setTimeout(()=>{ aiMove(); playerTurn=true; afterMove(); }, 600);
    }
  }

  function resetRound() {
    board = Array(9).fill('');
    playerTurn = true; render();
    setStatus('Your turn (X)');
  }

  document.querySelectorAll('.ttt-cell').forEach((el,i) => {
    el.addEventListener('click', () => {
      if (!playerTurn || board[i]!=='') return;
      sfxClick();
      board[i]='X'; playerTurn=false; afterMove();
    });
  });

  document.getElementById('ttt-restart').onclick = resetRound;

  // No timer for TTT — play until 2 wins
  document.getElementById('game-timer').parentElement.style.display='none';
  updateScore(); setStatus('Your turn (X)'); render();
}

/* ══════════════════════════════════════════
   GAME 4 — REACTION TIME
══════════════════════════════════════════ */
function initReaction() {
  document.getElementById('game-reaction').classList.remove('hidden');
  let rState = { round: 0, times: [], totalRounds: 5, waiting: false, timeout: null };
  const box   = document.getElementById('reaction-box');
  const label = document.getElementById('reaction-label');

  function setPhase(phase, text) {
    box.className = 'reaction-box ' + phase;
    label.textContent = text;
  }

  function updateStats() {
    document.getElementById('reaction-round').textContent = rState.round + 1;
    if (rState.times.length > 0) {
      const last = rState.times[rState.times.length - 1];
      const avg  = Math.round(rState.times.reduce((a,b)=>a+b,0) / rState.times.length);
      document.getElementById('reaction-last').textContent = last;
      document.getElementById('reaction-avg').textContent  = avg;
      document.getElementById('game-score').textContent    = Math.max(0, 5000 - avg * 5);
    }
  }

  function nextRound() {
    if (rState.round >= rState.totalRounds) {
      stopTimer();
      const avg = Math.round(rState.times.reduce((a,b)=>a+b,0) / rState.times.length);
      const stars = avg < 250 ? 3 : avg < 400 ? 2 : 1;
      const score = Math.max(0, 5000 - avg * 5);
      showWin(score, stars, '⚡', 'Lightning Fast!');
      return;
    }
    setPhase('waiting', 'Tap to Start Round ' + (rState.round + 1));
    rState.waiting = false;
  }

  function startCountdown() {
    setPhase('ready', '⛔ Wait for GREEN...');
    rState.waiting = true;
    const delay = 1500 + Math.random() * 3000;
    rState.timeout = setTimeout(() => {
      rState.startTime = Date.now();
      setPhase('go', '⚡ TAP NOW!');
      playTone(880, 'sine', 0.15, 0.25);
    }, delay);
  }

  box.addEventListener('click', () => {
    // Phase: waiting to start
    if (!rState.waiting && box.classList.contains('waiting')) {
      startCountdown();
      return;
    }
    // Phase: tap now (green)
    if (box.classList.contains('go')) {
      const rt = Date.now() - rState.startTime;
      rState.times.push(rt);
      rState.round++;
      sfxCorrect();
      setPhase('waiting', '✅ ' + rt + ' ms!');
      updateStats();
      setTimeout(nextRound, 1000);
      return;
    }
    // Phase: too early (red)
    if (box.classList.contains('ready')) {
      clearTimeout(rState.timeout);
      sfxWrong();
      setPhase('early', '⚠️ Too Early! Wait for GREEN');
      setTimeout(startCountdown, 1500);
      return;
    }
  });

  startTimer(60, updateTimerDisplay, () => {
    clearTimeout(rState.timeout);
    const stars = rState.times.length >= 3 ? 1 : 0;
    if (stars > 0 && rState.times.length > 0) {
      const avg = Math.round(rState.times.reduce((a,b)=>a+b,0)/rState.times.length);
      showWin(Math.max(0, 5000 - avg*5), stars, '⏱', "Time's Up!");
    } else { sfxWrong(); showScreen('screen-levels'); renderLevelMap(); }
  });

  nextRound();
}

/* ══════════════════════════════════════════
   GAME 5 — COLOR MATCH
══════════════════════════════════════════ */
const COLORS = [
  {name:'Red',   hex:'#ef4444'},
  {name:'Blue',  hex:'#3b82f6'},
  {name:'Green', hex:'#10b981'},
  {name:'Yellow',hex:'#eab308'},
  {name:'Purple',hex:'#a855f7'},
  {name:'Orange',hex:'#f97316'},
  {name:'Pink',  hex:'#ec4899'},
  {name:'Cyan',  hex:'#06b6d4'},
];

function initColor() {
  document.getElementById('game-color').classList.remove('hidden');
  let cState = { round:0, correct:0, score:0 };

  function nextRound() {
    if (cState.round >= 10) {
      const stars = cState.correct >= 8 ? 3 : cState.correct >= 5 ? 2 : 1;
      showWin(cState.score, stars,'🌈','Color Master!');
      return;
    }
    cState.round++;
    // Pick a color to display as background
    const displayColor = COLORS[Math.floor(Math.random()*COLORS.length)];
    // Pick a word (may or may not match)
    const wordColor = COLORS[Math.floor(Math.random()*COLORS.length)];
    document.getElementById('color-display').style.background = displayColor.hex;
    document.getElementById('color-word').textContent  = wordColor.name;
    document.getElementById('color-word').style.color  = wordColor.hex;
    document.getElementById('color-feedback').textContent = '';

    // Choices: is the background color = the word text?
    // Player must pick the COLOR OF THE BACKGROUND (not the word)
    const choices = [displayColor, ...COLORS.filter(c=>c!==displayColor).sort(()=>Math.random()-0.5).slice(0,3)]
      .sort(()=>Math.random()-0.5);

    const grid = document.getElementById('color-choices');
    grid.innerHTML = '';
    choices.forEach(c => {
      const btn = document.createElement('button');
      btn.className = 'color-btn';
      btn.textContent = c.name;
      btn.style.borderColor = c.hex;
      btn.onclick = () => {
        document.querySelectorAll('.color-btn').forEach(b=>b.disabled=true);
        if (c === displayColor) {
          sfxCorrect(); cState.correct++; cState.score+=10;
          btn.classList.add('correct');
          document.getElementById('color-feedback').textContent = '✅ Correct!';
          document.getElementById('color-feedback').style.color = '#10b981';
        } else {
          sfxWrong();
          btn.classList.add('wrong');
          document.querySelector(`.color-btn:nth-child(${choices.indexOf(displayColor)+1})`)?.classList.add('correct');
          document.getElementById('color-feedback').textContent = `❌ It was ${displayColor.name}`;
          document.getElementById('color-feedback').style.color = '#ef4444';
        }
        document.getElementById('game-score').textContent = cState.score;
        setTimeout(nextRound, 1000);
      };
      grid.appendChild(btn);
    });
  }

  startTimer(60, updateTimerDisplay, () => {
    const stars = cState.correct >= 6 ? 2 : cState.correct >= 3 ? 1 : 0;
    if (stars>0) showWin(cState.score, stars,'⏱','Time\'s Up!');
    else { sfxWrong(); showScreen('screen-levels'); renderLevelMap(); }
  });

  nextRound();
}

/* ══════════════════════════════════════════
   GAME 6 — MATH QUIZ
══════════════════════════════════════════ */
function initMath() {
  document.getElementById('game-math').classList.remove('hidden');
  let mState = { q:0, correct:0, score:0, total:10 };
  document.getElementById('math-total').textContent = mState.total;

  function makeQuestion() {
    const ops = ['+','-','×','÷'];
    const op  = ops[Math.floor(Math.random()*ops.length)];
    let a,b,ans;
    if (op==='+') { a=Math.floor(Math.random()*50)+1; b=Math.floor(Math.random()*50)+1; ans=a+b; }
    if (op==='-') { a=Math.floor(Math.random()*50)+10; b=Math.floor(Math.random()*a)+1; ans=a-b; }
    if (op==='×') { a=Math.floor(Math.random()*12)+1; b=Math.floor(Math.random()*12)+1; ans=a*b; }
    if (op==='÷') { b=Math.floor(Math.random()*10)+1; ans=Math.floor(Math.random()*10)+1; a=ans*b; }
    return {q:`${a} ${op} ${b} = ?`, ans};
  }

  function nextQ() {
    if (mState.q >= mState.total) {
      const stars = mState.correct >= 9 ? 3 : mState.correct >= 7 ? 2 : 1;
      showWin(mState.score, stars,'🧮','Math Genius!');
      return;
    }
    mState.q++;
    document.getElementById('math-current').textContent = mState.q;
    document.getElementById('math-feedback').textContent = '';
    const {q,ans} = makeQuestion();
    document.getElementById('math-question').textContent = q;

    // Generate wrong answers
    const wrongs = new Set();
    while(wrongs.size < 3) {
      const w = ans + (Math.floor(Math.random()*10)-5);
      if (w!==ans && w>=0) wrongs.add(w);
    }
    const choices = [ans,...wrongs].sort(()=>Math.random()-0.5);
    const grid = document.getElementById('math-choices');
    grid.innerHTML = '';
    choices.forEach(c => {
      const btn = document.createElement('button');
      btn.className = 'math-btn';
      btn.textContent = c;
      btn.onclick = () => {
        document.querySelectorAll('.math-btn').forEach(b=>b.disabled=true);
        if (c === ans) {
          sfxCorrect(); mState.correct++; mState.score+=10;
          btn.classList.add('correct');
          document.getElementById('math-feedback').textContent='✅ Correct!';
          document.getElementById('math-feedback').style.color='#10b981';
        } else {
          sfxWrong(); btn.classList.add('wrong');
          document.getElementById('math-feedback').textContent=`❌ Answer was ${ans}`;
          document.getElementById('math-feedback').style.color='#ef4444';
        }
        document.getElementById('game-score').textContent = mState.score;
        setTimeout(nextQ, 900);
      };
      grid.appendChild(btn);
    });
  }

  startTimer(90, updateTimerDisplay, () => {
    const stars = mState.correct >= 7 ? 2 : mState.correct >= 4 ? 1 : 0;
    if (stars>0) showWin(mState.score, stars,'⏱','Time\'s Up!');
    else { sfxWrong(); showScreen('screen-levels'); renderLevelMap(); }
  });

  nextQ();
}

/* ══════════════════════════════════════════
   GAME 7 — FINAL BOSS QUIZ
══════════════════════════════════════════ */
const BOSS_QS = [
  {q:'What is 15 × 8?',          a:'120',  choices:['120','110','130','115']},
  {q:'Unscramble: ELCKI',        a:'LICK', choices:['LICK','KILL','LIKE','KICK']},
  {q:'Which color is RGB(255,0,0)?', a:'Red', choices:['Red','Blue','Green','Yellow']},
  {q:'Tic-Tac-Toe board has how many cells?', a:'9', choices:['9','6','12','8']},
  {q:'1 to 100: sum is?',        a:'5050', choices:['5050','4950','5000','5100']},
  {q:'What is √144?',            a:'12',   choices:['12','14','11','13']},
  {q:'PLANET scrambled = ?',     a:'PLANET',choices:['PLANET','TALPNE','ATNELP','NLAPTE']},
  {q:'How many hearts in a standard deck?', a:'13', choices:['13','12','11','14']},
  {q:'What is 2⁸?',              a:'256',  choices:['256','128','512','64']},
  {q:'GameVerse has how many levels?', a:'7', choices:['7','5','10','6']},
];

function initBoss() {
  document.getElementById('game-boss').classList.remove('hidden');
  let bState = { q:0, hp:100, score:0, correct:0 };
  const hpFill = document.getElementById('boss-hp-fill');

  function nextBossQ() {
    if (bState.q >= BOSS_QS.length || bState.hp <= 0) {
      const stars = bState.correct >= 8 ? 3 : bState.correct >= 5 ? 2 : 1;
      showWin(bState.score, stars,'👑','CHAMPION!');
      return;
    }
    const {q,a,choices} = BOSS_QS[bState.q];
    bState.q++;
    document.getElementById('boss-question').textContent = q;
    document.getElementById('boss-feedback').textContent = '';
    hpFill.style.width = `${bState.hp}%`;

    const grid = document.getElementById('boss-choices');
    grid.innerHTML = '';
    choices.forEach(c => {
      const btn = document.createElement('button');
      btn.className = 'boss-btn';
      btn.textContent = c;
      btn.onclick = () => {
        document.querySelectorAll('.boss-btn').forEach(b=>b.disabled=true);
        if (c === a) {
          sfxCorrect(); bState.correct++; bState.score+=15;
          bState.hp = Math.max(0, bState.hp - 10);
          hpFill.style.width = `${bState.hp}%`;
          btn.classList.add('correct');
          document.getElementById('boss-feedback').textContent='⚔️ Hit! Boss taking damage!';
          document.getElementById('boss-feedback').style.color='#10b981';
        } else {
          sfxWrong(); btn.classList.add('wrong');
          document.getElementById('boss-feedback').textContent=`💥 Boss blocks! Answer: ${a}`;
          document.getElementById('boss-feedback').style.color='#ef4444';
        }
        document.getElementById('game-score').textContent = bState.score;
        setTimeout(nextBossQ, 1000);
      };
      grid.appendChild(btn);
    });
  }

  startTimer(120, updateTimerDisplay, () => {
    const stars = bState.correct >= 6 ? 2 : bState.correct >= 3 ? 1 : 0;
    if (stars>0) showWin(bState.score, stars,'⏱','Time\'s Up!');
    else { sfxWrong(); showScreen('screen-levels'); renderLevelMap(); }
  });

  nextBossQ();
}

/* ══════════════════════════════════════════
   TROPHY ROOM
══════════════════════════════════════════ */
function renderTrophyRoom() {
  document.getElementById('trophy-player-name').textContent  = state.playerName;
  document.getElementById('trophy-total-stars').textContent  = state.totalStars;

  for (let i=1; i<=7; i++) {
    const item = document.getElementById(`trophy-${i}`);
    if (state.levelDone[i-1]) item.classList.add('unlocked');
    else item.classList.remove('unlocked');
  }

  const allDone = state.levelDone.every(Boolean);
  const cert = document.getElementById('certificate');
  if (allDone) {
    cert.classList.remove('hidden');
    document.getElementById('cert-name').textContent = state.playerName;
  } else {
    cert.classList.add('hidden');
  }
}

document.getElementById('back-from-trophy').addEventListener('click', () => {
  sfxClick(); showScreen('screen-home'); initHome();
});

document.getElementById('btn-save-cert').addEventListener('click', () => {
  sfxStar();
  // Print-to-PDF workaround — just show an alert with ASCII cert
  alert(
`╔══════════════════════════════╗
║   🏆 GAMEVERSE CERTIFICATE   ║
║                              ║
║  This certifies that         ║
║  ${state.playerName.padEnd(28)}║
║  has conquered all 7 levels! ║
║  Total Stars: ${String(state.totalStars).padEnd(15)}║
║  ⭐⭐⭐⭐⭐⭐⭐              ║
╚══════════════════════════════╝`
  );
});

/* ══════════════════════════════════════════
   BOOT
══════════════════════════════════════════ */
loadGame();
initHome();
showScreen('screen-home');