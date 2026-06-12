function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function pickOne(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function pickMany(items, count) {
  const pool = [...items];
  const result = [];
  while (pool.length && result.length < count) {
    result.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  return result;
}
