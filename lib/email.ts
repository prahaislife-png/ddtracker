export function buildMailtoLink(to: string, subject: string, body: string): string {
  return `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function buildGmailLink(to: string, subject: string, body: string): string {
  return `https://mail.google.com/mail/?view=cm&to=${encodeURIComponent(to)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function truncateForMailto(body: string, maxLen = 1800): string {
  if (body.length <= maxLen) return body;
  return body.slice(0, maxLen) + "\n\n[...email truncated for client compatibility]";
}
