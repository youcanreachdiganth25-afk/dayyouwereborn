// Shared by the backend and the News panel
export const CATEGORIES = {
  politics: { label: 'Politics', color: '#8b4dff' },
  sports: { label: 'Sports', color: '#ff8c1a' },
  entertainment: { label: 'Entertainment', color: '#2563ff' },
  other: { label: 'Other', color: '#ffffff' }
};

export function categorize(text) {
  if (/sport|olympic|world cup|championship|tournament|football|cricket|tennis|golf\b/i.test(text)) return 'sports';
  if (/politic|election|parliament|president|prime minister|government|senate|congress|referendum|international relations|washington|diplom/i.test(text)) return 'politics';
  if (/\barts?\b|culture|cultural|film|movie|music|theater|theatre|television|books|entertainment|\baward|album|actor|actress|singer/i.test(text)) return 'entertainment';
  return 'other';
}