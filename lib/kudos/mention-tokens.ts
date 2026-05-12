/**
 * Mention-token parser for the Viết Kudo modal's Markdown message body.
 *
 * Mention atoms are stored in the Markdown source as the form chosen in
 * plan.md NEEDS-CLARIFICATION-3 (a):
 *
 *     @[Display Name](user:00000000-0000-4000-8000-000000000007)
 *
 * The `user:` URI scheme is a custom extension that the read-side
 * renderer (`components/kudos/kudos-message.tsx`, Phase 4 T061)
 * recognises and converts into a `<kudos-mention>` chip. On the write
 * side, this parser extracts every `user_id` from a serialised message
 * so the server-side `assertMentionsActive` guard can verify each one
 * still corresponds to an active Sunner (spec edge case 25l → 400
 * mention_unknown).
 *
 * **Why not use `@tiptap/markdown`'s parser server-side?** The mention
 * extension lives in the TipTap editor (client-only); on the server we
 * just need to recognise the literal Markdown shape, which a single
 * regex handles cleanly. Loading TipTap server-side would pull a
 * sizeable dependency into the route handler bundle for no benefit.
 *
 * **Storage form is the contract** — if `@tiptap/markdown`'s
 * serialiser is later swapped for a hand-rolled one (per plan.md
 * Risk Assessment), the literal shape must stay the same so this
 * parser keeps working.
 */

/**
 * Matches one mention token. The display-name segment accepts any
 * char except `]` (to avoid eating into the URI segment). The UUID
 * segment uses the standard 8-4-4-4-12 hex shape — a malformed UUID
 * is rejected at this layer rather than being passed downstream to
 * the bulk-lookup guard.
 */
const MENTION_TOKEN_REGEX =
  /@\[([^\]]+)\]\(user:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\)/gi;

/**
 * Returns the set of distinct user-ids referenced by mention tokens in
 * `message`. Order is preserved by first occurrence; duplicates are
 * deduped so the downstream bulk lookup runs over the smallest set
 * possible. Empty array when the message contains no mentions.
 *
 * This is a pure function — safe to call from both server and client
 * surfaces (e.g. an a11y announcer that wants to render the count of
 * mentioned users).
 */
export function extractMentionUserIds(message: string): string[] {
  if (!message) return [];
  // RegExp instances with the `g` flag carry `lastIndex` state; clone
  // per-call so concurrent callers can't corrupt each other.
  const re = new RegExp(MENTION_TOKEN_REGEX.source, MENTION_TOKEN_REGEX.flags);
  const seen = new Set<string>();
  const ids: string[] = [];
  for (const match of message.matchAll(re)) {
    const userId = match[2].toLowerCase();
    if (!seen.has(userId)) {
      seen.add(userId);
      ids.push(userId);
    }
  }
  return ids;
}
