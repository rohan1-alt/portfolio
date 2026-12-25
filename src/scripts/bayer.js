const order = [0]
for (let n = 1; n < 8; n *= 2) {
  const old = order.slice()
  order.length = 0
  for (let y = 0; y < n * 2; y++) for (let x = 0; x < n * 2; x++) order.push(old[(y % n) * n + x % n] * 4 + [0, 2, 3, 1][(y >= n) * 2 + (x >= n)])
}
export const level = (x, y) => (order[(y & 7) * 8 + (x & 7)] + .5) / 64
