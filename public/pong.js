import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";

import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  collection,
  addDoc,
  query,
  orderBy,
  limit,
  getDocs,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";
const BALL_HIT_SPEED_INCREASE = 0.25;
const $ = (id) => document.getElementById(id);

const canvas = $("gameCanvas");
const ctx = canvas.getContext("2d");

const LOCAL_KEY = "pongArenaProfileV2";
const RECORDS_KEY = "pongArenaRecordsV2";

const difficulties = {
  rookie: {
    label: "ROOKIE",
    cpuSpeed: 3.1,
    delay: 18,
    error: 34,
    reward: 1
  },
  amateur: {
    label: "AMATEUR",
    cpuSpeed: 3.8,
    delay: 12,
    error: 25,
    reward: 1.15
  },
  pro: {
    label: "PRO",
    cpuSpeed: 4.6,
    delay: 7,
    error: 17,
    reward: 1.35
  },
  expert: {
    label: "EXPERT",
    cpuSpeed: 5.4,
    delay: 3,
    error: 9,
    reward: 1.65
  },
  master: {
    label: "MASTER",
    cpuSpeed: 6,
    delay: 1,
    error: 6,
    reward: 2
  }
};

const upgrades = {
  paddleSpeed: {
    name: "PADDLE SPEED",
    description: "Move your paddle faster.",
    levels: [8, 16, 25, 35],
    costs: [80, 150, 250, 400]
  },

  paddlePower: {
    name: "PADDLE POWER",
    description: "Add speed after your paddle hits.",
    levels: [0.15, 0.3, 0.45, 0.6],
    costs: [100, 180, 300, 450]
  },

  paddleSize: {
    name: "PADDLE SIZE",
    description: "Increase your paddle height.",
    levels: [4, 8, 13, 18],
    costs: [120, 220, 350, 500]
  },

  paddleRecovery: {
    name: "PADDLE RECOVERY",
    description: "Recover more smoothly after effects.",
    levels: [8, 16, 25, 35],
    costs: [90, 170, 280, 420]
  },

  coinMultiplier: {
    name: "COIN MULTIPLIER",
    description: "Earn more from valid matches.",
    levels: [1.1, 1.2, 1.35, 1.5],
    costs: [150, 300, 500, 750]
  },

  ballControl: {
    name: "BALL CONTROL",
    description: "Subtle angle control on your hits.",
    levels: [5, 10, 16, 22],
    costs: [110, 200, 330, 480]
  }
};

const custom = {
  balls: {
    classic: {
      name: "CLASSIC BALL",
      desc: "White neon ball.",
      cost: 0,
      color: "#fff"
    },
    fire: {
      name: "FIRE BALL",
      desc: "Orange trail. Cosmetic.",
      cost: 150,
      color: "#ff6b20"
    },
    ice: {
      name: "ICE BALL",
      desc: "Frosty blue trail.",
      cost: 150,
      color: "#a9f5ff"
    },
    plasma: {
      name: "PLASMA BALL",
      desc: "Pulsing purple/cyan glow.",
      cost: 225,
      color: "#bf55ff"
    },
    explosive: {
      name: "EXPLOSIVE BALL",
      desc: "Chance to split on paddle hit.",
      cost: 500,
      color: "#ff3b81"
    },
    shadow: {
      name: "SHADOW BALL",
      desc: "Fade effect on direction change.",
      cost: 275,
      color: "#7d4dff"
    },
    star: {
      name: "STAR BALL",
      desc: "Bright star-like glow.",
      cost: 350,
      color: "#ffe45e"
    }
  },

  paddles: {
    classic: {
      name: "CLASSIC PADDLE",
      desc: "White paddle.",
      cost: 0,
      color: "#fff"
    },
    cyan: {
      name: "NEON CYAN",
      desc: "Cyan glow.",
      cost: 100,
      color: "#00eaff"
    },
    pink: {
      name: "NEON PINK",
      desc: "Pink glow.",
      cost: 100,
      color: "#ff2bd6"
    },
    fire: {
      name: "FIRE PADDLE",
      desc: "Orange/red glow.",
      cost: 200,
      color: "#ff6b20"
    },
    ice: {
      name: "ICE PADDLE",
      desc: "Blue/white glow.",
      cost: 200,
      color: "#a9f5ff"
    },
    plasma: {
      name: "PLASMA PADDLE",
      desc: "Purple/cyan glow.",
      cost: 300,
      color: "#bf55ff"
    },
    gold: {
      name: "GOLD PADDLE",
      desc: "Coin-like shine.",
      cost: 450,
      color: "#ffd34e"
    }
  },

  arenas: {
    classic: {
      name: "CLASSIC GRID",
      desc: "The original arena.",
      cost: 0,
      colors: ["#0b1727", "#00eaff"]
    },
    blue: {
      name: "CYBER BLUE",
      desc: "Blue and cyan palette.",
      cost: 150,
      colors: ["#071b39", "#00b8ff"]
    },
    crimson: {
      name: "CRIMSON NIGHT",
      desc: "Dark red and pink.",
      cost: 225,
      colors: ["#250c25", "#ff2bd6"]
    },
    toxic: {
      name: "TOXIC GREEN",
      desc: "Green and dark purple.",
      cost: 300,
      colors: ["#112217", "#8dff3f"]
    },
    space: {
      name: "SPACE ARENA",
      desc: "Dark space with stars.",
      cost: 400,
      colors: ["#080817", "#a675ff"]
    }
  }
};

const defaults = {
  coins: 300,
  upgrades: {},
  unlockedBallStyles: ["classic"],
  unlockedPaddleStyles: ["classic"],
  unlockedArenaStyles: ["classic"],
  equippedBallStyle: "classic",
  equippedPaddleStyle: "classic",
  equippedArenaStyle: "classic",
  selectedDifficulty: "rookie",
  gamesPlayed: 0,
  wins: 0,
  losses: 0,
  totalScore: 0,
  highestScore: 0,
  twoPlayerWins: 0
};

let user = null;
let profile = loadProfile();
let db = null;

let customTab = "balls";
let statTab = "highestScore";
let gameRunning = false;
let matchOver = false;
let gameMode = "cpu";
let targetScore = 5;
let keys = {};
let extras = [];
let frame = 0;

const player = {
  x: 20,
  y: 200,
  width: 15,
  height: 100,
  speed: 7,
  score: 0
};

const opponent = {
  x: 865,
  y: 200,
  width: 15,
  height: 100,
  speed: 4,
  score: 0
};

const ball = {
  x: 450,
  y: 250,
  radius: 10,
  speedX: 5,
  speedY: 4,
  lastSplit: -999
};

function loadProfile() {
  try {
    return {
      ...structuredClone(defaults),
      ...JSON.parse(localStorage.getItem(profileStorageKey()) || "{}")
    };
  } catch {
    return structuredClone(defaults);
  }
}

function profileStorageKey(uid = user?.uid) {
  return uid ? `${LOCAL_KEY}:${uid}` : LOCAL_KEY;
}

function saveProfile() {
  localStorage.setItem(profileStorageKey(), JSON.stringify(profile));
  updateCoins();
  syncProfile();
}

function updateCoins() {
  document.querySelectorAll(".coin-value").forEach((element) => {
    element.textContent = profile.coins;
  });

  $("coinBalance").textContent = `◈ ${profile.coins}`;
}

function toast(message) {
  const element = $("toast");

  element.textContent = message;
  element.classList.add("show");

  clearTimeout(toast.timer);

  toast.timer = setTimeout(() => {
    element.classList.remove("show");
  }, 2300);
}

function showScreen(id) {
  document
    .querySelectorAll(".screen")
    .forEach((screen) => {
      screen.classList.toggle("active", screen.id === id);
    });

  // Always close the match popup when changing screens.
  $("matchModal").hidden = true;

  if (id === "gameScreen") {
    gameRunning = true;
    resetGame();
  } else {
    gameRunning = false;
  }

  if (id === "upgradesScreen") {
    renderUpgrades();
  }

  if (id === "customizationScreen") {
    renderCustomization();
  }

  if (id === "leaderboardScreen") {
    renderLeaderboard();
  }
}

document.querySelectorAll("[data-screen]").forEach((button) => {
  button.addEventListener("click", () => {
    showScreen(button.dataset.screen);
  });
});

document.addEventListener("keydown", (event) => {
  keys[event.key.toLowerCase()] = true;

  if (
    ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(
      event.key
    )
  ) {
    event.preventDefault();
  }
});

document.addEventListener("keyup", (event) => {
  keys[event.key.toLowerCase()] = false;
});

function setupSelectors() {
  Object.entries(difficulties).forEach(([key, difficulty]) => {
    ["difficultySelect", "customDifficultySelect"].forEach((id) => {
      $(id).add(new Option(difficulty.label, key));
    });
  });

  $("difficultySelect").value = profile.selectedDifficulty;
  $("customDifficultySelect").value = profile.selectedDifficulty;

  $("customDifficultySelect").onchange = () => {
    profile.selectedDifficulty = $("customDifficultySelect").value;
    $("difficultySelect").value = profile.selectedDifficulty;
    saveProfile();
    toast("DIFFICULTY SAVED");
  };

  $("difficultySelect").onchange = () => {
    profile.selectedDifficulty = $("difficultySelect").value;
    $("customDifficultySelect").value = profile.selectedDifficulty;
    saveProfile();
  };

  $("modeSelect").onchange = () => {
    $("difficultyWrap").hidden = $("modeSelect").value !== "cpu";
    gameMode = $("modeSelect").value;
    updateInstructions();
  };

  $("matchLength").onchange = () => {
    targetScore = Number($("matchLength").value);
  };
}

function renderUpgrades() {
  updateCoins();

  const grid = $("upgradeGrid");
  grid.innerHTML = "";

  Object.entries(upgrades).forEach(([key, upgrade]) => {
    const level = profile.upgrades[key] || 0;
    const maximum = upgrade.levels.length;
    const current = level ? upgrade.levels[level - 1] : 0;
    const next = level < maximum ? upgrade.levels[level] : null;

    const card = document.createElement("article");
    card.className = "upgrade-card";

    card.innerHTML = `
      <h3>${upgrade.name}</h3>
      <p>${upgrade.description}</p>
      <div class="level">LEVEL ${level}/${maximum}</div>
      <p>
        Current: <b>${formatEffect(key, current)}</b><br>
        Next: <b>
          ${next === null ? "MAXED" : formatEffect(key, next)}
        </b>
      </p>
      <button class="small-button"
        ${level >= maximum || profile.coins < upgrade.costs[level] ? "disabled" : ""}>
        ${level >= maximum ? "MAXED" : `BUY ◈ ${upgrade.costs[level]}`}
      </button>
    `;

    card.querySelector("button").onclick = () => {
      buyUpgrade(key);
    };

    grid.append(card);
  });
}

function formatEffect(key, value) {
  if (value === undefined || value === null) {
    return "—";
  }

  if (key === "coinMultiplier") {
    return `${Math.round((value - 1) * 100)}% bonus`;
  }

  if (key === "paddlePower") {
    return `+${value.toFixed(2)} speed`;
  }

  return `+${value}${
    ["paddleSpeed", "paddleRecovery", "ballControl"].includes(key)
      ? "%"
      : "px"
  }`;
}

function buyUpgrade(key) {
  const upgrade = upgrades[key];
  const level = profile.upgrades[key] || 0;

  if (level >= upgrade.levels.length) {
    return;
  }

  if (profile.coins < upgrade.costs[level]) {
    toast("NOT ENOUGH COINS");
    return;
  }

  profile.coins -= upgrade.costs[level];
  profile.upgrades[key] = level + 1;

  saveProfile();
  renderUpgrades();
  toast(`${upgrade.name} UPGRADED`);
}

function styleKey(tab) {
  return tab[0].toUpperCase() + tab.slice(1);
}

function renderCustomization() {
  updateCoins();

  const grid = $("customizationGrid");
  const tabName = styleKey(customTab);
  const unlocked = profile[`unlocked${tabName}Styles`];
  const equipped = profile[`equipped${tabName.replace(/s$/, "")}Style`];

  grid.innerHTML = "";

  Object.entries(custom[customTab]).forEach(([key, item]) => {
    const isUnlocked = unlocked.includes(key);
    const isEquipped = equipped === key;

    const card = document.createElement("article");
    card.className = `custom-card ${isEquipped ? "equipped" : ""}`;

    card.innerHTML = `
      <div class="preview"
        style="--preview:${item.color || item.colors[1]}">
        ${
          customTab === "balls"
            ? "●"
            : customTab === "paddles"
              ? "▮"
              : "✦"
        }
      </div>

      <h3>${item.name}</h3>
      <p>${item.desc}</p>

      <span class="badge">
        ${
          isUnlocked
            ? isEquipped
              ? "EQUIPPED"
              : "UNLOCKED"
            : `◈ ${item.cost}`
        }
      </span>

      <button class="small-button">
        ${isUnlocked ? (isEquipped ? "EQUIPPED" : "EQUIP") : "UNLOCK"}
      </button>
    `;

    card.querySelector("button").onclick = () => {
      if (isUnlocked) {
        equip(customTab, key);
      } else {
        unlock(customTab, key, item.cost);
      }
    };

    grid.append(card);
  });
}

function equip(tab, key) {
  profile[`equipped${styleKey(tab).replace(/s$/, "")}Style`] = key;

  saveProfile();
  renderCustomization();
  toast("CUSTOMIZATION EQUIPPED");
}

function unlock(tab, key, cost) {
  if (profile.coins < cost) {
    toast("NOT ENOUGH COINS");
    return;
  }

  profile.coins -= cost;
  profile[`unlocked${styleKey(tab)}Styles`].push(key);

  saveProfile();
  renderCustomization();
  toast("ITEM UNLOCKED");
}

document.querySelectorAll("[data-custom-tab]").forEach((button) => {
  button.onclick = () => {
    customTab = button.dataset.customTab;

    document.querySelectorAll("[data-custom-tab]").forEach((tab) => {
      tab.classList.toggle("active", tab === button);
    });

    renderCustomization();
  };
});

function resetGame() {
  gameMode = $("modeSelect").value;
  targetScore = Number($("matchLength").value);

  player.score = 0;
  opponent.score = 0;

  player.height = 100 + (profile.upgrades.paddleSize || 0) * 4;
  player.speed = 7 * (1 + (profile.upgrades.paddleSpeed || 0) * 0.1);

  player.y = 200;
  opponent.y = 200;

  resetBall();

  matchOver = false;
  updateScore();
  $("matchModal").hidden = true;
  updateInstructions();
}

function updateInstructions() {
  $("leftLabel").textContent =
    gameMode === "local"
      ? "PLAYER 1"
      : (user?.displayName || "PLAYER 1").slice(0, 18).toUpperCase();

  $("rightLabel").textContent = gameMode === "local" ? "PLAYER 2" : "CPU";

  $("instructions").innerHTML =
    gameMode === "local"
      ? `PLAYER 1: <kbd>W</kbd><kbd>S</kbd> &nbsp;
         PLAYER 2: <kbd>↑</kbd><kbd>↓</kbd>`
      : `MOVE: <kbd>W</kbd><kbd>S</kbd> or <kbd>↑</kbd><kbd>↓</kbd>`;
}

function resetBall() {
  ball.x = 450;
  ball.y = 250;
  ball.speedX = Math.random() > 0.5 ? 5 : -5;
  ball.speedY = Math.random() > 0.5 ? 4 : -4;
  extras = [];
}

function movePaddles() {
  if (keys.w) {
    player.y -= player.speed;
  }

  if (keys.s) {
    player.y += player.speed;
  }

  if (gameMode === "local") {
    if (keys.arrowup) {
      opponent.y -= 7;
    }

    if (keys.arrowdown) {
      opponent.y += 7;
    }
  } else {
    const difficulty = difficulties[profile.selectedDifficulty];
    const target = ball.y + (Math.random() - 0.5) * difficulty.error;

    if (frame % difficulty.delay === 0) {
      opponent.y +=
        opponent.y + opponent.height / 2 < target
          ? difficulty.cpuSpeed
          : -difficulty.cpuSpeed;
    }
  }

  player.y = Math.max(0, Math.min(500 - player.height, player.y));
  opponent.y = Math.max(0, Math.min(500 - opponent.height, opponent.y));
}

function hit(paddle, isPlayer) {
  if (isPlayer) {
    return (
      ball.speedX < 0 &&
      ball.x - ball.radius <= paddle.x + paddle.width &&
      ball.x > paddle.x &&
      ball.y > paddle.y &&
      ball.y < paddle.y + paddle.height
    );
  }

  return (
    ball.speedX > 0 &&
    ball.x + ball.radius >= paddle.x &&
    ball.x < paddle.x + paddle.width &&
    ball.y > paddle.y &&
    ball.y < paddle.y + paddle.height
  );
}

function paddleHit(paddle, isPlayer) {
  // Every paddle hit increases the ball speed.
  // Paddle Power adds an additional speed bonus.
  // The maximum speed is capped at 10.
  ball.speedX =
    (isPlayer ? 1 : -1) *
    Math.min(
      10,
      Math.abs(ball.speedX) +
        (profile.upgrades.paddlePower || 0) * 0.15 +
        BALL_HIT_SPEED_INCREASE
    );

  const angle =
    ((ball.y - (paddle.y + paddle.height / 2)) /
      (paddle.height / 2)) *
    (isPlayer
      ? 0.85 + (profile.upgrades.ballControl || 0) * 0.03
      : 0.75);

  ball.speedY = Math.max(
    -7,
    Math.min(7, ball.speedY + angle)
  );

  if (
    isPlayer &&
    profile.equippedBallStyle === "explosive" &&
    frame - ball.lastSplit > 240 &&
    Math.random() < 0.28
  ) {
    ball.lastSplit = frame;

    extras = [
      {
        x: ball.x,
        y: ball.y,
        vx: ball.speedX * 0.8,
        vy: -4,
        life: 220
      },
      {
        x: ball.x,
        y: ball.y,
        vx: ball.speedX * 0.8,
        vy: 4,
        life: 220
      }
    ];

    toast("EXPLOSIVE SPLIT!");
  }
}

function moveBall() {
  ball.x += ball.speedX;
  ball.y += ball.speedY;

  if (ball.y < ball.radius || ball.y > 500 - ball.radius) {
    ball.speedY *= -1;
  }

  if (hit(player, true)) {
    ball.x = player.x + player.width + ball.radius;
    paddleHit(player, true);
  }

  if (hit(opponent, false)) {
    ball.x = opponent.x - ball.radius;
    paddleHit(opponent, false);
  }

  extras.forEach((extra) => {
    extra.x += extra.vx;
    extra.y += extra.vy;
    extra.life--;

    if (extra.y < 0 || extra.y > 500) {
      extra.vy *= -1;
    }
  });

  extras = extras.filter((extra) => extra.life > 0);

  if (ball.x < 0) {
    opponent.score++;
    finishPoint(false);
  }

  if (ball.x > 900) {
    player.score++;
    finishPoint(true);
  }
}

function finishPoint(playerScored) {
  if (playerScored && gameMode === "cpu") {
    awardCoins(5);
  }

  updateScore();

  if (player.score >= targetScore || opponent.score >= targetScore) {
    completeMatch();
  } else {
    resetBall();
  }
}

function updateScore() {
  $("playerScore").textContent = player.score;
  $("computerScore").textContent = opponent.score;
}

function awardCoins(amount) {
  const multiplier =
    upgrades.coinMultiplier.levels[profile.upgrades.coinMultiplier - 1] || 1;

  const reward = Math.max(0, Math.round(amount * multiplier));

  profile.coins += reward;
  saveProfile();
  toast(`+${reward} COINS`);

  return reward;
}

function completeMatch() {
  if (matchOver) {
    return;
  }

  matchOver = true;
  gameRunning = false;

  const playerWon = player.score > opponent.score;
  let earned = 0;

  if (gameMode === "cpu") {
    earned = 20;

    if (playerWon) {
      earned += 50;

      if (profile.selectedDifficulty === "expert") {
        earned += 75;
      }

      if (profile.selectedDifficulty === "master") {
        earned += 125;
      }
    }
  } else if (playerWon) {
    profile.twoPlayerWins++;
  }

  if (playerWon) {
    profile.wins++;
  } else {
    profile.losses++;
  }

  profile.gamesPlayed++;
  profile.totalScore += player.score;
  profile.highestScore = Math.max(profile.highestScore, player.score);

  if (earned) {
    earned = awardCoins(earned);
  } else {
    saveProfile();
  }

  saveRecord({
    value: player.score,
    playerScore: player.score,
    opponentScore: opponent.score,
    difficulty: profile.selectedDifficulty,
    gameMode
  });

  $("matchSummary").textContent =
    `${playerWon ? "YOU WIN" : "MATCH LOST"} • ` +
    `${player.score} - ${opponent.score} • ` +
    `${difficulties[profile.selectedDifficulty].label}`;

  $("matchCoins").textContent = earned
    ? `EARNED ◈ ${earned} COINS`
    : "NO EARLY-QUIT REWARD";

  $("matchModal").hidden = false;
}

function draw() {
  const arena =
    custom.arenas[profile.equippedArenaStyle] ||
    custom.arenas.classic;

  ctx.fillStyle = arena.colors[0];
  ctx.fillRect(0, 0, 900, 500);

  // Center divider only—no table grid lines.
  ctx.setLineDash([10, 15]);
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 4;

  ctx.beginPath();
  ctx.moveTo(450, 0);
  ctx.lineTo(450, 500);
  ctx.stroke();

  ctx.setLineDash([]);

  drawPaddle(player);
  drawPaddle(opponent);
  drawBall(ball);

  extras.forEach((extra) => {
    drawBall({
      x: extra.x,
      y: extra.y,
      radius: 7
    });
  });
}

function drawPaddle(paddle) {
  const style =
    custom.paddles[profile.equippedPaddleStyle] || custom.paddles.classic;

  ctx.shadowBlur = 18;
  ctx.shadowColor = style.color;
  ctx.fillStyle = style.color;
  ctx.fillRect(
    paddle.x,
    paddle.y,
    paddle.width,
    paddle.height
  );
  ctx.shadowBlur = 0;
}

function drawBall(currentBall) {
  const style =
    custom.balls[profile.equippedBallStyle] || custom.balls.classic;

  ctx.shadowBlur = 20;
  ctx.shadowColor = style.color;
  ctx.fillStyle = style.color;

  ctx.beginPath();
  ctx.arc(
    currentBall.x,
    currentBall.y,
    currentBall.radius,
    0,
    Math.PI * 2
  );
  ctx.fill();

  ctx.shadowBlur = 0;
}

function loop() {
  frame++;

  if (gameRunning && !matchOver) {
    movePaddles();
    moveBall();
  }

  draw();
  requestAnimationFrame(loop);
}

function validRecord(record) {
  return (
    record.playerScore >= 0 &&
    record.playerScore <= 11 &&
    record.opponentScore >= 0 &&
    record.opponentScore <= 11 &&
    record.playerScore !== record.opponentScore &&
    record.gameMode &&
    record.userId
  );
}

async function saveRecord(data) {
  const record = {
    ...data,
    userId: user?.uid || "local",
    displayName: (user?.displayName || "PLAYER").slice(0, 24),
    createdAt: new Date().toISOString()
  };

  if (!validRecord(record)) {
    return;
  }

  const records = JSON.parse(
    localStorage.getItem(RECORDS_KEY) || "[]"
  );

  records.push(record);

  localStorage.setItem(
    RECORDS_KEY,
    JSON.stringify(records.slice(-100))
  );

  if (db && user) {
    try {
      await addDoc(collection(db, "leaderboard"), {
        ...record,
        createdAt: serverTimestamp()
      });
    } catch (error) {
      console.error("Could not save leaderboard record to Firestore:", error);
      // Local record remains available if Firestore fails.
    }
  }
}

async function renderLeaderboard() {
  const state = $("leaderboardState");
  const table = $("leaderboardTable");

  state.textContent = "LOADING RECORDS...";

  let records = JSON.parse(
    localStorage.getItem(RECORDS_KEY) || "[]"
  );

  if (db) {
    try {
      const snapshot = await getDocs(
        query(
          collection(db, "leaderboard"),
          orderBy("createdAt", "desc"),
          limit(100)
        )
      );

      records = snapshot.docs.map((document) => document.data());
    } catch (error) {
      console.error("Could not load leaderboard from Firestore:", error);
      // Use local records if Firestore is unavailable.
    }
  }

  const valueForRecord = (record) => {
    if (statTab === "wins") {
      return Number(record.wins || 0);
    }

    if (statTab === "coins") {
      return Number(record.coins || 0);
    }

    if (statTab === "twoPlayerWins") {
      return Number(record.twoPlayerWins || 0);
    }

    if (statTab === "winRate") {
      return Number(record.winRate || 0);
    }

    return Number(record.value || record.playerScore || 0);
  };

  records.sort(
    (first, second) =>
      valueForRecord(second) - valueForRecord(first)
  );

  state.textContent = records.length
    ? "TOP 10 PLAYERS"
    : "NO RECORDS YET — FINISH A MATCH TO APPEAR HERE";

  table.innerHTML = records.length
    ? `
      <div class="leader-row leader-head">
        <span>#</span>
        <span>PLAYER</span>
        <span>STAT</span>
        <span>MODE</span>
      </div>
      ${
        records
          .slice(0, 10)
          .map(
            (record, index) => `
              <div class="leader-row ${
                record.userId === (user?.uid || "local")
                  ? "mine"
                  : ""
              }">
                <span>${index + 1}</span>
                <span>${escapeHtml(
                  record.displayName || "PLAYER"
                )}</span>
                <b>${valueForRecord(record)}</b>
                <span>
                  ${
                    record.gameMode === "local"
                      ? "2P"
                      : (record.difficulty || "CPU").toUpperCase()
                  }
                </span>
              </div>
            `
          )
          .join("")
      }
    `
    : "";

  $("myStats").innerHTML = `
    <h3>MY STATS</h3>
    <p>
      GAMES ${profile.gamesPlayed}
      &nbsp; WINS ${profile.wins}
      &nbsp; LOSSES ${profile.losses}
      &nbsp; HIGH SCORE ${profile.highestScore}
      &nbsp; 2P WINS ${profile.twoPlayerWins}
    </p>
  `;
}

function escapeHtml(value) {
  return String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
      })[character]
  );
}

document.querySelectorAll("[data-stat]").forEach((button) => {
  button.onclick = () => {
    statTab = button.dataset.stat;

    document.querySelectorAll("[data-stat]").forEach((tab) => {
      tab.classList.toggle("active", tab === button);
    });

    renderLeaderboard();
  };
});

async function syncProfile() {
  if (!db || !user) {
    return;
  }

  try {
    await setDoc(
      doc(db, "users", user.uid),
      {
        ...profile,
        displayName: user.displayName || "PLAYER",
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
  } catch (error) {
    console.error("Could not sync profile to Firestore:", error);
    $("cloudStatus").textContent =
      "LOCAL MODE — CLOUD UNAVAILABLE";
  }
}

try {
  const app = initializeApp(window.firebaseConfig);
  const auth = getAuth(app);

  db = getFirestore(app);

  onAuthStateChanged(auth, async (currentUser) => {
    user = currentUser;

    $("cloudStatus").textContent = user
      ? `SIGNED IN: ${(
          user.displayName ||
          user.email ||
          "PLAYER"
        )
          .split("@")[0]
          .toUpperCase()}`
      : "LOCAL PROFILE READY";

    if (user) {
      try {
        const snapshot = await getDoc(
          doc(db, "users", user.uid)
        );

        if (snapshot.exists()) {
          profile = {
            ...structuredClone(defaults),
            ...snapshot.data()
          };
        } else {
          profile = loadProfile(currentUser.uid);
          await syncProfile();
        }

        saveProfile();
      } catch (error) {
        console.error("Could not load profile from Firestore:", error);
        $("cloudStatus").textContent =
          "LOCAL MODE — CLOUD UNAVAILABLE";
      }
    }

    updateCoins();
    updateInstructions();
  });
} catch (error) {
  console.error("Could not initialize Firebase:", error);
  $("cloudStatus").textContent = "LOCAL MODE — FIREBASE UNAVAILABLE";
  // Local-only mode remains available.
}

$("restartButton").onclick = resetGame;

$("rematchButton").onclick = () => {
  showScreen("gameScreen");
};

$("modalMenuButton").onclick = () => {
  showScreen("menuScreen");
};

setupSelectors();
updateCoins();
updateInstructions();
updateScore();
requestAnimationFrame(loop);