let lastId = 0;

export function uniqueId() {
  lastId += 1;
  return String(lastId);
}
