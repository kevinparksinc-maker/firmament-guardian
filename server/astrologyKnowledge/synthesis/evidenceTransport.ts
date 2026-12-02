/** Intern repeated values and homogeneous object tables losslessly without dropping or shortening any evidence. */
export function encodeEvidence(value: unknown) {
  const counts = new Map<string, number>();
  const splitArrow = (text: string): [string, string] | null => {
    const idx = text.indexOf(" → ");
    if (idx > 0 && text.length - idx - 3 >= 16) {
      return [text.slice(0, idx + 3), text.slice(idx + 3)];
    }
    return null;
  };
  const partsOf = (text: string) => text.split(/(?<=[.!?;:]\s|\n|\s→\s|\s\|\s)/);
  const jsonValue = (text: string): object | undefined => {
    if (text.length < 32 || !/^[\[{]/.test(text)) return undefined;
    try {
      const parsed = JSON.parse(text);
      return parsed && typeof parsed === "object" && JSON.stringify(parsed) === text
        ? parsed
        : undefined;
    } catch {
      return undefined;
    }
  };

  // Fold homogeneous arrays of >= 3 plain objects with identical key order into columnar tables:
  // { $tbl: [columns, ...rows] } — decoded back to the exact original objects.
  const packTables = (node: unknown): unknown => {
    if (Array.isArray(node)) {
      if (
        node.length >= 3 &&
        node.every(item => item && typeof item === "object" && !Array.isArray(item))
      ) {
        const firstKeys = Object.keys(node[0] as Record<string, unknown>);
        if (
          firstKeys.length >= 2 &&
          !firstKeys.some(k => k.startsWith("$")) &&
          node.every(item => {
            const ks = Object.keys(item as Record<string, unknown>);
            return (
              ks.length === firstKeys.length &&
              ks.every((k, i) => k === firstKeys[i])
            );
          })
        ) {
          return {
            $tbl: [
              firstKeys,
              ...node.map(item =>
                firstKeys.map(k => packTables((item as Record<string, unknown>)[k]))
              ),
            ],
          };
        }
      }
      return node.map(packTables);
    }
    if (node && typeof node === "object") {
      return Object.fromEntries(
        Object.entries(node).map(([k, v]) => [k, packTables(v)])
      );
    }
    return node;
  };

  const addCount = (key: string) => {
    if (key.length >= 16) counts.set(key, (counts.get(key) ?? 0) + 1);
  };
  const visit = (node: unknown): void => {
    if (node === null || (typeof node !== "object" && typeof node !== "string")) return;
    const key = JSON.stringify(node);
    addCount(key);
    if (typeof node === "string") {
      const parsed = jsonValue(node);
      if (parsed) {
        visit(packTables(parsed));
        return;
      }
      const arrow = splitArrow(node);
      if (arrow) {
        addCount(JSON.stringify(arrow[0]));
        addCount(JSON.stringify(arrow[1]));
      }
      const parts = partsOf(node);
      if (parts.length > 1) {
        for (const part of parts) addCount(JSON.stringify(part));
      }
    }
    if (Array.isArray(node)) node.forEach(visit);
    else if (typeof node === "object") Object.values(node).forEach(visit);
  };

  // Normalize undefined and other JSON-only details exactly once.
  const source: unknown = JSON.parse(JSON.stringify(value));
  const tabled = packTables(source);
  visit(tabled);

  const shouldIntern = (key: string) => {
    const count = counts.get(key) ?? 0;
    if (count < 2) return false;
    // Reference costs ~10 bytes ({"$r":123}); table entry costs key.length + 1.
    return (count - 1) * key.length > count * 11 + 4;
  };

  const references: unknown[] = [];
  const indices = new Map<string, number>();
  const encode = (node: unknown, inline = false, fragment = false): unknown => {
    if (node === null || (typeof node !== "object" && typeof node !== "string")) return node;
    const key = JSON.stringify(node);
    if (!inline && shouldIntern(key)) {
      let index = indices.get(key);
      if (index === undefined) {
        index = references.length;
        indices.set(key, index);
        references.push(null);
        references[index] = encode(node, true, fragment);
      }
      return { $r: index };
    }
    if (Array.isArray(node)) return node.map(item => encode(item));
    if (typeof node === "object") {
      return Object.fromEntries(
        Object.entries(node).map(([k, v]) => [k, encode(v)])
      );
    }
    if (typeof node === "string" && !fragment) {
      const parsed = jsonValue(node);
      if (parsed) return { $j: encode(packTables(parsed)) };
      const arrow = splitArrow(node);
      if (
        arrow &&
        (shouldIntern(JSON.stringify(arrow[1])) ||
          shouldIntern(JSON.stringify(arrow[0])))
      ) {
        return {
          $t: [encode(arrow[0], false, true), encode(arrow[1], false, false)],
        };
      }
      const parts = partsOf(node);
      if (parts.length > 1 && parts.some(part => shouldIntern(JSON.stringify(part)))) {
        const merged: unknown[] = [];
        for (const part of parts) {
          const enc = encode(part, false, true);
          if (
            typeof enc === "string" &&
            merged.length > 0 &&
            typeof merged[merged.length - 1] === "string"
          ) {
            merged[merged.length - 1] = `${merged[merged.length - 1] as string}${enc}`;
          } else {
            merged.push(enc);
          }
        }
        return { $t: merged };
      }
    }
    return node;
  };

  const data = encode(tabled);
  return {
    evidenceFormat:
      "Lossless shared references and columnar tables. Replace {$r:i} with references[i] recursively. For {$t:[...]}, resolve each element and concatenate IN ORDER. {$j:v} is a parsed JSON string: resolve it as the original calculated data. {$tbl:[cols,...rows]} is an array of objects mapping cols to each row. All complete text, calculations, outcomes and Canon are retained. References are storage aliases, not evidence IDs or a ranking.",
    data,
    references,
  };
}

export function decodeEvidence(packet: ReturnType<typeof encodeEvidence>): unknown {
  const decode = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(decode);
    if (node && typeof node === "object") {
      const object = node as Record<string, unknown>;
      const keys = Object.keys(object);
      if (keys.length === 1) {
        if (typeof object.$r === "number") return decode(packet.references[object.$r]);
        if (typeof object.$evidenceRef === "number") {
          return decode(packet.references[object.$evidenceRef]);
        }
        if ("$t" in object) {
          const parts = decode(object.$t);
          return Array.isArray(parts) ? parts.join("") : String(parts ?? "");
        }
        if (Array.isArray(object.$evidenceText)) {
          return object.$evidenceText.map(decode).join("");
        }
        if ("$j" in object) return JSON.stringify(decode(object.$j));
        if ("$evidenceJson" in object) {
          return JSON.stringify(decode(object.$evidenceJson));
        }
        if ("$tbl" in object) {
          const tbl = decode(object.$tbl);
          if (Array.isArray(tbl) && tbl.length >= 1) {
            const cols = tbl[0] as string[];
            return tbl.slice(1).map(row => {
              const vals = row as unknown[];
              return Object.fromEntries(cols.map((col, idx) => [col, vals[idx]]));
            });
          }
        }
      }
      return Object.fromEntries(
        Object.entries(object).map(([k, v]) => [k, decode(v)])
      );
    }
    return node;
  };
  return decode(packet.data);
}

export function stringifyEvidence(value: unknown): string {
  return JSON.stringify(encodeEvidence(value));
}
