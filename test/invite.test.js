const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../invite.js');

const dinner = { id: 'ev1', title: 'Dinner', start: '2026-10-02T19:00', duration: 120, location: 'Nobu' };

test('each relationship gets its own style', () => {
  assert.equal(I.vibeFor('partner'), 'playful');
  assert.equal(I.vibeFor('parent'), 'warm');
  assert.equal(I.vibeFor('boss'), 'pro');
  assert.equal(I.vibeFor('group'), 'party');
  assert.equal(I.vibeFor('someone'), 'hype');
  const her = I.curate(dinner, { id: 'i1', name: 'Maya', relationship: 'partner' }, { host: 'Jarrid' });
  assert.equal(her.mode, 'runaway');
  assert.match(her.head + her.body, /Maya|dinner/);
  const mom = I.curate(dinner, { id: 'i2', name: 'Mom', relationship: 'parent' }, { host: 'Jarrid' });
  assert.equal(mom.vibe, 'warm');
  assert.equal(mom.mode, 'rsvp');
  assert.match(mom.head, /Mom/);
  const boss = I.curate({ ...dinner, title: 'Q4 plan review' }, { name: 'Dana', relationship: 'boss' });
  assert.equal(boss.buttons.alt, 'Suggest another time');
  assert.match(boss.head + boss.body, /Friday, Oct 2|7pm/);
  // 🎲 another take gives different copy
  const takes = new Set([0, 1, 2].map((take) => I.curate(dinner, { name: 'Maya', relationship: 'partner' }, { take }).head));
  assert.equal(takes.size, 3);
});

test('the runaway No: chasing it means a "for real?" check; a straight yes goes through', () => {
  let s = I.playful(null);
  s = I.playful(s, 'yes');
  assert.equal(s.at, 'yes');
  s = I.playful(null);
  s = I.playful(s, 'no-try');
  s = I.playful(s, 'no-try');
  assert.equal(s.chased, 2);
  s = I.playful(s, 'no'); // a plain no isn't possible while it runs
  assert.equal(s.at, 'ask');
  s = I.playful(s, 'yes');
  assert.equal(s.at, 'for-real');
  assert.equal(I.playful(s, 'no').at, 'no', 'a real no is always possible');
  assert.equal(I.playful(s, 'yes').at, 'yes');
});

test('birthdays are cards for someone, with wishes per relationship', () => {
  const card = I.curate({ id: 'm1', kind: 'moment', forWhom: 'Mom', title: 'Happy birthday, Mom!', start: '2026-10-03T09:00' }, {}, { host: 'Jarrid' });
  assert.equal(card.mode, 'card');
  assert.match(card.head, /Mom/);
  assert.match(I.wish('Mom', 'parent'), /Happy birthday, Mom!/);
  assert.match(I.wish('Chris', 'friend'), /HAPPY BIRTHDAY CHRIS/);
});

test('invites and answers travel as links, and only safe fields survive', () => {
  const inv = I.curate(dinner, { id: 'i1', name: 'Maya', relationship: 'partner' }, { host: 'Jarrid' });
  const link = I.inviteLink('https://x.github.io/app/invite.html', inv, 'https://x.github.io/app/');
  const back = I.readInvite(new URL(link).hash);
  assert.equal(back.head, inv.head);
  assert.equal(back.reply, 'https://x.github.io/app/');
  const r = I.readReply(new URL(I.replyLink(back, 'yes')).hash);
  assert.deepEqual([r.id, r.iid, r.a, r.n], ['ev1', 'i1', 'yes', 'Maya']);
  const evil = I.sanitize({ ...inv, vibe: '<script>', start: 'javascript:1', reply: 'javascript:alert(1)', mode: 'x' });
  assert.equal(evil.vibe, 'party');
  assert.equal(evil.start, '');
  assert.equal(evil.reply, null);
  assert.equal(evil.mode, 'rsvp');
  assert.equal(I.readInvite('#invite=!!!'), null);
  assert.equal(I.readReply('#rsvp=' + I.encode({ id: 'x', a: 'hack' })), null);
});

test('an .ics file any calendar can import', () => {
  const s = I.ics({ ...dinner, notes: 'Table for 2, by the window' }, { now: new Date(Date.UTC(2026, 8, 27, 12)) });
  assert.match(s, /DTSTART:20261002T190000\r\n/);
  assert.match(s, /DTEND:20261002T210000\r\n/);
  assert.match(s, /LOCATION:Nobu/);
  assert.match(s, /DESCRIPTION:Table for 2\\, by the window/);
  assert.match(I.ics({ id: 'b', title: 'Mom', start: '2026-10-03T09:00', duration: 5, repeat: 'yearly' }), /RRULE:FREQ=YEARLY/);
});

test('the guest page loads the invite engine and its styles from this folder', () => {
  const fs = require('fs');
  const html = fs.readFileSync(require('path').join(__dirname, '..', 'open.html'), 'utf8');
  assert.match(html, /<script src="invite\.js"><\/script>/);
  assert.match(html, /href="invite\.css"/);
});
