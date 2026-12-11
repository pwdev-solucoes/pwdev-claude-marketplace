// Minimal JSON Schema validator for the plugin's own schemas (draft 2020-12 subset).
// Keywords: type, enum, const, required, properties, additionalProperties, items, minItems,
// maxItems, uniqueItems, minimum, maximum, minLength, maxLength, pattern, $ref (#/$defs/...),
// oneOf, anyOf. Unknown keywords are ignored, so every schema stays valid for real validators.

function typeOf(value) {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  if (Number.isInteger(value)) return 'integer';
  return typeof value;
}

function matchesType(value, type) {
  const actual = typeOf(value);
  if (type === 'number') return actual === 'number' || actual === 'integer';
  return actual === type;
}

function resolveRef(root, ref) {
  if (!ref.startsWith('#/')) throw new Error(`$ref não suportado: ${ref}`);
  return ref.slice(2).split('/').reduce((node, part) => {
    const next = node?.[part.replace(/~1/g, '/').replace(/~0/g, '~')];
    if (next === undefined) throw new Error(`$ref sem destino: ${ref}`);
    return next;
  }, root);
}

function check(schema, value, path, root, errors) {
  if (schema === true || schema === undefined) return;
  if (schema === false) { errors.push({ path, message: 'valor não permitido' }); return; }
  if (schema.$ref) { check(resolveRef(root, schema.$ref), value, path, root, errors); return; }

  if (schema.type) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    if (!types.some((t) => matchesType(value, t))) {
      errors.push({ path, message: `tipo esperado ${types.join(' ou ')}, veio ${typeOf(value)}` });
      return;
    }
  }
  if (Object.hasOwn(schema, 'const') && JSON.stringify(schema.const) !== JSON.stringify(value)) {
    errors.push({ path, message: `valor deve ser ${JSON.stringify(schema.const)}` });
  }
  if (schema.enum && !schema.enum.some((option) => JSON.stringify(option) === JSON.stringify(value))) {
    errors.push({ path, message: `valor deve ser um de: ${schema.enum.map((o) => JSON.stringify(o)).join(', ')}` });
  }
  if (typeof value === 'string') {
    if (schema.minLength !== undefined && value.length < schema.minLength) errors.push({ path, message: `texto menor que ${schema.minLength}` });
    if (schema.maxLength !== undefined && value.length > schema.maxLength) errors.push({ path, message: `texto maior que ${schema.maxLength}` });
    if (schema.pattern && !new RegExp(schema.pattern, 'u').test(value)) errors.push({ path, message: `não segue o padrão ${schema.pattern}` });
  }
  if (typeof value === 'number') {
    if (schema.minimum !== undefined && value < schema.minimum) errors.push({ path, message: `menor que ${schema.minimum}` });
    if (schema.maximum !== undefined && value > schema.maximum) errors.push({ path, message: `maior que ${schema.maximum}` });
  }
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) errors.push({ path, message: `menos de ${schema.minItems} itens` });
    if (schema.maxItems !== undefined && value.length > schema.maxItems) errors.push({ path, message: `mais de ${schema.maxItems} itens` });
    if (schema.uniqueItems && new Set(value.map((v) => JSON.stringify(v))).size !== value.length) errors.push({ path, message: 'itens repetidos' });
    if (schema.items) value.forEach((item, index) => check(schema.items, item, `${path}/${index}`, root, errors));
  }
  if (typeOf(value) === 'object') {
    for (const key of schema.required ?? []) {
      if (!Object.hasOwn(value, key)) errors.push({ path: `${path}/${key}`, message: 'campo obrigatório ausente' });
    }
    const properties = schema.properties ?? {};
    for (const [key, child] of Object.entries(value)) {
      if (Object.hasOwn(properties, key)) check(properties[key], child, `${path}/${key}`, root, errors);
      else if (schema.additionalProperties === false) errors.push({ path: `${path}/${key}`, message: 'campo desconhecido' });
      else if (typeof schema.additionalProperties === 'object') check(schema.additionalProperties, child, `${path}/${key}`, root, errors);
    }
  }
  for (const [keyword, needed] of [['oneOf', 1], ['anyOf', 0]]) {
    if (!schema[keyword]) continue;
    const passing = schema[keyword].filter((option) => {
      const found = [];
      check(option, value, path, root, found);
      return found.length === 0;
    }).length;
    if (keyword === 'oneOf' && passing !== needed) errors.push({ path, message: `deve satisfazer exatamente uma opção (satisfez ${passing})` });
    if (keyword === 'anyOf' && passing === 0) errors.push({ path, message: 'não satisfaz nenhuma opção' });
  }
}

export function validate(schema, value) {
  const errors = [];
  check(schema, value, '', schema, errors);
  return errors.map((error) => ({ ...error, path: error.path || '/' }));
}

export function formatErrors(errors) {
  return errors.map((error) => `${error.path}: ${error.message}`).join('\n');
}
