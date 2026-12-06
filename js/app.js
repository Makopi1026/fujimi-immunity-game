// ============================================================================
// Main Application Shell: State, Lobby View, Handbook, Certificate & Routing
// ============================================================================
(function () {
  'use strict';

  const STORAGE_KEY = 'fujimi_immunity_fujijika_v4';
  const BACKUP_KEY = 'fujimi_immunity_fujijika_v4_backup';
  let currentView = 'lobby';

  const state = {
    schemaVersion: 2,
    lastSavedAt: null,
    deptBest: {},
    deptStats: {}, // { [deptId]: { answered, correct } }
    wrongIds: [],
    pinnedReviewIds: [],
    totalAnswered: 0,
    totalCorrect: 0,
    examBest: null,
    internName: '',
    internClass: '',
    coins: 200, // Start with 200 IP so students can try 2 gacha pulls or save for 5x!
    cards: {},
    partnerId: null,
    gears: { eq_coat_intern: 1, eq_neck_steth: 1, eq_hand_clip: 1 },
    equipped: { head: null, coat: 'eq_coat_intern', neck: 'eq_neck_steth', hand: 'eq_hand_clip', aura: null },
    avatarStyle: { ear: 'pink', face: 'smile' },
    erBestScore: 0,
    erBestCombo: 0,
    patrolBestScore: 0,
    labBestScore: 0,
    kawaraBest: 0,
    kawaraAllClear: false,
    clinicBest: {},    // { [caseId]: { rank, score } }
    history: [],       // [{ at, cat, title, detail, rank, coins }] (最新100件)
    studyDays: [],     // ['YYYY-MM-DD', ...]
    playCounts: {}     // { dept, exam, review, er, patrol, lab, dojo }
  };

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Safely clean up orphaned IDs if questions/gears/cards are ever updated or removed in future revisions
  function sanitizeState() {
    if (!Array.isArray(state.wrongIds)) state.wrongIds = [];
    if (!Array.isArray(state.pinnedReviewIds)) state.pinnedReviewIds = [];
    if (!state.deptBest || typeof state.deptBest !== 'object') state.deptBest = {};
    if (!state.deptStats || typeof state.deptStats !== 'object') state.deptStats = {};
    if (!state.cards || typeof state.cards !== 'object') state.cards = {};
    if (!state.gears || typeof state.gears !== 'object') state.gears = window.FujimiAvatar.getDefaultGearsOwned();
    state.gears.eq_coat_intern = state.gears.eq_coat_intern || 1;
    state.gears.eq_neck_steth = state.gears.eq_neck_steth || 1;
    state.gears.eq_hand_clip = state.gears.eq_hand_clip || 1;
    if (!state.equipped || typeof state.equipped !== 'object') state.equipped = window.FujimiAvatar.getDefaultEquipped();
    if (!state.avatarStyle || typeof state.avatarStyle !== 'object') state.avatarStyle = { ear: 'pink', face: 'smile' };
    if (!Array.isArray(state.history)) state.history = [];
    if (!Array.isArray(state.studyDays)) state.studyDays = [];
    if (!state.playCounts || typeof state.playCounts !== 'object') state.playCounts = {};
    if (!state.clinicBest || typeof state.clinicBest !== 'object') state.clinicBest = {};
    if (typeof state.kawaraBest !== 'number' || isNaN(state.kawaraBest) || state.kawaraBest < 0) state.kawaraBest = 0;
    state.kawaraAllClear = !!state.kawaraAllClear;
    if (typeof state.internClass !== 'string') state.internClass = '';
    if (typeof state.coins !== 'number' || isNaN(state.coins) || state.coins < 0) state.coins = 200;
    state.schemaVersion = 3;

    // Remove deleted question IDs from wrongIds so review counter always matches available questions
    const validQIds = {};
    (window.QUESTIONS || []).forEach(function (q) { validQIds[q.id] = true; });
    (window.EXCEL_CARDS || []).forEach(function (c) { validQIds[c.id] = true; });
    state.wrongIds = state.wrongIds.filter(function (id, idx, arr) {
      return !!validQIds[id] && arr.indexOf(id) === idx;
    });
    state.pinnedReviewIds = state.pinnedReviewIds.filter(function (id, idx, arr) {
      return !!validQIds[id] && state.wrongIds.indexOf(id) !== -1 && arr.indexOf(id) === idx;
    });

    // Validate partnerId & equipped gear IDs safely
    const validCardIds = {};
    (window.GACHA_CARDS || []).forEach(function (c) { validCardIds[c.id] = true; });
    if (state.partnerId && (!validCardIds[state.partnerId] || !state.cards[state.partnerId])) {
      state.partnerId = null;
    }
    const validGearIds = {};
    (window.DOCTOR_GEARS || []).forEach(function (g) { validGearIds[g.id] = true; });
    Object.keys(state.equipped).forEach(function (slot) {
      const gid = state.equipped[slot];
      if (gid && (!validGearIds[gid] || !state.gears[gid])) {
        state.equipped[slot] = null;
      }
    });
    // Cap owned item counts at 10 (MAX特別仕様)
    Object.keys(state.gears).forEach(function (gid) {
      if (state.gears[gid] > 10) state.gears[gid] = 10;
    });
    Object.keys(state.cards).forEach(function (cid) {
      if (state.cards[cid] > 10) state.cards[cid] = 10;
    });
  }

  function loadState() {
    let loaded = false;
    try {
      if (window.localStorage) {
        const candidates = [window.localStorage.getItem(STORAGE_KEY), window.localStorage.getItem(BACKUP_KEY)];
        for (let i = 0; i < candidates.length; i++) {
          if (!candidates[i]) continue;
          try {
            const parsed = JSON.parse(candidates[i]);
            if (parsed && typeof parsed === 'object') {
              Object.assign(state, parsed);
              loaded = true;
              break;
            }
          } catch (parseErr) {}
        }
      }
    } catch (e) {}
    sanitizeState();
    if (loaded) saveState();
    updateTopCoinDisplay();
  }

  function saveState() {
    updateTopCoinDisplay();
    state.lastSavedAt = new Date().toISOString();
    try {
      if (window.localStorage) {
        const serialized = JSON.stringify(state);
        window.localStorage.setItem(STORAGE_KEY, serialized);
        window.localStorage.setItem(BACKUP_KEY, serialized);
      }
    } catch (e) {}
  }

  // UTF-8 safe Save Transfer Code (FUJIMI1-...) for Safari <-> Chrome or iPad migration
  function encodeSaveCode() {
    // Keep transfer code compact by including up to 40 most recent history records
    const snapshot = Object.assign({}, state, {
      history: Array.isArray(state.history) ? state.history.slice(0, 40) : []
    });
    const json = JSON.stringify(snapshot);
    const utf8 = unescape(encodeURIComponent(json));
    return 'FUJIMI1-' + btoa(utf8);
  }

  function decodeSaveCode(code) {
    const trimmed = String(code || '').trim();
    if (!trimmed.startsWith('FUJIMI1-')) return null;
    const b64 = trimmed.slice(8).replace(/\s+/g, '');
    const utf8 = atob(b64);
    const json = decodeURIComponent(escape(utf8));
    const parsed = JSON.parse(json);
    if (!parsed || typeof parsed !== 'object' || typeof parsed.coins !== 'number') return null;
    return parsed;
  }

  function formatSavedTime(iso) {
    if (!iso) return '未保存';
    try {
      const d = new Date(iso);
      const pad = function (n) { return n < 10 ? '0' + n : String(n); };
      return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    } catch (e) {
      return '自動保存済';
    }
  }

  function addCoins(n) {
    state.coins = (state.coins || 0) + n;
    saveState();
  }

  function isInReview(qId) {
    return Array.isArray(state.wrongIds) && state.wrongIds.indexOf(qId) !== -1;
  }

  function isReviewPinned(qId) {
    return Array.isArray(state.pinnedReviewIds) && state.pinnedReviewIds.indexOf(qId) !== -1;
  }

  function addAndPinReview(qId) {
    if (!qId) return;
    if (!Array.isArray(state.wrongIds)) state.wrongIds = [];
    if (!Array.isArray(state.pinnedReviewIds)) state.pinnedReviewIds = [];
    if (state.wrongIds.indexOf(qId) === -1) state.wrongIds.push(qId);
    if (state.pinnedReviewIds.indexOf(qId) === -1) state.pinnedReviewIds.push(qId);
    saveState();
    if (window.playTone) window.playTone('tap');
  }

  function unpinReview(qId) {
    if (!qId || !Array.isArray(state.pinnedReviewIds)) return;
    state.pinnedReviewIds = state.pinnedReviewIds.filter(function (id) { return id !== qId; });
    saveState();
    if (window.playTone) window.playTone('tap');
  }

  function removeFromReview(qId) {
    if (!qId) return;
    if (Array.isArray(state.wrongIds)) {
      state.wrongIds = state.wrongIds.filter(function (id) { return id !== qId; });
    }
    if (Array.isArray(state.pinnedReviewIds)) {
      state.pinnedReviewIds = state.pinnedReviewIds.filter(function (id) { return id !== qId; });
    }
    saveState();
    if (window.playTone) window.playTone('ok');
  }

  function applyReviewOutcome(qId, isCorrect, canAutoAdd) {
    if (!qId) return { wasInReview: false, autoRemoved: false, keptByPin: false };
    if (!Array.isArray(state.wrongIds)) state.wrongIds = [];
    if (!Array.isArray(state.pinnedReviewIds)) state.pinnedReviewIds = [];
    const wasInReview = state.wrongIds.indexOf(qId) !== -1;
    const pinned = state.pinnedReviewIds.indexOf(qId) !== -1;
    let autoRemoved = false;
    let keptByPin = false;
    if (isCorrect) {
      if (pinned) {
        keptByPin = true;
      } else if (wasInReview) {
        state.wrongIds = state.wrongIds.filter(function (id) { return id !== qId; });
        autoRemoved = true;
      }
    } else if (canAutoAdd && !wasInReview) {
      state.wrongIds.push(qId);
    }
    return { wasInReview: wasInReview, autoRemoved: autoRemoved, keptByPin: keptByPin };
  }

  function recordDeptStat(deptId, isCorrect) {
    const d = Number(deptId) || 1;
    if (!state.deptStats[d]) state.deptStats[d] = { answered: 0, correct: 0 };
    state.deptStats[d].answered += 1;
    if (isCorrect) state.deptStats[d].correct += 1;
    markStudyToday();
  }

  function markStudyToday() {
    try {
      const now = new Date();
      const pad = function (n) { return n < 10 ? '0' + n : String(n); };
      const dayKey = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
      if (!Array.isArray(state.studyDays)) state.studyDays = [];
      if (state.studyDays.indexOf(dayKey) === -1) state.studyDays.push(dayKey);
    } catch (e) {}
  }

  function logActivity(entry) {
    if (!entry) return;
    markStudyToday();
    if (!Array.isArray(state.history)) state.history = [];
    if (!state.playCounts || typeof state.playCounts !== 'object') state.playCounts = {};
    const cat = entry.cat || 'other';
    state.playCounts[cat] = (state.playCounts[cat] || 0) + 1;
    state.history.unshift({
      at: new Date().toISOString(),
      cat: cat,
      title: entry.title || '実習',
      detail: entry.detail || '',
      rank: entry.rank || '',
      coins: entry.coins || 0
    });
    if (state.history.length > 100) state.history.length = 100;
    saveState();
  }

  function getSummaryStats() {
    const clearedDepts = window.DEPARTMENTS.filter(function (d) {
      return state.deptBest[d.id] && state.deptBest[d.id].rank !== 'C';
    }).length;
    const accuracy = state.totalAnswered > 0 ? Math.round((state.totalCorrect / state.totalAnswered) * 100) : 0;
    const collectedCards = Object.keys(state.cards || {}).length;
    const totalCards = (window.GACHA_CARDS || []).length;
    const collectedGears = Object.keys(state.gears || {}).length;
    const totalGears = (window.DOCTOR_GEARS || []).length;
    const clinicTotal = (window.FujimiClinic && window.FujimiClinic.CASES) ? window.FujimiClinic.CASES.length : 6;
    const clinicCleared = Object.keys(state.clinicBest || {}).length;
    const counts = state.playCounts || {};
    let countedSessions = 0;
    Object.keys(counts).forEach(function (k) { countedSessions += (Number(counts[k]) || 0); });
    const historyLen = Array.isArray(state.history) ? state.history.length : 0;
    let totalSessions = Math.max(countedSessions, historyLen);
    if (totalSessions === 0) {
      // Fallback minimum for players who played before history tracking was added
      totalSessions = Object.keys(state.deptBest || {}).length
        + (state.examBest ? 1 : 0)
        + (state.labBestScore > 0 ? 1 : 0)
        + (state.erBestScore > 0 ? 1 : 0)
        + (state.patrolBestScore > 0 ? 1 : 0)
        + clinicCleared;
    }
    const rawDays = Array.isArray(state.studyDays) ? state.studyDays.length : 0;
    const studyDaysCount = rawDays > 0 ? rawDays : ((state.totalAnswered > 0 || totalSessions > 0) ? 1 : 0);

    return {
      clearedDepts: clearedDepts,
      totalAnswered: state.totalAnswered || 0,
      totalCorrect: state.totalCorrect || 0,
      accuracy: accuracy,
      collectedCards: collectedCards,
      totalCards: totalCards,
      collectedGears: collectedGears,
      totalGears: totalGears,
      clinicCleared: clinicCleared,
      clinicTotal: clinicTotal,
      totalSessions: totalSessions,
      studyDaysCount: studyDaysCount,
      counts: counts
    };
  }

  function updateTopCoinDisplay() {
    const el = document.getElementById('topCoinVal');
    if (el) el.textContent = String(state.coins || 0);
  }

  function getPartnerCard() {
    if (!state.partnerId || !state.cards[state.partnerId]) return null;
    return window.GACHA_CARDS.find(function (c) { return c.id === state.partnerId; }) || null;
  }

  function isClinicUnlocked() {
    return !!(state.deptBest && state.deptBest[6] && state.deptBest[6].rank !== 'C');
  }

  function getInternTitle() {
    const clearedCount = window.DEPARTMENTS.filter(function (d) {
      return state.deptBest[d.id] && state.deptBest[d.id].rank !== 'C';
    }).length;
    const allS = window.DEPARTMENTS.every(function (d) {
      return state.deptBest[d.id] && state.deptBest[d.id].rank === 'S';
    });
    const examPassed = state.examBest && (state.examBest.score / state.examBest.total) >= 0.8;
    if (allS && examPassed) return '名誉免疫マスター';
    if (clearedCount >= 6 && examPassed) return '認定・免疫専門医';
    if (clearedCount >= 4) return '主任・臨床実習生';
    if (clearedCount >= 2) return '白衣の免疫実習生';
    return '新米・看護実習生';
  }

  function goLobby() {
    if (window.playTone) window.playTone('tap');
    if (window.FujimiBattle) window.FujimiBattle.cleanup();
    if (window.FujimiPatrol) window.FujimiPatrol.stop();
    if (window.FujimiClinic) window.FujimiClinic.cleanup();
    if (window.FujimiDojo && window.FujimiDojo.cleanup) window.FujimiDojo.cleanup();
    currentView = 'lobby';
    renderLobby();
    if (window.FujimiAudio) window.FujimiAudio.playSceneBgm('lobby');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderLobby() {
    updateTopCoinDisplay();
    const clearedDepts = window.DEPARTMENTS.filter(function (d) {
      return state.deptBest[d.id] && state.deptBest[d.id].rank !== 'C';
    }).length;
    const accuracy = state.totalAnswered > 0 ? Math.round((state.totalCorrect / state.totalAnswered) * 100) : 0;
    const reviewCount = state.wrongIds.length;
    const collectedCount = Object.keys(state.cards || {}).length;
    const gearCount = Object.keys(state.gears || {}).length;
    const partner = getPartnerCard();
    const excelCount = Array.isArray(window.EXCEL_CARDS) ? window.EXCEL_CARDS.length : 0;
    const totalPoolCount = window.QUESTIONS.length + excelCount;

    let greeting = 'ようこそ、富士見高校附属病院へ！案内役の「ふじじか先生」だよ。ボス病原体との臨床バトル、体験型・血液検査ラボ、巨大ボス襲来の血管パトロール、そして全' + excelCount + '問のカード道場で楽しく免疫マスターを目指そう！';
    let mood = 'normal';
    if (clearedDepts === 6) {
      greeting = '全6科の実習クリアおめでとう！総合臨床試験やER60秒サバイバル、細胞図鑑コンプリートにも挑戦してみよう！';
      mood = 'celebrate';
    } else if (reviewCount > 0) {
      greeting = '実習おつかれさま！「要再診カルテ」に ' + reviewCount + ' 問あるよ。ガチャで免疫細胞をパートナーに編成するとバトルが有利になるよ！';
      mood = 'happy';
    }

    const deptCardsHtml = window.DEPARTMENTS.map(function (d) {
      const best = state.deptBest[d.id];
      const count = window.QUESTIONS.filter(function (q) { return q.dept === d.id; }).length;
      const boss = window.BOSS_PROFILES[d.id];
      const rankHtml = best
        ? '<span class="rank-badge rank-' + best.rank + '">' + best.rank + '</span>'
        : '<span class="rank-badge rank-none">未実習</span>';
      const scoreText = best ? ('最高 ' + best.score + ' / ' + best.total + ' 問') : ('全 ' + count + ' 問');

      return '<button class="dept-card" onclick="FujimiApp.enterDept(' + d.id + ')">'
        + '<div class="dept-top">'
        + '<div class="dept-boss-thumb" style="background:' + d.bg + ';">' + window.FujimiArt.getBossHTML(d.id, 58) + '</div>'
        + '<div class="dept-meta">'
        + '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:3px;">'
        + '<span class="dept-no" style="background:' + d.bg + ';color:' + d.color + ';">' + esc(d.no) + '</span>'
        + '<span class="dept-organ-mini">' + window.FujimiArt.getOrganSVG(d.organ, 18) + '</span>'
        + '</div>'
        + '<h3 class="dept-name">' + esc(d.name) + '</h3>'
        + '<div class="dept-sub">' + esc(d.subtitle) + '</div>'
        + '</div>'
        + rankHtml
        + '</div>'
        + '<p class="dept-desc">' + esc(d.desc) + '</p>'
        + '<div class="dept-footer">'
        + '<span>👾 VS ' + esc(boss.name) + ' ／ ' + scoreText + '</span>'
        + '<span style="color:' + d.color + ';">出動する →</span>'
        + '</div>'
        + '</button>';
    }).join('');

    const examBestText = state.examBest
      ? ('最高記録：' + state.examBest.score + ' / ' + state.examBest.total + ' 問（ランク ' + state.examBest.rank + '）')
      : '全6科からランダム15問！最終ボス「スーパー病原体 X」に挑め！';

    const partnerIsMaster = !!(partner && window.FujimiAvatar && window.FujimiAvatar.isMasterCard(partner.id));
    const partnerBannerHtml = partner
      ? '<div class="partner-lobby-pill' + (partnerIsMaster ? ' is-master-pill' : '') + '" onclick="FujimiGacha.open(\'partner\')">'
        + '<span class="partner-mini-art">' + window.FujimiArt.getCardArtHTML(partner, 34) + '</span>'
        + '<div><div style="font-size:11px;font-weight:900;color:var(--mint-dark);">' + (partnerIsMaster ? '👑 特別仕様パートナー' : '🤝 同行パートナー') + '</div>'
        + '<div style="font-size:12.5px;font-weight:900;color:var(--ink);">' + esc(partnerIsMaster ? ('✨ ' + partner.name + '【極】') : partner.name) + '（' + esc(partner.skillName) + '）</div></div>'
        + '</div>'
      : '<button class="partner-lobby-pill empty" onclick="FujimiGacha.open(\'partner\')">✨ ガチャで免疫細胞パートナーを編成しよう！ →</button>';

    const app = document.getElementById('app');
    app.innerHTML = ''
      + '<section class="hero-card hero-atrium pop-in">'
      + '<div class="hero-scrim"></div>'
      + '<div class="hero-grid">'
      + '<div>'
      + '<div class="hero-tag">🏥 生物基礎 免疫臨床RPG ／ 全' + totalPoolCount + '問収録・体験ラボ＆ボス戦</div>'
      + '<h1 class="hero-title">富士見高校附属病院<br>臨床・看護実習 〜免疫マスターへの道〜</h1>'
      + '<p class="hero-sub">陽だまりの病院ロビーから出動！病原体バトル・体験型血液ラボ・血管パトロール・細胞図鑑で免疫を完全制覇しよう！</p>'
      + '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">'
      + '<button id="lobbyBgmPill" class="bgm-pill" onclick="toggleBgm(event)">▶ タップしてBGMを再生 ♪</button>'
      + '<button class="bgm-pill op-replay-pill" onclick="openOpeningMovie(true)" title="オープニングムービー（20秒）を再生">🎬 OPムービー</button>'
      + partnerBannerHtml
      + '</div>'
      + '<div class="speech-bubble">'
      + '<div class="speech-speaker">🩺 ふじじか先生</div>'
      + '<div>' + esc(greeting) + '</div>'
      + '</div>'
      + '</div>'
      + '<div class="mascot-stage hero-duo-stage">'
      + '<button class="my-avatar-btn" onclick="FujimiAvatar.openWardrobe()" title="クリックしてアバターをきせかえる">'
      + '<div class="avatar-medallion avatar-medallion-sm">' + window.FujimiAvatar.render(108) + '</div>'
      + '<div class="mascot-nameplate my-nameplate">🧑‍⚕️ あなた（装備 ' + gearCount + '/' + window.DOCTOR_GEARS.length + '）</div>'
      + '</button>'
      + '<div style="display:flex;flex-direction:column;align-items:center;">'
      + '<div class="mascot-medallion mascot-float">' + window.FujimiArt.getFujijikaHTML(mood, 122) + '</div>'
      + '<div class="mascot-nameplate">ふじじか先生</div>'
      + '</div>'
      + '</div>'
      + '</div>'
      + '</section>'

      + '<section class="stats-row">'
      + '<div class="stat-box"><div class="stat-label">実習生ランク</div><div class="stat-val" style="font-size:14px;">' + esc(getInternTitle()) + '</div></div>'
      + '<div class="stat-box"><div class="stat-label">クリア診療科</div><div class="stat-val">' + clearedDepts + ' / 6 科</div></div>'
      + '<div class="stat-box clickable-stat stat-log-box" onclick="openPlayLog(\'all\')"><div class="stat-label">📋 実習記録（累計正解）</div><div class="stat-val" style="color:var(--mint-dark);">' + state.totalCorrect + ' 問 <span style="font-size:11.5px;color:var(--ink-soft);">(' + accuracy + '%) →</span></div></div>'
      + '<div class="stat-box clickable-stat" onclick="FujimiDojo.openAnalytics()"><div class="stat-label">📊 習熟度カルテ</div><div class="stat-val" style="color:var(--coral-dark);font-size:14px;">レーダーを見る →</div></div>'
      + '</section>'

      + '<div class="section-head">'
      + '<h2 class="section-title">🎮 わくわく臨床アクション ＆ 体験型ラボ</h2>'
      + '</div>'
      + '<section class="game-arcade-grid arcade-4col">'
      + '<div class="arcade-card arcade-patrol">'
      + '<div>'
      + '<span class="arcade-badge" style="color:var(--sky-dark);">🕹 縦長STG＆絶対ラスボスΩ</span>'
      + '<h3>🦠 血管パトロール防衛戦</h3>'
      + '<p>超耐久中ボス<strong>「耐性要塞菌」「変異ハイドラ」</strong>を突破し、絶対倒せない<strong>ラスボスΩ (HP ∞)</strong>へ限界ダメージを刻め！<br><strong>自己ベスト：' + (state.patrolBestScore || 0) + ' pt</strong></p>'
      + '</div>'
      + '<button class="btn btn-sky" onclick="FujimiApp.enterPatrol()">パトロール出動！</button>'
      + '</div>'

      + '<div class="arcade-card arcade-lab">'
      + '<div>'
      + '<span class="arcade-badge" style="color:var(--rose-dark);">🔬 NEW 体験シミュ</span>'
      + '<h3>🩸 血液型＆緊急輸血ラボ</h3>'
      + '<p>スポイトで抗A・抗B血清を実際に滴下して凝集を観察！続けて安全な輸血バッグを選ぼう（全5患者）<br><strong>最高：' + (state.labBestScore || 0) + ' / 10</strong></p>'
      + '</div>'
      + '<button class="btn btn-rose" onclick="FujimiApp.enterLab()">検査室へ入る！</button>'
      + '</div>'

      + '<div class="arcade-card arcade-er">'
      + '<div>'
      + '<span class="arcade-badge" style="color:var(--coral-dark);">⏱ タイムアタック</span>'
      + '<h3>🚑 救急外来 ER 60秒</h3>'
      + '<p>正解で＋3秒＆コンボ倍率UP！素早いトリアージでハイスコアを狙おう！<br><strong>最高：' + (state.erBestScore || 0) + ' pt（' + (state.erBestCombo || 0) + 'コンボ）</strong></p>'
      + '</div>'
      + '<div style="display:flex;gap:6px;">'
      + '<button class="btn btn-coral btn-sm" style="flex:1;" onclick="FujimiApp.enterER(false)">標準ER</button>'
      + '<button class="btn btn-amber btn-sm" style="flex:1;" onclick="FujimiApp.enterER(true)">Master ER</button>'
      + '</div>'
      + '</div>'

      + '<div class="arcade-card arcade-dojo">'
      + '<div>'
      + '<span class="arcade-badge" style="color:var(--mint-dark);">📚 全' + excelCount + '問 ＋ 🥋瓦割り</span>'
      + '<h3>🃏 免疫カード道場</h3>'
      + '<p>基礎4択・○×・記述に加え、全範囲ランダム連続コンボ<strong>「🥋 瓦割り」</strong>で段位・称号を目指せ！'
      + (function () {
        if (!window.FujimiDojo || !window.FujimiDojo.getKawaraRank) return '';
        const kr = window.FujimiDojo.getKawaraRank(state.kawaraBest || 0, !!state.kawaraAllClear);
        return '<br><strong>🥋 瓦割り最高：' + (state.kawaraBest || 0) + '枚（' + esc(kr.label) + '）</strong>';
      })()
      + '</p>'
      + '</div>'
      + '<div style="display:flex;gap:6px;">'
      + '<button class="btn btn-mint btn-sm" style="flex:1;" onclick="FujimiDojo.openMenu()">道場メニュー</button>'
      + '<button class="btn btn-amber btn-sm" style="flex:1;" onclick="FujimiDojo.start(\'kawara\')">🥋 瓦割り</button>'
      + '</div>'
      + '</div>'
      + '</section>'

      + '<div class="section-head">'
      + '<h2 class="section-title">⚔️ 診療科ボスバトル実習（全6科・緊急蘇生＆パートナー対応）</h2>'
      + '</div>'
      + '<section class="dept-grid">' + deptCardsHtml + '</section>'

      + '<div class="section-head">'
      + '<h2 class="section-title">🏥 第6科修了者限定・特別臨床シミュレーション</h2>'
      + '</div>'
      + (isClinicUnlocked()
        ? '<section class="clinic-feature-banner">'
          + '<div style="position:relative;z-index:2;">'
          + '<span class="clinic-feature-badge">🔓 OPEN!! リアルタイム心電図モニター ＆ 電子カルテ体験</span>'
          + '<h3>🩺 ふじじか先生と行く！本番臨床実習！（全' + getSummaryStats().clinicTotal + '症例）</h3>'
          + '<p>第6科の学びを修了した実習生だけが挑める特別診察室！アナフィラキシー・マムシ咬傷・1型糖尿病・ツベルクリン鑑別・HIV日和見感染・腎移植拒絶反応など<strong>実在の患者さん</strong>を、<strong>①問診 → ②臨床検査 → ③鑑別診断 → ④緊急治療</strong>で救おう！</p>'
          + '</div>'
          + '<div class="clinic-feature-side">'
          + '<span class="clinic-ecg-mini-pill">♥ ECG LIVE ／ クリア ' + getSummaryStats().clinicCleared + ' / ' + getSummaryStats().clinicTotal + ' 症例</span>'
          + '<button class="btn btn-coral btn-lg" onclick="FujimiApp.enterClinic()">🩺 実習に参加する →</button>'
          + '</div>'
          + '</section>'
        : '<section class="clinic-feature-banner is-locked">'
          + '<div style="position:relative;z-index:2;">'
          + '<span class="clinic-feature-badge locked-badge">🔒 第6科の学びを修了するとオープン！</span>'
          + '<h3>🔒 ふじじか先生と行く！本番臨床実習！（全' + getSummaryStats().clinicTotal + '症例）</h3>'
          + '<p>上の<strong>第6科：輸血・血液型検査室</strong>を<strong>ランクB以上でクリア（修了）</strong>すると解放される本格シミュレーション！リアルタイム心電図モニターと電子カルテで実在の患者さんを診断・治療しよう！</p>'
          + '</div>'
          + '<div class="clinic-feature-side">'
          + '<span class="clinic-ecg-mini-pill locked-pill">🔒 条件：第6科クリア（現在：' + (state.deptBest[6] ? ('ランク ' + state.deptBest[6].rank) : '未実習') + '）</span>'
          + '<button class="btn btn-cream" disabled>🔒 実習に参加する</button>'
          + '</div>'
          + '</section>')

      + '<div class="section-head">'
      + '<h2 class="section-title">🩺 総合トレーニング ＆ コレクション</h2>'
      + '</div>'
      + '<section class="special-grid">'
      + '<div class="special-card">'
      + '<div><h3>🩹 要再診カルテ（弱点復習）</h3><p>' + (reviewCount > 0
        ? ('登録中の ' + reviewCount + ' 問' + (state.pinnedReviewIds && state.pinnedReviewIds.length > 0 ? ('（うち🔒固定 ' + state.pinnedReviewIds.length + '問）') : '') + 'を集中的に再診します。正解で完治（🔒固定した問題は正解してもそのまま残せます）！')
        : '現在、要再診の問題はありません。気になる問題は正解後でもカルテに追加できます！') + '</p></div>'
      + '<button class="btn btn-coral" onclick="FujimiApp.enterReview()" ' + (reviewCount === 0 ? 'disabled' : '') + '>再診をはじめる（' + reviewCount + '問）</button>'
      + '</div>'
      + '<div class="special-card">'
      + '<div><h3>🎓 総合臨床試験（最終ボス戦）</h3><p>' + esc(examBestText) + '</p></div>'
      + '<button class="btn btn-amber" onclick="FujimiApp.enterExam()">総合試験に挑戦する</button>'
      + '</div>'
      + '<div class="special-card">'
      + '<div><h3>📋 実習記録・修了証・引き継ぎ</h3><p>記録：<strong>' + getSummaryStats().totalSessions + '回（' + getSummaryStats().studyDaysCount + '日）</strong> ／ 図鑑：<strong>' + collectedCount + '/' + window.GACHA_CARDS.length + '</strong> ／ 保存：<strong>' + esc(formatSavedTime(state.lastSavedAt)) + '</strong></p></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;">'
      + '<button class="btn btn-coral btn-sm" style="flex:1;" onclick="openPlayLog(\'all\')">📋 実習記録</button>'
      + '<button class="btn btn-mint btn-sm" style="flex:1;" onclick="openCertificate()">📜 修了証</button>'
      + '<button class="btn btn-sky btn-sm" style="flex:1;" onclick="openSaveManager()">💾 引き継ぎ</button>'
      + '<button class="btn btn-cream btn-sm" onclick="confirmResetProgress()">初期化</button>'
      + '</div>'
      + '</div>'
      + '</section>';

    if (window.FujimiAudio) window.FujimiAudio.updateAudioUI();
  }

  // Entry Wrappers
  function stopOtherModes() {
    if (window.FujimiBattle) window.FujimiBattle.cleanup();
    if (window.FujimiPatrol) window.FujimiPatrol.stop();
    if (window.FujimiClinic) window.FujimiClinic.cleanup();
    if (window.FujimiDojo && window.FujimiDojo.cleanup) window.FujimiDojo.cleanup();
  }
  function enterDept(id) { stopOtherModes(); currentView = 'battle'; window.FujimiBattle.startDepartment(id); }
  function enterReview() { stopOtherModes(); currentView = 'battle'; window.FujimiBattle.startReview(); }
  function enterExam() { stopOtherModes(); currentView = 'battle'; window.FujimiBattle.startExam(); }
  function enterER(master) { stopOtherModes(); currentView = 'battle'; window.FujimiBattle.startERSurvival(!!master); }
  function enterPatrol() { stopOtherModes(); currentView = 'patrol'; window.FujimiPatrol.start(); }
  function enterLab() { stopOtherModes(); currentView = 'lab'; window.FujimiLabs.startStandaloneLab(); }
  function enterClinic() {
    if (!isClinicUnlocked()) {
      if (window.playTone) window.playTone('ng');
      return;
    }
    stopOtherModes();
    currentView = 'clinic';
    window.FujimiClinic.openMenu();
  }

  // Pocket Handbook Modal
  function openHandbook(pageId) {
    if (window.playTone) window.playTone('tap');
    const modal = document.getElementById('handbookModal');
    if (modal) modal.classList.add('open');
    renderHandbookTab(pageId || 1);
  }

  function closeHandbook() {
    const modal = document.getElementById('handbookModal');
    if (modal) modal.classList.remove('open');
  }

  function renderHandbookTab(pageId) {
    const tabsEl = document.getElementById('hbTabs');
    const contentEl = document.getElementById('hbContent');
    if (!tabsEl || !contentEl) return;

    tabsEl.innerHTML = window.HANDBOOK_PAGES.map(function (p) {
      return '<button class="hb-tab ' + (p.id === pageId ? 'active' : '') + '" onclick="renderHandbookTab(' + p.id + ')">'
        + esc(p.label) + '</button>';
    }).join('');

    const page = window.HANDBOOK_PAGES.find(function (p) { return p.id === pageId; }) || window.HANDBOOK_PAGES[0];
    contentEl.innerHTML = '<h3 style="margin:0 0 8px;font-size:16px;color:var(--ink);">' + esc(page.title) + '</h3>' + page.html;

    const abSlot = document.getElementById('hbAntibodySlot');
    if (abSlot && window.FujimiLabs) {
      abSlot.innerHTML = window.FujimiLabs.renderAntibodyStructSVG();
    }
  }

  const LOG_CAT_META = {
    dept: { label: '診療科', cls: 'cat-dept' },
    exam: { label: '総合試験', cls: 'cat-exam' },
    review: { label: '要再診', cls: 'cat-review' },
    clinic: { label: '臨床症例', cls: 'cat-clinic' },
    dojo: { label: 'カード道場', cls: 'cat-dojo' },
    lab: { label: '血液ラボ', cls: 'cat-lab' },
    er: { label: 'ER 60秒', cls: 'cat-er' },
    patrol: { label: 'パトロール', cls: 'cat-patrol' },
    other: { label: '実習', cls: 'cat-dept' }
  };

  function getDeptShortName(d) {
    const parts = String(d.name || '').split('：');
    return parts.length > 1 ? parts[1] : d.name;
  }

  // Play History Log Modal
  function openPlayLog(filterCat) {
    if (window.playTone) window.playTone('tap');
    const activeFilter = filterCat || 'all';
    const summary = getSummaryStats();
    const counts = summary.counts;
    const allLogs = Array.isArray(state.history) ? state.history : [];

    const filteredLogs = allLogs.filter(function (item) {
      if (activeFilter === 'all') return true;
      if (activeFilter === 'clinical') return item.cat === 'dept' || item.cat === 'exam' || item.cat === 'review' || item.cat === 'clinic';
      if (activeFilter === 'dojo') return item.cat === 'dojo';
      if (activeFilter === 'action') return item.cat === 'lab' || item.cat === 'er' || item.cat === 'patrol';
      return true;
    });

    const deptTilesHtml = window.DEPARTMENTS.map(function (d) {
      const best = state.deptBest[d.id];
      const st = state.deptStats[d.id];
      const stAcc = st && st.answered > 0 ? Math.round((st.correct / st.answered) * 100) + '%' : '-';
      const rankHtml = best
        ? '<span class="rank-badge rank-' + best.rank + ' log-rank-mini">' + best.rank + '</span>'
        : '<span class="rank-badge rank-none log-rank-mini">未</span>';
      const scoreStr = best ? (best.score + '/' + best.total) : '未実習';
      return '<div class="log-dept-card">'
        + '<div class="log-dept-top">'
        + '<span class="log-dept-no" style="background:' + d.bg + ';color:' + d.color + ';">No.' + d.id + '</span>'
        + rankHtml
        + '</div>'
        + '<div class="log-dept-name">' + esc(getDeptShortName(d)) + '</div>'
        + '<div class="log-dept-meta">最高 ' + esc(scoreStr) + ' ／ 正答率 ' + stAcc + '</div>'
        + '</div>';
    }).join('');

    const examBestStr = state.examBest
      ? (state.examBest.score + '/' + state.examBest.total + ' (' + state.examBest.rank + ')')
      : '未受験';

    const kawaraLogRank = (window.FujimiDojo && window.FujimiDojo.getKawaraRank)
      ? window.FujimiDojo.getKawaraRank(state.kawaraBest || 0, !!state.kawaraAllClear)
      : { label: '未認定' };
    const modeBadgesHtml = ''
      + '<div class="log-mode-strip">'
      + '<span class="log-mode-pill">🥋 瓦割り：<strong>' + (state.kawaraBest || 0) + '枚（' + esc(kawaraLogRank.label) + '）</strong></span>'
      + '<span class="log-mode-pill">🩺 臨床症例：<strong>クリア ' + summary.clinicCleared + '/' + summary.clinicTotal + '</strong></span>'
      + '<span class="log-mode-pill">🎓 総合試験：<strong>' + esc(examBestStr) + '</strong></span>'
      + '<span class="log-mode-pill">🩸 血液ラボ：<strong>最高 ' + (state.labBestScore || 0) + '/10</strong>' + (counts.lab ? ' (' + counts.lab + '回)' : '') + '</span>'
      + '<span class="log-mode-pill">🚑 ER60秒：<strong>最高 ' + (state.erBestScore || 0) + 'pt</strong>' + (state.erBestCombo ? '・' + state.erBestCombo + '連' : '') + '</span>'
      + '<span class="log-mode-pill">🦠 パトロール：<strong>最高 ' + (state.patrolBestScore || 0) + 'pt</strong>' + (counts.patrol ? ' (' + counts.patrol + '回)' : '') + '</span>'
      + '<span class="log-mode-pill">🃏 カード道場：<strong>' + (counts.dojo || 0) + '回</strong></span>'
      + '</div>';

    const tabs = [
      { id: 'all', label: 'すべて (' + allLogs.length + ')' },
      { id: 'clinical', label: '診療科・試験' },
      { id: 'dojo', label: 'カード道場' },
      { id: 'action', label: 'アクション・ラボ' }
    ];
    const tabsHtml = tabs.map(function (t) {
      return '<button class="hb-tab ' + (activeFilter === t.id ? 'active' : '') + '" onclick="openPlayLog(\'' + t.id + '\')">'
        + esc(t.label) + '</button>';
    }).join('');

    let listHtml = '';
    if (filteredLogs.length === 0) {
      listHtml = '<div class="log-empty">'
        + (allLogs.length === 0
          ? '📝 まだプレイ履歴がありません。<br>各診療科バトル・カード道場・血液ラボ・ER60秒・血管パトロールを完了すると、ここに日時つきで自動記録され、修了証にも反映されます！'
          : 'このカテゴリの履歴はまだありません。ほかのタブを選ぶか、対応モードに挑戦してみよう！')
        + '</div>';
    } else {
      listHtml = '<div class="log-list">' + filteredLogs.map(function (item) {
        const meta = LOG_CAT_META[item.cat] || LOG_CAT_META.other;
        const rankHtml = item.rank
          ? '<span class="rank-badge rank-' + esc(item.rank) + ' log-rank-mini">' + esc(item.rank) + '</span>'
          : '';
        const coinHtml = item.coins > 0
          ? '<span class="log-coin">+' + item.coins + ' IP</span>'
          : '';
        return '<div class="log-row">'
          + '<div class="log-row-main">'
          + '<div class="log-row-head">'
          + '<span class="log-cat-badge ' + meta.cls + '">' + esc(meta.label) + '</span>'
          + '<span class="log-row-title">' + esc(item.title) + '</span>'
          + '</div>'
          + '<div class="log-row-detail">' + esc(item.detail) + '</div>'
          + '</div>'
          + '<div class="log-row-side">'
          + '<div class="log-row-badges">' + rankHtml + coinHtml + '</div>'
          + '<div class="log-row-time">' + esc(formatSavedTime(item.at)) + '</div>'
          + '</div>'
          + '</div>';
      }).join('') + '</div>';
    }

    const body = document.getElementById('customModalBody');
    body.innerHTML = ''
      + '<div class="modal-header">'
      + '<h2 class="modal-title">📋 実習記録（プレイ履歴）</h2>'
      + '<button class="btn btn-cream btn-sm" onclick="closeCustomModal()">✕ とじる</button>'
      + '</div>'
      + '<div class="log-summary-grid">'
      + '<div class="log-sum-card"><div class="log-sum-label">🗓 実習日数</div><div class="log-sum-val">' + summary.studyDaysCount + ' 日</div><div class="log-sum-sub">最終保存 ' + esc(formatSavedTime(state.lastSavedAt)) + '</div></div>'
      + '<div class="log-sum-card"><div class="log-sum-label">🏥 実習回数</div><div class="log-sum-val">' + summary.totalSessions + ' 回</div><div class="log-sum-sub">クリア ' + summary.clearedDepts + ' / 6 科</div></div>'
      + '<div class="log-sum-card"><div class="log-sum-label">✅ 累計正解</div><div class="log-sum-val">' + summary.totalCorrect + ' <span style="font-size:12px;">/ ' + summary.totalAnswered + '問</span></div><div class="log-sum-sub">正答率 ' + summary.accuracy + '%</div></div>'
      + '<div class="log-sum-card"><div class="log-sum-label">🎒 コレクション</div><div class="log-sum-val" style="font-size:15px;">細胞 ' + summary.collectedCards + '/' + summary.totalCards + '</div><div class="log-sum-sub">装備 ' + summary.collectedGears + '/' + summary.totalGears + ' 種</div></div>'
      + '</div>'
      + '<div class="log-section-title">🏥 6診療科 ＆ 実践モードの到達記録</div>'
      + '<div class="log-dept-grid">' + deptTilesHtml + '</div>'
      + modeBadgesHtml
      + '<div class="log-section-title" style="margin-top:14px;">🕒 プレイ履歴タイムライン（最新100件を自動保存）</div>'
      + '<div class="hb-tabs" style="margin-bottom:10px;">' + tabsHtml + '</div>'
      + listHtml
      + '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:16px;">'
      + '<button class="btn btn-cream btn-sm" onclick="event.stopPropagation();FujimiDojo.openAnalytics()">📊 習熟度レーダーを見る</button>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;">'
      + '<button class="btn btn-mint" onclick="event.stopPropagation();openCertificate()">📜 この記録で修了証を発行</button>'
      + '<button class="btn btn-cream" onclick="closeCustomModal()">とじる</button>'
      + '</div>'
      + '</div>';
    body.scrollTop = 0;
    document.getElementById('customModal').classList.add('open');
    clearCertPrintMount();
  }

  // Certificate & Reset Modals
  function openCertificate() {
    if (window.playTone) window.playTone('tap');
    const summary = getSummaryStats();
    const counts = summary.counts;
    const examText = state.examBest
      ? (state.examBest.score + ' / ' + state.examBest.total + ' 問（' + state.examBest.rank + '）')
      : '未受験';
    const today = new Date();
    const dateStr = today.getFullYear() + '年' + (today.getMonth() + 1) + '月' + today.getDate() + '日';

    const kawaraBest = state.kawaraBest || 0;
    const kawaraRank = (window.FujimiDojo && window.FujimiDojo.getKawaraRank)
      ? window.FujimiDojo.getKawaraRank(kawaraBest, !!state.kawaraAllClear)
      : { label: '未認定', tier: 'none', emoji: '🌱', color: '#6b5b4c', bg: '#f5efe6', border: '#d9c8b4' };
    const kawaraBadgeHtml = (window.FujimiDojo && window.FujimiDojo.getKawaraRankBadgeHTML)
      ? window.FujimiDojo.getKawaraRankBadgeHTML(kawaraRank, true)
      : ('<strong>' + esc(kawaraRank.label) + '</strong>');
    const kawaraTotal = (window.FujimiDojo && window.FujimiDojo.getKawaraPoolSize)
      ? window.FujimiDojo.getKawaraPoolSize()
      : 303;

    const certDeptsHtml = window.DEPARTMENTS.map(function (d) {
      const best = state.deptBest[d.id];
      const rankHtml = best
        ? '<span class="rank-badge rank-' + best.rank + ' cert-rank-mini">' + best.rank + '</span>'
        : '<span class="rank-badge rank-none cert-rank-mini">未</span>';
      const scoreText = best ? (best.score + '/' + best.total) : '―';
      return '<div class="cert-dept-item">'
        + '<div class="cert-dept-head"><span class="cert-dept-no">No.' + d.id + '</span>' + rankHtml + '</div>'
        + '<div class="cert-dept-name">' + esc(getDeptShortName(d)) + '</div>'
        + '<div class="cert-dept-score">最高 ' + esc(scoreText) + '</div>'
        + '</div>';
    }).join('');

    const recentLogs = (Array.isArray(state.history) ? state.history : []).slice(0, 4);
    const recentHtml = recentLogs.length > 0
      ? '<div class="cert-recent-box">'
        + '<div class="cert-subhead">🕒 最近の実習ハイライト（直近' + recentLogs.length + '件）</div>'
        + '<div class="cert-recent-list">'
        + recentLogs.map(function (item) {
            const meta = LOG_CAT_META[item.cat] || LOG_CAT_META.other;
            return '<div class="cert-recent-row">'
              + '<span class="cert-recent-time">' + esc(formatSavedTime(item.at)) + '</span>'
              + '<span class="log-cat-badge ' + meta.cls + ' cert-cat-mini">' + esc(meta.label) + '</span>'
              + '<span class="cert-recent-title">' + esc(item.title) + '</span>'
              + '<span class="cert-recent-detail">' + esc(item.detail) + (item.rank ? ' [' + esc(item.rank) + ']' : '') + '</span>'
              + '</div>';
          }).join('')
        + '</div></div>'
      : '<div class="cert-recent-box cert-recent-empty">※ 各モードを完了すると、直近の実習履歴が自動的にここへ記載されます。</div>';

    const body = document.getElementById('customModalBody');
    body.innerHTML = ''
      + '<div class="modal-header">'
      + '<h2 class="modal-title">📜 免疫臨床実習 修了証（実習記録概要つき）</h2>'
      + '<button class="btn btn-cream btn-sm" onclick="closeCustomModal()">✕ とじる</button>'
      + '</div>'
      + '<div class="cert-inputs-row">'
      + '<div class="cert-input-group">'
      + '<label for="internClassInput" style="font-size:12.5px;font-weight:900;color:var(--oak-dark);">クラス・番号（任意）：</label>'
      + '<input id="internClassInput" class="text-input text-input-sm" type="text" maxlength="16" placeholder="例：1年2組 15番" value="' + esc(state.internClass || '') + '" oninput="updateInternClass(this.value)"/>'
      + '</div>'
      + '<div class="cert-input-group">'
      + '<label for="internNameInput" style="font-size:12.5px;font-weight:900;color:var(--oak-dark);">実習生のおなまえ：</label>'
      + '<input id="internNameInput" class="text-input text-input-sm" type="text" maxlength="20" placeholder="例：富士見 太郎" value="' + esc(state.internName || '') + '" oninput="updateInternName(this.value)"/>'
      + '</div>'
      + '</div>'
      + '<div class="cert-frame" id="certPrintArea">'
      + '<span class="cert-corner tl" aria-hidden="true"></span><span class="cert-corner tr" aria-hidden="true"></span>'
      + '<span class="cert-corner bl" aria-hidden="true"></span><span class="cert-corner br" aria-hidden="true"></span>'
      + '<div class="cert-header-block">'
      + '<div class="cert-hosp-label">富士見高校附属病院 臨床・看護実習</div>'
      + '<h3 class="cert-main-title">免 疫 実 習 修 了 証</h3>'
      + '<div id="certClassPreview" data-cert-field="class" class="cert-class-line">' + esc(state.internClass || '') + '</div>'
      + '<div class="cert-name-line" id="certNamePreview" data-cert-field="name">'
      + esc(state.internName || '（おなまえを入力）') + ' 殿'
      + '</div>'
      + '<p class="cert-lead">'
      + 'あなたは高校生物基礎「免疫」（第1科〜第6科）の臨床実習に取り組み、<br class="cert-br-print">生体防御・自然免疫・適応免疫・免疫記憶・免疫医療・血液型の知識を修得したことをここに証します。'
      + '</p>'
      + '</div>'

      + '<div class="cert-record-panel">'
      + '<div class="cert-subhead">📋 実習記録サマリー</div>'
      + '<div class="cert-stats-grid">'
      + '<div class="cert-stat-cell"><span class="cert-stat-k">実習生称号</span><strong class="cert-stat-v">' + esc(getInternTitle()) + '</strong></div>'
      + '<div class="cert-stat-cell"><span class="cert-stat-k">実習日数 / 回数</span><strong class="cert-stat-v">' + summary.studyDaysCount + '日 / ' + summary.totalSessions + '回</strong></div>'
      + '<div class="cert-stat-cell"><span class="cert-stat-k">累計正解（正答率）</span><strong class="cert-stat-v">' + summary.totalCorrect + '/' + summary.totalAnswered + '問 (' + summary.accuracy + '%)</strong></div>'
      + '<div class="cert-stat-cell"><span class="cert-stat-k">総合臨床試験</span><strong class="cert-stat-v">' + esc(examText) + '</strong></div>'
      + '</div>'

      + '<div class="cert-subhead" style="margin-top:8px;">🏥 6診療科（クリア ' + summary.clearedDepts + ' / 6 科）</div>'
      + '<div class="cert-dept-grid">' + certDeptsHtml + '</div>'

      + '<div class="cert-activity-strip">'
      + '<span>🩺 臨床症例：<strong>' + summary.clinicCleared + '/' + summary.clinicTotal + '</strong></span>'
      + '<span>🩸 血液ラボ：<strong>' + (state.labBestScore || 0) + '/10</strong></span>'
      + '<span>🚑 ER60秒：<strong>' + (state.erBestScore || 0) + 'pt</strong></span>'
      + '<span>🦠 パトロール：<strong>' + (state.patrolBestScore || 0) + 'pt</strong></span>'
      + '<span>🃏 道場：<strong>' + (counts.dojo || 0) + '回</strong></span>'
      + '<span>🎒 図鑑・装備：<strong>' + summary.collectedCards + '/' + summary.totalCards + '・' + summary.collectedGears + '/' + summary.totalGears + '</strong></span>'
      + '</div>'
      + '<div class="cert-kawara-banner">'
      + '<span>🥋 免疫カード道場・瓦割り認定称号：</span>'
      + kawaraBadgeHtml
      + '<span class="cert-kawara-sub">（最高連続 ' + kawaraBest + ' / ' + kawaraTotal + ' 枚）</span>'
      + '</div>'
      + recentHtml
      + '</div>'

      + '<div class="cert-footer-sign">'
      + '<div class="avatar-medallion avatar-medallion-sm">' + window.FujimiAvatar.render(78, { moodOverride: 'sparkle' }) + '</div>'
      + window.FujimiArt.getFujijikaHTML('celebrate', 78)
      + '<div class="cert-sign-text">'
      + '<div class="cert-sign-date">発行日：' + dateStr + '</div>'
      + '<div class="cert-sign-org">富士見高校附属病院 指導医</div>'
      + '<div class="cert-sign-name">ふじじか先生</div>'
      + '</div>'
      + '<div class="cert-stamp"><span>ふじじか</span><span>先生印</span></div>'
      + '</div>'
      + '</div>'
      + '<div class="cert-print-tip">💡 A4縦・1枚に収まる専用レイアウトで出力されます（印刷画面で「背景のグラフィック」をONにすると枠やバッジの色も鮮やかに保存されます）。</div>'
      + '<div class="cert-actions-row">'
      + '<button class="btn btn-cream btn-sm" onclick="event.stopPropagation();openPlayLog(\'all\')">📋 詳しい実習記録を見る</button>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;">'
      + '<button class="btn btn-sky" onclick="printCertificate()">🖨 印刷 ／ PDF保存（A4・1枚）</button>'
      + '<button class="btn btn-cream" onclick="closeCustomModal()">とじる</button>'
      + '</div>'
      + '</div>';
    body.scrollTop = 0;
    document.getElementById('customModal').classList.add('open');
    syncCertPrintMount();
  }

  function ensureCertPrintMount() {
    let mount = document.getElementById('certPrintMount');
    if (!mount) {
      mount = document.createElement('div');
      mount.id = 'certPrintMount';
      mount.className = 'cert-print-mount';
      mount.setAttribute('aria-hidden', 'true');
      document.body.appendChild(mount);
    }
    return mount;
  }

  function syncCertPrintMount() {
    const src = document.getElementById('certPrintArea');
    const modal = document.getElementById('customModal');
    if (!src || !modal || !modal.classList.contains('open')) {
      clearCertPrintMount();
      return false;
    }
    const mount = ensureCertPrintMount();
    const clone = src.cloneNode(true);
    clone.id = 'certPrintSheet';
    clone.className = 'cert-frame cert-print-sheet';
    clone.querySelectorAll('[id]').forEach(function (el) { el.removeAttribute('id'); });
    mount.innerHTML = '';
    mount.appendChild(clone);
    document.body.classList.add('printing-cert');
    return true;
  }

  function clearCertPrintMount() {
    const mount = document.getElementById('certPrintMount');
    if (mount) mount.innerHTML = '';
    document.body.classList.remove('printing-cert');
  }

  function printCertificate() {
    if (!syncCertPrintMount()) return;
    const mount = document.getElementById('certPrintMount');
    const imgs = mount ? Array.prototype.slice.call(mount.querySelectorAll('img')) : [];
    const pending = imgs.filter(function (img) { return !img.complete; });
    const trigger = function () {
      window.requestAnimationFrame(function () {
        window.print();
      });
    };
    if (pending.length === 0) {
      trigger();
      return;
    }
    let left = pending.length;
    let fired = false;
    const done = function () {
      left -= 1;
      if (!fired && left <= 0) {
        fired = true;
        trigger();
      }
    };
    pending.forEach(function (img) {
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
    });
    setTimeout(function () {
      if (!fired) {
        fired = true;
        trigger();
      }
    }, 600);
  }

  function updateInternName(val) {
    state.internName = val;
    saveState();
    const txt = (val.trim() || '（おなまえを入力）') + ' 殿';
    document.querySelectorAll('[data-cert-field="name"]').forEach(function (el) {
      el.textContent = txt;
    });
  }

  function updateInternClass(val) {
    state.internClass = val;
    saveState();
    const txt = val.trim();
    document.querySelectorAll('[data-cert-field="class"]').forEach(function (el) {
      el.textContent = txt;
    });
  }

  function openSaveManager(statusMsg, isErr) {
    if (window.playTone) window.playTone('tap');
    const code = encodeSaveCode();
    const body = document.getElementById('customModalBody');
    if (!body) return;

    const statusHtml = statusMsg
      ? '<div class="explain-box ' + (isErr ? 'ng' : 'ok') + '" style="margin:0 0 12px;padding:10px 12px;font-size:13px;font-weight:900;">' + esc(statusMsg) + '</div>'
      : '';

    body.innerHTML = ''
      + '<div class="modal-header">'
      + '<h2 class="modal-title">💾 セーブデータ管理 ＆ 引き継ぎコード</h2>'
      + '<button class="btn btn-cream btn-sm" onclick="closeCustomModal()">✕ とじる</button>'
      + '</div>'
      + statusHtml
      + '<div class="memo-box" style="margin-top:0;margin-bottom:14px;">'
      + '📱 <strong>iPadでのデータ保存ポイント（自動保存：' + esc(formatSavedTime(state.lastSavedAt)) + '）</strong><br>'
      + '・実習記録・コイン・装備・図鑑は1問ごとにこのiPadのブラウザへ<strong>自動保存</strong>されます。<br>'
      + '・Google Classroom から開くときは、次回も<strong>同じブラウザ（Safari または Chrome）</strong>で開くと続きから遊べます。<br>'
      + '・別ブラウザ（Safari ⇔ Chrome）へ移るときや長期休み前のバックアップには、下の「引き継ぎコード」をメモアプリ等にコピーしておくと安心です！'
      + '</div>'
      + '<div class="save-section">'
      + '<h3 style="margin:0 0 6px;font-size:14.5px;font-weight:900;color:var(--oak-dark);">📤 1. 現在のデータをバックアップ（書き出し）</h3>'
      + '<textarea id="saveCodeExport" class="save-textarea" readonly rows="3">' + esc(code) + '</textarea>'
      + '<div style="display:flex;justify-content:flex-end;margin-top:8px;">'
      + '<button class="btn btn-sky btn-sm" onclick="copySaveCode()">📋 セーブコードをコピー</button>'
      + '</div>'
      + '</div>'
      + '<div class="save-section" style="margin-top:14px;">'
      + '<h3 style="margin:0 0 6px;font-size:14.5px;font-weight:900;color:var(--oak-dark);">📥 2. 引き継ぎコードから復元（読み込み）</h3>'
      + '<textarea id="saveCodeImport" class="save-textarea" rows="3" placeholder="ここに FUJIMI1-... から始まる引き継ぎコードを貼り付けてください"></textarea>'
      + '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px;">'
      + '<button class="btn btn-coral btn-sm" onclick="applySaveCode()">📥 このコードでデータを復元する</button>'
      + '</div>'
      + '</div>';
    document.getElementById('customModal').classList.add('open');
  }

  function copySaveCode() {
    const ta = document.getElementById('saveCodeExport');
    if (!ta) return;
    const val = ta.value;
    const onDone = function () {
      if (window.playTone) window.playTone('ok');
      openSaveManager('✅ セーブコードをコピーしました！メモアプリ等に貼り付けて保管できます。', false);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(val).then(onDone).catch(function () {
        ta.focus(); ta.select();
        try { document.execCommand('copy'); } catch (e) {}
        onDone();
      });
    } else {
      ta.focus(); ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      onDone();
    }
  }

  function applySaveCode() {
    const ta = document.getElementById('saveCodeImport');
    if (!ta) return;
    try {
      const parsed = decodeSaveCode(ta.value);
      if (!parsed) {
        if (window.playTone) window.playTone('ng');
        openSaveManager('❌ 正しい引き継ぎコードではありません（FUJIMI1-... の全文を貼り付けてください）。', true);
        return;
      }
      Object.assign(state, parsed);
      sanitizeState();
      saveState();
      if (window.playTone) window.playTone('fanfare');
      if (currentView === 'lobby') renderLobby();
      openSaveManager('🎉 セーブデータを復元しました！（所持 ' + state.coins + ' IP ／ 累計正解 ' + state.totalCorrect + ' 問）', false);
    } catch (e) {
      if (window.playTone) window.playTone('ng');
      openSaveManager('❌ コードの読み込みに失敗しました。文字が途中で切れていないか確認してください。', true);
    }
  }

  function confirmResetProgress() {
    if (window.playTone) window.playTone('tap');
    const body = document.getElementById('customModalBody');
    body.innerHTML = ''
      + '<div class="modal-header">'
      + '<h2 class="modal-title">⚠️ 実習記録の初期化</h2>'
      + '<button class="btn btn-cream btn-sm" onclick="closeCustomModal()">✕ とじる</button>'
      + '</div>'
      + '<p style="font-size:14px;font-weight:800;color:var(--ink);margin:8px 0 18px;">これまでの実習記録・各科ランク・累計正解数・要再診カルテ・細胞図鑑・医療装備をすべてリセットして最初からやり直しますか？</p>'
      + '<div style="display:flex;justify-content:flex-end;gap:10px;">'
      + '<button class="btn btn-cream" onclick="closeCustomModal()">キャンセル</button>'
      + '<button class="btn btn-coral" onclick="doResetProgress()">リセットする</button>'
      + '</div>';
    document.getElementById('customModal').classList.add('open');
  }

  function doResetProgress() {
    Object.assign(state, {
      deptBest: {}, deptStats: {}, wrongIds: [], pinnedReviewIds: [], totalAnswered: 0, totalCorrect: 0,
      examBest: null, internName: '', internClass: '', coins: 200, cards: {}, partnerId: null,
      gears: window.FujimiAvatar.getDefaultGearsOwned(),
      equipped: window.FujimiAvatar.getDefaultEquipped(),
      avatarStyle: { ear: 'pink', face: 'smile' },
      erBestScore: 0, erBestCombo: 0, patrolBestScore: 0, labBestScore: 0,
      kawaraBest: 0, kawaraAllClear: false,
      clinicBest: {}, history: [], studyDays: [], playCounts: {}
    });
    saveState();
    closeCustomModal();
    goLobby();
  }

  function closeCustomModal() {
    const modal = document.getElementById('customModal');
    if (modal) modal.classList.remove('open');
    clearCertPrintMount();
  }

  // ==================== Opening Movie Overlay ====================
  let openingActive = false;
  let openingResumeBgm = false;
  let openingUserInteracted = false;
  let openingKeyHandler = null;

  function formatVideoSec(sec) {
    if (!isFinite(sec) || sec < 0) return '0:00';
    const s = Math.floor(sec);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return m + ':' + (r < 10 ? '0' + r : String(r));
  }

  function updateOpeningSoundUI(video) {
    const prompt = document.getElementById('openingSoundPrompt');
    const muteBtn = document.getElementById('openingMuteBtn');
    if (!video) return;
    const isMuted = !!video.muted;
    if (prompt) {
      if (isMuted) prompt.classList.remove('hidden');
      else prompt.classList.add('hidden');
    }
    if (muteBtn) {
      muteBtn.textContent = isMuted ? '🔇 音声OFF（タップでON）' : '🔊 音声ON';
    }
  }

  function openOpeningMovie(startUnmuted) {
    const existing = document.getElementById('openingMovieOverlay');
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
    if (openingKeyHandler) {
      window.removeEventListener('keydown', openingKeyHandler);
      openingKeyHandler = null;
    }

    openingActive = true;
    openingUserInteracted = !!startUnmuted;
    openingResumeBgm = !!startUnmuted;
    if (startUnmuted && window.FujimiAudio) {
      window.FujimiAudio.stopBgm();
    }

    const ov = document.createElement('div');
    ov.id = 'openingMovieOverlay';
    ov.className = 'opening-overlay';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', 'オープニングムービー');
    ov.innerHTML = ''
      + '<div class="opening-shell">'
      + '<div class="opening-header">🏥 富士見高校附属病院 臨床・看護実習 〜 OPENING MOVIE 〜</div>'
      + '<div class="opening-stage" id="openingStage">'
      + '<video id="openingVideo" class="opening-video" src="assets/video/opening.mp4" playsinline webkit-playsinline autoplay ' + (startUnmuted ? '' : 'muted ') + 'preload="auto"></video>'
      + '<button type="button" id="openingSoundPrompt" class="opening-sound-prompt' + (startUnmuted ? ' hidden' : '') + '">🔊 タップして音声ON</button>'
      + '<div class="opening-progress-track"><div id="openingProgressBar" class="opening-progress-bar"></div></div>'
      + '</div>'
      + '<div class="opening-controls">'
      + '<div class="opening-controls-left">'
      + '<button type="button" class="btn btn-cream btn-sm" id="openingMuteBtn">' + (startUnmuted ? '🔊 音声ON' : '🔇 音声OFF（タップでON）') + '</button>'
      + '<button type="button" class="btn btn-cream btn-sm" id="openingRestartBtn">↺ 最初から</button>'
      + '<span class="opening-time" id="openingTimeLabel">0:00 / 0:20</span>'
      + '</div>'
      + '<button type="button" class="btn btn-coral btn-sm" id="openingSkipBtn">⏭ スキップして実習を始める →</button>'
      + '</div>'
      + '</div>';

    document.body.appendChild(ov);

    const video = document.getElementById('openingVideo');
    const stage = document.getElementById('openingStage');
    const promptBtn = document.getElementById('openingSoundPrompt');
    const muteBtn = document.getElementById('openingMuteBtn');
    const restartBtn = document.getElementById('openingRestartBtn');
    const skipBtn = document.getElementById('openingSkipBtn');
    const progressBar = document.getElementById('openingProgressBar');
    const timeLabel = document.getElementById('openingTimeLabel');

    if (!video) {
      closeOpeningMovie(false);
      return;
    }

    video.muted = !startUnmuted;
    video.volume = 0.85;

    const enableSound = function () {
      openingUserInteracted = true;
      video.muted = false;
      video.volume = 0.85;
      if (video.paused) {
        video.play().catch(function () {});
      }
      updateOpeningSoundUI(video);
    };

    const toggleMute = function () {
      openingUserInteracted = true;
      video.muted = !video.muted;
      if (!video.muted) video.volume = 0.85;
      if (video.paused) video.play().catch(function () {});
      updateOpeningSoundUI(video);
    };

    if (promptBtn) {
      promptBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        enableSound();
      });
    }
    if (stage) {
      stage.addEventListener('click', function () {
        if (video.muted) {
          enableSound();
        } else if (video.paused) {
          video.play().catch(function () {});
        }
      });
    }
    if (muteBtn) muteBtn.addEventListener('click', toggleMute);
    if (restartBtn) {
      restartBtn.addEventListener('click', function () {
        openingUserInteracted = true;
        try { video.currentTime = 0; } catch (e) {}
        video.muted = false;
        video.volume = 0.85;
        video.play().catch(function () {});
        updateOpeningSoundUI(video);
      });
    }
    if (skipBtn) {
      skipBtn.addEventListener('click', function () {
        closeOpeningMovie(true);
      });
    }

    video.addEventListener('timeupdate', function () {
      const dur = (isFinite(video.duration) && video.duration > 0) ? video.duration : 20;
      const pct = Math.max(0, Math.min(100, (video.currentTime / dur) * 100));
      if (progressBar) progressBar.style.width = pct.toFixed(1) + '%';
      if (timeLabel) timeLabel.textContent = formatVideoSec(video.currentTime) + ' / ' + formatVideoSec(dur);
    });

    video.addEventListener('ended', function () {
      closeOpeningMovie(false);
    });

    video.addEventListener('error', function () {
      closeOpeningMovie(false);
    });

    openingKeyHandler = function (e) {
      if (e.key === 'Escape') closeOpeningMovie(true);
    };
    window.addEventListener('keydown', openingKeyHandler);

    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(function () {
        // Fallback to muted autoplay if browser blocks unmuted playback
        video.muted = true;
        updateOpeningSoundUI(video);
        video.play().catch(function () {});
      });
    }
    updateOpeningSoundUI(video);
  }

  function closeOpeningMovie(fromUserGesture) {
    if (!openingActive) return;
    openingActive = false;
    if (openingKeyHandler) {
      window.removeEventListener('keydown', openingKeyHandler);
      openingKeyHandler = null;
    }

    const ov = document.getElementById('openingMovieOverlay');
    const video = document.getElementById('openingVideo');
    if (video) {
      try { video.pause(); } catch (e) {}
    }

    const shouldStartBgm = fromUserGesture || openingResumeBgm || openingUserInteracted;
    openingResumeBgm = false;

    if (ov) {
      ov.classList.add('is-closing');
      setTimeout(function () {
        if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
      }, 420);
    }

    if (shouldStartBgm && window.FujimiAudio) {
      window.FujimiAudio.unlockOnFirstGesture();
      window.FujimiAudio.playSceneBgm('lobby');
    }
  }

  // Bootstrapping
  let initialized = false;
  function initApp() {
    if (initialized) return;
    initialized = true;
    try {
      if (window.FujimiPause && window.FujimiPause.isPaused && window.FujimiPause.isPaused()) {
        window.FujimiPause.show();
        return;
      }
      const hbModal = document.getElementById('handbookModal');
      if (hbModal) {
        let hbDownBg = false;
        hbModal.addEventListener('pointerdown', function (e) { hbDownBg = (e.target.id === 'handbookModal'); });
        hbModal.addEventListener('click', function (e) { if (hbDownBg && e.target.id === 'handbookModal') closeHandbook(); hbDownBg = false; });
      }
      const cModal = document.getElementById('customModal');
      if (cModal) {
        let cDownBg = false;
        cModal.addEventListener('pointerdown', function (e) { cDownBg = (e.target.id === 'customModal'); });
        cModal.addEventListener('click', function (e) { if (cDownBg && e.target.id === 'customModal') closeCustomModal(); cDownBg = false; });
      }

      loadState();
      renderLobby();
      openOpeningMovie(false);

      const unlock = function () {
        if (openingActive) return;
        if (window.FujimiAudio) window.FujimiAudio.unlockOnFirstGesture();
      };
      document.addEventListener('pointerdown', unlock, { passive: true });
      document.addEventListener('keydown', unlock, { passive: true });
      window.addEventListener('beforeprint', function () {
        if (document.getElementById('certPrintArea')) {
          syncCertPrintMount();
        } else {
          clearCertPrintMount();
        }
      });
    } catch (err) {
      const app = document.getElementById('app');
      if (app) app.innerHTML = '<div class="chart-card">初期化エラーが発生しました: ' + esc(err.message) + '</div>';
    }
  }

  window.FujimiApp = {
    state: state,
    saveState: saveState,
    addCoins: addCoins,
    isInReview: isInReview,
    isReviewPinned: isReviewPinned,
    addAndPinReview: addAndPinReview,
    unpinReview: unpinReview,
    removeFromReview: removeFromReview,
    applyReviewOutcome: applyReviewOutcome,
    recordDeptStat: recordDeptStat,
    logActivity: logActivity,
    getPartnerCard: getPartnerCard,
    renderLobby: renderLobby,
    isLobby: function () { return currentView === 'lobby'; },
    isClinicUnlocked: isClinicUnlocked,
    enterDept: enterDept,
    enterReview: enterReview,
    enterExam: enterExam,
    enterER: enterER,
    enterPatrol: enterPatrol,
    enterLab: enterLab,
    enterClinic: enterClinic
  };

  window.goLobby = goLobby;
  window.openHandbook = openHandbook;
  window.closeHandbook = closeHandbook;
  window.renderHandbookTab = renderHandbookTab;
  window.openPlayLog = openPlayLog;
  window.openCertificate = openCertificate;
  window.printCertificate = printCertificate;
  window.openSaveManager = openSaveManager;
  window.copySaveCode = copySaveCode;
  window.applySaveCode = applySaveCode;
  window.updateInternName = updateInternName;
  window.updateInternClass = updateInternClass;
  window.confirmResetProgress = confirmResetProgress;
  window.doResetProgress = doResetProgress;
  window.closeCustomModal = closeCustomModal;
  window.openOpeningMovie = openOpeningMovie;
  window.closeOpeningMovie = closeOpeningMovie;
  window.openGachaModal = function () { if (window.FujimiGacha) window.FujimiGacha.open(); };

  window.addEventListener('DOMContentLoaded', initApp);
  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    initApp();
  }
})();
