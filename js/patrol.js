// ============================================================================
// Upgraded Real-Time Action Mini-Game: Vessel Patrol Defense v2
// - Animated distinct pathogen sprites + parallax blood cells + particles + screen shake
// - 5-stage Knowledge-Powered Weapon Evolution Quiz (using 72 + Excel 4-choice pool)
// - Cytokine Nova Special Bomb (clears pathogens while protecting self/gut cells!)
// - Climax Giant Boss Wave ("Super Pathogen X") with quiz barrier-break damage!
// ============================================================================
(function () {
  'use strict';

  const PATROL_WEAPONS = [
    { lv: 1, name: 'Lv.1 好中球・食作用ショット', short: '単発抗菌弾（威力1）', badgeBg: '#5ea3d0', cooldown: 0.27, damage: 1 },
    { lv: 2, name: 'Lv.2 リゾチーム＆ディフェンシン連装砲', short: '2連装ツインビーム（威力1.5）', badgeBg: '#2d8368', cooldown: 0.23, damage: 1.5 },
    { lv: 3, name: 'Lv.3 形質細胞・免疫グロブリン3WAY', short: 'Y字抗体3方向拡散（威力2）', badgeBg: '#c95550', cooldown: 0.21, damage: 2 },
    { lv: 4, name: 'Lv.4 キラーT細胞・貫通アポトーシス光線', short: '貫通レーザー＋副砲（威力3）', badgeBg: '#7c3aed', cooldown: 0.19, damage: 3 },
    { lv: 5, name: 'Lv.5 二次応答MAX・黄金ホーミング抗体', short: '自動追尾Y字抗体＋3WAY（威力4）', badgeBg: '#d97706', cooldown: 0.15, damage: 4 }
  ];

  // Progressive kill thresholds so shooting stays exhilarating without overly frequent quiz pauses
  const QUIZ_KILL_STEPS = [10, 14, 18, 22, 26];
  const PATROL_DURATION = 60;
  const MIN_QUIZ_INTERVAL_SEC = 9.0;

  function getKillsNeededForQuiz(quizCount) {
    const idx = Math.min(quizCount, QUIZ_KILL_STEPS.length - 1);
    return QUIZ_KILL_STEPS[idx];
  }

  let patrol = null;

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function shuffle(arr) {
    const c = arr.slice();
    for (let i = c.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = c[i]; c[i] = c[j]; c[j] = t;
    }
    return c;
  }

  // Cross-browser rounded rectangle path (works on older iPadOS 14/15 Safari & Chrome too)
  function roundedRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function removePatrolQuizOverlay() {
    const ov = document.getElementById('patrolQuizOverlay');
    if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
  }

  function stop() {
    removePatrolQuizOverlay();
    if (patrol) {
      patrol.running = false;
      if (patrol.rafId) cancelAnimationFrame(patrol.rafId);
      if (patrol.keyDownHandler) window.removeEventListener('keydown', patrol.keyDownHandler);
      if (patrol.keyUpHandler) window.removeEventListener('keyup', patrol.keyUpHandler);
      if (patrol.resizeHandler) window.removeEventListener('resize', patrol.resizeHandler);
      patrol = null;
    }
  }

  function isActive() {
    return !!patrol;
  }

  function spawnParticles(x, y, color, count, speed) {
    if (!patrol) return;
    const n = count || 10;
    const spd = speed || 130;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (0.35 + Math.random() * 0.85) * spd;
      patrol.particles.push({
        x: x, y: y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        r: 2.5 + Math.random() * 3.8,
        color: color,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8
      });
    }
  }

  function start() {
    if (window.FujimiBattle) window.FujimiBattle.cleanup();
    stop();
    if (window.FujimiAudio) {
      window.FujimiAudio.playTone('fanfare');
      window.FujimiAudio.playSceneBgm('patrol');
    }

    const eff = window.FujimiAvatar ? window.FujimiAvatar.getCombinedBonuses() : {};
    const startLv = eff.patrolStartLv || 1;
    const state = window.FujimiApp ? window.FujimiApp.state : {};
    const style = state.avatarStyle || { ear: 'pink', face: 'smile' };
    const earObj = (window.FujimiAvatar && window.FujimiAvatar.EAR_COLORS)
      ? (window.FujimiAvatar.EAR_COLORS.find(function (c) { return c.id === style.ear; }) || window.FujimiAvatar.EAR_COLORS[0])
      : { fill: '#eb7f95' };
    const headGear = (state.equipped && state.equipped.head) || null;

    const app = document.getElementById('app');
    app.innerHTML = ''
      + '<div class="chart-card pop-in">'
      + '<div class="quiz-header">'
      + '<div>'
      + '<div style="font-size:12px;font-weight:900;color:var(--sky-dark);">🕹 知識連動アクション（60秒 ／ 超耐久中ボス＆撃破不能ラスボス Ω！）</div>'
      + '<div style="font-size:18px;font-weight:900;color:var(--ink);">🦠 血管パトロール防衛戦</div>'
      + '</div>'
      + '<button class="btn btn-cream btn-sm" onclick="goLobby()">ロビーへ戻る</button>'
      + '</div>'
      + '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;background:var(--bg-cream);border:2px solid var(--border);border-radius:14px;padding:8px 14px;font-size:13px;font-weight:900;">'
      + '<span id="patrolWaveBadge" class="q-pill" style="background:var(--sky-light);color:var(--sky-dark);border-color:#93c5fd;">WAVE 1</span>'
      + '<span>⏱ 残り：<strong id="patrolTime" style="color:var(--coral-dark);">60.0秒</strong></span>'
      + '<span>⭐ スコア：<strong id="patrolScore" style="color:var(--oak-dark);">0</strong> pt</span>'
      + '<span>🔥 コンボ：<strong id="patrolCombo" style="color:var(--amber-dark);">0</strong></span>'
      + '<span id="patrolFeverBadge" style="color:#d946ef;"></span>'
      + '</div>'
      + '<div class="weapon-hud">'
      + '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">'
      + '<span class="weapon-badge" id="patrolWeaponBadge" style="background:#5ea3d0;">Lv.' + startLv + '</span>'
      + '<span id="patrolWeaponShort" style="font-size:11.5px;color:var(--ink-soft);"></span>'
      + '</div>'
      + '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">'
      + '<div style="display:flex;align-items:center;gap:6px;">'
      + '<span style="font-size:11.5px;color:var(--oak-dark);">⚡ 進化クイズ：</span>'
      + '<span class="evo-track"><span class="evo-fill" id="patrolEvoBar" style="width:0%;"></span></span>'
      + '<strong id="patrolEvoText" style="color:var(--coral-dark);font-size:12px;">あと' + QUIZ_KILL_STEPS[0] + '体</strong>'
      + '</div>'
      + '<button id="patrolBurstBtn" class="btn btn-amber btn-sm" onclick="FujimiPatrol.triggerBurst()" disabled>💥 サイトカイン・ノヴァ (0%)</button>'
      + '</div>'
      + '</div>'
      + '<div class="patrol-wrap">'
      + '<div class="patrol-stage-box">'
      + '<canvas id="patrolCanvas"></canvas>'
      + '<div id="patrolResultOverlaySlot"></div>'
      + '</div>'
      + '<div style="font-size:12px;font-weight:800;color:var(--ink-soft);margin-top:8px;">'
      + '操作：マウス／指ドラッグ／左右キー ／ <strong>Spaceキーで必殺ノヴァ！</strong> '
      + '超耐久中ボス<strong>「耐性要塞菌」「変異ハイドラ」</strong>を撃ち抜き、終盤は<strong>絶対倒せないラスボス「絶対病原体Ω (HP ∞)」</strong>に限界ダメージを刻め！'
      + '</div>'
      + '<div class="patrol-controls">'
      + '<button class="btn btn-sky patrol-pad-btn" onpointerdown="FujimiPatrol.setMove(-1)" onpointerup="FujimiPatrol.setMove(0)" onpointercancel="FujimiPatrol.setMove(0)" onpointerleave="FujimiPatrol.setMove(0)" oncontextmenu="return false">◀ ひだり</button>'
      + '<button class="btn btn-amber patrol-pad-btn" id="patrolBurstBtn2" onclick="FujimiPatrol.triggerBurst()" disabled>💥 必殺ノヴァ</button>'
      + '<button class="btn btn-sky patrol-pad-btn" onpointerdown="FujimiPatrol.setMove(1)" onpointerup="FujimiPatrol.setMove(0)" onpointercancel="FujimiPatrol.setMove(0)" onpointerleave="FujimiPatrol.setMove(0)" oncontextmenu="return false">みぎ ▶</button>'
      + '</div>'
      + '</div>'
      + '</div>';

    const canvas = document.getElementById('patrolCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    // Background parallax red blood cells
    const bgCells = [];
    for (let i = 0; i < 22; i++) {
      bgCells.push({
        x: Math.random() * 520,
        y: Math.random() * 580,
        r: 10 + Math.random() * 14,
        spd: 24 + Math.random() * 34,
        rot: Math.random() * Math.PI * 2
      });
    }

    patrol = {
      canvas: canvas,
      ctx: ctx,
      w: 500,
      h: 560,
      running: true,
      paused: false,
      playerX: 250,
      prevPlayerX: 250,
      targetX: null,
      moveDir: 0,
      score: 0,
      combo: 0,
      timeLeft: PATROL_DURATION,
      elapsed: 0,
      wave: 1,
      miniBossSpawned1: false,
      miniBossSpawned2: false,
      waveBannerTimer: 0,
      waveBannerText: '',
      waveBannerColor: '#1e3a8a',
      feverTimer: 0,
      shootCooldown: 0,
      spawnCooldown: 0.45,
      weaponLv: startLv,
      killsSinceQuiz: 0,
      killsPerQuiz: QUIZ_KILL_STEPS[0],
      quizCooldown: 0,
      totalKills: 0,
      elitesDefeated: 0,
      miniBossDefeated: 0,
      quizAnswered: 0,
      quizCorrect: 0,
      usedQuizIds: [],
      activeQuiz: null,
      burstCharge: 0, // 0..100
      burstWave: null, // expanding ring visual
      shakeTimer: 0,
      ending: false,
      endTimer: 0,
      bossSpawned: false,
      bossWarnTimer: 0,
      boss: null,
      scoreMult: eff.patrolScoreMult || 1,
      speedMult: eff.patrolSpeedMult || 1,
      burstRate: eff.patrolBurstRate || 1,
      earColor: earObj.fill,
      headGear: headGear,
      bullets: [],
      enemies: [],
      particles: [],
      pops: [],
      bgCells: bgCells,
      lastTs: performance.now(),
      rafId: null,
      keyDownHandler: null,
      keyUpHandler: null,
      resizeHandler: null
    };

    const resizeCanvas = function () {
      if (!patrol || !patrol.canvas) return;
      const rect = patrol.canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      patrol.w = Math.max(280, Math.floor(rect.width));
      patrol.h = Math.max(460, Math.floor(rect.height) || 560);
      patrol.canvas.width = patrol.w * dpr;
      patrol.canvas.height = patrol.h * dpr;
      patrol.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      patrol.playerX = Math.max(28, Math.min(patrol.w - 28, patrol.playerX));
    };
    resizeCanvas();
    patrol.playerX = patrol.w / 2;
    patrol.prevPlayerX = patrol.playerX;
    patrol.resizeHandler = resizeCanvas;
    window.addEventListener('resize', resizeCanvas);

    const moveToClientX = function (clientX) {
      if (!patrol || patrol.paused) return;
      const rect = patrol.canvas.getBoundingClientRect();
      patrol.targetX = Math.max(28, Math.min(patrol.w - 28, clientX - rect.left));
    };

    canvas.addEventListener('mousemove', function (e) { moveToClientX(e.clientX); });
    canvas.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse') e.preventDefault();
      moveToClientX(e.clientX);
    });
    canvas.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || e.buttons > 0) {
        if (e.pointerType !== 'mouse') e.preventDefault();
        moveToClientX(e.clientX);
      }
    });
    canvas.addEventListener('touchstart', function (e) {
      if (e.cancelable) e.preventDefault();
      if (e.touches && e.touches[0]) moveToClientX(e.touches[0].clientX);
    }, { passive: false });
    canvas.addEventListener('touchmove', function (e) {
      if (e.cancelable) e.preventDefault();
      if (e.touches && e.touches[0]) moveToClientX(e.touches[0].clientX);
    }, { passive: false });

    patrol.keyDownHandler = function (e) {
      if (!patrol || patrol.paused) return;
      if (e.key === 'ArrowLeft' || e.key === 'a') { patrol.moveDir = -1; patrol.targetX = null; }
      if (e.key === 'ArrowRight' || e.key === 'd') { patrol.moveDir = 1; patrol.targetX = null; }
      if (e.key === ' ') { e.preventDefault(); triggerBurst(); }
    };
    patrol.keyUpHandler = function (e) {
      if (!patrol) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'ArrowRight' || e.key === 'd') patrol.moveDir = 0;
    };
    window.addEventListener('keydown', patrol.keyDownHandler);
    window.addEventListener('keyup', patrol.keyUpHandler);

    updatePatrolWeaponHUD();
    patrol.rafId = requestAnimationFrame(patrolLoop);
  }

  function damageOmegaBoss(dmg, popPrefix) {
    if (!patrol || !patrol.boss) return;
    const b = patrol.boss;
    b.damageTaken += dmg;
    b.hitFlash = Math.max(b.hitFlash, 0.09);
    patrol.score += Math.round(dmg * 16 * patrol.scoreMult);

    const newStage = Math.floor(b.damageTaken / 300);
    if (newStage > b.breakStage) {
      b.breakStage = newStage;
      const brkBonus = Math.round(800 * patrol.scoreMult);
      patrol.score += brkBonus;
      patrol.shakeTimer = 0.4;
      spawnParticles(b.x, b.y, '#fde047', 28, 220);
      spawnParticles(b.x, b.y, '#f472b6', 18, 180);
      patrol.pops.push({ x: b.x, y: b.y + 12, text: '⚡ Ω装甲ブレイク Lv.' + newStage + '!! +' + brkBonus + 'pt!', color: '#fef08a', life: 1.7 });
      if (window.playTone) window.playTone('bossDefeat');
    }
    if (popPrefix) {
      patrol.pops.push({ x: b.x, y: b.y - 10, text: popPrefix + ' +' + Math.round(dmg) + ' dmg!', color: '#fde047', life: 1.4 });
    }
  }

  function triggerBurst() {
    if (!patrol || !patrol.running || patrol.paused || patrol.ending || patrol.burstCharge < 100) return;
    patrol.burstCharge = 0;
    patrol.shakeTimer = 0.35;
    patrol.burstWave = { x: patrol.playerX, y: patrol.h - 36, r: 10, maxR: Math.max(patrol.w, patrol.h) * 1.15 };
    if (window.playTone) window.playTone('bomb');

    let cleared = 0;
    let damaged = 0;
    for (let i = patrol.enemies.length - 1; i >= 0; i--) {
      const e = patrol.enemies[i];
      if (!e.hostile) continue; // Immune tolerance protects self/gut cells!
      if (e.miniBoss) {
        const dmg = Math.max(36, Math.round(e.maxHp * 0.45));
        e.hp -= dmg;
        e.hitFlash = 0.25;
        spawnParticles(e.x, e.y, '#fde047', 16, 170);
        if (e.hp > 0) {
          damaged += 1;
          patrol.pops.push({ x: e.x, y: e.y, text: '💥 ノヴァ -' + dmg + '!', color: '#fde047', life: 1.1 });
          continue;
        }
        patrol.miniBossDefeated += 1;
      }
      spawnParticles(e.x, e.y, '#fde047', 12, 160);
      const gain = Math.round(e.pts * 1.3 * patrol.scoreMult);
      patrol.score += gain;
      patrol.totalKills += 1;
      if (e.elite) patrol.elitesDefeated += 1;
      cleared += 1;
      patrol.enemies.splice(i, 1);
    }

    if (patrol.boss) {
      damageOmegaBoss(220, '💥 サイトカイン・ノヴァ直撃');
      patrol.boss.hitFlash = 0.28;
      spawnParticles(patrol.boss.x, patrol.boss.y, '#fde047', 26, 220);
    }
    patrol.pops.push({
      x: patrol.w / 2,
      y: patrol.h * 0.45,
      text: '✨ サイトカイン・ノヴァ発動！（' + cleared + '体一掃' + (damaged ? '・中ボス大打撃' : '') + '）',
      color: '#fef08a',
      life: 1.5
    });
    updatePatrolWeaponHUD();
  }

  function updatePatrolWeaponHUD() {
    if (!patrol) return;
    const w = PATROL_WEAPONS[patrol.weaponLv - 1] || PATROL_WEAPONS[0];
    const badge = document.getElementById('patrolWeaponBadge');
    const shortEl = document.getElementById('patrolWeaponShort');
    const bar = document.getElementById('patrolEvoBar');
    const txt = document.getElementById('patrolEvoText');
    const b1 = document.getElementById('patrolBurstBtn');
    const b2 = document.getElementById('patrolBurstBtn2');
    const waveEl = document.getElementById('patrolWaveBadge');

    if (badge) { badge.textContent = w.name; badge.style.background = w.badgeBg; }
    if (shortEl) shortEl.textContent = w.short;
    if (waveEl) {
      if (patrol.wave >= 4) {
        waveEl.textContent = '👑 絶対ラスボス Ω 降臨';
        waveEl.style.background = '#3b0764';
        waveEl.style.color = '#fef08a';
        waveEl.style.borderColor = '#f59e0b';
      } else if (patrol.wave === 3) {
        waveEl.textContent = '🔥 WAVE 3 大群ラッシュ';
        waveEl.style.background = '#ffedd5';
        waveEl.style.color = '#c2410c';
        waveEl.style.borderColor = '#fb923c';
      } else if (patrol.wave === 2) {
        waveEl.textContent = '⚠️ WAVE 2 強敵接近';
        waveEl.style.background = '#fef3c7';
        waveEl.style.color = '#b45309';
        waveEl.style.borderColor = '#fbbf24';
      } else {
        waveEl.textContent = 'WAVE 1';
        waveEl.style.background = 'var(--sky-light)';
        waveEl.style.color = 'var(--sky-dark)';
        waveEl.style.borderColor = '#93c5fd';
      }
    }

    const remain = Math.max(0, patrol.killsPerQuiz - patrol.killsSinceQuiz);
    const pct = Math.min(100, Math.round((patrol.killsSinceQuiz / patrol.killsPerQuiz) * 100));
    if (bar) bar.style.width = pct + '%';
    if (txt) {
      if (remain === 0) txt.textContent = patrol.quizCooldown > 0 ? 'チャージ完了' : 'クイズ発動！';
      else txt.textContent = 'あと' + remain + '体';
    }

    const charge = Math.min(100, Math.round(patrol.burstCharge));
    const ready = charge >= 100;
    if (b1) {
      b1.disabled = !ready;
      b1.textContent = ready ? '💥 サイトカイン・ノヴァ発動OK!' : ('💥 ノヴァ (' + charge + '%)');
      b1.className = 'btn btn-sm ' + (ready ? 'btn-coral pulse-ready' : 'btn-amber');
    }
    if (b2) {
      b2.disabled = !ready;
      b2.textContent = ready ? '💥 発動！(MAX)' : ('💥 ノヴァ ' + charge + '%');
    }
  }

  function triggerPatrolQuiz() {
    if (!patrol || !patrol.running || patrol.paused) return;
    patrol.paused = true;
    patrol.moveDir = 0;
    patrol.killsSinceQuiz = 0;
    patrol.killsPerQuiz = getKillsNeededForQuiz(patrol.quizAnswered + 1);
    updatePatrolWeaponHUD();
    if (window.playTone) window.playTone('gacha');

    const corePool = window.QUESTIONS.filter(function (q) { return q.type === 'choice' && !q.visual; });
    const xlPool = window.FujimiBattle ? window.FujimiBattle.getExcelChoiceQuestions(function (c) { return c.essential; }) : [];
    const allPool = corePool.concat(xlPool);

    let pool = allPool.filter(function (q) { return patrol.usedQuizIds.indexOf(q.id) === -1; });
    if (pool.length === 0) {
      patrol.usedQuizIds = [];
      pool = allPool;
    }
    const q = pool[Math.floor(Math.random() * pool.length)];
    patrol.usedQuizIds.push(q.id);
    const choices = shuffle(q.choices.map(function (text, idx) { return { text: text, isCorrect: idx === q.answer }; }));
    patrol.activeQuiz = { q: q, choices: choices, answered: false, correct: false, picked: -1 };
    renderPatrolQuizOverlay();
  }

  function renderPatrolQuizOverlay() {
    if (!patrol || !patrol.activeQuiz) return;
    const aq = patrol.activeQuiz;
    const q = aq.q;
    const nextLv = Math.min(PATROL_WEAPONS.length, patrol.weaponLv + 1);
    const nextWeapon = PATROL_WEAPONS[nextLv - 1];
    const isAlreadyMax = patrol.weaponLv >= PATROL_WEAPONS.length;
    const hasBoss = !!patrol.boss;

    let ov = document.getElementById('patrolQuizOverlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'patrolQuizOverlay';
      ov.className = 'patrol-quiz-backdrop open';
      document.body.appendChild(ov);
    } else {
      ov.classList.add('open');
    }

    const letters = ['A', 'B', 'C', 'D'];
    const choicesHtml = aq.choices.map(function (c, i) {
      let cls = 'choice-btn';
      let mark = '';
      if (aq.answered) {
        if (c.isCorrect) { cls += ' correct'; mark = '<span style="font-size:18px;">⭕</span>'; }
        else if (aq.picked === i) { cls += ' wrong'; mark = '<span style="font-size:18px;">❌</span>'; }
        else cls += ' dimmed';
      }
      const attr = aq.answered ? 'disabled' : 'onclick="FujimiPatrol.answerQuiz(' + i + ')"';
      return '<button class="' + cls + '" ' + attr + '>'
        + '<span class="choice-letter">' + letters[i] + '</span>'
        + '<span class="choice-text">' + esc(c.text) + '</span>' + mark + '</button>';
    }).join('');

    const rewardPreview = hasBoss
      ? '👑 絶対ラスボスΩ特効！正解で特大 +180 ダメージ ＋ 武装強化＆時間+4秒！'
      : (isAlreadyMax
        ? '🔥 正解特典：スコア +450pt ＆ 残り時間 +4秒 ＆ 5秒間フルパワー連射！'
        : ('⚡ 正解で武装進化 → 【' + nextWeapon.name + '】＋ 残り時間 +4秒！'));

    let resultBlock = '';
    if (aq.answered) {
      const resultTitle = aq.correct
        ? (hasBoss ? '⭕ 正解！絶対病原体 Ω に特異抗体フルバースト炸裂（+180 dmg）！' : (isAlreadyMax ? '⭕ 正解！二次応答オーバードライブ発動！' : ('⭕ 正解！武装が【' + PATROL_WEAPONS[patrol.weaponLv - 1].name + '】に進化した！')))
        : '❌ 残念！武装進化ならず…でも知識はしっかりゲット！';
      resultBlock = '<div class="explain-box ' + (aq.correct ? 'ok' : 'ng') + '">'
        + '<div class="explain-head">' + esc(resultTitle) + '</div>'
        + '<div class="explain-body">' + esc(q.explain) + '</div>'
        + (window.FujimiReasons ? window.FujimiReasons.renderChoiceBreakdownHTML(q, aq.choices, aq.picked, letters) : '')
        + (window.FujimiReasons ? window.FujimiReasons.renderReviewBarHTML(q.id, { wasInReview: aq.wasInReview, isCorrect: aq.correct, onChange: 'FujimiPatrol.refreshQuiz()' }) : '')
        + '<div style="display:flex;justify-content:flex-end;margin-top:12px;">'
        + '<button class="btn btn-coral btn-lg" onclick="FujimiPatrol.resumeAfterQuiz()">▶ 戦闘を再開する！</button>'
        + '</div></div>';
    }

    ov.innerHTML = ''
      + '<div class="patrol-quiz-card">'
      + '<div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">'
      + '<div>' + window.FujimiArt.getFujijikaHTML(aq.answered ? (aq.correct ? 'celebrate' : 'worried') : 'normal', 68) + '</div>'
      + '<div style="flex:1;">'
      + '<div style="font-size:12px;font-weight:900;color:var(--amber-dark);">⚡ 抗原提示チャージ完了！ 緊急・武装進化ブリーフィング（タイマー停止中）</div>'
      + '<div style="font-size:14px;font-weight:900;color:var(--coral-dark);">' + esc(rewardPreview) + '</div>'
      + '</div></div>'
      + '<div class="q-badge-row">'
      + '<span class="q-pill">🏷 ' + esc(q.tag) + '</span>'
      + '<span class="q-pill" style="background:var(--sky-light);color:var(--sky-dark);border-color:#b7daf0;">No.' + q.dept + ' 範囲</span>'
      + '</div>'
      + '<h3 class="q-text" style="font-size:16px;margin-bottom:12px;">' + esc(q.q) + '</h3>'
      + '<div class="stack-sm">' + choicesHtml + '</div>'
      + resultBlock
      + '</div>';
  }

  function answerQuiz(choiceIdx) {
    if (!patrol || !patrol.activeQuiz || patrol.activeQuiz.answered) return;
    const aq = patrol.activeQuiz;
    const chosen = aq.choices[choiceIdx];
    if (!chosen) return;
    aq.answered = true;
    aq.picked = choiceIdx;
    aq.correct = chosen.isCorrect;

    const state = window.FujimiApp.state;
    patrol.quizAnswered += 1;
    state.totalAnswered += 1;
    window.FujimiApp.recordDeptStat(aq.q.dept, chosen.isCorrect);
    const revRes = window.FujimiApp.applyReviewOutcome
      ? window.FujimiApp.applyReviewOutcome(aq.q.id, chosen.isCorrect, true)
      : { wasInReview: false };
    aq.wasInReview = revRes.wasInReview;

    if (chosen.isCorrect) {
      patrol.quizCorrect += 1;
      state.totalCorrect += 1;
      state.coins = (state.coins || 0) + 25;

      if (patrol.weaponLv < PATROL_WEAPONS.length) {
        patrol.weaponLv += 1;
      } else {
        patrol.feverTimer = Math.max(patrol.feverTimer, 5.0);
      }
      patrol.burstCharge = Math.min(100, patrol.burstCharge + 35);
      patrol.score += Math.round(450 * patrol.scoreMult);
      patrol.timeLeft = Math.min(PATROL_DURATION + 10, patrol.timeLeft + 4);
      if (patrol.boss) {
        damageOmegaBoss(180, '⚡ 特異抗体フルバースト');
        patrol.boss.hitFlash = 0.32;
        spawnParticles(patrol.boss.x, patrol.boss.y, '#f59e0b', 24, 200);
      }
      patrol.pops.push({
        x: patrol.playerX,
        y: patrol.h - 68,
        text: '⚡ ' + PATROL_WEAPONS[patrol.weaponLv - 1].name + '！',
        color: '#fde047',
        life: 1.5
      });
      if (window.playTone) window.playTone('crit');
    } else {
      if (window.playTone) window.playTone('ng');
    }

    window.FujimiApp.saveState();
    updatePatrolWeaponHUD();
    renderPatrolQuizOverlay();
  }

  function resumeAfterQuiz() {
    if (!patrol) return;
    if (window.playTone) window.playTone('tap');
    removePatrolQuizOverlay();
    patrol.activeQuiz = null;
    patrol.paused = false;
    patrol.quizCooldown = MIN_QUIZ_INTERVAL_SEC;
    patrol.lastTs = performance.now();
    patrol.rafId = requestAnimationFrame(patrolLoop);
  }

  function setMove(dir) {
    if (!patrol || patrol.paused) return;
    patrol.moveDir = dir;
    if (dir !== 0) patrol.targetX = null;
  }

  // Distinct animated enemy / cell drawing on Canvas
  function drawEntity(ctx, e, ts) {
    ctx.save();
    const hitJitter = e.hitFlash > 0 ? (Math.sin(ts * 0.25) * 2.8) : 0;
    ctx.translate(e.x + hitJitter, e.y);
    const t = ts * 0.004;

    if (e.kind === 'bacteria') {
      // Wiggling capsule rod bacterium with flagella
      ctx.rotate(Math.sin(t * 1.4 + e.id * 10) * 0.14);
      ctx.strokeStyle = '#26693a';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, -e.r);
      ctx.quadraticCurveTo(Math.sin(t * 4 + e.id * 8) * 10, -e.r - 10, 0, -e.r - 18);
      ctx.stroke();

      ctx.beginPath();
      roundedRectPath(ctx, -e.r * 0.72, -e.r, e.r * 1.44, e.r * 2, e.r * 0.72);
      ctx.fillStyle = '#58b870';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#3c2f24';
      ctx.stroke();
      // Bandana stripe
      ctx.fillStyle = '#9b5c6e';
      ctx.fillRect(-e.r * 0.7, -e.r * 0.45, e.r * 1.4, 5.5);
    } else if (e.kind === 'virus') {
      // Spinning spiked crown virus
      ctx.save();
      ctx.rotate(t * 0.7 + e.id * 6);
      ctx.strokeStyle = '#3c2f24';
      ctx.lineWidth = 2.4;
      for (let s = 0; s < 8; s++) {
        const ang = (s / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * (e.r - 2), Math.sin(ang) * (e.r - 2));
        ctx.lineTo(Math.cos(ang) * (e.r + 6), Math.sin(ang) * (e.r + 6));
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * (e.r + 7), Math.sin(ang) * (e.r + 7), 3.2, 0, Math.PI * 2);
        ctx.fillStyle = '#b983f5';
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      ctx.beginPath();
      ctx.arc(0, 0, e.r - 1, 0, Math.PI * 2);
      ctx.fillStyle = '#9c70e0';
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = '#3c2f24';
      ctx.stroke();
    } else if (e.kind === 'cancer') {
      // Pulsating irregular armored cancer cell
      const pulse = 1 + Math.sin(t * 2.5 + e.id * 5) * 0.08;
      ctx.scale(pulse, pulse);
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const ang = (k / 10) * Math.PI * 2;
        const rad = e.r + (k % 2 === 0 ? 4 : -2);
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = '#ea7a3c';
      ctx.fill();
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = '#4a2312';
      ctx.stroke();
    } else if (e.kind === 'allergen') {
      // Golden spiked pollen grain
      ctx.beginPath();
      for (let k = 0; k < 12; k++) {
        const ang = (k / 12) * Math.PI * 2 + t * 0.4;
        const rad = k % 2 === 0 ? e.r + 4 : e.r - 3;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = '#facc15';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#713f12';
      ctx.stroke();
    } else if (e.kind === 'mutant') {
      // Zig-zagging high-speed Mutant Virus (neon cyan & magenta double spikes)
      ctx.beginPath();
      ctx.arc(0, 0, e.r + 7, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(34, 211, 238, 0.24)';
      ctx.fill();
      ctx.save();
      ctx.rotate(t * 2.2 + e.id * 8);
      ctx.strokeStyle = '#1e1b4b';
      ctx.lineWidth = 2.4;
      for (let s = 0; s < 10; s++) {
        const ang = (s / 10) * Math.PI * 2;
        const tip = s % 2 === 0 ? e.r + 9 : e.r + 5;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * (e.r - 1), Math.sin(ang) * (e.r - 1));
        ctx.lineTo(Math.cos(ang) * tip, Math.sin(ang) * tip);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * tip, Math.sin(ang) * tip, 3, 0, Math.PI * 2);
        ctx.fillStyle = s % 2 === 0 ? '#22d3ee' : '#f472b6';
        ctx.fill();
      }
      ctx.restore();
      ctx.beginPath();
      ctx.arc(0, 0, e.r, 0, Math.PI * 2);
      ctx.fillStyle = '#be185d';
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = '#fef08a';
      ctx.stroke();
      // Glowing eyes
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(-6, -4, 3, 0, Math.PI * 2);
      ctx.arc(6, -4, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'tank') {
      // Heavy Armored Biofilm Bacterium (hexagonal golden shield + tough core)
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const ang = (k / 6) * Math.PI * 2 + Math.PI / 6;
        const px = Math.cos(ang) * (e.r + 5);
        const py = Math.sin(ang) * (e.r + 5);
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
      ctx.fill();
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = '#facc15';
      ctx.stroke();

      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const ang = (k / 6) * Math.PI * 2 + Math.PI / 6;
        const px = Math.cos(ang) * (e.r - 1);
        const py = Math.sin(ang) * (e.r - 1);
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = '#14532d';
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = '#4ade80';
      ctx.stroke();
      // Armor emblem stripe + cracks when HP <= 50%
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-e.r * 0.55, -e.r * 0.5, e.r * 1.1, 4);
      if (e.hp <= e.maxHp * 0.55) {
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-12, -16); ctx.lineTo(-4, -4); ctx.lineTo(-10, 8);
        ctx.moveTo(10, -14); ctx.lineTo(4, 2); ctx.lineTo(13, 12);
        ctx.stroke();
      }
    } else if (e.kind === 'mrsa') {
      // Ultra-Tough Mini-Boss: Drug-Resistant Fortress Bacterium (hovering & summoning!)
      const cracked = e.hp <= e.maxHp * 0.5;
      const pulse = 1 + Math.sin(t * (cracked ? 4.5 : 2.2)) * 0.05;
      ctx.scale(pulse, pulse);
      // Danger aura ring
      ctx.beginPath();
      ctx.arc(0, 0, e.r + 11, 0, Math.PI * 2);
      ctx.fillStyle = cracked ? 'rgba(239, 68, 68, 0.34)' : 'rgba(245, 158, 11, 0.24)';
      ctx.fill();
      // Rotating fortress armor blades
      ctx.save();
      ctx.rotate(t * (cracked ? 1.5 : 0.7));
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3.2;
      for (let k = 0; k < 8; k++) {
        const ang = (k / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * (e.r - 2), Math.sin(ang) * (e.r - 2));
        ctx.lineTo(Math.cos(ang) * (e.r + 10), Math.sin(ang) * (e.r + 10));
        ctx.stroke();
        ctx.fillStyle = cracked ? '#ef4444' : '#facc15';
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * (e.r + 10), Math.sin(ang) * (e.r + 10), 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      // Heavy Octagon Fortress Core
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const ang = (k / 8) * Math.PI * 2 + Math.PI / 8;
        const px = Math.cos(ang) * e.r;
        const py = Math.sin(ang) * e.r;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = cracked ? '#7f1d1d' : '#1f2937';
      ctx.fill();
      ctx.lineWidth = 3.4;
      ctx.strokeStyle = '#facc15';
      ctx.stroke();
      // Fierce glowing eyes
      ctx.fillStyle = cracked ? '#ff3b30' : '#fde047';
      ctx.beginPath();
      ctx.arc(-10, -7, 4.5, 0, Math.PI * 2);
      ctx.arc(10, -7, 4.5, 0, Math.PI * 2);
      ctx.fill();
      if (cracked) {
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-16, -18); ctx.lineTo(-4, -2); ctx.lineTo(-12, 16);
        ctx.moveTo(15, -16); ctx.lineTo(6, 4); ctx.lineTo(16, 15);
        ctx.stroke();
      }
    } else if (e.kind === 'hydra') {
      // Second Super Mini-Boss: Mutant Chimera Hydra (3-headed neon cyber-virus!)
      const cracked = e.hp <= e.maxHp * 0.5;
      const pulse = 1 + Math.sin(t * (cracked ? 5.2 : 2.6)) * 0.06;
      ctx.scale(pulse, pulse);
      // Outer electric ring
      ctx.beginPath();
      ctx.arc(0, 0, e.r + 13, 0, Math.PI * 2);
      ctx.fillStyle = cracked ? 'rgba(236, 72, 153, 0.34)' : 'rgba(56, 189, 248, 0.24)';
      ctx.fill();
      ctx.save();
      ctx.rotate(-t * (cracked ? 2.0 : 1.0));
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, e.r + 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      // Left & Right Satellite Heads
      const hBob = Math.sin(t * 4) * 3;
      [-26, 26].forEach(function (ox) {
        ctx.beginPath();
        ctx.arc(ox, -8 + hBob * (ox < 0 ? 1 : -1), 15, 0, Math.PI * 2);
        ctx.fillStyle = '#701a75';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = '#22d3ee';
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(ox, -10 + hBob * (ox < 0 ? 1 : -1), 3.4, 0, Math.PI * 2);
        ctx.fill();
      });
      // Main Chimera Core
      ctx.beginPath();
      ctx.arc(0, 0, e.r - 3, 0, Math.PI * 2);
      ctx.fillStyle = cracked ? '#831843' : '#3b0764';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = cracked ? '#fde047' : '#f472b6';
      ctx.stroke();
      // Triple glowing eyes
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(-10, -8, 4.5, 0, Math.PI * 2);
      ctx.arc(10, -8, 4.5, 0, Math.PI * 2);
      ctx.arc(0, -16, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'infected') {
      // Splitting Infected Host Cell (pulsating dark crimson cell with 2 visible viral cores inside!)
      const pulse = 1 + Math.sin(t * 3.4 + e.id * 5) * 0.08;
      ctx.scale(pulse, pulse);
      ctx.beginPath();
      ctx.arc(0, 0, e.r + 6, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(244, 63, 94, 0.25)';
      ctx.fill();
      ctx.beginPath();
      for (let k = 0; k < 12; k++) {
        const ang = (k / 12) * Math.PI * 2;
        const rad = e.r + (k % 2 === 0 ? 3 : -2.5);
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = '#881337';
      ctx.fill();
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = '#fda4af';
      ctx.stroke();
      // 2 glowing viral cores visible inside (telegraphs splitting on defeat!)
      const wob = Math.sin(t * 5 + e.id * 9) * 2.5;
      ctx.fillStyle = '#c084fc';
      ctx.beginPath();
      ctx.arc(-8, -5 + wob, 5.5, 0, Math.PI * 2);
      ctx.arc(8, -5 - wob, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else if (e.kind === 'rbc') {
      // Friendly biconcave Red Blood Cell (DO NOT SHOOT)
      ctx.beginPath();
      ctx.arc(0, 0, e.r, 0, Math.PI * 2);
      ctx.fillStyle = '#ef5360';
      ctx.fill();
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, e.r * 0.46, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(130,20,30,0.36)';
      ctx.fill();
    } else if (e.kind === 'gut') {
      // Friendly sky-blue Symbiotic Gut Bacteria (DO NOT SHOOT)
      ctx.beginPath();
      roundedRectPath(ctx, -e.r, -e.r * 0.65, e.r * 2, e.r * 1.3, e.r * 0.65);
      ctx.fillStyle = '#38bdf8';
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    } else if (e.kind === 'helper') {
      // Glowing Golden Helper T Power-up!
      const glow = 1 + Math.sin(t * 4) * 0.12;
      ctx.beginPath();
      ctx.arc(0, 0, (e.r + 6) * glow, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, e.r, 0, Math.PI * 2);
      ctx.fillStyle = '#f5c542';
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = '#fff';
      ctx.stroke();
      // Little crown
      ctx.fillStyle = '#fff59d';
      ctx.beginPath();
      ctx.moveTo(-9, -e.r + 2); ctx.lineTo(-6, -e.r - 8); ctx.lineTo(0, -e.r - 2);
      ctx.lineTo(6, -e.r - 8); ctx.lineTo(9, -e.r + 2); ctx.closePath();
      ctx.fill();
    }

    // White impact flash overlay on multi-HP enemy hit!
    if (e.hitFlash > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, e.r + 2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
      ctx.fill();
    }

    // Label text with dark shadow for instant readability
    ctx.font = '900 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(30,15,10,0.65)';
    ctx.fillText(e.label, 0, 5);
    ctx.fillStyle = '#fff';
    ctx.fillText(e.label, 0, 4);

    // HP bar (+ numeric HP readout for tough enemies so players feel every shot chipping away!)
    if (e.hostile && e.maxHp > 1) {
      const bw = Math.max(e.r * 2.0, e.miniBoss ? 72 : (e.elite ? 52 : 34));
      const bh = e.miniBoss ? 8 : (e.elite ? 6.5 : 5);
      const barY = -e.r - (e.miniBoss ? 18 : 13);
      ctx.fillStyle = 'rgba(0,0,0,0.68)';
      ctx.fillRect(-bw / 2, barY, bw, bh);
      ctx.fillStyle = e.miniBoss ? '#f43f5e' : (e.kind === 'tank' ? '#4ade80' : (e.kind === 'infected' ? '#fb7185' : '#fde047'));
      ctx.fillRect(-bw / 2 + 1, barY + 1, (bw - 2) * Math.max(0, e.hp / e.maxHp), bh - 2);
      if (e.elite || e.kind === 'cancer') {
        ctx.font = '900 9px sans-serif';
        ctx.fillStyle = '#fef08a';
        ctx.fillText('HP ' + Math.ceil(e.hp) + '/' + Math.ceil(e.maxHp), 0, barY - 3);
      }
    }
    ctx.restore();
  }

  // Unbeatable Raid Final Boss: 絶対病原体 Ω（オメガ）— HP ∞ Damage-Attack Climax!
  function drawBoss(ctx, boss, ts) {
    const phase = boss.damageTaken >= 900 ? 3 : (boss.damageTaken >= 400 ? 2 : 1);
    ctx.save();
    ctx.translate(boss.x, boss.y);
    const pulse = 1 + Math.sin(ts * (phase >= 3 ? 0.015 : (phase === 2 ? 0.01 : 0.006))) * (phase >= 2 ? 0.065 : 0.04);
    ctx.scale(pulse, pulse);

    // Massive Menacing Multi-Ring Aura
    ctx.beginPath();
    ctx.arc(0, 0, boss.r + (phase === 3 ? 26 : (phase === 2 ? 21 : 16)), 0, Math.PI * 2);
    ctx.fillStyle = phase === 3 ? 'rgba(236, 72, 153, 0.34)' : (phase === 2 ? 'rgba(239, 68, 68, 0.34)' : 'rgba(139, 92, 246, 0.28)');
    ctx.fill();

    // Outer Counter-Rotating Dark Rings
    ctx.save();
    ctx.rotate(-ts * 0.0018);
    ctx.strokeStyle = phase === 3 ? '#facc15' : (phase === 2 ? '#fb7185' : '#a855f7');
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 7]);
    ctx.beginPath();
    ctx.arc(0, 0, boss.r + 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Rotating Spikes (16 spikes for towering dread!)
    ctx.save();
    ctx.rotate(ts * (phase >= 2 ? 0.0024 : 0.0013));
    ctx.strokeStyle = '#1e0a3c';
    ctx.lineWidth = 4.2;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const tip = i % 2 === 0 ? boss.r + 16 : boss.r + 10;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (boss.r - 2), Math.sin(a) * (boss.r - 2));
      ctx.lineTo(Math.cos(a) * tip, Math.sin(a) * tip);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(Math.cos(a) * (tip + 1), Math.sin(a) * (tip + 1), i % 2 === 0 ? 5.2 : 3.6, 0, Math.PI * 2);
      ctx.fillStyle = boss.hitFlash > 0 ? '#ffffff' : (phase === 3 ? '#facc15' : (phase === 2 ? '#fb7185' : '#c084fc'));
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Boss Core
    ctx.beginPath();
    ctx.arc(0, 0, boss.r, 0, Math.PI * 2);
    ctx.fillStyle = boss.hitFlash > 0 ? '#fef08a' : (phase === 3 ? '#1e0836' : (phase === 2 ? '#7f1d1d' : '#3b0764'));
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#facc15';
    ctx.stroke();

    // Glowing Omega Symbol on Forehead
    ctx.fillStyle = '#fde047';
    ctx.font = '900 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Ω', 0, -14);

    // Towering Golden Crown
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-24, -boss.r + 5); ctx.lineTo(-19, -boss.r - 19); ctx.lineTo(-6, -boss.r - 5);
    ctx.lineTo(0, -boss.r - 25); ctx.lineTo(6, -boss.r - 5); ctx.lineTo(19, -boss.r - 19);
    ctx.lineTo(24, -boss.r + 5); ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Piercing Eyes
    ctx.fillStyle = phase >= 2 ? '#ff3b30' : '#fde047';
    ctx.beginPath();
    ctx.arc(-16, 2, 7.2, 0, Math.PI * 2);
    ctx.arc(16, 2, 7.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e0836';
    ctx.beginPath();
    ctx.arc(-16, 2, 3, 0, Math.PI * 2);
    ctx.arc(16, 2, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-26, -8); ctx.lineTo(-8, -3);
    ctx.moveTo(26, -8); ctx.lineTo(8, -3);
    ctx.stroke();

    // Infinite Raid Boss Break Gauge (fills every 300 dmg for huge bonus!)
    const bw = 186;
    const breakProg = (boss.damageTaken % 300) / 300;
    ctx.fillStyle = 'rgba(0,0,0,0.78)';
    ctx.fillRect(-bw / 2, boss.r + 14, bw, 11);
    ctx.fillStyle = phase === 3 ? '#ec4899' : (phase === 2 ? '#ef4444' : '#f59e0b');
    ctx.fillRect(-bw / 2 + 1, boss.r + 15, (bw - 2) * breakProg, 9);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-bw / 2, boss.r + 14, bw, 11);

    ctx.fillStyle = '#fef08a';
    ctx.font = '900 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('👑 絶対病原体 Ω【HP ∞】与ダメ ' + Math.round(boss.damageTaken) + (boss.breakStage ? (' (ブレイク×' + boss.breakStage + ')') : ''), 0, boss.r + 39);
    ctx.restore();
  }

  function spawnEnemy(kind, xOverride, yOverride, opts) {
    if (!patrol) return;
    const o = opts || {};
    const wv = patrol.wave || 1;
    const lv = patrol.weaponLv || 1;
    // Scale tough enemy HP with weapon level so multi-shot enemies NEVER die in 1 hit!
    const cfgMap = {
      bacteria: { r: 19, hp: 1 + (wv >= 3 ? 1 : 0), spd: 92, pts: 100, color: '#58b870', label: '細菌', hostile: true, elite: false },
      virus:    { r: 17, hp: 1 + (wv >= 4 ? 1 : 0), spd: 128, pts: 150, color: '#9c70e0', label: 'ウイルス', hostile: true, elite: false },
      cancer:   { r: 24, hp: 5 + lv * 3, spd: 66, pts: 300, color: '#ea7a3c', label: 'がん細胞', hostile: true, elite: false },
      allergen: { r: 16, hp: 1, spd: 116, pts: 120, color: '#eab308', label: 'アレルゲン', hostile: true, elite: false },
      mutant:   { r: 21, hp: 5 + lv * 3, spd: 112, pts: 360, color: '#22d3ee', label: '変異体', hostile: true, elite: true, zigAmp: 120 },
      tank:     { r: 28, hp: 16 + lv * 6, spd: 48, pts: 560, color: '#4ade80', label: '装甲菌', hostile: true, elite: true },
      infected: { r: 27, hp: 14 + lv * 5, spd: 56, pts: 600, color: '#fb7185', label: '感染細胞', hostile: true, elite: true },
      mrsa:     { r: 35, hp: 55 + lv * 16, spd: 72, pts: 1200, color: '#f59e0b', label: '耐性要塞菌', hostile: true, elite: true, miniBoss: true },
      hydra:    { r: 38, hp: 80 + lv * 22, spd: 76, pts: 1800, color: '#e879f9', label: '変異ハイドラ', hostile: true, elite: true, miniBoss: true },
      rbc:      { r: 18, hp: 1, spd: 94, pts: -120, color: '#e55360', label: '赤血球', hostile: false, elite: false },
      gut:      { r: 18, hp: 1, spd: 90, pts: -100, color: '#38bdf8', label: '腸内細菌', hostile: false, elite: false },
      helper:   { r: 18, hp: 1, spd: 102, pts: 0, color: '#f5c542', label: 'ヘルパーT', hostile: false, elite: false }
    };
    const c = cfgMap[kind] || cfgMap.bacteria;
    const speedScale = Math.min(44, patrol.elapsed * 0.65);
    const xPos = typeof xOverride === 'number'
      ? Math.max(30, Math.min(patrol.w - 30, xOverride))
      : (36 + Math.random() * (patrol.w - 72));
    const yPos = typeof yOverride === 'number' ? yOverride : -32;
    const hpVal = typeof o.hp === 'number' ? o.hp : c.hp;
    patrol.enemies.push({
      id: Math.random(),
      kind: kind,
      hostile: c.hostile,
      elite: !!c.elite,
      miniBoss: !!c.miniBoss,
      x: xPos,
      y: yPos,
      vx: o.vx || (c.miniBoss ? (Math.random() < 0.5 ? 62 : -62) : 0),
      zigAmp: c.zigAmp || 0,
      phase: Math.random() * Math.PI * 2,
      r: o.r || c.r,
      hp: hpVal,
      maxHp: hpVal,
      hitFlash: 0,
      hoverY: c.miniBoss ? (112 + Math.random() * 50) : null,
      hoverTimer: c.miniBoss ? 11.5 : 0,
      summonCd: c.miniBoss ? 2.2 : 0,
      spd: (o.spd || c.spd) + (o.noScale || c.miniBoss ? 0 : speedScale),
      pts: o.pts || c.pts,
      color: o.color || c.color,
      label: o.label || c.label
    });
  }

  function pickWaveEnemyKind(wv) {
    const r = Math.random();
    if (wv === 1) {
      if (r < 0.30) return 'bacteria';
      if (r < 0.54) return 'virus';
      if (r < 0.68) return 'cancer';   // Multi-hit tough enemy already appears from Wave 1!
      if (r < 0.80) return 'allergen';
      if (r < 0.89) return 'rbc';
      if (r < 0.95) return 'gut';
      return 'helper';
    }
    if (wv === 2) {
      if (r < 0.18) return 'bacteria';
      if (r < 0.35) return 'virus';
      if (r < 0.50) return 'mutant';
      if (r < 0.64) return 'cancer';
      if (r < 0.74) return 'tank';     // Heavy armored tank joins mid-game!
      if (r < 0.83) return 'allergen';
      if (r < 0.90) return 'rbc';
      if (r < 0.95) return 'gut';
      return 'helper';
    }
    // WAVE 3 & FINAL WAVE: Heavy elites (tank, infected, mutant) + high hostile density!
    if (r < 0.13) return 'bacteria';
    if (r < 0.26) return 'virus';
    if (r < 0.43) return 'mutant';
    if (r < 0.56) return 'cancer';
    if (r < 0.71) return 'tank';
    if (r < 0.84) return 'infected';
    if (r < 0.90) return 'allergen';
    if (r < 0.935) return 'rbc';
    if (r < 0.96) return 'gut';
    return 'helper';
  }

  function patrolLoop(ts) {
    if (!patrol || !patrol.running || patrol.paused) return;
    const rawDt = Math.min(0.05, (ts - patrol.lastTs) / 1000);
    patrol.lastTs = ts;
    const dt = patrol.ending ? rawDt * 0.22 : rawDt;

    if (patrol.ending) {
      patrol.endTimer -= rawDt;
    } else {
      patrol.timeLeft = Math.max(0, patrol.timeLeft - dt);
      patrol.elapsed += dt;
      if (patrol.quizCooldown > 0) patrol.quizCooldown = Math.max(0, patrol.quizCooldown - dt);
      if (patrol.feverTimer > 0) patrol.feverTimer = Math.max(0, patrol.feverTimer - dt);
    }
    if (patrol.shakeTimer > 0) patrol.shakeTimer = Math.max(0, patrol.shakeTimer - rawDt);
    if (patrol.bossWarnTimer > 0) patrol.bossWarnTimer = Math.max(0, patrol.bossWarnTimer - rawDt);
    if (patrol.waveBannerTimer > 0) patrol.waveBannerTimer = Math.max(0, patrol.waveBannerTimer - rawDt);

    const weapon = PATROL_WEAPONS[patrol.weaponLv - 1] || PATROL_WEAPONS[0];

    if (!patrol.ending) {
      // Progressive Wave Escalation (WAVE 1 -> 2 -> 3 -> UNBEATABLE OMEGA BOSS)
      if (patrol.wave === 1 && (patrol.elapsed >= 15 || patrol.totalKills >= 12)) {
        patrol.wave = 2;
        patrol.waveBannerTimer = 2.0;
        patrol.waveBannerText = '⚠️ WAVE 2：蛇行する「変異体」＆「装甲菌」襲来！';
        patrol.waveBannerColor = '#92400e';
        if (window.playTone) window.playTone('crit');
      } else if (patrol.wave === 2 && (patrol.elapsed >= 30 || patrol.totalKills >= 28)) {
        patrol.wave = 3;
        patrol.waveBannerTimer = 2.2;
        patrol.waveBannerText = '🔥 WAVE 3：病原体大群 ＆ 超中ボス「変異ハイドラ」強襲！';
        patrol.waveBannerColor = '#9a3412';
        patrol.shakeTimer = 0.3;
        if (window.playTone) window.playTone('bossWarn');
        spawnEnemy('tank', patrol.w * 0.25, -36);
        spawnEnemy('infected', patrol.w * 0.75, -52);
      }

      // Super Mini-Boss #1: 耐性要塞菌 (Wave 2 mid)
      if (!patrol.miniBossSpawned1 && patrol.elapsed >= 19) {
        patrol.miniBossSpawned1 = true;
        spawnEnemy('mrsa', patrol.w * 0.5, -42);
        patrol.pops.push({ x: patrol.w / 2, y: 125, text: '☣️ 超耐久中ボス「耐性要塞菌」出現！', color: '#fde047', life: 1.8 });
        if (window.playTone) window.playTone('bossWarn');
      }
      // Super Mini-Boss #2: 変異キメラ・ハイドラ (Wave 3)
      if (!patrol.miniBossSpawned2 && patrol.elapsed >= 32) {
        patrol.miniBossSpawned2 = true;
        spawnEnemy('hydra', patrol.w * 0.5, -44);
        patrol.pops.push({ x: patrol.w / 2, y: 125, text: '🧬 最強中ボス「変異ハイドラ」降臨！', color: '#f0abfc', life: 1.9 });
        if (window.playTone) window.playTone('bossWarn');
      }

      // Climax Unbeatable Raid Final Boss: 絶対病原体 Ω (HP ∞) at <= 16s!
      if (!patrol.bossSpawned && (patrol.timeLeft <= 16 || patrol.elapsed >= 44)) {
        patrol.wave = 4;
        patrol.bossSpawned = true;
        patrol.bossWarnTimer = 2.4;
        patrol.shakeTimer = 0.5;
        patrol.boss = {
          x: patrol.w / 2,
          y: -64,
          targetY: 102,
          vx: 88,
          r: 52,
          infinite: true,
          damageTaken: 0,
          breakStage: 0,
          hitFlash: 0,
          sporeCd: 1.65
        };
        if (window.playTone) window.playTone('bossWarn');
      }
    }

    // Player Movement
    patrol.prevPlayerX = patrol.playerX;
    if (patrol.targetX !== null) {
      patrol.playerX += (patrol.targetX - patrol.playerX) * Math.min(1, dt * 16 * patrol.speedMult);
    } else if (patrol.moveDir !== 0) {
      patrol.playerX += patrol.moveDir * 360 * patrol.speedMult * dt;
    }
    patrol.playerX = Math.max(28, Math.min(patrol.w - 28, patrol.playerX));

    // Auto-shoot weapon pattern
    if (!patrol.ending) {
      patrol.shootCooldown -= dt;
      if (patrol.shootCooldown <= 0) {
      const fever = patrol.feverTimer > 0;
      patrol.shootCooldown = weapon.cooldown * (fever ? 0.62 : 1.0);
      const px = patrol.playerX;
      const py = patrol.h - 56;
      const dmg = weapon.damage;

      if (patrol.weaponLv === 1) {
        patrol.bullets.push({ kind: 'orb', x: px, y: py, vx: 0, vy: -420, dmg: dmg, pierce: 0, hitIds: [] });
      } else if (patrol.weaponLv === 2) {
        patrol.bullets.push({ kind: 'twin', x: px - 11, y: py, vx: 0, vy: -480, dmg: dmg, pierce: 0, hitIds: [] });
        patrol.bullets.push({ kind: 'twin', x: px + 11, y: py, vx: 0, vy: -480, dmg: dmg, pierce: 0, hitIds: [] });
      } else if (patrol.weaponLv === 3) {
        patrol.bullets.push({ kind: 'y', x: px, y: py, vx: 0, vy: -480, dmg: dmg, pierce: 0, hitIds: [] });
        patrol.bullets.push({ kind: 'y', x: px - 10, y: py + 4, vx: -105, vy: -450, dmg: dmg, pierce: 0, hitIds: [] });
        patrol.bullets.push({ kind: 'y', x: px + 10, y: py + 4, vx: 105, vy: -450, dmg: dmg, pierce: 0, hitIds: [] });
      } else if (patrol.weaponLv === 4) {
        patrol.bullets.push({ kind: 'laser', x: px, y: py - 6, vx: 0, vy: -600, dmg: dmg, pierce: 3, hitIds: [] });
        patrol.bullets.push({ kind: 'y', x: px - 14, y: py + 4, vx: -65, vy: -470, dmg: 1.5, pierce: 0, hitIds: [] });
        patrol.bullets.push({ kind: 'y', x: px + 14, y: py + 4, vx: 65, vy: -470, dmg: 1.5, pierce: 0, hitIds: [] });
      } else {
        patrol.bullets.push({ kind: 'homing', x: px, y: py - 4, vx: 0, vy: -440, dmg: dmg, pierce: 0, hitIds: [] });
        patrol.bullets.push({ kind: 'homing', x: px - 14, y: py + 2, vx: -115, vy: -410, dmg: 2.5, pierce: 0, hitIds: [] });
        patrol.bullets.push({ kind: 'homing', x: px + 14, y: py + 2, vx: 115, vy: -410, dmg: 2.5, pierce: 0, hitIds: [] });
      }
      if (fever) {
        patrol.bullets.push({ kind: 'y', x: px - 18, y: py + 6, vx: -145, vy: -430, dmg: 1.5, pierce: 0, hitIds: [] });
        patrol.bullets.push({ kind: 'y', x: px + 18, y: py + 6, vx: 145, vy: -430, dmg: 1.5, pierce: 0, hitIds: [] });
      }
      if (window.playTone) window.playTone(patrol.weaponLv === 4 ? 'laser' : 'shoot');
      }
    }

    // Spawn Targets (Wave-scaled frequency + Multi-enemy formations in late game!)
    if (!patrol.ending) {
      patrol.spawnCooldown -= dt;
      if (patrol.spawnCooldown <= 0) {
        const wv = patrol.wave;
        if (wv === 1) {
          patrol.spawnCooldown = 0.68 + Math.random() * 0.24;
        } else if (wv === 2) {
          patrol.spawnCooldown = 0.50 + Math.random() * 0.20;
        } else if (wv === 3) {
          patrol.spawnCooldown = 0.36 + Math.random() * 0.16;
        } else {
          patrol.spawnCooldown = 0.48 + Math.random() * 0.18;
        }

        const kind = pickWaveEnemyKind(wv);
        const baseX = 46 + Math.random() * (patrol.w - 92);
        spawnEnemy(kind, baseX, -28);

        // Wave 2+: Occasional 2-enemy V-formation
        if (wv === 2 && kind !== 'rbc' && kind !== 'gut' && kind !== 'helper' && Math.random() < 0.28) {
          const wingX = baseX + (baseX > patrol.w / 2 ? -64 : 64);
          spawnEnemy(Math.random() < 0.55 ? 'virus' : 'bacteria', wingX, -54);
        }
        // Wave 3 & Final: Frequent 2-3 enemy swarm formations!
        if (wv >= 3 && kind !== 'rbc' && kind !== 'gut' && kind !== 'helper') {
          const roll = Math.random();
          if (roll < 0.24) {
            const flankKind = Math.random() < 0.5 ? 'virus' : (Math.random() < 0.5 ? 'mutant' : 'bacteria');
            spawnEnemy(flankKind, baseX - 58, -56);
            spawnEnemy(flankKind, baseX + 58, -56);
          } else if (roll < 0.52) {
            const pairKind = Math.random() < 0.4 ? 'mutant' : (Math.random() < 0.5 ? 'virus' : 'bacteria');
            const offsetX = baseX > patrol.w / 2 ? -68 : 68;
            spawnEnemy(pairKind, baseX + offsetX, -48);
          }
        }
      }
    }

    // Update Unbeatable Omega Boss (escalates aura & 3-way volley as damageTaken rises!)
    if (patrol.boss) {
      const b = patrol.boss;
      const phase = b.damageTaken >= 900 ? 3 : (b.damageTaken >= 400 ? 2 : 1);
      if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - rawDt);
      if (b.y < b.targetY) {
        b.y += 95 * dt;
      } else {
        const speedMult = phase === 3 ? 1.55 : (phase === 2 ? 1.28 : 1.0);
        b.x += b.vx * speedMult * dt;
        if (b.x < b.r + 22) { b.x = b.r + 22; b.vx = Math.abs(b.vx); }
        if (b.x > patrol.w - b.r - 22) { b.x = patrol.w - b.r - 22; b.vx = -Math.abs(b.vx); }
        if (!patrol.ending) {
          b.sporeCd -= dt;
          if (b.sporeCd <= 0) {
            b.sporeCd = phase === 3 ? 1.35 : (phase === 2 ? 1.65 : 1.95);
            spawnEnemy('virus', b.x - 28, b.y + b.r, { r: 15, hp: 1, spd: 145, vx: -62, pts: 130, color: '#f43f5e', label: 'Ω胞子', noScale: true });
            spawnEnemy('virus', b.x,      b.y + b.r + 8, { r: 16, hp: 1, spd: 160, vx: 0,   pts: 130, color: '#f43f5e', label: 'Ω胞子', noScale: true });
            spawnEnemy('virus', b.x + 28, b.y + b.r, { r: 15, hp: 1, spd: 145, vx: 62,  pts: 130, color: '#f43f5e', label: 'Ω胞子', noScale: true });
          }
        }
      }
    }

    // Update Bullets (Homing targets Omega boss or nearest hostile!)
    for (let i = patrol.bullets.length - 1; i >= 0; i--) {
      const b = patrol.bullets[i];
      if (b.kind === 'homing') {
        let best = null;
        let bestDist = 320 * 320;
        if (patrol.boss && patrol.boss.y > 0) {
          const d2 = (patrol.boss.x - b.x) * (patrol.boss.x - b.x) + (patrol.boss.y - b.y) * (patrol.boss.y - b.y);
          if (d2 < bestDist) { bestDist = d2; best = patrol.boss; }
        }
        for (let k = 0; k < patrol.enemies.length; k++) {
          const e = patrol.enemies[k];
          if (!e.hostile || e.y > b.y + 30) continue;
          const d2 = (e.x - b.x) * (e.x - b.x) + (e.y - b.y) * (e.y - b.y);
          if (d2 < bestDist) { bestDist = d2; best = e; }
        }
        if (best) {
          const angle = Math.atan2(best.y - b.y, best.x - b.x);
          const speed = 470;
          b.vx += (Math.cos(angle) * speed - b.vx) * Math.min(1, dt * 9);
          b.vy += (Math.sin(angle) * speed - b.vy) * Math.min(1, dt * 9);
        }
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      // Check hit against Unbeatable Omega Boss (HP ∞ damage attack!)
      if (!patrol.ending && patrol.boss && b.hitIds.indexOf('BOSS') === -1) {
        const dx = patrol.boss.x - b.x;
        const dy = patrol.boss.y - b.y;
        const hitR = patrol.boss.r + 12;
        if (dx * dx + dy * dy < hitR * hitR) {
          b.hitIds.push('BOSS');
          damageOmegaBoss(b.dmg, null);
          spawnParticles(b.x, b.y, '#fde047', 4, 95);
          if (b.pierce > 0) b.pierce -= 1;
          else patrol.bullets.splice(i, 1);
          if (window.playTone) window.playTone('tap');
          continue;
        }
      }

      if (b.y < -30 || b.y > patrol.h + 30 || b.x < -30 || b.x > patrol.w + 30) {
        patrol.bullets.splice(i, 1);
      }
    }

    // Update Enemies & Collisions
    let shouldTriggerQuiz = false;
    const splitQueue = [];
    const summonQueue = [];
    for (let i = patrol.enemies.length - 1; i >= 0; i--) {
      const e = patrol.enemies[i];
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);

      if (e.miniBoss && e.hoverY !== null && e.y >= e.hoverY && e.hoverTimer > 0) {
        // Mini-boss hovers in upper-mid arena while strafing & summoning reinforcements!
        e.hoverTimer -= dt;
        e.y += Math.sin(ts * 0.004 + e.phase) * 14 * dt;
        e.summonCd -= dt;
        if (e.summonCd <= 0) {
          e.summonCd = 2.6;
          summonQueue.push({ kind: e.kind, x: e.x, y: e.y + e.r });
        }
      } else {
        e.y += e.spd * dt;
      }

      if (e.zigAmp) {
        e.x += Math.sin(ts * 0.0065 + e.phase) * e.zigAmp * dt;
      }
      if (e.vx) {
        e.x += e.vx * dt;
        if (e.x < e.r + 12) { e.x = e.r + 12; e.vx = Math.abs(e.vx); }
        if (e.x > patrol.w - e.r - 12) { e.x = patrol.w - e.r - 12; e.vx = -Math.abs(e.vx); }
      }
      e.x = Math.max(e.r + 8, Math.min(patrol.w - e.r - 8, e.x));

      if (e.kind === 'helper') {
        const dxp = e.x - patrol.playerX;
        const dyp = e.y - (patrol.h - 36);
        if (dxp * dxp + dyp * dyp < (e.r + 26) * (e.r + 26)) {
          patrol.feverTimer = 5.5;
          patrol.burstCharge = Math.min(100, patrol.burstCharge + 35 * patrol.burstRate);
          spawnParticles(e.x, e.y, '#fde047', 14, 140);
          patrol.pops.push({ x: e.x, y: e.y, text: '🔥 サイトカイン活性化！', color: '#fde047', life: 1.1 });
          if (window.playTone) window.playTone('crit');
          patrol.enemies.splice(i, 1);
          continue;
        }
      }

      let removed = false;
      for (let j = patrol.bullets.length - 1; j >= 0; j--) {
        const b = patrol.bullets[j];
        if (b.hitIds.indexOf(e.id) !== -1) continue;
        const dx = e.x - b.x;
        const dy = e.y - b.y;
        const hitR = e.r + (b.kind === 'laser' ? 12 : 9);
        if (dx * dx + dy * dy < hitR * hitR) {
          if (e.kind === 'helper') continue;
          if (b.kind === 'homing' && !e.hostile) continue;
          b.hitIds.push(e.id);
          if (b.pierce > 0) b.pierce -= 1;
          else patrol.bullets.splice(j, 1);

          e.hp -= b.dmg;
          if (e.hp <= 0) {
            if (!e.hostile) {
              patrol.score = Math.max(0, patrol.score + e.pts);
              patrol.combo = 0;
              patrol.shakeTimer = 0.22;
              spawnParticles(e.x, e.y, '#fecdd3', 8, 90);
              patrol.pops.push({ x: e.x, y: e.y, text: e.kind === 'gut' ? '腸内細菌は守ろう! -100' : '自己細胞は守ろう! -120', color: '#fecdd3', life: 1.0 });
              if (window.playTone) window.playTone('ng');
            } else {
              patrol.combo += 1;
              patrol.totalKills += 1;
              patrol.killsSinceQuiz += 1;
              const chargeAdd = e.elite ? 20 : 8;
              patrol.burstCharge = Math.min(100, patrol.burstCharge + chargeAdd * patrol.burstRate);
              const gain = Math.round((e.pts + Math.min(patrol.combo, 15) * 15) * (1 + (patrol.weaponLv - 1) * 0.15) * patrol.scoreMult);
              patrol.score += gain;
              if (e.miniBoss) {
                patrol.elitesDefeated += 1;
                patrol.miniBossDefeated += 1;
                patrol.burstCharge = Math.min(100, patrol.burstCharge + 22 * patrol.burstRate);
                patrol.shakeTimer = Math.max(patrol.shakeTimer, 0.36);
                spawnParticles(e.x, e.y, e.color, 30, 215);
                spawnParticles(e.x, e.y, '#fde047', 20, 175);
                patrol.pops.push({ x: e.x, y: e.y, text: '🏆 超中ボス撃破!! +' + gain, color: '#fef08a', life: 1.6 });
                if (window.playTone) window.playTone('bossDefeat');
              } else if (e.elite) {
                patrol.elitesDefeated += 1;
                patrol.shakeTimer = Math.max(patrol.shakeTimer, 0.16);
                spawnParticles(e.x, e.y, e.color, 18, 175);
                spawnParticles(e.x, e.y, '#fde047', 10, 140);
                patrol.pops.push({ x: e.x, y: e.y, text: '💥 強敵撃破! +' + gain, color: '#fde047', life: 1.15 });
                if (window.playTone) window.playTone('crit');
              } else {
                spawnParticles(e.x, e.y, e.color, 10, 130);
                patrol.pops.push({ x: e.x, y: e.y, text: '+' + gain, color: '#bbf7d0', life: 0.85 });
                if (window.playTone) window.playTone('hit');
              }
              if (e.kind === 'infected') {
                splitQueue.push({ x: e.x, y: e.y });
              }
              if (patrol.killsSinceQuiz >= patrol.killsPerQuiz && patrol.quizCooldown <= 0) {
                shouldTriggerQuiz = true;
              }
            }
            patrol.enemies.splice(i, 1);
            removed = true;
            break;
          } else {
            e.hitFlash = 0.09;
            if (!e.miniBoss) e.y = Math.max(-24, e.y - 2.0);
            spawnParticles(b.x, b.y, '#fef08a', 4, 80);
            if (window.playTone) window.playTone('tap');
          }
        }
      }
      if (removed) continue;
      if (e.y > patrol.h + 36) patrol.enemies.splice(i, 1);
    }

    // Spawn split viruses released from defeated Infected Cells!
    for (let s = 0; s < splitQueue.length; s++) {
      const sp = splitQueue[s];
      spawnEnemy('virus', sp.x - 16, sp.y + 4, { r: 15, hp: 1, spd: 138, vx: -85, pts: 110, color: '#c084fc', label: '放出ウイルス', noScale: true });
      spawnEnemy('virus', sp.x + 16, sp.y + 4, { r: 15, hp: 1, spd: 138, vx: 85,  pts: 110, color: '#c084fc', label: '放出ウイルス', noScale: true });
    }
    // Spawn mini-boss summoned enemies!
    for (let m = 0; m < summonQueue.length; m++) {
      const sm = summonQueue[m];
      if (sm.kind === 'hydra') {
        spawnEnemy('virus', sm.x - 26, sm.y, { r: 15, hp: 1, spd: 132, vx: -48, pts: 110, color: '#e879f9', label: 'キメラ胞子', noScale: true });
        spawnEnemy('virus', sm.x,      sm.y + 6, { r: 16, hp: 1, spd: 145, vx: 0,   pts: 110, color: '#22d3ee', label: 'キメラ胞子', noScale: true });
        spawnEnemy('virus', sm.x + 26, sm.y, { r: 15, hp: 1, spd: 132, vx: 48,  pts: 110, color: '#e879f9', label: 'キメラ胞子', noScale: true });
      } else {
        spawnEnemy('bacteria', sm.x - 24, sm.y, { r: 16, hp: 1, spd: 122, vx: -35, pts: 100, color: '#f59e0b', label: '耐性菌', noScale: true });
        spawnEnemy('bacteria', sm.x + 24, sm.y, { r: 16, hp: 1, spd: 122, vx: 35,  pts: 100, color: '#f59e0b', label: '耐性菌', noScale: true });
      }
    }

    // Update Burst Wave & Particles & Pops
    if (patrol.burstWave) {
      patrol.burstWave.r += 760 * dt;
      if (patrol.burstWave.r >= patrol.burstWave.maxR) patrol.burstWave = null;
    }
    for (let i = patrol.particles.length - 1; i >= 0; i--) {
      const p = patrol.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= dt;
      if (p.life <= 0) patrol.particles.splice(i, 1);
    }
    for (let i = patrol.pops.length - 1; i >= 0; i--) {
      patrol.pops[i].y -= 38 * dt;
      patrol.pops[i].life -= dt;
      if (patrol.pops[i].life <= 0) patrol.pops.splice(i, 1);
    }

    // ==================== RENDER FRAME ====================
    const ctx = patrol.ctx;
    ctx.save();
    if (patrol.shakeTimer > 0) {
      const mag = patrol.shakeTimer * 14;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }
    ctx.clearRect(-20, -20, patrol.w + 40, patrol.h + 40);

    // Rich Vessel Wall Gradient
    const grad = ctx.createLinearGradient(0, 0, patrol.w, 0);
    grad.addColorStop(0, '#7c1a27');
    grad.addColorStop(0.14, '#b83242');
    grad.addColorStop(0.5, '#cc4353');
    grad.addColorStop(0.86, '#b83242');
    grad.addColorStop(1, '#7c1a27');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, patrol.w, patrol.h);

    // Flowing Plasma Stripes + Soft Parallax Background Blood Cells
    ctx.fillStyle = 'rgba(255,245,235,0.06)';
    const offset = (ts * 0.085) % 64;
    for (let y = -64; y < patrol.h + 64; y += 64) {
      ctx.fillRect(0, y + offset, patrol.w, 18);
    }
    for (let i = 0; i < patrol.bgCells.length; i++) {
      const c = patrol.bgCells[i];
      c.y += c.spd * dt;
      if (c.y > patrol.h + 24) { c.y = -24; c.x = Math.random() * patrol.w; }
      ctx.save();
      ctx.globalAlpha = 0.14;
      ctx.fillStyle = '#ffd1d6';
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.r, c.r * 0.68, c.rot, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Burst Wave Ring
    if (patrol.burstWave) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(patrol.burstWave.x, patrol.burstWave.y, patrol.burstWave.r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
      ctx.lineWidth = 10;
      ctx.stroke();
      ctx.restore();
    }

    // Draw Bullets
    for (let i = 0; i < patrol.bullets.length; i++) {
      const b = patrol.bullets[i];
      ctx.save();
      if (b.kind === 'orb') {
        ctx.beginPath();
        ctx.arc(b.x, b.y, 5.8, 0, Math.PI * 2);
        ctx.fillStyle = '#e0f2fe'; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = '#38bdf8'; ctx.stroke();
      } else if (b.kind === 'twin') {
        ctx.strokeStyle = '#6ee7b7'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(b.x, b.y + 9); ctx.lineTo(b.x, b.y - 9); ctx.stroke();
      } else if (b.kind === 'laser') {
        ctx.strokeStyle = 'rgba(196,181,253,0.7)'; ctx.lineWidth = 11; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(b.x, b.y + 16); ctx.lineTo(b.x, b.y - 20); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(b.x, b.y + 14); ctx.lineTo(b.x, b.y - 18); ctx.stroke();
      } else {
        ctx.strokeStyle = b.kind === 'homing' ? '#fde047' : '#fff0f5';
        ctx.lineWidth = b.kind === 'homing' ? 4 : 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(b.x, b.y + 8); ctx.lineTo(b.x, b.y);
        ctx.lineTo(b.x - 6.8, b.y - 6.8);
        ctx.moveTo(b.x, b.y); ctx.lineTo(b.x + 6.8, b.y - 6.8);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Draw Enemies
    for (let i = 0; i < patrol.enemies.length; i++) {
      drawEntity(ctx, patrol.enemies[i], ts);
    }

    // Draw Boss
    if (patrol.boss) {
      drawBoss(ctx, patrol.boss, ts);
    }

    // Draw Particles
    for (let i = 0; i < patrol.particles.length; i++) {
      const p = patrol.particles[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Draw Player (Cute Fujijika Leukocyte Defender with F-shaped pink ears!)
    const px = patrol.playerX;
    const py = patrol.h - 34;
    const tilt = Math.max(-0.22, Math.min(0.22, (patrol.playerX - patrol.prevPlayerX) * 0.035));
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(tilt);
    if (patrol.weaponLv >= 2 || patrol.feverTimer > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, 29 + Math.sin(ts * 0.01) * 2, 0, Math.PI * 2);
      ctx.fillStyle = patrol.feverTimer > 0 ? '#fde047' : weapon.badgeBg;
      ctx.globalAlpha = 0.36;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // Customized F-shaped ears matching player's avatar!
    ctx.fillStyle = patrol.earColor || '#eb7f95';
    ctx.strokeStyle = '#3c2f24';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    roundedRectPath(ctx, -18, -32, 9, 14, 3);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    roundedRectPath(ctx, 9, -32, 9, 14, 3);
    ctx.fill();
    ctx.stroke();
    // Body
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fillStyle = patrol.weaponLv >= 5 ? '#fef08a' : '#fffdf8';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#3c2f24';
    ctx.stroke();
    // Equipped Head Gear on Patrol Defender!
    if (patrol.headGear === 'eq_head_crown') {
      ctx.fillStyle = '#f5c542';
      ctx.beginPath();
      ctx.moveTo(-10, -20); ctx.lineTo(-8, -31); ctx.lineTo(-3, -24);
      ctx.lineTo(0, -34); ctx.lineTo(3, -24); ctx.lineTo(8, -31); ctx.lineTo(10, -20);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (patrol.headGear === 'eq_head_mirror') {
      ctx.fillStyle = '#d6ebf7';
      ctx.beginPath(); ctx.arc(0, -18, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3c2f24';
      ctx.beginPath(); ctx.arc(0, -18, 2, 0, Math.PI * 2); ctx.fill();
    } else if (patrol.headGear === 'eq_head_cap') {
      ctx.fillStyle = '#fffdf8';
      ctx.beginPath(); ctx.moveTo(-11, -18); ctx.lineTo(-8, -28); ctx.lineTo(8, -28); ctx.lineTo(11, -18); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#e56d67'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(0, -20); ctx.moveTo(-3, -23); ctx.lineTo(3, -23); ctx.stroke();
      ctx.strokeStyle = '#3c2f24';
    } else if (patrol.headGear === 'eq_head_surg') {
      ctx.fillStyle = '#6cc8ad';
      ctx.beginPath(); ctx.arc(0, -10, 18, Math.PI, 0); ctx.fill(); ctx.stroke();
    }
    // Rosy cheeks & cute eyes
    ctx.fillStyle = 'rgba(245,158,165,0.75)';
    ctx.beginPath(); ctx.ellipse(-11, 2, 4.5, 2.8, 0, 0, Math.PI * 2); ctx.ellipse(11, 2, 4.5, 2.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3c2f24';
    ctx.beginPath(); ctx.arc(-7, -3, 2.7, 0, Math.PI * 2); ctx.arc(7, -3, 2.7, 0, Math.PI * 2); ctx.fill();
    ctx.font = '900 9.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Lv.' + patrol.weaponLv, 0, 14);
    ctx.restore();

    // Wave Escalation Banner
    if (patrol.waveBannerTimer > 0 && patrol.bossWarnTimer <= 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.92, patrol.waveBannerTimer * 0.9);
      ctx.fillStyle = patrol.waveBannerColor || '#92400e';
      ctx.fillRect(0, patrol.h * 0.37, patrol.w, 46);
      ctx.fillStyle = '#fef08a';
      ctx.font = '900 15.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(patrol.waveBannerText, patrol.w / 2, patrol.h * 0.37 + 29, patrol.w - 16);
      ctx.restore();
    }

    // Boss Warning Banner
    if (patrol.bossWarnTimer > 0) {
      ctx.save();
      ctx.globalAlpha = 0.65 + Math.sin(ts * 0.025) * 0.3;
      ctx.fillStyle = '#3b0764';
      ctx.fillRect(0, patrol.h * 0.36, patrol.w, 60);
      ctx.fillStyle = '#fde047';
      ctx.font = '900 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🚨 WARNING!! 絶対病原体 Ω (HP ∞) 降臨!! 🚨', patrol.w / 2, patrol.h * 0.36 + 26, patrol.w - 16);
      ctx.fillStyle = '#fbcfe8';
      ctx.font = '900 12px sans-serif';
      ctx.fillText('撃破不能！残り時間で限界までダメージを刻め！', patrol.w / 2, patrol.h * 0.36 + 47, patrol.w - 16);
      ctx.restore();
    }

    // Finish Curtain Animation ("TIME UP!!" Golden Celebration before Result Overlay!)
    if (patrol.ending) {
      const prog = Math.min(1, (1.35 - patrol.endTimer) / 1.35);
      const boxW = Math.min(350, patrol.w - 28);
      ctx.save();
      ctx.fillStyle = 'rgba(20, 8, 16, ' + (0.25 + prog * 0.42).toFixed(2) + ')';
      ctx.fillRect(0, 0, patrol.w, patrol.h);
      const scale = 0.78 + Math.min(1, prog * 2.5) * 0.22;
      ctx.translate(patrol.w / 2, patrol.h * 0.44);
      ctx.scale(scale, scale);
      ctx.fillStyle = 'rgba(124, 26, 39, 0.92)';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 4;
      ctx.beginPath();
      roundedRectPath(ctx, -boxW / 2, -48, boxW, 96, 18);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.font = '900 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⏱ TIME UP!!', 0, -4, boxW - 20);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 13.5px sans-serif';
      ctx.fillText('防衛任務完了！成績を集計中…', 0, 26, boxW - 20);
      ctx.restore();
    }

    // Draw Floating Pops
    for (let i = 0; i < patrol.pops.length; i++) {
      const p = patrol.pops[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.font = '900 13.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(30,15,10,0.7)';
      ctx.fillText(p.text, p.x + 1, p.y + 1);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    }
    ctx.restore();

    // Update HUD
    const tEl = document.getElementById('patrolTime');
    const sEl = document.getElementById('patrolScore');
    const cEl = document.getElementById('patrolCombo');
    const fEl = document.getElementById('patrolFeverBadge');
    if (tEl) tEl.textContent = patrol.timeLeft.toFixed(1) + '秒';
    if (sEl) sEl.textContent = String(patrol.score);
    if (cEl) cEl.textContent = String(patrol.combo);
    if (fEl) fEl.textContent = patrol.feverTimer > 0 ? ('⚡ FEVER ' + patrol.feverTimer.toFixed(1) + '秒') : '';
    updatePatrolWeaponHUD();

    if (!patrol.ending && patrol.timeLeft <= 0) {
      patrol.ending = true;
      patrol.endTimer = 1.35;
      patrol.shakeTimer = 0.3;
      patrol.moveDir = 0;
      patrol.targetX = null;
      // Burst celebratory confetti particles across the canvas so it NEVER feels frozen!
      const confettiColors = ['#fde047', '#f472b6', '#38bdf8', '#4ade80', '#ffffff'];
      for (let c = 0; c < 48; c++) {
        patrol.particles.push({
          x: patrol.w * (0.15 + Math.random() * 0.7),
          y: patrol.h * (0.25 + Math.random() * 0.45),
          vx: (Math.random() - 0.5) * 260,
          vy: -80 - Math.random() * 200,
          r: 3 + Math.random() * 4,
          color: confettiColors[c % confettiColors.length],
          life: 1.2 + Math.random() * 0.6,
          maxLife: 1.8
        });
      }
      if (window.playTone) window.playTone('bossDefeat');
      patrol.rafId = requestAnimationFrame(patrolLoop);
      return;
    }
    if (patrol.ending && patrol.endTimer <= 0) {
      finishPatrolGame();
      return;
    }
    if (!patrol.ending && shouldTriggerQuiz) {
      triggerPatrolQuiz();
      return;
    }
    patrol.rafId = requestAnimationFrame(patrolLoop);
  }

  function finishPatrolGame() {
    if (!patrol) return;
    const finalScore = patrol.score;
    const reachedLv = patrol.weaponLv;
    const qOk = patrol.quizCorrect;
    const qAll = patrol.quizAnswered;
    const kills = patrol.totalKills;
    const elites = patrol.elitesDefeated || 0;
    const miniBosses = patrol.miniBossDefeated || 0;
    const omegaDmg = patrol.boss ? Math.round(patrol.boss.damageTaken || 0) : 0;
    const omegaBreaks = patrol.boss ? (patrol.boss.breakStage || 0) : 0;
    stop();

    const state = window.FujimiApp.state;
    const scoreCoins = Math.min(220, Math.max(30, Math.floor(Math.sqrt(Math.max(0, finalScore)) * 0.75) + Math.floor(kills * 0.4)));
    const omegaBonus = Math.min(60, omegaBreaks * 20);
    const coinGain = scoreCoins + omegaBonus;
    state.coins = (state.coins || 0) + coinGain;
    const isNewRecord = finalScore > (state.patrolBestScore || 0);
    if (isNewRecord) state.patrolBestScore = finalScore;

    const patrolRank = (omegaDmg >= 600 || finalScore >= 25000)
      ? 'S'
      : ((omegaDmg >= 250 || finalScore >= 10000) ? 'A' : (finalScore >= 4000 ? 'B' : 'C'));

    if (window.FujimiApp && window.FujimiApp.logActivity) {
      window.FujimiApp.logActivity({
        cat: 'patrol',
        title: '🦠 血管パトロール防衛戦',
        detail: finalScore + ' pt（撃退' + kills + '体・Ω与ダメ' + omegaDmg + '・Lv.' + reachedLv + '）',
        rank: patrolRank,
        coins: coinGain
      });
    } else {
      window.FujimiApp.saveState();
    }
    if (window.playTone) window.playTone('fanfare');

    const wInfo = PATROL_WEAPONS[reachedLv - 1] || PATROL_WEAPONS[0];
    const slot = document.getElementById('patrolResultOverlaySlot');
    if (slot) {
      slot.innerHTML = ''
        + '<div class="patrol-result-overlay">'
        + '<div class="patrol-result-card">'
        + '<div style="font-size:11.5px;font-weight:900;color:var(--oak-dark);letter-spacing:0.06em;">🎉 PATROL RESULT ／ 成績発表</div>'
        + '<div style="display:flex;align-items:center;justify-content:center;gap:10px;margin:6px 0 2px;">'
        + '<span class="rank-badge rank-' + patrolRank + '" style="width:46px;height:46px;font-size:24px;">' + patrolRank + '</span>'
        + '<div style="text-align:left;">'
        + '<div style="font-size:24px;font-weight:900;color:var(--oak-dark);line-height:1.1;">' + finalScore.toLocaleString() + ' <span style="font-size:13px;">pt</span></div>'
        + (isNewRecord ? '<div style="font-size:11px;font-weight:900;color:var(--coral-dark);">🏆 自己ベスト更新！</div>' : '<div style="font-size:11px;font-weight:800;color:var(--ink-soft);">自己ベスト：' + (state.patrolBestScore || 0).toLocaleString() + ' pt</div>')
        + '</div>'
        + '</div>'
        + '<div style="margin:6px 0;"><span class="weapon-badge" style="background:' + wInfo.badgeBg + ';font-size:11px;">' + esc(wInfo.name) + '</span></div>'
        + '<div class="patrol-result-grid">'
        + '<div class="patrol-res-cell is-omega"><div class="patrol-res-k">👑 絶対ラスボス Ω への累計与ダメージ</div><div class="patrol-res-v">' + omegaDmg.toLocaleString() + ' dmg' + (omegaBreaks > 0 ? ('（装甲ブレイク ×' + omegaBreaks + '）') : '') + '</div></div>'
        + '<div class="patrol-res-cell"><div class="patrol-res-k">🦠 総撃退数</div><div class="patrol-res-v">' + kills + ' 体</div></div>'
        + '<div class="patrol-res-cell"><div class="patrol-res-k">💥 強敵・中ボス撃破</div><div class="patrol-res-v">' + elites + ' 体（中ボス' + miniBosses + '）</div></div>'
        + '<div class="patrol-res-cell"><div class="patrol-res-k">⚡ 進化クイズ</div><div class="patrol-res-v">' + qOk + ' / ' + qAll + ' 正解</div></div>'
        + '<div class="patrol-res-cell"><div class="patrol-res-k">🪙 獲得報酬</div><div class="patrol-res-v" style="color:#b45309;">+' + coinGain + ' IP</div></div>'
        + '</div>'
        + '<div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:10px;">'
        + '<button class="btn btn-coral btn-sm" onclick="FujimiPatrol.start()">🔄 もう一度出動！</button>'
        + '<button class="btn btn-amber btn-sm" onclick="FujimiGacha.open()">🎰 ガチャ</button>'
        + '<button class="btn btn-cream btn-sm" onclick="goLobby()">ロビーへ</button>'
        + '</div>'
        + '</div>'
        + '</div>';
    }
  }

  window.FujimiPatrol = {
    start: start,
    stop: stop,
    isActive: isActive,
    setMove: setMove,
    triggerBurst: triggerBurst,
    answerQuiz: answerQuiz,
    resumeAfterQuiz: resumeAfterQuiz,
    refreshQuiz: renderPatrolQuizOverlay
  };
})();
