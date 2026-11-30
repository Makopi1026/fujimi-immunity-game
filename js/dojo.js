// ============================================================================
// Immune Study Card Dojo (290 Excel Cards: Essential / Master / OX / Flashcards)
// + 6-Department Mastery Radar Chart Analytics
// ============================================================================
(function () {
  'use strict';

  let dojo = null;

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

  function openMenu() {
    if (window.playTone) window.playTone('tap');
    const cards = Array.isArray(window.EXCEL_CARDS) ? window.EXCEL_CARDS : [];
    const essCount = cards.filter(function (c) { return c.essential && c.format === '単語・語句'; }).length;
    const mstCount = cards.filter(function (c) { return c.format === '単語・語句'; }).length;
    const examCount = cards.filter(function (c) { return c.examLevel && c.format === '単語・語句'; }).length;
    const oxCount = cards.filter(function (c) { return c.format === '○×'; }).length;
    const descCount = cards.filter(function (c) { return c.format === '記述'; }).length;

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
      + '<div style="font-size:13px;font-weight:800;">授業の免疫学習カード全' + cards.length + '問を収録！テスト前の暗記から入試演習まで、好きなコースで10問サクッと特訓しよう！</div></div>'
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
    document.getElementById('customModal').classList.add('open');
  }

  function start(mode) {
    if (window.closeCustomModal) window.closeCustomModal();
    if (window.FujimiBattle) window.FujimiBattle.cleanup();
    if (window.FujimiPatrol) window.FujimiPatrol.stop();
    if (window.FujimiAudio) {
      window.FujimiAudio.playTone('tap');
      window.FujimiAudio.playSceneBgm('battle');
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

    if (chosen.isCorrect) {
      dojo.score += 1;
      dojo.coinsEarned += 8;
      state.totalCorrect += 1;
      state.coins = (state.coins || 0) + 8;
      state.wrongIds = state.wrongIds.filter(function (id) { return id !== item.id; });
      if (window.playTone) window.playTone('ok');
    } else {
      if (item.format === '単語・語句' && state.wrongIds.indexOf(item.id) === -1) {
        state.wrongIds.push(item.id);
      }
      if (window.playTone) window.playTone('ng');
    }
    window.FujimiApp.saveState();
    render();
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

  function render() {
    const app = document.getElementById('app');
    if (!app || !dojo) return;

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

    const explainHtml = dojo.answered && dojo.mode !== 'desc'
      ? '<div class="explain-box ' + (dojo.correct ? 'ok' : 'ng') + '">'
        + '<div class="explain-head">' + (dojo.correct ? '⭕ 正解！' : '❌ おしい！正解は【' + esc(item.a) + '】') + '</div>'
        + '<div class="explain-body">' + esc(item.explain || '重要な基本事項をしっかり押さえよう！') + '</div>'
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
    answerChoice: answerChoice,
    flipCard: flipCard,
    gradeDesc: gradeDesc,
    next: next,
    openAnalytics: openAnalytics
  };
})();
