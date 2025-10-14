// -------- DOM Elements --------
const list = document.getElementById('preferenceList');
const pinnedSection = document.getElementById('pinnedPreference');
const generateBtn = document.getElementById('generate');
const undoBtn = document.getElementById('undo');
const exportBtn = document.getElementById('export');
const importBtn = document.getElementById('import');
const importFile = document.getElementById('importFile');
const memoryToggle = document.getElementById('memoryToggle');
const sfxPop = document.getElementById('sfx-pop');
const sfxBoop = document.getElementById('sfx-boop');
const sfxChime = document.getElementById('sfx-chime');
const sacrificeBtn = document.getElementById('sacrifice');
const ritualOverlay = document.getElementById('ritualOverlay');
const sfxThunder = document.getElementById('sfx-thunder');
const sacCountEl = document.getElementById('sacCount');

const statsMostChanged = document.getElementById('mostChanged');
const statsLastChange = document.getElementById('lastChange');

let state = JSON.parse(localStorage.getItem('prefs-state')) || {
  log: [],
  pinnedId: null,
  memoryMode: 'Elephant',
  stats: { changesByCategory: {}, lastChangeISO: null }
};
// Backward-compatible defaults
state.stats = state.stats || { changesByCategory: {}, lastChangeISO: null };
if (typeof state.stats.sacrifices !== 'number') state.stats.sacrifices = 0;

let historyStack = [];

const OPTIONS = {
  Process: ['Keep the Monday Checklist lean!', 'More details in Monday Checklist, please', 'Prioritise Improvement Hub', 'No 1% Meetings', 'More 1% Meetings!!!!!'],
  Tools: ['Switch to React', 'Only Native development from now on', 'Adopt new code linter', 'Return to old editor', 'More engineers!', 'Please only use Coda', 'Please DON\'T use Coda for that',
    'Use Notion for docs', 'Use Google Docs for docs', 'Try Obsidian for notes', 'Use Figma for design', 'Use Canva for design', 'Use Photoshop for design', 'Use Illustrator for design', 'Use Affinity for design'],
  Meetings: ['Standups at 9:15', 'Async updates only', 'Cameras on', 'OK, cameras off, only sometimes', 'More 1:1s', 'Fewer 1:1s', 'No meetings before 10am', 'No meetings after 4pm', 'Weekly all-hands', 'Bi-weekly all-hands', 'Monthly all-hands', 'No all-hands', 'More team socials', 'Less team socials'],
  Comms: ['Use WhatsApp', 'DM before email', 'Email before DM', 'Thread everything', 'Call if urgent', 'NO calls, please', 'DO NOT Thread things', 'Use GIFs more often', 'Use GIFs less often'],
  Snack: ['Tea > Coffee', 'Back to Coffee', 'Matcha week', 'Fruit only', 'No breakfast', 'More chocolate, please', 'Less chocolate, please', 'Vegan snacks only', 'Gluten-free snacks only', 'More savory snacks', 'More sweet snacks'],
  Other: ['Open to chat day', 'Quiet hours 2–4pm', 'No meetings after 4']
};
const REASONS = [
  'We felt nostalgic.', 'For science!', 'Classic comeback.', 'Because I just want to.', 'I changed my mind.', 'The stars aligned.', 'It\'s 2026!', 'New year, new me.', 'I read an article about it.', 'My cat Meepie suggested it.',
  'Efficiency 200%', 'Nathasjja is an idiot',  'Mercury is in retrograde.', 'AI said so.', 'It sparked joy.', 'Jamie said this is better', 'I was bored.', 'Just trying it out.', 'I need a change.', 'It feels right.', 'Why not?', 'I\'m feeling adventurous.', 'It\'s a vibe.', 'I saw it in a movie.', 'It\'s trending.', 'Everyone\'s doing it.', 'I had a dream about it.', 'It\'s on my bucket list.', 
  'Nathasjja keeps changing it', 'I want to keep things fresh', 'I read a blog post about it', 'It\'s a classic', 'I want to be different', 'It\'s a personal challenge', 'I\'m following a trend', 'It\'s a spontaneous decision', 'I want to surprise myself', 'It\'s a spiritual choice'
];

// -------- Utility functions --------
function uuid() {
  return '_' + Math.random().toString(36).substring(2, 9);
}
function save() {
  localStorage.setItem('prefs-state', JSON.stringify(state));
}
function timeAgo(date) {
  if (!date) return 'Never';
  const diff = (Date.now() - new Date(date)) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} hrs ago`;
  return `${Math.floor(diff / 86400)} days ago`;
}

// -------- Rendering --------
function renderLog(filter = 'All') {
  list.innerHTML = '';
  let filtered = state.log;
  if (filter !== 'All') filtered = state.log.filter(x => x.category === filter);
  filtered.forEach(item => {
    const li = document.createElement('li');
    li.className = 'log-item';
    li.innerHTML = `
      <div>
        <div class="item-title">${item.title}</div>
        <div class="item-meta">${item.category} • ${item.reason}</div>
      </div>
      <div class="item-actions">
        <button class="btn-pin" data-id="${item.id}">Pin</button>
        <button class="btn-remove" data-id="${item.id}">✕</button>
      </div>`;
    list.appendChild(li);
  });
}

function renderPinned() {
  const pinned = state.log.find(x => x.id === state.pinnedId);
  if (!pinned) {
    pinnedSection.textContent = 'No preference pinned yet.';
    pinnedSection.classList.add('empty');
    return;
  }
  pinnedSection.classList.remove('empty');
  pinnedSection.innerHTML = `<span>📍</span><div><strong>${pinned.title}</strong><br><small>${pinned.category} • ${pinned.reason}</small></div>`;
}

function renderStats() {
  const entries = Object.entries(state.stats.changesByCategory || {});
  const top = entries.sort((a,b)=>b[1]-a[1])[0];
  statsMostChanged.textContent = `Most changed category: ${top ? top[0] : 'N/A'}`;
  statsLastChange.textContent = `Last change: ${timeAgo(state.stats.lastChangeISO)}`;
  if (sacCountEl) sacCountEl.textContent = `Sacrifices performed: ${state.stats.sacrifices || 0}`;
}


// -------- Actions --------
function addPreference() {
  const cats = Object.keys(OPTIONS);
  const cat = cats[Math.floor(Math.random() * cats.length)];
  const title = OPTIONS[cat][Math.floor(Math.random() * OPTIONS[cat].length)];
  const reason = REASONS[Math.floor(Math.random() * REASONS.length)];
  const newPref = { id: uuid(), dateISO: new Date().toISOString(), title, category: cat, reason };
  state.log.unshift(newPref);
  state.stats.lastChangeISO = newPref.dateISO;
  state.stats.changesByCategory[cat] = (state.stats.changesByCategory[cat]||0) + 1;
  save();
  sfxPop.play();
  renderLog();
  renderStats();
  const li = list.firstElementChild; if(li) li.classList.add('new');
  historyStack.push({action:'add', data:newPref});
}

function pinPreference(id) {
  const prev = state.pinnedId;
  state.pinnedId = id;
  save();
  renderPinned();
  historyStack.push({action:'pin', data:prev});
}

function removePreference(id) {
  state.log = state.log.filter(x => x.id !== id);
  if (state.pinnedId === id) state.pinnedId = null;
  save();
  renderLog();
  renderPinned();
}

function undo() {
  const last = historyStack.pop();
  if (!last) return;
  if (last.action === 'add') {
    state.log = state.log.filter(x => x.id !== last.data.id);
  }
  if (last.action === 'pin') {
    state.pinnedId = last.data || null;
  }
  save();
  renderLog();
  renderPinned();
}

function performSacrifice(){
  // Guard against spamming
  if (sacrificeBtn.hasAttribute('disabled')) return;

  // increment counter + save
  state.stats.sacrifices = (state.stats.sacrifices || 0) + 1;
  save();
  renderStats();

  // play sound + flash
  try { sfxThunder && sfxThunder.play(); } catch {}
  document.body.classList.add('flash-effect');

  // show overlay briefly
  ritualOverlay.classList.remove('hidden');

  // cooldown UI
  sacrificeBtn.setAttribute('disabled', 'true');

  setTimeout(()=>{
    ritualOverlay.classList.add('hidden');
    document.body.classList.remove('flash-effect');
  }, 1100);

  // re-enable button after a short cooldown
  setTimeout(()=>{
    sacrificeBtn.removeAttribute('disabled');
  }, 2500);
}
if (sacrificeBtn) sacrificeBtn.addEventListener('click', performSacrifice);

// Easter egg: press "s" to sacrifice (unless typing in input)
document.addEventListener('keydown', (e)=>{
  const el = document.activeElement;
  const isTyping = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA');
  if (!isTyping && e.key.toLowerCase() === 's') performSacrifice();
});

// Memory Mode toggle
function toggleMemory() {
  if (memoryToggle.checked) {
    state.memoryMode = 'Forgetful';
    sfxBoop.play();
    pinnedSection.classList.add('hidden');
  } else {
    state.memoryMode = 'Elephant';
    sfxChime.play();
    pinnedSection.classList.remove('hidden');
  }
  save();
}

// Export / Import
function exportJSON() {
  const blob = new Blob([JSON.stringify(state,null,2)], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'preferences.json';
  a.click(); URL.revokeObjectURL(url);
}

function importJSON(file) {
  const reader = new FileReader();
  reader.onload = e => {
    try{
      const imported = JSON.parse(e.target.result);
      if(imported.log){
        const ids = new Set(state.log.map(x=>x.id));
        imported.log.forEach(x=>{if(!ids.has(x.id)) state.log.push(x);});
      }
      save(); renderLog(); renderPinned(); renderStats();
    }catch(err){alert('Invalid file');}
  };
  reader.readAsText(file);
}

// -------- Event Listeners --------
generateBtn.addEventListener('click', addPreference);
undoBtn.addEventListener('click', undo);
exportBtn.addEventListener('click', exportJSON);
importBtn.addEventListener('click', ()=>importFile.click());
importFile.addEventListener('change', e=>{
  if(e.target.files.length) importJSON(e.target.files[0]);
});
memoryToggle.addEventListener('change', toggleMemory);
list.addEventListener('click', e=>{
  const id = e.target.dataset.id;
  if(e.target.classList.contains('btn-pin')) pinPreference(id);
  if(e.target.classList.contains('btn-remove')) removePreference(id);
});

document.querySelectorAll('.filter').forEach(btn=>{
  btn.addEventListener('click',()=>{
    document.querySelectorAll('.filter').forEach(f=>f.classList.remove('active'));
    btn.classList.add('active');
    renderLog(btn.dataset.category);
  });
});

// Init
renderLog();
renderPinned();
renderStats();
memoryToggle.checked = state.memoryMode === 'Forgetful';
if(memoryToggle.checked) pinnedSection.classList.add('hidden');

// Keyboard shortcuts
document.addEventListener('keydown', e=>{
  if(e.ctrlKey && e.key==='z') undo();
  if(e.key==='Enter') addPreference();
});
