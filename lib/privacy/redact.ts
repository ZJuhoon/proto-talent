// Remove contact details before any text reaches the LLM (SKILL.md §9).

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
// Phone-like sequences: optional +country code, 7+ digits allowing spaces, dashes, dots, brackets.
const PHONE = /(?:\+\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?){2,4}\d{2,4}/g;
const URL_PROFILE = /\b(?:https?:\/\/)?(?:www\.)?(?:linkedin\.com|github\.com|t\.me|wa\.me)\/[^\s|,]+/gi;

export function redactContacts(text: string): string {
  return text
    .replace(EMAIL, "[email removed]")
    .replace(URL_PROFILE, "[profile link removed]")
    .replace(PHONE, (match) => (match.replace(/\D/g, "").length >= 7 ? "[phone removed]" : match));
}
