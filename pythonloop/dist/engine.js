const TypingEngine = {
  measure(previous, value, target) {
    let prefix = 0;
    while (prefix < previous.length && prefix < value.length && previous[prefix] === value[prefix]) prefix++;
    let oldEnd = previous.length, newEnd = value.length;
    while (oldEnd > prefix && newEnd > prefix && previous[oldEnd - 1] === value[newEnd - 1]) { oldEnd--; newEnd--; }
    const inserted = value.slice(prefix, newEnd);
    let errors = 0;
    for (let i = 0; i < inserted.length; i++) if (inserted[i] !== target[prefix + i]) errors++;
    return {chars: inserted.length, errors};
  },
  indent(target, position) {
    const nextLine = target.indexOf('\n', position);
    if (nextLine < 0) return '';
    return target.slice(nextLine + 1).match(/^ */)[0];
  },
  mismatch(value, target) {
    for (let i = 0; i < value.length; i++) if (value[i] !== target[i]) return i;
    return -1;
  }
};
if (typeof module !== 'undefined') module.exports = TypingEngine;
