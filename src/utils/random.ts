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
