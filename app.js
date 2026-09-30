/*
 * Invite: the maker. The flyers themselves (styles per person, the runaway No, cards, links)
 * are in invite.js, the same file STOIT's calendar uses. open.html is the page your guest opens.
 */
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const I = window.TQInvite;
  const KEY = 'stoit-invite-v1';

  // ---- storage: everything stays in this browser
  const fresh = () => ({ host: '', sent: [] });
  const load = () => { try { return { ...fresh(), ...(JSON.parse(localStorage.getItem(KEY)) || {}) }; } catch (_) { return fresh(); } };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) { /* private mode */ } };
  const state = load();
  if (!Array.isArray(state.sent)) state.sent = [];

  // ---- the manifest fills in the name, icon and tagline, so they're written once
  fetch('stoit.json').then((r) => r.json()).then((m) => {
    $('#name').textContent = m.name;
    $('#logo').textContent = m.icon;
    $('#tagline').textContent = m.tagline;
    if (!ctx) document.title = m.name;
  }).catch(() => {});

  // ---- STOIT: what task opened us (null when used on its own)
  const ctx = window.Stoit ? Stoit.context() : null;
  const started = Date.now();
  if (ctx) {
    $('#stoit-bar').hidden = false;
    $('#stoit-from').textContent = ctx.from;
    $('#stoit-task').textContent = ctx.task.title;
    const when = [ctx.event && ctx.event.title ? `before ${ctx.event.title}${ctx.event.start ? ' · ' + time(ctx.event.start) : ''}` : '', ctx.task.start ? time(ctx.task.start) : ''].filter(Boolean).join(' · ');
    $('#stoit-when').textContent = when;
    if (ctx.task.minutes) { $('#stoit-clock').hidden = false; tick(); setInterval(tick, 1000); }
    document.title = `${ctx.task.title} · ${document.title}`;
    $('#stoit-done').hidden = false;
  }
  function tick() {
    const left = ctx.task.minutes * 60 - Math.floor((Date.now() - started) / 1000);
    const a = Math.abs(left);
    $('#stoit-clock').textContent = `${left < 0 ? '+' : ''}${Math.floor(a / 60)}:${String(a % 60).padStart(2, '0')}`;
    $('#stoit-clock').classList.toggle('over', left < 0);
  }
  function time(iso) {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? iso : d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }

  // ─── the form ─────────────────────────────────────────────────────────────
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const uid = () => Math.random().toString(36).slice(2, 10);
  const draft = { id: uid(), iid: uid(), take: 0, vibe: null, wishEdited: false };
  $('#rel').append(...Object.entries(I.RELATIONSHIPS).map(([k, r]) => new Option(`${r.icon} ${r.label}`, k)));
  $('#vibe').append(...Object.entries(I.VIBES).filter(([k]) => k !== 'card').map(([k, v]) => new Option(v.label, k)));
  $('#host').value = state.host;
  // Next Friday at 7pm, as a sensible default
  const d0 = new Date(); d0.setDate(d0.getDate() + (((5 - d0.getDay()) + 7) % 7 || 7)); d0.setHours(19, 0, 0, 0);
  $('#when').value = stamp(d0);
  $('#rel').value = 'partner';
  $('#what').value = 'Dinner';
  $('#who').value = 'Maya';
  $('#where').value = 'Nobu';
  if (ctx) {
    // "Dinner with Maya" → what: Dinner, who: Maya
    const m = /^(.*?)\s+with\s+(.+)$/i.exec(ctx.task.title);
    $('#what').value = m ? m[1] : ctx.task.title;
    $('#who').value = m ? m[2] : '';
    $('#where').value = '';
    if (ctx.task.start) { const d = new Date(ctx.task.start); if (!Number.isNaN(d.getTime())) $('#when').value = stamp(d); }
    if (/birthday|bday/i.test(ctx.task.title)) document.querySelector('input[name="kind"][value="moment"]').checked = true;
  }
  const kind = () => document.querySelector('input[name="kind"]:checked').value;

  function current() {
    const who = $('#who').value.trim() || 'you';
    const rel = $('#rel').value;
    if (kind() === 'moment') {
      if (!draft.wishEdited) $('#wish').value = I.wish(who, rel, draft.take);
      const ev = { id: draft.id, kind: 'moment', title: `Happy birthday, ${who}!`, forWhom: who, start: stamp(new Date()) };
      return { ...I.curate(ev, { name: who }, { host: $('#host').value.trim(), take: draft.take }), body: $('#wish').value.trim(), iid: draft.iid };
    }
    const ev = { id: draft.id, title: $('#what').value.trim() || 'Hang out', start: $('#when').value, duration: 120, location: $('#where').value.trim() };
    return I.curate(ev, { id: draft.iid, name: who, relationship: rel, vibe: draft.vibe || I.vibeFor(rel) }, { host: $('#host').value.trim(), take: draft.take });
  }
  // The guest's page sits next to this one; their answer comes back to this page.
  const openUrl = () => new URL('open.html', location.href.split('#')[0]).href;
  const replyUrl = () => location.href.split('#')[0];
  function render() {
    document.body.dataset.kind = kind();
    const inv = current();
    $('#vibe').value = inv.vibe;
    I.mount($('#flyer'), inv, { preview: true, onAnswer: (a) => { $('#tryit').textContent = `They’d answer: ${I.ANSWER_TEXT[a]} Tap ↺ Replay to try again.`; } });
    $('#tryit').textContent = inv.mode === 'runaway' ? 'Try pressing No. This preview doesn’t send anything.' : 'Try the buttons. This preview doesn’t send anything.';
    const link = I.inviteLink(openUrl(), inv, replyUrl());
    const text = inv.mode === 'card' ? `${inv.body}\n${link}` : I.shareText(inv, link);
    const to = $('#to').value.trim();
    const phone = /^[+\d][\d\s().-]{5,}$/.test(to) ? to.replace(/[^\d+]/g, '') : '';
    const email = /@/.test(to) ? to : '';
    $('#sms').href = `sms:${phone}?&body=${encodeURIComponent(text)}`;
    $('#mail').href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(inv.head)}&body=${encodeURIComponent(text)}`;
    $('#how').textContent = inv.mode === 'card'
      ? `${inv.to} gets your message and a card that bursts with confetti. They aren’t invited to anything.`
      : `${inv.to} opens the flyer from your message. When they answer, they send you a link back. Open it and their answer shows up under Sent.`;
    return { inv, link, text };
  }
  document.getElementById('maker').addEventListener('input', (e) => {
    if (e.target.id === 'wish') draft.wishEdited = true;
    if (e.target.id === 'rel') { draft.vibe = null; draft.take = 0; if (!draft.wishEdited) $('#wish').value = ''; }
    if (e.target.id === 'host') { state.host = e.target.value.trim(); save(); }
    render();
  });
  $('#to').addEventListener('input', render);
  $('#vibe').addEventListener('change', () => { draft.vibe = $('#vibe').value; render(); });
  $('#take').addEventListener('click', () => { draft.take++; render(); });
  $('#replay').addEventListener('click', render);

  // ─── sending ──────────────────────────────────────────────────────────────
  function record(inv) {
    const i = state.sent.findIndex((s) => s.id === inv.id && s.iid === inv.iid);
    const row = { id: inv.id, iid: inv.iid, to: inv.to, head: inv.head, card: inv.mode === 'card', sentAt: Date.now(), answer: i >= 0 ? state.sent[i].answer : null };
    if (i >= 0) state.sent[i] = row; else state.sent.unshift(row);
    state.sent.length = Math.min(state.sent.length, 30);
    save();
    renderSent();
  }
  $('#share').addEventListener('click', async () => {
    const { inv, text } = render();
    if (navigator.share) {
      try { await navigator.share({ text }); record(inv); toast('📤 Sent.'); return; } catch (err) { if (err && err.name === 'AbortError') return; }
    }
    record(inv);
    location.href = $('#sms').href;
  });
  $('#sms').addEventListener('click', () => record(render().inv));
  $('#mail').addEventListener('click', () => record(render().inv));
  $('#copy').addEventListener('click', async () => {
    const { inv, link } = render();
    try { await navigator.clipboard.writeText(link); record(inv); toast('🔗 Link copied. Paste it in any chat.'); } catch (_) { toast('Couldn’t copy here. Use Share or Text instead.'); }
  });
  $('#done').addEventListener('click', () => {
    const { inv } = render();
    const how = Stoit.complete({ summary: inv.mode === 'card' ? `Birthday card for ${inv.to}` : `Invite to ${inv.to}: ${inv.head}`, data: { to: inv.to, head: inv.head }, minutes: Math.round((Date.now() - started) / 60000) });
    toast(how === 'message' ? '✓ Sent to STOIT. You can close this tab.' : '✓ Taking you back to STOIT…');
  });

  // ─── answers coming back (#rsvp=…) ────────────────────────────────────────
  const ICON = { yes: '✅', no: '❌', maybe: '🤔', call: '📞', thanks: '💝', 'other-time': '🔁' };
  function readAnswer() {
    const r = I.readReply(location.hash);
    if (!r) return;
    history.replaceState(null, '', location.href.split('#')[0]);
    const row = state.sent.find((s) => s.id === r.id && (!r.iid || s.iid === r.iid));
    if (!row) { toast('That answer is for an invite sent from another device or browser.'); return; }
    row.answer = r.a;
    row.note = r.note || '';
    save();
    renderSent();
    toast(`${ICON[r.a] || '💬'} ${row.to}: ${I.ANSWER_TEXT[r.a]}`);
  }
  window.addEventListener('hashchange', readAnswer);
  function renderSent() {
    $('#history-card').hidden = !state.sent.length;
    $('#history').replaceChildren(...state.sent.map((s) => {
      const li = document.createElement('li');
      const b = document.createElement('b');
      b.textContent = `${s.card ? '🎂' : '💌'} ${s.to}`;
      const span = document.createElement('span');
      span.textContent = ` · ${s.head}`;
      const small = document.createElement('small');
      small.textContent = s.answer ? `${ICON[s.answer]} ${I.ANSWER_TEXT[s.answer]}${s.note ? ` (${s.note.replace('T', ' ')})` : ''}` : `Sent ${new Date(s.sentAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })} · waiting for an answer`;
      li.append(b, span, small);
      return li;
    }));
  }

  let toastTimer = 0;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 3200);
  }

  render();
  renderSent();
  readAnswer();
})();
