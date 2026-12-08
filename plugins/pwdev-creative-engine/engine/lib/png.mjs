// PNG inspection without dependencies: signature, IHDR (size, color type) and chunk CRCs.
import { readFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let c = 0xffffffff;
  for (const byte of buffer) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export class PngError extends Error {}

export function inspectPng(path) {
  const data = readFileSync(path);
  if (data.length < 33 || !data.subarray(0, 8).equals(SIGNATURE)) throw new PngError('não é um arquivo PNG');
  let offset = 8;
  let header = null;
  let sawEnd = false;
  while (offset + 12 <= data.length) {
    const length = data.readUInt32BE(offset);
    const type = data.toString('latin1', offset + 4, offset + 8);
    const end = offset + 12 + length;
    if (end > data.length) throw new PngError(`bloco ${type} truncado`);
    const crc = data.readUInt32BE(offset + 8 + length);
    if (crc32(data.subarray(offset + 4, offset + 8 + length)) !== crc) throw new PngError(`CRC inválido no bloco ${type}`);
    if (type === 'IHDR') {
      header = {
        width: data.readUInt32BE(offset + 8),
        height: data.readUInt32BE(offset + 12),
        bitDepth: data[offset + 16],
        colorType: data[offset + 17],
      };
    }
    if (type === 'IEND') { sawEnd = true; break; }
    offset = end;
  }
  if (!header) throw new PngError('PNG sem cabeçalho IHDR');
  if (!sawEnd) throw new PngError('PNG sem bloco IEND (arquivo incompleto)');
  return { ...header, hasAlpha: header.colorType === 4 || header.colorType === 6, bytes: data.length };
}

function chunk(type, body) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(body.length, 0);
  head.write(type, 4, 'latin1');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), body])), 0);
  return Buffer.concat([head, body, crc]);
}

// Solid-color RGBA PNG. Used by tests and by the fake Codex; not by generation itself.
export function solidPng(width, height, rgba = [32, 64, 128, 255]) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const row = Buffer.alloc(1 + width * 4);
  for (let x = 0; x < width; x++) row.set(rgba, 1 + x * 4);
  const raw = Buffer.concat(Array.from({ length: height }, () => row));
  return Buffer.concat([SIGNATURE, chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
