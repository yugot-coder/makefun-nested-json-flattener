// Fastest Nested JSON Flattener to Dotted CSV.
// One JSON.parse, then a walk that resolves each key path through a trie:
// the full dotted column name is built and hashed only once per distinct
// path, later rows reuse the column index found by short-key lookups.
// Cells are stored already CSV-quoted in flat [columnIndex, cell] rows;
// emission is dense (scan columns) or sparse (sort the row's positions
// and fill comma gaps) depending on how full the table is.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const file = readdirSync(inDir)[0];
const data = JSON.parse(readFileSync(inDir + '/' + file, 'utf8'));

// Quote a field exactly when it holds a comma, quote, LF or CR.
function quote(s) {
  if (s.indexOf('"') >= 0) return '"' + s.replace(/"/g, '""') + '"';
  return /[,\n\r]/.test(s) ? '"' + s + '"' : s;
}
// An array cell is its compact JSON text, quoted the same way.
function quoteArray(s) {
  if (s.indexOf('"') >= 0) return '"' + s.replace(/"/g, '""') + '"';
  return s.indexOf(',') >= 0 ? '"' + s + '"' : s;
}

const colIndex = Object.create(null); // dotted name -> column index
const cols = []; // column names in first-seen order
const rows = new Array(data.length);
let cells = 0;

// Trie node: children by raw key, full dotted name, leaf column index.
const root = { c: Object.create(null), name: '', idx: -1 };

function walk(obj, node, row) {
  const children = node.c;
  for (const k in obj) {
    let child = children[k];
    if (child === undefined) {
      child = {
        c: Object.create(null),
        name: node.name ? node.name + '.' + k : k,
        idx: -1,
      };
      children[k] = child;
    }
    const v = obj[k];
    let cell;
    if (typeof v === 'string') cell = quote(v);
    else if (v === null) cell = '';
    else if (typeof v !== 'object') cell = '' + v; // number, true, false
    else if (Array.isArray(v)) cell = quoteArray(JSON.stringify(v));
    else {
      walk(v, child, row); // nested plain object: flatten, no cell
      continue;
    }
    let idx = child.idx;
    if (idx < 0) {
      idx = colIndex[child.name];
      if (idx === undefined) {
        idx = cols.length;
        colIndex[child.name] = idx;
        cols.push(child.name);
      }
      child.idx = idx;
    }
    row.push(idx, cell);
    cells++;
  }
}

for (let i = 0; i < data.length; i++) {
  const row = [];
  rows[i] = row;
  walk(data[i], root, row);
}

// Header order is JavaScript's default string sort (UTF-16 code units).
const names = cols.slice().sort();
const n = names.length;
const remap = new Int32Array(n); // first-seen index -> sorted position
for (let i = 0; i < n; i++) remap[colIndex[names[i]]] = i;

const parts = new Array(rows.length + 1);
parts[0] = names.map(quote).join(',') + '\n';
const tmp = new Array(n);

if (n * rows.length <= cells * 6) {
  // Dense table: place each row's cells, then scan every column.
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let i = 0; i < row.length; i += 2) tmp[remap[row[i]]] = row[i + 1];
    let s = '';
    for (let i = 0; i < n; i++) {
      if (i) s += ',';
      const c = tmp[i];
      if (c !== undefined) {
        s += c;
        tmp[i] = undefined;
      }
    }
    parts[r + 1] = s + '\n';
  }
} else {
  // Sparse table: sort each row's positions, fill gaps with comma runs.
  const commas = [''];
  let buf = new Int32Array(256);
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    const m = row.length >> 1;
    if (m > buf.length) buf = new Int32Array(m * 2);
    const pos = buf.subarray(0, m);
    for (let i = 0, j = 0; i < row.length; i += 2, j++) {
      const p = remap[row[i]];
      pos[j] = p;
      tmp[p] = row[i + 1];
    }
    pos.sort();
    let s = '';
    let prev = -1;
    for (let i = 0; i < m; i++) {
      const p = pos[i];
      const gap = i ? p - prev : p;
      s += (commas[gap] ??= ','.repeat(gap)) + tmp[p];
      prev = p;
    }
    const tail = prev < 0 ? Math.max(n - 1, 0) : n - 1 - prev;
    parts[r + 1] = s + (commas[tail] ??= ','.repeat(tail)) + '\n';
  }
}

writeFileSync(outDir + '/' + file.slice(0, -3) + '.out', parts.join(''));
