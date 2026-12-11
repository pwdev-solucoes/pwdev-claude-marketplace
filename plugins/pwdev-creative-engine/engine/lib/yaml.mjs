// Strict YAML subset used by the plugin's own files (.pwdev/creative.yaml, profiles, registry).
// Supported: nested maps and lists by indentation, "- key: value" items, inline lists [a, b],
// quoted and plain scalars, numbers, booleans, null, and # comments.
// Not supported (rejected with the line number): anchors, aliases, tags, multi-line strings,
// inline maps and tabs. Keeping the subset small keeps the engine free of dependencies.

export class YamlError extends Error {
  constructor(message, line) {
    super(line ? `linha ${line}: ${message}` : message);
    this.line = line;
  }
}

const KEY_LINE = /^("(?:[^"\\]|\\.)*"|'(?:[^']|'')*'|[^\s"'#\-\[\]{}][^:#]*?|-[^\s:#][^:#]*?)\s*:(?:\s+(.*))?$/;

function stripComment(text) {
  let quote = null;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (c === quote) {
        if (quote === "'" && text[i + 1] === "'") { i++; continue; }
        quote = null;
      } else if (c === '\\' && quote === '"') {
        i++;
      }
      continue;
    }
    if (c === '"' || c === "'") quote = c;
    else if (c === '#' && (i === 0 || /\s/.test(text[i - 1]))) return text.slice(0, i).trimEnd();
  }
  return text.trimEnd();
}

function tokenize(source) {
  const lines = [];
  source.replace(/\r\n?/g, '\n').split('\n').forEach((raw, index) => {
    const lineNo = index + 1;
    if (/^\s*\t/.test(raw)) throw new YamlError('tabulação na indentação não é aceita', lineNo);
    const text = stripComment(raw);
    if (!text.trim()) return;
    if (/^---\s*$/.test(text) && lines.length === 0) return;
    const indent = text.length - text.trimStart().length;
    lines.push({ indent, text: text.trim(), lineNo });
  });
  return lines;
}

function unquote(token, lineNo) {
  if (token.startsWith('"')) {
    if (!token.endsWith('"') || token.length < 2) throw new YamlError('aspas duplas sem fechamento', lineNo);
    return token.slice(1, -1).replace(/\\(["\\nt])/g, (_, ch) => ({ n: '\n', t: '\t' }[ch] ?? ch));
  }
  if (!token.endsWith("'") || token.length < 2) throw new YamlError('aspas simples sem fechamento', lineNo);
  return token.slice(1, -1).replace(/''/g, "'");
}

function splitInline(body, lineNo) {
  const parts = [];
  let current = '';
  let quote = null;
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (quote) {
      current += c;
      if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'") { quote = c; current += c; continue; }
    if (c === '[' || c === '{') throw new YamlError('lista ou mapa aninhado em linha não é aceito', lineNo);
    if (c === ',') { parts.push(current.trim()); current = ''; continue; }
    current += c;
  }
  if (quote) throw new YamlError('aspas sem fechamento na lista', lineNo);
  if (current.trim()) parts.push(current.trim());
  return parts;
}

export function parseScalar(token, lineNo) {
  const text = token.trim();
  if (text === '' || text === '~' || text === 'null') return null;
  if (text === 'true') return true;
  if (text === 'false') return false;
  if (/^[&*!|>]/.test(text)) throw new YamlError(`recurso de YAML não aceito: ${text[0]}`, lineNo);
  if (text.startsWith('{')) throw new YamlError('mapa em linha não é aceito; use um bloco indentado', lineNo);
  if (text.startsWith('[')) {
    if (!text.endsWith(']')) throw new YamlError('lista em linha sem fechamento', lineNo);
    return splitInline(text.slice(1, -1), lineNo).map((part) => parseScalar(part, lineNo));
  }
  if (text.startsWith('"') || text.startsWith("'")) return unquote(text, lineNo);
  if (/^-?\d+$/.test(text)) return Number.parseInt(text, 10);
  if (/^-?\d+\.\d+$/.test(text)) return Number.parseFloat(text);
  return text;
}

function isListItem(line) {
  return line.text === '-' || line.text.startsWith('- ');
}

function parseKey(raw, lineNo) {
  const key = raw.trim();
  return key.startsWith('"') || key.startsWith("'") ? unquote(key, lineNo) : key;
}

function parseBlock(lines, i, indent) {
  return isListItem(lines[i]) ? parseList(lines, i, indent) : parseMap(lines, i, indent);
}

function childValue(lines, i, parentIndent, lineNo) {
  const next = lines[i + 1];
  if (next && (next.indent > parentIndent || (next.indent === parentIndent && isListItem(next) && !isListItem(lines[i])))) {
    return parseBlock(lines, i + 1, next.indent);
  }
  return [null, i + 1];
}

function parseMap(lines, i, indent) {
  const result = {};
  while (i < lines.length) {
    const line = lines[i];
    if (line.indent < indent) break;
    if (line.indent > indent) throw new YamlError('indentação inesperada', line.lineNo);
    if (isListItem(line)) break;
    const match = KEY_LINE.exec(line.text);
    if (!match) throw new YamlError(`esperado "chave: valor", veio "${line.text}"`, line.lineNo);
    const key = parseKey(match[1], line.lineNo);
    if (Object.hasOwn(result, key)) throw new YamlError(`chave repetida: ${key}`, line.lineNo);
    const rest = match[2];
    if (rest === undefined || rest === '') {
      const [value, next] = childValue(lines, i, indent, line.lineNo);
      result[key] = value;
      i = next;
    } else {
      result[key] = parseScalar(rest, line.lineNo);
      i += 1;
    }
  }
  return [result, i];
}

function parseList(lines, i, indent) {
  const result = [];
  while (i < lines.length) {
    const line = lines[i];
    if (line.indent < indent) break;
    if (line.indent > indent) throw new YamlError('indentação inesperada', line.lineNo);
    if (!isListItem(line)) break;
    const content = line.text === '-' ? '' : line.text.slice(2).trim();
    if (content === '') {
      const next = lines[i + 1];
      if (next && next.indent > indent) {
        const [value, after] = parseBlock(lines, i + 1, next.indent);
        result.push(value);
        i = after;
      } else {
        result.push(null);
        i += 1;
      }
      continue;
    }
    if (KEY_LINE.test(content) && !content.startsWith('[')) {
      const offset = line.indent + (line.text.length - content.length);
      lines[i] = { indent: offset, text: content, lineNo: line.lineNo };
      const [value, after] = parseMap(lines, i, offset);
      result.push(value);
      i = after;
      continue;
    }
    result.push(parseScalar(content, line.lineNo));
    i += 1;
  }
  return [result, i];
}

export function parseYaml(source) {
  const lines = tokenize(String(source));
  if (lines.length === 0) return null;
  const [value, next] = parseBlock(lines, 0, lines[0].indent);
  if (next < lines.length) throw new YamlError('conteúdo fora da estrutura', lines[next].lineNo);
  return value;
}
