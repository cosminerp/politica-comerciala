export function buildZipArchive(e) {
  let t = new TextEncoder(),
    n = [],
    r = [],
    i = 0,
    a = (e) => {
      let t = 4294967295;
      for (let n of e) {
        t ^= n;
        for (let e = 0; e < 8; e++) t = (t >>> 1) ^ (t & 1 ? 3988292384 : 0);
      }
      return (t ^ 4294967295) >>> 0;
    };
  for (let o of e) {
    let e = t.encode(o.name),
      s = a(o.bytes),
      c = new Uint8Array(30 + e.length),
      l = new DataView(c.buffer);
    (l.setUint32(0, 67324752, true),
      l.setUint16(4, 20, true),
      l.setUint16(6, 2048, true),
      l.setUint16(12, 33, true),
      l.setUint32(14, s, true),
      l.setUint32(18, o.bytes.length, true),
      l.setUint32(22, o.bytes.length, true),
      l.setUint16(26, e.length, true),
      c.set(e, 30),
      n.push(c, o.bytes));
    let u = new Uint8Array(46 + e.length),
      d = new DataView(u.buffer);
    (d.setUint32(0, 33639248, true),
      d.setUint16(4, 20, true),
      d.setUint16(6, 20, true),
      d.setUint16(8, 2048, true),
      d.setUint16(14, 33, true),
      d.setUint32(16, s, true),
      d.setUint32(20, o.bytes.length, true),
      d.setUint32(24, o.bytes.length, true),
      d.setUint16(28, e.length, true),
      d.setUint32(42, i, true),
      u.set(e, 46),
      r.push(u),
      (i += c.length + o.bytes.length));
  }
  let o = r.reduce((e, t) => e + t.length, 0),
    s = new Uint8Array(22),
    c = new DataView(s.buffer);
  (c.setUint32(0, 101010256, true),
    c.setUint16(8, e.length, true),
    c.setUint16(10, e.length, true),
    c.setUint32(12, o, true),
    c.setUint32(16, i, true));
  let l = new Uint8Array(i + o + s.length),
    u = 0;
  for (let e of [...n, ...r, s]) (l.set(e, u), (u += e.length));
  return l;
}
