import type { Figure } from './api'

/** Numbers as the analysis writes them: 12.480 · 6,2 % · 2,6 días · 21. */
export const NUMBER = /\d+(?:\.\d{3})*(?:,\d+)?(?:\s?(?:%|días))?/g

export type Piece = { text: string } | { text: string; figure: Figure | null }

/** Splits a paragraph so every number can be marked as checked or not. */
export function splitFigures(paragraph: string, figures: Figure[]): Piece[] {
  const pieces: Piece[] = []
  let last = 0
  for (const match of paragraph.matchAll(NUMBER)) {
    const text = match[0]
    const start = match.index
    if (start > last) pieces.push({ text: paragraph.slice(last, start) })
    pieces.push({ text, figure: figures.find((f) => f.text === text) ?? null })
    last = start + text.length
  }
  if (last < paragraph.length) pieces.push({ text: paragraph.slice(last) })
  return pieces
}
