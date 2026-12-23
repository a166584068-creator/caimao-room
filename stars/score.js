// 一枚星谱只带两小节旋律、调性、速度和收尾方式。
globalThis.StarScore = (() => {
  "use strict";
  const keys = [60, 62, 65, 63, 58], tempos = [92, 78, 118];
  const starts = [[0], [0, 2], [0, 1, 2.5], [0, 1, 1.5, 2.5],
    [0, .5, 1.5, 2, 3], [0, .5, 1, 1.5, 2.5, 3], [0, .5, 1, 1.5, 2, 2.5, 3]];
  const sum = chars => chars.reduce((total, ch) => total + ch.codePointAt(0), 0);

  function melody(phrase, bar) {
    const chars = phrase.match(/[\p{L}\p{N}]/gu);
    const n = Math.min(chars.length, 7);
    let step, last;
    return Array.from({length: n}, (_, i) => {
      const chunk = chars.slice(i * chars.length / n, (i + 1) * chars.length / n);
      const pitch = sum(chunk);
      if (!i) step = 2 + pitch % 3;
      else if (chunk.length !== 1 || chunk[0] !== last) {
        step += [-2, -1, 1, 2, 1][pitch % 5];
        if (step < 0) step = 2;
        if (step > 5) step = 3;
      }
      last = chunk.length === 1 ? chunk[0] : null;
      if (n > 1 && i === n - 1) {
        if (/[?？]/.test(phrase)) return 5;
        if (bar) return step <= 2 ? 2 : 4;
      }
      return step;
    });
  }

  function compose(text) {
    if (typeof text !== "string") return "";
    text = text.replace(/_/g, " ");
    const parts = text.match(/[\p{L}\p{N}]+[^\p{L}\p{N}]*/gu);
    if (!parts) return "";
    const chars = text.match(/[\p{L}\p{N}]/gu);
    let phrases;
    if (parts.length === 1) {
      const half = Math.ceil(chars.length / 2);
      phrases = [chars.slice(0, half).join(""), [...parts[0]].slice(chars.length === 1 ? 0 : half).join("")];
    } else {
      // 在最靠近中间的停顿换气，两个位置一样近时取前一个。
      const half = [...text].length / 2;
      let split = 1, count = 0, best = Infinity;
      for (let i = 1; i < parts.length; ++i) {
        count += [...parts[i - 1]].length;
        if (Math.abs(count - half) < best) {
          best = Math.abs(count - half);
          split = i;
        }
      }
      phrases = [parts.slice(0, split).join(""), parts.slice(split).join("")];
    }
    const tempo = /[！!]/.test(text) ? 2 : /…|\.\.\./.test(text) ? 1 : 0;
    const open = /(?:[？?…]|\.\.\.)[ ”’」』"]*$/.test(text);
    return encode(sum(chars) % keys.length, tempo, open, phrases.map(melody));
  }

  function encode(key, tempo, open, bars) {
    const bytes = [0x40 | (key << 3) | (tempo << 1) | Number(open)];
    for (const bar of bars) {
      let word = bar.length << 21;
      bar.forEach((degree, i) => { word |= degree << (18 - i * 3); });
      bytes.push(word >> 16, word >> 8 & 255, word & 255);
    }
    let crc = 0;
    for (const byte of bytes) {
      crc ^= byte;
      for (let bit = 0; bit < 8; ++bit) crc = ((crc << 1) ^ (crc & 128 ? 7 : 0)) & 255;
    }
    return "S" + btoa(String.fromCharCode(...bytes, crc)).slice(0, 11).replace(/\+/g, "-").replace(/\//g, "_");
  }

  function decode(code) {
    if (typeof code !== "string" || !/^S[A-Za-z0-9_-]{11}$/.test(code)) return null;
    const raw = atob(code.slice(1).replace(/-/g, "+").replace(/_/g, "/") + "=");
    const bytes = Array.from(raw, ch => ch.charCodeAt(0));
    const key = bytes[0] >> 3 & 7, tempo = bytes[0] >> 1 & 3, open = bytes[0] & 1;
    if (bytes[0] >> 6 !== 1 || key >= keys.length || tempo >= tempos.length) return null;
    const bars = [];
    for (const pos of [1, 4]) {
      const word = bytes[pos] << 16 | bytes[pos + 1] << 8 | bytes[pos + 2];
      const bar = Array.from({length: word >> 21}, (_, i) => word >> (18 - i * 3) & 7);
      if (!bar.length || bar.some(step => step > 5)) return null;
      bars.push(bar);
    }
    if (encode(key, tempo, open, bars) !== code) return null;
    return arrange(keys[key], tempos[tempo], open, bars);
  }

  function arrange(key, bpm, open, bars) {
    const chords = [[5, 9, 12, 16, 19], [4, 7, 12, 14, 19], [2, 5, 9, 12, 16],
      [7, 11, 14, 17, 21], open ? [7, 9, 12, 14, 17] : [0, 4, 7, 12, 14]];
    const bass = chords.map((chord, i) => [[0, 4, 8, 10, 12][i], chord.map(p => key + p)]);
    const tune = [], bounce = bpm === 118;
    bars.forEach((bar, j) => {
      const beats = starts[bar.length - 1];
      bar.forEach((step, i) => {
        const t = beats[i], next = beats[i + 1] ?? (j ? 3.8 : 3.45);
        const d = Math.min(2.4, (next - t) * (bounce ? .74 : 1.06)), v = t % 1 ? .86 : 1;
        tune.push([4 * j + t, key + [4, 7, 9, 12, 14, 16][step], d, v]);
        if (!j) {
          const answer = t < 2 ? [5, 9, 12, 14, 16, 21] : [7, 9, 11, 14, 16, 19];
          tune.push([8 + t, key + answer[step], d, v * .95]);
        }
      });
    });
    const end = open ? [[0, 9], [.5, 12], [1.5, 14]] :
      bounce ? [[0, 16], [.5, 14], [1.5, 7], [2, 12]] : [[0, 14], [1, 7], [1.5, 12]];
    end.forEach(([t, p], i) => {
      const last = i === end.length - 1;
      tune.push([12 + t, key + p, last ? 2.1 : .72, last ? 1 : .8]);
    });
    return {bpm, key, tune: tune.sort((a, b) => a[0] - b[0]), bass};
  }

  return {compose, decode};
})();
