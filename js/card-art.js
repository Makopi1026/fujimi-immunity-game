// ============================================================================
// Storybook Watercolor-Style Immune Cell Card Artworks (Matching Reference Style)
// Uses generated watercolor images where available + hand-crafted storybook SVG art
// ============================================================================
(function () {
  'use strict';

  const IMAGE_CARDS = {
    c_mast: 'assets/images/cards/c_mast.jpg',
    c_fujijika: 'assets/images/cards/c_fujijika.jpg'
  };

  function wrapSvg(id, bg1, bg2, body, size, isMaster) {
    const s = size || 120;
    const gid = 'cg_' + id + '_' + Math.floor(Math.random() * 10000);
    const c1 = isMaster ? '#fff9db' : bg1;
    const c2 = isMaster ? '#fde68a' : bg2;
    const masterDeco = isMaster
      ? '<rect x="3" y="3" width="134" height="134" rx="18" fill="none" stroke="#eab308" stroke-width="5.2"/>'
        + '<rect x="8.5" y="8.5" width="123" height="123" rx="13" fill="none" stroke="#f472b6" stroke-width="2" stroke-dasharray="6,4" opacity="0.8"/>'
        + '<path d="M20 18 L23 25 L30 27 L23 29 L20 36 L17 29 L10 27 L17 25 Z" fill="#f59e0b"/>'
        + '<path d="M120 104 L122 110 L128 112 L122 114 L120 120 L118 114 L112 112 L118 110 Z" fill="#ec4899"/>'
        + '<path d="M103 15 L107 26 L113 19 L118 26 L122 15 L120 30 L105 30 Z" fill="#f5c542" stroke="#713f12" stroke-width="1.7" stroke-linejoin="round"/>'
      : '';
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 140 140" class="art-card-svg' + (isMaster ? ' art-master-svg' : '') + '" xmlns="http://www.w3.org/2000/svg">'
      + '<defs>'
      + '<radialGradient id="' + gid + '" cx="50%" cy="46%" r="54%">'
      + '<stop offset="0%" stop-color="' + c1 + '"/>'
      + '<stop offset="72%" stop-color="' + c2 + '"/>'
      + '<stop offset="100%" stop-color="' + (isMaster ? '#fce7f3' : '#fffdf8') + '"/>'
      + '</radialGradient>'
      + '</defs>'
      + '<rect x="0" y="0" width="140" height="140" rx="20" fill="url(#' + gid + ')"/>'
      + (isMaster ? '<circle cx="70" cy="70" r="56" fill="#fef08a" opacity="0.38"/>' : '')
      + body
      + masterDeco
      + '</svg>';
  }

  function renderCardArtwork(card, size, extraClass, masterOverride) {
    const s = size || 110;
    const isMaster = typeof masterOverride === 'boolean'
      ? masterOverride
      : !!(window.FujimiAvatar && window.FujimiAvatar.isMasterCard && window.FujimiAvatar.isMasterCard(card.id));

    if (IMAGE_CARDS[card.id]) {
      const imgHtml = '<img src="' + IMAGE_CARDS[card.id] + '" alt="' + card.name + '" width="' + s + '" height="' + s + '" class="art-portrait art-card ' + (extraClass || '') + (isMaster ? ' art-master-img' : '') + '" style="width:' + s + 'px;height:' + s + 'px;" loading="lazy"/>';
      if (isMaster && s >= 44) {
        return '<span class="master-card-art-wrap" style="width:' + s + 'px;height:' + s + 'px;">'
          + imgHtml
          + '<span class="master-art-crown" aria-hidden="true">👑</span>'
          + '</span>';
      }
      return imgHtml;
    }

    const ink = '#4a372c';
    const w = function (id, bg1, bg2, body) { return wrapSvg(id, bg1, bg2, body, s, isMaster); };
    let svg = '';
    if (card.id === 'c_neutro') {
      svg = w('neutro', '#e6f4ff', '#c8e4fb',
        // Sparkling dots
        '<circle cx="24" cy="28" r="3" fill="#77b7e0" opacity="0.7"/>'
        + '<circle cx="118" cy="34" r="4" fill="#f3c15c" opacity="0.7"/>'
        // Cape
        + '<path d="M40 84 Q24 106 38 116 L102 116 Q116 106 100 84 Z" fill="#6aaae0" stroke="' + ink + '" stroke-width="3" stroke-linejoin="round"/>'
        // Round Leukocyte Body
        + '<circle cx="70" cy="72" r="36" fill="#fffdf8" stroke="' + ink + '" stroke-width="3.4"/>'
        + '<ellipse cx="70" cy="78" rx="31" ry="26" fill="#edf6fd" opacity="0.65"/>'
        // Multi-lobed nucleus emblem on headband/forehead
        + '<path d="M42 52 Q70 42 98 52 L96 60 Q70 50 44 60 Z" fill="#4f95cf" stroke="' + ink + '" stroke-width="2.6"/>'
        + '<circle cx="62" cy="51" r="4" fill="#9bd3f7" stroke="' + ink + '" stroke-width="1.8"/>'
        + '<circle cx="70" cy="49" r="4.4" fill="#9bd3f7" stroke="' + ink + '" stroke-width="1.8"/>'
        + '<circle cx="78" cy="51" r="4" fill="#9bd3f7" stroke="' + ink + '" stroke-width="1.8"/>'
        // Cute Eyes & Cheeks
        + '<ellipse cx="52" cy="78" rx="6" ry="3.8" fill="#f59ea5" opacity="0.72"/>'
        + '<ellipse cx="88" cy="78" rx="6" ry="3.8" fill="#f59ea5" opacity="0.72"/>'
        + '<circle cx="58" cy="71" r="3.6" fill="' + ink + '"/><circle cx="59" cy="70" r="1.2" fill="#fff"/>'
        + '<circle cx="82" cy="71" r="3.6" fill="' + ink + '"/><circle cx="83" cy="70" r="1.2" fill="#fff"/>'
        + '<path d="M64 80 Q70 86 76 80" fill="none" stroke="' + ink + '" stroke-width="2.8" stroke-linecap="round"/>'
        // Shield on right
        + '<path d="M98 72 L120 79 L118 98 C117 107 109 113 102 116 C95 113 88 107 87 98 L85 79 Z" fill="#77b7e0" stroke="' + ink + '" stroke-width="3" stroke-linejoin="round"/>'
        + '<path d="M102 85 L102 103 M94 94 L110 94" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'
        // Wooden baton left
        + '<line x1="28" y1="64" x2="42" y2="90" stroke="#c89a60" stroke-width="6.5" stroke-linecap="round"/>'
        + '<line x1="28" y1="64" x2="42" y2="90" stroke="' + ink + '" stroke-width="2" stroke-linecap="round"/>');
    } else if (card.id === 'c_platelet') {
      svg = w('platelet', '#fff1e6', '#fbd9cc',
        // Golden Fibrin Mesh behind
        '<path d="M22 96 Q70 76 118 96 M26 110 Q70 90 114 110 M40 80 L56 118 M70 74 L70 118 M100 80 L84 118" stroke="#e6a83a" stroke-width="3.2" fill="none" stroke-linecap="round"/>'
        // Sprite 1 (Left)
        + '<circle cx="50" cy="76" r="24" fill="#f7a8a3" stroke="' + ink + '" stroke-width="3"/>'
        + '<path d="M30 66 Q50 48 70 66 Z" fill="#f5c542" stroke="' + ink + '" stroke-width="2.6"/>'
        + '<circle cx="43" cy="76" r="2.8" fill="' + ink + '"/><circle cx="57" cy="76" r="2.8" fill="' + ink + '"/>'
        + '<path d="M46 83 Q50 87 54 83" fill="none" stroke="' + ink + '" stroke-width="2.3" stroke-linecap="round"/>'
        // Sprite 2 (Right)
        + '<circle cx="92" cy="72" r="22" fill="#f9bcb7" stroke="' + ink + '" stroke-width="3"/>'
        + '<path d="M74 62 Q92 46 110 62 Z" fill="#f5c542" stroke="' + ink + '" stroke-width="2.6"/>'
        + '<circle cx="85" cy="72" r="2.8" fill="' + ink + '"/><circle cx="99" cy="72" r="2.8" fill="' + ink + '"/>'
        + '<path d="M88 79 Q92 83 96 79" fill="none" stroke="' + ink + '" stroke-width="2.3" stroke-linecap="round"/>'
        // Bandage badge
        + '<rect x="50" y="98" width="40" height="18" rx="7" fill="#fffdf8" stroke="' + ink + '" stroke-width="2.6"/>'
        + '<path d="M70 102 L70 112 M65 107 L75 107" stroke="#e56d67" stroke-width="3" stroke-linecap="round"/>');
    } else if (card.id === 'c_lysozyme') {
      svg = w('lysozyme', '#e6fbf3', '#bfeede',
        // Water droplets
        '<circle cx="28" cy="40" r="6" fill="#9ae2cb" opacity="0.7"/>'
        + '<circle cx="114" cy="46" r="5" fill="#77b7e0" opacity="0.65"/>'
        // Teardrop Fairy Body
        + '<path d="M70 18 C70 18 106 58 106 84 C106 105 90 120 70 120 C50 120 34 105 34 84 C34 58 70 18 70 18 Z" fill="#82d4b8" stroke="' + ink + '" stroke-width="3.4" stroke-linejoin="round"/>'
        + '<path d="M52 68 Q46 82 54 96" fill="none" stroke="#d8f9ee" stroke-width="4" stroke-linecap="round"/>'
        // Cute face
        + '<ellipse cx="53" cy="86" rx="5.5" ry="3.5" fill="#f59ea5" opacity="0.72"/>'
        + '<ellipse cx="87" cy="86" rx="5.5" ry="3.5" fill="#f59ea5" opacity="0.72"/>'
        + '<circle cx="60" cy="78" r="3.4" fill="' + ink + '"/><circle cx="80" cy="78" r="3.4" fill="' + ink + '"/>'
        + '<path d="M65 86 Q70 92 75 86" fill="none" stroke="' + ink + '" stroke-width="2.6" stroke-linecap="round"/>'
        // Golden Scissors cutting cell wall
        + '<g transform="translate(88 86) rotate(-20)">'
        + '<line x1="-10" y1="0" x2="18" y2="-10" stroke="#f3c15c" stroke-width="4.5" stroke-linecap="round"/>'
        + '<line x1="-10" y1="0" x2="18" y2="10" stroke="#f3c15c" stroke-width="4.5" stroke-linecap="round"/>'
        + '<circle cx="-12" cy="-6" r="6" fill="none" stroke="' + ink + '" stroke-width="2.6"/>'
        + '<circle cx="-12" cy="6" r="6" fill="none" stroke="' + ink + '" stroke-width="2.6"/>'
        + '</g>');
    } else if (card.id === 'c_macro') {
      svg = w('macro', '#fff6dc', '#fce2a6',
        // Big cozy amoeboid cloak body
        '<path d="M70 26 C92 24 106 38 112 56 C122 68 122 86 110 98 C102 114 86 120 70 118 C52 120 36 112 28 96 C18 84 20 66 30 56 C36 38 50 26 70 26 Z" fill="#f5c96b" stroke="' + ink + '" stroke-width="3.4" stroke-linejoin="round"/>'
        + '<ellipse cx="70" cy="74" rx="34" ry="30" fill="#fff7e2"/>'
        // Cheery eyes and wide smile
        + '<ellipse cx="48" cy="76" rx="6.5" ry="4" fill="#f59ea5" opacity="0.72"/>'
        + '<ellipse cx="92" cy="76" rx="6.5" ry="4" fill="#f59ea5" opacity="0.72"/>'
        + '<path d="M53 68 Q59 61 65 68" fill="none" stroke="' + ink + '" stroke-width="3" stroke-linecap="round"/>'
        + '<path d="M75 68 Q81 61 87 68" fill="none" stroke="' + ink + '" stroke-width="3" stroke-linecap="round"/>'
        + '<path d="M60 79 Q70 91 80 79 Z" fill="#ee827c" stroke="' + ink + '" stroke-width="2.4" stroke-linejoin="round"/>'
        // Golden Cytokine Sparkles
        + '<circle cx="24" cy="34" r="5" fill="#f5c542" stroke="' + ink + '" stroke-width="1.6"/>'
        + '<circle cx="116" cy="34" r="4" fill="#ee827c" stroke="' + ink + '" stroke-width="1.6"/>'
        // Fork & Spoon badge
        + '<path d="M36 96 L48 112 M104 96 L92 112" stroke="#8c5f32" stroke-width="3.5" stroke-linecap="round"/>');
    } else if (card.id === 'c_dendritic') {
      svg = w('dendritic', '#fff8e2', '#f3dba2',
        // Star-like dendritic tendrils
        '<path d="M70 14 L78 40 L108 26 L94 52 L124 62 L98 76 L116 104 L86 94 L82 124 L68 98 L44 120 L52 92 L22 98 L42 74 L18 54 L48 52 L38 24 L62 40 Z" fill="#edd088" stroke="' + ink + '" stroke-width="3.2" stroke-linejoin="round"/>'
        // Cute center face
        + '<circle cx="70" cy="70" r="24" fill="#fffdf6" stroke="' + ink + '" stroke-width="2.6"/>'
        // Scout Beret
        + '<path d="M48 54 Q70 38 92 54 Q70 59 48 54 Z" fill="#5bb89a" stroke="' + ink + '" stroke-width="2.6"/>'
        + '<circle cx="62" cy="70" r="3.2" fill="' + ink + '"/><circle cx="78" cy="70" r="3.2" fill="' + ink + '"/>'
        + '<ellipse cx="54" cy="76" rx="4.5" ry="3" fill="#f59ea5" opacity="0.72"/>'
        + '<ellipse cx="86" cy="76" rx="4.5" ry="3" fill="#f59ea5" opacity="0.72"/>'
        + '<path d="M65 78 Q70 83 75 78" fill="none" stroke="' + ink + '" stroke-width="2.4" stroke-linecap="round"/>'
        // Magnifying glass
        + '<circle cx="106" cy="96" r="10" fill="#e5f3fc" stroke="' + ink + '" stroke-width="2.8"/>'
        + '<line x1="113" y1="103" x2="122" y2="112" stroke="#8c5f32" stroke-width="4.5" stroke-linecap="round"/>');
    } else if (card.id === 'c_memory') {
      svg = w('memory', '#e8f8fd', '#bce5f5',
        // Memory Book & Halo
        '<ellipse cx="70" cy="24" rx="22" ry="6" fill="none" stroke="#f5c542" stroke-width="3.5"/>'
        + '<circle cx="70" cy="72" r="34" fill="#8fd4ee" stroke="' + ink + '" stroke-width="3.4"/>'
        + '<circle cx="70" cy="72" r="26" fill="#eef9fe"/>'
        + '<circle cx="60" cy="68" r="3.4" fill="' + ink + '"/><circle cx="80" cy="68" r="3.4" fill="' + ink + '"/>'
        + '<ellipse cx="52" cy="75" rx="5" ry="3.2" fill="#f59ea5" opacity="0.7"/>'
        + '<ellipse cx="88" cy="75" rx="5" ry="3.2" fill="#f59ea5" opacity="0.7"/>'
        + '<path d="M64 78 Q70 84 76 78" fill="none" stroke="' + ink + '" stroke-width="2.6" stroke-linecap="round"/>'
        // Open Memory Notebook
        + '<path d="M38 98 L70 92 L102 98 L98 120 L70 114 L42 120 Z" fill="#fffdf8" stroke="' + ink + '" stroke-width="2.8" stroke-linejoin="round"/>'
        + '<line x1="70" y1="92" x2="70" y2="114" stroke="' + ink + '" stroke-width="2.4"/>'
        + '<path d="M48 104 L62 102 M78 102 L92 104" stroke="#5ea3d0" stroke-width="2.4" stroke-linecap="round"/>');
    } else if (card.id === 'c_nk') {
      svg = w('nk', '#eaf1ff', '#c5d8fa',
        // Lightning aura
        '<polygon points="26,28 38,44 30,46 40,64 20,44 29,42" fill="#f5c542" stroke="' + ink + '" stroke-width="2"/>'
        + '<polygon points="116,26 106,44 114,46 102,64 122,42 113,40" fill="#f5c542" stroke="' + ink + '" stroke-width="2"/>'
        // Flowing dark-blue scarf
        + '<path d="M38 86 Q18 96 26 112 L52 104 Z" fill="#4f74c9" stroke="' + ink + '" stroke-width="2.6"/>'
        // Cool NK Hero Cell
        + '<circle cx="70" cy="74" r="34" fill="#7da8ea" stroke="' + ink + '" stroke-width="3.4"/>'
        + '<circle cx="70" cy="74" r="27" fill="#f2f6ff"/>'
        // Visor / confident eyes
        + '<path d="M46 66 L64 70 M94 66 L76 70" stroke="' + ink + '" stroke-width="3" stroke-linecap="round"/>'
        + '<circle cx="58" cy="74" r="3.6" fill="' + ink + '"/><circle cx="82" cy="74" r="3.6" fill="' + ink + '"/>'
        + '<path d="M62 84 Q70 89 79 83" fill="none" stroke="' + ink + '" stroke-width="2.8" stroke-linecap="round"/>'
        // Star Emblem
        + '<path d="M70 30 L74 39 L84 40 L76 46 L78 55 L70 50 L62 55 L64 46 L56 40 L66 39 Z" fill="#f5c542" stroke="' + ink + '" stroke-width="2"/>');
    } else if (card.id === 'c_bcell') {
      svg = w('bcell', '#fff0f6', '#fad0e1',
        // Flying Y-shaped Antibodies
        '<path d="M26 42 L26 32 L18 24 M26 32 L34 24" stroke="#e05c8a" stroke-width="4" stroke-linecap="round" fill="none"/>'
        + '<path d="M114 42 L114 32 L106 24 M114 32 L122 24" stroke="#e05c8a" stroke-width="4" stroke-linecap="round" fill="none"/>'
        // Plasma Cell Archer
        + '<ellipse cx="70" cy="78" rx="36" ry="33" fill="#f29cb9" stroke="' + ink + '" stroke-width="3.4"/>'
        + '<ellipse cx="70" cy="78" rx="28" ry="25" fill="#fff6f9"/>'
        // Cute face
        + '<ellipse cx="52" cy="82" rx="5.5" ry="3.5" fill="#f59ea5" opacity="0.8"/>'
        + '<ellipse cx="88" cy="82" rx="5.5" ry="3.5" fill="#f59ea5" opacity="0.8"/>'
        + '<circle cx="60" cy="74" r="3.4" fill="' + ink + '"/><circle cx="80" cy="74" r="3.4" fill="' + ink + '"/>'
        + '<path d="M65 84 Q70 89 75 84" fill="none" stroke="' + ink + '" stroke-width="2.6" stroke-linecap="round"/>'
        // Ribbon Bow + Y-antibody Staff
        + '<path d="M58 46 L70 52 L82 46 L78 38 L70 44 L62 38 Z" fill="#de5b88" stroke="' + ink + '" stroke-width="2.2"/>'
        + '<path d="M104 114 L104 72 L92 58 M104 72 L116 58" stroke="#f3c15c" stroke-width="5.5" stroke-linecap="round" fill="none"/>'
        + '<path d="M104 114 L104 72 L92 58 M104 72 L116 58" stroke="' + ink + '" stroke-width="1.8" stroke-linecap="round" fill="none"/>');
    } else if (card.id === 'c_killer') {
      svg = w('killer', '#eeeaff', '#cfc4f7',
        // Sword behind
        '<line x1="28" y1="108" x2="114" y2="24" stroke="#7c5fd1" stroke-width="8" stroke-linecap="round"/>'
        + '<line x1="28" y1="108" x2="114" y2="24" stroke="#e9e2ff" stroke-width="3" stroke-linecap="round"/>'
        // Killer T Knight Body
        + '<circle cx="68" cy="76" r="34" fill="#7784d9" stroke="' + ink + '" stroke-width="3.4"/>'
        + '<circle cx="68" cy="76" r="26" fill="#f5f4ff"/>'
        // T-Emblem Helmet
        + '<path d="M40 58 Q68 38 96 58 L92 64 Q68 52 44 64 Z" fill="#5964b8" stroke="' + ink + '" stroke-width="2.8"/>'
        + '<path d="M60 48 L76 48 M68 48 L68 60" stroke="#fde047" stroke-width="3.5" stroke-linecap="round"/>'
        // Fierce cute eyes
        + '<path d="M50 72 L62 75 M86 72 L74 75" stroke="' + ink + '" stroke-width="2.8" stroke-linecap="round"/>'
        + '<circle cx="58" cy="78" r="3.4" fill="' + ink + '"/><circle cx="78" cy="78" r="3.4" fill="' + ink + '"/>'
        + '<path d="M63 87 Q68 91 74 87" fill="none" stroke="' + ink + '" stroke-width="2.6" stroke-linecap="round"/>');
    } else if (card.id === 'c_helper') {
      svg = w('helper', '#fff7d6', '#fde093',
        // Radiant SSR Sunburst Rings
        '<circle cx="70" cy="74" r="52" fill="none" stroke="#f5c542" stroke-width="2.5" stroke-dasharray="6,5"/>'
        + '<path d="M22 36 L26 26 L30 36 L40 40 L30 44 L26 54 L22 44 L12 40 Z" fill="#f5c542"/>'
        + '<path d="M112 34 L115 26 L118 34 L126 37 L118 40 L115 48 L112 40 L104 37 Z" fill="#ee827c"/>'
        // Royal Cloak
        + '<path d="M36 86 Q26 112 46 122 L94 122 Q114 112 104 86 Z" fill="#e56d67" stroke="' + ink + '" stroke-width="3"/>'
        // Commander Body
        + '<circle cx="70" cy="76" r="34" fill="#f8c84c" stroke="' + ink + '" stroke-width="3.4"/>'
        + '<circle cx="70" cy="76" r="27" fill="#fffdf3"/>'
        // Golden Crown
        + '<path d="M46 46 L52 24 L62 36 L70 20 L78 36 L88 24 L94 46 Z" fill="#f5c542" stroke="' + ink + '" stroke-width="3" stroke-linejoin="round"/>'
        + '<circle cx="70" cy="37" r="3.5" fill="#e56d67"/>'
        // Smiling noble face
        + '<ellipse cx="52" cy="80" rx="5.5" ry="3.5" fill="#f59ea5" opacity="0.78"/>'
        + '<ellipse cx="88" cy="80" rx="5.5" ry="3.5" fill="#f59ea5" opacity="0.78"/>'
        + '<circle cx="60" cy="73" r="3.6" fill="' + ink + '"/><circle cx="61" cy="72" r="1.2" fill="#fff"/>'
        + '<circle cx="80" cy="73" r="3.6" fill="' + ink + '"/><circle cx="81" cy="72" r="1.2" fill="#fff"/>'
        + '<path d="M63 83 Q70 90 77 83" fill="none" stroke="' + ink + '" stroke-width="2.8" stroke-linecap="round"/>'
        // Baton of Cytokines
        + '<line x1="102" y1="62" x2="118" y2="108" stroke="#c89a60" stroke-width="4.5" stroke-linecap="round"/>'
        + '<circle cx="101" cy="60" r="7" fill="#fde047" stroke="' + ink + '" stroke-width="2.4"/>');
    } else {
      svg = w('def', '#fff5e4', '#f2dec0', '<circle cx="70" cy="70" r="36" fill="' + card.color + '" stroke="' + ink + '" stroke-width="3.2"/>');
    }

    return svg;
  }

  window.FujimiCardArt = {
    render: renderCardArtwork
  };
  if (window.FujimiArt) {
    window.FujimiArt.getCardArtHTML = renderCardArtwork;
  }
})();
