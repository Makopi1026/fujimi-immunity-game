// ============================================================================
// Audio Engine: iPad Safari / Chrome Compatible Single-Element BGM + Web Audio SE
// ============================================================================
(function () {
  'use strict';

  const BGM_TRACKS = {
    lobby:  { src: 'BGM/Nostalgia.mp3',        title: 'Nostalgia（病院アトリウム）' },
    battle: { src: 'BGM/Battle-memoria.mp3',   title: 'Battle-memoria（臨床バトル）' },
    boss:   { src: 'BGM/Battle-Sanctuary.mp3', title: 'Battle-Sanctuary（最終決戦）' },
    er:     { src: 'BGM/Battle-Conflict.mp3',  title: 'Battle-Conflict（救急ER戦）' },
    patrol: { src: 'BGM/8bit-Battle01.mp3',    title: '8bit-Battle01（血管パトロール）' }
  };

  const JINGLE_TRACKS = {
    gacha: { src: 'BGM/8bit-ME_INN.mp3', title: '8bit-ME_INN（ガチャ演出）' }
  };

  let soundEnabled = true;
  let bgmEnabled = true;
  let bgmVolume = 0.45;
  let currentScene = 'lobby';
  let activeSceneKey = null;
  let fadeTimer = null;
  let audioCtx = null;
  let unlocked = false;
  let jingleActive = false;
  let jingleTitle = '';
  let resumeBgmAfterJingle = false;
  let resumeBgmScene = 'lobby';
  let resumeBgmTime = 0;

  // Reuse a single Audio instance so iOS/iPadOS Safari & Chrome keep playback unlocked across scene transitions
  const bgmAudio = new Audio();
  bgmAudio.loop = true;
  bgmAudio.preload = 'auto';
  bgmAudio.setAttribute('playsinline', '');

  try {
    const savedVol = localStorage.getItem('fujimi_bgm_vol');
    if (savedVol !== null) bgmVolume = Math.max(0, Math.min(1, parseFloat(savedVol) || 0.45));
    const savedBgm = localStorage.getItem('fujimi_bgm_on');
    if (savedBgm === '0') bgmEnabled = false;
    const savedSe = localStorage.getItem('fujimi_se_on');
    if (savedSe === '0') soundEnabled = false;
  } catch (e) {}

  function ensureAudioCtx() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(function () {});
    }
    return audioCtx;
  }

  function playTone(type) {
    if (!soundEnabled) return;
    try {
      const ctx = ensureAudioCtx();
      if (!ctx) return;
      const now = ctx.currentTime;

      const beep = function (freq, start, dur, wave, vol, endFreq) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = wave || 'sine';
        osc.frequency.setValueAtTime(freq, now + start);
        if (endFreq) {
          osc.frequency.exponentialRampToValueAtTime(endFreq, now + start + dur);
        }
        gain.gain.setValueAtTime(vol || 0.09, now + start);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + start + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + start);
        osc.stop(now + start + dur + 0.02);
      };

      if (type === 'ok') {
        beep(587.3, 0, 0.11, 'triangle', 0.12);
        beep(880, 0.09, 0.22, 'triangle', 0.13);
      } else if (type === 'ng') {
        beep(245, 0, 0.15, 'sawtooth', 0.065, 210);
        beep(185, 0.13, 0.24, 'sawtooth', 0.065, 145);
      } else if (type === 'tap') {
        beep(540, 0, 0.045, 'sine', 0.055, 620);
      } else if (type === 'drop') {
        beep(680, 0, 0.08, 'sine', 0.09, 1080);
      } else if (type === 'heal') {
        beep(523.3, 0, 0.1, 'sine', 0.09);
        beep(659.3, 0.08, 0.1, 'sine', 0.09);
        beep(784.0, 0.16, 0.22, 'sine', 0.11);
      } else if (type === 'shield') {
        beep(392, 0, 0.12, 'triangle', 0.11, 784);
      } else if (type === 'heartbeat') {
        beep(95, 0, 0.12, 'sine', 0.14, 58);
        beep(85, 0.18, 0.14, 'sine', 0.11, 52);
      } else if (type === 'crit') {
        beep(659.3, 0, 0.08, 'triangle', 0.13);
        beep(880.0, 0.07, 0.08, 'triangle', 0.13);
        beep(1174.7, 0.14, 0.12, 'triangle', 0.14);
        beep(1568.0, 0.22, 0.24, 'sine', 0.11);
      } else if (type === 'gachaSpin') {
        beep(440, 0, 0.07, 'triangle', 0.08, 520);
        beep(520, 0.08, 0.07, 'triangle', 0.08, 620);
        beep(620, 0.16, 0.07, 'triangle', 0.09, 760);
        beep(760, 0.24, 0.14, 'triangle', 0.1, 980);
      } else if (type === 'gacha') {
        beep(440, 0, 0.08, 'sine', 0.1);
        beep(554.4, 0.08, 0.08, 'sine', 0.1);
        beep(659.3, 0.16, 0.08, 'sine', 0.1);
        beep(880, 0.24, 0.3, 'triangle', 0.14);
      } else if (type === 'gachaSSR') {
        const notes = [523.3, 659.3, 784.0, 1046.5, 1318.5, 1568.0];
        notes.forEach(function (n, idx) {
          beep(n, idx * 0.075, 0.28, idx % 2 === 0 ? 'triangle' : 'sine', 0.12);
        });
      } else if (type === 'shoot') {
        beep(780, 0, 0.04, 'sine', 0.032, 460);
      } else if (type === 'laser') {
        beep(1220, 0, 0.09, 'sawtooth', 0.035, 340);
      } else if (type === 'hit') {
        beep(980, 0, 0.065, 'triangle', 0.07, 640);
      } else if (type === 'bossWarn') {
        beep(310, 0, 0.18, 'sawtooth', 0.09, 260);
        beep(310, 0.22, 0.18, 'sawtooth', 0.09, 260);
        beep(390, 0.44, 0.26, 'sawtooth', 0.1, 220);
      } else if (type === 'bomb') {
        beep(220, 0, 0.45, 'sawtooth', 0.11, 55);
        beep(880, 0.05, 0.35, 'triangle', 0.1, 1760);
      } else if (type === 'bossDefeat') {
        beep(523.3, 0, 0.12, 'triangle', 0.13);
        beep(659.3, 0.1, 0.12, 'triangle', 0.13);
        beep(784.0, 0.2, 0.12, 'triangle', 0.13);
        beep(1046.5, 0.3, 0.18, 'triangle', 0.14);
        beep(1318.5, 0.44, 0.36, 'triangle', 0.14);
      } else if (type === 'fanfare') {
        beep(523.3, 0, 0.12, 'triangle', 0.11);
        beep(659.3, 0.11, 0.12, 'triangle', 0.11);
        beep(784.0, 0.22, 0.12, 'triangle', 0.11);
        beep(1046.5, 0.34, 0.34, 'triangle', 0.13);
      }
    } catch (e) {}
  }

  function updateAudioUI() {
    const bgmBtn = document.getElementById('bgmToggleBtn');
    const seBtn = document.getElementById('soundToggleBtn');
    const pill = document.getElementById('lobbyBgmPill');
    const volSlider = document.getElementById('bgmVolumeSlider');
    const track = BGM_TRACKS[currentScene] || BGM_TRACKS.lobby;
    const displayTitle = jingleActive && jingleTitle ? jingleTitle : track.title;
    const isActuallyPlaying = (bgmEnabled || jingleActive) && !bgmAudio.paused && !!bgmAudio.getAttribute('src');

    if (bgmBtn) {
      bgmBtn.textContent = bgmEnabled
        ? (isActuallyPlaying ? '🎵 再生中' : '🎵 BGM')
        : '🔇 BGM';
      bgmBtn.title = bgmEnabled ? 'BGM：ON（クリックでOFF）' : 'BGM：OFF（クリックでON）';
    }
    if (seBtn) {
      seBtn.textContent = soundEnabled ? '🔊 効果音' : '🔇 効果音';
      seBtn.title = soundEnabled ? '効果音：ON（クリックでOFF）' : '効果音：OFF（クリックでON）';
    }
    if (volSlider) {
      volSlider.value = String(Math.round(bgmVolume * 100));
    }
    if (pill) {
      if (!bgmEnabled && !jingleActive) {
        pill.className = 'bgm-pill';
        pill.innerHTML = '🔇 BGM：OFF（タップでON）';
      } else if (isActuallyPlaying) {
        pill.className = 'bgm-pill playing';
        pill.innerHTML = '<span class="bgm-wave"><span></span><span></span><span></span></span> ♪ ' + displayTitle + '（タップで停止）';
      } else {
        pill.className = 'bgm-pill';
        pill.innerHTML = '▶ タップしてBGMを再生：' + track.title;
      }
    }
  }

  function fadeInBgm() {
    if (fadeTimer) {
      clearInterval(fadeTimer);
      fadeTimer = null;
    }
    let step = 0;
    const total = 10;
    try { bgmAudio.volume = Math.max(0.02, bgmVolume * 0.1); } catch (e) {}
    fadeTimer = setInterval(function () {
      step += 1;
      if (!bgmEnabled || bgmAudio.paused) {
        clearInterval(fadeTimer);
        fadeTimer = null;
        return;
      }
      try {
        bgmAudio.volume = Math.min(bgmVolume, bgmVolume * (step / total));
      } catch (e) {}
      if (step >= total) {
        clearInterval(fadeTimer);
        fadeTimer = null;
      }
    }, 35);
  }

  function playSceneBgm(sceneKey, forceRestart, startAtSec) {
    currentScene = BGM_TRACKS[sceneKey] ? sceneKey : 'lobby';
    jingleActive = false;
    jingleTitle = '';
    resumeBgmAfterJingle = false;
    bgmAudio.loop = true;

    if (!bgmEnabled) {
      updateAudioUI();
      return;
    }
    if (!forceRestart && activeSceneKey === currentScene && !bgmAudio.paused) {
      updateAudioUI();
      return;
    }

    const track = BGM_TRACKS[currentScene];
    const currentSrcAttr = bgmAudio.getAttribute('src');
    const changedSrc = currentSrcAttr !== track.src;
    if (changedSrc) {
      bgmAudio.setAttribute('src', track.src);
      try { bgmAudio.load(); } catch (e) {}
    } else if (forceRestart) {
      try { bgmAudio.currentTime = 0; } catch (e) {}
    }

    activeSceneKey = currentScene;
    const seekTime = (typeof startAtSec === 'number' && startAtSec > 0.2) ? startAtSec : 0;
    const playPromise = bgmAudio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise.then(function () {
        unlocked = true;
        if (seekTime > 0 && changedSrc) {
          try {
            if (!isNaN(bgmAudio.duration) && seekTime < bgmAudio.duration - 1) {
              bgmAudio.currentTime = seekTime;
            }
          } catch (e) {}
        }
        fadeInBgm();
        updateAudioUI();
      }).catch(function () {
        activeSceneKey = null;
        updateAudioUI();
      });
    } else {
      try { bgmAudio.volume = bgmVolume; } catch (e) {}
      updateAudioUI();
    }
  }

  function playJingle(jingleKey, fallbackTone) {
    const jingle = JINGLE_TRACKS[jingleKey];
    if (!jingle) return false;
    // Play if either BGM or SE is enabled; stay silent only when both are muted
    if (!bgmEnabled && !soundEnabled) return false;

    if (fadeTimer) {
      clearInterval(fadeTimer);
      fadeTimer = null;
    }

    if (!jingleActive) {
      resumeBgmAfterJingle = bgmEnabled && !bgmAudio.paused && !!activeSceneKey;
      resumeBgmScene = currentScene;
      try { resumeBgmTime = bgmAudio.currentTime || 0; } catch (e) { resumeBgmTime = 0; }
    }

    jingleActive = true;
    jingleTitle = jingle.title;
    activeSceneKey = null;
    bgmAudio.loop = false;

    const currentSrcAttr = bgmAudio.getAttribute('src');
    if (currentSrcAttr !== jingle.src) {
      bgmAudio.setAttribute('src', jingle.src);
      try { bgmAudio.load(); } catch (e) {}
    } else {
      try { bgmAudio.currentTime = 0; } catch (e) {}
    }
    try { bgmAudio.volume = Math.max(0.25, Math.min(1, bgmVolume > 0 ? bgmVolume : 0.45)); } catch (e) {}

    const playPromise = bgmAudio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise.then(function () {
        unlocked = true;
        updateAudioUI();
      }).catch(function () {
        jingleActive = false;
        jingleTitle = '';
        bgmAudio.loop = true;
        if (fallbackTone) playTone(fallbackTone);
        if (resumeBgmAfterJingle && bgmEnabled) {
          playSceneBgm(resumeBgmScene, false, resumeBgmTime);
        } else {
          updateAudioUI();
        }
      });
    } else {
      updateAudioUI();
    }
    return true;
  }

  bgmAudio.addEventListener('ended', function () {
    if (!jingleActive) return;
    const shouldResume = resumeBgmAfterJingle && bgmEnabled;
    const targetScene = resumeBgmScene || currentScene;
    const targetTime = resumeBgmTime || 0;
    jingleActive = false;
    jingleTitle = '';
    resumeBgmAfterJingle = false;
    bgmAudio.loop = true;
    if (shouldResume) {
      playSceneBgm(targetScene, false, targetTime);
    } else {
      updateAudioUI();
    }
  });

  function stopBgm() {
    if (fadeTimer) {
      clearInterval(fadeTimer);
      fadeTimer = null;
    }
    jingleActive = false;
    jingleTitle = '';
    resumeBgmAfterJingle = false;
    bgmAudio.loop = true;
    try {
      bgmAudio.pause();
    } catch (e) {}
    activeSceneKey = null;
    updateAudioUI();
  }

  function toggleBgm(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (bgmEnabled && bgmAudio.paused) {
      playSceneBgm(currentScene, false);
      return;
    }
    bgmEnabled = !bgmEnabled;
    try { localStorage.setItem('fujimi_bgm_on', bgmEnabled ? '1' : '0'); } catch (e) {}
    if (bgmEnabled) {
      playSceneBgm(currentScene, false);
    } else {
      stopBgm();
    }
    updateAudioUI();
  }

  function setVolume(percentVal) {
    bgmVolume = Math.max(0, Math.min(1, Number(percentVal) / 100));
    try { localStorage.setItem('fujimi_bgm_vol', String(bgmVolume)); } catch (e) {}
    if (!bgmAudio.paused) {
      try { bgmAudio.volume = bgmVolume; } catch (e) {}
    }
    updateAudioUI();
  }

  function toggleSound() {
    soundEnabled = !soundEnabled;
    try { localStorage.setItem('fujimi_se_on', soundEnabled ? '1' : '0'); } catch (e) {}
    updateAudioUI();
    if (soundEnabled) playTone('tap');
  }

  function unlockOnFirstGesture() {
    ensureAudioCtx();
    if (!unlocked && bgmEnabled && bgmAudio.paused) {
      playSceneBgm(currentScene, false);
    }
  }

  // Pause audio cleanly if the iPad screen locks or switches apps
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      if (!bgmAudio.paused) {
        try { bgmAudio.pause(); } catch (e) {}
      }
    } else if (jingleActive) {
      const shouldResume = resumeBgmAfterJingle && bgmEnabled;
      const targetScene = resumeBgmScene || currentScene;
      jingleActive = false;
      jingleTitle = '';
      resumeBgmAfterJingle = false;
      bgmAudio.loop = true;
      if (shouldResume) playSceneBgm(targetScene, false);
      else updateAudioUI();
    } else if (bgmEnabled && unlocked && activeSceneKey) {
      bgmAudio.play().then(updateAudioUI).catch(function () {});
    }
  });

  window.FujimiAudio = {
    playTone: playTone,
    playSceneBgm: playSceneBgm,
    playJingle: playJingle,
    playGachaJingle: function () { return playJingle('gacha', 'gachaSpin'); },
    stopBgm: stopBgm,
    toggleBgm: toggleBgm,
    toggleSound: toggleSound,
    setVolume: setVolume,
    updateAudioUI: updateAudioUI,
    unlockOnFirstGesture: unlockOnFirstGesture,
    getTrackName: function () {
      if (jingleActive && jingleTitle) return jingleTitle;
      return (BGM_TRACKS[currentScene] || BGM_TRACKS.lobby).title;
    }
  };

  window.playTone = playTone;
  window.toggleBgm = toggleBgm;
  window.toggleSound = toggleSound;
})();
