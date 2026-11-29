/* =========================================================
   assistant.js — The smart assistant (uses Google Gemini).

   How it works:
   1. We write a short summary of the data this person may see
      (a parent: only their own children).
   2. We send the question + summary to our small server
      (worker/worker.js on Cloudflare). The server adds the
      secret Gemini key, so the key is never in this website.
   3. Gemini answers and we show the answer in the chat.
   ========================================================= */

const ASSISTANT_URL = 'https://muadh-assistant.muadh-school.workers.dev';

// The chat is kept only while the page is open, and only for the person logged in
const chat = { owner: '', messages: [], busy: false };

function chatOwner() { return (state.session.role || '') + ':' + (state.session.parentId || ''); }

function chatMessages() {
  if (chat.owner !== chatOwner()) { chat.owner = chatOwner(); chat.messages = []; chat.busy = false; }
  return chat.messages;
}

// ----- 1. The data summary for Gemini (in English, names in both languages) -----
const STEP_NAMES = ['home morning (packed)', 'school entry', 'school exit', 'home afternoon'];
const EN_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// "07:10" (24-hour clock, for the assistant)
function clock(milliseconds) {
  const d = new Date(milliseconds);
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

function assistantContext() {
  const students = myStudents();
  const ids = students.map(s => s.id);
  const lines = ['Today is ' + today() + '.', 'Person asking: ' + roleText() + '.'];
  // The screen open behind the chat, so "this item" or "this child" makes sense
  const screen = currentScreen();
  const shown = screen.params && screen.params.sid ? Store.getStudent(screen.params.sid) : null;
  lines.push('Screen open now: ' + screen.name + (shown && canSee(shown) ? ' (about ' + shown.nameEn + ')' : '') + '.');
  lines.push('', 'Students:');

  students.forEach(function (s) {
    const family = s.parentId ? Store.getParent(s.parentId) : null;
    lines.push('- ' + s.nameEn + ' / ' + s.nameAr + ', class ' + (s.className || '?') +
      (family ? ', ' + family.nameEn : ''));
  });

  lines.push('', 'Daily records (newest first, last 14 days). For each item, the 4 checkpoints:');
  Store.getDates().slice(0, 14).forEach(function (date) {
    ids.forEach(function (id) {
      const day = Store.getStudentDay(date, id);
      const itemIds = Object.keys(day);
      if (!itemIds.length) return;
      lines.push(date + ' — ' + Store.getStudent(id).nameEn + ':');
      itemIds.forEach(function (itemId) {
        const item = findItem(itemId);
        const steps = itemProgress(day[itemId]).map((a, i) => STEP_NAMES[i] + '=' + a).join(', ');
        const times = day[itemId].times || {};
        const when = STEPS.map((step, i) => times[step.key] ? STEP_NAMES[i] + ' at ' + clock(times[step.key]) : '')
          .filter(Boolean).join(', ');
        lines.push('  * ' + item.en + ' / ' + item.ar + ': ' + steps +
          (when ? ' [times: ' + when + ']' : '') +
          (day[itemId].recovered ? ' (found again later)' : ''));
      });
    });
  });

  lines.push('', 'Lost & Found board (things teachers found):');
  const posts = Store.getFound();
  if (!posts.length) lines.push('- nothing posted');
  posts.forEach(function (p) {
    const owner = p.claimedBy ? Store.getStudent(p.claimedBy) : null;
    let status = p.returned ? 'returned to owner' : (owner ? 'claimed' : 'waiting for owner');
    // A parent only learns the name if the child is theirs
    if (owner && ids.includes(owner.id)) status += ' by ' + owner.nameEn;
    lines.push('- ' + (p.descEn || p.descAr) + ' (found ' + new Date(p.time).toISOString().slice(0, 10) + ', ' + status + ')');
  });

  // Timetable, bag weight and homework, typed in by the school (the trusted source)
  const todayDay = weekdayOf(today());
  lines.push('', 'School timetable (typed in by the school admin; school days are Sunday to Thursday):');
  Array.from(new Set(students.map(s => s.className).filter(Boolean))).forEach(function (c) {
    SCHOOL_DAYS.forEach(function (d) {
      const names = Store.getTimetable(c, d).map(id => Store.getSubject(id)).filter(Boolean)
        .map(sub => sub.en + ' / ' + sub.ar + ' (books ' + sub.grams + ' g)');
      lines.push('- class ' + c + ', ' + EN_DAYS[d] + (d === todayDay ? ' (today)' : '') + ': ' + (names.join('; ') || 'nothing entered'));
    });
  });
  lines.push('', 'Bag weight today (ESTIMATE from registered weights of books, empty bag and chosen items; there is NO weight sensor):');
  students.forEach(function (s) {
    if (!s.className) return;
    const estimate = estimateBag(s, todayDay, Object.keys(Store.getStudentDay(today(), s.id)));
    const measured = Store.getMeasured(today(), s.id);
    lines.push('- ' + s.nameEn + ': about ' + (estimate.total / 1000).toFixed(2) + ' kg' +
      (measured ? ', measured on a home scale: ' + (measured / 1000).toFixed(2) + ' kg' : '') +
      (s.bodyKg ? ', limit (10% of body weight): ' + (s.bodyKg / 10).toFixed(1) + ' kg' : ''));
  });
  lines.push('', 'Homework and tests (typed in by the teacher), due from today on:');
  const classes = students.map(s => s.className);
  const homework = Store.getHomework().filter(h => classes.includes(h.className) && h.due >= today());
  if (!homework.length) lines.push('- none');
  homework.forEach(function (h) {
    const sub = Store.getSubject(h.subjectId);
    lines.push('- class ' + h.className + ', ' + h.kind + ', ' + (sub ? sub.en + ' / ' + sub.ar : '?') +
      ', due ' + h.due + ' (' + EN_DAYS[weekdayOf(h.due)] + '): ' + (h.textEn || '') + ' / ' + (h.textAr || ''));
  });

  lines.push('', 'Meaning: done = confirmed, missing = not there at that checkpoint, ' +
    'pending = waiting for that check now, future = not reached yet.');
  return lines.join('\n');
}

// ----- Voice: push to talk (never always listening) -----
// The browser turns speech into text. Only the TEXT goes to our server.
const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition || null;
const VOICE_OK_KEY = 'muadh-voice-privacy-ok';
const voice = { listening: false, rec: null, heard: '', error: '', readAloud: false };

function micButton() {
  if (!SpeechRec) return ''; // this browser cannot turn speech into text
  return '<button class="btn ' + (voice.listening ? 'btn-danger' : 'btn-light') + ' mic-btn" type="button" onclick="pressMic()"' +
    ' aria-pressed="' + voice.listening + '" aria-label="' + esc(t(voice.listening ? 'micStop' : 'micStart')) + '"' +
    (chat.busy ? ' disabled' : '') + '>' + (voice.listening ? '⏹️' : '🎤') + '</button>';
}

function pressMic() {
  if (voice.listening) { if (voice.rec) voice.rec.stop(); return; }
  let agreed = false;
  try { agreed = localStorage.getItem(VOICE_OK_KEY) === '1'; } catch (e) { /* private window */ }
  if (agreed) { listen(); return; }
  // The first time: explain what happens to the voice
  openDialog('<h3 id="dialogTitle" class="dialog-text">' + esc(t('voicePrivacyTitle')) + '</h3>' +
    '<p class="hint">' + esc(t('voicePrivacyText')) + '</p>' +
    '<div class="dialog-buttons"><button class="btn btn-primary" onclick="agreeVoice()">🎤 ' + esc(t('voiceAgree')) + '</button>' +
    '<button class="btn btn-light" onclick="closeDialog()">' + esc(t('cancel')) + '</button></div>');
}

function agreeVoice() {
  try { localStorage.setItem(VOICE_OK_KEY, '1'); } catch (e) { /* it will just ask again next time */ }
  closeDialog();
  listen();
}

function listen() {
  const rec = new SpeechRec();
  rec.lang = currentLang === 'ar' ? 'ar-SA' : 'en-US';
  rec.interimResults = false;
  rec.continuous = false;      // one sentence, then it stops by itself
  rec.maxAlternatives = 1;
  voice.heard = ''; voice.error = '';
  rec.onresult = function (event) { voice.heard = event.results[0][0].transcript; };
  rec.onerror = function (event) { voice.error = event.error; };
  rec.onend = function () {
    voice.listening = false;
    voice.rec = null;
    if (voice.heard) {
      askAssistant(voice.heard, true);
    } else {
      if (voice.error && voice.error !== 'aborted') {
        toast(t(voice.error === 'not-allowed' || voice.error === 'service-not-allowed' ? 'micDenied' : 'micError'), 'warn');
      }
      redrawChat();
    }
  };
  voice.listening = true;
  voice.rec = rec;
  try { rec.start(); } catch (e) { voice.listening = false; voice.rec = null; toast(t('micError'), 'warn'); }
  redrawChat();
}

// Read an answer aloud. The voice is made on this device by the browser.
function speak(text) {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const line = new SpeechSynthesisUtterance(text);
  line.lang = /[\u0600-\u06FF]/.test(text) ? 'ar-SA' : 'en-US';
  window.speechSynthesis.speak(line);
}

function toggleReadAloud(box) {
  voice.readAloud = box.checked;
  if (!voice.readAloud && window.speechSynthesis) window.speechSynthesis.cancel();
}

// ----- 2. The floating chat (on every screen, after logging in) -----
let chatOpen = false;

// Add the round 🤖 button and the chat panel to the page once
document.body.insertAdjacentHTML('beforeend',
  '<button id="chatFab" class="chat-fab" type="button" onclick="openChat()" hidden>' +
  '<span aria-hidden="true">🤖</span> <span id="chatFabText"></span></button>' +
  '<section id="chatPanel" class="chat-panel" role="dialog" aria-labelledby="chatTitle" hidden>' +
  '<div class="chat-head"><h2 id="chatTitle" class="chat-title"></h2>' +
  '<button id="chatClose" class="chat-close" type="button" onclick="closeChat()">✕</button></div>' +
  '<div id="chatBody" class="chat-body"></div></section>');

function openChat() {
  chatOpen = true;
  updateChatUi();
  const box = document.getElementById('askBox');
  if (box) box.focus();
}

function closeChat() {
  if (voice.rec) voice.rec.abort();
  if (window.speechSynthesis) window.speechSynthesis.cancel();
  chatOpen = false;
  updateChatUi();
  document.getElementById('chatFab').focus();
}

// Show or hide the button and the panel, in the current language
function updateChatUi() {
  const loggedIn = !!currentRole();
  if (!loggedIn) chatOpen = false;
  const fab = document.getElementById('chatFab');
  fab.hidden = !loggedIn || chatOpen;
  document.getElementById('chatFabText').textContent = t('assistant');
  document.getElementById('chatPanel').hidden = !chatOpen;
  document.getElementById('chatTitle').textContent = '🤖 ' + t('assistant');
  document.getElementById('chatClose').setAttribute('aria-label', t('closeChat'));
  if (chatOpen) drawChat();
}

// Draw the messages, keeping anything already typed in the box
function drawChat() {
  const oldBox = document.getElementById('askBox');
  const typed = oldBox ? oldBox.value : '';
  const hadFocus = oldBox && document.activeElement === oldBox;
  const messages = chatMessages();

  let html = '<p class="hint">' + esc(t('assistantHint')) + '</p>' +
    '<div class="chat" id="chatLog" aria-live="polite">';
  if (!messages.length) {
    html += '<div class="chat-suggest">' +
      ['suggest1', 'suggest2', 'suggest3'].map(key =>
        '<button class="chip" type="button" onclick="askAssistant(t(\'' + key + '\'))">' + esc(t(key)) + '</button>').join('') +
      '</div>';
  }
  messages.forEach(function (m) {
    html += '<div class="bubble bubble-' + m.from + (m.error ? ' bubble-error' : '') + '">' +
      '<span class="sr-only">' + esc(t(m.from === 'me' ? 'you' : 'helper')) + ': </span>' +
      '<span aria-hidden="true" class="bubble-who">' + (m.from === 'me' ? '🙂' : '🤖') + '</span>' +
      '<p dir="auto">' + esc(m.text) + '</p></div>';
  });
  if (chat.busy) {
    html += '<div class="bubble bubble-bot"><span aria-hidden="true" class="bubble-who">🤖</span>' +
      '<p class="muted">' + esc(t('thinking')) + '</p></div>';
  }
  if (voice.listening) html += '<p class="listening" role="status">' + esc(t('listening')) + '</p>';
  html += '</div>';

  html += '<form class="chat-form" onsubmit="sendQuestion(event)">' + micButton() +
    '<label class="sr-only" for="askBox">' + esc(t('askLabel')) + '</label>' +
    '<input id="askBox" class="pin-input chat-input" type="text" maxlength="300" autocomplete="off" dir="auto" ' +
    'placeholder="' + esc(t('askPlaceholder')) + '"' + (chat.busy ? ' disabled' : '') + '>' +
    '<button class="btn btn-primary" type="submit"' + (chat.busy ? ' disabled' : '') + '>' + esc(t('send')) + '</button>' +
    '</form>' +
    (window.speechSynthesis ? '<label class="read-aloud"><input type="checkbox" onchange="toggleReadAloud(this)"' +
      (voice.readAloud ? ' checked' : '') + '> 🔊 ' + esc(t('readAloud')) + '</label>' : '') +
    '<div class="row-between chat-foot"><p class="muted chat-note">ℹ️ ' + esc(t('assistantNote')) + '</p>' +
    (messages.length && !chat.busy ? '<button class="btn btn-light btn-small" type="button" onclick="clearChat()">🧹 ' +
      esc(t('clearChat')) + '</button>' : '') + '</div>';

  const body = document.getElementById('chatBody');
  body.innerHTML = html;
  const box = document.getElementById('askBox');
  box.value = typed;
  if (hadFocus && !chat.busy) box.focus({ preventScroll: true });
  body.scrollTop = body.scrollHeight; // newest message in view
}

function sendQuestion(event) {
  event.preventDefault();
  const box = document.getElementById('askBox');
  const question = box ? box.value : '';
  if (box) box.value = '';
  askAssistant(question);
}

function clearChat() { chatMessages().length = 0; drawChat(); document.getElementById('askBox').focus(); }

// Draw the chat again after a new message, with the cursor back in the box
function redrawChat() {
  if (!chatOpen) return;
  drawChat();
  const box = document.getElementById('askBox');
  if (box && !chat.busy) box.focus({ preventScroll: true });
}

// Every time a screen is drawn (new screen, language, login, logout), update the chat too
const drawScreen = render;
render = function (goToTop) {
  drawScreen(goToTop);
  updateChatUi();
};

// Escape closes the chat
document.addEventListener('keydown', function (event) {
  if (event.key === 'Escape' && chatOpen) closeChat();
});

updateChatUi();

// ----- 3. Asking Gemini (through our server) -----
async function askAssistant(question, byVoice) {
  question = String(question || '').trim();
  if (!question || chat.busy) return;
  const messages = chatMessages();
  const owner = chat.owner;
  messages.push({ from: 'me', text: question });
  chat.busy = true;
  redrawChat();

  let answer, failed = false;
  try {
    // Give up after 30 seconds so the chat never gets stuck
    const timer = new AbortController();
    setTimeout(() => timer.abort(), 30000);
    const response = await fetch(ASSISTANT_URL, {
      method: 'POST',
      signal: timer.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: question, lang: currentLang, context: assistantContext() }),
    });
    const result = await response.json().catch(() => ({}));
    if (response.ok && result.answer) {
      answer = result.answer;
    } else {
      failed = true;
      answer = result.error === 'nokey' ? t('assistantNoKey')
        : (result.status === 429 ? t('assistantBusy') : t('assistantError'));
    }
  } catch (error) {
    failed = true;
    answer = t('assistantError');
  }

  // If someone logged out while waiting, throw the answer away
  if (chat.owner !== owner) return;
  messages.push({ from: 'bot', text: answer, error: failed });
  chat.busy = false;
  // A spoken question gets a spoken answer (helpful for children who cannot see the screen well)
  if (byVoice || voice.readAloud) speak(answer);
  redrawChat();
}
