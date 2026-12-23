/* Minimal zero-dependency QR Code SVG generator (Byte mode, ECC level M, versions 1-10) */
(function (global) {
  "use strict";

  // Version table for ECC Level M: [totalCodewords, ecPerBlock, numBlocksGroup1, dataPerBlock1, numBlocksGroup2, dataPerBlock2]
  const VERSION_M = {
    1:  [26,  10, 1, 16, 0, 0],
    2:  [44,  16, 1, 28, 0, 0],
    3:  [70,  26, 1, 44, 0, 0],
    4:  [100, 18, 2, 32, 0, 0],
    5:  [134, 24, 2, 43, 0, 0],
    6:  [172, 16, 4, 27, 0, 0],
    7:  [196, 18, 4, 31, 0, 0],
    8:  [242, 22, 2, 38, 2, 39],
    9:  [292, 22, 3, 36, 2, 37],
    10: [346, 26, 4, 43, 1, 44]
  };

  const ALIGN_POS = {
    1: [],
    2: [6, 18],
    3: [6, 22],
    4: [6, 26],
    5: [6, 30],
    6: [6, 34],
    7: [6, 22, 38],
    8: [6, 24, 42],
    9: [6, 26, 46],
    10: [6, 28, 50]
  };

  // GF(256) tables with primitive polynomial 0x11d
  const EXP = new Array(512);
  const LOG = new Array(256).fill(0);
  (function initGF() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  })();

  function gfMul(a, b) {
    return a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]];
  }

  function polyMul(p, q) {
    const res = new Array(p.length + q.length - 1).fill(0);
    for (let i = 0; i < p.length; i++) {
      for (let j = 0; j < q.length; j++) {
        res[i + j] ^= gfMul(p[i], q[j]);
      }
    }
    return res;
  }

  function rsGeneratorPoly(degree) {
    let g = [1];
    for (let i = 0; i < degree; i++) {
      g = polyMul(g, [1, EXP[i]]);
    }
    return g;
  }

  function rsEncode(data, ecLen) {
    const gen = rsGeneratorPoly(ecLen);
    const msg = data.concat(new Array(ecLen).fill(0));
    for (let i = 0; i < data.length; i++) {
      const coef = msg[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) {
          msg[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return msg.slice(data.length);
  }

  function utf8Bytes(str) {
    if (typeof TextEncoder !== "undefined") {
      return Array.from(new TextEncoder().encode(str));
    }
    const bytes = [];
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      if (c < 0x80) bytes.push(c);
      else if (c < 0x800) bytes.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    return bytes;
  }

  function chooseVersion(byteLen) {
    for (let v = 1; v <= 10; v++) {
      const [, , g1, d1, g2, d2] = VERSION_M[v];
      const dataCap = g1 * d1 + g2 * d2;
      const countBits = v <= 9 ? 8 : 16;
      const totalBitsNeeded = 4 + countBits + byteLen * 8;
      if (Math.ceil(totalBitsNeeded / 8) <= dataCap) return v;
    }
    throw new Error("URL troppo lungo per il QR (max 213 byte).");
  }

  function buildDataCodewords(bytes, version) {
    const [, , g1, d1, g2, d2] = VERSION_M[version];
    const dataCap = g1 * d1 + g2 * d2;
    const countBits = version <= 9 ? 8 : 16;
    const bits = [];

    function pushBits(val, len) {
      for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    }

    pushBits(0b0100, 4); // Byte mode
    pushBits(bytes.length, countBits);
    for (const b of bytes) pushBits(b, 8);

    const maxBits = dataCap * 8;
    const termLen = Math.min(4, maxBits - bits.length);
    pushBits(0, termLen);
    while (bits.length % 8 !== 0) bits.push(0);

    const codewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      let byte = 0;
      for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
      codewords.push(byte);
    }

    const pads = [0xec, 0x11];
    let pIdx = 0;
    while (codewords.length < dataCap) {
      codewords.push(pads[pIdx % 2]);
      pIdx++;
    }
    return codewords;
  }

  function interleave(dataCodewords, version) {
    const [, ecPerBlock, g1, d1, g2, d2] = VERSION_M[version];
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;

    for (let i = 0; i < g1; i++) {
      const blk = dataCodewords.slice(offset, offset + d1);
      offset += d1;
      dataBlocks.push(blk);
      ecBlocks.push(rsEncode(blk, ecPerBlock));
    }
    for (let i = 0; i < g2; i++) {
      const blk = dataCodewords.slice(offset, offset + d2);
      offset += d2;
      dataBlocks.push(blk);
      ecBlocks.push(rsEncode(blk, ecPerBlock));
    }

    const result = [];
    const maxData = Math.max(d1, d2);
    for (let i = 0; i < maxData; i++) {
      for (const blk of dataBlocks) {
        if (i < blk.length) result.push(blk[i]);
      }
    }
    for (let i = 0; i < ecPerBlock; i++) {
      for (const blk of ecBlocks) result.push(blk[i]);
    }
    return result;
  }

  function bchFormatInfo(mask) {
    // ECC level M = 00
    const data = (0b00 << 3) | mask;
    let d = data << 10;
    const poly = 0x537;
    for (let i = 14; i >= 10; i--) {
      if ((d >>> i) & 1) d ^= poly << (i - 10);
    }
    return ((data << 10) | d) ^ 0x5412;
  }

  function bchVersionInfo(version) {
    let d = version << 12;
    const poly = 0x1f25;
    for (let i = 17; i >= 12; i--) {
      if ((d >>> i) & 1) d ^= poly << (i - 12);
    }
    return (version << 12) | d;
  }

  function createMatrix(version) {
    const size = version * 4 + 17;
    const mod = Array.from({ length: size }, () => new Array(size).fill(false));
    const isFunc = Array.from({ length: size }, () => new Array(size).fill(false));

    function setMod(r, c, val, fn) {
      if (r < 0 || c < 0 || r >= size || c >= size) return;
      mod[r][c] = Boolean(val);
      if (fn) isFunc[r][c] = true;
    }

    function placeFinder(row, col) {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
          const border = r === 0 || r === 6 || c === 0 || c === 6;
          const center = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          setMod(row + r, col + c, inOuter && (border || center), true);
        }
      }
    }

    placeFinder(0, 0);
    placeFinder(0, size - 7);
    placeFinder(size - 7, 0);

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      setMod(6, i, i % 2 === 0, true);
      setMod(i, 6, i % 2 === 0, true);
    }

    // Alignment patterns
    const pos = ALIGN_POS[version];
    for (const r of pos) {
      for (const c of pos) {
        if ((r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6)) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
            setMod(r + dr, c + dc, dark, true);
          }
        }
      }
    }

    // Dark module
    setMod(size - 8, 8, true, true);

    // Reserve format info
    for (let i = 0; i < 9; i++) {
      if (i !== 6) {
        isFunc[8][i] = true;
        isFunc[i][8] = true;
      }
    }
    for (let i = 0; i < 8; i++) {
      isFunc[8][size - 1 - i] = true;
      isFunc[size - 1 - i][8] = true;
    }

    // Reserve & place version info (v >= 7)
    if (version >= 7) {
      const vInfo = bchVersionInfo(version);
      for (let i = 0; i < 18; i++) {
        const bit = ((vInfo >>> i) & 1) === 1;
        const a = Math.floor(i / 3);
        const b = i % 3;
        setMod(a, size - 11 + b, bit, true);
        setMod(size - 11 + b, a, bit, true);
      }
    }

    return { size, mod, isFunc };
  }

  function placeData(matrix, codewords) {
    const { size, mod, isFunc } = matrix;
    let bitIdx = 0;
    const totalBits = codewords.length * 8;
    let dir = -1;

    for (let col = size - 1; col >= 1; col -= 2) {
      if (col === 6) col--;
      for (let i = 0; i < size; i++) {
        const row = dir === -1 ? size - 1 - i : i;
        for (let dc = 0; dc < 2; dc++) {
          const c = col - dc;
          if (!isFunc[row][c]) {
            let bit = false;
            if (bitIdx < totalBits) {
              const byte = codewords[bitIdx >>> 3];
              bit = ((byte >>> (7 - (bitIdx & 7))) & 1) === 1;
            }
            mod[row][c] = bit;
            bitIdx++;
          }
        }
      }
      dir = -dir;
    }
  }

  function maskFn(mask, r, c) {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return false;
    }
  }

  function applyFormat(mod, size, mask) {
    const f = bchFormatInfo(mask);
    for (let i = 0; i < 6; i++) mod[8][i] = ((f >>> (14 - i)) & 1) === 1;
    mod[8][7] = ((f >>> 8) & 1) === 1;
    mod[8][8] = ((f >>> 7) & 1) === 1;
    mod[7][8] = ((f >>> 6) & 1) === 1;
    for (let i = 0; i < 6; i++) mod[5 - i][8] = ((f >>> (5 - i)) & 1) === 1;

    for (let i = 0; i < 8; i++) mod[8][size - 1 - i] = ((f >>> (i)) & 1) === 1;
    for (let i = 0; i < 7; i++) mod[size - 1 - i][8] = ((f >>> (14 - i)) & 1) === 1;
  }

  function penaltyScore(mod, size) {
    let score = 0;
    // Rule 1: 5+ consecutive same-color modules
    for (let r = 0; r < size; r++) {
      let run = 1;
      for (let c = 1; c < size; c++) {
        if (mod[r][c] === mod[r][c - 1]) {
          run++;
          if (run === 5) score += 3;
          else if (run > 5) score += 1;
        } else run = 1;
      }
    }
    for (let c = 0; c < size; c++) {
      let run = 1;
      for (let r = 1; r < size; r++) {
        if (mod[r][c] === mod[r - 1][c]) {
          run++;
          if (run === 5) score += 3;
          else if (run > 5) score += 1;
        } else run = 1;
      }
    }
    // Rule 2: 2x2 blocks
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const v = mod[r][c];
        if (mod[r][c + 1] === v && mod[r + 1][c] === v && mod[r + 1][c + 1] === v) {
          score += 3;
        }
      }
    }
    // Rule 4: dark ratio
    let dark = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) if (mod[r][c]) dark++;
    }
    const pct = (dark * 100) / (size * size);
    score += Math.floor(Math.abs(pct - 50) / 5) * 10;
    return score;
  }

  function generateMatrix(text) {
    const bytes = utf8Bytes(String(text));
    const version = chooseVersion(bytes.length);
    const dataCw = buildDataCodewords(bytes, version);
    const finalCw = interleave(dataCw, version);

    let bestMod = null;
    let bestScore = Infinity;

    for (let mask = 0; mask < 8; mask++) {
      const matrix = createMatrix(version);
      placeData(matrix, finalCw);
      for (let r = 0; r < matrix.size; r++) {
        for (let c = 0; c < matrix.size; c++) {
          if (!matrix.isFunc[r][c] && maskFn(mask, r, c)) {
            matrix.mod[r][c] = !matrix.mod[r][c];
          }
        }
      }
      applyFormat(matrix.mod, matrix.size, mask);
      const s = penaltyScore(matrix.mod, matrix.size);
      if (s < bestScore) {
        bestScore = s;
        bestMod = matrix.mod;
      }
    }

    return { version, size: bestMod.length, modules: bestMod };
  }

  function toSVG(text, opts) {
    const quiet = (opts && opts.quiet) != null ? opts.quiet : 4;
    const { size, modules } = generateMatrix(text);
    const total = size + quiet * 2;
    const parts = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (modules[r][c]) {
          parts.push("M" + (c + quiet) + "," + (r + quiet) + "h1v1h-1z");
        }
      }
    }
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' +
      total + " " + total +
      '" shape-rendering="crispEdges" role="img" aria-label="Codice QR">' +
      '<rect width="' + total + '" height="' + total + '" fill="#ffffff"/>' +
      '<path d="' + parts.join("") + '" fill="#1f1e1c"/>' +
      "</svg>"
    );
  }

  global.EnomotoQR = { generateMatrix, toSVG };
})(typeof window !== "undefined" ? window : globalThis);
