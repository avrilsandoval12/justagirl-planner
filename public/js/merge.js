/* Joins changes made to the same document on two devices. `base` is the last version both shared. */
const mergeDocs = (() => {
  const text = JSON.stringify;
  const isObject = (x) => x && typeof x === 'object' && !Array.isArray(x);
  const isList = (x) => Array.isArray(x) && x.every((item) => isObject(item) && 'id' in item);
  const find = (list, id) => (Array.isArray(list) ? list : []).find((item) => item.id === id);

  return function merge(base, mine, theirs) {
    if (text(mine) === text(base)) return theirs;
    if (text(theirs) === text(base)) return mine;
    if (isObject(mine) && isObject(theirs)) {
      const joined = {};
      for (const key of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
        const value = merge(isObject(base) ? base[key] : undefined, mine[key], theirs[key]);
        if (value !== undefined) joined[key] = value;
      }
      return joined;
    }
    if (isList(mine) && isList(theirs)) {
      const ids = new Set([...theirs, ...mine].map((item) => item.id));
      return [...ids].map((id) => merge(find(base, id), find(mine, id), find(theirs, id))).filter((item) => item !== undefined);
    }
    return mine; // both changed the same value: the device that is saving wins
  };
})();
