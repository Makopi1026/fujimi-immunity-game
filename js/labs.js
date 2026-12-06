// ============================================================================
// Interactive Clinical Labs Module
// 1) Interactive Quiz Labs (ABO Dropper, Log Graph, Tuberculin, Antibody, Transfusion)
// 2) Standalone Interactive Mode: "血液型判定＆緊急輸血ラボ実習 (5 Patients)"
// ============================================================================
(function () {
  'use strict';

  const labStates = {};

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getLabState(labId, defaults) {
    if (!labStates[labId]) {
      labStates[labId] = Object.assign({}, defaults);
    }
    return labStates[labId];
  }

  function resetLabState(labId) {
    delete labStates[labId];
  }

  function renderAntibodyStructSVG(highlight) {
    const hi = highlight || '';
    const op = function (part) {
      if (!hi) return '1';
      return hi === part ? '1' : '0.32';
    };
    const glow = function (part) {
      return hi === part ? 'stroke="#eab308" stroke-width="3.6"' : 'stroke="#5b3b2c" stroke-width="2.2"';
    };
    return '<svg width="100%" viewBox="0 0 380 188" style="max-width:390px;" xmlns="http://www.w3.org/2000/svg">'
      + '<rect x="2" y="2" width="376" height="184" rx="14" fill="#fffdf8" stroke="#e4d4be" stroke-width="2"/>'
      // H chains (stem + upper arms)
      + '<g opacity="' + (hi === 'fc' || hi === 'hchain' || !hi ? '1' : '0.35') + '">'
      + '<path d="M168 164 L168 92 L134 40 L149 30 L183 84 L183 164 Z" fill="#f3a6b8" ' + glow('hchain') + ' stroke-linejoin="round"/>'
      + '<path d="M212 164 L212 92 L246 40 L231 30 L197 84 L197 164 Z" fill="#f3a6b8" ' + glow('hchain') + ' stroke-linejoin="round"/>'
      + '</g>'
      // Variable tips (Fab)
      + '<g opacity="' + (hi === 'fab' || hi === 'hchain' || !hi ? '1' : '0.35') + '">'
      + '<path d="M134 40 L149 30 L162 50 L147 60 Z" fill="#c94664" ' + glow('fab') + '/>'
      + '<path d="M246 40 L231 30 L218 50 L233 60 Z" fill="#c94664" ' + glow('fab') + '/>'
      + '</g>'
      // L chains
      + '<g opacity="' + (hi === 'lchain' || hi === 'fab' || !hi ? '1' : '0.35') + '">'
      + '<path d="M111 54 L125 45 L154 90 L140 99 Z" fill="#8fd3ee" ' + glow('lchain') + ' stroke-linejoin="round"/>'
      + '<path d="M111 54 L125 45 L138 65 L124 74 Z" fill="#2e83b0" ' + glow('fab') + '/>'
      + '<path d="M269 54 L255 45 L226 90 L240 99 Z" fill="#8fd3ee" ' + glow('lchain') + ' stroke-linejoin="round"/>'
      + '<path d="M269 54 L255 45 L242 65 L256 74 Z" fill="#2e83b0" ' + glow('fab') + '/>'
      + '</g>'
      // Disulfide bonds
      + '<g opacity="' + op('ss') + '">'
      + '<line x1="183" y1="98" x2="197" y2="98" stroke="' + (hi === 'ss' ? '#e11d48' : '#4a372c') + '" stroke-width="' + (hi === 'ss' ? '4.5' : '3') + '"/>'
      + '<line x1="183" y1="106" x2="197" y2="106" stroke="' + (hi === 'ss' ? '#e11d48' : '#4a372c') + '" stroke-width="' + (hi === 'ss' ? '4.5' : '3') + '"/>'
      + '<line x1="149" y1="86" x2="164" y2="80" stroke="' + (hi === 'ss' ? '#e11d48' : '#4a372c') + '" stroke-width="' + (hi === 'ss' ? '4' : '2.6') + '"/>'
      + '<line x1="231" y1="86" x2="216" y2="80" stroke="' + (hi === 'ss' ? '#e11d48' : '#4a372c') + '" stroke-width="' + (hi === 'ss' ? '4' : '2.6') + '"/>'
      + '</g>'
      // Antigen & Epitope
      + '<g opacity="' + op('epitope') + '">'
      + '<circle cx="122" cy="34" r="14" fill="#6cc283" stroke="' + (hi === 'epitope' ? '#eab308' : '#2f6f40') + '" stroke-width="' + (hi === 'epitope' ? '3.5' : '2.2') + '"/>'
      + '<text x="122" y="38" text-anchor="middle" font-size="10" font-weight="900" fill="#fff">抗原</text>'
      + '</g>'
      // Labels
      + '<circle cx="129" cy="44" r="3.2" fill="#eab308" stroke="#2f6f40" stroke-width="1.2"/>'
      + '<text x="16" y="54" font-size="11" font-weight="900" fill="#2f6f40">エピトープ</text>'
      + '<line x1="74" y1="50" x2="126" y2="45" stroke="#2f6f40" stroke-width="1.5"/>'
      + '<text x="20" y="88" font-size="12" font-weight="900" fill="#2e719c">L鎖（2本）</text>'
      + '<line x1="86" y1="84" x2="124" y2="78" stroke="#2e719c" stroke-width="1.5"/>'
      + '<text x="20" y="142" font-size="12" font-weight="900" fill="#a63d5c">H鎖（2本）</text>'
      + '<line x1="86" y1="138" x2="165" y2="138" stroke="#a63d5c" stroke-width="1.5"/>'
      + '<text x="275" y="42" font-size="11.5" font-weight="900" fill="#c94664">可変部 (Fab先端)</text>'
      + '<text x="275" y="57" font-size="10" font-weight="800" fill="#6f5d4d">抗原結合部</text>'
      + '<line x1="252" y1="45" x2="271" y2="45" stroke="#c94664" stroke-width="1.5"/>'
      + '<text x="275" y="132" font-size="11.5" font-weight="900" fill="#5b3b2c">定常部 (Fc領域等)</text>'
      + '<text x="275" y="147" font-size="10" font-weight="800" fill="#6f5d4d">共通の構造</text>'
      + '<line x1="215" y1="130" x2="271" y2="130" stroke="#5b3b2c" stroke-width="1.5"/>'
      + '<text x="190" y="177" text-anchor="middle" font-size="10" font-weight="800" fill="#6f5d4d">ジスルフィド結合（S–S）でH鎖・L鎖が連結</text>'
      + '</svg>';
  }

  function renderSlideDropSVG(cx, dropped, agglutinated) {
    if (!dropped) {
      let rawDots = '';
      const rawPos = [[-14,-8],[-2,-13],[10,-9],[15,2],[-15,5],[-5,3],[6,8],[12,13],[-8,15],[2,16]];
      for (let i = 0; i < rawPos.length; i++) {
        rawDots += '<circle cx="' + (cx + rawPos[i][0]) + '" cy="' + (58 + rawPos[i][1]) + '" r="2.5" fill="#d94f57" opacity="0.72"/>';
      }
      return '<circle cx="' + cx + '" cy="58" r="30" fill="#fbe8ea" stroke="#d9b2b7" stroke-width="2" stroke-dasharray="4,3"/>'
        + rawDots
        + '<text x="' + cx + '" y="106" text-anchor="middle" font-size="11.5" font-weight="900" fill="#8c7b6b">試薬未滴下（ボタンを押そう）</text>';
    }
    if (agglutinated) {
      return '<circle cx="' + cx + '" cy="58" r="30" fill="#fde3e5" stroke="#c95550" stroke-width="2.5"/>'
        + '<g class="lab-clump-pop">'
        + '<path d="M' + (cx - 17) + ' 47 L' + (cx - 5) + ' 40 L' + (cx - 1) + ' 53 L' + (cx - 13) + ' 58 Z" fill="#b91c28"/>'
        + '<path d="M' + (cx + 4) + ' 43 L' + (cx + 17) + ' 49 L' + (cx + 11) + ' 61 L' + (cx + 1) + ' 54 Z" fill="#c82d38"/>'
        + '<path d="M' + (cx - 13) + ' 63 L' + (cx + 2) + ' 61 L' + (cx + 7) + ' 75 L' + (cx - 9) + ' 77 Z" fill="#b91c28"/>'
        + '<path d="M' + (cx + 8) + ' 64 L' + (cx + 20) + ' 68 L' + (cx + 14) + ' 77 Z" fill="#c82d38"/>'
        + '</g>'
        + '<text x="' + cx + '" y="106" text-anchor="middle" font-size="12" font-weight="900" fill="#c95550">凝集あり（＋）</text>';
    }
    let dots = '';
    const offsets = [[-16,-10],[-4,-14],[10,-12],[18,-2],[-18,4],[-6,2],[6,6],[14,12],[-10,16],[2,18],[-2,-4],[10,-2]];
    for (let i = 0; i < offsets.length; i++) {
      dots += '<circle cx="' + (cx + offsets[i][0]) + '" cy="' + (58 + offsets[i][1]) + '" r="2.7" fill="#d94f57"/>';
    }
    return '<circle cx="' + cx + '" cy="58" r="30" fill="#fdebed" stroke="#5ea3d0" stroke-width="2.4"/>'
      + dots
      + '<text x="' + cx + '" y="106" text-anchor="middle" font-size="12" font-weight="900" fill="#2e719c">凝集なし（−）</text>';
  }

  function renderVisual(v, labId, isAnswered) {
    if (!v) return '';
    const id = labId || 'default_lab';

    // 1. Interactive ABO Slide Dropper Lab
    if (v.type === 'aboSlide') {
      const st = getLabState(id, { dropA: false, dropB: false });
      const showA = st.dropA || !!isAnswered;
      const showB = st.dropB || !!isAnswered;
      return '<div class="visual-box lab-interactive" id="labBox_' + esc(id) + '">'
        + '<div class="visual-caption">🔬 体験ラボ：スポイトを押して抗A血清・抗B血清を滴下しよう！</div>'
        + '<div class="lab-controls">'
        + '<button type="button" class="btn btn-sm ' + (showA ? 'btn-mint' : 'btn-sky') + '" onclick="FujimiLabs.dropAbo(\'' + esc(id) + '\', \'A\')" ' + (showA ? 'disabled' : '') + '>'
        + (showA ? '✓ 抗A血清（α）滴下済' : '💧 抗A血清（α）を滴下') + '</button>'
        + '<button type="button" class="btn btn-sm ' + (showB ? 'btn-mint' : 'btn-coral') + '" onclick="FujimiLabs.dropAbo(\'' + esc(id) + '\', \'B\')" ' + (showB ? 'disabled' : '') + '>'
        + (showB ? '✓ 抗B血清（β）滴下済' : '💧 抗B血清（β）を滴下') + '</button>'
        + '</div>'
        + '<svg width="100%" viewBox="0 0 360 120" style="max-width:370px;" xmlns="http://www.w3.org/2000/svg">'
        + '<rect x="14" y="16" width="332" height="76" rx="10" fill="#f7fbff" stroke="#9ec4dc" stroke-width="2.2"/>'
        + '<text x="106" y="12" text-anchor="middle" font-size="11.5" font-weight="900" fill="#2e719c">抗A血清（凝集素α）</text>'
        + '<text x="254" y="12" text-anchor="middle" font-size="11.5" font-weight="900" fill="#c95550">抗B血清（凝集素β）</text>'
        + renderSlideDropSVG(106, showA, v.antiA)
        + renderSlideDropSVG(254, showB, v.antiB)
        + '</svg>'
        + '</div>';
    }

    // 2. Interactive Log-Scale Antibody Graph Lab
    if (v.type === 'antibodyGraph' || v.type === 'antibodyGraphDiff') {
      const st = getLabState(id, { step: isAnswered ? 2 : 0 });
      const step = isAnswered ? 2 : st.step;
      const show1 = step >= 1;
      const show2 = step >= 2;
      const curve1 = show1
        ? '<path d="M62 144 Q95 142 118 112 Q132 104 150 116 Q180 132 225 140" fill="none" stroke="#e67a2e" stroke-width="4" stroke-linecap="round"/>'
          + '<text x="128" y="95" text-anchor="middle" font-size="11" font-weight="900" fill="#b35310">一次応答（約2週間・量: 1〜3）</text>'
        : '';
      const curve2 = show2
        ? '<path d="M225 140 Q240 136 250 92 L264 32 Q274 22 294 32 L348 54" fill="none" stroke="#e67a2e" stroke-width="4.2" stroke-linecap="round"/>'
          + '<text x="292" y="25" text-anchor="middle" font-size="11" font-weight="900" fill="#b35310">二次応答（数日・量: ~100!）</text>'
        : '';
      const curveB = (v.type === 'antibodyGraphDiff' && show2)
        ? '<path d="M225 144 Q252 142 268 118 Q284 102 302 110 Q320 120 342 132" fill="none" stroke="#3c8cc4" stroke-width="3.5" stroke-dasharray="6,4"/>'
          + '<text x="312" y="100" font-size="11" font-weight="900" fill="#2e719c">抗原B（初回）</text>'
        : '';

      return '<div class="visual-box lab-interactive" id="labBox_' + esc(id) + '">'
        + '<div class="visual-caption">📈 対数グラフ実験ラボ：順番に注射して抗体濃度（1→10→100）を計測しよう！</div>'
        + '<div class="lab-controls">'
        + '<button type="button" class="btn btn-sm ' + (show1 ? 'btn-mint' : 'btn-amber') + '" onclick="FujimiLabs.setGraphStep(\'' + esc(id) + '\', 1)">💉 ① 0日目：抗原Aを注射</button>'
        + '<button type="button" class="btn btn-sm ' + (show2 ? 'btn-mint' : 'btn-coral') + '" onclick="FujimiLabs.setGraphStep(\'' + esc(id) + '\', 2)" ' + (!show1 ? 'disabled' : '') + '>'
        + (v.type === 'antibodyGraphDiff' ? '💉 ② 40日目：抗原A＋Bを注射' : '💉 ② 40日目：再び抗原Aを注射') + '</button>'
        + '</div>'
        + '<svg width="100%" viewBox="0 0 380 185" style="max-width:390px;" xmlns="http://www.w3.org/2000/svg">'
        + '<rect x="52" y="16" width="308" height="130" fill="#edf7fc" stroke="#9ec4dc" stroke-width="1.8"/>'
        + '<line x1="52" y1="30" x2="360" y2="30" stroke="#c3deef" stroke-width="1.2"/>'
        + '<line x1="52" y1="70" x2="360" y2="70" stroke="#c3deef" stroke-width="1.2"/>'
        + '<line x1="52" y1="110" x2="360" y2="110" stroke="#c3deef" stroke-width="1.2"/>'
        + '<text x="45" y="34" text-anchor="end" font-size="11" font-weight="900" fill="#c95550">100</text>'
        + '<text x="45" y="74" text-anchor="end" font-size="11" font-weight="900" fill="#3c2f24">10</text>'
        + '<text x="45" y="114" text-anchor="end" font-size="11" font-weight="900" fill="#3c2f24">1</text>'
        + '<text x="18" y="84" text-anchor="middle" font-size="10.5" font-weight="900" fill="#2e719c" transform="rotate(-90 18 84)">抗体濃度(対数)</text>'
        + curve1 + curve2 + curveB
        + '<text x="62" y="160" text-anchor="middle" font-size="10.5" font-weight="900" fill="#3c2f24">0日</text>'
        + '<text x="142" y="160" text-anchor="middle" font-size="10.5" font-weight="800" fill="#6f5d4d">20日</text>'
        + '<text x="225" y="160" text-anchor="middle" font-size="10.5" font-weight="900" fill="#3c2f24">40日</text>'
        + '<text x="310" y="160" text-anchor="middle" font-size="10.5" font-weight="800" fill="#6f5d4d">60日</text>'
        + '<text x="62" y="176" text-anchor="middle" font-size="10" font-weight="900" fill="#c95550">▲1回目</text>'
        + '<text x="225" y="176" text-anchor="middle" font-size="10" font-weight="900" fill="#c95550">▲40日目</text>'
        + '</svg></div>';
    }

    // 4. Interactive Tuberculin 48h Slider Lab
    if (v.type === 'tuberculin') {
      const st = getLabState(id, { hours: isAnswered ? 48 : 0 });
      const hrs = isAnswered ? 48 : st.hours;
      const ratio = hrs / 48;
      const radius = v.positive ? Math.round(4 + ratio * 16) : 4;
      const opVal = v.positive ? (0.25 + ratio * 0.65).toFixed(2) : '0.6';
      const statusText = hrs < 48
        ? (hrs >= 24 && v.positive
          ? '経過観察中（' + hrs + '時間後）… 反応が出始めている。48時間後に判定しよう！'
          : '経過観察中（' + hrs + '時間後）… 48時間後まで進めよう！')
        : (v.positive ? '48時間後：赤く大きく腫れた！（陽性反応）' : '48時間後：腫れなし（陰性反応）');

      return '<div class="visual-box lab-interactive" id="labBox_' + esc(id) + '">'
        + '<div class="visual-caption">🩺 ツベルクリン診察ラボ：経過時間を48時間後まで進めて反応を観察しよう！</div>'
        + '<div class="lab-controls">'
        + '<input type="range" min="0" max="48" step="12" value="' + hrs + '" style="max-width:180px;" oninput="FujimiLabs.setTubHours(\'' + esc(id) + '\', this.value)"/>'
        + '<button type="button" class="btn btn-sm btn-coral" onclick="FujimiLabs.setTubHours(\'' + esc(id) + '\', 48)">⏩ 48時間後を見る</button>'
        + '</div>'
        + '<svg width="100%" viewBox="0 0 360 112" style="max-width:360px;" xmlns="http://www.w3.org/2000/svg">'
        + '<path d="M30 40 Q150 32 320 44 L320 72 Q150 82 30 70 Z" fill="#fce1cf" stroke="#8c5f32" stroke-width="2.6"/>'
        + '<circle cx="192" cy="56" r="' + radius + '" fill="' + (v.positive ? '#ef7c7c' : '#c79e82') + '" opacity="' + opVal + '"/>'
        + (v.positive && hrs >= 24 ? '<circle cx="192" cy="56" r="' + Math.round(radius * 0.5) + '" fill="#d94b4b" opacity="0.85"/>' : '')
        + '<text x="192" y="98" text-anchor="middle" font-size="12" font-weight="900" fill="' + (hrs >= 48 && v.positive ? '#c95550' : '#5b3b2c') + '">' + esc(statusText) + '</text>'
        + '</svg></div>';
    }

    // 5. Interactive Antibody Structure Inspector
    if (v.type === 'antibodyStruct') {
      const st = getLabState(id, { part: '' });
      const infoMap = {
        fab: '【可変部（Fab先端）】Y字の先端部分。アミノ酸配列が多様で、特定の抗原（エピトープ）と鍵と鍵穴のように結合します！',
        fc: '【定常部（Fc領域など）】Y字の根元を含む共通部分。クラス（IgG・IgEなど）ごとに共通した構造をもち、食細胞やマスト細胞との結合に関わります。',
        hchain: '【H鎖（重鎖）】長いポリペプチド鎖が2本。V・D・J遺伝子断片の再構成で多様性が生まれます。',
        lchain: '【L鎖（軽鎖）】短いポリペプチド鎖が2本。V・J遺伝子断片の再構成で多様性が生まれます。',
        ss: '【ジスルフィド結合（S–S）】H鎖どうし、H鎖とL鎖を強固につなぐ共有結合です。'
      };
      return '<div class="visual-box lab-interactive" id="labBox_' + esc(id) + '">'
        + '<div class="visual-caption">🔬 抗体構造インスペクター：パーツを押して構造をチェックしよう！</div>'
        + '<div class="lab-controls">'
        + '<button type="button" class="btn btn-sm ' + (st.part === 'fab' ? 'btn-coral' : 'btn-cream') + '" onclick="FujimiLabs.setAbPart(\'' + esc(id) + '\', \'fab\')">可変部(Fab先端)</button>'
        + '<button type="button" class="btn btn-sm ' + (st.part === 'fc' ? 'btn-coral' : 'btn-cream') + '" onclick="FujimiLabs.setAbPart(\'' + esc(id) + '\', \'fc\')">定常部(Fc領域等)</button>'
        + '<button type="button" class="btn btn-sm ' + (st.part === 'hchain' ? 'btn-coral' : 'btn-cream') + '" onclick="FujimiLabs.setAbPart(\'' + esc(id) + '\', \'hchain\')">H鎖(2本)</button>'
        + '<button type="button" class="btn btn-sm ' + (st.part === 'lchain' ? 'btn-coral' : 'btn-cream') + '" onclick="FujimiLabs.setAbPart(\'' + esc(id) + '\', \'lchain\')">L鎖(2本)</button>'
        + '<button type="button" class="btn btn-sm ' + (st.part === 'ss' ? 'btn-coral' : 'btn-cream') + '" onclick="FujimiLabs.setAbPart(\'' + esc(id) + '\', \'ss\')">S-S結合</button>'
        + '</div>'
        + renderAntibodyStructSVG(st.part)
        + (st.part && infoMap[st.part] ? '<div class="lab-note">' + esc(infoMap[st.part]) + '</div>' : '')
        + '</div>';
    }

    // 6. Transfusion Visual
    if (v.type === 'transfusion') {
      const rec = v.recipient.replace('型', '');
      return '<div class="visual-box lab-interactive" id="labBox_' + esc(id) + '">'
        + '<div class="visual-caption">🩸 臨床輸血シミュレーター（ドナーの凝集原 × レシピエントの凝集素を確認！）</div>'
        + '<svg width="100%" viewBox="0 0 360 112" style="max-width:360px;" xmlns="http://www.w3.org/2000/svg">'
        + '<rect x="28" y="18" width="84" height="78" rx="14" fill="#fffdf8" stroke="#8c5f32" stroke-width="2.5"/>'
        + '<path d="M32 42 L108 42 L108 82 A10 10 0 0 1 98 92 L42 92 A10 10 0 0 1 32 82 Z" fill="#d94b54"/>'
        + '<rect x="44" y="48" width="52" height="32" rx="6" fill="#fef5df"/>'
        + '<text x="70" y="69" text-anchor="middle" font-size="14" font-weight="900" fill="#a63d5c">？型</text>'
        + '<text x="70" y="14" text-anchor="middle" font-size="10.5" font-weight="900" fill="#5b3b2c">ドナー（赤血球）</text>'
        + '<path d="M126 58 L192 58" stroke="#e56d67" stroke-width="5" stroke-linecap="round"/>'
        + '<polygon points="190,50 206,58 190,66" fill="#e56d67"/>'
        + '<text x="164" y="46" text-anchor="middle" font-size="11" font-weight="900" fill="#c95550">輸血</text>'
        + '<rect x="216" y="20" width="118" height="74" rx="16" fill="#e5f3fc" stroke="#5ea3d0" stroke-width="2.5"/>'
        + '<text x="275" y="45" text-anchor="middle" font-size="11" font-weight="900" fill="#2e719c">レシピエント（患者）</text>'
        + '<text x="275" y="75" text-anchor="middle" font-size="22" font-weight="900" fill="#245375">' + esc(rec) + '型</text>'
        + '</svg>'
        + '<div style="font-size:12px;font-weight:800;color:var(--ink-soft);margin-top:4px;">' + esc(v.note) + '</div>'
        + '</div>';
    }
    return '';
  }

  function refreshQuizLab() {
    if (window.FujimiBattle && typeof window.FujimiBattle.rerender === 'function') {
      window.FujimiBattle.rerender();
    }
  }

  // Interactive Lab Action Handlers inside Quiz
  function dropAbo(labId, which) {
    const st = getLabState(labId, { dropA: false, dropB: false });
    if (which === 'A') st.dropA = true;
    if (which === 'B') st.dropB = true;
    if (window.playTone) window.playTone('drop');
    refreshQuizLab();
  }

  function setGraphStep(labId, step) {
    const st = getLabState(labId, { step: 0 });
    st.step = step;
    if (window.playTone) window.playTone('drop');
    refreshQuizLab();
  }

  function setTubHours(labId, val) {
    const st = getLabState(labId, { hours: 0 });
    st.hours = Number(val);
    if (window.playTone) window.playTone('tap');
    refreshQuizLab();
  }

  function setAbPart(labId, part) {
    const st = getLabState(labId, { part: '' });
    st.part = (st.part === part) ? '' : part;
    if (window.playTone) window.playTone('tap');
    refreshQuizLab();
  }

  // ==========================================================================
  // Standalone Interactive Mode: ABO Typing + Emergency Transfusion Lab (5 cases)
  // ==========================================================================
  const ABO_SPECS = {
    A:  { antiA: true,  antiB: false, antigens: 'A',     antibodies: 'β（抗B）',    safeDonors: ['A', 'O'] },
    B:  { antiA: false, antiB: true,  antigens: 'B',     antibodies: 'α（抗A）',    safeDonors: ['B', 'O'] },
    AB: { antiA: true,  antiB: true,  antigens: 'A・B',  antibodies: 'なし',        safeDonors: ['A', 'B', 'AB', 'O'] },
    O:  { antiA: false, antiB: false, antigens: 'なし',  antibodies: 'α・β',        safeDonors: ['O'] }
  };

  let labSim = null;

  function startStandaloneLab() {
    if (window.FujimiBattle) window.FujimiBattle.cleanup();
    if (window.FujimiPatrol) window.FujimiPatrol.stop();
    if (window.FujimiAudio) {
      window.FujimiAudio.playTone('fanfare');
      window.FujimiAudio.playSceneBgm('battle');
    }

    const types = ['A', 'B', 'AB', 'O'];
    const cases = [];
    // Include all 4 types + 1 random extra for 5 clinical cases
    const pool = types.slice().sort(function () { return Math.random() - 0.5; });
    pool.push(types[Math.floor(Math.random() * 4)]);

    const names = ['富士見 健太さん', '桜井 美月さん', '高橋 陽翔さん', '佐藤 花音さん', '鈴木 蓮さん'];
    pool.forEach(function (t, i) {
      cases.push({
        patientName: names[i],
        bloodType: t,
        spec: ABO_SPECS[t]
      });
    });

    labSim = {
      cases: cases,
      idx: 0,
      step: 1, // 1: ABO slide test, 2: Transfusion bag pick
      dropA: false,
      dropB: false,
      pickedType: null,
      pickedDonors: [],
      stepResult: null, // { ok, msg }
      score: 0,
      maxScore: cases.length * 2,
      finished: false
    };

    renderStandaloneLab();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function standaloneDrop(which) {
    if (!labSim || labSim.step !== 1 || labSim.stepResult) return;
    if (which === 'A') labSim.dropA = true;
    if (which === 'B') labSim.dropB = true;
    if (window.playTone) window.playTone('drop');
    renderStandaloneLab();
  }

  function standaloneGuessType(guess) {
    if (!labSim || labSim.step !== 1 || labSim.stepResult) return;
    const c = labSim.cases[labSim.idx];
    labSim.pickedType = guess;
    const ok = guess === c.bloodType;
    if (ok) {
      labSim.score += 1;
      if (window.playTone) window.playTone('ok');
      labSim.stepResult = {
        ok: true,
        msg: '⭕ 正解！この患者は【' + c.bloodType + '型】（凝集原：' + c.spec.antigens + ' ／ 血清の凝集素：' + c.spec.antibodies + '）です！続いて安全な輸血バッグを選ぼう！'
      };
    } else {
      if (window.playTone) window.playTone('ng');
      labSim.stepResult = {
        ok: false,
        msg: '❌ おしい！抗A血清=' + (c.spec.antiA ? '＋' : '−') + '、抗B血清=' + (c.spec.antiB ? '＋' : '−') + ' なので正解は【' + c.bloodType + '型】です！'
      };
    }
    renderStandaloneLab();
  }

  function standaloneGoStep2() {
    if (!labSim) return;
    if (window.playTone) window.playTone('tap');
    labSim.step = 2;
    labSim.pickedDonors = [];
    labSim.stepResult = null;
    renderStandaloneLab();
  }

  function standaloneToggleDonor(t) {
    if (!labSim || labSim.step !== 2 || labSim.stepResult) return;
    if (window.playTone) window.playTone('tap');
    const i = labSim.pickedDonors.indexOf(t);
    if (i === -1) labSim.pickedDonors.push(t);
    else labSim.pickedDonors.splice(i, 1);
    renderStandaloneLab();
  }

  function standaloneSubmitTransfusion() {
    if (!labSim || labSim.step !== 2 || labSim.stepResult || labSim.pickedDonors.length === 0) return;
    const c = labSim.cases[labSim.idx];
    const expected = c.spec.safeDonors.slice().sort().join(',');
    const got = labSim.pickedDonors.slice().sort().join(',');
    const ok = expected === got;
    if (ok) {
      labSim.score += 1;
      if (window.playTone) window.playTone('crit');
      labSim.stepResult = {
        ok: true,
        msg: '⭕ 完璧なクロスマッチ！' + c.bloodType + '型の血しょう（凝集素：' + c.spec.antibodies + '）と反応しない【' + c.spec.safeDonors.join('型・') + '型】の赤血球を安全に輸血できました！（※実際の医療では原則として同型・同Rh型を輸血し、異型適合輸血は緊急時に限られます）'
      };
    } else {
      if (window.playTone) window.playTone('ng');
      labSim.stepResult = {
        ok: false,
        msg: '❌ 凝集注意！' + c.bloodType + '型の血しょうには凝集素「' + c.spec.antibodies + '」があるため、安全に赤血球を輸血できるのは【' + c.spec.safeDonors.join('型・') + '型】です！（※実際の医療では原則として同型・同Rh型を輸血し、異型適合輸血は緊急時に限られます）'
      };
    }
    renderStandaloneLab();
  }

  function standaloneNextPatient() {
    if (!labSim) return;
    if (window.playTone) window.playTone('tap');
    if (labSim.idx + 1 >= labSim.cases.length) {
      labSim.finished = true;
      const coinGain = 30 + labSim.score * 12;
      if (window.FujimiApp) {
        window.FujimiApp.addCoins(coinGain);
        if (labSim.score > (window.FujimiApp.state.labBestScore || 0)) {
          window.FujimiApp.state.labBestScore = labSim.score;
        }
        const labRank = labSim.score >= 9 ? 'S' : (labSim.score >= 7 ? 'A' : (labSim.score >= 5 ? 'B' : 'C'));
        if (window.FujimiApp.logActivity) {
          window.FujimiApp.logActivity({
            cat: 'lab',
            title: '🩸 血液型＆緊急輸血ラボ',
            detail: '全5患者 ' + labSim.score + ' / ' + labSim.maxScore + ' 正解',
            rank: labRank,
            coins: coinGain
          });
        } else {
          window.FujimiApp.saveState();
        }
      }
      labSim.coinGain = coinGain;
      if (window.playTone) window.playTone('fanfare');
      renderStandaloneLab();
      return;
    }
    labSim.idx += 1;
    labSim.step = 1;
    labSim.dropA = false;
    labSim.dropB = false;
    labSim.pickedType = null;
    labSim.pickedDonors = [];
    labSim.stepResult = null;
    renderStandaloneLab();
  }

  function renderStandaloneLab() {
    const app = document.getElementById('app');
    if (!app || !labSim) return;

    if (labSim.finished) {
      const rank = labSim.score >= 9 ? 'S' : (labSim.score >= 7 ? 'A' : (labSim.score >= 5 ? 'B' : 'C'));
      app.innerHTML = ''
        + '<div class="chart-card pop-in result-hero">'
        + '<div>' + window.FujimiArt.getFujijikaHTML(rank === 'S' || rank === 'A' ? 'celebrate' : 'happy', 136) + '</div>'
        + '<div style="font-size:13px;font-weight:900;color:var(--oak-dark);margin-top:6px;">🔬 血液検査＆輸血クロスマッチ体験ラボ</div>'
        + '<h2 style="margin:6px 0;font-size:22px;font-weight:900;">全5名の臨床検査 完了！</h2>'
        + '<div style="display:inline-flex;align-items:center;gap:12px;margin:8px 0;">'
        + '<span class="rank-badge rank-' + rank + '" style="width:52px;height:52px;font-size:26px;">' + rank + '</span>'
        + '<span class="result-score" style="margin:0;">' + labSim.score + ' / ' + labSim.maxScore + '</span>'
        + '</div>'
        + '<div style="margin:12px 0;"><span class="coin-pill">🪙 実習報酬 +' + labSim.coinGain + ' IP</span></div>'
        + '<div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:16px;">'
        + '<button class="btn btn-coral btn-lg" onclick="FujimiLabs.startStandaloneLab()">もう一度実習する</button>'
        + '<button class="btn btn-cream btn-lg" onclick="goLobby()">病院ロビーへ戻る</button>'
        + '</div>'
        + '</div>';
      return;
    }

    const c = labSim.cases[labSim.idx];
    const progressPct = Math.round(((labSim.idx * 2 + (labSim.step - 1) + (labSim.stepResult ? 1 : 0)) / labSim.maxScore) * 100);
    const mood = labSim.stepResult ? (labSim.stepResult.ok ? 'happy' : 'worried') : 'normal';
    const senseiLine = labSim.step === 1
      ? 'まずは2つのスポイトを押して試薬を滴下しよう！凝集（＋）の出方から ' + c.patientName + ' の血液型を判定してね。'
      : c.patientName + '（' + c.bloodType + '型）に安全に赤血球を輸血できるドナーの血液バッグを【すべて】選んでね！';

    let bodyHtml = '';
    if (labSim.step === 1) {
      const bothDropped = labSim.dropA && labSim.dropB;
      bodyHtml = ''
        + '<div class="visual-box lab-interactive">'
        + '<div class="visual-caption">🧪 STEP 1：スライドガラス凝集検査（患者：' + esc(c.patientName) + '）</div>'
        + '<div class="lab-controls">'
        + '<button class="btn btn-sm ' + (labSim.dropA ? 'btn-mint' : 'btn-sky') + '" onclick="FujimiLabs.standaloneDrop(\'A\')" ' + (labSim.dropA ? 'disabled' : '') + '>'
        + (labSim.dropA ? '✓ 抗A血清（α）滴下済' : '💧 抗A血清（α）を滴下') + '</button>'
        + '<button class="btn btn-sm ' + (labSim.dropB ? 'btn-mint' : 'btn-coral') + '" onclick="FujimiLabs.standaloneDrop(\'B\')" ' + (labSim.dropB ? 'disabled' : '') + '>'
        + (labSim.dropB ? '✓ 抗B血清（β）滴下済' : '💧 抗B血清（β）を滴下') + '</button>'
        + '</div>'
        + '<svg width="100%" viewBox="0 0 360 120" style="max-width:380px;" xmlns="http://www.w3.org/2000/svg">'
        + '<rect x="14" y="16" width="332" height="76" rx="10" fill="#f7fbff" stroke="#9ec4dc" stroke-width="2.2"/>'
        + '<text x="106" y="12" text-anchor="middle" font-size="11.5" font-weight="900" fill="#2e719c">抗A血清（凝集素α）</text>'
        + '<text x="254" y="12" text-anchor="middle" font-size="11.5" font-weight="900" fill="#c95550">抗B血清（凝集素β）</text>'
        + renderSlideDropSVG(106, labSim.dropA, c.spec.antiA)
        + renderSlideDropSVG(254, labSim.dropB, c.spec.antiB)
        + '</svg>'
        + '</div>'
        + '<div style="font-size:14px;font-weight:900;margin-bottom:10px;">判定した血液型を選ぼう：</div>'
        + '<div class="blood-btn-grid">'
        + ['A', 'B', 'AB', 'O'].map(function (t) {
          let cls = 'blood-pick-btn';
          if (labSim.stepResult) {
            if (t === c.bloodType) cls += ' is-ok';
            else if (t === labSim.pickedType) cls += ' is-ng';
          }
          const dis = (!bothDropped || !!labSim.stepResult) ? 'disabled' : '';
          return '<button class="' + cls + '" onclick="FujimiLabs.standaloneGuessType(\'' + t + '\')" ' + dis + '>'
            + '<span class="blood-drop-icon">🩸</span><span>' + t + '型</span>'
            + '</button>';
        }).join('')
        + '</div>'
        + (!bothDropped ? '<div style="font-size:12px;font-weight:800;color:var(--amber-dark);margin-top:8px;">※ 上の2つのスポイトを両方滴下すると判定ボタンが押せます！</div>' : '');
    } else {
      bodyHtml = ''
        + '<div class="visual-box lab-interactive">'
        + '<div class="visual-caption">🩸 STEP 2：緊急輸血クロスマッチ（レシピエント：' + esc(c.patientName) + ' ／ ' + c.bloodType + '型）</div>'
        + '<div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-bottom:10px;">'
        + '<span class="q-pill">赤血球の凝集原：' + esc(c.spec.antigens) + '</span>'
        + '<span class="q-pill" style="background:var(--sky-light);color:var(--sky-dark);border-color:#b7daf0;">血しょうの凝集素：' + esc(c.spec.antibodies) + '</span>'
        + '</div>'
        + '<div style="font-size:13px;font-weight:800;color:var(--ink-soft);">安全に輸血できるドナーの赤血球バッグを<strong>すべて</strong>選択してください（複数選択可）</div>'
        + '</div>'
        + '<div class="blood-btn-grid">'
        + ['A', 'B', 'AB', 'O'].map(function (t) {
          const selected = labSim.pickedDonors.indexOf(t) !== -1;
          let cls = 'blood-pick-btn bag-card' + (selected ? ' is-selected' : '');
          if (labSim.stepResult) {
            const isSafe = c.spec.safeDonors.indexOf(t) !== -1;
            if (isSafe) cls += ' is-ok';
            else if (selected) cls += ' is-ng';
          }
          return '<button class="' + cls + '" onclick="FujimiLabs.standaloneToggleDonor(\'' + t + '\')" ' + (labSim.stepResult ? 'disabled' : '') + '>'
            + '<span class="bag-tag">' + (selected ? '✅ 選択中' : 'ドナー') + '</span>'
            + '<span style="font-size:20px;font-weight:900;">🩸 ' + t + '型</span>'
            + '<span style="font-size:11px;color:var(--ink-soft);">凝集原：' + esc(ABO_SPECS[t].antigens) + '</span>'
            + '</button>';
        }).join('')
        + '</div>'
        + (!labSim.stepResult
          ? '<div style="display:flex;justify-content:flex-end;margin-top:12px;">'
            + '<button class="btn btn-coral btn-lg" onclick="FujimiLabs.standaloneSubmitTransfusion()" ' + (labSim.pickedDonors.length === 0 ? 'disabled' : '') + '>🩸 輸血を実行する！</button>'
            + '</div>'
          : '');
    }

    const resHtml = labSim.stepResult
      ? '<div class="explain-box ' + (labSim.stepResult.ok ? 'ok' : 'ng') + '">'
        + '<div class="explain-body">' + esc(labSim.stepResult.msg) + '</div>'
        + '<div style="display:flex;justify-content:flex-end;margin-top:12px;">'
        + (labSim.step === 1
          ? '<button class="btn btn-coral btn-lg" onclick="FujimiLabs.standaloneGoStep2()">STEP 2：輸血バッグを選ぶ →</button>'
          : '<button class="btn btn-coral btn-lg" onclick="FujimiLabs.standaloneNextPatient()">' + (labSim.idx + 1 >= labSim.cases.length ? '実習結果を見る →' : '次の患者へ →') + '</button>')
        + '</div>'
        + '</div>'
      : '';

    app.innerHTML = ''
      + '<div class="chart-card pop-in">'
      + '<div class="quiz-header">'
      + '<div>'
      + '<div style="font-size:12px;font-weight:900;color:var(--rose-dark);">🔬 体験型・臨床検査室実習</div>'
      + '<div style="font-size:16px;font-weight:900;color:var(--ink);">患者 ' + (labSim.idx + 1) + ' / ' + labSim.cases.length + '：' + esc(c.patientName) + '（現在スコア ' + labSim.score + '）</div>'
      + '</div>'
      + '<div style="display:flex;gap:6px;">'
      + '<button class="btn btn-cream btn-sm" onclick="openHandbook(6)">📖 血液型表</button>'
      + '<button class="btn btn-cream btn-sm" onclick="goLobby()">ロビーへ</button>'
      + '</div>'
      + '</div>'
      + '<div class="progress-track"><div class="progress-fill" style="width:' + progressPct + '%;"></div></div>'
      + '<div class="sensei-bar">'
      + '<div>' + window.FujimiArt.getFujijikaHTML(mood, 66) + '</div>'
      + '<div style="flex:1;"><div class="speech-speaker">🩺 ふじじか先生</div><div style="font-size:13px;font-weight:800;">' + esc(senseiLine) + '</div></div>'
      + '</div>'
      + bodyHtml
      + resHtml
      + '</div>';
  }

  window.FujimiLabs = {
    renderVisual: renderVisual,
    renderAntibodyStructSVG: renderAntibodyStructSVG,
    resetLabState: resetLabState,
    dropAbo: dropAbo,
    setGraphStep: setGraphStep,
    setTubHours: setTubHours,
    setAbPart: setAbPart,
    startStandaloneLab: startStandaloneLab,
    standaloneDrop: standaloneDrop,
    standaloneGuessType: standaloneGuessType,
    standaloneGoStep2: standaloneGoStep2,
    standaloneToggleDonor: standaloneToggleDonor,
    standaloneSubmitTransfusion: standaloneSubmitTransfusion,
    standaloneNextPatient: standaloneNextPatient
  };
})();
