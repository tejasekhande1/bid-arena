// Uniform random integer in [0, n) from the browser's cryptographic generator.
// Rejection sampling avoids the small bias a plain modulo would add.
export function randomIndex(n: number): number {
  if (!Number.isInteger(n) || n < 1) throw new Error(`randomIndex needs a whole number >= 1, got ${n}`)
  const limit = Math.floor(0x100000000 / n) * n
  const buffer = new Uint32Array(1)
  do {
    crypto.getRandomValues(buffer)
  } while (buffer[0] >= limit)
  return buffer[0] % n
}

// Fisher-Yates shuffle on a copy, using the same unbiased generator.
export function shuffle<T>(items: T[]): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1)
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
