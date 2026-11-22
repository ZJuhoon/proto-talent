const norm = (s: string) => s.replace(/\s+/g, " ").trim();

/** True if the quote appears verbatim in the resume (whitespace-normalised, case-sensitive). */
export function isVerbatim(resumeText: string, quote: string): boolean {
  const q = norm(quote);
  return q.length > 0 && norm(resumeText).includes(q);
}

export function verbatimQuotes(resumeText: string, quotes: string[]): string[] {
  return quotes.filter((q) => isVerbatim(resumeText, q));
}
