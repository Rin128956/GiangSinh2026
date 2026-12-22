(() => {
  'use strict';

  const canvas = document.getElementById('sceneCanvas');
  const ctx = canvas.getContext('2d', { alpha: false });

  const phaseCaption = document.getElementById('phaseCaption');
  const windMeter = document.getElementById('windMeter');
  const windMeterFill = document.getElementById('windMeterFill');
  const autoWindBtn = document.getElementById('autoWindBtn');

  const treeCardButton = document.getElementById('treeCardButton');
  const replayBtn = document.getElementById('replayBtn');
  const musicBtn = document.getElementById('musicBtn');
  const musicLabel = document.getElementById('musicLabel');

  const cardModal = document.getElementById('cardModal');
  const modalBackdrop = document.getElementById('modalBackdrop');
  const closeCardBtn = document.getElementById('closeCardBtn');
  const customizeToggleBtn = document.getElementById('customizeToggleBtn');
  const customizerForm = document.getElementById('customizerForm');
  const copyLinkBtn = document.getElementById('copyLinkBtn');
  const toastMessage = document.getElementById('toastMessage');

  const recipientDisplay = document.getElementById('recipientDisplay');
  const messageDisplay = document.getElementById('messageDisplay');
  const senderDisplay = document.getElementById('senderDisplay');

  const toInput = document.getElementById('toInput');
  const msgInput = document.getElementById('msgInput');
  const fromInput = document.getElementById('fromInput');

  const POST_TIMELINE = {
    STAR_APPEAR: 3.1,
    CARD_DROP_START: 4.1,
    CARD_LANDED: 7.0,
  };

  let width = 0;
  let height = 0;
  let dpr = 1;

  let treeMetrics = {
    centerX: 0,
    topY: 0,
    bottomY: 0,
    height: 0,
    maxRadius: 0,
    moonX: 0,
    moonY: 0,
    moonR: 0,
    cardX: 0,
    cardY: 0,
    initialCardX: 0,
    initialCardY: 0,
  };

  // Offscreen cached layers for locked 60fps performance
  let skyCacheCanvas = null;
  let iceAuraCanvas = null;
  let warmAuraCanvas = null;
  let landedTreeCanvas = null;
  let landedTreeBaked = false;
  let garlandsCacheCanvas = null;
  let garlandsBaked = false;
  let sprites = null;

  let twinkleStars = [];
  let ambientSnow = [];
  let treeSnow = [];
  let pointerTrail = [];
  let autoWindRibbons = [];
  let garlands = [];
  let fairyLights = [];
  let ornaments = [];
  let icicles = [];
  let bows = [];
  let gifts = [];
  let sparkles = [];

  // Interactive wind & formation state
  let startTime = performance.now();
  let treeProgress = 0;
  let windEnergy = 0;
  let autoWind = false;
  let treeFormed = false;
  let treeFormedAt = null;
  let cardDropStarted = false;
  let cardCaught = false;
  let cardTrailTimer = 0;
  let currentCaptionKey = '';

  // Card playful hop state
  let cardHopCount = 0;
  let starReplacedByCard = false;
  let lastHopEndElapsed = -99;
  const cardHop = {
    active: false,
    startElapsed: 0,
    duration: 0.56,
    fromX: 0,
    fromY: 0,
    toX: 0,
    toY: 0,
    arcHeight: 55,
    isFinalToStar: false,
  };

  const pointer = {
    x: 0,
    y: 0,
    lastX: null,
    lastY: null,
    vx: 0,
    vy: 0,
    active: false,
  };

  const rand = (min, max) => min + Math.random() * (max - min);
  const clamp = (val, min, max) => Math.max(min, Math.min(max, val));
  const lerp = (a, b, t) => a + (b - a) * t;

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function createOffscreenCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.floor(w));
    c.height = Math.max(1, Math.floor(h));
    return c;
  }

  function createSprites() {
    const makeSnowSprite = (c0, c1, c2) => {
      const c = createOffscreenCanvas(48, 48);
      const sCtx = c.getContext('2d');
      const g = sCtx.createRadialGradient(24, 24, 1, 24, 24, 22);
      g.addColorStop(0, c0);
      g.addColorStop(0.32, c1);
      g.addColorStop(0.68, c2);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      sCtx.fillStyle = g;
      sCtx.fillRect(0, 0, 48, 48);
      return c;
    };

    const bokehSnow = createOffscreenCanvas(48, 48);
    const bCtx = bokehSnow.getContext('2d');
    const bg = bCtx.createRadialGradient(24, 24, 2, 24, 24, 23);
    bg.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
    bg.addColorStop(0.45, 'rgba(230, 245, 255, 0.34)');
    bg.addColorStop(0.82, 'rgba(205, 232, 255, 0.14)');
    bg.addColorStop(1, 'rgba(205, 232, 255, 0)');
    bCtx.fillStyle = bg;
    bCtx.fillRect(0, 0, 48, 48);

    const makeCrystal = (branchStyle) => {
      const c = createOffscreenCanvas(48, 48);
      const cCtx = c.getContext('2d');
      cCtx.translate(24, 24);
      cCtx.strokeStyle = 'rgba(245, 252, 255, 0.96)';
      cCtx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        cCtx.rotate(Math.PI / 3);
        cCtx.lineWidth = 1.4;
        cCtx.beginPath();
        cCtx.moveTo(0, 0);
        cCtx.lineTo(0, -18);
        cCtx.stroke();

        cCtx.lineWidth = 1.0;
        cCtx.beginPath();
        cCtx.moveTo(0, -7.5);
        cCtx.lineTo(-4.2, -11.7);
        cCtx.moveTo(0, -7.5);
        cCtx.lineTo(4.2, -11.7);
        cCtx.moveTo(0, -13);
        cCtx.lineTo(-3.2, -16.2);
        cCtx.moveTo(0, -13);
        cCtx.lineTo(3.2, -16.2);
        cCtx.stroke();

        if (branchStyle === 1) {
          cCtx.beginPath();
          cCtx.moveTo(0, -4);
          cCtx.lineTo(-2.4, -6.4);
          cCtx.moveTo(0, -4);
          cCtx.lineTo(2.4, -6.4);
          cCtx.stroke();
        }
      }
      return c;
    };

    const makeGlow = (inner, mid, outer) => {
      const c = createOffscreenCanvas(64, 64);
      const gCtx = c.getContext('2d');
      const g = gCtx.createRadialGradient(32, 32, 1, 32, 32, 31);
      g.addColorStop(0, inner);
      g.addColorStop(0.24, mid);
      g.addColorStop(0.62, outer);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      gCtx.fillStyle = g;
      gCtx.fillRect(0, 0, 64, 64);
      return c;
    };

    // Pre-rendered 5-pointed faceted gold star sprite
    const starSprite = createOffscreenCanvas(64, 64);
    const stCtx = starSprite.getContext('2d');
    stCtx.translate(32, 32);
    stCtx.beginPath();
    const outerR = 22;
    const innerR = 9.2;
    for (let i = 0; i < 10; i++) {
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? outerR : innerR;
      const sx = Math.cos(angle) * rad;
      const sy = Math.sin(angle) * rad;
      if (i === 0) stCtx.moveTo(sx, sy);
      else stCtx.lineTo(sx, sy);
    }
    stCtx.closePath();
    const starGrad = stCtx.createRadialGradient(-2, -4, 1, 0, 0, outerR);
    starGrad.addColorStop(0, '#ffffff');
    starGrad.addColorStop(0.45, '#ffe8a3');
    starGrad.addColorStop(1, '#e69b42');
    stCtx.fillStyle = starGrad;
    stCtx.fill();

    return {
      snowWhite: makeSnowSprite(
        'rgba(255, 255, 255, 0.98)',
        'rgba(242, 249, 255, 0.85)',
        'rgba(216, 238, 255, 0.25)'
      ),
      snowIce: makeSnowSprite(
        'rgba(222, 242, 255, 0.95)',
        'rgba(182, 222, 252, 0.78)',
        'rgba(135, 192, 240, 0.22)'
      ),
      snowShadow: makeSnowSprite(
        'rgba(116, 158, 214, 0.88)',
        'rgba(82, 122, 182, 0.7)',
        'rgba(52, 86, 142, 0.18)'
      ),
      bokehSnow,
      crystalA: makeCrystal(0),
      crystalB: makeCrystal(1),
      glowWarm: makeGlow('rgba(255,255,245,1)', 'rgba(255,222,125,0.75)', 'rgba(246,168,55,0.2)'),
      glowIce: makeGlow('rgba(255,255,255,1)', 'rgba(168,236,255,0.72)', 'rgba(85,185,255,0.18)'),
      glowRose: makeGlow('rgba(255,250,252,1)', 'rgba(255,165,185,0.68)', 'rgba(235,80,118,0.18)'),
      glowEmerald: makeGlow('rgba(245,255,250,1)', 'rgba(140,250,210,0.68)', 'rgba(46,196,160,0.18)'),
      starSprite,
    };
  }

  function createBaubleSprite(r, colorSet) {
    const pad = 12;
    const size = Math.ceil((r + pad) * 2);
    const c = createOffscreenCanvas(size * dpr, size * dpr);
    const oCtx = c.getContext('2d');
    oCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    oCtx.translate(size * 0.5, size * 0.5);

    oCtx.strokeStyle = 'rgba(255, 232, 165, 0.88)';
    oCtx.lineWidth = 1.0;
    oCtx.beginPath();
    oCtx.moveTo(0, -r - 7);
    oCtx.lineTo(0, -r - 2.5);
    oCtx.stroke();

    oCtx.beginPath();
    oCtx.arc(0, -r - 2.5, 1.8, 0, Math.PI * 2);
    oCtx.stroke();

    oCtx.fillStyle = '#f6bd60';
    oCtx.fillRect(-r * 0.28, -r - 2.2, r * 0.56, 3.6);

    oCtx.save();
    oCtx.beginPath();
    oCtx.arc(0, 0, r, 0, Math.PI * 2);
    oCtx.clip();

    const grad = oCtx.createRadialGradient(-r * 0.34, -r * 0.36, r * 0.08, 0, 0, r);
    grad.addColorStop(0, colorSet.highlight);
    grad.addColorStop(0.42, colorSet.base);
    grad.addColorStop(0.88, colorSet.shadow);
    grad.addColorStop(1, colorSet.rim);
    oCtx.fillStyle = grad;
    oCtx.fillRect(-r, -r, r * 2, r * 2);

    if (colorSet.pattern === 'band') {
      oCtx.strokeStyle = 'rgba(255, 235, 175, 0.72)';
      oCtx.lineWidth = 1.4;
      oCtx.beginPath();
      oCtx.ellipse(0, 0, r * 1.02, r * 0.28, -0.15, 0, Math.PI);
      oCtx.stroke();
    } else if (colorSet.pattern === 'stripes') {
      oCtx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
      oCtx.lineWidth = 1.6;
      for (let sx = -r; sx <= r; sx += r * 0.55) {
        oCtx.beginPath();
        oCtx.moveTo(sx - 3, -r);
        oCtx.lineTo(sx + 4, r);
        oCtx.stroke();
      }
    } else {
      oCtx.fillStyle = 'rgba(255, 245, 210, 0.65)';
      for (let d = -1; d <= 1; d++) {
        oCtx.beginPath();
        oCtx.arc(d * r * 0.42, r * 0.12, 1.15, 0, Math.PI * 2);
        oCtx.fill();
      }
    }
    oCtx.restore();

    oCtx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    oCtx.beginPath();
    oCtx.ellipse(-r * 0.34, -r * 0.34, r * 0.22, r * 0.13, -Math.PI / 4, 0, Math.PI * 2);
    oCtx.fill();

    return { canvas: c, size };
  }

  function createBowSprite(bow) {
    const size = 40;
    const c = createOffscreenCanvas(size * dpr, size * dpr);
    const bCtx = c.getContext('2d');
    bCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bCtx.translate(size * 0.5, size * 0.42);

    bCtx.fillStyle = bow.color;
    bCtx.beginPath();
    bCtx.moveTo(-2, 1);
    bCtx.lineTo(-10, 14);
    bCtx.lineTo(-5, 11.5);
    bCtx.lineTo(0, 2.5);
    bCtx.lineTo(5, 11.5);
    bCtx.lineTo(10, 14);
    bCtx.lineTo(2, 1);
    bCtx.closePath();
    bCtx.fill();

    const loopGradL = bCtx.createLinearGradient(-12, -4, 0, 2);
    loopGradL.addColorStop(0, bow.highlight);
    loopGradL.addColorStop(1, bow.color);
    bCtx.fillStyle = loopGradL;
    bCtx.strokeStyle = bow.trim;
    bCtx.lineWidth = 0.8;
    bCtx.beginPath();
    bCtx.ellipse(-6.5, -1, 6.5, 3.8, -0.25, 0, Math.PI * 2);
    bCtx.fill();
    bCtx.stroke();

    const loopGradR = bCtx.createLinearGradient(0, -4, 12, 2);
    loopGradR.addColorStop(0, bow.color);
    loopGradR.addColorStop(1, bow.highlight);
    bCtx.fillStyle = loopGradR;
    bCtx.beginPath();
    bCtx.ellipse(6.5, -1, 6.5, 3.8, 0.25, 0, Math.PI * 2);
    bCtx.fill();
    bCtx.stroke();

    bCtx.fillStyle = bow.trim;
    bCtx.beginPath();
    bCtx.arc(0, -1, 2.5, 0, Math.PI * 2);
    bCtx.fill();

    return { canvas: c, size };
  }

  function createGiftSprite(gift) {
    const padX = 16;
    const padTop = 18;
    const padBottom = 10;
    const cw = gift.w + padX * 2;
    const ch = gift.h + padTop + padBottom;
    const c = createOffscreenCanvas(cw * dpr, ch * dpr);
    const gCtx = c.getContext('2d');
    gCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    gCtx.translate(cw * 0.5, ch - padBottom);

    const w = gift.w;
    const h = gift.h;

    gCtx.fillStyle = 'rgba(5, 12, 28, 0.45)';
    gCtx.beginPath();
    gCtx.ellipse(0, 2, w * 0.62, 5, 0, 0, Math.PI * 2);
    gCtx.fill();

    const boxGrad = gCtx.createLinearGradient(-w / 2, -h, w / 2, 0);
    boxGrad.addColorStop(0, gift.boxHighlight);
    boxGrad.addColorStop(1, gift.boxColor);
    gCtx.fillStyle = boxGrad;
    gCtx.fillRect(-w / 2, -h, w, h);

    gCtx.save();
    gCtx.beginPath();
    gCtx.rect(-w / 2, -h, w, h);
    gCtx.clip();
    if (gift.pattern === 'stripes') {
      gCtx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      gCtx.lineWidth = 2;
      for (let sx = -w; sx < w; sx += 7) {
        gCtx.beginPath();
        gCtx.moveTo(sx, -h);
        gCtx.lineTo(sx + h * 0.6, 0);
        gCtx.stroke();
      }
    } else {
      gCtx.fillStyle = 'rgba(255, 255, 255, 0.18)';
      for (let px = -w * 0.35; px <= w * 0.35; px += 8) {
        for (let py = -h * 0.75; py <= -4; py += 7) {
          gCtx.beginPath();
          gCtx.arc(px, py, 1.2, 0, Math.PI * 2);
          gCtx.fill();
        }
      }
    }
    gCtx.restore();

    gCtx.fillStyle = gift.boxHighlight;
    gCtx.fillRect(-w / 2 - 2, -h - 4, w + 4, 6);

    gCtx.fillStyle = gift.ribbonColor;
    gCtx.fillRect(-3, -h - 4, 6, h + 4);
    gCtx.fillRect(-w / 2, -h * 0.5, w, 4.5);

    gCtx.fillStyle = 'rgba(245, 250, 255, 0.8)';
    gCtx.fillRect(-w / 2 - 1, -h - 5, w + 2, 2);

    gCtx.strokeStyle = gift.ribbonColor;
    gCtx.lineWidth = 2;
    gCtx.beginPath();
    gCtx.ellipse(-5.5, -h - 7, 5.5, 3, -0.35, 0, Math.PI * 2);
    gCtx.ellipse(5.5, -h - 7, 5.5, 3, 0.35, 0, Math.PI * 2);
    gCtx.stroke();

    gCtx.fillStyle = '#fff9eb';
    gCtx.save();
    gCtx.translate(6, -h + 2);
    gCtx.rotate(0.22);
    gCtx.fillRect(0, 0, 6, 8);
    gCtx.restore();

    return { canvas: c, cw, ch, padBottom };
  }

  function getTreeRadiusAt(u) {
    const tiers = 8;
    const tierPos = u * tiers;
    const tierIdx = Math.floor(tierPos);
    const localU = tierPos - tierIdx;
    const tierFlare = 0.56 + 0.44 * Math.pow(localU, 0.82);
    const baseCone = 0.06 + 0.94 * Math.pow(u, 0.9);
    return treeMetrics.maxRadius * baseCone * (0.72 + 0.34 * tierFlare);
  }

  function computeTreeMetrics() {
    const safeHeight = Math.min(height * 0.68, width * 1.18);
    const treeH = clamp(safeHeight, 280, 580);
    const maxR = treeH * 0.42;
    const centerX = width * 0.5;
    const bottomY = height * 0.845;
    const topY = bottomY - treeH;

    const moonX = width < 600 ? width * 0.19 : width * 0.16;
    const moonY = width < 600 ? height * 0.13 : height * 0.17;
    const moonR = clamp(Math.min(width, height) * 0.048, 26, 42);

    const cardU = 0.52;
    const branchTipR = maxR * (0.14 + 0.88 * Math.pow(cardU, 0.88)) * 0.86;
    const initX = centerX + branchTipR;
    const initY = topY + cardU * treeH + 14;

    const prevStar = starReplacedByCard;

    treeMetrics = {
      centerX,
      topY,
      bottomY,
      height: treeH,
      maxRadius: maxR,
      moonX,
      moonY,
      moonR,
      initialCardX: initX,
      initialCardY: initY,
      cardX: prevStar ? centerX : initX,
      cardY: prevStar ? topY - 12 : initY,
    };
  }

  // Pre-render volumetric glow auras at 0.5x resolution so drawSkyAndSnow costs 2 tiny blits
  function buildAuraCaches() {
    const scale = 0.5;
    const aw = Math.max(1, Math.floor(width * scale));
    const ah = Math.max(1, Math.floor(height * scale));

    iceAuraCanvas = createOffscreenCanvas(aw, ah);
    const iCtx = iceAuraCanvas.getContext('2d');
    iCtx.scale(scale, scale);
    const iceAura = iCtx.createRadialGradient(
      treeMetrics.centerX,
      treeMetrics.topY + treeMetrics.height * 0.54,
      14,
      treeMetrics.centerX,
      treeMetrics.topY + treeMetrics.height * 0.54,
      treeMetrics.maxRadius * 2.55
    );
    iceAura.addColorStop(0, 'rgba(145, 205, 255, 0.18)');
    iceAura.addColorStop(0.45, 'rgba(75, 138, 235, 0.09)');
    iceAura.addColorStop(1, 'rgba(3, 7, 18, 0)');
    iCtx.fillStyle = iceAura;
    iCtx.fillRect(0, 0, width, height);

    warmAuraCanvas = createOffscreenCanvas(aw, ah);
    const wCtx = warmAuraCanvas.getContext('2d');
    wCtx.scale(scale, scale);
    const warmAura = wCtx.createRadialGradient(
      treeMetrics.centerX,
      treeMetrics.topY + treeMetrics.height * 0.52,
      10,
      treeMetrics.centerX,
      treeMetrics.topY + treeMetrics.height * 0.52,
      treeMetrics.maxRadius * 2.3
    );
    warmAura.addColorStop(0, 'rgba(255, 215, 130, 0.16)');
    warmAura.addColorStop(0.42, 'rgba(246, 175, 85, 0.085)');
    warmAura.addColorStop(0.75, 'rgba(180, 110, 60, 0.03)');
    warmAura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    wCtx.fillStyle = warmAura;
    wCtx.fillRect(0, 0, width, height);

    const groundLight = wCtx.createRadialGradient(
      treeMetrics.centerX,
      treeMetrics.bottomY + 10,
      12,
      treeMetrics.centerX,
      treeMetrics.bottomY + 10,
      treeMetrics.maxRadius * 1.55
    );
    groundLight.addColorStop(0, 'rgba(255, 224, 150, 0.22)');
    groundLight.addColorStop(0.5, 'rgba(165, 205, 255, 0.09)');
    groundLight.addColorStop(1, 'rgba(0, 0, 0, 0)');
    wCtx.fillStyle = groundLight;
    wCtx.beginPath();
    wCtx.ellipse(
      treeMetrics.centerX,
      treeMetrics.bottomY + 10,
      treeMetrics.maxRadius * 1.55,
      44,
      0,
      0,
      Math.PI * 2
    );
    wCtx.fill();
  }

  function buildSkyCache() {
    skyCacheCanvas = createOffscreenCanvas(width * dpr, height * dpr);
    const sCtx = skyCacheCanvas.getContext('2d');
    sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const skyGrad = sCtx.createLinearGradient(0, 0, 0, height);
    skyGrad.addColorStop(0, '#010207');
    skyGrad.addColorStop(0.35, '#040815');
    skyGrad.addColorStop(0.72, '#091228');
    skyGrad.addColorStop(1, '#101e3d');
    sCtx.fillStyle = skyGrad;
    sCtx.fillRect(0, 0, width, height);

    // Milky Way Band
    sCtx.save();
    const mwCx = width * 0.52;
    const mwCy = height * 0.34;
    const mwLen = Math.hypot(width, height) * 1.15;
    const mwThick = Math.min(width, height) * 0.42;

    sCtx.translate(mwCx, mwCy);
    sCtx.rotate(-0.46);

    const outerBand = sCtx.createLinearGradient(0, -mwThick, 0, mwThick);
    outerBand.addColorStop(0, 'rgba(30, 52, 110, 0)');
    outerBand.addColorStop(0.28, 'rgba(42, 70, 138, 0.14)');
    outerBand.addColorStop(0.5, 'rgba(84, 108, 178, 0.24)');
    outerBand.addColorStop(0.72, 'rgba(54, 72, 138, 0.13)');
    outerBand.addColorStop(1, 'rgba(20, 35, 80, 0)');
    sCtx.fillStyle = outerBand;
    sCtx.fillRect(-mwLen / 2, -mwThick, mwLen, mwThick * 2);

    const nebulaPalette = [
      'rgba(104, 146, 224, 0.09)',
      'rgba(142, 118, 210, 0.075)',
      'rgba(82, 165, 205, 0.07)',
      'rgba(195, 215, 255, 0.06)',
    ];
    for (let i = 0; i < 30; i++) {
      const nx = rand(-mwLen * 0.42, mwLen * 0.42);
      const ny = rand(-mwThick * 0.26, mwThick * 0.26);
      const nr = rand(mwThick * 0.22, mwThick * 0.62);
      const ng = sCtx.createRadialGradient(nx, ny, 0, nx, ny, nr);
      ng.addColorStop(0, nebulaPalette[i % nebulaPalette.length]);
      ng.addColorStop(1, 'rgba(10, 20, 48, 0)');
      sCtx.fillStyle = ng;
      sCtx.beginPath();
      sCtx.ellipse(nx, ny, nr * 1.35, nr * 0.72, rand(-0.3, 0.3), 0, Math.PI * 2);
      sCtx.fill();
    }

    for (let i = 0; i < 14; i++) {
      const dx = rand(-mwLen * 0.36, mwLen * 0.36);
      const dy = rand(-mwThick * 0.08, mwThick * 0.08);
      const dr = rand(mwThick * 0.14, mwThick * 0.32);
      const dg = sCtx.createRadialGradient(dx, dy, 0, dx, dy, dr);
      dg.addColorStop(0, 'rgba(2, 5, 14, 0.36)');
      dg.addColorStop(1, 'rgba(2, 5, 14, 0)');
      sCtx.fillStyle = dg;
      sCtx.beginPath();
      sCtx.ellipse(dx, dy, dr * 1.8, dr * 0.45, rand(-0.15, 0.15), 0, Math.PI * 2);
      sCtx.fill();
    }

    const dustCount = clamp(Math.floor((width * height) / 1000), 650, 1400);
    for (let i = 0; i < dustCount; i++) {
      const u1 = Math.random() + Math.random() - 1;
      const u2 = Math.random() + Math.random() - 1;
      const sx = rand(-mwLen * 0.48, mwLen * 0.48);
      const sy = u1 * mwThick * 0.55 + u2 * mwThick * 0.22;
      const sr = rand(0.35, 1.25);
      const sa = rand(0.14, 0.64) * (1 - Math.abs(u1) * 0.45);
      const tint =
        i % 7 === 0 ? '255, 232, 205' : i % 5 === 0 ? '190, 224, 255' : '236, 244, 255';
      sCtx.fillStyle = `rgba(${tint}, ${sa})`;
      sCtx.beginPath();
      sCtx.arc(sx, sy, sr, 0, Math.PI * 2);
      sCtx.fill();
    }
    sCtx.restore();

    // Detailed Winter Moon, Corona, Halo & Slanting Moonbeams
    const { moonX, moonY, moonR } = treeMetrics;

    const moonWash = sCtx.createRadialGradient(moonX, moonY, moonR * 0.6, moonX, moonY, moonR * 11);
    moonWash.addColorStop(0, 'rgba(235, 246, 255, 0.45)');
    moonWash.addColorStop(0.14, 'rgba(185, 218, 255, 0.22)');
    moonWash.addColorStop(0.36, 'rgba(105, 155, 225, 0.085)');
    moonWash.addColorStop(0.7, 'rgba(55, 95, 175, 0.025)');
    moonWash.addColorStop(1, 'rgba(10, 20, 48, 0)');
    sCtx.fillStyle = moonWash;
    sCtx.beginPath();
    sCtx.arc(moonX, moonY, moonR * 11, 0, Math.PI * 2);
    sCtx.fill();

    const coronaGrad = sCtx.createRadialGradient(moonX, moonY, moonR * 1.15, moonX, moonY, moonR * 2.5);
    coronaGrad.addColorStop(0, 'rgba(255, 245, 225, 0.22)');
    coronaGrad.addColorStop(0.55, 'rgba(170, 215, 255, 0.12)');
    coronaGrad.addColorStop(0.82, 'rgba(165, 145, 220, 0.06)');
    coronaGrad.addColorStop(1, 'rgba(165, 145, 220, 0)');
    sCtx.fillStyle = coronaGrad;
    sCtx.beginPath();
    sCtx.arc(moonX, moonY, moonR * 2.5, 0, Math.PI * 2);
    sCtx.fill();

    sCtx.save();
    sCtx.strokeStyle = 'rgba(205, 228, 255, 0.075)';
    sCtx.lineWidth = 6;
    sCtx.beginPath();
    sCtx.arc(moonX, moonY, moonR * 4.7, 0, Math.PI * 2);
    sCtx.stroke();
    sCtx.restore();

    sCtx.save();
    sCtx.globalCompositeOperation = 'lighter';
    const beams = [
      { angle: 0.72, spread: 0.11, len: height * 0.92, alpha: 0.045 },
      { angle: 0.92, spread: 0.16, len: height * 0.98, alpha: 0.06 },
      { angle: 1.14, spread: 0.09, len: height * 0.85, alpha: 0.04 },
    ];
    for (const bm of beams) {
      const bGrad = sCtx.createRadialGradient(moonX, moonY, moonR * 1.2, moonX, moonY, bm.len);
      bGrad.addColorStop(0, `rgba(210, 234, 255, ${bm.alpha})`);
      bGrad.addColorStop(0.55, `rgba(160, 205, 250, ${bm.alpha * 0.45})`);
      bGrad.addColorStop(1, 'rgba(160, 205, 250, 0)');
      sCtx.fillStyle = bGrad;
      sCtx.beginPath();
      sCtx.moveTo(moonX, moonY);
      sCtx.arc(moonX, moonY, bm.len, bm.angle - bm.spread, bm.angle + bm.spread);
      sCtx.closePath();
      sCtx.fill();
    }
    sCtx.restore();

    sCtx.save();
    sCtx.beginPath();
    sCtx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    sCtx.clip();

    const moonDiscGrad = sCtx.createRadialGradient(
      moonX - moonR * 0.25,
      moonY - moonR * 0.25,
      moonR * 0.1,
      moonX,
      moonY,
      moonR
    );
    moonDiscGrad.addColorStop(0, '#ffffff');
    moonDiscGrad.addColorStop(0.58, '#eef5ff');
    moonDiscGrad.addColorStop(0.88, '#c7dbf2');
    moonDiscGrad.addColorStop(1, '#98b4d8');
    sCtx.fillStyle = moonDiscGrad;
    sCtx.fillRect(moonX - moonR, moonY - moonR, moonR * 2, moonR * 2);

    const maria = [
      { dx: -0.28, dy: -0.2, rx: 0.34, ry: 0.26, rot: -0.4, a: 0.16 },
      { dx: 0.2, dy: -0.32, rx: 0.26, ry: 0.2, rot: 0.3, a: 0.14 },
      { dx: 0.24, dy: 0.16, rx: 0.32, ry: 0.28, rot: -0.2, a: 0.15 },
      { dx: -0.1, dy: 0.28, rx: 0.22, ry: 0.16, rot: 0.5, a: 0.12 },
      { dx: -0.45, dy: 0.12, rx: 0.18, ry: 0.24, rot: 0.1, a: 0.13 },
    ];
    for (const m of maria) {
      const mg = sCtx.createRadialGradient(
        moonX + m.dx * moonR,
        moonY + m.dy * moonR,
        0,
        moonX + m.dx * moonR,
        moonY + m.dy * moonR,
        m.rx * moonR
      );
      mg.addColorStop(0, `rgba(98, 128, 168, ${m.a})`);
      mg.addColorStop(0.65, `rgba(110, 140, 180, ${m.a * 0.6})`);
      mg.addColorStop(1, 'rgba(110, 140, 180, 0)');
      sCtx.fillStyle = mg;
      sCtx.beginPath();
      sCtx.ellipse(
        moonX + m.dx * moonR,
        moonY + m.dy * moonR,
        m.rx * moonR,
        m.ry * moonR,
        m.rot,
        0,
        Math.PI * 2
      );
      sCtx.fill();
    }

    const detailCraters = [
      { dx: -0.15, dy: 0.48, r: 0.085, rays: true },
      { dx: 0.35, dy: -0.05, r: 0.065, rays: false },
      { dx: -0.38, dy: -0.05, r: 0.075, rays: false },
      { dx: 0.08, dy: -0.12, r: 0.05, rays: false },
      { dx: -0.05, dy: -0.42, r: 0.055, rays: false },
    ];
    for (const dc of detailCraters) {
      const cx = moonX + dc.dx * moonR;
      const cy = moonY + dc.dy * moonR;
      const cr = dc.r * moonR;

      if (dc.rays) {
        sCtx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
        sCtx.lineWidth = 0.7;
        for (let r = 0; r < 7; r++) {
          const ang = (r / 7) * Math.PI * 2 + 0.3;
          sCtx.beginPath();
          sCtx.moveTo(cx, cy);
          sCtx.lineTo(cx + Math.cos(ang) * cr * 4.2, cy + Math.sin(ang) * cr * 4.2);
          sCtx.stroke();
        }
      }

      sCtx.fillStyle = 'rgba(95, 122, 160, 0.22)';
      sCtx.beginPath();
      sCtx.arc(cx, cy, cr, 0, Math.PI * 2);
      sCtx.fill();

      sCtx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      sCtx.lineWidth = 0.8;
      sCtx.beginPath();
      sCtx.arc(cx, cy, cr, -Math.PI * 0.85, Math.PI * 0.15);
      sCtx.stroke();
    }
    sCtx.restore();

    sCtx.save();
    sCtx.shadowColor = 'rgba(235, 246, 255, 0.9)';
    sCtx.shadowBlur = 20;
    sCtx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    sCtx.lineWidth = 1.3;
    sCtx.beginPath();
    sCtx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    sCtx.stroke();
    sCtx.restore();

    const horizonBase = treeMetrics.bottomY - 12;

    sCtx.beginPath();
    sCtx.moveTo(0, height);
    sCtx.lineTo(0, horizonBase - 24);
    for (let x = 0; x <= width + 40; x += 40) {
      const hill = Math.sin(x * 0.0045 + 0.8) * 18 + Math.cos(x * 0.011) * 8;
      sCtx.lineTo(x, horizonBase - 18 + hill);
    }
    sCtx.lineTo(width, height);
    sCtx.closePath();
    sCtx.fillStyle = 'rgba(11, 21, 45, 0.72)';
    sCtx.fill();

    const treeStep = width < 600 ? 26 : 30;
    sCtx.fillStyle = 'rgba(9, 18, 39, 0.82)';
    for (let x = 10; x < width; x += treeStep) {
      if (Math.abs(x - treeMetrics.centerX) < treeMetrics.maxRadius * 0.9) continue;
      const hill = Math.sin(x * 0.0045 + 0.8) * 18 + Math.cos(x * 0.011) * 8;
      const baseY = horizonBase - 12 + hill;
      const h = 16 + ((Math.sin(x * 1.7) + 1) * 0.5) * 22;
      const w = h * 0.42;
      sCtx.beginPath();
      sCtx.moveTo(x, baseY - h);
      sCtx.lineTo(x + w, baseY);
      sCtx.lineTo(x - w, baseY);
      sCtx.closePath();
      sCtx.fill();
    }

    const groundGrad = sCtx.createLinearGradient(0, horizonBase - 12, 0, height);
    groundGrad.addColorStop(0, 'rgba(186, 215, 245, 0.24)');
    groundGrad.addColorStop(0.25, 'rgba(128, 165, 212, 0.14)');
    groundGrad.addColorStop(1, 'rgba(6, 12, 26, 0.9)');

    sCtx.beginPath();
    sCtx.moveTo(0, height);
    sCtx.lineTo(0, horizonBase + 18);
    sCtx.quadraticCurveTo(width * 0.25, horizonBase - 14, width * 0.5, horizonBase + 4);
    sCtx.quadraticCurveTo(width * 0.78, horizonBase + 18, width, horizonBase - 8);
    sCtx.lineTo(width, height);
    sCtx.closePath();
    sCtx.fillStyle = groundGrad;
    sCtx.fill();

    sCtx.strokeStyle = 'rgba(225, 242, 255, 0.24)';
    sCtx.lineWidth = 1.6;
    sCtx.beginPath();
    sCtx.moveTo(0, horizonBase + 18);
    sCtx.quadraticCurveTo(width * 0.25, horizonBase - 14, width * 0.5, horizonBase + 4);
    sCtx.quadraticCurveTo(width * 0.78, horizonBase + 18, width, horizonBase - 8);
    sCtx.stroke();
  }

  function createTwinkleStars() {
    const count = clamp(Math.floor((width * height) / 13000), 55, 115);
    twinkleStars = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height * 0.76,
      r: rand(0.7, 2.0),
      phase: rand(0, Math.PI * 2),
      speed: rand(1.0, 2.8),
      alpha: rand(0.35, 0.95),
      hasFlare: Math.random() < 0.18,
    }));
  }

  function createAmbientSnow() {
    const count = clamp(Math.floor((width * height) / 5600), 130, 230);
    ambientSnow = Array.from({ length: count }, () => {
      const roll = Math.random();
      const layer = roll < 0.44 ? 0 : roll < 0.85 ? 1 : 2;
      const isCrystal = layer === 1 && Math.random() < 0.22;

      return {
        layer,
        x: Math.random() * width,
        y: Math.random() * height,
        size:
          layer === 0
            ? rand(3.5, 6.5)
            : layer === 1
              ? isCrystal
                ? rand(9, 15)
                : rand(6.5, 11.5)
              : rand(15, 28),
        vy: layer === 0 ? rand(18, 34) : layer === 1 ? rand(34, 62) : rand(56, 92),
        vx: layer === 0 ? rand(-4, 6) : layer === 1 ? rand(-8, 12) : rand(-14, 18),
        windVx: 0,
        windVy: 0,
        flutterAmp: layer === 0 ? rand(4, 10) : layer === 1 ? rand(10, 22) : rand(16, 30),
        flutterFreq: rand(0.55, 1.45),
        phase: rand(0, Math.PI * 2),
        phase2: rand(0, Math.PI * 2),
        alpha: layer === 0 ? rand(0.22, 0.48) : layer === 1 ? rand(0.45, 0.84) : rand(0.24, 0.48),
        isCrystal,
        crystalVariant: Math.random() < 0.5 ? 0 : 1,
        rot: rand(0, Math.PI * 2),
        rotSpeed: rand(-0.6, 0.6),
      };
    });
  }

  // Optimized ~1,900 structured snowflakes forming 100% of the 3D evergreen tree
  function createTreeSnowParticles() {
    treeSnow = [];
    landedTreeBaked = false;
    landedTreeCanvas = null;

    const numTiers = 8;
    const isMobile = width < 600;
    const densityScale = isMobile ? 0.72 : 1.0;

    const boughs = [];
    for (let tier = 0; tier < numTiers; tier++) {
      const uBase = 0.055 + (tier / (numTiers - 1)) * 0.89;
      const tierRadius = treeMetrics.maxRadius * (0.14 + 0.88 * Math.pow(uBase, 0.88));
      const boughsInTier = Math.round(5 + tier * 1.4);

      for (let b = 0; b < boughsInTier; b++) {
        const angle = (b / boughsInTier) * Math.PI * 2 + tier * 0.52 + rand(-0.1, 0.1);
        const z = Math.sin(angle);
        const xSpread = Math.cos(angle);
        const startY = treeMetrics.topY + (uBase - 0.04) * treeMetrics.height;
        const tipX = treeMetrics.centerX + xSpread * tierRadius * rand(0.93, 1.06);
        const droop = (0.045 + uBase * 0.055) * treeMetrics.height;
        const tipY = startY + droop + z * (tierRadius * 0.15);

        boughs.push({
          tier,
          uBase,
          z,
          startX: treeMetrics.centerX + xSpread * tierRadius * 0.06,
          startY,
          tipX,
          tipY,
          width: clamp(tierRadius * 0.27, 11, 36),
        });
      }
    }

    boughs.push({
      tier: 4,
      uBase: 0.52,
      z: 0.92,
      startX: treeMetrics.centerX + treeMetrics.maxRadius * 0.12,
      startY: treeMetrics.topY + 0.48 * treeMetrics.height,
      tipX: treeMetrics.initialCardX + 10,
      tipY: treeMetrics.initialCardY - 12,
      width: 24,
      isCardBranch: true,
    });

    const addParticle = (targetX, targetY, u, depthZ, role, isCardBranch = false) => {
      const startX = rand(0, width);
      const startY = rand(-height * 0.28, height * 0.94);
      const isCrystal = role === 'ridge' && Math.random() < 0.09;

      const size =
        role === 'shadow'
          ? rand(7.5, 12.2)
          : role === 'needle'
            ? rand(6.2, 10.2)
            : role === 'trunk'
              ? rand(6.0, 9.0)
              : isCrystal
                ? rand(8.5, 13.0)
                : rand(5.6, 9.4);

      const gatherThreshold = clamp((1 - u) * 0.72 + rand(0, 0.18), 0.02, 0.94);

      treeSnow.push({
        startX,
        startY,
        x: startX,
        y: startY,
        vy: rand(34, 72),
        vx: rand(-8, 12),
        windVx: 0,
        windVy: 0,
        u,
        targetX,
        targetY,
        depthZ,
        role,
        isCrystal,
        crystalVariant: Math.random() < 0.5 ? 0 : 1,
        rot: rand(0, Math.PI * 2),
        isDiamondGlint: role === 'ridge' && Math.random() < 0.18,
        isCardBranch,
        size,
        twinklePhase: rand(0, Math.PI * 2),
        gatherThreshold,
        gatherProgress: treeFormed ? 1 : 0,
        gatherSpeed: rand(0.65, 0.98),
        swirlTurns: rand(1.4, 2.7) * (Math.random() < 0.5 ? 1 : -1),
      });
    };

    for (const bough of boughs) {
      const dx = bough.tipX - bough.startX;
      const dy = bough.tipY - bough.startY;
      const len = Math.hypot(dx, dy) || 1;
      const boughAngle = Math.atan2(dy, dx);
      const nx = -dy / len;
      const ny = dx / len;
      const upX = ny >= 0 ? -nx : nx;
      const upY = ny >= 0 ? -ny : ny;

      const segments = Math.max(4, Math.round((3 + bough.tier * 0.55) * densityScale));

      for (let s = 0; s <= segments; s++) {
        const t = s / segments;
        const bx = lerp(bough.startX, bough.tipX, t);
        const by = lerp(bough.startY, bough.tipY, t) - Math.sin(t * Math.PI) * 5;
        const w = bough.width * (1 - t * 0.52) * (0.65 + 0.35 * Math.sin(t * Math.PI));

        // Underside shadow
        addParticle(
          bx - upX * w * rand(0.18, 0.45) + rand(-w * 0.35, w * 0.35),
          by - upY * w * rand(0.18, 0.45) + rand(2, 6),
          bough.uBase,
          bough.z - 0.15,
          'shadow',
          bough.isCardBranch
        );

        // Needle sprays
        const needleSprays = bough.z > -0.2 ? 2 : 1;
        for (let n = 0; n < needleSprays; n++) {
          const fan = rand(-0.62, 0.62);
          const dist = rand(0.25, 1.0) * w;
          const sprayAngle = boughAngle + fan;
          addParticle(
            bx + Math.cos(sprayAngle) * dist,
            by + Math.sin(sprayAngle) * dist,
            bough.uBase,
            bough.z,
            bough.z > -0.15 ? 'needle' : 'shadow',
            bough.isCardBranch
          );
        }

        // Upper snow crest
        const ridgeCount = bough.z > -0.2 ? 2 : 1;
        for (let r = 0; r < ridgeCount; r++) {
          addParticle(
            bx + upX * w * rand(0.05, 0.35) + rand(-w * 0.32, w * 0.32),
            by + upY * w * rand(0.05, 0.35) + rand(-3, 2),
            bough.uBase,
            bough.z + 0.15,
            'ridge',
            bough.isCardBranch
          );
        }
      }

      addParticle(
        bough.tipX + rand(-3, 3),
        bough.tipY + rand(-2, 2),
        bough.uBase,
        bough.z + 0.2,
        'ridge',
        bough.isCardBranch
      );
    }

    for (let i = 0; i < 24; i++) {
      addParticle(
        treeMetrics.centerX + rand(-8, 8) * (i / 24),
        treeMetrics.topY + rand(0, 20),
        0.02,
        0.5,
        'ridge'
      );
    }

    const trunkW = clamp(treeMetrics.maxRadius * 0.12, 12, 22);
    const trunkH = clamp(treeMetrics.height * 0.085, 22, 36);
    const trunkCount = Math.round(70 * densityScale);
    for (let i = 0; i < trunkCount; i++) {
      const tx = treeMetrics.centerX + rand(-trunkW * 0.5, trunkW * 0.5);
      const ty = treeMetrics.bottomY - 14 + rand(0, trunkH);
      const isLeftLit = tx < treeMetrics.centerX;
      addParticle(tx, ty, 0.98, isLeftLit ? 0.2 : -0.4, isLeftLit ? 'needle' : 'trunk');
    }

    treeSnow.sort((a, b) => a.depthZ - b.depthZ);
  }

  function bakeLandedTreeSnow() {
    landedTreeCanvas = createOffscreenCanvas(width * dpr, height * dpr);
    const lCtx = landedTreeCanvas.getContext('2d');
    lCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    for (const p of treeSnow) {
      if (p.isCardBranch || p.isDiamondGlint) continue;

      let sprite = sprites.snowWhite;
      let alpha = 0.88;
      if (p.role === 'shadow' || p.role === 'trunk') {
        sprite = sprites.snowShadow;
        alpha = p.role === 'trunk' ? 0.68 : 0.58;
      } else if (p.role === 'needle') {
        sprite = sprites.snowIce;
        alpha = 0.78;
      }

      lCtx.globalAlpha = alpha;
      if (p.isCrystal) {
        lCtx.save();
        lCtx.translate(p.targetX, p.targetY);
        lCtx.rotate(p.rot);
        const cs = p.crystalVariant === 0 ? sprites.crystalA : sprites.crystalB;
        lCtx.drawImage(cs, -p.size * 0.5, -p.size * 0.5, p.size, p.size);
        lCtx.restore();
      } else {
        lCtx.drawImage(sprite, p.targetX - p.size * 0.5, p.targetY - p.size * 0.5, p.size, p.size);
      }
    }
    lCtx.globalAlpha = 1;
    landedTreeBaked = true;
  }

  function createAutoWindRibbons() {
    autoWindRibbons = Array.from({ length: 10 }, (_, idx) => ({
      offsetY: rand(height * 0.2, height * 0.82),
      amp: rand(24, 68),
      freq: rand(0.004, 0.0085),
      phase: rand(0, Math.PI * 2),
      speed: rand(0.8, 1.35),
      offsetT: idx * 0.16,
      thickness: rand(1.4, 2.8),
    }));
  }

  function createOrnamentsAndLights() {
    garlandsBaked = false;
    garlandsCacheCanvas = null;
    garlands = [];
    const garlandUs = [0.22, 0.38, 0.54, 0.70, 0.86];
    garlandUs.forEach((u, idx) => {
      const r = getTreeRadiusAt(u) * 0.96;
      const yBase = treeMetrics.topY + u * treeMetrics.height;
      const sag = 12 + idx * 5;
      const beadCount = 20 + idx * 5;
      const beads = [];
      for (let i = 0; i <= beadCount; i++) {
        const t = i / beadCount;
        const angle = Math.PI - t * Math.PI;
        const bx = treeMetrics.centerX + Math.cos(angle) * r;
        const by = yBase + Math.sin(angle) * (r * 0.16) + Math.sin(t * Math.PI) * sag;
        beads.push({
          x: bx,
          y: by,
          r: i % 3 === 0 ? 2.6 : 1.6,
          isGold: i % 2 === 0,
          hasCharm: i > 1 && i < beadCount - 1 && i % 6 === 0,
        });
      }
      garlands.push({
        beads,
        appearOffset: 0.2 + (1 - u) * 1.5,
      });
    });

    fairyLights = [];
    const lightCount = 86;
    const totalTurns = 5.8;
    const spriteKeys = ['glowWarm', 'glowIce', 'glowWarm', 'glowRose', 'glowEmerald'];
    for (let i = 0; i < lightCount; i++) {
      const t = i / (lightCount - 1);
      const u = 0.06 + t * 0.89;
      const theta = t * Math.PI * 2 * totalTurns;
      const r = getTreeRadiusAt(u) * rand(0.82, 0.99);
      const x = treeMetrics.centerX + Math.cos(theta) * r;
      const z = Math.sin(theta);
      const y = treeMetrics.topY + u * treeMetrics.height + z * (r * 0.15);

      fairyLights.push({
        x,
        y,
        z,
        index: i,
        appearOffset: 0.3 + (1 - u) * 1.9,
        phase: rand(0, Math.PI * 2),
        blinkSpeed: rand(2.2, 5.2),
        spriteKey: spriteKeys[i % spriteKeys.length],
      });
    }

    const palette = [
      { base: '#d92638', highlight: '#ffb3ba', shadow: '#5e0a12', rim: '#a5d8ff', pattern: 'band' },
      { base: '#eab338', highlight: '#fff5c2', shadow: '#7d4d04', rim: '#ffe082', pattern: 'dots' },
      { base: '#3b9ae1', highlight: '#d8f3ff', shadow: '#103b66', rim: '#bae6fd', pattern: 'stripes' },
      { base: '#d47488', highlight: '#ffe4ea', shadow: '#6e2638', rim: '#e0f2fe', pattern: 'band' },
      { base: '#21a69b', highlight: '#c2faf3', shadow: '#094a44', rim: '#bae6fd', pattern: 'dots' },
    ];

    ornaments = [];
    const baubleRows = [
      { u: 0.21, count: 2 },
      { u: 0.35, count: 3 },
      { u: 0.49, count: 4 },
      { u: 0.63, count: 5 },
      { u: 0.77, count: 6 },
      { u: 0.89, count: 6 },
    ];

    let orderIdx = 0;
    baubleRows.forEach((row, rIdx) => {
      for (let j = 0; j < row.count; j++) {
        const spread = row.count === 1 ? 0 : j / (row.count - 1) - 0.5;
        const angle = Math.PI * 0.5 + spread * 2.15 + rand(-0.12, 0.12);
        const u = row.u + rand(-0.02, 0.02);
        const r = getTreeRadiusAt(u) * rand(0.76, 0.94);
        const x = treeMetrics.centerX + Math.cos(angle) * r;
        const y = treeMetrics.topY + u * treeMetrics.height + rand(-3, 5);

        if (Math.hypot(x - treeMetrics.initialCardX, y - treeMetrics.initialCardY) < 50) continue;

        const radius = clamp(treeMetrics.height * 0.023, 8, 12.5) * rand(0.88, 1.15);
        const colorSet = palette[(orderIdx + rIdx) % palette.length];
        ornaments.push({
          x,
          y,
          radius,
          sprite: createBaubleSprite(radius, colorSet),
          highlightColor: colorSet.highlight,
          appearOffset: 0.55 + (1 - u) * 2.0 + rand(0, 0.32),
          burstSpawned: false,
          swayPhase: rand(0, Math.PI * 2),
        });
        orderIdx++;
      }
    });

    icicles = [];
    for (let k = 0; k < 16; k++) {
      const u = 0.22 + (k / 15) * 0.7;
      const side = k % 2 === 0 ? -1 : 1;
      const r = getTreeRadiusAt(u) * rand(0.86, 1.0);
      const x = treeMetrics.centerX + side * r * rand(0.55, 0.96);
      const y = treeMetrics.topY + u * treeMetrics.height + 4;
      if (Math.hypot(x - treeMetrics.initialCardX, y - treeMetrics.initialCardY) < 50) continue;

      icicles.push({
        x,
        y,
        len: rand(16, 28),
        appearOffset: 1.25 + (1 - u) * 1.25,
        phase: rand(0, Math.PI * 2),
      });
    }

    bows = [
      { u: 0.28, xFrac: -0.35, color: '#c82337', highlight: '#f25c6e', trim: '#ffd166' },
      { u: 0.43, xFrac: 0.42, color: '#c88c1e', highlight: '#f5cb5c', trim: '#fff1b8' },
      { u: 0.58, xFrac: -0.52, color: '#c82337', highlight: '#f25c6e', trim: '#ffd166' },
      { u: 0.72, xFrac: 0.54, color: '#c82337', highlight: '#f25c6e', trim: '#ffd166' },
      { u: 0.84, xFrac: -0.28, color: '#c88c1e', highlight: '#f5cb5c', trim: '#fff1b8' },
    ].map((b, idx) => {
      const r = getTreeRadiusAt(b.u);
      return {
        x: treeMetrics.centerX + b.xFrac * r,
        y: treeMetrics.topY + b.u * treeMetrics.height,
        sprite: createBowSprite(b),
        appearOffset: 1.65 + idx * 0.18,
      };
    });

    gifts = [
      {
        dx: -treeMetrics.maxRadius * 0.54,
        w: 40,
        h: 30,
        boxColor: '#9e1929',
        boxHighlight: '#d9384a',
        ribbonColor: '#ffd97d',
        pattern: 'stripes',
        appearOffset: 2.0,
      },
      {
        dx: -treeMetrics.maxRadius * 0.25,
        w: 30,
        h: 22,
        boxColor: '#1d4ed8',
        boxHighlight: '#3b82f6',
        ribbonColor: '#e0f2fe',
        pattern: 'dots',
        appearOffset: 2.25,
      },
      {
        dx: treeMetrics.maxRadius * 0.31,
        w: 36,
        h: 26,
        boxColor: '#b45309',
        boxHighlight: '#f59e0b',
        ribbonColor: '#fffbeb',
        pattern: 'stripes',
        appearOffset: 2.5,
      },
      {
        dx: treeMetrics.maxRadius * 0.57,
        w: 26,
        h: 19,
        boxColor: '#0f766e',
        boxHighlight: '#14b8a6',
        ribbonColor: '#fde68a',
        pattern: 'dots',
        appearOffset: 2.7,
      },
    ].map((g) => ({
      ...g,
      sprite: createGiftSprite(g),
    }));
  }

  function bakeGarlands() {
    garlandsCacheCanvas = createOffscreenCanvas(width * dpr, height * dpr);
    const gCtx = garlandsCacheCanvas.getContext('2d');
    gCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    for (const g of garlands) {
      gCtx.strokeStyle = 'rgba(255, 224, 145, 0.46)';
      gCtx.lineWidth = 1.2;
      gCtx.beginPath();
      for (let i = 0; i < g.beads.length; i++) {
        const b = g.beads[i];
        if (i === 0) gCtx.moveTo(b.x, b.y);
        else gCtx.lineTo(b.x, b.y);
      }
      gCtx.stroke();

      for (const b of g.beads) {
        gCtx.fillStyle = b.isGold ? '#ffe394' : '#f2f8ff';
        gCtx.beginPath();
        gCtx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        gCtx.fill();

        if (b.hasCharm) {
          gCtx.strokeStyle = 'rgba(255, 232, 160, 0.85)';
          gCtx.lineWidth = 0.8;
          gCtx.beginPath();
          gCtx.moveTo(b.x, b.y);
          gCtx.lineTo(b.x, b.y + 6);
          gCtx.stroke();

          gCtx.fillStyle = '#ffe999';
          gCtx.beginPath();
          gCtx.arc(b.x, b.y + 7, 2.1, 0, Math.PI * 2);
          gCtx.fill();
        }
      }
    }
    garlandsBaked = true;
  }

  function spawnSparkleBurst(x, y, count, color = '#ffe699', vyBias = -20) {
    for (let i = 0; i < count; i++) {
      const a = rand(0, Math.PI * 2);
      const speed = rand(24, 118);
      sparkles.push({
        x,
        y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed + vyBias,
        life: 0,
        maxLife: rand(0.55, 1.25),
        size: rand(1.4, 3.3),
        color,
      });
    }
  }

  function buildScene() {
    if (!sprites) sprites = createSprites();
    computeTreeMetrics();
    buildSkyCache();
    buildAuraCaches();
    createTwinkleStars();
    createAmbientSnow();
    createTreeSnowParticles();
    createAutoWindRibbons();
    createOrnamentsAndLights();
    sparkles = [];
  }

  function resize() {
    // Cap DPR at 1.5 for crisp visuals and smooth 60fps fill-rate
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildScene();
  }

  function triggerCardHop(elapsed) {
    if (!cardCaught || starReplacedByCard || cardHop.active) return;
    if (elapsed - lastHopEndElapsed < 0.72) return;

    cardHopCount += 1;
    cardHop.active = true;
    cardHop.startElapsed = elapsed;
    cardHop.fromX = treeMetrics.cardX;
    cardHop.fromY = treeMetrics.cardY;

    if (cardHopCount <= 2) {
      cardHop.isFinalToStar = false;
      cardHop.duration = 0.56;
      cardHop.arcHeight = rand(42, 68);

      let nextX = treeMetrics.cardX;
      let nextY = treeMetrics.cardY;
      for (let attempt = 0; attempt < 12; attempt++) {
        const u = rand(0.24, 0.78);
        const r = getTreeRadiusAt(u);
        const side = attempt % 2 === 0 ? -1 : 1;
        const candX = treeMetrics.centerX + side * r * rand(0.32, 0.85);
        const candY = treeMetrics.topY + u * treeMetrics.height;
        if (Math.hypot(candX - cardHop.fromX, candY - cardHop.fromY) > 75) {
          nextX = candX;
          nextY = candY;
          break;
        }
      }
      cardHop.toX = nextX;
      cardHop.toY = nextY;
    } else {
      cardHop.isFinalToStar = true;
      cardHop.duration = 0.72;
      cardHop.arcHeight = 72;
      cardHop.toX = treeMetrics.centerX;
      cardHop.toY = treeMetrics.topY - 12;
    }

    spawnSparkleBurst(cardHop.fromX, cardHop.fromY, 14, '#ffffff', 12);
    spawnSparkleBurst(cardHop.fromX, cardHop.fromY, 16, '#ffe699', -24);
  }

  function handlePointerMove(e) {
    if (!cardModal.hidden) return;

    const px = e.clientX;
    const py = e.clientY;

    if (pointer.lastX === null || pointer.lastY === null) {
      pointer.lastX = px;
      pointer.lastY = py;
      pointer.x = px;
      pointer.y = py;
      return;
    }

    const rawDx = px - pointer.lastX;
    const rawDy = py - pointer.lastY;
    const rawDist = Math.hypot(rawDx, rawDy);

    pointer.lastX = px;
    pointer.lastY = py;
    pointer.x = px;
    pointer.y = py;

    if (rawDist < 1) return;

    const dist = Math.min(rawDist, 85);
    const nx = rawDx / (rawDist || 1);
    const ny = rawDy / (rawDist || 1);

    pointer.vx = lerp(pointer.vx, nx * dist * 16, 0.55);
    pointer.vy = lerp(pointer.vy, ny * dist * 16, 0.55);
    pointer.active = true;

    windEnergy = clamp(windEnergy + dist / 160, 0, 1);

    pointerTrail.push({
      x: px,
      y: py,
      life: 0,
      maxLife: 0.72,
    });
    if (pointerTrail.length > 36) {
      pointerTrail.shift();
    }

    if (dist > 14 && Math.random() < 0.4) {
      sparkles.push({
        x: px + rand(-8, 8),
        y: py + rand(-8, 8),
        vx: nx * rand(40, 110) + rand(-25, 25),
        vy: ny * rand(40, 110) + rand(-25, 25),
        life: 0,
        maxLife: rand(0.35, 0.75),
        size: rand(1.1, 2.3),
        color: '#d8f1ff',
      });
    }

    if (!treeFormed) {
      const targetMotion = Math.max(1700, Math.min(2700, (width + height) * 1.15));
      treeProgress = clamp(treeProgress + dist / targetMotion, 0, 1);
    }

    if (cardCaught && !starReplacedByCard && !cardHop.active) {
      const nearCard = Math.hypot(px - treeMetrics.cardX, py - treeMetrics.cardY) < 95;
      const aroundTree =
        Math.abs(px - treeMetrics.centerX) < treeMetrics.maxRadius * 1.08 &&
        py >= treeMetrics.topY - 25 &&
        py <= treeMetrics.bottomY + 10;

      if (nearCard || aroundTree) {
        triggerCardHop((performance.now() - startTime) / 1000);
      }
    }

    const influenceRadius = 175;
    for (let i = 0; i < ambientSnow.length; i++) {
      const flake = ambientSnow[i];
      const fdx = flake.x - px;
      const fdy = flake.y - py;
      const fDistSq = fdx * fdx + fdy * fdy;
      if (fDistSq < influenceRadius * influenceRadius && fDistSq > 1) {
        const fDist = Math.sqrt(fDistSq);
        const falloff = 1 - fDist / influenceRadius;
        const swirlX = -fdy / fDist;
        const swirlY = fdx / fDist;
        flake.windVx += (nx * 14 + swirlX * 7) * dist * 0.14 * falloff;
        flake.windVy += (ny * 14 + swirlY * 7) * dist * 0.14 * falloff;
      }
    }

    if (!treeFormed) {
      const treeInfluence = 200;
      const treeInfSq = treeInfluence * treeInfluence;
      for (let i = 0; i < treeSnow.length; i++) {
        const p = treeSnow[i];
        if (p.gatherProgress > 0.15) continue;
        const pdx = p.x - px;
        const pdy = p.y - py;
        const pDistSq = pdx * pdx + pdy * pdy;
        if (pDistSq < treeInfSq && pDistSq > 1) {
          const pDist = Math.sqrt(pDistSq);
          const falloff = 1 - pDist / treeInfluence;
          const swirlX = -pdy / pDist;
          const swirlY = pdx / pDist;
          p.windVx += (nx * 16 + swirlX * 10) * dist * 0.16 * falloff;
          p.windVy += (ny * 16 + swirlY * 10) * dist * 0.16 * falloff;
        }
      }
    }
  }

  function resetPointerVelocity() {
    pointer.lastX = null;
    pointer.lastY = null;
    pointer.active = false;
  }

  function drawSkyAndSnow(elapsed, dt) {
    if (skyCacheCanvas) {
      ctx.drawImage(skyCacheCanvas, 0, 0, width, height);
    }

    // Twinkle stars without save/restore
    for (let i = 0; i < twinkleStars.length; i++) {
      const star = twinkleStars[i];
      const twinkle = 0.4 + 0.6 * Math.sin(elapsed * star.speed + star.phase);
      const a = star.alpha * twinkle;
      ctx.fillStyle = `rgba(236, 245, 255, ${a})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();

      if (star.hasFlare && twinkle > 0.72) {
        const len = star.r * 4.2 * twinkle;
        ctx.strokeStyle = `rgba(225, 240, 255, ${a * 0.55})`;
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(star.x - len, star.y);
        ctx.lineTo(star.x + len, star.y);
        ctx.moveTo(star.x, star.y - len);
        ctx.lineTo(star.x, star.y + len);
        ctx.stroke();
      }
    }

    // Pre-rendered volumetric aura glow blitted fast
    if (treeProgress > 0.1) {
      const baseGlow = clamp((treeProgress - 0.1) / 0.9, 0, 1);
      const postGlow = treeFormed ? clamp((elapsed - treeFormedAt) / 2.2, 0, 1) : 0;
      const pulse = 0.9 + 0.1 * Math.sin(elapsed * 2.2);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      if (iceAuraCanvas) {
        ctx.globalAlpha = baseGlow * pulse;
        ctx.drawImage(iceAuraCanvas, 0, 0, width, height);
      }
      if (postGlow > 0 && warmAuraCanvas) {
        ctx.globalAlpha = postGlow * pulse;
        ctx.drawImage(warmAuraCanvas, 0, 0, width, height);
      }
      ctx.restore();
    }

    // Ambient snow without per-flake save/restore
    const decay = Math.exp(-2.2 * dt);
    for (let i = 0; i < ambientSnow.length; i++) {
      const flake = ambientSnow[i];
      const turb =
        Math.sin(elapsed * flake.flutterFreq + flake.phase) * 0.65 +
        Math.cos(elapsed * (flake.flutterFreq * 0.57) + flake.phase2) * 0.35;

      flake.windVx *= decay;
      flake.windVy *= decay;

      flake.y += (flake.vy + flake.windVy) * dt;
      flake.x += (flake.vx + flake.windVx) * dt + turb * flake.flutterAmp * dt;
      flake.rot += (flake.rotSpeed + flake.windVx * 0.008) * dt;

      if (flake.y > height + 32) {
        flake.y = -32;
        flake.x = Math.random() * width;
        flake.windVx = 0;
        flake.windVy = 0;
      }
      if (flake.x > width + 32) flake.x = -32;
      if (flake.x < -32) flake.x = width + 32;

      ctx.globalAlpha = flake.alpha * (0.82 + 0.18 * Math.sin(elapsed * 1.8 + flake.phase));

      if (flake.isCrystal) {
        ctx.save();
        ctx.translate(flake.x, flake.y);
        ctx.rotate(flake.rot);
        const cSprite = flake.crystalVariant === 0 ? sprites.crystalA : sprites.crystalB;
        ctx.drawImage(cSprite, -flake.size * 0.5, -flake.size * 0.5, flake.size, flake.size);
        ctx.restore();
      } else {
        const sprite = flake.layer === 2 ? sprites.bokehSnow : sprites.snowWhite;
        ctx.drawImage(sprite, flake.x - flake.size * 0.5, flake.y - flake.size * 0.5, flake.size, flake.size);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawPointerWindTrail(elapsed, dt) {
    for (let i = pointerTrail.length - 1; i >= 0; i--) {
      pointerTrail[i].life += dt;
      if (pointerTrail[i].life >= pointerTrail[i].maxLife) {
        pointerTrail.splice(i, 1);
      }
    }

    if (pointerTrail.length >= 2) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (let i = 1; i < pointerTrail.length; i++) {
        const p0 = pointerTrail[i - 1];
        const p1 = pointerTrail[i];
        const segJump = Math.hypot(p1.x - p0.x, p1.y - p0.y);
        if (segJump > 120) continue;

        const lifeFactor = 1 - p1.life / p1.maxLife;
        const ratio = i / pointerTrail.length;
        const alpha = lifeFactor * ratio * 0.45;

        ctx.strokeStyle = `rgba(216, 242, 255, ${alpha})`;
        ctx.lineWidth = 1.2 + ratio * 3.8 * lifeFactor;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();

        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.5})`;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(p0.x + 7, p0.y - 6);
        ctx.lineTo(p1.x + 7, p1.y - 6);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (autoWind && !treeFormed) {
      ctx.save();
      for (const ribbon of autoWindRibbons) {
        const loopT = ((elapsed * ribbon.speed + ribbon.offsetT) % 1.4) / 1.4;
        const headX = lerp(-140, width + 160, loopT);
        const trailLength = 240;
        const env = Math.sin(loopT * Math.PI);

        const grad = ctx.createLinearGradient(headX - trailLength, 0, headX, 0);
        grad.addColorStop(0, 'rgba(186, 230, 253, 0)');
        grad.addColorStop(0.55, `rgba(216, 240, 255, ${0.26 * env})`);
        grad.addColorStop(1, `rgba(255, 255, 255, ${0.42 * env})`);

        ctx.strokeStyle = grad;
        ctx.lineWidth = ribbon.thickness;
        ctx.beginPath();
        const steps = 22;
        for (let s = 0; s <= steps; s++) {
          const px = headX - (trailLength * (steps - s)) / steps;
          const pullToTree = Math.exp(-Math.pow((px - treeMetrics.centerX) / (width * 0.25), 2));
          const py =
            ribbon.offsetY +
            Math.sin(px * ribbon.freq + elapsed * ribbon.speed * 4 + ribbon.phase) * ribbon.amp -
            pullToTree * 36;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function updateAndDrawTreeSnow(elapsed, dt) {
    if (autoWind && !treeFormed) {
      windEnergy = Math.max(windEnergy, 0.78);
      treeProgress = clamp(treeProgress + dt / 4.0, 0, 1);
    }

    if (!treeFormed && treeProgress >= 1) {
      treeProgress = 1;
      treeFormed = true;
      treeFormedAt = elapsed;
      windMeter.hidden = true;
      autoWindBtn.hidden = true;
      spawnSparkleBurst(treeMetrics.centerX, treeMetrics.topY + treeMetrics.height * 0.4, 34, '#d8f1ff', -30);
    }

    windEnergy *= Math.exp(-2.6 * dt);
    pointer.vx *= Math.exp(-6 * dt);
    pointer.vy *= Math.exp(-6 * dt);

    if (!treeFormed) {
      windMeterFill.style.width = `${Math.round(treeProgress * 100)}%`;
    }

    if (treeProgress > 0.25) {
      const shadowA = clamp((treeProgress - 0.25) / 0.75, 0, 1);
      ctx.fillStyle = `rgba(7, 16, 38, ${0.42 * shadowA})`;
      ctx.beginPath();
      ctx.ellipse(
        treeMetrics.centerX,
        treeMetrics.bottomY + 14,
        treeMetrics.maxRadius * 0.96,
        16,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    const postElapsed = treeFormed ? elapsed - treeFormedAt : 0;
    let cardBranchDip = 0;
    if (treeFormed && postElapsed >= POST_TIMELINE.CARD_LANDED && cardHopCount === 0) {
      const dtCatch = postElapsed - POST_TIMELINE.CARD_LANDED;
      if (dtCatch < 2.2) {
        cardBranchDip = Math.exp(-dtCatch * 2.5) * Math.sin(dtCatch * 12) * 7.5;
      }
    }

    // Check if all particles finished swirling onto the tree so we can bake the static base snow
    let allSettled = treeFormed;
    const treeWindDecay = Math.exp(-2.4 * dt);

    if (landedTreeBaked && landedTreeCanvas) {
      ctx.drawImage(landedTreeCanvas, 0, 0, width, height);
    }

    for (let i = 0; i < treeSnow.length; i++) {
      const p = treeSnow[i];

      if (landedTreeBaked && !p.isCardBranch && !p.isDiamondGlint) {
        continue;
      }

      if (treeProgress >= p.gatherThreshold || treeFormed) {
        if (p.gatherProgress < 1) {
          const boost = treeFormed ? 1.65 : 0.75 + windEnergy * 1.15;
          p.gatherProgress = clamp(p.gatherProgress + dt * p.gatherSpeed * boost, 0, 1);
          if (p.gatherProgress < 1) allSettled = false;
        }
      } else {
        allSettled = false;
      }

      let drawX = p.x;
      let drawY = p.y;
      let alpha = 0.85;

      if (p.gatherProgress <= 0) {
        p.windVx *= treeWindDecay;
        p.windVy *= treeWindDecay;

        p.y += (p.vy + p.windVy) * dt;
        p.x += (p.vx + p.windVx) * dt + Math.sin(elapsed * 1.3 + p.twinklePhase) * 11 * dt;

        if (p.y > height + 20) {
          p.y = -20;
          p.x = rand(0, width);
          p.windVx = 0;
          p.windVy = 0;
        }
        if (p.x > width + 25) p.x = -25;
        if (p.x < -25) p.x = width + 25;

        p.startX = p.x;
        p.startY = p.y;
        drawX = p.x;
        drawY = p.y;
      } else if (p.gatherProgress < 1) {
        const eased = easeInOutCubic(p.gatherProgress);
        const swirlEnvelope = Math.sin(eased * Math.PI);
        const swirlAngle = p.swirlTurns * Math.PI * 2 * (1 - eased);
        const swirlRadius = swirlEnvelope * (treeMetrics.maxRadius * 0.78 + 68);

        const baseX = lerp(p.startX, p.targetX, eased);
        const baseY = lerp(p.startY, p.targetY, eased);

        drawX = baseX + Math.cos(swirlAngle) * swirlRadius;
        drawY = baseY + Math.sin(swirlAngle) * swirlRadius * 0.34 - swirlEnvelope * 24;
        alpha = lerp(0.75, p.role === 'shadow' ? 0.68 : 0.94, eased);
      } else {
        const shimmer = Math.sin(elapsed * 1.45 + p.twinklePhase + p.u * 4);
        drawX = p.targetX + shimmer * 0.7;
        drawY =
          p.targetY +
          Math.cos(elapsed * 1.2 + p.twinklePhase) * 0.45 +
          (p.isCardBranch ? cardBranchDip : 0);

        if (p.role === 'shadow' || p.role === 'trunk') {
          alpha = p.role === 'trunk' ? 0.68 : 0.58;
        } else if (p.role === 'needle') {
          alpha = 0.76 + 0.14 * Math.sin(elapsed * 2.0 + p.twinklePhase);
        } else {
          alpha = 0.86 + 0.14 * Math.sin(elapsed * 2.4 + p.twinklePhase);
        }
      }

      let sprite = sprites.snowWhite;
      if (p.gatherProgress > 0.55) {
        if (p.role === 'shadow' || p.role === 'trunk') sprite = sprites.snowShadow;
        else if (p.role === 'needle') sprite = sprites.snowIce;
      }

      ctx.globalAlpha = alpha;
      if (p.isCrystal) {
        ctx.save();
        ctx.translate(drawX, drawY);
        ctx.rotate(p.rot + elapsed * 0.15);
        const cs = p.crystalVariant === 0 ? sprites.crystalA : sprites.crystalB;
        ctx.drawImage(cs, -p.size * 0.5, -p.size * 0.5, p.size, p.size);
        ctx.restore();
      } else {
        ctx.drawImage(sprite, drawX - p.size * 0.5, drawY - p.size * 0.5, p.size, p.size);
      }

      if (p.isDiamondGlint && p.gatherProgress >= 0.95) {
        const glint = Math.pow(Math.max(0, Math.sin(elapsed * 3.4 + p.twinklePhase)), 6);
        if (glint > 0.25) {
          ctx.globalAlpha = glint * 0.9;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(drawX, drawY, 1.35, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 1;

    if (allSettled && !landedTreeBaked) {
      bakeLandedTreeSnow();
    }
  }

  function drawDecorations(elapsed) {
    if (!treeFormed) return;
    const postElapsed = elapsed - treeFormedAt;

    // 1. Draped beaded garlands (baked once all garlands finish appearing)
    if (garlandsBaked && garlandsCacheCanvas) {
      ctx.drawImage(garlandsCacheCanvas, 0, 0, width, height);
    } else {
      let allGarlandsDone = true;
      for (const g of garlands) {
        if (postElapsed < g.appearOffset) {
          allGarlandsDone = false;
          continue;
        }
        const p = clamp((postElapsed - g.appearOffset) / 0.9, 0, 1);
        if (p < 1) allGarlandsDone = false;
        const visibleCount = Math.floor(g.beads.length * easeInOutCubic(p));

        ctx.strokeStyle = `rgba(255, 224, 145, ${0.46 * p})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let i = 0; i < visibleCount; i++) {
          const b = g.beads[i];
          if (i === 0) ctx.moveTo(b.x, b.y);
          else ctx.lineTo(b.x, b.y);
        }
        ctx.stroke();

        for (let i = 0; i < visibleCount; i++) {
          const b = g.beads[i];
          ctx.fillStyle = b.isGold ? '#ffe394' : '#f2f8ff';
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.fill();

          if (b.hasCharm) {
            ctx.strokeStyle = `rgba(255, 232, 160, ${0.85 * p})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(b.x, b.y);
            ctx.lineTo(b.x, b.y + 6);
            ctx.stroke();

            ctx.fillStyle = '#ffe999';
            ctx.beginPath();
            ctx.arc(b.x, b.y + 7, 2.1, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      if (allGarlandsDone) bakeGarlands();
    }

    // 2. Twinkling & blinking fairy lights (single lighter batch)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < fairyLights.length; i++) {
      const light = fairyLights[i];
      if (postElapsed < light.appearOffset) continue;
      const p = clamp((postElapsed - light.appearOffset) / 0.55, 0, 1);

      const chasePhase = Math.sin(elapsed * 3.8 - light.index * 0.45);
      const blinkWave = Math.sin(elapsed * light.blinkSpeed + light.phase);
      const sharpFlash = Math.pow(Math.max(0, Math.sin(elapsed * 2.6 + light.phase * 1.7)), 6);
      const onRatio = clamp(0.18 + 0.52 * (0.5 + 0.5 * blinkWave) + 0.3 * (0.5 + 0.5 * chasePhase), 0.12, 1);

      const depthFactor = light.z >= -0.15 ? 1.0 : 0.35;
      const alpha = p * onRatio * depthFactor;
      const bloomSize = (light.z >= 0 ? 24 : 15) * (0.85 + 0.45 * sharpFlash) * (p < 1 ? easeOutBack(p) : 1);

      ctx.globalAlpha = alpha;
      ctx.drawImage(sprites[light.spriteKey], light.x - bloomSize * 0.5, light.y - bloomSize * 0.5, bloomSize, bloomSize);

      if (sharpFlash > 0.45 && light.z >= 0) {
        const flareLen = 7.5 * sharpFlash * p;
        ctx.strokeStyle = `rgba(255, 252, 235, ${sharpFlash * 0.85 * p})`;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(light.x - flareLen, light.y);
        ctx.lineTo(light.x + flareLen, light.y);
        ctx.moveTo(light.x, light.y - flareLen);
        ctx.lineTo(light.x, light.y + flareLen);
        ctx.stroke();
      }
    }
    ctx.restore();

    // 3. Faceted Crystal Icicles
    for (let i = 0; i < icicles.length; i++) {
      const ic = icicles[i];
      if (postElapsed < ic.appearOffset) continue;
      const p = clamp((postElapsed - ic.appearOffset) / 0.6, 0, 1);
      const len = ic.len * (p < 1 ? easeOutBack(p) : 1);
      const glint = 0.72 + 0.28 * Math.sin(elapsed * 3.0 + ic.phase);

      ctx.globalAlpha = 0.9 * p;
      ctx.fillStyle = `rgba(235, 248, 255, ${0.88 * glint})`;
      ctx.beginPath();
      ctx.moveTo(ic.x - 2.8, ic.y);
      ctx.lineTo(ic.x, ic.y);
      ctx.lineTo(ic.x, ic.y + len);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = `rgba(120, 192, 245, ${0.65 * glint})`;
      ctx.beginPath();
      ctx.moveTo(ic.x, ic.y);
      ctx.lineTo(ic.x + 2.8, ic.y);
      ctx.lineTo(ic.x, ic.y + len);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 4. Pre-rendered Patterned 3D Baubles
    for (let i = 0; i < ornaments.length; i++) {
      const orb = ornaments[i];
      if (postElapsed < orb.appearOffset) continue;

      if (!orb.burstSpawned) {
        orb.burstSpawned = true;
        spawnSparkleBurst(orb.x, orb.y, 7, orb.highlightColor);
      }

      const rawP = clamp((postElapsed - orb.appearOffset) / 0.58, 0, 1);
      const scale = rawP < 1 ? easeOutBack(rawP) : 1;
      const sway = Math.sin(elapsed * 1.8 + orb.swayPhase) * 0.07;
      const s = orb.sprite.size * scale;

      ctx.save();
      ctx.translate(orb.x, orb.y);
      ctx.rotate(sway);
      ctx.drawImage(orb.sprite.canvas, -s * 0.5, -s * 0.5, s, s);
      ctx.restore();
    }

    // 5. Pre-rendered Satin/Velvet Bows
    for (let i = 0; i < bows.length; i++) {
      const bow = bows[i];
      if (postElapsed < bow.appearOffset) continue;
      const p = clamp((postElapsed - bow.appearOffset) / 0.55, 0, 1);
      const sc = p < 1 ? easeOutBack(p) : 1;
      const s = bow.sprite.size * sc;
      ctx.drawImage(bow.sprite.canvas, bow.x - s * 0.5, bow.y - s * 0.42, s, s);
    }

    // 6. Pre-rendered Snow-Dusted Gift Boxes
    for (let i = 0; i < gifts.length; i++) {
      const gift = gifts[i];
      if (postElapsed < gift.appearOffset) continue;
      const p = clamp((postElapsed - gift.appearOffset) / 0.65, 0, 1);
      const scale = p < 1 ? easeOutBack(p) : 1;
      const gx = treeMetrics.centerX + gift.dx;
      const gy = treeMetrics.bottomY + 19;
      const dw = gift.sprite.cw * scale;
      const dh = gift.sprite.ch * scale;

      ctx.globalAlpha = clamp(p * 1.2, 0, 1);
      ctx.drawImage(
        gift.sprite.canvas,
        gx - dw * 0.5,
        gy - dh + gift.sprite.padBottom * scale,
        dw,
        dh
      );
    }
    ctx.globalAlpha = 1;

    // 7. Radiant Star Topper (or Star Rays behind the Card once it replaces the star)
    if (postElapsed >= POST_TIMELINE.STAR_APPEAR) {
      const p = clamp((postElapsed - POST_TIMELINE.STAR_APPEAR) / 0.85, 0, 1);
      const scale = p < 1 ? easeOutBack(p) : 1;
      const starX = treeMetrics.centerX;
      const starY = treeMetrics.topY - 12;
      const pulse = 1 + 0.08 * Math.sin(elapsed * 3.0);

      ctx.save();
      ctx.translate(starX, starY);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const bloomSize = (starReplacedByCard ? 168 : 132) * scale * pulse;
      ctx.globalAlpha = 0.92 * p;
      ctx.drawImage(sprites.glowWarm, -bloomSize * 0.5, -bloomSize * 0.5, bloomSize, bloomSize);
      ctx.restore();

      ctx.save();
      ctx.rotate(elapsed * 0.3);
      ctx.strokeStyle = `rgba(255, 240, 190, ${(starReplacedByCard ? 0.65 : 0.48) * p})`;
      ctx.lineWidth = starReplacedByCard ? 1.8 : 1.4;
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        ctx.beginPath();
        ctx.moveTo(0, -10 * scale);
        ctx.lineTo(0, -(i % 2 === 0 ? 44 : 28) * scale * pulse);
        ctx.stroke();
      }
      ctx.restore();

      if (!starReplacedByCard) {
        const ss = 52 * scale;
        ctx.drawImage(sprites.starSprite, -ss * 0.5, -ss * 0.5, ss, ss);
      }
      ctx.restore();
    }

    // 8. Radiant golden light emanating from the glowing card
    if (cardDropStarted) {
      const cardGlowP = cardCaught
        ? 1
        : clamp((postElapsed - POST_TIMELINE.CARD_DROP_START) / 1.0, 0, 1);

      const curX = parseFloat(treeCardButton.style.left) || treeMetrics.cardX;
      const curY = parseFloat(treeCardButton.style.top) || treeMetrics.cardY;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const cardAuraSize = (starReplacedByCard ? 160 : 120) * (1 + 0.08 * Math.sin(elapsed * 2.8));
      ctx.globalAlpha = 0.68 * cardGlowP;
      ctx.drawImage(
        sprites.glowWarm,
        curX - cardAuraSize * 0.5,
        curY - cardAuraSize * 0.5,
        cardAuraSize,
        cardAuraSize
      );

      if (cardCaught) {
        for (let i = 0; i < 6; i++) {
          const orbitA = elapsed * 1.45 + (i * Math.PI * 2) / 6;
          const ox = curX + Math.cos(orbitA) * 35;
          const oy = curY + Math.sin(orbitA) * 24;
          ctx.globalAlpha = 0.88 * cardGlowP;
          ctx.drawImage(sprites.glowWarm, ox - 8, oy - 8, 16, 16);
        }
      }
      ctx.restore();
    }
  }

  function updateFallingCard(elapsed, dt) {
    if (!treeFormed) return;
    const postElapsed = elapsed - treeFormedAt;
    if (postElapsed < POST_TIMELINE.CARD_DROP_START) return;

    if (!cardDropStarted) {
      cardDropStarted = true;
      treeCardButton.hidden = false;
      treeCardButton.setAttribute('aria-disabled', 'true');
      void treeCardButton.offsetWidth;
      treeCardButton.classList.add('is-visible');
    }

    const startX = treeMetrics.initialCardX + Math.min(115, width * 0.14);
    const startY = -85;

    if (postElapsed < POST_TIMELINE.CARD_LANDED) {
      const dropDur = POST_TIMELINE.CARD_LANDED - POST_TIMELINE.CARD_DROP_START;
      const p = clamp((postElapsed - POST_TIMELINE.CARD_DROP_START) / dropDur, 0, 1);

      const easedY = 1 - Math.pow(1 - p, 1.65);
      const easedX = easeInOutCubic(p);
      const flutter = Math.sin(p * Math.PI * 2.6) * (1 - p) * 34;

      const curX = lerp(startX, treeMetrics.initialCardX, easedX) + flutter;
      const curY = lerp(startY, treeMetrics.initialCardY, easedY);
      const rotDeg = Math.sin(p * Math.PI * 2.6) * (1 - p) * 14;
      const scale = lerp(0.84, 1.0, p);

      treeCardButton.style.left = `${curX}px`;
      treeCardButton.style.top = `${curY}px`;
      treeCardButton.style.transform = `translate(-50%, -50%) rotate(${rotDeg.toFixed(2)}deg) scale(${scale.toFixed(3)})`;

      cardTrailTimer += dt;
      if (cardTrailTimer >= 0.045) {
        cardTrailTimer = 0;
        spawnSparkleBurst(curX + rand(-8, 8), curY - 12, 2, '#ffe8a3', -12);
      }
    } else if (cardHop.active) {
      const p = clamp((elapsed - cardHop.startElapsed) / cardHop.duration, 0, 1);
      const eased = easeInOutCubic(p);
      const arcOffset = Math.sin(p * Math.PI) * cardHop.arcHeight;

      const curX = lerp(cardHop.fromX, cardHop.toX, eased);
      const curY = lerp(cardHop.fromY, cardHop.toY, eased) - arcOffset;
      const tilt = Math.sin(p * Math.PI * 2) * 16;
      const sc = 1 + Math.sin(p * Math.PI) * 0.16;

      treeCardButton.style.left = `${curX}px`;
      treeCardButton.style.top = `${curY}px`;
      treeCardButton.style.transform = `translate(-50%, -50%) rotate(${tilt.toFixed(2)}deg) scale(${sc.toFixed(3)})`;

      cardTrailTimer += dt;
      if (cardTrailTimer >= 0.032) {
        cardTrailTimer = 0;
        spawnSparkleBurst(curX, curY, 2, '#ffe8a3', -10);
      }

      if (p >= 1) {
        cardHop.active = false;
        lastHopEndElapsed = elapsed;
        treeMetrics.cardX = cardHop.toX;
        treeMetrics.cardY = cardHop.toY;

        if (cardHop.isFinalToStar) {
          starReplacedByCard = true;
          treeCardButton.classList.add('is-at-star');
          treeCardButton.setAttribute('aria-disabled', 'false');
          spawnSparkleBurst(treeMetrics.cardX, treeMetrics.cardY, 44, '#ffe699', -15);
          spawnSparkleBurst(treeMetrics.cardX, treeMetrics.cardY, 20, '#ffffff', -5);
        } else {
          spawnSparkleBurst(treeMetrics.cardX, treeMetrics.cardY - 10, 14, '#ffffff', 16);
          spawnSparkleBurst(treeMetrics.cardX, treeMetrics.cardY, 20, '#ffe699', -18);
        }
      }
    } else {
      if (!cardCaught) {
        cardCaught = true;
        lastHopEndElapsed = elapsed;
        treeCardButton.classList.add('is-caught');
        spawnSparkleBurst(treeMetrics.cardX, treeMetrics.cardY - 14, 16, '#ffffff', 18);
        spawnSparkleBurst(treeMetrics.cardX, treeMetrics.cardY, 26, '#ffe699', -22);
      }

      const dtSinceAnchor =
        cardHopCount === 0 ? postElapsed - POST_TIMELINE.CARD_LANDED : elapsed - lastHopEndElapsed;
      const bounceY =
        dtSinceAnchor < 2.4 ? Math.exp(-dtSinceAnchor * 2.6) * Math.sin(dtSinceAnchor * 11) * 7.5 : 0;
      const swingRot =
        dtSinceAnchor < 3.0 ? Math.exp(-dtSinceAnchor * 1.8) * Math.cos(dtSinceAnchor * 6.5) * 9 : 0;

      treeCardButton.style.left = `${treeMetrics.cardX}px`;
      treeCardButton.style.top = `${treeMetrics.cardY + bounceY}px`;
      treeCardButton.style.transform = `translate(-50%, -50%) rotate(${swingRot.toFixed(2)}deg) scale(1)`;
    }
  }

  function updateAndDrawSparkles(dt) {
    for (let i = sparkles.length - 1; i >= 0; i--) {
      const s = sparkles[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        sparkles.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 42 * dt;

      ctx.globalAlpha = 1 - s.life / s.maxLife;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function setCaption(key, text) {
    if (currentCaptionKey === key) return;
    currentCaptionKey = key;
    if (!text) {
      phaseCaption.classList.add('is-hidden');
      return;
    }
    phaseCaption.classList.remove('is-hidden');
    phaseCaption.textContent = text;
  }

  function updateNarrative(elapsed) {
    if (!treeFormed) {
      if (treeProgress < 0.06) {
        setCaption('stir_start', 'Di chuyển chuột (hoặc vuốt tay) để tạo gió cuốn tuyết thành cây thông ❄');
      } else {
        const pct = Math.min(99, Math.round(treeProgress * 100));
        setCaption('stir_active', `Tiếp tục khuấy động làn gió... các bông tuyết đang hợp thành cây thông (${pct}%)`);
        phaseCaption.textContent = `Tiếp tục khuấy động làn gió... các bông tuyết đang hợp thành cây thông (${pct}%)`;
      }
      return;
    }

    const postElapsed = elapsed - treeFormedAt;
    if (postElapsed < POST_TIMELINE.CARD_DROP_START) {
      setCaption('ornaments', 'Cây thông tuyết tỏa sáng — những vật trang trí lấp lánh dần xuất hiện...');
    } else if (postElapsed < POST_TIMELINE.CARD_LANDED) {
      setCaption('dropping', 'Một tấm thiệp đang khẽ rơi từ bầu trời đêm xuống...');
    } else if (starReplacedByCard) {
      setCaption('card_star', 'Tấm thiệp đã thay thế ngôi sao trên đỉnh thông — hãy bấm để mở nhé ✨');
    } else if (cardHopCount > 0) {
      setCaption('card_hop', 'Tấm thiệp tinh nghịch đang nhảy trên các nhành thông! Tiếp tục rê chuột quanh cây nhé ✨');
    } else {
      setCaption('card', 'Tấm thiệp đã mắc lên nhành thông! Hãy rê chuột quanh cây để bắt thiệp nhé ✨');
    }
  }

  let lastFrameTime = performance.now();
  function tick(now) {
    const dt = Math.min((now - lastFrameTime) / 1000, 0.05);
    lastFrameTime = now;
    const elapsed = (now - startTime) / 1000;

    drawSkyAndSnow(elapsed, dt);
    drawPointerWindTrail(elapsed, dt);
    updateAndDrawTreeSnow(elapsed, dt);
    drawDecorations(elapsed);
    updateFallingCard(elapsed, dt);
    updateAndDrawSparkles(dt);
    updateNarrative(elapsed);

    requestAnimationFrame(tick);
  }

  function replayAnimation() {
    closeCardModal();
    treeProgress = 0;
    windEnergy = 0;
    autoWind = false;
    treeFormed = false;
    treeFormedAt = null;
    cardDropStarted = false;
    cardCaught = false;
    cardTrailTimer = 0;
    cardHopCount = 0;
    starReplacedByCard = false;
    cardHop.active = false;
    lastHopEndElapsed = -99;
    currentCaptionKey = '';

    windMeter.hidden = false;
    windMeterFill.style.width = '0%';
    autoWindBtn.hidden = false;

    treeCardButton.classList.remove('is-visible', 'is-caught', 'is-at-star');
    treeCardButton.setAttribute('aria-disabled', 'true');
    treeCardButton.hidden = true;
    treeCardButton.style.top = '-120px';

    buildScene();
    startTime = performance.now();
  }

  function openCardModal() {
    if (!starReplacedByCard) {
      if (cardCaught && !cardHop.active) {
        triggerCardHop((performance.now() - startTime) / 1000);
      }
      return;
    }
    spawnSparkleBurst(treeMetrics.cardX, treeMetrics.cardY, 36, '#ffe699');
    cardModal.hidden = false;
    void cardModal.offsetWidth;
    cardModal.classList.add('is-open');
    closeCardBtn.focus();
  }

  function closeCardModal() {
    if (cardModal.hidden) return;
    cardModal.classList.remove('is-open');
    setTimeout(() => {
      if (!cardModal.classList.contains('is-open')) {
        cardModal.hidden = true;
      }
    }, 420);
  }

  function showToast(msg) {
    toastMessage.textContent = msg;
    setTimeout(() => {
      if (toastMessage.textContent === msg) {
        toastMessage.textContent = '';
      }
    }, 3200);
  }

  function loadCustomGreetingFromURL() {
    const params = new URLSearchParams(window.location.search);
    const to = params.get('to');
    const from = params.get('from');
    const msg = params.get('msg');

    if (to) recipientDisplay.textContent = to;
    if (from) senderDisplay.textContent = from;
    if (msg) messageDisplay.textContent = msg;

    toInput.value = recipientDisplay.textContent;
    msgInput.value = messageDisplay.textContent.trim();
    fromInput.value = senderDisplay.textContent;
  }

  let audioCtx = null;
  let musicTimer = null;
  let isPlayingMusic = false;
  let noteIndex = 0;

  const MELODY = [
    [64, 1], [64, 1], [64, 2],
    [64, 1], [64, 1], [64, 2],
    [64, 1], [67, 1], [60, 1.5], [62, 0.5], [64, 4],
    [65, 1], [65, 1], [65, 1.5], [65, 0.5],
    [65, 1], [64, 1], [64, 1], [64, 0.5], [64, 0.5],
    [64, 1], [62, 1], [62, 1], [64, 1], [62, 2], [67, 2],
  ];

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function playMusicBoxNote(freq, durSec) {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;

    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const osc2Gain = audioCtx.createGain();
    osc2Gain.gain.setValueAtTime(0.18, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.12, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + durSec * 1.45);

    osc1.connect(gain);
    osc2.connect(osc2Gain);
    osc2Gain.connect(gain);
    gain.connect(audioCtx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + durSec * 1.5);
    osc2.stop(now + durSec * 1.5);
  }

  function scheduleNextNote() {
    if (!isPlayingMusic) return;
    const [midi, beats] = MELODY[noteIndex % MELODY.length];
    const beatMs = 340;
    const durMs = beats * beatMs;

    playMusicBoxNote(midiToFreq(midi), durMs / 1000);
    noteIndex++;
    musicTimer = setTimeout(scheduleNextNote, durMs);
  }

  function toggleMusic() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) {
        showToast('Trình duyệt không hỗ trợ phát nhạc.');
        return;
      }
      audioCtx = new AudioContextClass();
    }

    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    isPlayingMusic = !isPlayingMusic;
    musicBtn.setAttribute('aria-pressed', String(isPlayingMusic));
    musicLabel.textContent = isPlayingMusic ? 'Nhạc: Bật' : 'Nhạc: Tắt';

    if (isPlayingMusic) {
      scheduleNextNote();
    } else if (musicTimer) {
      clearTimeout(musicTimer);
      musicTimer = null;
    }
  }

  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', handlePointerMove, { passive: true });
  window.addEventListener('pointerleave', resetPointerVelocity);
  window.addEventListener('pointerup', resetPointerVelocity);

  autoWindBtn.addEventListener('click', () => {
    autoWind = true;
    autoWindBtn.hidden = true;
  });

  replayBtn.addEventListener('click', replayAnimation);
  musicBtn.addEventListener('click', toggleMusic);
  treeCardButton.addEventListener('click', openCardModal);
  closeCardBtn.addEventListener('click', closeCardModal);
  modalBackdrop.addEventListener('click', closeCardModal);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !cardModal.hidden) {
      closeCardModal();
    }
  });

  customizeToggleBtn.addEventListener('click', () => {
    customizerForm.hidden = !customizerForm.hidden;
    if (!customizerForm.hidden) {
      toInput.focus();
    }
  });

  customizerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const toVal = toInput.value.trim();
    const msgVal = msgInput.value.trim();
    const fromVal = fromInput.value.trim();

    if (toVal) recipientDisplay.textContent = toVal;
    if (msgVal) messageDisplay.textContent = msgVal;
    if (fromVal) senderDisplay.textContent = fromVal;

    customizerForm.hidden = true;
    showToast('Đã cập nhật lời chúc lên tấm thiệp ✨');
  });

  copyLinkBtn.addEventListener('click', async () => {
    const url = new URL(window.location.href);
    url.searchParams.set('to', recipientDisplay.textContent);
    url.searchParams.set('from', senderDisplay.textContent);
    url.searchParams.set('msg', messageDisplay.textContent.trim());

    try {
      await navigator.clipboard.writeText(url.toString());
      showToast('Đã sao chép liên kết thiệp Giáng Sinh!');
    } catch {
      window.history.replaceState(null, '', url.toString());
      showToast('Đã cập nhật đường dẫn trên thanh địa chỉ để bạn chia sẻ!');
    }
  });

  loadCustomGreetingFromURL();
  resize();
  requestAnimationFrame(tick);
})();
