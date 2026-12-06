// ============================================================================
// Immune Study Card Dojo (279 Excel Cards + Kawara-wari Endless Streak Mode!)
// + 6-Department Mastery Radar Chart Analytics
// ============================================================================
(function () {
  'use strict';

  const KAWARA_RANKS = [
    { min: 10,  label: '10級',  tier: 'kyu',  emoji: '🥋', color: '#4d7c0f', bg: '#ecfccb', border: '#84cc16' },
    { min: 20,  label: '9級',   tier: 'kyu',  emoji: '🥋', color: '#4d7c0f', bg: '#ecfccb', border: '#84cc16' },
    { min: 30,  label: '8級',   tier: 'kyu',  emoji: '🥋', color: '#15803d', bg: '#dcfce7', border: '#4ade80' },
    { min: 40,  label: '7級',   tier: 'kyu',  emoji: '🥋', color: '#15803d', bg: '#dcfce7', border: '#4ade80' },
    { min: 50,  label: '6級',   tier: 'kyu',  emoji: '🥋', color: '#0369a1', bg: '#e0f2fe', border: '#38bdf8' },
    { min: 60,  label: '5級',   tier: 'kyu',  emoji: '🥋', color: '#0369a1', bg: '#e0f2fe', border: '#38bdf8' },
    { min: 70,  label: '4級',   tier: 'kyu',  emoji: '🥋', color: '#4338ca', bg: '#e0e7ff', border: '#818cf8' },
    { min: 80,  label: '3級',   tier: 'kyu',  emoji: '🥋', color: '#4338ca', bg: '#e0e7ff', border: '#818cf8' },
    { min: 90,  label: '2級',   tier: 'kyu',  emoji: '🥋', color: '#7e22ce', bg: '#f3e8ff', border: '#c084fc' },
    { min: 100, label: '1級',   tier: 'kyu',  emoji: '🥋', color: '#9d174d', bg: '#fce7f3', border: '#f472b6' },
    { min: 120, label: '初段',  tier: 'dan',  emoji: '⚫', color: '#1c1917', bg: '#fef3c7', border: '#d97706' },
    { min: 140, label: '二段',  tier: 'dan',  emoji: '⚫', color: '#1c1917', bg: '#fef3c7', border: '#d97706' },
    { min: 160, label: '三段',  tier: 'dan',  emoji: '🔥', color: '#7c2d12', bg: '#ffedd5', border: '#ea580c' },
    { min: 180, label: '四段',  tier: 'dan',  emoji: '🔥', color: '#7c2d12', bg: '#ffedd5', border: '#ea580c' },
    { min: 200, label: '五段',  tier: 'dan',  emoji: '⚔️', color: '#7f1d1d', bg: '#fee2e2', border: '#dc2626' },
    { min: 250, label: '免疫王', tier: 'king', emoji: '👑', color: '#78350f', bg: 'linear-gradient(135deg,#fef08a,#fbbf24)', border: '#d97706' }
  ];

  let dojo = null;
  let kawaraAutoNextPref = false;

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

  // Build full-range auto-graded pool for Kawara-wari (No.1-No.6: 4-choice cards + OX cards + Dept 4-choice!)
  function buildKawaraPool() {
    const items = [];
    const cards = Array.isArray(window.EXCEL_CARDS) ? window.EXCEL_CARDS : [];
    for (let i = 0; i < cards.length; i++) {
      const c = cards[i];
      if (c.format === '単語・語句' && Array.isArray(c.distractors) && c.distractors.length >= 3) {
        items.push({
          id: c.id,
          dept: c.dept,
          printLabel: c.printLabel,
          q: c.q,
          a: c.a,
          explain: c.explain || '',
          kind: 'choice',
          choices: [c.a, c.distractors[0], c.distractors[1], c.distractors[2]],
          answer: 0,
          essential: !!c.essential,
          examLevel: !!c.examLevel,
          source: 'card'
        });
      } else if (c.format === '○×') {
        items.push({
          id: c.id,
          dept: c.dept,
          printLabel: c.printLabel,
          q: c.q,
          a: c.a,
          explain: c.explain || '',
          kind: 'ox',
          essential: !!c.essential,
          examLevel: !!c.examLevel,
          source: 'ox'
        });
      }
    }
    const coreQs = Array.isArray(window.QUESTIONS) ? window.QUESTIONS : [];
    for (let j = 0; j < coreQs.length; j++) {
      const q = coreQs[j];
      if (q.type === 'choice' && !q.visual && Array.isArray(q.choices) && q.choices.length >= 2) {
        items.push({
          id: q.id,
          dept: q.dept,
          printLabel: 'No.' + q.dept + ' 診療科（' + (q.tag || '臨床問題') + '）',
          q: q.q,
          a: q.choices[q.answer],
          explain: q.explain || '',
          kind: 'choice',
          choices: q.choices.slice(),
          answer: q.answer,
          essential: false,
          examLevel: false,
          source: 'dept'
        });
      }
    }
    return items;
  }

  function getKawaraPoolSize() {
    return buildKawaraPool().length;
  }

  function getKawaraRank(streak, isAllClear, totalOverride) {
    const s = Math.max(0, Math.floor(Number(streak) || 0));
    const total = totalOverride || getKawaraPoolSize() || 303;
    if (isAllClear || (total > 0 && s >= total)) {
      return {
        min: total,
        label: '免疫聖',
        tier: 'saint',
        emoji: '🌟👑',
        color: '#4c1d95',
        bg: 'linear-gradient(135deg,#fef08a 0%,#fbcfe8 52%,#bae6fd 100%)',
        border: '#eab308',
        allClear: true,
        nextMin: null,
        nextLabel: null
      };
    }
    let matchedIdx = -1;
    for (let i = KAWARA_RANKS.length - 1; i >= 0; i--) {
      if (s >= KAWARA_RANKS[i].min) {
        matchedIdx = i;
        break;
      }
    }
    if (matchedIdx === -1) {
      return {
        min: 0,
        label: '未認定',
        tier: 'none',
        emoji: '🌱',
        color: '#6b5b4c',
        bg: '#f5efe6',
        border: '#d9c8b4',
        allClear: false,
        nextMin: KAWARA_RANKS[0].min,
        nextLabel: KAWARA_RANKS[0].label
      };
    }
    const cur = KAWARA_RANKS[matchedIdx];
    const nextObj = KAWARA_RANKS[matchedIdx + 1];
    return {
      min: cur.min,
      label: cur.label,
      tier: cur.tier,
      emoji: cur.emoji,
      color: cur.color,
      bg: cur.bg,
      border: cur.border,
      allClear: false,
      nextMin: nextObj ? nextObj.min : total,
      nextLabel: nextObj ? nextObj.label : '免疫聖（全問制覇）'
    };
  }

  function getKawaraRankBadgeHTML(rank, compact) {
    if (!rank) return '';
    const isGrad = String(rank.bg || '').indexOf('gradient') !== -1;
    const bgStyle = isGrad ? ('background:' + rank.bg + ';') : ('background:' + rank.bg + ';');
    const cls = 'kawara-rank-pill tier-' + rank.tier + (compact ? ' compact' : '');
    return '<span class="' + cls + '" style="' + bgStyle + 'color:' + rank.color + ';border-color:' + rank.border + ';">'
      + rank.emoji + ' ' + esc(rank.label) + '</span>';
  }

  function buildKawaraRankTableHTML(bestStreak, isAllClear, total) {
    const rows = KAWARA_RANKS.concat([{ min: total, label: '免疫聖', tier: 'saint', emoji: '🌟👑', isAll: true }]);
    return '<div class="kawara-ladder-grid">' + rows.map(function (r) {
      const achieved = r.isAll ? (isAllClear || bestStreak >= total) : (bestStreak >= r.min);
      return '<div class="kawara-ladder-item' + (achieved ? ' achieved' : '') + ' tier-' + r.tier + '">'
        + '<span class="kawara-ladder-req">' + (r.isAll ? ('全' + total + '枚') : (r.min + '枚')) + '</span>'
        + '<strong class="kawara-ladder-name">' + r.emoji + ' ' + esc(r.label) + '</strong>'
        + (achieved ? '<span class="kawara-ladder-ok">✔</span>' : '')
        + '</div>';
    }).join('') + '</div>';
  }

  function renderTileStackSVG(streak, justBroken, brokenFailed) {
    // Visual dojo roof tiles stacked up; when justBroken, top tile splits cleanly in half!
    const visibleTiles = 5;
    let tilesHtml = '';
    for (let i = visibleTiles - 1; i >= 1; i--) {
      const y = 34 + i * 11;
      tilesHtml += '<path d="M26 ' + y + ' Q70 ' + (y - 6) + ' 114 ' + y + ' L118 ' + (y + 8) + ' Q70 ' + (y + 2) + ' 22 ' + (y + 8) + ' Z" fill="#475569" stroke="#1e293b" stroke-width="2"/>';
    }
    if (justBroken) {
      // Split halves flying apart + golden impact burst!
      tilesHtml += ''
        + '<g class="kawara-half-left">'
        + '<path d="M24 34 Q48 29 68 31 L65 40 Q46 37 20 42 Z" fill="#64748b" stroke="#0f172a" stroke-width="2"/>'
        + '</g>'
        + '<g class="kawara-half-right">'
        + '<path d="M72 31 Q92 29 116 34 L120 42 Q94 37 75 40 Z" fill="#64748b" stroke="#0f172a" stroke-width="2"/>'
        + '</g>'
        + '<g class="kawara-sparks">'
        + '<path d="M70 10 L74 22 L86 20 L76 28 L84 38 L70 32 L56 38 L64 28 L54 20 L66 22 Z" fill="#fde047" stroke="#ea580c" stroke-width="1.5"/>'
        + '<circle cx="38" cy="20" r="3" fill="#fb923c"/>'
        + '<circle cx="102" cy="18" r="3.5" fill="#fde047"/>'
        + '<circle cx="94" cy="40" r="2.5" fill="#f8fafc"/>'
        + '</g>';
    } else if (brokenFailed) {
      // Cracked unbroken tile (hand bounced!)
      tilesHtml += ''
        + '<path d="M26 34 Q70 28 114 34 L118 42 Q70 36 22 42 Z" fill="#64748b" stroke="#991b1b" stroke-width="2.2"/>'
        + '<path d="M68 31 L64 36 L71 39" fill="none" stroke="#fecaca" stroke-width="2" stroke-linecap="round"/>';
    } else {
      // Ready intact top tile with subtle target highlight
      tilesHtml += ''
        + '<path d="M26 34 Q70 28 114 34 L118 42 Q70 36 22 42 Z" fill="#64748b" stroke="#0f172a" stroke-width="2.2"/>'
        + '<path d="M36 33 Q70 29 104 33" fill="none" stroke="#cbd5e1" stroke-width="1.6" stroke-linecap="round" opacity="0.7"/>';
    }
    return '<svg width="116" height="84" viewBox="0 0 140 100" class="kawara-svg" xmlns="http://www.w3.org/2000/svg">'
      + '<rect x="14" y="84" width="112" height="10" rx="3" fill="#92400e" stroke="#451a03" stroke-width="2"/>'
      + '<rect x="26" y="76" width="14" height="10" rx="2" fill="#b45309" stroke="#451a03" stroke-width="1.8"/>'
      + '<rect x="100" y="76" width="14" height="10" rx="2" fill="#b45309" stroke="#451a03" stroke-width="1.8"/>'
      + tilesHtml
      + '</svg>';
  }

  function cleanup() {
    if (dojo) {
      if (dojo.autoNextTimer) {
        clearTimeout(dojo.autoNextTimer);
        dojo.autoNextTimer = null;
      }
      if (dojo.keyHandler) {
        window.removeEventListener('keydown', dojo.keyHandler);
        dojo.keyHandler = null;
      }
    }
  }

  function openMenu() {
    cleanup();
    if (window.playTone) window.playTone('tap');
    const cards = Array.isArray(window.EXCEL_CARDS) ? window.EXCEL_CARDS : [];
    const essCount = cards.filter(function (c) { return c.essential && c.format === '単語・語句'; }).length;
    const mstCount = cards.filter(function (c) { return c.format === '単語・語句'; }).length;
    const examCount = cards.filter(function (c) { return c.examLevel && c.format === '単語・語句'; }).length;
    const oxCount = cards.filter(function (c) { return c.format === '○×'; }).length;
    const descCount = cards.filter(function (c) { return c.format === '記述'; }).length;

    const kawaraTotal = getKawaraPoolSize();
    const state = window.FujimiApp ? window.FujimiApp.state : {};
    const bestStreak = state.kawaraBest || 0;
    const isAllClear = !!state.kawaraAllClear;
    const bestRank = getKawaraRank(bestStreak, isAllClear, kawaraTotal);

    const body = document.getElementById('customModalBody');
    if (!body) return;
    body.innerHTML = ''
      + '<div class="modal-header">'
      + '<h2 class="modal-title">📚 免疫カード道場（学習カード全' + cards.length + '問）</h2>'
      + '<button class="btn btn-cream btn-sm" onclick="closeCustomModal()">✕ とじる</button>'
      + '</div>'
      + '<div class="sensei-bar">'
      + '<div>' + window.FujimiArt.getFujijikaHTML('normal', 68) + '</div>'
      + '<div style="flex:1;"><div class="speech-speaker">🩺 ふじじか先生</div>'
      + '<div style="font-size:13px;font-weight:800;">通常10問コースに加えて、全範囲完全ランダムで連続コンボに挑む<strong>「🥋 瓦割り」</strong>が新登場！段位・称号は修了証にも刻まれるよ！</div></div>'
      + '</div>'

      + '<div class="kawara-menu-banner">'
      + '<div class="kawara-menu-top">'
      + '<div style="flex:1;">'
      + '<span class="arcade-badge" style="background:#fef3c7;color:#92400e;border-color:#f59e0b;">🔥 NEW 連続コンボ極限挑戦 ／ 段位認定</span>'
      + '<h3 style="margin:6px 0 4px;font-size:19px;font-weight:900;color:#451a03;">🥋 免疫・瓦割り道場（全' + kawaraTotal + '問 完全ランダム）</h3>'
      + '<p style="margin:0;font-size:12.5px;font-weight:700;color:#5c3d22;line-height:1.55;">'
      + 'No.1〜No.6 全範囲（4択・○×・診療科バトル）から重複なしで完全ランダム出題！1問ミスで連続終了の真剣勝負。'
      + '10枚ごとに昇級（10級→1級）、120枚で初段〜200枚で五段、<strong>250枚で「免疫王」</strong>、<strong>全' + kawaraTotal + '問制覇で「免疫聖」</strong>の称号を授与！（修了証に記録）'
      + '</p>'
      + '</div>'
      + '<div class="kawara-menu-best">'
      + '<div style="font-size:11px;font-weight:900;color:#92400e;">自己ベスト連続</div>'
      + '<div style="font-size:24px;font-weight:900;color:#7c2d12;line-height:1.15;">' + bestStreak + '<span style="font-size:12px;"> / ' + kawaraTotal + '枚</span></div>'
      + '<div style="margin-top:4px;">' + getKawaraRankBadgeHTML(bestRank, true) + '</div>'
      + '</div>'
      + '</div>'
      + '<details class="kawara-ladder-details">'
      + '<summary>📜 段位・称号一覧を見る（10級〜免疫聖）</summary>'
      + buildKawaraRankTableHTML(bestStreak, isAllClear, kawaraTotal)
      + '</details>'
      + '<div style="display:flex;justify-content:flex-end;margin-top:10px;">'
      + '<button class="btn btn-coral btn-lg" onclick="FujimiDojo.start(\'kawara\')">🥋 瓦割りに挑戦する！</button>'
      + '</div>'
      + '</div>'

      + '<div class="dojo-menu-grid">'
      + '<div class="dojo-course-card">'
      + '<span class="arcade-badge" style="color:var(--mint-dark);">定期テスト必須</span>'
      + '<h3>📗 Essential 基礎4択（10問）</h3>'
      + '<p>必須用語プール（' + essCount + '問）からランダム出題！まずはここを固めよう。</p>'
      + '<button class="btn btn-mint" onclick="FujimiDojo.start(\'essential\')">Essential特訓開始</button>'
      + '</div>'
      + '<div class="dojo-course-card">'
      + '<span class="arcade-badge" style="color:var(--sky-dark);">発展・＋α含む</span>'
      + '<h3>📘 Master 全範囲4択（10問）</h3>'
      + '<p>全' + mstCount + '問から出題！ワクチン詳細や抗体医薬まで網羅。</p>'
      + '<button class="btn btn-sky" onclick="FujimiDojo.start(\'master\')">Master特訓開始</button>'
      + '</div>'
      + '<div class="dojo-course-card">'
      + '<span class="arcade-badge" style="color:var(--coral-dark);">スピード診断</span>'
      + '<h3>⚡ ○× 免疫トリアージ（10問）</h3>'
      + '<p>ひっかけを見抜く○×問題（全' + oxCount + '問）！テンポよく正誤判定しよう。</p>'
      + '<button class="btn btn-coral" onclick="FujimiDojo.start(\'ox\')">○×特訓開始</button>'
      + '</div>'
      + '<div class="dojo-course-card">'
      + '<span class="arcade-badge" style="color:var(--amber-dark);">高難度・記述</span>'
      + '<h3>🔥 入試レベル4択 ＆ 記述カード</h3>'
      + '<p>入試4択（' + examCount + '問）や、めくって覚える記述フラッシュカード（' + descCount + '問）に挑戦！</p>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;">'
      + '<button class="btn btn-amber btn-sm" style="flex:1;" onclick="FujimiDojo.start(\'exam\')">入試4択</button>'
      + '<button class="btn btn-cream btn-sm" style="flex:1;" onclick="FujimiDojo.start(\'desc\')">記述カード</button>'
      + '</div>'
      + '</div>'
      + '</div>';
    body.scrollTop = 0;
    document.getElementById('customModal').classList.add('open');
  }

  function start(mode) {
    cleanup();
    if (window.closeCustomModal) window.closeCustomModal();
    if (window.FujimiBattle) window.FujimiBattle.cleanup();
    if (window.FujimiPatrol) window.FujimiPatrol.stop();
    if (window.FujimiAudio) {
      window.FujimiAudio.playTone(mode === 'kawara' ? 'crit' : 'tap');
      window.FujimiAudio.playSceneBgm(mode === 'kawara' ? 'er' : 'battle');
    }

    if (mode === 'kawara') {
      const pool = shuffle(buildKawaraPool());
      if (pool.length === 0) return;
      const state = window.FujimiApp.state;
      dojo = {
        mode: 'kawara',
        title: '🥋 免疫・瓦割り道場（全' + pool.length + '問 完全ランダム）',
        items: pool,
        idx: 0,
        score: 0,
        streak: 0,
        prevBest: state.kawaraBest || 0,
        isNewRecord: false,
        allCleared: false,
        stoppedReason: '', // 'miss' | 'voluntary' | 'allclear'
        promotedRank: null,
        coinsEarned: 0,
        answered: false,
        flipped: false,
        correct: false,
        pickedChoice: -1,
        choices: [],
        finished: false,
        autoNext: kawaraAutoNextPref,
        autoNextTimer: null,
        keyHandler: null
      };
      dojo.keyHandler = function (e) {
        if (!dojo || dojo.mode !== 'kawara' || dojo.finished) return;
        if (dojo.answered && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          if (dojo.correct) next();
          else finishKawara('miss');
        }
      };
      window.addEventListener('keydown', dojo.keyHandler);
      prepareCurrent();
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const cards = Array.isArray(window.EXCEL_CARDS) ? window.EXCEL_CARDS : [];
    let pool = [];
    let title = '';
    if (mode === 'essential') {
      title = '📗 Essential 必須4択道場（10問）';
      pool = cards.filter(function (c) { return c.essential && c.format === '単語・語句' && c.distractors.length >= 3; });
    } else if (mode === 'master') {
      title = '📘 Master 全範囲4択道場（10問）';
      pool = cards.filter(function (c) { return c.format === '単語・語句' && c.distractors.length >= 3; });
    } else if (mode === 'exam') {
      title = '🔥 入試レベル挑戦道場（10問）';
      pool = cards.filter(function (c) { return c.examLevel && c.format === '単語・語句' && c.distractors.length >= 3; });
    } else if (mode === 'ox') {
      title = '⚡ ○× 免疫スピードトリアージ（10問）';
      pool = cards.filter(function (c) { return c.format === '○×'; });
    } else {
      title = '🃏 記述フラッシュカード道場（10問）';
      pool = cards.filter(function (c) { return c.format === '記述'; });
    }

    const picked = shuffle(pool).slice(0, 10);
    if (picked.length === 0) return;

    dojo = {
      mode: mode,
      title: title,
      items: picked,
      idx: 0,
      score: 0,
      coinsEarned: 0,
      answered: false,
      flipped: false,
      correct: false,
      pickedChoice: -1,
      choices: [],
      finished: false
    };
    prepareCurrent();
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function prepareCurrent() {
    if (!dojo) return;
    const item = dojo.items[dojo.idx];
    dojo.answered = false;
    dojo.flipped = false;
    dojo.correct = false;
    dojo.pickedChoice = -1;
    dojo.promotedRank = null;

    if (dojo.mode === 'kawara') {
      if (item.kind === 'ox') {
        const ansIsO = item.a.indexOf('○') !== -1 || item.a.indexOf('◯') !== -1;
        dojo.choices = [
          { text: '⭕ 正しい（○）', isCorrect: ansIsO },
          { text: '❌ まちがい（×）', isCorrect: !ansIsO }
        ];
      } else {
        dojo.choices = shuffle(item.choices.map(function (txt, idx) {
          return { text: txt, isCorrect: idx === item.answer };
        }));
      }
      return;
    }

    if (dojo.mode === 'ox') {
      const ansIsO = item.a.indexOf('○') !== -1 || item.a.indexOf('◯') !== -1;
      dojo.choices = [
        { text: '⭕ 正しい（○）', isCorrect: ansIsO },
        { text: '❌ まちがい（×）', isCorrect: !ansIsO }
      ];
    } else if (dojo.mode === 'desc') {
      dojo.choices = [];
    } else {
      dojo.choices = shuffle([
        { text: item.a, isCorrect: true },
        { text: item.distractors[0], isCorrect: false },
        { text: item.distractors[1], isCorrect: false },
        { text: item.distractors[2], isCorrect: false }
      ]);
    }
  }

  function toggleAutoNext(checked) {
    kawaraAutoNextPref = !!checked;
    if (dojo && dojo.mode === 'kawara') {
      dojo.autoNext = kawaraAutoNextPref;
      if (!dojo.autoNext && dojo.autoNextTimer) {
        clearTimeout(dojo.autoNextTimer);
        dojo.autoNextTimer = null;
      }
    }
  }

  function answerChoice(idx) {
    if (!dojo || dojo.answered) return;
    const chosen = dojo.choices[idx];
    const item = dojo.items[dojo.idx];
    if (!chosen) return;
    dojo.answered = true;
    dojo.pickedChoice = idx;
    dojo.correct = chosen.isCorrect;

    const state = window.FujimiApp.state;
    state.totalAnswered += 1;
    window.FujimiApp.recordDeptStat(item.dept, chosen.isCorrect);
    const revRes = window.FujimiApp.applyReviewOutcome
      ? window.FujimiApp.applyReviewOutcome(item.id, chosen.isCorrect, true)
      : { wasInReview: false };
    dojo.wasInReview = revRes.wasInReview;

    if (dojo.mode === 'kawara') {
      const total = dojo.items.length;
      if (chosen.isCorrect) {
        const beforeRank = getKawaraRank(dojo.streak, false, total);
        dojo.streak += 1;
        dojo.score = dojo.streak;
        state.totalCorrect += 1;

        const isAllClearNow = dojo.streak >= total;
        const afterRank = getKawaraRank(dojo.streak, isAllClearNow, total);

        let gain = 5;
        if (afterRank.label !== beforeRank.label) {
          dojo.promotedRank = afterRank;
          gain += (afterRank.tier === 'saint' ? 120 : (afterRank.tier === 'king' ? 60 : (afterRank.tier === 'dan' ? 25 : 12)));
          if (window.playTone) window.playTone(afterRank.tier === 'saint' || afterRank.tier === 'king' ? 'bossDefeat' : 'crit');
        } else {
          if (window.playTone) window.playTone('ok');
        }
        dojo.coinsEarned += gain;
        state.coins = (state.coins || 0) + gain;

        if (dojo.streak > (state.kawaraBest || 0)) {
          state.kawaraBest = dojo.streak;
          dojo.isNewRecord = true;
        }
        if (isAllClearNow) {
          state.kawaraAllClear = true;
          dojo.allCleared = true;
        }
        window.FujimiApp.saveState();
        render();

        if (isAllClearNow) {
          dojo.autoNextTimer = setTimeout(function () {
            finishKawara('allclear');
          }, 1200);
        } else if (dojo.autoNext && !dojo.promotedRank) {
          dojo.autoNextTimer = setTimeout(function () {
            next();
          }, 700);
        }
      } else {
        if (window.playTone) window.playTone('ng');
        window.FujimiApp.saveState();
        render();
      }
      return;
    }

    if (chosen.isCorrect) {
      dojo.score += 1;
      dojo.coinsEarned += 8;
      state.totalCorrect += 1;
      state.coins = (state.coins || 0) + 8;
      if (window.playTone) window.playTone('ok');
    } else {
      if (window.playTone) window.playTone('ng');
    }
    window.FujimiApp.saveState();
    render();
  }

  function finishKawara(reason) {
    if (!dojo || dojo.mode !== 'kawara' || dojo.finished) return;
    cleanup();
    dojo.finished = true;
    dojo.stoppedReason = reason || 'miss';
    const total = dojo.items.length;
    const isAllClear = dojo.streak >= total;
    const state = window.FujimiApp.state;
    if (dojo.streak > (state.kawaraBest || 0)) {
      state.kawaraBest = dojo.streak;
      dojo.isNewRecord = true;
    }
    if (isAllClear) {
      state.kawaraAllClear = true;
      dojo.allCleared = true;
    }

    const rankObj = getKawaraRank(dojo.streak, isAllClear, total);
    const letterRank = (isAllClear || dojo.streak >= 120) ? 'S'
      : (dojo.streak >= 50 ? 'A' : (dojo.streak >= 20 ? 'B' : 'C'));

    if (window.FujimiApp && window.FujimiApp.logActivity) {
      window.FujimiApp.logActivity({
        cat: 'dojo',
        title: '🥋 免疫・瓦割り道場',
        detail: '連続 ' + dojo.streak + ' / ' + total + ' 枚（称号：' + rankObj.label + '）',
        rank: letterRank,
        coins: dojo.coinsEarned
      });
    } else {
      window.FujimiApp.saveState();
    }
    if (window.playTone) window.playTone(dojo.streak >= 10 ? 'fanfare' : 'tap');
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function flipCard() {
    if (!dojo || dojo.mode !== 'desc') return;
    dojo.flipped = true;
    if (window.playTone) window.playTone('tap');
    render();
  }

  function gradeDesc(understood) {
    if (!dojo || dojo.answered) return;
    const item = dojo.items[dojo.idx];
    dojo.answered = true;
    dojo.correct = !!understood;
    const state = window.FujimiApp.state;
    state.totalAnswered += 1;
    window.FujimiApp.recordDeptStat(item.dept, !!understood);
    if (understood) {
      dojo.score += 1;
      dojo.coinsEarned += 10;
      state.totalCorrect += 1;
      state.coins = (state.coins || 0) + 10;
      if (window.playTone) window.playTone('ok');
    } else {
      if (window.playTone) window.playTone('tap');
    }
    window.FujimiApp.saveState();
    next();
  }

  function next() {
    if (!dojo) return;
    if (dojo.autoNextTimer) {
      clearTimeout(dojo.autoNextTimer);
      dojo.autoNextTimer = null;
    }
    if (dojo.mode === 'kawara') {
      if (dojo.idx + 1 >= dojo.items.length) {
        finishKawara('allclear');
        return;
      }
      dojo.idx += 1;
      prepareCurrent();
      render();
      return;
    }

    if (dojo.idx + 1 >= dojo.items.length) {
      dojo.finished = true;
      const bonus = dojo.score >= 8 ? 35 : 15;
      dojo.coinsEarned += bonus;
      window.FujimiApp.addCoins(bonus);
      const dRank = dojo.score >= 9 ? 'S' : (dojo.score >= 7 ? 'A' : (dojo.score >= 5 ? 'B' : 'C'));
      if (window.FujimiApp && window.FujimiApp.logActivity) {
        window.FujimiApp.logActivity({
          cat: 'dojo',
          title: dojo.title,
          detail: dojo.score + ' / ' + dojo.items.length + ' 問正解',
          rank: dRank,
          coins: dojo.coinsEarned
        });
      }
      if (window.playTone) window.playTone('fanfare');
      render();
      return;
    }
    dojo.idx += 1;
    prepareCurrent();
    render();
  }

  function renderKawara(app) {
    const total = dojo.items.length;
    const state = window.FujimiApp.state;
    const bestStreak = state.kawaraBest || 0;
    const bestAllClear = !!state.kawaraAllClear;

    if (dojo.finished) {
      const runRank = getKawaraRank(dojo.streak, dojo.allCleared, total);
      const bestRank = getKawaraRank(bestStreak, bestAllClear, total);
      const mood = dojo.allCleared || dojo.streak >= 100 ? 'celebrate' : (dojo.streak >= 20 ? 'happy' : 'normal');
      const headline = dojo.allCleared
        ? '🌟👑 全' + total + '問 完全制覇!! 伝説の称号「免疫聖」認定!!'
        : (dojo.stoppedReason === 'voluntary'
          ? '🥋 瓦割り 途中記録確定！'
          : (dojo.streak >= 10 ? '💥 瓦割り終了！段位・称号 認定！' : '🥋 瓦割り終了！あと' + (10 - dojo.streak) + '枚で10級だ！'));

      app.innerHTML = ''
        + '<div class="chart-card pop-in result-hero kawara-result-card">'
        + '<div>' + window.FujimiArt.getFujijikaHTML(mood, 128) + '</div>'
        + '<div style="font-size:12.5px;font-weight:900;color:#92400e;margin-top:6px;">🥋 免疫カード道場・瓦割り 結果認定</div>'
        + '<h2 style="margin:6px 0 8px;font-size:21px;font-weight:900;color:#451a03;">' + esc(headline) + '</h2>'
        + '<div class="kawara-result-scorebox">'
        + '<div><div style="font-size:11.5px;font-weight:900;color:#92400e;">今回の連続撃破</div>'
        + '<div style="font-size:38px;font-weight:900;color:#7c2d12;line-height:1.1;">' + dojo.streak + '<span style="font-size:16px;"> 枚</span></div>'
        + (dojo.isNewRecord ? '<div style="font-size:12px;font-weight:900;color:var(--coral-dark);margin-top:2px;">🏆 自己ベスト更新！</div>' : '<div style="font-size:11.5px;font-weight:800;color:var(--ink-soft);margin-top:2px;">自己ベスト：' + bestStreak + '枚（' + esc(bestRank.label) + '）</div>')
        + '</div>'
        + '<div class="kawara-result-title-box">'
        + '<div style="font-size:11px;font-weight:900;color:#92400e;margin-bottom:4px;">今回の獲得称号</div>'
        + getKawaraRankBadgeHTML(runRank, false)
        + (runRank.nextLabel ? '<div style="font-size:11px;font-weight:800;color:var(--ink-soft);margin-top:6px;">次の称号【' + esc(runRank.nextLabel) + '】まであと ' + Math.max(0, runRank.nextMin - dojo.streak) + ' 枚</div>' : '<div style="font-size:11.5px;font-weight:900;color:#7e22ce;margin-top:6px;">✨ 最高称号に到達！ ✨</div>')
        + '</div>'
        + '</div>'
        + '<div style="margin:10px 0;"><span class="coin-pill">🪙 獲得コイン +' + dojo.coinsEarned + ' IP</span></div>'
        + '<div style="margin:12px auto;max-width:680px;text-align:left;">'
        + '<div style="font-size:12px;font-weight:900;color:#92400e;margin-bottom:6px;">📜 自己ベスト段位・称号チャート（修了証に自動記録されます）</div>'
        + buildKawaraRankTableHTML(bestStreak, bestAllClear, total)
        + '</div>'
        + '<div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:16px;">'
        + '<button class="btn btn-coral btn-lg" onclick="FujimiDojo.start(\'kawara\')">🥋 もういちど瓦割り！</button>'
        + '<button class="btn btn-mint" onclick="openCertificate()">📜 修了証で称号を見る</button>'
        + '<button class="btn btn-sky" onclick="FujimiDojo.openMenu()">道場メニューへ</button>'
        + '<button class="btn btn-cream" onclick="goLobby()">ロビーへ</button>'
        + '</div></div>';
      return;
    }

    const item = dojo.items[dojo.idx];
    const curRank = getKawaraRank(dojo.streak, dojo.allCleared, total);
    const nextTarget = curRank.nextMin || total;
    const prevThreshold = curRank.min || 0;
    const stepSpan = Math.max(1, nextTarget - prevThreshold);
    const stepPct = curRank.nextMin ? Math.min(100, Math.round(((dojo.streak - prevThreshold) / stepSpan) * 100)) : 100;
    const remainNext = curRank.nextMin ? Math.max(0, curRank.nextMin - dojo.streak) : 0;

    const letters = item.kind === 'ox' ? ['○', '×'] : ['A', 'B', 'C', 'D'];
    const btns = dojo.choices.map(function (c, i) {
      let cls = 'choice-btn';
      let mark = '';
      if (dojo.answered) {
        if (c.isCorrect) { cls += ' correct'; mark = '<span style="font-size:18px;">⭕</span>'; }
        else if (dojo.pickedChoice === i) { cls += ' wrong'; mark = '<span style="font-size:18px;">❌</span>'; }
        else cls += ' dimmed';
      }
      return '<button class="' + cls + '" ' + (dojo.answered ? 'disabled' : 'onclick="FujimiDojo.answerChoice(' + i + ')"') + '>'
        + '<span class="choice-letter">' + letters[i] + '</span>'
        + '<span class="choice-text">' + esc(c.text) + '</span>' + mark + '</button>';
    }).join('');

    const promoBannerHtml = dojo.promotedRank
      ? '<div class="kawara-promo-banner pop-in">🎊 ' + (dojo.promotedRank.allClear ? '全問制覇!! 伝説の称号' : '昇級・昇段!! 称号')
        + '【' + dojo.promotedRank.emoji + ' ' + esc(dojo.promotedRank.label) + '】獲得!! 🎊</div>'
      : '';

    let explainHtml = '';
    if (dojo.answered) {
      const kBreakdown = (window.FujimiReasons && dojo.choices.length >= 3)
        ? window.FujimiReasons.renderChoiceBreakdownHTML(item, dojo.choices, dojo.pickedChoice, letters)
        : '';
      const kReviewBar = window.FujimiReasons
        ? window.FujimiReasons.renderReviewBarHTML(item.id, { wasInReview: dojo.wasInReview, isCorrect: dojo.correct, onChange: 'FujimiDojo.refreshView()' })
        : '';
      if (dojo.correct) {
        explainHtml = '<div class="explain-box ok">'
          + '<div class="explain-head">💥 パッカーン!! ' + dojo.streak + '枚目を撃破！（+5 IP' + (dojo.promotedRank ? '＋昇格ボーナス' : '') + '）</div>'
          + '<div class="explain-body">' + esc(item.explain || 'その調子！次の瓦も叩き割ろう！') + '</div>'
          + kBreakdown
          + kReviewBar
          + '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;">'
          + (dojo.allCleared
            ? '<button class="btn btn-amber btn-lg" onclick="FujimiDojo.finishKawara(\'allclear\')">👑 免疫聖の認定を見る！ →</button>'
            : '<button class="btn btn-coral btn-lg" onclick="FujimiDojo.next()">🥋 次の瓦を割る！（' + (dojo.idx + 2) + '枚目） →</button>')
          + '</div></div>';
      } else {
        explainHtml = '<div class="explain-box ng">'
          + '<div class="explain-head">❌ 瓦が割れなかった…！連続 ' + dojo.streak + ' 枚でストップ！（正解：【' + esc(item.a) + '】）</div>'
          + '<div class="explain-body">' + esc(item.explain || 'ここでしっかり復習して、次はさらに記録を伸ばそう！') + '</div>'
          + kBreakdown
          + kReviewBar
          + '<div style="display:flex;justify-content:flex-end;margin-top:12px;">'
          + '<button class="btn btn-coral btn-lg" onclick="FujimiDojo.finishKawara(\'miss\')">📜 結果＆段位認定を見る →</button>'
          + '</div></div>';
      }
    }

    app.innerHTML = ''
      + '<div class="chart-card pop-in">'
      + '<div class="quiz-header">'
      + '<div>'
      + '<div style="font-size:12px;font-weight:900;color:#92400e;">🥋 免疫カード道場・瓦割り（全' + total + '問 完全ランダム）</div>'
      + '<div style="font-size:15px;font-weight:900;color:var(--ink);">第 ' + (dojo.idx + 1) + ' 問 ／ 全 ' + total + ' 問（自己ベスト ' + bestStreak + '枚）</div>'
      + '</div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">'
      + '<label class="kawara-auto-toggle" title="ONにすると正解時に0.7秒で次の瓦へ自動移動します">'
      + '<input type="checkbox" ' + (dojo.autoNext ? 'checked' : '') + ' onchange="FujimiDojo.toggleAutoNext(this.checked)"/> ⚡自動送り'
      + '</label>'
      + (dojo.streak > 0 && !(dojo.answered && !dojo.correct)
        ? '<button class="btn btn-amber btn-sm" onclick="FujimiDojo.finishKawara(\'voluntary\')">🏁 ' + dojo.streak + '枚で記録確定</button>'
        : '')
      + '<button class="btn btn-cream btn-sm" onclick="goLobby()">ロビーへ</button>'
      + '</div></div>'

      + '<div class="kawara-stage-bar' + (dojo.answered && dojo.correct ? ' is-broken' : '') + (dojo.answered && !dojo.correct ? ' is-failed' : '') + '">'
      + '<div class="kawara-svg-wrap">' + renderTileStackSVG(dojo.streak, dojo.answered && dojo.correct, dojo.answered && !dojo.correct) + '</div>'
      + '<div class="kawara-stage-info">'
      + '<div class="kawara-streak-row">'
      + '<span class="kawara-streak-num">🔥 ' + dojo.streak + '<span style="font-size:14px;"> 枚連続</span></span>'
      + getKawaraRankBadgeHTML(curRank, false)
      + '</div>'
      + '<div class="kawara-next-line">'
      + (curRank.nextLabel
        ? ('次の称号【<strong>' + esc(curRank.nextLabel) + '</strong>（' + curRank.nextMin + '枚）】まであと <strong>' + remainNext + '</strong> 枚')
        : '✨ 最高称号【免疫聖】達成!! ✨')
      + '</div>'
      + '<div class="progress-track" style="margin:4px 0 0;height:9px;"><div class="progress-fill" style="width:' + stepPct + '%;background:linear-gradient(90deg,#f59e0b,#ef4444);"></div></div>'
      + '</div>'
      + '</div>'

      + promoBannerHtml

      + '<div class="q-badge-row" style="margin-top:10px;">'
      + '<span class="q-pill">🏷 ' + esc(item.printLabel) + '</span>'
      + '<span class="q-pill" style="background:' + (item.kind === 'ox' ? 'var(--coral-light);color:var(--coral-dark);border-color:#f2b4b0;' : 'var(--sky-light);color:var(--sky-dark);border-color:#b7daf0;') + '">'
      + (item.kind === 'ox' ? '⚡ ○×問題' : '📘 4択問題') + '</span>'
      + (item.examLevel ? '<span class="q-pill" style="background:var(--amber-light);color:var(--amber-dark);border-color:#f5c542;">🔥 入試レベル</span>' : '')
      + '</div>'
      + '<h2 class="q-text">' + esc(item.q) + '</h2>'
      + '<div class="stack-sm">' + btns + '</div>'
      + explainHtml
      + '</div>';
  }

  function render() {
    const app = document.getElementById('app');
    if (!app || !dojo) return;

    if (dojo.mode === 'kawara') {
      renderKawara(app);
      return;
    }

    if (dojo.finished) {
      const rank = dojo.score >= 9 ? 'S' : (dojo.score >= 7 ? 'A' : (dojo.score >= 5 ? 'B' : 'C'));
      app.innerHTML = ''
        + '<div class="chart-card pop-in result-hero">'
        + '<div>' + window.FujimiArt.getFujijikaHTML(rank === 'S' || rank === 'A' ? 'celebrate' : 'happy', 132) + '</div>'
        + '<div style="font-size:13px;font-weight:900;color:var(--oak-dark);margin-top:6px;">' + esc(dojo.title) + '</div>'
        + '<h2 style="margin:6px 0;font-size:21px;font-weight:900;">カード道場 10問特訓 完了！</h2>'
        + '<div style="display:inline-flex;align-items:center;gap:12px;margin:8px 0;">'
        + '<span class="rank-badge rank-' + rank + '" style="width:52px;height:52px;font-size:26px;">' + rank + '</span>'
        + '<span class="result-score" style="margin:0;">' + dojo.score + ' / ' + dojo.items.length + '</span>'
        + '</div>'
        + '<div style="margin:12px 0;"><span class="coin-pill">🪙 獲得コイン +' + dojo.coinsEarned + ' IP</span></div>'
        + '<div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:16px;">'
        + '<button class="btn btn-coral btn-lg" onclick="FujimiDojo.start(\'' + dojo.mode + '\')">もう10問チャレンジ！</button>'
        + '<button class="btn btn-sky" onclick="FujimiDojo.openMenu()">別コースを選ぶ</button>'
        + '<button class="btn btn-cream" onclick="goLobby()">ロビーへ戻る</button>'
        + '</div></div>';
      return;
    }

    const item = dojo.items[dojo.idx];
    const pct = Math.round(((dojo.idx + (dojo.answered ? 1 : 0)) / dojo.items.length) * 100);

    let interactionHtml = '';
    if (dojo.mode === 'desc') {
      interactionHtml = !dojo.flipped
        ? '<div class="flashcard-front">'
          + '<div style="font-size:13px;font-weight:800;color:var(--ink-soft);margin-bottom:12px;">頭の中で答えを組み立てたら、カードをめくって確認しよう！</div>'
          + '<button class="btn btn-amber btn-lg" onclick="FujimiDojo.flipCard()">🃏 解答をめくる</button>'
          + '</div>'
        : '<div class="flashcard-back pop-in">'
          + '<div style="font-size:12px;font-weight:900;color:var(--mint-dark);margin-bottom:4px;">✅ 模範解答</div>'
          + '<div style="font-size:15.5px;font-weight:900;color:var(--ink);margin-bottom:10px;">' + esc(item.a) + '</div>'
          + (item.explain ? '<div style="font-size:12.5px;font-weight:700;color:var(--ink-soft);margin-bottom:14px;">📝 ' + esc(item.explain) + '</div>' : '')
          + '<div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">'
          + '<button class="btn btn-mint btn-lg" onclick="FujimiDojo.gradeDesc(true)">⭕ ばっちり説明できた！</button>'
          + '<button class="btn btn-coral btn-lg" onclick="FujimiDojo.gradeDesc(false)">📖 もう一度復習したい</button>'
          + '</div></div>';
    } else {
      const letters = dojo.mode === 'ox' ? ['○', '×'] : ['A', 'B', 'C', 'D'];
      const btns = dojo.choices.map(function (c, i) {
        let cls = 'choice-btn';
        let mark = '';
        if (dojo.answered) {
          if (c.isCorrect) { cls += ' correct'; mark = '<span style="font-size:18px;">⭕</span>'; }
          else if (dojo.pickedChoice === i) { cls += ' wrong'; mark = '<span style="font-size:18px;">❌</span>'; }
          else cls += ' dimmed';
        }
        return '<button class="' + cls + '" ' + (dojo.answered ? 'disabled' : 'onclick="FujimiDojo.answerChoice(' + i + ')"') + '>'
          + '<span class="choice-letter">' + letters[i] + '</span>'
          + '<span class="choice-text">' + esc(c.text) + '</span>' + mark + '</button>';
      }).join('');
      interactionHtml = '<div class="stack-sm">' + btns + '</div>';
    }

    const dBreakdown = (dojo.answered && dojo.mode !== 'desc' && window.FujimiReasons && dojo.choices.length >= 3)
      ? window.FujimiReasons.renderChoiceBreakdownHTML(item, dojo.choices, dojo.pickedChoice, ['A', 'B', 'C', 'D'])
      : '';
    const dReviewBar = (dojo.answered && dojo.mode !== 'desc' && window.FujimiReasons)
      ? window.FujimiReasons.renderReviewBarHTML(item.id, { wasInReview: dojo.wasInReview, isCorrect: dojo.correct, onChange: 'FujimiDojo.refreshView()' })
      : '';
    const explainHtml = dojo.answered && dojo.mode !== 'desc'
      ? '<div class="explain-box ' + (dojo.correct ? 'ok' : 'ng') + '">'
        + '<div class="explain-head">' + (dojo.correct ? '⭕ 正解！' : '❌ おしい！正解は【' + esc(item.a) + '】') + '</div>'
        + '<div class="explain-body">' + esc(item.explain || '重要な基本事項をしっかり押さえよう！') + '</div>'
        + dBreakdown
        + dReviewBar
        + '<div style="display:flex;justify-content:flex-end;margin-top:12px;">'
        + '<button class="btn btn-coral btn-lg" onclick="FujimiDojo.next()">' + (dojo.idx + 1 >= dojo.items.length ? '結果を見る →' : '次のカードへ →') + '</button>'
        + '</div></div>'
      : '';

    app.innerHTML = ''
      + '<div class="chart-card pop-in">'
      + '<div class="quiz-header">'
      + '<div>'
      + '<div style="font-size:12px;font-weight:900;color:var(--oak-dark);">' + esc(dojo.title) + '</div>'
      + '<div style="font-size:15px;font-weight:900;color:var(--ink);">カード ' + (dojo.idx + 1) + ' / ' + dojo.items.length + '（正解 ' + dojo.score + '）</div>'
      + '</div>'
      + '<div style="display:flex;gap:6px;">'
      + '<button class="btn btn-cream btn-sm" onclick="openHandbook(' + item.dept + ')">📖 No.' + item.dept + '</button>'
      + '<button class="btn btn-cream btn-sm" onclick="goLobby()">ロビーへ</button>'
      + '</div></div>'
      + '<div class="progress-track"><div class="progress-fill" style="width:' + pct + '%;"></div></div>'
      + '<div class="q-badge-row">'
      + '<span class="q-pill">🏷 ' + esc(item.printLabel) + '</span>'
      + (item.essential ? '<span class="q-pill" style="background:var(--mint-light);color:var(--mint-dark);border-color:#a7e0cb;">Essential</span>' : '')
      + (item.examLevel ? '<span class="q-pill" style="background:var(--coral-light);color:var(--coral-dark);border-color:#f2b4b0;">🔥 入試レベル</span>' : '')
      + '</div>'
      + '<h2 class="q-text">' + esc(item.q) + '</h2>'
      + interactionHtml
      + explainHtml
      + '</div>';
  }

  // 6-Department Mastery Radar Chart SVG (for Analytics Modal)
  function openAnalytics() {
    if (window.playTone) window.playTone('tap');
    const state = window.FujimiApp.state;
    const stats = state.deptStats || {};
    const labels = ['No.1 防御', 'No.2 自然', 'No.3 適応', 'No.4 記憶', 'No.5 医療', 'No.6 血液型'];
    const scores = [];
    for (let d = 1; d <= 6; d++) {
      const st = stats[d];
      const best = state.deptBest[d];
      let pct = 0;
      if (st && st.answered > 0) pct = Math.round((st.correct / st.answered) * 100);
      else if (best && best.total > 0) pct = Math.round((best.score / best.total) * 100);
      scores.push(pct);
    }

    const cx = 150, cy = 142, R = 92;
    const pt = function (i, ratio) {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / 6;
      return [cx + Math.cos(ang) * R * ratio, cy + Math.sin(ang) * R * ratio];
    };
    const polyStr = function (ratios) {
      return ratios.map(function (r, i) { const p = pt(i, r); return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    };
    const dataPoly = polyStr(scores.map(function (s) { return Math.max(0.08, s / 100); }));

    let axes = '';
    for (let i = 0; i < 6; i++) {
      const p = pt(i, 1);
      const lp = pt(i, 1.24);
      axes += '<line x1="' + cx + '" y1="' + cy + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '" stroke="#decab0" stroke-width="1.4"/>';
      axes += '<text x="' + lp[0].toFixed(1) + '" y="' + (lp[1] + 4).toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="900" fill="#462e18">' + labels[i] + ' (' + scores[i] + '%)</text>';
    }

    const svg = '<svg width="100%" viewBox="0 0 300 284" style="max-width:340px;display:block;margin:0 auto;" xmlns="http://www.w3.org/2000/svg">'
      + '<polygon points="' + polyStr([1,1,1,1,1,1]) + '" fill="#fffaf0" stroke="#d9be97" stroke-width="1.6"/>'
      + '<polygon points="' + polyStr([0.75,0.75,0.75,0.75,0.75,0.75]) + '" fill="none" stroke="#e8d8c0" stroke-width="1"/>'
      + '<polygon points="' + polyStr([0.5,0.5,0.5,0.5,0.5,0.5]) + '" fill="none" stroke="#e8d8c0" stroke-width="1"/>'
      + '<polygon points="' + polyStr([0.25,0.25,0.25,0.25,0.25,0.25]) + '" fill="none" stroke="#e8d8c0" stroke-width="1"/>'
      + axes
      + '<polygon points="' + dataPoly + '" fill="rgba(238, 130, 124, 0.36)" stroke="#c95550" stroke-width="3" stroke-linejoin="round"/>'
      + scores.map(function (s, i) {
        const p = pt(i, Math.max(0.08, s / 100));
        return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="4.5" fill="#c95550" stroke="#fff" stroke-width="1.8"/>';
      }).join('')
      + '</svg>';

    // Find weakest dept
    let weakestIdx = 0;
    for (let i = 1; i < 6; i++) if (scores[i] < scores[weakestIdx]) weakestIdx = i;
    const weakDept = window.DEPARTMENTS[weakestIdx];

    const body = document.getElementById('customModalBody');
    if (!body) return;
    body.innerHTML = ''
      + '<div class="modal-header">'
      + '<h2 class="modal-title">📊 免疫マスター 習熟度カルテ</h2>'
      + '<button class="btn btn-cream btn-sm" onclick="closeCustomModal()">✕ とじる</button>'
      + '</div>'
      + svg
      + '<div class="memo-box" style="margin-top:10px;">🩺 <strong>ふじじか先生の分析：</strong>'
      + 'いま一番伸びしろがあるのは <strong>' + esc(weakDept.name) + '（' + scores[weakestIdx] + '%）</strong> だよ！重点的に実習してSランクを狙おう！'
      + '<div style="margin-top:8px;"><button class="btn btn-coral btn-sm" onclick="closeCustomModal();FujimiBattle.startDepartment(' + weakDept.id + ')">' + esc(weakDept.name) + 'へ出動！ →</button></div>'
      + '</div>';
    document.getElementById('customModal').classList.add('open');
  }

  window.FujimiDojo = {
    openMenu: openMenu,
    start: start,
    cleanup: cleanup,
    answerChoice: answerChoice,
    flipCard: flipCard,
    gradeDesc: gradeDesc,
    next: next,
    refreshView: render,
    finishKawara: finishKawara,
    toggleAutoNext: toggleAutoNext,
    getKawaraRank: getKawaraRank,
    getKawaraRankBadgeHTML: getKawaraRankBadgeHTML,
    getKawaraPoolSize: getKawaraPoolSize,
    openAnalytics: openAnalytics
  };
})();
