  /* ================= tekeningen (svg, 100 eenheden per vakje) ================= */
  const INK = '#2b2536';
  const sv = {
    r: (x, y, w, h, rx, f, x2 = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" ${x2}/>`,
    c: (x, y, r, f, x2 = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${x2}/>`,
    e: (x, y, a, b, f, x2 = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${x2}/>`,
    p: (d, f, x2 = '') => `<path d="${d}" fill="${f}" ${x2}/>`,
    l: (d, k = INK, w = 2.6) => `<path d="${d}" fill="none" stroke="${k}" stroke-width="${w}"/>`,
  };
  const NS = 'stroke="none"';
  const ART = (() => {
    const { r, c, e, p, l } = sv, sh = (x, y, a, b = 6) => e(x, y, a, b, '#000', NS + ' opacity=".16"');
    const bone = (d, w) => l(d, INK, w + 4) + l(d, '#f7eedb', w);
    const leaf = (x, y, a, s, f) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${p('M0 0C-13-12-11-32 0-42 11-32 13-12 0 0z', f)}${l('M0-3V-30', '#00000033', 2)}</g>`;
    return {
      stoel: sh(50, 88, 28) + l('M32 62V88M68 62V88', '#6d4322', 6) + r(29, 14, 42, 44, 9, '#c9793f') + r(36, 21, 28, 30, 5, '#e6a467', NS) + r(24, 54, 52, 16, 7, '#d98d4f'),
      bank: sh(100, 86, 82) + r(18, 20, 164, 46, 14, '#4f7fa8') + l('M100 24V62', '#33587a') + r(24, 50, 76, 26, 8, '#6b9cc6') + r(100, 50, 76, 26, 8, '#6b9cc6') + r(8, 38, 24, 44, 11, '#5b8cb6') + r(168, 38, 24, 44, 11, '#5b8cb6'),
      bed: r(8, 12, 184, 78, 9, '#8f5c39') + r(16, 18, 170, 66, 7, '#fbfaf6') + r(22, 26, 40, 50, 9, '#dfe8f3') + p('M76 18h104a6 6 0 0 1 6 6v54a6 6 0 0 1-6 6H76z', '#7f9fd8') + p('M76 18h18v66H76z', '#a9c0ea') + l('M118 20v62M150 20v62', '#6786bf', 2),
      kleed: e(50, 52, 44, 34, '#c4515c') + e(50, 52, 35, 26, 'none', 'stroke="#f3d9a4" stroke-width="3"') + e(50, 52, 20, 14, '#e39a5c', 'stroke="#f3d9a4" stroke-width="2.5"') + p('M50 44l6 8-6 8-6-8z', '#f3d9a4', NS),
      ligstoel: sh(50, 88, 34) + l('M22 86L36 58M78 86L64 58', '#8a5a34', 6) + p('M30 10h40l8 62H22z', '#fff8ea') + p('M38 10h8l-2 62H32zM54 10h8l6 62H56z', '#ee7f6b', NS) + p('M30 10h40l8 62H22z', 'none') + r(32, 8, 36, 15, 7, '#ffd9a8'),
      troon: sh(50, 90, 32) + p('M24 84V26l10 8L50 8l16 26 10-8v58z', '#e5b84e') + r(34, 36, 32, 34, 8, '#b23b56') + r(18, 58, 14, 28, 5, '#f0cd74') + r(68, 58, 14, 28, 5, '#f0cd74') + r(28, 68, 44, 14, 5, '#cf5470') + c(50, 23, 4.5, '#6fc3d9'),
      plas: p('M18 56C10 42 28 34 42 36 52 24 78 28 80 42c14 4 12 22 0 26-6 12-30 12-40 6-12 4-24-4-22-18z', '#8fd0ee', 'stroke="#4c9ac4"') + l('M36 48q10-6 20 0M52 62q9-5 17 0', '#ffffffcc', 3.5),
      kussen: sh(50, 82, 34) + p('M16 34C30 26 70 26 84 34c-4 14-4 28 0 42-14 8-54 8-68 0 4-14 4-28 0-42z', '#e58aa5') + c(50, 55, 4, '#b9546f') + l('M50 55L28 42M50 55l22-13M50 55L28 68M50 55l22 13', '#c96d89', 2),
      tafel: sh(50, 88, 32) + l('M50 52V84M34 88L50 78 66 88', '#6d4322', 6) + e(50, 44, 40, 20, '#c98d57') + e(50, 40, 40, 20, '#e3ae78') + e(42, 38, 9, 5.5, '#fff') + r(56, 25, 13, 14, 4, '#7fb6c9'),
      eettafel: sh(100, 88, 78) + l('M28 60V88M172 60V88', '#6d4322', 8) + r(10, 28, 180, 40, 9, '#c98d57') + r(10, 24, 180, 36, 9, '#e3ae78') + r(66, 24, 68, 36, 0, '#fff7ea', NS) + e(36, 41, 13, 8, '#fff') + e(164, 41, 13, 8, '#fff') + e(100, 41, 17, 10, '#cfe0c4') + c(95, 38, 6, '#e06a5a') + c(105, 40, 6, '#efb04c'),
      plant: sh(50, 90, 22) + leaf(50, 62, -58, 1, '#5fa65a') + leaf(50, 62, 58, 1, '#5fa65a') + leaf(50, 62, -28, 1.15, '#74bd69') + leaf(50, 62, 28, 1.15, '#74bd69') + leaf(50, 62, 0, 1.25, '#8cd07d') + p('M32 60h36l-5 30H37z', '#d0713f') + r(29, 56, 42, 10, 4, '#e58a55'),
      boekenkast: r(14, 6, 72, 86, 5, '#7c4f31') + r(21, 13, 58, 21, 1, '#4d2f1d') + r(21, 39, 58, 21, 1, '#4d2f1d') + r(21, 65, 58, 21, 1, '#4d2f1d') + [[24, 15, 8, 19, '#d9604f'], [33, 17, 7, 17, '#e8b84f'], [41, 15, 9, 19, '#5d9fc4'], [56, 18, 7, 16, '#7fb069'], [64, 15, 10, 19, '#b48ad0'], [28, 43, 9, 17, '#5d9fc4'], [38, 41, 8, 19, '#efe3cc'], [54, 41, 9, 19, '#d9604f'], [64, 44, 8, 16, '#e8b84f'], [24, 68, 8, 18, '#7fb069'], [33, 67, 9, 19, '#b48ad0'], [50, 69, 7, 17, '#e8b84f'], [58, 67, 9, 19, '#5d9fc4'], [68, 70, 7, 16, '#d9604f']].map(([x, y, w, h, f]) => r(x, y, w, h, 1.5, f, 'stroke-width="1.6"')).join(''),
      kast: sh(50, 93, 34, 4) + r(16, 8, 68, 82, 6, '#b87a4b') + r(22, 14, 26, 50, 3, '#d29866') + r(52, 14, 26, 50, 3, '#d29866') + r(22, 69, 56, 15, 3, '#d29866') + c(44, 40, 3, '#f7dfa8') + c(56, 40, 3, '#f7dfa8') + c(50, 76, 3, '#f7dfa8'),
      fornuis: r(14, 12, 72, 78, 7, '#e9edf0') + r(14, 12, 72, 24, 7, '#59606e') + e(34, 23, 11, 6, '#2c303a', 'stroke="#ef7a5a"') + e(66, 23, 11, 6, '#2c303a') + r(23, 52, 54, 30, 5, '#3b404d') + p('M32 78c0-10 8-10 9-18 8 6 6 10 11 12 3-3 2-6 2-8 8 6 8 10 8 14z', '#f59a4a', NS) + [28, 43, 57, 72].map(x => c(x, 44, 3.2, '#ef7a5a', 'stroke-width="1.5"')).join(''),
      koelkast: sh(50, 94, 28, 4) + r(22, 5, 56, 86, 9, '#d6ebf2') + l('M22 34h56') + l('M32 16v10M32 44v18', '#7a94a3', 5) + r(52, 46, 14, 11, 2, '#f7d774', 'stroke-width="1.6"') + c(62, 20, 4, '#ec7a6a', 'stroke-width="1.6"'),
      lamp: c(50, 28, 27, '#ffe9a0', NS + ' opacity=".55"') + sh(50, 90, 18, 5) + l('M50 42V84', '#4b4a5c', 5) + e(50, 86, 16, 5, '#5e5d72') + p('M36 14h28l11 28H25z', '#ffd36b') + l('M44 18l-6 20', '#fff3c9', 3),
      piano: sh(100, 90, 78) + r(16, 12, 168, 72, 8, '#3c3448') + r(26, 20, 148, 18, 4, '#554a66') + r(12, 48, 176, 22, 4, '#fdfbf5') + [...Array(12)].map((_, i) => l(`M${26 + i * 14} 50v18`, '#aaa3b3', 1.6)).join('') + [26, 40, 68, 82, 96, 124, 138, 166].map(x => r(x - 4, 48, 8, 12, 1, INK, NS)).join('') + r(84, 17, 32, 24, 2, '#fff8e8') + l('M90 25h20M90 32h20', '#8d8496', 2),
      schilderij: l('M34 88L46 12M66 88L54 12M50 60v28', '#8a5a34', 5) + r(18, 18, 64, 48, 3, '#fffaf0') + p('M20 64l16-22 11 13 12-19 21 28z', '#7fb58a', NS) + c(66, 31, 7, '#f2b24b', NS) + r(18, 18, 64, 48, 3, 'none') + r(22, 65, 56, 7, 3, '#a06b3f'),
      beeld: sh(50, 92, 28, 5) + p('M34 70c0-20 4-30 16-30s16 10 16 30z', '#e4e2e8') + c(50, 27, 14, '#f0eef4') + p('M36 24c0-16 28-16 28 0-6-6-22-6-28 0z', '#cfccd8') + l('M42 46q8 8 16 0', '#b9b5c4') + r(26, 69, 48, 9, 2, '#c9c5d3') + r(31, 78, 38, 14, 2, '#aaa5b8'),
      vitrine: sh(50, 93, 32, 4) + r(20, 56, 60, 34, 4, '#8b5e3c') + r(18, 10, 64, 48, 5, '#d6eef7', 'fill-opacity=".85"') + p('M32 48l5-22 8 12 5-18 5 18 8-12 5 22z', '#f0c04f') + l('M25 18l10-4M25 28l5-3', '#fff', 4) + r(38, 68, 24, 10, 2, '#f1dfb8'),
      boom: sh(50, 90, 28) + p('M43 88l3-34h8l3 34z', '#8a5a34') + p('M50 6c18 0 24 12 22 20 14 4 14 26-2 30-6 10-32 10-40 0C14 54 12 32 28 26 26 14 36 6 50 6z', '#6fb35c') + p('M36 22c4-8 14-10 20-6M30 42c-3-5 0-10 4-11', 'none', 'stroke="#a7da8a" stroke-width="4"') + c(60, 40, 4.5, '#ec6b57') + c(42, 49, 4.5, '#ec6b57') + c(58, 21, 4.5, '#ec6b57'),
      den: sh(50, 91, 24) + r(44, 76, 12, 15, 2, '#7d5232') + p('M50 34L82 78H18z', '#2f7a57') + p('M50 18L76 56H24z', '#3c9067') + p('M50 4L69 34H31z', '#4da67a') + l('M36 50l8-10M32 72l8-10', '#a5dcbf', 3),
      struik: sh(50, 82, 36) + p('M14 72C6 56 20 44 30 48 32 30 60 28 64 42c16-8 30 12 20 28-6 12-62 14-70 2z', '#63a85a') + [[30, 62], [48, 48], [66, 58], [50, 70], [76, 68]].map(([x, y]) => c(x, y, 5.5, '#f2a0bd') + c(x, y, 1.8, '#fff3b0', NS)).join(''),
      tent: sh(100, 88, 88) + p('M58 14h88l42 72H26z', '#f0a24a') + p('M58 14L12 86h92z', '#f7bf74') + p('M58 30L36 86h44z', '#7a4320') + p('M58 30L36 86h14z', '#ffdba6') + l('M12 86l-6 4M188 86l6 4M58 14V6'),
      vuur: sh(50, 88, 30) + l('M30 90L38 70M70 90L62 70', '#4b4a5c', 5) + p('M50 8c4 14 22 22 20 40-1 12-10 18-20 18s-20-7-20-18c0-9 6-12 8-20 4 3 5 7 6 10 6-8 8-18 6-30z', '#f3803f') + p('M51 34c2 8 10 12 9 20-1 6-5 9-10 9s-9-4-9-9c0-6 8-10 10-20z', '#ffd45c', NS) + p('M22 58h56l-9 20H31z', '#5e5d72') + l('M38 60l3 16M50 60v16M62 60l-3 16', '#3b3a48', 2.5),
      kano: sh(100, 72, 88) + p('M6 34c40 14 148 14 188 0-8 26-34 36-94 36S14 60 6 34z', '#d6543f') + p('M6 34c40 14 148 14 188 0-20 20-168 20-188 0z', '#8f2f24') + l('M30 78L168 20', '#9a6a3c', 5) + e(172, 18, 15, 7, '#e8bd7d', 'transform="rotate(-23 172 18)"'),
      auto: sh(100, 82, 88) + p('M12 70V52c0-7 6-10 16-11l22-4 20-19c3-3 7-4 11-4h40c6 0 10 2 14 6l17 18 24 5c8 2 12 6 12 14v13z', '#4fa3a5') + p('M62 38l16-14c2-2 4-2 6-2h12v16zM104 22h16c4 0 7 1 9 4l11 12h-36z', '#d5f0f5') + l('M100 42v26', '#357a7c') + r(8, 60, 184, 12, 5, '#3b7f82') + c(46, 72, 15, '#33303e') + c(46, 72, 6, '#cfd3da') + c(154, 72, 15, '#33303e') + c(154, 72, 6, '#cfd3da') + r(180, 48, 10, 8, 3, '#ffe28a'),
      harnas: sh(50, 93, 24, 4) + p('M34 90l4-34h24l4 34H54V68h-8v22z', '#97a2b5') + p('M26 40c8-6 40-6 48 0l-6 24H32z', '#c3ccd9') + p('M36 30c0-26 28-26 28 0v6H36z', '#aab5c6') + l('M40 27h20M50 27v9', INK, 3.5) + p('M50 10c2-8 12-8 14-2-6 0-9 2-14 6z', '#d6543f') + c(24, 47, 7, '#aab5c6') + c(76, 47, 7, '#aab5c6') + l('M84 12v76', '#8a5a34', 4) + p('M84 2l5 12H79z', '#dfe5ee'),
      ton: sh(50, 90, 30) + p('M26 16h48c12 22 12 48 0 72H26c-12-24-12-50 0-72z', '#b9783f') + e(50, 16, 24, 7, '#d79a5f') + l('M40 24c-5 20-5 42 0 63M60 24c5 20 5 42 0 63', '#8a5428', 2) + l('M20 36h60M20 68h60', '#5e5d72', 6),
      kist: sh(50, 88, 38) + r(12, 42, 76, 44, 5, '#a9673a') + p('M12 44c0-34 76-34 76 0z', '#c4814c') + l('M28 24v60M72 24v60', '#e3b24c', 6) + r(41, 38, 18, 20, 4, '#f0c65f') + c(50, 47, 3, INK, NS),
      fontein: sh(50, 88, 42) + e(50, 74, 42, 16, '#b9b5c6') + e(50, 71, 35, 11, '#7cc7e8') + r(45, 38, 10, 34, 3, '#d3d0dc') + e(50, 40, 21, 7, '#d3d0dc') + e(50, 38, 16, 4.5, '#7cc7e8') + l('M50 34C50 14 34 14 32 34M50 34C50 14 66 14 68 34M50 34V12', '#58b4de', 4),
      sneeuwpop: sh(50, 91, 28) + c(50, 68, 23, '#fff') + c(50, 34, 16, '#fff') + r(36, 14, 28, 6, 2, '#3b3a48') + r(41, 1, 18, 15, 2, '#3b3a48') + p('M50 34l16 4-16 3z', '#f28b3c', 'stroke-width="1.8"') + c(44, 30, 2.4, INK, NS) + c(56, 30, 2.4, INK, NS) + p('M35 45c9 6 21 6 30 0v7c-9 6-21 6-30 0z', '#d6543f') + c(50, 64, 2.6, INK, NS) + c(50, 74, 2.6, INK, NS),
      hooi: sh(50, 84, 40) + r(10, 30, 80, 52, 14, '#edc65b') + l('M22 42h14M46 38h16M30 54h18M60 52h18M20 66h14M46 70h20M72 66h10', '#c99a32', 3) + l('M34 31v50M66 31v50', '#a4683a', 4),
      tractor: sh(100, 90, 82) + r(36, 38, 92, 30, 6, '#d9503f') + p('M118 12h50v42h-50z', '#e76a55') + r(126, 18, 34, 24, 3, '#d5f0f5') + r(112, 6, 62, 9, 4, '#a8382b') + l('M56 38V16', '#4b4a5c', 7) + c(150, 64, 27, '#33303e') + c(150, 64, 12, '#f2c14e') + c(54, 72, 18, '#33303e') + c(54, 72, 8, '#f2c14e') + r(30, 48, 9, 9, 3, '#ffe28a'),
      koe: sh(100, 90, 66) + bone('M58 66v20M76 66v20M128 66v20M146 66v20', 7) + p('M44 34c4-10 100-12 110 0 6 12 4 32-6 38H56c-12-6-16-26-12-38z', '#fbf7f0') + p('M66 29c14-3 26 2 22 14-4 10-24 8-26-2zM116 28c14 0 30 0 34 10 2 14-10 14-18 10s-20-8-16-20z', '#3f3848', NS) + p('M44 34c4-10 100-12 110 0 6 12 4 32-6 38H56c-12-6-16-26-12-38z', 'none') + p('M22 24l10 4c6-6 18-6 24 0l10-4c0 8-4 10-10 10 2 12-4 24-12 24s-14-12-12-24c-6 0-10-2-10-10z', '#fbf7f0') + e(44, 53, 11, 8, '#f3a9ac') + c(38, 38, 2.6, INK, NS) + c(50, 38, 2.6, INK, NS) + l('M156 38c12 6 6 20 12 28', INK, 3),
      kip: sh(50, 86, 24) + l('M44 74v12M56 74v12', '#ef9b3a', 4) + p('M24 40c8 8 14 6 20 0 2-16 6-22 16-22 12 0 15 10 13 20 8 24-6 38-24 38S20 62 24 40z', '#fff') + p('M54 18c0-8 5-8 6-3 2-6 8-5 7 0 5-2 7 4 2 7z', '#e0524a') + p('M73 28l12 5-12 5z', '#f2a93e') + c(65, 28, 2.6, INK, NS) + p('M34 52c10-6 20 0 22 6-6 8-20 6-22-6z', '#eee2d2'),
      spiegel: sh(50, 93, 26, 4) + r(24, 4, 52, 84, 26, '#c98d57') + r(31, 11, 38, 70, 19, '#cfeaf4') + l('M40 40L56 20M42 56l18-23', '#fff', 5) + l('M30 90h40', '#8a5a34', 6),
      camera: l('M50 54L28 90M50 54L72 90M50 54V90', '#4b4a5c', 5) + r(20, 28, 48, 30, 5, '#474357') + p('M68 38l17-9v28l-17-9z', '#5e5a72') + c(33, 18, 13, '#6a6580') + c(57, 16, 11, '#6a6580') + c(33, 18, 4, '#cfcbdc') + c(57, 16, 3.5, '#cfcbdc') + c(30, 42, 4, '#ec5b4e'),
      sarcofaag: sh(50, 93, 24, 4) + p('M50 4c14 0 20 8 20 20 10 4 12 14 10 24L68 92H32L20 48c-2-10 0-20 10-24C30 12 36 4 50 4z', '#e9b93f') + p('M34 24c0-22 32-22 32 0l3 18H31z', '#3f78b5') + e(50, 26, 10, 12, '#f0cf9a') + c(46, 25, 1.8, INK, NS) + c(54, 25, 1.8, INK, NS) + l('M28 50l22 10 22-10M32 66h36M34 78h32', '#3f78b5', 4),
      dino: sh(100, 90, 74) + r(60, 85, 90, 7, 3, '#8a5a34') + bone('M34 32C70 30 80 42 110 40s40 8 76-8', 7) + bone('M80 42q-5 14 3 22M94 43q-5 14 3 23M108 42q-4 13 3 21M122 42q-2 10 2 17', 4.5) + bone('M86 64L76 84M128 58l9 14-5 13', 6) + p('M6 24c6-18 34-18 42 0l-5 12-33-2 14-6-17 1z', '#f7eedb') + c(33, 21, 3.6, INK, NS) + l('M14 30v5M20 30v5M26 31v5', INK, 1.8),
      kapstok: sh(50, 91, 22, 5) + l('M50 10V84M34 90l16-10 16 10', '#7d5232', 6) + l('M50 24c-10 0-16-4-18-10M50 24c10 0 16-4 18-10', '#7d5232', 5) + p('M22 22c8-6 14 0 18 4l-2 40H18z', '#5b86b5') + p('M60 18c10-4 20 0 22 6l-22 2z', '#c4515c') + e(71, 23, 15, 4, '#a63d49'),
      stuurwiel: sh(50, 93, 20, 4) + r(44, 60, 12, 32, 3, '#7d5232') + [0, 45, 90, 135].map(a => `<g transform="rotate(${a} 50 42)">${l('M50 4v76', '#a9673a', 6)}</g>`).join('') + c(50, 42, 26, 'none', 'stroke="#2b2536" stroke-width="11"') + c(50, 42, 26, 'none', 'stroke="#c4814c" stroke-width="7"') + c(50, 42, 7, '#f0c65f'),
      boei: sh(50, 84, 34) + c(50, 48, 27, 'none', 'stroke="#2b2536" stroke-width="22"') + c(50, 48, 27, 'none', 'stroke="#fff" stroke-width="17"') + c(50, 48, 27, 'none', 'stroke="#e5533f" stroke-width="17" stroke-dasharray="21.2 21.2" stroke-dashoffset="10.6"'),
      ketel: sh(50, 92, 32, 5) + r(20, 26, 60, 60, 14, '#c07a4a') + l('M20 42h60M20 72h60', '#8f5530', 4) + r(42, 8, 16, 20, 3, '#8d93a0') + c(50, 57, 12, '#fdfbf5') + l('M50 57l6-6', '#d6543f', 3) + l('M80 34h10V14', '#8d93a0', 6) + c(28, 34, 2, '#f7dfa8', NS) + c(72, 34, 2, '#f7dfa8', NS),
      skis: sh(50, 91, 26, 5) + `<g transform="rotate(-9 50 90)">${p('M34 90V16c0-8 10-8 10 0v74z', '#e5533f')}${r(33, 50, 12, 10, 2, '#3b3a48')}</g><g transform="rotate(9 50 90)">${p('M56 90V16c0-8 10-8 10 0v74z', '#4a8fd0')}${r(55, 50, 12, 10, 2, '#3b3a48')}</g>` + l('M22 88L14 24M78 88l8-64', '#6a6580', 3) + e(21, 80, 7, 3, '#cfd3da') + e(79, 80, 7, 3, '#cfd3da'),
      automaat: sh(50, 93, 30, 4) + r(20, 18, 56, 72, 8, '#9a4fb0') + p('M20 28c0-28 56-28 56 0z', '#f0c04f') + r(27, 34, 42, 22, 4, '#fff') + l('M41 34v22M55 34v22') + c(34, 45, 4.5, '#e5533f', 'stroke-width="1.6"') + c(48, 45, 4.5, '#f0c04f', 'stroke-width="1.6"') + c(62, 45, 4.5, '#5fb36a', 'stroke-width="1.6"') + r(30, 72, 36, 10, 3, '#5e2f70') + l('M76 52h9V34', '#8d93a0', 5) + c(85, 30, 6, '#e5533f'),
      trommel: sh(50, 86, 34) + p('M16 36v36c0 16 68 16 68 0V36z', '#c4515c') + l('M18 44l16 38L50 48l16 34 16-38', '#fbeed3', 3) + e(50, 36, 34, 13, '#fbf4e4') + l('M58 34L84 8M46 36L22 6', '#a9673a', 5),
      pop: sh(50, 92, 20, 5) + l('M50 62V86M34 91l16-8 16 8', '#7d5232', 5) + p('M34 26c4 2 10 3 16 3s12-1 16-3c8 8 2 18 0 24 2 6 4 10 3 16H31c-1-6 1-10 3-16-2-6-8-16 0-24z', '#6cb0a8') + r(44, 12, 12, 17, 4, '#e3ae78') + l('M50 30v35', '#418079', 2) + l('M36 50q14 6 28 0', '#f3d9a4', 4),
    };
  })();

  /* ---------- vloeren: een rustig patroon per soort ---------- */
  const shade = (h, a) => { const v = parseInt(h.slice(1), 16), f = x => Math.max(0, Math.min(255, Math.round(a < 0 ? x * (1 + a) : x + (255 - x) * a))); return `rgb(${f(v >> 16)},${f((v >> 8) & 255)},${f(v & 255)})`; };
  const FLOOR = {
    tegel: k => [50, sv.r(1, 1, 48, 48, 3, shade(k, .22)) + sv.r(5, 5, 40, 40, 2, shade(k, .32), 'opacity=".5"')],
    plank: k => [100, sv.l('M0 25H100M0 50H100M0 75H100M0 100H100M30 0V25M78 25V50M48 50V75M12 75V100', shade(k, -.13), 1.8) + sv.l('M8 12h14M50 38h16M62 62h22M30 88h12', shade(k, .2), 2)],
    tapijt: k => [25, sv.c(6, 6, 1.9, shade(k, .25)) + sv.c(18.5, 18.5, 1.9, shade(k, -.1))],
    steen: k => [100, sv.r(3, 3, 44, 28, 6, shade(k, .2)) + sv.r(53, 3, 44, 28, 6, shade(k, .1)) + sv.r(-22, 36, 44, 28, 6, shade(k, .1)) + sv.r(28, 36, 44, 28, 6, shade(k, .24)) + sv.r(78, 36, 44, 28, 6, shade(k, .1)) + sv.r(3, 69, 44, 28, 6, shade(k, .14)) + sv.r(53, 69, 44, 28, 6, shade(k, .2))],
    gras: k => [100, sv.l('M14 30l4-9 4 9M62 18l4-9 4 9M38 66l4-9 4 9M80 76l4-9 4 9M10 90l4-9 4 9', shade(k, -.16), 2.4) + sv.c(48, 34, 2.4, '#fff', 'opacity=".7"') + sv.c(82, 44, 2.4, '#ffe58a')],
    zand: k => [100, sv.l('M6 22q10-7 20 0t20 0M54 52q10-7 20 0t20 0M10 82q10-7 20 0t20 0', shade(k, -.1), 2.4) + sv.c(72, 20, 1.8, shade(k, -.2)) + sv.c(28, 54, 1.8, shade(k, -.2)) + sv.c(76, 84, 1.8, shade(k, -.2))],
    asfalt: k => [100, sv.c(16, 22, 1.8, shade(k, .3)) + sv.c(62, 12, 1.6, shade(k, -.2)) + sv.c(40, 56, 1.8, shade(k, -.2)) + sv.c(84, 48, 1.8, shade(k, .3)) + sv.c(24, 86, 1.6, shade(k, -.2)) + sv.c(72, 82, 1.8, shade(k, .3))],
    beton: k => [100, sv.l('M0 100H100M100 0V100', shade(k, -.12), 2.4) + sv.c(10, 10, 2.4, shade(k, -.2)) + sv.c(90, 90, 2.4, shade(k, -.2))],
    sneeuw: k => [100, sv.l('M8 30q18-10 36 0M54 70q18-10 36 0', shade(k, -.09), 3) + sv.c(70, 24, 2.4, shade(k, -.12)) + sv.c(26, 74, 2.4, shade(k, -.12))],
    ijs: k => [100, sv.l('M10 40L40 10M20 48L46 22M56 92L90 58M70 94L94 70', '#ffffffcc', 3)],
  };

  /* ---------- portretten: een buste in een rondje ---------- */
  const SKIN = ['#fbd9c0', '#f3c5a0', '#d99f73', '#b1764c', '#7d4e33'], RING = ['#e8735f', '#4f9fd8', '#58b07c', '#e6a93c', '#a583dc', '#3fb0ae', '#e07fae', '#8d9a4c', '#8b8fa3'];
  function bust(o) {
    const { r, c, e, p, l } = sv, s = SKIN[o.s], k = o.k, has = x => o.x.includes(x), dk = shade(s, -.16), hd = shade(k, -.25); let b = '', f = '';
    if (o.h === 'lang') b += p('M24 44C22 14 78 14 76 44l4 36c-10 8-50 8-60 0z', k);
    if (o.h === 'krul') b += [[28, 38, 13], [24, 52, 11], [76, 52, 11], [72, 38, 13], [38, 24, 13], [62, 24, 13], [50, 19, 13]].map(q => c(...q, k)).join('') + e(50, 38, 27, 20, k, NS);
    if (o.h === 'staart') b += p('M70 30c20-4 22 24 12 40-8-4-12-20-14-30z', k);
    if (o.h === 'knot') b += c(50, 13, 11, k);
    if (o.h === 'doek') b += p('M22 46C20 10 80 10 78 46l6 40H16z', k);
    if (has('bril') || has('zonnebril')) f += has('zonnebril') ? r(31, 41, 17, 12, 5, INK) + r(52, 41, 17, 12, 5, INK) + l('M47 45h6') : c(40, 46, 7.5, '#ffffff66', 'stroke-width="2.4"') + c(60, 46, 7.5, '#ffffff66', 'stroke-width="2.4"') + l('M47.5 45q2.5-2 5 0');
    const top = { kort: 'M28 42C24 14 76 14 72 42c-3-9-8-13-13-13H41c-5 0-10 4-13 13z', kuif: 'M28 42C22 12 60 6 76 18c4 6 0 16-4 24-2-10-6-13-14-12-12 1-22-3-30 12z', bob: 'M24 58C16 10 84 10 76 58c-6 2-8 0-8-4 0-14-4-22-12-24-8 6-18 6-24 8-1 6 0 12 0 16 0 4-2 6-8 4z', lang: 'M28 46C24 16 76 16 72 46c-4-10-12-16-22-17-10 1-18 7-22 17z', staart: 'M28 44C24 14 76 14 72 44c-4-10-20-10-30-15-6 3-11 7-14 15z', knot: 'M28 43C24 14 76 14 72 43c-6-10-14-14-22-14s-16 4-22 14z', krul: 'M29 42c-4-8 4-16 10-14 4-6 18-6 22 0 6-2 14 6 10 14-6-8-10-8-14-5-6-4-10-4-15 0-4-3-8-1-13 5z', kaal: '' }[o.h];
    const mouth = has('baard') ? '' : l('M44 60q6 5 12 0', shade(s, -.5), 2.4);
    let out = b + p('M10 104c0-22 14-32 40-32s40 10 40 32z', o.t) + p('M41 60h18v14c-4 7-14 7-18 0z', dk) + p('M36 73l14 12 14-12', 'none', `stroke="${shade(o.t, -.3)}"`);
    if (o.h !== 'doek' && o.h !== 'lang' && o.h !== 'bob') out += c(28, 48, 5, s) + c(72, 48, 5, s);
    out += p('M29 42c0-20 42-20 42 0 0 16-8 27-21 27S29 58 29 42z', s);
    if (has('baard')) out += p('M29 46c4 6 8 9 12 9 6-2 12-2 18 0 4 0 8-3 12-9 0 18-8 28-21 28S29 64 29 46z', hd) + l('M45 61q5 3 10 0', '#fff', 2.6);
    out += c(41, 46, 2.5, INK, NS) + c(59, 46, 2.5, INK, NS) + l('M36 39q5-3 9 0M55 39q5-3 9 0', o.h === 'doek' ? INK : hd, 2.4) + l('M50 48q-2 4 1 5', dk, 2.2) + mouth;
    if (has('snor')) out += p('M50 56c-6-4-13-1-15 4 6 2 12 1 15-2 3 3 9 4 15 2-2-5-9-8-15-4z', hd, 'stroke-width="1.6"');
    out += f; if (top) out += p(top, k); if (o.h === 'kaal') out += l('M30 38c2-6 4-9 7-12M70 38c-2-6-4-9-7-12', k, 4);
    if (o.h === 'doek') out += p('M27 48C23 14 77 14 73 48c-3-14-11-20-23-20S30 34 27 48z', k) + p('M29 56c6 18 36 18 42 0 2 14-6 24-21 24S27 70 29 56z', k);
    if (has('pet')) out += p('M27 34C25 8 75 8 73 34z', '#3f6fa8') + p('M52 34c12-4 28-2 32 5-10 1-24 0-32-5z', '#2f5684');
    if (has('kapitein')) out += p('M26 28c0-18 48-18 48 0l-4 6H30z', '#fff') + p('M29 32c12-4 30-4 42 0v6c-14-4-28-4-42 0z', '#23304f') + c(50, 24, 4, '#e8bd4e');
    if (has('koksmuts')) out += p('M30 34V24c-12-4-6-20 6-16 4-8 24-8 28 0 12-4 18 12 6 16v10z', '#fff') + l('M31 30h38', '#c9c9cf', 2);
    if (has('muts')) out += p('M27 36C25 8 75 8 73 36z', '#c4515c') + r(25, 30, 50, 10, 5, '#e58a7a') + c(50, 11, 6, '#fff');
    if (has('strohoed')) out += p('M34 30c0-22 32-22 32 0z', '#eccb7c') + e(50, 31, 34, 7, '#e2bb62') + l('M34 27q16 5 32 0', '#b5484f', 4);
    if (has('hogehoed')) out += r(33, 2, 34, 28, 3, '#33303e') + r(33, 21, 34, 6, 0, '#b5484f') + e(50, 31, 28, 5, '#33303e');
    if (has('oorbel')) out += c(27, 57, 3, '#f0c65f', 'stroke-width="1.4"') + c(73, 57, 3, '#f0c65f', 'stroke-width="1.4"');
    if (has('bloem')) out += [0, 72, 144, 216, 288].map(a => `<ellipse cx="70" cy="22" rx="4" ry="6" fill="#fff" transform="rotate(${a} 70 28)" stroke-width="1.4"/>`).join('') + c(70, 28, 3, '#f0c65f', NS);
    if (has('strik')) out += p('M50 82l-12-6v13zM50 82l12-6v13z', '#d6543f') + c(50, 82, 3, '#a63d49');
    return out;
  }
  const STR = `stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;
  let artId = 0;
  // face: het rondje met ring; dood: grijs met krijtstreep
  function face(o, i, { v = false } = {}) {
    const id = 'pdc' + (++artId), ring = v ? RING[8] : RING[i];
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="${id}"><circle cx="50" cy="50" r="46"/></clipPath></defs><circle cx="50" cy="50" r="46" fill="${shade(ring, .62)}"/><g clip-path="url(#${id})" ${STR}><g transform="translate(5 10) scale(.9)">${bust(o)}</g></g><circle cx="50" cy="50" r="46" fill="none" stroke="${ring}" stroke-width="7"${v ? ' stroke-dasharray="13 7"' : ''}/></svg>`;
  }

  /* ---------- de hele plattegrond als één svg ---------- */
  function boardSvg(P) {
    const n = P.n, W = n * 100, { r, l } = sv, at = (y, x) => y < 0 || x < 0 || y >= n || x >= n ? -1 : P.rooms[y * n + x], uid = 'pdf' + (++artId); let defs = '', fl = '', thin = '', wall = '', lab = '', ob = '';
    P.rn.forEach((_, i) => { const q = roomOf(P, i), [sz, body] = FLOOR[q.f](q.c); defs += `<pattern id="${uid}-${i}" width="${sz}" height="${sz}" patternUnits="userSpaceOnUse"><rect width="${sz}" height="${sz}" fill="${q.c}"/>${body}</pattern>`; });
    P.rn.forEach((_, i) => { let d = ''; for (let c = 0; c < n * n; c++) if (P.rooms[c] === i) d += `M${c % n * 100} ${Math.floor(c / n) * 100}h100v100h-100z`; fl += `<path d="${d}" fill="url(#${uid}-${i})"/>`; });
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const a = at(y, x); if (x < n - 1) { if (at(y, x + 1) === a) thin += `M${x * 100 + 100} ${y * 100}v100`; else wall += `M${x * 100 + 100} ${y * 100}v100`; } if (y < n - 1) { if (at(y + 1, x) === a) thin += `M${x * 100} ${y * 100 + 100}h100`; else wall += `M${x * 100} ${y * 100 + 100}h100`; }
    }
    for (const o of P.objs) { const c = o.c[0]; ob += `<g transform="translate(${c % n * 100 + 6 * o.c.length} ${Math.floor(c / n) * 100 + 8}) scale(.88)">${ART[o.t]}</g>`; }
    // naam op de langste bovenmuur van de ruimte
    const fs = n > 7 ? 25 : 23, aboveLabel = new Set(), belowLabel = new Set();
    P.rn.forEach((_, i) => {
      let best = null; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (at(y, x) === i && at(y - 1, x) !== i && !(at(y, x - 1) === i && at(y - 1, x - 1) !== i)) { let w = 1; while (at(y, x + w) === i && at(y - 1, x + w) !== i) w++; if (!best || w > best.w) best = { x, y, w }; }
      const t = roomOf(P, i).n, w = t.length * fs * .6 + 24, cx = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, best.x * 100 + best.w * 50)), y = best.y * 100;
      // Het bordje ligt óp de muur. Houd in beide rijen de hele breedte vrij, ook bij een gedeeltelijke overlap.
      for (let x = 0; x < n; x++) {
        if (x * 100 + 100 < cx - w / 2 - 2 || x * 100 > cx + w / 2 + 2) continue;
        if (best.y) aboveLabel.add((best.y - 1) * n + x);
        belowLabel.add(best.y * n + x);
      }
      lab += `<g><rect x="${(cx - w / 2).toFixed(1)}" y="${y - fs / 2 - 5}" width="${w.toFixed(1)}" height="${fs + 10}" rx="${fs / 2 + 5}" fill="#fffdf7" stroke="${INK}" stroke-width="3"/><text x="${cx.toFixed(1)}" y="${y + fs * .35}" text-anchor="middle" font-size="${fs}" font-weight="700" fill="${INK}">${t}</text></g>`;
    });
    return { aboveLabel, belowLabel, base: `<svg viewBox="0 0 ${W} ${W}" aria-hidden="true"><defs>${defs}</defs>${fl}<path d="${thin}" stroke="${INK}" stroke-opacity=".3" stroke-width="2.5" fill="none"/><g ${STR}>${ob}</g><path d="${wall}" stroke="${INK}" stroke-width="9" stroke-linecap="square" fill="none"/></svg>`,
      labels: `<svg viewBox="0 0 ${W} ${W}" aria-hidden="true">${lab}</svg>` };
  }
