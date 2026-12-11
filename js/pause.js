// ============================================================================
// 富士見高校附属病院 臨床・看護実習 〜免疫マスターへの道〜
// 試験直前・一時休止モード管理モジュール
//
// 【冬休みに再開する方法】
// 下の PAUSE_ENABLED を true から false に変更するだけで、
// すぐに元の実習アプリ全体が再開されます（生徒のセーブデータは一切消えません）。
// ============================================================================
(function () {
  'use strict';

  const PAUSE_ENABLED = false; 

  const PAUSE_CONFIG = {
    pillText: '❄️ 富士見高校附属病院 臨床・看護実習 — 一時休止のご案内',
    titleText: 'ただいま実習はお休み中です',
    leftBadge: '📝 試験直前・レベル上げ集中期間',
    rightBadge: '⛄ 再開予定：冬休みにお待ちしています！',
    speaker: '🩺 ふじじか先生より',
    messageLines: [
      '試験直前のため、実習も一度お休みとさせてもらいます。',
      '本体のレベル上げを頑張って、また冬休みに戻ってきてね！'
    ],
    saveNote: '💾 これまでの実習記録・図鑑・瓦割り称号はすべて大切に保存されています'
  };

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isPaused() {
    return !!PAUSE_ENABLED;
  }

  function show() {
    if (!document.body) return;
    document.body.classList.add('is-exam-paused');

    let screen = document.getElementById('examPauseScreen');
    if (!screen) {
      screen = document.createElement('div');
      screen.id = 'examPauseScreen';
      screen.className = 'pause-closed-screen';
      screen.setAttribute('role', 'dialog');
      screen.setAttribute('aria-modal', 'true');
      screen.setAttribute('aria-label', '富士見高校附属病院 実習一時休止のご案内');
      document.body.appendChild(screen);
    }

    const msgHtml = PAUSE_CONFIG.messageLines.map(function (line) {
      return esc(line);
    }).join('<br>');

    screen.innerHTML = ''
      + '<div class="pause-closed-card pop-in">'
      + '<div class="pause-night-header">'
      + '<span class="pause-night-pill">' + esc(PAUSE_CONFIG.pillText) + '</span>'
      + '<h1 class="pause-closed-title">' + esc(PAUSE_CONFIG.titleText) + '</h1>'
      + '<div class="pause-badge-row">'
      + '<span class="pause-info-badge">' + esc(PAUSE_CONFIG.leftBadge) + '</span>'
      + '<span class="pause-schedule-badge">' + esc(PAUSE_CONFIG.rightBadge) + '</span>'
      + '</div>'
      + '</div>'

      + '<div class="pause-message-stage">'
      + '<img class="pause-side-illust is-sensei" src="assets/images/fujijika_exam_cheer.jpg" alt="試験勉強を応援するふじじか先生" loading="eager"/>'
      + '<div class="pause-message-box">'
      + '<div class="pause-message-speaker">' + esc(PAUSE_CONFIG.speaker) + '</div>'
      + '<p class="pause-message-text">' + msgHtml + '</p>'
      + '</div>'
      + '<img class="pause-side-illust is-intern" src="assets/images/intern_immunity_study.jpg" alt="免疫の教科書で勉強を頑張る実習生キャラクター" loading="eager"/>'
      + '</div>'

      + '<div class="pause-closed-footer">'
      + '<button type="button" id="pauseRecheckBtn" class="btn btn-sky pause-recheck-btn" onclick="FujimiPause.recheckNow()">🔄 再開状況を確認する</button>'
      + '<div class="pause-save-note" id="pauseStatusNote">' + esc(PAUSE_CONFIG.saveNote) + '</div>'
      + '</div>'
      + '</div>';
  }

  function recheckNow() {
    const btn = document.getElementById('pauseRecheckBtn');
    const note = document.getElementById('pauseStatusNote');
    if (btn) {
      btn.disabled = true;
      btn.textContent = '🔄 最新状態を確認しています…';
    }
    if (note) {
      note.textContent = 'サーバーの最新状態を確認しています…';
    }
    const doReload = function () {
      try {
        const url = new URL(window.location.href);
        url.searchParams.set('_check', String(Date.now()));
        window.location.replace(url.toString());
      } catch (e) {
        window.location.reload();
      }
    };
    if ('serviceWorker' in navigator && navigator.serviceWorker.getRegistrations) {
      navigator.serviceWorker.getRegistrations().then(function (regs) {
        return Promise.all(regs.map(function (r) { return r.update().catch(function () {}); }));
      }).then(doReload).catch(doReload);
    } else {
      doReload();
    }
  }

  window.FujimiPause = {
    isPaused: isPaused,
    show: show,
    recheckNow: recheckNow
  };

  if (PAUSE_ENABLED && document.body) {
    show();
  }
})();
