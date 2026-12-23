const labels = {
  interested: ['Coordinate a quick call', 'Confirm a time with the creator, then make a 15-minute calendar event.'],
  details: ['Share the requested details', 'Answer the creator’s questions before asking for a call.'],
  later: ['Pause this outreach', 'Keep the creator’s timing in the reply and revisit it only if they invited you to.'],
  decline: ['Close this outreach', 'Record the decline to close this sequence.'],
  optout: ['Stop contacting this account', 'Record the opt-out to block further outreach to this account.'],
  review: ['Review the reply', 'There is no clear next action. Read the original reply and decide what to do.'],
};

export function explicitReplyIntent(text) {
  const reply = text.toLowerCase().replace(/[‘’]/g, "'");
  if (/\b(?:do not|don't|no longer want you to) (?:contact|message|dm|follow up)|\bstop (?:contacting|messaging|sending|dming)|\b(?:unsubscribe|opt me out)\b|\bremove (?:me|my (?:name|account|handle))\b/.test(reply)) return 'optout';
  if (/\b(?:i(?:'m| am) not interested|i(?:'ll| will| have to) (?:pass|decline)|(?:isn't|is not) a (?:good )?fit for me)\b/.test(reply)) return 'decline';
  return null;
}

export function replyPlan(text, modelIntent) {
  const confirmedByText = explicitReplyIntent(text);
  const suggestion = modelIntent === 'optout' ? 'review' : modelIntent;
  const intent = confirmedByText ?? (Object.hasOwn(labels, suggestion) ? suggestion : 'review');
  const [title, action] = labels[intent];
  const draft = intent === 'details'
    ? 'Thanks for asking! I’ll check the brief and terms with the team and get back to you here.'
    : '';
  return { intent, title, action, draft, source: confirmedByText ? 'Explicit wording' : modelIntent ? 'MiniLM' : 'Manual review' };
}
