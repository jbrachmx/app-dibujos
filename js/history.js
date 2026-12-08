// Historial para "deshacer": guarda hasta `limit` copias del lienzo.
export function createHistory(limit = 10) {
  let items = [];
  return {
    push(snapshot) {
      items.push(snapshot);
      if (items.length > limit) items.shift();
    },
    undo() { return items.length ? items.pop() : null; },
    canUndo() { return items.length > 0; },
    clear() { items = []; },
  };
}
