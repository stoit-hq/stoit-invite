/*
 * STOIT invites: flyers that feel personal (used by Track Quest and by the Invite tool).
 * Every calendar event can invite people; each invite is a flyer styled for who it's for:
 *   partner → playful (the No button runs away; if they chased it, "I was just playing, for real?")
 *   parent  → warm, big and simple, with "Call me"
 *   boss    → professional: Accept / Decline / Suggest another time
 *   friend  → hype;  group → party
 * Birthdays and other moments are cards for someone (not invites): you, or an agent, send them at a time.
 * The copy comes from templates written per relationship and context, and they're built so an
 * AI writer can replace them later: curate() takes the same inputs an AI would.
 * Invites travel as links (#invite=…), and answers come back as links (#rsvp=…), with no server.
 */
(function (root) {
  'use strict';
  const RELATIONSHIPS = {
    partner: { label: 'Partner', icon: '💘', vibe: 'playful' },
    parent: { label: 'Mom / Dad', icon: '💐', vibe: 'warm' },
    family: { label: 'Family', icon: '🏡', vibe: 'warm' },
    boss: { label: 'Boss', icon: '💼', vibe: 'pro' },
    work: { label: 'Coworker / client', icon: '🤝', vibe: 'pro' },
    friend: { label: 'Friend', icon: '🔥', vibe: 'hype' },
    group: { label: 'Group', icon: '🎉', vibe: 'party' },
  };
  const VIBES = {
    playful: { label: 'Playful', theme: { bg: 'linear-gradient(160deg,#ff5f8f,#ff9a8b 55%,#ffd3a5)', fg: '#3b0a1c', card: '#fff5f7', accent: '#ff3b6b' }, emoji: ['💘', '🥺', '✨', '🍝', '🌹'],
      buttons: { yes: 'Yes 😍', no: 'No' }, font: 'round' },
    warm: { label: 'Warm', theme: { bg: 'linear-gradient(160deg,#f7d9b5,#f3c6a5 50%,#e9b8b8)', fg: '#3a2416', card: '#fffaf3', accent: '#c0603a' }, emoji: ['💐', '🌷', '☕', '🤍'],
      buttons: { yes: 'Yes, I’d love to', no: 'I can’t make it', alt: '📞 Call me' }, font: 'big' },
    pro: { label: 'Professional', theme: { bg: 'linear-gradient(160deg,#1c2b4a,#2d4570)', fg: '#10192b', card: '#ffffff', accent: '#2d5bd8' }, emoji: ['📅'],
      buttons: { yes: 'Accept', no: 'Decline', alt: 'Suggest another time' }, font: 'clean' },
    hype: { label: 'Hype', theme: { bg: 'linear-gradient(160deg,#0d0b1f,#3a0ca3 60%,#f72585)', fg: '#ffffff', card: '#15122e', accent: '#4cc9f0' }, emoji: ['🔥', '⚡', '🙌', '😎'],
      buttons: { yes: 'I’m in 🙌', no: 'Can’t make it', alt: 'Maybe' }, font: 'loud' },
    party: { label: 'Party', theme: { bg: 'linear-gradient(160deg,#ffbe0b,#fb5607 45%,#8338ec)', fg: '#1d1030', card: '#fffdf5', accent: '#8338ec' }, emoji: ['🎉', '🥳', '🎈', '🪩'],
      buttons: { yes: 'Going 🎉', no: 'Can’t go', alt: 'Maybe' }, font: 'loud' },
    card: { label: 'Card', theme: { bg: 'linear-gradient(160deg,#ffd166,#ef476f 55%,#7c5cff)', fg: '#2a1033', card: '#fffaf0', accent: '#ef476f' }, emoji: ['🎂', '🎉', '🎈', '💝'],
      buttons: { yes: '💌 Send love back' }, font: 'round' },
  };

  // Headlines and messages per vibe; {name} {title} {what} {day} {time} {place} {host}.
  const COPY = {
    playful: [
      ['{name}, will you go to {what} with me? 🥺', 'I already picked the place. All you have to do is say yes.'],
      ['Hey {name}… are you free {day}? 👀', 'Asking for me. I’d really like to take you to {what}.'],
      ['Official date request 💌', '{name}, you + me + {what}, {day} at {time}. Deal?'],
    ],
    warm: [
      ['{name}, I’d love to take you to {what} 💐', 'It’s been too long. {day} at {time}, my treat.'],
      ['A little plan for us, {name} 🤍', 'Let’s have {what} together on {day}. I’ll pick you up if you want.'],
    ],
    pro: [
      ['Invitation: {title}', 'Hi {name}, I’d like to meet on {day} at {time}. Let me know if that works, or suggest another time.'],
      ['{title}, {day} at {time}', 'Hi {name}, could we meet about this? It should take {duration}.'],
    ],
    hype: [
      ['{name}. {what}. {day}. Let’s go 🔥', 'No excuses this time. {time}{atPlace}.'],
      ['It’s happening, {name} ⚡', '{what} on {day} at {time}. You’re coming, right?'],
    ],
    party: [
      ['You’re invited! 🎉', '{title}: {day} at {time}{atPlace}. Bring good vibes.'],
      ['Save the date, {name}! 🥳', 'Join us for {what} on {day}. It won’t be the same without you.'],
    ],
    card: [
      ['Happy birthday, {name}! 🎂', 'I hope today feels as good as you make everyone around you feel. Love you!'],
      ['It’s your day, {name}! 🎉', 'Another year of being amazing. Have the best one. 💝'],
    ],
  };
  // Birthday wishes, sent as a message, by relationship.
  const WISHES = {
    partner: 'Happy birthday, my love 💘 Every year with you is my favorite one. Today’s all about you.',
    parent: 'Happy birthday, {name}! 💐 Thank you for everything, always. I love you so much.',
    family: 'Happy birthday, {name}! 🎂 Hope your day is full of the people and things you love.',
    boss: 'Happy birthday, {name}! Wishing you a great day and a great year ahead.',
    work: 'Happy birthday, {name}! 🎉 Hope you get to take it easy today.',
    friend: 'HAPPY BIRTHDAY {NAME}!! 🥳🔥 Another year of being a legend. Celebrating you today!',
    group: 'Happy birthday, {name}! 🎉 From all of us: have the best day!',
  };

  const hash = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
  const fill = (tpl, v) => tpl.replace(/\{(\w+)\}/g, (_, k) => (k === 'NAME' ? String(v.name || '').toUpperCase() : v[k] != null ? v[k] : ''));
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function parts(start) {
    const m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(start || '');
    if (!m) return { day: 'soon', time: '', date: '' };
    const d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
    const h = d.getHours() % 12 || 12, ap = d.getHours() < 12 ? 'am' : 'pm';
    return { day: `${DAYS[d.getDay()]}, ${MON[d.getMonth()]} ${d.getDate()}`, time: d.getMinutes() ? `${h}:${String(d.getMinutes()).padStart(2, '0')}${ap}` : `${h}${ap}`, date: d };
  }
  const durationText = (m) => (m >= 60 ? `${Math.round((m / 60) * 10) / 10} hour${m === 60 ? '' : 's'}` : `${m} minutes`);

  const vibeFor = (relationship) => (RELATIONSHIPS[relationship] || RELATIONSHIPS.friend).vibe;

  /*
   * The flyer for one person. `take` picks another version of the copy (🎲).
   * Returns everything the invite page needs, ready to go in a link.
   */
  function curate(event, invitee = {}, { host = 'Me', take = 0 } = {}) {
    const moment = event.kind === 'moment';
    const vibe = moment ? 'card' : invitee.vibe || vibeFor(invitee.relationship);
    const V = VIBES[vibe];
    const options = COPY[vibe];
    const pick = options[(hash((event.id || '') + (invitee.name || '')) + take) % options.length];
    const p = parts(event.start);
    const what = String(event.title || 'hang out').replace(/\s+with\s+.*$/i, '').toLowerCase();
    const vars = { name: invitee.name || (moment ? event.forWhom : 'you'), title: event.title, what, day: p.day, time: p.time, place: event.location || '', atPlace: event.location ? ` at ${event.location}` : '', host, duration: durationText(event.duration || 60) };
    return {
      v: 1, id: event.id, iid: invitee.id || null, vibe, mode: moment ? 'card' : vibe === 'playful' ? 'runaway' : 'rsvp',
      head: fill(pick[0], vars), body: fill(pick[1], vars),
      title: event.title, start: event.start, duration: event.duration || 60, place: event.location || '', to: vars.name, host,
      emoji: V.emoji[(hash(invitee.name || event.id) + take) % V.emoji.length], buttons: V.buttons,
    };
  }

  // A birthday (or any moment) message for the person it's for.
  function wish(name, relationship, take = 0) {
    const base = WISHES[relationship] || WISHES.friend;
    const extra = ['', ' 🎈', ' Can’t wait to celebrate you.'][take % 3];
    return fill(base, { name }) + extra;
  }

  /*
   * The playful flow as a state machine.
   *  ask  + 'no-try' → ask (the No button runs; chased++)
   *  ask  + 'yes'    → yes if they never chased No, otherwise 'for-real' ("I was just playing 😄 for real?")
   *  for-real + yes/no → yes / no   (a real no is always possible)
   */
  function playful(s, action) {
    const st = s || { at: 'ask', chased: 0 };
    if (st.at === 'ask') {
      if (action === 'no-try') return { at: 'ask', chased: st.chased + 1 };
      if (action === 'yes') return st.chased ? { at: 'for-real', chased: st.chased } : { at: 'yes', chased: 0 };
    }
    if (st.at === 'for-real' && (action === 'yes' || action === 'no')) return { at: action, chased: st.chased };
    return st;
  }
  const NO_LINES = ['No', 'Nope 😜', 'Try again', 'Not an option', 'Too slow 😂', 'Nice try', 'Just press yes 🥺'];

  // Links. Invites and answers are base64url JSON in the URL fragment (never sent to a server).
  function encode(obj) {
    const json = JSON.stringify(obj);
    const b64 = typeof Buffer !== 'undefined' ? Buffer.from(json, 'utf8').toString('base64') : btoa(unescape(encodeURIComponent(json)));
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decode(str) {
    try {
      const b64 = String(str).replace(/-/g, '+').replace(/_/g, '/');
      const json = typeof Buffer !== 'undefined' ? Buffer.from(b64, 'base64').toString('utf8') : decodeURIComponent(escape(atob(b64)));
      const o = JSON.parse(json);
      return o && typeof o === 'object' ? o : null;
    } catch (_) { return null; }
  }
  const inviteLink = (base, inv, replyTo) => `${base}#invite=${encode(replyTo ? { ...inv, reply: replyTo } : inv)}`;
  const readInvite = (hash) => { const m = /#invite=([\w-]+)/.exec(hash || ''); return m ? sanitize(decode(m[1])) : null; };
  const replyLink = (inv, answer, note = '') => (inv.reply ? `${inv.reply}#rsvp=${encode({ id: inv.id, iid: inv.iid, a: answer, n: inv.to, note: String(note).slice(0, 200) })}` : null);
  const readReply = (hash) => { const m = /#rsvp=([\w-]+)/.exec(hash || ''); const r = m && decode(m[1]); return r && r.id && ANSWERS.includes(r.a) ? r : null; };
  const ANSWERS = ['yes', 'no', 'maybe', 'call', 'thanks', 'other-time'];
  // Only text fields and known choices survive: nothing from a link is ever treated as HTML.
  function sanitize(o) {
    if (!o || !o.head) return null;
    const s = (x, n = 200) => String(x == null ? '' : x).slice(0, n);
    const vibe = VIBES[o.vibe] ? o.vibe : 'party';
    return { v: 1, id: s(o.id, 40), iid: o.iid ? s(o.iid, 40) : null, vibe, mode: ['runaway', 'rsvp', 'card'].includes(o.mode) ? o.mode : 'rsvp',
      head: s(o.head, 120), body: s(o.body, 400), title: s(o.title, 80), start: /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(o.start) ? o.start : '', duration: Math.max(5, Math.min(1440, Number(o.duration) || 60)),
      place: s(o.place, 80), to: s(o.to, 40), host: s(o.host, 40), emoji: s(o.emoji, 8), buttons: VIBES[vibe].buttons,
      reply: /^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1)[:/])/.test(o.reply || '') ? s(o.reply, 300) : null };
  }

  // What to say when you answer, and the message the invite goes out with.
  const ANSWER_TEXT = { yes: 'Yes! 😍', no: 'I can’t make it, sorry.', maybe: 'Maybe! I’ll let you know.', call: 'Call me about it 📞', thanks: 'Thank you so much! 💝', 'other-time': 'Could we do another time?' };
  const shareText = (inv, link) => `${inv.emoji} ${inv.head}\n${link}`;

  // An .ics calendar file (floating local time, so it reads the same everywhere).
  function ics(ev, { now = new Date() } = {}) {
    const t = (s) => s.replace(/[-:]/g, '') + '00';
    const end = (() => { const m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(ev.start); const d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5] + (ev.duration || 60)); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; })();
    const esc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
    const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//STOIT//Track Quest//EN', 'BEGIN:VEVENT', `UID:${ev.id || 'ev'}@stoit`, `DTSTAMP:${stamp}`, `DTSTART:${t(ev.start)}`, `DTEND:${t(end)}`,
      `SUMMARY:${esc(ev.title)}`, ev.place || ev.location ? `LOCATION:${esc(ev.place || ev.location)}` : null, ev.body || ev.notes ? `DESCRIPTION:${esc(ev.body || ev.notes)}` : null,
      ev.repeat === 'yearly' ? 'RRULE:FREQ=YEARLY' : ev.repeat === 'weekly' ? 'RRULE:FREQ=WEEKLY' : null, 'END:VEVENT', 'END:VCALENDAR'].filter(Boolean).join('\r\n') + '\r\n';
  }

  /*
   * Draws the flyer into `el` and runs its buttons. The same code shows the flyer on the
   * invite page and in the app's preview. onAnswer(answer, note) fires once, with the final answer.
   */
  function mount(el, inv, { onAnswer = () => {}, preview = false } = {}) {
    const doc = el.ownerDocument;
    const V = VIBES[inv.vibe] || VIBES.party;
    const p = parts(inv.start);
    const T = V.theme;
    el.className = `flyer vibe-${inv.vibe} font-${V.font}`;
    el.style.setProperty('--fl-bg', T.bg); el.style.setProperty('--fl-fg', T.fg); el.style.setProperty('--fl-card', T.card); el.style.setProperty('--fl-accent', T.accent);
    const txt = (tag, cls, s) => { const n = doc.createElement(tag); if (cls) n.className = cls; if (s != null) n.textContent = s; return n; };
    el.textContent = '';
    const card = txt('div', 'fl-card');
    card.append(txt('div', 'fl-emoji', inv.emoji));
    card.append(txt('h1', 'fl-head', inv.head));
    if (inv.host) card.append(txt('p', 'fl-from', inv.mode === 'card' ? `From ${inv.host}` : `${inv.host} invited ${inv.to && inv.to !== 'you' ? inv.to : 'you'}`));
    if (inv.mode !== 'card') {
      const det = txt('ul', 'fl-details');
      if (inv.start) det.append(txt('li', null, `📅 ${p.day} · ${p.time}`));
      if (inv.place) det.append(txt('li', null, `📍 ${inv.place}`));
      if (inv.duration && inv.vibe === 'pro') det.append(txt('li', null, `⏱ ${durationText(inv.duration)}`));
      card.append(det);
    }
    card.append(txt('p', 'fl-body', inv.body));
    const zone = txt('div', 'fl-actions');
    card.append(zone);
    const done = txt('div', 'fl-done');
    done.hidden = true;
    card.append(done);
    el.append(card);
    if (inv.mode === 'card') burst(el, V.emoji);

    let answered = false;
    const finish = (answer, note = '') => {
      if (answered) return;
      answered = true;
      zone.hidden = true;
      done.hidden = false;
      const msg = {
        yes: inv.vibe === 'playful' ? 'It’s a date! 💘' : inv.vibe === 'pro' ? 'Accepted ✓' : 'Yay! See you there 🎉',
        no: inv.vibe === 'playful' ? 'Okay… maybe next time 💛' : 'Thanks for letting them know 💛',
        maybe: 'Got it: maybe.', call: 'They’ll call you 📞', thanks: 'Sent with love 💝', 'other-time': 'Asked for another time.',
      }[answer];
      done.append(txt('p', 'fl-result', msg));
      if (answer === 'yes' || answer === 'thanks') burst(el, V.emoji);
      onAnswer(answer, note);
    };
    const btn = (label, cls, fn) => { const b = txt('button', `fl-btn ${cls}`, label); b.type = 'button'; b.addEventListener('click', fn); zone.append(b); return b; };

    if (inv.mode === 'card') { btn(V.buttons.yes, 'yes', () => finish('thanks')); return { finish }; }
    if (inv.mode === 'rsvp') {
      btn(V.buttons.yes, 'yes', () => finish('yes'));
      btn(V.buttons.no, 'no', () => finish('no'));
      if (V.buttons.alt) {
        const alt = { warm: 'call', pro: 'other-time', hype: 'maybe', party: 'maybe' }[inv.vibe] || 'maybe';
        btn(V.buttons.alt, 'alt', () => {
          if (alt !== 'other-time') return finish(alt);
          const row = txt('div', 'fl-propose');
          const input = doc.createElement('input');
          input.type = 'datetime-local';
          input.setAttribute('aria-label', 'Another time');
          if (inv.start) input.value = inv.start;
          const ok = txt('button', 'fl-btn yes', 'Send');
          ok.type = 'button';
          ok.addEventListener('click', () => finish('other-time', input.value));
          row.append(input, ok);
          zone.replaceChildren(row);
        });
      }
      return { finish };
    }
    // runaway: the No button runs away until they press Yes.
    let st = playful(null);
    zone.classList.add('runaway');
    const yes = btn(V.buttons.yes, 'yes', () => {
      st = playful(st, 'yes');
      if (st.at === 'yes') return finish('yes');
      // They chased No first, so check it's a real yes.
      card.querySelector('.fl-head').textContent = 'I was just playing 😄';
      card.querySelector('.fl-body').textContent = 'Do you really want to, for real? You can say no.';
      zone.classList.remove('runaway');
      zone.replaceChildren();
      btn('Yes, for real 💘', 'yes', () => { st = playful(st, 'yes'); finish('yes'); });
      btn('No, not this time', 'no plain', () => { st = playful(st, 'no'); finish('no'); });
    });
    const no = btn(V.buttons.no, 'no', (e) => { e.preventDefault(); dodge(); });
    function dodge() {
      if (st.at !== 'ask') return;
      st = playful(st, 'no-try');
      const box = zone.getBoundingClientRect(), b = no.getBoundingClientRect(), y = yes.getBoundingClientRect();
      const maxX = Math.max(0, box.width - b.width), maxY = Math.max(40, box.height + 60);
      // Somewhere new that isn't on top of Yes, and away from where it was.
      let x = 0, top = 0;
      for (let i = 0; i < 24; i++) {
        x = Math.round(Math.random() * maxX); top = Math.round(Math.random() * maxY) - 40;
        const L = box.left + x, T = box.top + top;
        const overlapsYes = L < y.right + 8 && L + b.width > y.left - 8 && T < y.bottom + 8 && T + b.height > y.top - 8;
        const moved = Math.hypot(L - b.left, T - b.top) > 60;
        if (!overlapsYes && moved) break;
      }
      no.classList.add('running');
      no.style.left = `${x}px`;
      no.style.top = `${top}px`;
      no.textContent = NO_LINES[Math.min(st.chased, NO_LINES.length - 1)];
      no.style.transform = `scale(${Math.max(0.55, 1 - st.chased * 0.08)})`;
      yes.style.transform = `scale(${Math.min(1.6, 1 + st.chased * 0.1)})`;
    }
    // It moves before a finger or mouse can land on it.
    no.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') dodge(); });
    no.addEventListener('pointerdown', (e) => { e.preventDefault(); dodge(); });
    return { finish, state: () => st, dodge };
  }
  function burst(el, emoji) {
    const doc = el.ownerDocument;
    for (let i = 0; i < 18; i++) {
      const s = doc.createElement('span');
      s.className = 'fl-confetti';
      s.textContent = emoji[i % emoji.length];
      s.style.left = `${Math.random() * 100}%`;
      s.style.animationDelay = `${Math.random() * 0.6}s`;
      s.style.fontSize = `${14 + Math.random() * 18}px`;
      el.append(s);
      setTimeout(() => s.remove(), 3200);
    }
  }

  const api = { RELATIONSHIPS, VIBES, COPY, vibeFor, curate, wish, playful, encode, decode, inviteLink, readInvite, replyLink, readReply, sanitize, ANSWER_TEXT, shareText, ics, mount, parts };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TQInvite = api;
})(typeof window !== 'undefined' ? window : globalThis);
