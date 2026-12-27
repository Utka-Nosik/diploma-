// Which deal actions each role may take in each status (Figure 5, FR-07).
// Proof of concept: not yet connected to chats.html.
const RULES = {
  requested:    { artist: ['accepted'] },
  accepted:     { client: ['payment_held'] },
  payment_held: { artist: ['in_progress'] },
  in_progress:  { artist: ['delivered'] },
  delivered:    { client: ['completed', 'disputed'] }
};

function allowedActions(status, role) {
  return [...((RULES[status] && RULES[status][role]) || [])];
}

module.exports = { RULES, allowedActions };
