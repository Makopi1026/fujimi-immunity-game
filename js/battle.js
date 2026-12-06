// ============================================================================
// Upgraded Battle RPG, Emergency Code-Blue Revive & ER 60s Survival
// ============================================================================
(function () {
  'use strict';

  let session = null;
  let keyHandler = null;

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function calcRank(score, total) {
    const r = total > 0 ? score / total : 0;
    if (r >= 0.9) return 'S';
    if (r >= 0.75) return 'A';
    if (r >= 0.55) return 'B';
    return 'C';
  }

  function getPartnerEffect() {
    const partner = window.FujimiApp ? window.FujimiApp.getPartnerCard() : null;
    const eff = window.FujimiAvatar
      ? window.FujimiAvatar.getCombinedBonuses()
      : ((partner && partner.effect) ? partner.effect : {});
    return {
      card: partner,
      eff: eff
    };
  }

  function buildSafeHint(q) {
    if (q.type === 'order') {
      return 'ヒント：最初は「' + q.items[0].slice(0, 18) + '…」から始まる流れを探してみよう！';
    }
    let text = q.explain || '';
    if (q.choices && q.choices[q.answer]) {
      const ans = q.choices[q.answer];
      const core = ans.split(/[（(／・]/)[0].trim();
      if (core.length >= 2 && core.length <= 14) {
        text = text.split(core).join('【〇〇】');
      }
    }
    return 'ふじじかヒント（' + q.tag + '）：' + text.slice(0, 68) + (text.length > 68 ? '…' : '');
  }

  // Convert Excel 4-choice cards into quiz format for extended ER / Master pools
  function getExcelChoiceQuestions(filterFn) {
    if (!Array.isArray(window.EXCEL_CARDS)) return [];
    return window.EXCEL_CARDS.filter(function (c) {
      if (c.format !== '単語・語句' || !Array.isArray(c.distractors) || c.distractors.length < 3) return false;
      return filterFn ? filterFn(c) : true;
    }).map(function (c) {
      return {
        id: c.id,
        dept: c.dept,
        type: 'choice',
        tag: (c.examLevel ? '入試 ' : '') + c.printLabel,
        q: c.q,
        choices: [c.a, c.distractors[0], c.distractors[1], c.distractors[2]],
        answer: 0,
        explain: c.explain || ('正解は【' + c.a + '】です。')
      };
    });
  }

  function getExcelOxQuestions() {
    if (!Array.isArray(window.EXCEL_CARDS)) return [];
    return window.EXCEL_CARDS.filter(function (c) {
      return c.format === '○×';
    }).map(function (c) {
      const isO = String(c.a || '').indexOf('○') !== -1 || String(c.a || '').indexOf('◯') !== -1;
      return {
        id: c.id,
        dept: c.dept,
        type: 'choice',
        isOx: true,
        tag: (c.examLevel ? '入試 ' : '') + c.printLabel + '（○×）',
        q: c.q,
        choices: ['⭕ 正しい（○）', '❌ まちがい（×）'],
        answer: isO ? 0 : 1,
        explain: c.explain || ('正解は【' + c.a + '】です。')
      };
    });
  }

  function clearSessionTimers() {
    if (session && session.timerId) {
      clearInterval(session.timerId);
      session.timerId = null;
    }
    if (session && session.autoNextId) {
      clearTimeout(session.autoNextId);
      session.autoNextId = null;
    }
    if (keyHandler) {
      window.removeEventListener('keydown', keyHandler);
      keyHandler = null;
    }
  }

  function cleanup() {
    clearSessionTimers();
    session = null;
  }

  function isActive() {
    return !!session;
  }

  function startDepartment(deptId) {
    const dept = window.DEPARTMENTS.find(function (d) { return d.id === deptId; });
    if (!dept) return;
    const list = window.QUESTIONS.filter(function (q) { return q.dept === deptId; });
    if (list.length === 0) return;
    if (window.playTone) window.playTone('tap');
    startSession({
      mode: 'dept',
      deptId: deptId,
      bossKey: deptId,
      bgmScene: 'battle',
      title: dept.name,
      subtitle: dept.no + ' ／ ' + dept.subtitle,
      questions: list,
      skills: { fifty: 2, hint: 2, heal: 1 }
    });
  }

  function startReview() {
    const state = window.FujimiApp.state;
    const excelMap = {};
    getExcelChoiceQuestions().forEach(function (q) { excelMap[q.id] = q; });
    getExcelOxQuestions().forEach(function (q) { excelMap[q.id] = q; });
    const list = [];
    state.wrongIds.forEach(function (id) {
      const found = window.QUESTIONS.find(function (q) { return q.id === id; }) || excelMap[id];
      if (found) list.push(found);
    });
    if (list.length === 0) return;
    if (window.playTone) window.playTone('tap');
    startSession({
      mode: 'review',
      deptId: null,
      bossKey: 'review',
      bgmScene: 'battle',
      title: '🩹 要再診カルテ（弱点克服）',
      subtitle: '正解で完治（🔒固定した問題は正解してもそのまま残ります）',
      questions: shuffle(list),
      skills: { fifty: 2, hint: 2, heal: 1 }
    });
  }

  function startExam() {
    const list = shuffle(window.QUESTIONS).slice(0, 15);
    if (window.playTone) window.playTone('fanfare');
    startSession({
      mode: 'exam',
      deptId: null,
      bossKey: 'exam',
      bgmScene: 'boss',
      title: '🎓 総合臨床試験（全範囲15問）',
      subtitle: '最終ボス「スーパー病原体 X」を撃破せよ！（80%以上で合格）',
      questions: list,
      skills: { fifty: 1, hint: 1, heal: 1 }
    });
  }

  function startERSurvival(useMasterPool) {
    const basePool = window.QUESTIONS.filter(function (q) { return q.type === 'choice' && !q.visual; });
    const extPool = useMasterPool
      ? getExcelChoiceQuestions()
      : getExcelChoiceQuestions(function (c) { return c.essential; });
    const choicePool = shuffle(basePool.concat(extPool));
    if (window.playTone) window.playTone('fanfare');
    startSession({
      mode: 'er',
      deptId: null,
      bossKey: 'er',
      bgmScene: 'er',
      title: useMasterPool ? '🚑 ER 60秒サバイバル（Master全問）' : '🚑 救急外来 ER 60秒サバイバル',
      subtitle: '正解で＋3秒＆コンボUP ／ 不正解で−5秒！',
      questions: choicePool,
      skills: { fifty: 2, hint: 2, heal: 0 },
      timeLeft: 60,
      maxTime: 60
    });
  }

  function startSession(cfg) {
    clearSessionTimers();
    if (window.FujimiPatrol) window.FujimiPatrol.stop();
    if (window.FujimiAudio) window.FujimiAudio.playSceneBgm(cfg.bgmScene || 'battle');

    const pInfo = getPartnerEffect();
    const eff = pInfo.eff;
    const totalQ = cfg.questions.length;
    const baseMaxHearts = 5 + (eff.extraMaxHeart || 0);

    session = {
      mode: cfg.mode,
      deptId: cfg.deptId,
      bossKey: cfg.bossKey,
      bgmScene: cfg.bgmScene || 'battle',
      title: cfg.title,
      subtitle: cfg.subtitle,
      questions: cfg.questions,
      idx: 0,
      score: 0,
      answeredCount: 0,
      combo: 0,
      maxCombo: 0,
      coinsEarned: 0,
      hearts: baseMaxHearts,
      maxHearts: baseMaxHearts,
      tookDamage: false,
      shieldLeft: eff.shieldCount || 0,
      reviveUsed: false,
      inRevive: false,
      reviveQ: null,
      failedOut: false,
      bossPhase2: false,
      enemyMaxHp: Math.max(100, totalQ * 100),
      enemyHp: Math.max(100, totalQ * 100),
      skills: {
        fifty: (cfg.skills.fifty || 0) + (eff.extraFifty || 0),
        hint: (cfg.skills.hint || 0) + (eff.extraHint || 0),
        heal: (cfg.skills.heal || 0) + (eff.extraHeal || 0)
      },
      timeLeft: cfg.timeLeft || 0,
      maxTime: cfg.maxTime || 60,
      erScore: 0,
      timerId: null,
      autoNextId: null,
      finished: false,
      current: null,
      lastEffect: null
    };

    prepareQuestionState();
    renderQuizView();
    window.scrollTo({ top: 0, behavior: 'smooth' });

    keyHandler = function (e) {
      if (!session || session.finished) return;
      if (document.querySelector('.modal-backdrop.open')) return;
      if (session.inRevive && session.reviveQ) {
        if (!session.reviveQ.answered && ['1', '2', '3', '4'].indexOf(e.key) !== -1) {
          answerRevive(parseInt(e.key, 10) - 1);
        }
        return;
      }
      const cur = session.current;
      if (!cur) return;
      if (!cur.answered && cur.q.type === 'choice' && ['1', '2', '3', '4'].indexOf(e.key) !== -1) {
        const idx = parseInt(e.key, 10) - 1;
        if (cur.eliminated.indexOf(idx) === -1) answerChoice(idx);
      } else if (cur.answered && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        nextQuestion();
      }
    };
    window.addEventListener('keydown', keyHandler);

    if (session.mode === 'er') {
      session.timerId = setInterval(function () {
        if (!session || session.mode !== 'er' || session.finished) return;
        if (session.current && session.current.answered) return;
        session.timeLeft = Math.max(0, +(session.timeLeft - 0.1).toFixed(1));
        const tText = document.getElementById('erTimeText');
        const tFill = document.getElementById('erTimerFill');
        if (tText) tText.textContent = session.timeLeft.toFixed(1) + '秒';
        if (tFill) tFill.style.width = Math.min(100, (session.timeLeft / session.maxTime) * 100) + '%';
        if (session.timeLeft <= 0) {
          finishSession();
        }
      }, 100);
    }
  }

  function prepareQuestionState() {
    if (!session) return;
    if (session.mode === 'er' && session.idx >= session.questions.length) {
      session.questions = session.questions.concat(shuffle(window.QUESTIONS.filter(function (q) { return q.type === 'choice' && !q.visual; })));
    }
    const q = session.questions[session.idx];
    if (!q) return;

    const labId = 'q_' + session.idx + '_' + q.id;
    if (window.FujimiLabs) window.FujimiLabs.resetLabState(labId);

    if (q.type === 'order') {
      const pool = shuffle(q.items.map(function (text, origIdx) { return { text: text, origIdx: origIdx }; }));
      session.current = {
        q: q,
        labId: labId,
        answered: false,
        correct: false,
        pool: pool,
        picked: [],
        hintShown: false,
        eliminated: []
      };
    } else {
      const shuffledChoices = q.isOx
        ? q.choices.map(function (text, origIdx) { return { text: text, isCorrect: origIdx === q.answer }; })
        : shuffle(q.choices.map(function (text, origIdx) {
            return { text: text, isCorrect: origIdx === q.answer };
          }));
      session.current = {
        q: q,
        labId: labId,
        answered: false,
        correct: false,
        choices: shuffledChoices,
        pickedIdx: -1,
        hintShown: false,
        eliminated: []
      };
    }
  }

  // Trigger Emergency Code-Blue Revive when Hearts hit 0!
  function triggerCodeBlueRevive() {
    session.inRevive = true;
    session.reviveUsed = true;
    if (window.playTone) window.playTone('bossWarn');

    const pool = getExcelChoiceQuestions(function (c) { return c.essential && c.scope === '基礎'; });
    const fallbackPool = window.QUESTIONS.filter(function (q) { return q.type === 'choice' && !q.visual; });
    const list = pool.length > 0 ? pool : fallbackPool;
    const q = list[Math.floor(Math.random() * list.length)];
    const choices = shuffle(q.choices.map(function (text, idx) {
      return { text: text, isCorrect: idx === q.answer };
    }));
    session.reviveQ = { q: q, choices: choices, answered: false, correct: false, picked: -1 };
    renderQuizView();
  }

  function answerRevive(choiceIdx) {
    if (!session || !session.inRevive || !session.reviveQ || session.reviveQ.answered) return;
    const rq = session.reviveQ;
    const chosen = rq.choices[choiceIdx];
    if (!chosen) return;
    rq.answered = true;
    rq.picked = choiceIdx;
    rq.correct = chosen.isCorrect;
    if (window.FujimiApp && window.FujimiApp.applyReviewOutcome) {
      const revRes = window.FujimiApp.applyReviewOutcome(rq.q.id, chosen.isCorrect, true);
      rq.wasInReview = revRes.wasInReview;
      window.FujimiApp.saveState();
    }

    if (chosen.isCorrect) {
      session.hearts = 2;
      if (window.playTone) window.playTone('heal');
    } else {
      session.failedOut = true;
      if (window.playTone) window.playTone('ng');
    }
    renderQuizView();
  }

  function finishReviveStep() {
    if (!session || !session.reviveQ) return;
    const ok = session.reviveQ.correct;
    session.inRevive = false;
    session.reviveQ = null;
    if (!ok) {
      finishSession();
      return;
    }
    if (session.idx + 1 >= session.questions.length) {
      finishSession();
      return;
    }
    session.idx += 1;
    session.lastEffect = null;
    prepareQuestionState();
    renderQuizView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderQuizView() {
    if (!session || !session.current) return;
    const app = document.getElementById('app');
    if (!app) return;

    // Emergency Code-Blue Revive Screen!
    if (session.inRevive && session.reviveQ) {
      const rq = session.reviveQ;
      const letters = ['A', 'B', 'C', 'D'];
      const choicesHtml = rq.choices.map(function (c, i) {
        let cls = 'choice-btn';
        let mark = '';
        if (rq.answered) {
          if (c.isCorrect) { cls += ' correct'; mark = '<span style="font-size:18px;">⭕</span>'; }
          else if (rq.picked === i) { cls += ' wrong'; mark = '<span style="font-size:18px;">❌</span>'; }
          else cls += ' dimmed';
        }
        return '<button class="' + cls + '" ' + (rq.answered ? 'disabled' : 'onclick="FujimiBattle.answerRevive(' + i + ')"') + '>'
          + '<span class="choice-letter">' + letters[i] + '</span>'
          + '<span class="choice-text">' + esc(c.text) + '</span>' + mark + '</button>';
      }).join('');

      app.innerHTML = ''
        + '<div class="chart-card code-blue-card pop-in">'
        + '<div class="code-blue-banner">🚨 CODE BLUE — 緊急蘇生（AED）チャレンジ！ 🚨</div>'
        + '<div class="sensei-bar" style="border-color:var(--coral);background:#fff5f5;">'
        + '<div>' + window.FujimiArt.getFujijikaHTML(rq.answered ? (rq.correct ? 'happy' : 'worried') : 'worried', 78) + '</div>'
        + '<div style="flex:1;">'
        + '<div class="speech-speaker">🩺 ふじじか先生（緊急指令）</div>'
        + '<div style="font-size:13.5px;font-weight:900;color:var(--coral-dark);">'
        + (rq.answered
          ? (rq.correct ? '奇跡の蘇生成功！！バイタル ❤️×2 で実習に復帰しよう！' : 'バイタル回復ならず…いったんカルテを見直して再挑戦しよう！')
          : '患者バイタルが 0 になってしまった！この緊急救命クイズに正解すれば ❤️×2 で奇跡の復活ができるよ！（1バトル1回限り）')
        + '</div></div></div>'
        + '<h2 class="q-text">' + esc(rq.q.q) + '</h2>'
        + '<div class="stack-sm">' + choicesHtml + '</div>'
        + (rq.answered
          ? '<div class="explain-box ' + (rq.correct ? 'ok' : 'ng') + '">'
            + '<div class="explain-head">' + (rq.correct ? '⚡ 蘇生成功！バイタル ❤️×2 回復！' : '💔 救命失敗… 治療を一時中断します') + '</div>'
            + '<div class="explain-body">' + esc(rq.q.explain) + '</div>'
            + (window.FujimiReasons ? window.FujimiReasons.renderChoiceBreakdownHTML(rq.q, rq.choices, rq.picked, letters) : '')
            + (window.FujimiReasons ? window.FujimiReasons.renderReviewBarHTML(rq.q.id, { wasInReview: rq.wasInReview, isCorrect: rq.correct, onChange: 'FujimiBattle.rerender()' }) : '')
            + '<div style="display:flex;justify-content:flex-end;margin-top:12px;">'
            + '<button class="btn ' + (rq.correct ? 'btn-mint' : 'btn-coral') + ' btn-lg" onclick="FujimiBattle.finishReviveStep()">'
            + (rq.correct ? 'バトルへ復帰する！ →' : '結果を確認する →') + '</button>'
            + '</div></div>'
          : '')
        + '</div>';
      return;
    }

    const cur = session.current;
    const q = cur.q;
    const boss = window.BOSS_PROFILES[session.bossKey] || window.BOSS_PROFILES[1];
    const pInfo = getPartnerEffect();
    const feverMin = pInfo.eff.feverThreshold || 3;
    const isER = session.mode === 'er';
    const isFever = session.combo >= feverMin;
    const isPinch = !isER && session.hearts <= 2;

    const progressPct = isER
      ? Math.min(100, (session.timeLeft / session.maxTime) * 100)
      : Math.round(((session.idx + (cur.answered ? 1 : 0)) / session.questions.length) * 100);

    let senseiMood = isPinch ? 'worried' : 'normal';
    let senseiMsg = isPinch
      ? '⚠️ バイタル低下中！緊急回復やヒントスキルも使って慎重に診断しよう！'
      : 'カルテをよく読んで、もっとも適切な答えをタップして選ぼう！';

    if (cur.answered) {
      if (cur.correct) {
        senseiMood = isFever ? 'celebrate' : 'happy';
        senseiMsg = isFever
          ? '🔥 二次応答フィーバー！記憶細胞フル稼働でクリティカル＆報酬アップ！'
          : '✨ ナイス診断！病原体に強烈な免疫攻撃がヒットしたよ！';
      } else {
        senseiMood = 'worried';
        senseiMsg = session.lastEffect && session.lastEffect.shielded
          ? '🩹 防御バリアが発動！バイタルを守り切ったよ！解説を押さえよう！'
          : 'ドンマイ！今の解説を要再診カルテに記録したよ。次で挽回しよう！';
      }
    } else if (isER) {
      senseiMsg = '救急外来はスピード勝負！正解で＋' + (3 + (pInfo.eff.erExtraSec || 0)) + '秒＆コンボ倍率アップ！';
    } else if (isFever) {
      senseiMood = 'happy';
      senseiMsg = '🔥 ' + session.combo + '連続正解中！このまま二次応答フィーバーでボスを撃破しよう！';
    }

    let heartsHtml = '';
    for (let h = 0; h < session.maxHearts; h++) {
      heartsHtml += '<span class="heart-icon ' + (h < session.hearts ? 'alive' : 'lost') + '">❤️</span>';
    }

    const enemyHpPct = Math.max(0, Math.round((session.enemyHp / session.enemyMaxHp) * 100));
    let dmgPopHtml = '';
    let bossHitCls = '';
    let slashFxHtml = '';
    let arenaFlashCls = '';
    if (cur.answered && session.lastEffect) {
      if (session.lastEffect.kind === 'enemy') {
        dmgPopHtml = '<div class="damage-pop ' + (isFever ? 'is-crit' : '') + '">' + esc(session.lastEffect.text) + '</div>';
        bossHitCls = 'shake-hit boss-flash';
        slashFxHtml = '<div class="slash-fx ' + (isFever ? 'crit-fx' : '') + '"></div>';
      } else if (session.lastEffect.shielded) {
        dmgPopHtml = '<div class="damage-pop shield-pop">' + esc(session.lastEffect.text) + '</div>';
      } else {
        dmgPopHtml = '<div class="damage-pop ally-dmg">' + esc(session.lastEffect.text) + '</div>';
        arenaFlashCls = 'arena-hit-red';
      }
    }

    const comboHtml = session.combo >= 2
      ? '<span class="combo-pill">🔥 ' + session.combo + ' COMBO</span>'
        + (isFever ? '<span class="fever-banner">⚡ 二次応答FEVER</span>' : '')
      : '';

    const partnerIsMaster = !!(pInfo.card && window.FujimiAvatar && window.FujimiAvatar.isMasterCard(pInfo.card.id));
    const partnerChipHtml = pInfo.card
      ? '<div class="partner-mini-chip' + (partnerIsMaster ? ' is-master-pill' : '') + '" title="' + esc(pInfo.card.skillName + '：' + (window.FujimiAvatar ? window.FujimiAvatar.getMasterSkillDesc(pInfo.card, partnerIsMaster, 'partner') : pInfo.card.skillDesc)) + '">'
        + '<span class="partner-mini-art">' + window.FujimiArt.getCardArtHTML(pInfo.card, 28, '', partnerIsMaster) + '</span>'
        + '<span>' + (partnerIsMaster ? '👑 ✨' + esc(pInfo.card.name) + '【極】' : ('🤝 ' + esc(pInfo.card.name))) + '：' + esc(pInfo.card.skillName) + '</span>'
        + '</div>'
      : '';

    const myAvatarMood = cur.answered ? (cur.correct ? 'sparkle' : 'worried') : (isPinch ? 'worried' : null);
    const myAvatarHtml = window.FujimiAvatar
      ? '<div class="battle-avatar-wrap">' + window.FujimiAvatar.render(76, { moodOverride: myAvatarMood }) + '</div>'
      : '';

    const arenaLeft = isER
      ? '<div class="battle-side">'
        + '<div class="battle-player-row">' + myAvatarHtml + '<div style="flex:1;min-width:0;">'
        + '<div style="font-size:12.5px;font-weight:900;color:var(--coral-dark);">⏱ 残り：<span id="erTimeText">' + session.timeLeft.toFixed(1) + '秒</span></div>'
        + '<div class="hp-track"><div class="hp-fill-timer" id="erTimerFill" style="width:' + Math.min(100, (session.timeLeft / session.maxTime) * 100) + '%;"></div></div>'
        + '<div style="font-size:12px;font-weight:900;color:var(--oak-dark);margin-top:2px;">⭐ ' + session.erScore + ' pt ／ 正解 ' + session.score + '人</div>'
        + '</div></div>'
        + partnerChipHtml
        + '</div>'
      : '<div class="battle-side">'
        + '<div class="battle-player-row">' + myAvatarHtml + '<div style="flex:1;min-width:0;">'
        + '<div style="font-size:12px;font-weight:900;color:' + (isPinch ? 'var(--coral-dark)' : 'var(--oak-dark)') + ';">'
        + (isPinch ? '🚨 バイタル危険！' : '🩺 あなた（実習生）')
        + (session.shieldLeft > 0 ? ' <span class="shield-badge">🩹×' + session.shieldLeft + '</span>' : '')
        + '</div>'
        + '<div class="hearts-row ' + (isPinch ? 'vital-pulse' : '') + '">' + heartsHtml + '</div>'
        + '<div style="font-size:11.5px;font-weight:800;color:var(--ink-soft);">獲得：🪙 +' + session.coinsEarned + ' IP</div>'
        + '</div></div>'
        + partnerChipHtml
        + '</div>';

    const arenaRight = isER
      ? '<div class="battle-side" style="align-items:flex-end;">'
        + '<div style="display:flex;align-items:center;gap:10px;">'
        + '<div style="text-align:right;">'
        + '<div style="font-size:13.5px;font-weight:900;color:var(--ink);">' + esc(boss.name) + '</div>'
        + '<div style="font-size:11.5px;font-weight:800;color:var(--ink-soft);">撃退数：' + session.score + ' 体</div>'
        + '</div>'
        + '<div class="boss-portrait-wrap ' + bossHitCls + '">' + window.FujimiArt.getBossHTML(session.bossKey, 80) + '</div>'
        + '</div></div>'
      : '<div class="battle-side">'
        + '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">'
        + '<div style="flex:1;">'
        + '<div style="font-size:13px;font-weight:900;color:var(--ink);">👾 ' + esc(boss.name) + (session.bossPhase2 ? ' <span class="rage-tag">本気!</span>' : '') + '</div>'
        + '<div class="hp-track"><div class="hp-fill-enemy" style="width:' + enemyHpPct + '%;"></div></div>'
        + '<div style="font-size:11px;font-weight:800;color:var(--ink-soft);margin-top:2px;">HP ' + session.enemyHp + ' / ' + session.enemyMaxHp + '</div>'
        + '</div>'
        + '<div class="boss-portrait-wrap ' + bossHitCls + '">' + window.FujimiArt.getBossHTML(session.bossKey, 84) + '</div>'
        + '</div></div>';

    // Clinical Skills Bar
    const can5050 = !cur.answered && q.type === 'choice' && session.skills.fifty > 0 && cur.eliminated.length === 0;
    const canHint = !cur.answered && session.skills.hint > 0 && !cur.hintShown;
    const canHeal = !isER && !cur.answered && session.skills.heal > 0 && session.hearts < session.maxHearts;

    const skillBarHtml = '<div class="skill-bar">'
      + '<span style="font-size:11.5px;font-weight:900;color:var(--oak-dark);">⚡ 臨床スキル：</span>'
      + '<button class="skill-btn" onclick="FujimiBattle.useSkill5050()" ' + (can5050 ? '' : 'disabled') + '>🔬 50:50スキャン (残' + session.skills.fifty + ')</button>'
      + '<button class="skill-btn" onclick="FujimiBattle.useSkillHint()" ' + (canHint ? '' : 'disabled') + '>💡 ふじじかヒント (残' + session.skills.hint + ')</button>'
      + (!isER ? '<button class="skill-btn" onclick="FujimiBattle.useSkillHeal()" ' + (canHeal ? '' : 'disabled') + '>💉 緊急回復 (残' + session.skills.heal + ')</button>' : '')
      + '</div>';

    const hintHtml = cur.hintShown ? '<div class="hint-banner">💡 ' + esc(buildSafeHint(q)) + '</div>' : '';

    // Question Input Area
    let interactionHtml = '';
    if (q.type === 'order') {
      const pickedRows = cur.picked.map(function (poolIdx, pos) {
        const item = cur.pool[poolIdx];
        let cls = 'order-picked';
        if (cur.answered) cls += (item.origIdx === pos) ? ' is-right' : ' is-wrong';
        const attr = cur.answered ? 'disabled' : 'onclick="FujimiBattle.removeOrderItem(' + pos + ')"';
        return '<button class="' + cls + '" ' + attr + '>'
          + '<span class="order-num">' + (pos + 1) + '</span>'
          + '<span style="flex:1;">' + esc(item.text) + '</span>'
          + (cur.answered ? '' : '<span style="font-size:11px;color:var(--ink-soft);">戻す</span>')
          + '</button>';
      }).join('');

      const poolButtons = cur.pool.map(function (item, poolIdx) {
        const used = cur.picked.indexOf(poolIdx) !== -1;
        const attr = (used || cur.answered) ? 'disabled' : 'onclick="FujimiBattle.pickOrderItem(' + poolIdx + ')"';
        return '<button class="order-chip ' + (used ? 'used' : '') + '" ' + attr + '>' + esc(item.text) + '</button>';
      }).join('');

      const canSubmit = !cur.answered && cur.picked.length === q.items.length;
      interactionHtml = '<div class="stack-md">'
        + '<div class="order-slot-box">'
        + '<div style="font-size:12px;font-weight:900;color:var(--oak-dark);margin-bottom:8px;">📋 並べた順番（' + cur.picked.length + ' / ' + q.items.length + ' ステップ）</div>'
        + (pickedRows ? '<div class="stack-sm">' + pickedRows + '</div>' : '<div style="font-size:12.5px;font-weight:800;color:var(--ink-soft);padding:6px 2px;">下のカードから順番にタップして並べてね！</div>')
        + '</div>'
        + '<div class="stack-sm">' + poolButtons + '</div>'
        + (!cur.answered
          ? '<div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;">'
            + '<button class="btn btn-cream btn-sm" onclick="FujimiBattle.resetOrderItems()" ' + (cur.picked.length === 0 ? 'disabled' : '') + '>やり直す</button>'
            + '<button class="btn btn-coral" onclick="FujimiBattle.submitOrder()" ' + (canSubmit ? '' : 'disabled') + '>この順番で決定！</button>'
            + '</div>'
          : '')
        + '</div>';
    } else {
      const letters = cur.choices.length === 2 ? ['○', '×'] : ['A', 'B', 'C', 'D'];
      const choiceButtons = cur.choices.map(function (c, i) {
        let cls = 'choice-btn';
        let mark = '';
        const isElim = cur.eliminated.indexOf(i) !== -1;
        if (cur.answered) {
          if (c.isCorrect) { cls += ' correct'; mark = '<span style="font-size:18px;">⭕</span>'; }
          else if (cur.pickedIdx === i) { cls += ' wrong'; mark = '<span style="font-size:18px;">❌</span>'; }
          else cls += ' dimmed';
        } else if (isElim) {
          cls += ' eliminated';
        }
        const attr = (cur.answered || isElim) ? 'disabled' : 'onclick="FujimiBattle.answerChoice(' + i + ')"';
        return '<button class="' + cls + '" ' + attr + '>'
          + '<span class="choice-letter">' + letters[i] + '</span>'
          + '<span class="choice-text">' + esc(c.text) + '</span>'
          + mark
          + '</button>';
      }).join('');
      interactionHtml = '<div class="stack-sm">' + choiceButtons + '</div>';
    }

    let explainHtml = '';
    if (cur.answered) {
      let correctOrderHtml = '';
      if (q.type === 'order' && !cur.correct) {
        correctOrderHtml = '<div style="margin-top:8px;padding:9px 11px;background:rgba(255,255,255,0.75);border-radius:10px;font-size:12.5px;">'
          + '<strong>✅ 正しい順番：</strong><br>'
          + q.items.map(function (t, idx) { return (idx + 1) + '. ' + esc(t); }).join('<br>')
          + '</div>';
      }
      const needRevive = !isER && session.hearts <= 0 && !session.reviveUsed;
      const isDead = !isER && session.hearts <= 0 && session.reviveUsed;
      const isLast = !isER && (session.idx + 1 >= session.questions.length);
      const nextLabel = needRevive
        ? '🚨 緊急蘇生チャレンジへ！ →'
        : (isDead ? '治療結果を見る →' : (isLast ? '実習結果を見る →' : '次の問題へ →'));

      const breakdownHtml = (!isER && q.type === 'choice' && window.FujimiReasons)
        ? window.FujimiReasons.renderChoiceBreakdownHTML(q, cur.choices, cur.pickedIdx, cur.choices.length === 2 ? ['○', '×'] : ['A', 'B', 'C', 'D'])
        : '';
      const reviewBarHtml = (!isER && window.FujimiReasons)
        ? window.FujimiReasons.renderReviewBarHTML(q.id, { wasInReview: cur.wasInReview, isCorrect: cur.correct, onChange: 'FujimiBattle.rerender()' })
        : '';

      explainHtml = '<div class="explain-box ' + (cur.correct ? 'ok' : 'ng') + '">'
        + '<div class="explain-head">' + (cur.correct ? '⭕ 正解！お見事！' : '❌ おしい！ここを押さえよう') + '</div>'
        + '<div class="explain-body">' + esc(q.explain) + correctOrderHtml + '</div>'
        + breakdownHtml
        + reviewBarHtml
        + '<div style="display:flex;justify-content:flex-end;margin-top:12px;">'
        + '<button class="btn btn-coral btn-lg" onclick="FujimiBattle.nextQuestion()">' + nextLabel + '</button>'
        + '</div></div>';
    }

    const counterLabel = isER
      ? ('第 ' + (session.idx + 1) + ' 問（ERサバイバル）')
      : ('第 ' + (session.idx + 1) + ' / ' + session.questions.length + ' 問');

    app.innerHTML = ''
      + '<div class="chart-card">'
      + '<div class="quiz-header">'
      + '<div>'
      + '<div style="font-size:12px;font-weight:900;color:var(--oak-dark);">' + esc(session.title) + '</div>'
      + '<div style="font-size:14.5px;font-weight:900;color:var(--ink);">' + counterLabel + ' ' + comboHtml + '</div>'
      + '</div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;">'
      + '<button class="btn btn-cream btn-sm" onclick="openHandbook(' + q.dept + ')">📖 プリントNo.' + q.dept + '</button>'
      + '<button class="btn btn-cream btn-sm" onclick="goLobby()">ロビーへ</button>'
      + '</div>'
      + '</div>'

      + '<div class="progress-track"><div class="progress-fill" style="width:' + progressPct + '%;"></div></div>'

      + '<div class="battle-arena battle-arena-clinic ' + (isFever ? 'fever-mode ' : '') + (isPinch ? 'pinch-mode ' : '') + arenaFlashCls + '">'
      + slashFxHtml
      + dmgPopHtml
      + '<div class="battle-grid">'
      + arenaLeft
      + '<div class="vs-medallion">VS</div>'
      + arenaRight
      + '</div>'
      + '</div>'

      + '<div class="sensei-bar">'
      + '<div>' + window.FujimiArt.getFujijikaHTML(senseiMood, 68) + '</div>'
      + '<div style="flex:1;">'
      + '<div class="speech-speaker">🩺 ふじじか先生</div>'
      + '<div style="font-size:13px;font-weight:800;color:var(--ink);">' + esc(senseiMsg) + '</div>'
      + '</div>'
      + '</div>'

      + skillBarHtml
      + hintHtml

      + '<div class="q-badge-row">'
      + '<span class="q-pill">🏷 ' + esc(q.tag) + '</span>'
      + '<span class="q-pill" style="background:var(--sky-light);color:var(--sky-dark);border-color:#b7daf0;">プリント No.' + q.dept + '</span>'
      + '</div>'
      + '<h2 class="q-text">' + esc(q.q) + '</h2>'
      + (q.visual && window.FujimiLabs ? window.FujimiLabs.renderVisual(q.visual, cur.labId, cur.answered) : '')
      + interactionHtml
      + explainHtml
      + '</div>';
  }

  function recordAnswerOutcome(isCorrect, q) {
    const state = window.FujimiApp.state;
    const pInfo = getPartnerEffect();
    const eff = pInfo.eff;
    const feverMin = eff.feverThreshold || 3;

    session.answeredCount += 1;
    state.totalAnswered += 1;
    window.FujimiApp.recordDeptStat(q.dept, isCorrect);
    const revRes = window.FujimiApp.applyReviewOutcome
      ? window.FujimiApp.applyReviewOutcome(q.id, isCorrect, true)
      : { wasInReview: false };
    if (session.current) session.current.wasInReview = revRes.wasInReview;

    if (isCorrect) {
      session.score += 1;
      session.combo += 1;
      if (session.combo > session.maxCombo) session.maxCombo = session.combo;
      state.totalCorrect += 1;

      const isFever = session.combo >= feverMin;
      let dmg = 100 + Math.min(session.combo - 1, 5) * 20;
      if (eff.firstStrikeDmg && session.idx < 2) dmg = Math.round(dmg * (1 + eff.firstStrikeDmg));
      if (eff.dmgMult) dmg = Math.round(dmg * eff.dmgMult);
      if (isFever && eff.critDmgMult) dmg = Math.round(dmg * eff.critDmgMult);
      session.enemyHp = Math.max(0, session.enemyHp - dmg);

      // Dramatic Boss Phase 2 BGM Escalation when boss HP drops <= 35%
      if (!session.bossPhase2 && session.mode === 'dept' && session.enemyHp > 0 && (session.enemyHp / session.enemyMaxHp) <= 0.35) {
        session.bossPhase2 = true;
        if (window.FujimiAudio) window.FujimiAudio.playSceneBgm('boss');
      }

      const feverMult = eff.feverCoinMult || 2;
      let coinGain = Math.round((isFever ? 10 * feverMult : 10) + (eff.bonusCoinPerHit || 0));
      if (eff.coinMult) coinGain = Math.round(coinGain * eff.coinMult);
      session.coinsEarned += coinGain;
      state.coins = (state.coins || 0) + coinGain;

      if (session.mode === 'er') {
        const pts = 100 + session.combo * 25;
        const secBonus = 3 + (eff.erExtraSec || 0);
        session.erScore += pts;
        session.timeLeft = Math.min(75, +(session.timeLeft + secBonus).toFixed(1));
        session.lastEffect = { kind: 'enemy', text: '⚡ +' + pts + 'pt ／ +' + secBonus + '秒!' };
      } else {
        session.lastEffect = { kind: 'enemy', text: (isFever ? '🔥 CRIT! -' : '⚔️ -') + dmg };
      }
      if (window.playTone) window.playTone(isFever ? 'crit' : 'ok');
    } else {
      session.combo = 0;
      if (session.mode === 'er') {
        session.timeLeft = Math.max(0, +(session.timeLeft - 5).toFixed(1));
        session.lastEffect = { kind: 'ally', text: '💥 -5秒!' };
        if (window.playTone) window.playTone('ng');
      } else if (session.shieldLeft > 0) {
        session.shieldLeft -= 1;
        session.lastEffect = { kind: 'ally', shielded: true, text: '🩹 防御バリアでガード！' };
        if (window.playTone) window.playTone('shield');
      } else {
        session.tookDamage = true;
        session.hearts = Math.max(0, session.hearts - 1);
        session.lastEffect = { kind: 'ally', text: '💥 ♥ -1' };
        if (window.playTone) window.playTone(session.hearts <= 2 ? 'heartbeat' : 'ng');
      }
    }
    window.FujimiApp.saveState();
  }

  function answerChoice(idx) {
    if (!session || !session.current || session.current.answered) return;
    const cur = session.current;
    const chosen = cur.choices[idx];
    if (!chosen) return;

    cur.answered = true;
    cur.pickedIdx = idx;
    cur.correct = chosen.isCorrect;

    recordAnswerOutcome(chosen.isCorrect, cur.q);
    renderQuizView();

    if (session.mode === 'er') {
      if (session.timeLeft <= 0) {
        session.autoNextId = setTimeout(function () { finishSession(); }, 700);
      } else if (chosen.isCorrect) {
        session.autoNextId = setTimeout(function () { nextQuestion(); }, 650);
      }
    }
  }

  function pickOrderItem(poolIdx) {
    if (!session || !session.current || session.current.answered) return;
    const cur = session.current;
    if (cur.picked.indexOf(poolIdx) !== -1) return;
    if (window.playTone) window.playTone('tap');
    cur.picked.push(poolIdx);
    renderQuizView();
  }

  function removeOrderItem(pickedPos) {
    if (!session || !session.current || session.current.answered) return;
    if (window.playTone) window.playTone('tap');
    session.current.picked.splice(pickedPos, 1);
    renderQuizView();
  }

  function resetOrderItems() {
    if (!session || !session.current || session.current.answered) return;
    if (window.playTone) window.playTone('tap');
    session.current.picked = [];
    renderQuizView();
  }

  function submitOrder() {
    if (!session || !session.current || session.current.answered) return;
    const cur = session.current;
    if (cur.picked.length !== cur.q.items.length) return;
    const isCorrect = cur.picked.every(function (poolIdx, pos) { return cur.pool[poolIdx].origIdx === pos; });
    cur.answered = true;
    cur.correct = isCorrect;
    recordAnswerOutcome(isCorrect, cur.q);
    renderQuizView();
  }

  function useSkill5050() {
    if (!session || !session.current || session.current.answered) return;
    const cur = session.current;
    if (cur.q.type !== 'choice' || !cur.choices || cur.choices.length < 4 || session.skills.fifty <= 0 || cur.eliminated.length > 0) return;
    const wrongIndices = [];
    for (let i = 0; i < cur.choices.length; i++) {
      if (!cur.choices[i].isCorrect) wrongIndices.push(i);
    }
    cur.eliminated = shuffle(wrongIndices).slice(0, 2);
    session.skills.fifty -= 1;
    if (window.playTone) window.playTone('tap');
    renderQuizView();
  }

  function useSkillHint() {
    if (!session || !session.current || session.current.answered) return;
    const cur = session.current;
    if (session.skills.hint <= 0 || cur.hintShown) return;
    cur.hintShown = true;
    session.skills.hint -= 1;
    if (window.playTone) window.playTone('tap');
    renderQuizView();
  }

  function useSkillHeal() {
    if (!session || !session.current || session.current.answered) return;
    if (session.mode === 'er' || session.skills.heal <= 0 || session.hearts >= session.maxHearts) return;
    session.hearts = Math.min(session.maxHearts, session.hearts + 1);
    session.skills.heal -= 1;
    if (window.playTone) window.playTone('heal');
    renderQuizView();
  }

  function nextQuestion() {
    if (!session) return;
    if (session.autoNextId) {
      clearTimeout(session.autoNextId);
      session.autoNextId = null;
    }
    if (window.playTone) window.playTone('tap');

    if (session.mode === 'er') {
      if (session.timeLeft <= 0) { finishSession(); return; }
      session.idx += 1;
      session.lastEffect = null;
      prepareQuestionState();
      renderQuizView();
      return;
    }

    // Check Vital 0 -> Code Blue Revive or Fail
    if (session.hearts <= 0) {
      if (!session.reviveUsed) {
        triggerCodeBlueRevive();
        return;
      }
      session.failedOut = true;
      finishSession();
      return;
    }

    if (session.idx + 1 >= session.questions.length) {
      finishSession();
      return;
    }
    session.idx += 1;
    session.lastEffect = null;
    prepareQuestionState();
    renderQuizView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function finishSession() {
    if (!session || session.finished) return;
    session.finished = true;
    clearSessionTimers();

    const state = window.FujimiApp.state;
    const total = session.mode === 'er' ? Math.max(1, session.answeredCount) : session.questions.length;
    const rank = session.failedOut ? 'C' : calcRank(session.score, total);
    let bonusCoins = 0;

    if (!session.failedOut) {
      if (session.mode === 'dept' && session.deptId) {
        const prev = state.deptBest[session.deptId];
        if (!prev || session.score >= prev.score) {
          state.deptBest[session.deptId] = { score: session.score, total: total, rank: rank };
        }
        bonusCoins = rank === 'S' ? 90 : (rank === 'A' ? 55 : 25);
      } else if (session.mode === 'exam') {
        const prev = state.examBest;
        if (!prev || session.score >= prev.score) {
          state.examBest = { score: session.score, total: total, rank: rank };
        }
        bonusCoins = rank === 'S' ? 140 : (rank === 'A' ? 85 : 40);
      } else if (session.mode === 'er') {
        if (session.erScore > (state.erBestScore || 0)) state.erBestScore = session.erScore;
        if (session.maxCombo > (state.erBestCombo || 0)) state.erBestCombo = session.maxCombo;
        bonusCoins = Math.max(20, Math.floor(session.erScore / 42));
      } else {
        bonusCoins = 35;
      }

      if (session.mode !== 'er' && !session.tookDamage) {
        session.perfectBonus = 40;
        bonusCoins += 40;
      }
    } else {
      bonusCoins = 10;
    }

    session.bonusCoins = bonusCoins;
    session.coinsEarned += bonusCoins;
    state.coins = (state.coins || 0) + bonusCoins;
    if (window.FujimiApp && window.FujimiApp.logActivity) {
      const logDetail = session.mode === 'er'
        ? (session.erScore + ' pt（正解 ' + session.score + '人・最大' + session.maxCombo + 'コンボ）')
        : (session.score + ' / ' + total + ' 問正解（最大' + session.maxCombo + 'コンボ）' + (session.failedOut ? '・中断' : ''));
      window.FujimiApp.logActivity({
        cat: session.mode,
        title: session.title,
        detail: logDetail,
        rank: session.mode === 'er' ? '' : rank,
        coins: session.coinsEarned
      });
    } else {
      window.FujimiApp.saveState();
    }
    if (window.playTone) window.playTone(session.failedOut ? 'ng' : 'fanfare');
    renderResultView(rank, total);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderResultView(rank, total) {
    if (!session) return;
    const state = window.FujimiApp.state;
    const isER = session.mode === 'er';
    const mood = session.failedOut
      ? 'worried'
      : ((isER ? session.score >= 8 : (rank === 'S' || rank === 'A')) ? 'celebrate' : 'happy');

    let headline = '実習おつかれさま！';
    if (session.failedOut) {
      headline = '💔 バイタル低下により治療中断… 再挑戦しよう！';
    } else if (isER) {
      headline = '🚑 ERサバイバル終了！ ' + session.erScore + ' pt 達成！';
    } else if (rank === 'S') {
      headline = '🏆 完璧な臨床診断！ボス完全撃破 ＆ ランク S！';
    } else if (rank === 'A') {
      headline = '✨ 素晴らしい成績！ランク A 獲得！';
    } else if (rank === 'B') {
      headline = '🩺 合格ライン達成！あと一歩でAランク！';
    } else {
      headline = '📖 まずはハンドブックと要再診カルテで復習しよう！';
    }

    let retryAttr = 'goLobby()';
    if (session.mode === 'dept') retryAttr = 'FujimiBattle.startDepartment(' + session.deptId + ')';
    else if (session.mode === 'exam') retryAttr = 'FujimiBattle.startExam()';
    else if (session.mode === 'er') retryAttr = 'FujimiBattle.startERSurvival(false)';
    else if (session.mode === 'review' && state.wrongIds.length > 0) retryAttr = 'FujimiBattle.startReview()';

    const app = document.getElementById('app');
    app.innerHTML = ''
      + '<div class="chart-card pop-in">'
      + '<div class="result-hero">'
      + '<div>' + window.FujimiArt.getFujijikaHTML(mood, 136) + '</div>'
      + '<div style="font-size:13px;font-weight:900;color:var(--oak-dark);margin-top:6px;">' + esc(session.title) + '</div>'
      + '<h2 style="margin:6px 0;font-size:21px;font-weight:900;color:var(--ink);">' + esc(headline) + '</h2>'
      + (isER
        ? '<div class="result-score">' + session.erScore + ' <span style="font-size:18px;">pt</span></div>'
          + '<div style="font-size:14px;font-weight:800;color:var(--ink-soft);">トリアージ正解：' + session.score + ' / ' + session.answeredCount + ' 人 ／ 最大コンボ：' + session.maxCombo + '</div>'
        : '<div style="display:inline-flex;align-items:center;gap:12px;margin:8px 0;">'
          + '<span class="rank-badge rank-' + rank + '" style="width:54px;height:54px;font-size:28px;">' + rank + '</span>'
          + '<span class="result-score" style="margin:0;">' + session.score + ' / ' + total + '</span>'
          + '</div>'
          + '<div style="font-size:13.5px;font-weight:800;color:var(--ink-soft);">最大コンボ：' + session.maxCombo + ' ／ 残りバイタル：❤️×' + session.hearts + '</div>')
      + (session.perfectBonus ? '<div style="margin-top:8px;"><span class="combo-pill">💎 ノーダメージ完全治癒ボーナス +' + session.perfectBonus + ' IP!</span></div>' : '')
      + (session.mode === 'dept' && session.deptId === 6 && !session.failedOut && rank !== 'C'
        ? '<div class="explain-box ok" style="margin:12px auto 4px;max-width:540px;text-align:center;">'
          + '<div class="explain-head" style="justify-content:center;">🔓 特別コンテンツ解放！！</div>'
          + '<div class="explain-body">第6科の学びを修了したため、<strong>「🩺 ふじじか先生と行く！本番臨床実習！」</strong>がオープンしました！</div>'
          + '<div style="margin-top:10px;"><button class="btn btn-coral" onclick="FujimiApp.enterClinic()">🩺 さっそく実習に参加する →</button></div>'
          + '</div>'
        : '')
      + '<div style="margin:14px 0;display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">'
      + '<span class="coin-pill">🪙 獲得コイン：+' + session.coinsEarned + ' IP（ボーナス +' + (session.bonusCoins || 0) + '）</span>'
      + '<span class="coin-pill" style="background:var(--mint-light);border-color:var(--mint);color:var(--mint-dark);">🩺 現在の所持：' + state.coins + ' IP</span>'
      + '</div>'
      + '<div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:16px;">'
      + '<button class="btn btn-coral btn-lg" onclick="' + retryAttr + '">もう一度挑戦する</button>'
      + '<button class="btn btn-amber btn-lg" onclick="FujimiGacha.open()">🎰 ガチャを回す</button>'
      + (state.wrongIds.length > 0 ? '<button class="btn btn-sky" onclick="FujimiBattle.startReview()">🩹 要再診カルテ（' + state.wrongIds.length + '問）</button>' : '')
      + '<button class="btn btn-cream" onclick="goLobby()">病院ロビーへ戻る</button>'
      + '</div>'
      + '</div>'
      + '</div>';
  }

  window.FujimiBattle = {
    startDepartment: startDepartment,
    startReview: startReview,
    startExam: startExam,
    startERSurvival: startERSurvival,
    answerChoice: answerChoice,
    pickOrderItem: pickOrderItem,
    removeOrderItem: removeOrderItem,
    resetOrderItems: resetOrderItems,
    submitOrder: submitOrder,
    useSkill5050: useSkill5050,
    useSkillHint: useSkillHint,
    useSkillHeal: useSkillHeal,
    nextQuestion: nextQuestion,
    answerRevive: answerRevive,
    finishReviveStep: finishReviveStep,
    rerender: renderQuizView,
    cleanup: cleanup,
    isActive: isActive,
    getExcelChoiceQuestions: getExcelChoiceQuestions
  };
})();
