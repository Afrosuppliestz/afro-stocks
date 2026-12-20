// Builds a safe ILIKE pattern for a PostgREST `.or()` filter string.
// Commas and parentheses are syntactically meaningful in that filter DSL
// (they separate conditions / group them), so a search term containing
// them could otherwise break the query or be misparsed into unrelated
// conditions. Stripping them is harmless here - a product code or
// description containing a comma or parenthesis is never what someone is
// searching for anyway.
export function buildIlikeTerm(q) {
  const safe = q.replace(/[,()]/g, " ").trim();
  return `%${safe}%`;
}
