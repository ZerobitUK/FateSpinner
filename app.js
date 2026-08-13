// Audio Context Singleton for Synthesized Sounds
let audioCtx = null;
let soundEnabled = true;

function initAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

// Play tactile ticking synth sound
function playTick() {
  if (!soundEnabled) return;
  initAudioContext();
  if (!audioCtx) return;

  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  // Short, snappy pitch decay
  osc.frequency.setValueAtTime(800, now);
  osc.frequency.exponentialRampToValueAtTime(150, now + 0.03);

  // Short amplitude envelope
  gain.gain.setValueAtTime(0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

  osc.start(now);
  osc.stop(now + 0.04);
}

// Play victory chime fanfare
function playWinFanfare() {
  if (!soundEnabled) return;
  initAudioContext();
  if (!audioCtx) return;

  const now = audioCtx.currentTime;
  // A triumphant C major chord progression: C5 - E5 - G5 - C6
  const notes = [523.25, 659.25, 783.99, 1046.50];
  
  notes.forEach((freq, idx) => {
    const time = now + idx * 0.09;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    // Mix square and triangle for a retro rich sound
    osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.frequency.setValueAtTime(freq, time);
    
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.12, time + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.55);
    
    osc.start(time);
    osc.stop(time + 0.6);
  });
}

// Application State
const state = {
  names: [],
  isSpinning: false,
  currentAngle: 0,
  eliminationMode: false,
  originalNamesBackup: [],
  wittyHeadlines: [
    "No Volunteers? Spin the wheel!",
    "Who is the chosen one?",
    "Let destiny decide!",
    "Step up or get spun!",
    "Are you feeling lucky?",
    "The wheel of fate awaits!",
    "Who will take one for the team?",
    "Volunteers out of stock. Spinning...",
    "Let the selection process begin!",
    "Avoid eye contact... spin the wheel!"
  ],
  wittyRemarks: [
    "They were chosen by divine alignment!",
    "There is no escape from destiny.",
    "Congratulations! (Or should we say condolences?)",
    "The gods of random numbers have spoken.",
    "You've been selected! Time to shine.",
    "No pressure, but everyone is watching you now.",
    "It was written in the stars (and canvas pixels).",
    "Run, hide, or perform! You are the chosen one.",
    "Resistance is futile. Step up!"
  ],
  presets: {
    volunteers: ["Alice", "Bob", "Charlie", "Diana", "Ethan", "Fiona", "George", "Hannah"],
    numbers: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"],
    lunch: ["Pizza", "Sushi", "Burgers", "Salad", "Tacos", "Thai", "Indian", "Sandwiches"],
    "truth-dare": ["Truth: Worst habit?", "Dare: Sing a song!", "Truth: Secret fear?", "Dare: Do 10 pushups!", "Truth: Funniest memory?", "Dare: Funny face selfie!", "Truth: Last lie told?", "Dare: Robot dance!"]
  }
};

// Colors palette for wheel sectors
const presetColors = [
  '#8b5cf6', // Violet
  '#06b6d4', // Cyan
  '#ec4899', // Pink
  '#f59e0b', // Amber
  '#10b981', // Emerald
  '#3b82f6', // Blue
  '#ef4444', // Red
  '#84cc16'  // Lime
];

function getSectorColor(index, total) {
  if (total <= presetColors.length) {
    return presetColors[index % total];
  }
  // Smoothly distributed HSL colors for high count
  const hue = Math.floor((index * 360) / total);
  return `hsl(${hue}, 72%, 48%)`;
}

// DOM Elements
const namesTextarea = document.getElementById('names-textarea');
const eliminationToggle = document.getElementById('elimination-toggle');
const resetGameBtn = document.getElementById('reset-game-btn');
const shuffleBtn = document.getElementById('shuffle-btn');
const clearBtn = document.getElementById('clear-btn');
const soundToggle = document.getElementById('sound-toggle');
const canvas = document.getElementById('wheel-canvas');
const ctx = canvas.getContext('2d');
const spinBtn = document.getElementById('spin-btn');
const totalCountEl = document.getElementById('total-count');
const wittyHeadlineEl = document.getElementById('witty-headline');

// Winner Modal Elements
const winnerModal = document.getElementById('winner-modal');
const winnerNameEl = document.getElementById('winner-name');
const winnerRemarkEl = document.getElementById('winner-witty-remark');
const modalSpinAgainBtn = document.getElementById('modal-spin-again');
const modalRemoveSpinBtn = document.getElementById('modal-remove-spin');
const modalCloseBtn = document.getElementById('modal-close');

// Canvas Details
let dotAnimationOffset = 0;
let lastTickIndex = -1;
let lastTickTime = 0;

// Setup Event Listeners
window.addEventListener('DOMContentLoaded', () => {
  loadFromLocalStorage();
  updateHeadline();
  resizeCanvas();
  drawWheel();
  
  // Handle window resizing
  window.addEventListener('resize', () => {
    resizeCanvas();
    drawWheel();
  });
});

// Event Listeners for UI

namesTextarea.addEventListener('input', () => {
  const lines = namesTextarea.value.split('\n')
    .map(name => name.trim())
    .filter(name => name !== '');
  state.names = lines;
  updateTotalCount();
  drawWheel();
  saveToLocalStorage();
});

shuffleBtn.addEventListener('click', () => {
  if (state.names.length < 2) return;
  initAudioContext();
  // Fisher-Yates Shuffle
  for (let i = state.names.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [state.names[i], state.names[j]] = [state.names[j], state.names[i]];
  }
  updateTextareaFromState();
  drawWheel();
  saveToLocalStorage();
  
  // Quick play a subtle tick for tactile feedback
  playTick();
});

clearBtn.addEventListener('click', () => {
  state.names = [];
  updateTextareaFromState();
  drawWheel();
  saveToLocalStorage();
  updateTotalCount();
});

soundToggle.addEventListener('change', () => {
  soundEnabled = soundToggle.checked;
  if (soundEnabled) {
    initAudioContext();
    playTick();
  }
});

eliminationToggle.addEventListener('change', () => {
  state.eliminationMode = eliminationToggle.checked;
  // If turned off mid-game, restore backup list
  if (!state.eliminationMode && state.originalNamesBackup.length > 0) {
    state.names = [...state.originalNamesBackup];
    state.originalNamesBackup = [];
    updateTextareaFromState();
    drawWheel();
    saveToLocalStorage();
    updateTotalCount();
    updateResetButtonVisibility();
  }
});

resetGameBtn.addEventListener('click', () => {
  if (state.originalNamesBackup.length > 0) {
    state.names = [...state.originalNamesBackup];
    state.originalNamesBackup = [];
    updateTextareaFromState();
    drawWheel();
    saveToLocalStorage();
    updateTotalCount();
    updateResetButtonVisibility();
    playTick();
  }
});

// Presets removed (user adds manually)

// Spin Button Logic
spinBtn.addEventListener('click', startSpin);

// Modal Button Action Logic
modalCloseBtn.addEventListener('click', hideWinnerModal);
modalSpinAgainBtn.addEventListener('click', () => {
  hideWinnerModal();
  if (state.eliminationMode && state.originalNamesBackup.length > 0) {
    state.names = [...state.originalNamesBackup];
    state.originalNamesBackup = [];
    updateTextareaFromState();
    drawWheel();
    saveToLocalStorage();
    updateTotalCount();
    updateResetButtonVisibility();
  }
  startSpin();
});
modalRemoveSpinBtn.addEventListener('click', () => {
  const winner = winnerNameEl.textContent;
  // Remove first occurrence of winner name
  const idx = state.names.indexOf(winner);
  if (idx > -1) {
    state.names.splice(idx, 1);
    updateTextareaFromState();
    drawWheel();
    saveToLocalStorage();
    updateTotalCount();
  }
  hideWinnerModal();
  setTimeout(() => {
    startSpin();
  }, 300);
});

// Actions

function updateTextareaFromState() {
  namesTextarea.value = state.names.join('\n');
}

function updateTotalCount() {
  const count = state.names.length;
  totalCountEl.textContent = `${count} ${count === 1 ? 'option' : 'options'} on the wheel`;
}

function updateHeadline() {
  const idx = Math.floor(Math.random() * state.wittyHeadlines.length);
  wittyHeadlineEl.textContent = state.wittyHeadlines[idx];
}

function saveToLocalStorage() {
  localStorage.setItem('fate_spinner_names', JSON.stringify(state.names));
}

function updateResetButtonVisibility() {
  if (state.originalNamesBackup && state.originalNamesBackup.length > 0) {
    resetGameBtn.classList.remove('hidden');
  } else {
    resetGameBtn.classList.add('hidden');
  }
}

function loadFromLocalStorage() {
  const saved = localStorage.getItem('fate_spinner_names');
  if (saved) {
    try {
      state.names = JSON.parse(saved);
      updateTextareaFromState();
      updateTotalCount();
    } catch (e) {
      // fallback
      state.names = [...state.presets.volunteers];
    }
  } else {
    // Default preset
    state.names = [...state.presets.volunteers];
    updateTextareaFromState();
    updateTotalCount();
  }
}

// Canvas Wheel Rendering
function resizeCanvas() {
  // We use CSS to scale the canvas but keep width/height properties fixed at 550x550
  // for high-res layout drawing crispness.
  canvas.width = 550;
  canvas.height = 550;
}

function drawWheel() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2;
  const radius = canvas.width / 2 - 15;
  const total = state.names.length;
  
  // Draw placeholder if no names
  if (total === 0) {
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.stroke();
    
    ctx.fillStyle = '#9ca3af';
    ctx.font = "italic 16px 'Outfit', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText("Enter some names to load the wheel", centerX, centerY);
    return;
  }

  const sectorAngle = (2 * Math.PI) / total;
  
  // Draw background sectors
  for (let i = 0; i < total; i++) {
    const startAngle = i * sectorAngle + state.currentAngle;
    const endAngle = startAngle + sectorAngle;
    
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.arc(centerX, centerY, radius, startAngle, endAngle);
    ctx.closePath();
    
    ctx.fillStyle = getSectorColor(i, total);
    ctx.fill();
    
    // Subtle separator line
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(11, 15, 25, 0.4)';
    ctx.stroke();
  }

  // Draw name labels inside sectors
  for (let i = 0; i < total; i++) {
    const startAngle = i * sectorAngle + state.currentAngle;
    const middleAngle = startAngle + sectorAngle / 2;
    
    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(middleAngle);
    
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    
    // Scale text size dynamically based on sector count and name lengths
    let fontSize = Math.max(10, Math.min(26, 350 / total));
    ctx.font = `600 ${fontSize}px 'Outfit', sans-serif`;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
    ctx.shadowBlur = 4;
    
    const name = state.names[i];
    let displayText = name;
    const maxTextWidth = radius * 0.65; // space available for text
    
    if (ctx.measureText(displayText).width > maxTextWidth) {
      while (ctx.measureText(displayText + '...').width > maxTextWidth && displayText.length > 1) {
        displayText = displayText.slice(0, -1);
      }
      displayText += '...';
    }
    
    // Draw text centered in the sector radius band
    ctx.fillText(displayText, radius - 25, 0);
    ctx.restore();
  }
  
  // Draw glowing outer ring
  ctx.save();
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(139, 92, 246, 0.2)';
  ctx.stroke();
  
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius - 4, 0, 2 * Math.PI);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.stroke();
  ctx.restore();

  // Draw outer rim dots (flashing light bulb effect)
  const numDots = Math.max(12, total * 2);
  for (let i = 0; i < numDots; i++) {
    // Offset is driven by wheel position to make them rotate/shimmer naturally
    const angle = i * (2 * Math.PI / numDots) + dotAnimationOffset;
    const dotX = centerX + (radius - 3) * Math.cos(angle);
    const dotY = centerY + (radius - 3) * Math.sin(angle);
    
    ctx.beginPath();
    ctx.arc(dotX, dotY, 4, 0, 2 * Math.PI);
    
    // Alternate yellow and white colors
    const isLit = (Math.floor(i + dotAnimationOffset * 5) % 2 === 0);
    ctx.fillStyle = isLit ? '#fbbf24' : '#ffffff';
    
    if (isLit) {
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 8;
    } else {
      ctx.shadowBlur = 0;
    }
    
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Draw inner circle border
  ctx.beginPath();
  ctx.arc(centerX, centerY, 52, 0, 2 * Math.PI);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.fill();
}

// Spin Physics
let spinAnimationId = null;

function startSpin() {
  if (state.isSpinning || state.names.length === 0) return;
  
  // Elimination Mode reset logic if only 1 person remains on the wheel
  if (state.eliminationMode && state.names.length <= 1) {
    if (state.originalNamesBackup.length > 0) {
      state.names = [...state.originalNamesBackup];
      state.originalNamesBackup = [];
      updateTextareaFromState();
      drawWheel();
      saveToLocalStorage();
      updateTotalCount();
      updateResetButtonVisibility();
    } else {
      alert("Please add more names to start an elimination game!");
      return;
    }
  }

  // Backup original participant list when initiating elimination gauntlet
  if (state.eliminationMode && state.originalNamesBackup.length === 0) {
    state.originalNamesBackup = [...state.names];
    updateResetButtonVisibility();
  }
  
  initAudioContext();
  state.isSpinning = true;
  spinBtn.disabled = true;
  
  // Pick random witty headline for this spin session
  updateHeadline();
  
  const startAngle = state.currentAngle % (2 * Math.PI);
  // Spin between 7 to 10 full rotations plus a random offset
  const rotations = 7 + Math.random() * 4;
  const targetRotation = rotations * 2 * Math.PI;
  
  const duration = 4500 + Math.random() * 1500; // 4.5 to 6 seconds duration
  const startTime = performance.now();
  
  lastTickIndex = -1;
  lastTickTime = 0;

  function easeOutQuart(t) {
    return 1 - (--t) * t * t * t;
  }
  
  function animate(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    
    // Update rotation
    const easedProgress = easeOutQuart(progress);
    state.currentAngle = startAngle + targetRotation * easedProgress;
    
    // Rotate dots a bit differently for dynamic shimmer
    dotAnimationOffset = state.currentAngle * 0.6;
    
    // Calculate ticker sound collisions
    triggerTickSounds(currentTime);
    
    drawWheel();
    
    if (progress < 1) {
      spinAnimationId = requestAnimationFrame(animate);
    } else {
      stopSpin();
    }
  }
  
  spinAnimationId = requestAnimationFrame(animate);
}

function triggerTickSounds(currentTime) {
  const total = state.names.length;
  const sectorAngle = (2 * Math.PI) / total;
  
  // Find relative sector under pointer (pointing down at top: 270 deg or -Math.PI/2 rad)
  // Pointer is at 12 o'clock (3*PI/2)
  const pointerOffset = 3 * Math.PI / 2;
  
  // relative angle on the wheel pointing at the top pointer
  let relativeAngle = (pointerOffset - state.currentAngle) % (2 * Math.PI);
  if (relativeAngle < 0) {
    relativeAngle += 2 * Math.PI;
  }
  
  const currentSectorIndex = Math.floor(relativeAngle / sectorAngle) % total;
  
  if (currentSectorIndex !== lastTickIndex) {
    // Prevent tick audio clipping when spinning extremely fast
    if (currentTime - lastTickTime > 40) {
      playTick();
      lastTickTime = currentTime;
    }
    lastTickIndex = currentSectorIndex;
  }
}

function stopSpin() {
  state.isSpinning = false;
  spinBtn.disabled = false;
  cancelAnimationFrame(spinAnimationId);
  
  // Calculate final landing
  const total = state.names.length;
  const sectorAngle = (2 * Math.PI) / total;
  const pointerOffset = 3 * Math.PI / 2;
  
  let relativeAngle = (pointerOffset - state.currentAngle) % (2 * Math.PI);
  if (relativeAngle < 0) {
    relativeAngle += 2 * Math.PI;
  }
  
  const landedIndex = Math.floor(relativeAngle / sectorAngle) % total;
  const landedName = state.names[landedIndex];
  
  handleSpinResult(landedIndex, landedName);
}

function handleSpinResult(landedIndex, landedName) {
  if (!state.eliminationMode) {
    showWinnerModal(landedName, false, false);
  } else {
    // Remove the eliminated player immediately
    state.names.splice(landedIndex, 1);
    updateTextareaFromState();
    drawWheel();
    saveToLocalStorage();
    updateTotalCount();
    updateResetButtonVisibility();
    
    if (state.names.length > 1) {
      // Regular elimination round (still have >1 name left)
      showWinnerModal(landedName, true, false);
    } else {
      // Last person standing!
      const grandWinnerName = state.names[0];
      showWinnerModal(grandWinnerName, true, true);
    }
  }
}

// Winner Modal Actions & Confetti/Fireworks
const confettiCanvas = document.getElementById('modal-confetti');
const cCtx = confettiCanvas.getContext('2d');
let confettiParticles = [];
let confettiAnimationId = null;
let fireworkTimerId = null;

function resizeConfettiCanvas() {
  confettiCanvas.width = winnerModal.clientWidth;
  confettiCanvas.height = winnerModal.clientHeight;
}

class FireworkSpark {
  constructor(x, y, color) {
    this.x = x;
    this.y = y;
    this.size = Math.random() * 4 + 3;
    this.color = color || `hsl(${Math.random() * 360}, 100%, 60%)`;
    
    // Radial speed
    const angle = Math.random() * 2 * Math.PI;
    const speed = Math.random() * 7 + 3;
    this.speedX = Math.cos(angle) * speed;
    this.speedY = Math.sin(angle) * speed;
    
    this.gravity = 0.15;
    this.friction = 0.95;
    this.opacity = 1;
    this.decay = Math.random() * 0.015 + 0.015;
  }
  
  update() {
    this.speedX *= this.friction;
    this.speedY *= this.friction;
    this.speedY += this.gravity;
    this.x += this.speedX;
    this.y += this.speedY;
    this.opacity -= this.decay;
  }
  
  draw() {
    cCtx.save();
    cCtx.globalAlpha = this.opacity;
    cCtx.fillStyle = this.color;
    cCtx.shadowBlur = 6;
    cCtx.shadowColor = this.color;
    cCtx.beginPath();
    cCtx.arc(this.x, this.y, this.size, 0, 2 * Math.PI);
    cCtx.fill();
    cCtx.restore();
  }
}

function createFirework(x, y) {
  const color = `hsl(${Math.random() * 360}, 100%, 65%)`;
  const count = 55 + Math.floor(Math.random() * 35);
  for (let i = 0; i < count; i++) {
    confettiParticles.push(new FireworkSpark(x, y, color));
  }
}

function initConfetti() {
  resizeConfettiCanvas();
  confettiParticles = [];
  
  // Initial center fireworks burst
  createFirework(confettiCanvas.width / 2, confettiCanvas.height / 2 - 100);
  createFirework(confettiCanvas.width / 2 - 120, confettiCanvas.height / 2 + 50);
  createFirework(confettiCanvas.width / 2 + 120, confettiCanvas.height / 2 + 50);
  
  // Schedule continuous firework explosions on screen
  if (fireworkTimerId) clearInterval(fireworkTimerId);
  fireworkTimerId = setInterval(() => {
    // Spawn across the screen (avoiding middle area occupied by text box for clarity)
    const side = Math.random() > 0.5 ? 'left' : 'right';
    const rx = side === 'left' 
      ? Math.random() * (confettiCanvas.width * 0.3) 
      : confettiCanvas.width - Math.random() * (confettiCanvas.width * 0.3);
    const ry = Math.random() * (confettiCanvas.height * 0.7);
    createFirework(rx, ry);
  }, 600);
}

function animateConfetti() {
  cCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  
  for (let i = confettiParticles.length - 1; i >= 0; i--) {
    const p = confettiParticles[i];
    p.update();
    if (p.opacity <= 0) {
      confettiParticles.splice(i, 1);
    } else {
      p.draw();
    }
  }

  confettiAnimationId = requestAnimationFrame(animateConfetti);
}

function showWinnerModal(name, isElimination = false, isGrandWinner = false) {
  const trophyEl = document.querySelector('.trophy-icon i');
  const labelEl = document.querySelector('.winner-label');
  const remainingContainer = document.getElementById('remaining-container');
  const remainingList = document.getElementById('remaining-list');
  
  // Configure styling based on the game outcome
  if (isElimination) {
    if (isGrandWinner) {
      // Grand Winner of Elimination Mode
      trophyEl.className = "fa-solid fa-crown"; // Crown for the survivor
      trophyEl.style.color = "#fbbf24";
      labelEl.textContent = "🏆 The Last One Standing is...";
      winnerNameEl.textContent = name;
      winnerRemarkEl.textContent = "They survived the elimination gauntlet!";
      
      remainingContainer.classList.add('hidden');
      
      // Modal buttons configurations
      modalSpinAgainBtn.style.display = "inline-flex";
      modalSpinAgainBtn.innerHTML = '<i class="fa-solid fa-arrows-rotate"></i> Reset & Play Again';
      modalRemoveSpinBtn.style.display = "none";
    } else {
      // Regular elimination landing
      trophyEl.className = "fa-solid fa-skull-crossbones"; // Skull for elimination
      trophyEl.style.color = "#ef4444";
      labelEl.textContent = "🔥 Eliminated from the wheel...";
      winnerNameEl.textContent = name;
      winnerRemarkEl.textContent = "They've been knocked out of the game!";
      
      // Populate remaining list
      remainingContainer.classList.remove('hidden');
      remainingContainer.querySelector('.remaining-title').textContent = `Remaining on the Wheel (${state.names.length}):`;
      remainingList.innerHTML = '';
      state.names.forEach(remName => {
        const span = document.createElement('span');
        span.className = 'remaining-badge';
        span.textContent = remName;
        remainingList.appendChild(span);
      });
      
      // Modal buttons configurations
      modalSpinAgainBtn.style.display = "none";
      modalRemoveSpinBtn.style.display = "inline-flex";
      modalRemoveSpinBtn.innerHTML = '<i class="fa-solid fa-user-minus"></i> Eliminate & Spin Next';
    }
  } else {
    // Standard Mode Winner
    trophyEl.className = "fa-solid fa-trophy";
    trophyEl.style.color = "#fbbf24";
    labelEl.textContent = "And the winner is...";
    winnerNameEl.textContent = name;
    
    const remarkIdx = Math.floor(Math.random() * state.wittyRemarks.length);
    winnerRemarkEl.textContent = state.wittyRemarks[remarkIdx];
    
    remainingContainer.classList.add('hidden');
    
    // Modal buttons configurations
    modalSpinAgainBtn.style.display = "inline-flex";
    modalSpinAgainBtn.innerHTML = '<i class="fa-solid fa-rotate-right"></i> Spin Again';
    modalRemoveSpinBtn.style.display = "inline-flex";
    modalRemoveSpinBtn.innerHTML = '<i class="fa-solid fa-user-minus"></i> Remove & Spin';
  }
  
  winnerModal.classList.remove('hidden');
  
  // Play custom chime
  playWinFanfare();
  
  // Fire fireworks
  initConfetti();
  cancelAnimationFrame(confettiAnimationId);
  animateConfetti();
  
  // Accessibility focus
  winnerModal.focus();
}

function hideWinnerModal() {
  winnerModal.classList.add('hidden');
  cancelAnimationFrame(confettiAnimationId);
  if (fireworkTimerId) {
    clearInterval(fireworkTimerId);
    fireworkTimerId = null;
  }
  cCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
}
