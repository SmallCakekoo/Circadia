// =============================================
//  STC – Circadian Transition System  v2
// =============================================

const DAY_SHORT  = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const DAY_MINI   = ['M','T','W','Th','F','Sa','Su'];
const SOUND_NAMES = { natura:'Nature', rain:'Soft Rain', energy:'Morning Energy' };
const SOUND_IDS   = ['natura','rain','energy'];

// ---- GLOBAL SETTINGS ----
const deviceSettings = {
  showClock: true
};

// ---- PROFILE STATE ----
const profileData = {
  class: {
    id:'class', name:'Class', emoji:'📚', tagline:'Weekdays',
    days:     [true,true,true,true,true,false,false],
    dayTimes: ['06:30','06:30','06:30','06:30','06:30','09:00','09:00'],
    light:75, volume:60, duration:20,
    sounds:['natura'], active:true,
    alarmSong: 0,
    songSounds: [],
    songs:[
      {title:'Morning Calm',    meta:'Ambient · 3:24', dur:'3:24'},
      {title:'Sunrise Breeze',  meta:'Nature · 4:10',  dur:'4:10'},
      {title:'Forest Waking',   meta:'Nature · 5:02',  dur:'5:02'}
    ]
  },
  dayoff: {
    id:'dayoff', name:'Day Off', emoji:'☀️', tagline:'Weekend',
    days:     [false,false,false,false,false,true,true],
    dayTimes: ['09:00','09:00','09:00','09:00','09:00','09:00','09:00'],
    light:45, volume:40, duration:30,
    sounds:['rain'], active:false,
    alarmSong: 0,
    songSounds: [],
    songs:[
      {title:'Rain on Leaves', meta:'Ambient · 6:12', dur:'6:12'},
      {title:'Soft River',     meta:'Nature · 4:44',  dur:'4:44'}
    ]
  },
  gym: {
    id:'gym', name:'Gym', emoji:'🏋️', tagline:'Tue & Thu',
    days:     [false,true,false,true,false,false,false],
    dayTimes: ['05:45','05:45','05:45','05:45','05:45','05:45','05:45'],
    light:90, volume:80, duration:15,
    sounds:['energy'], active:false,
    alarmSong: 0,
    songSounds: [],
    songs:[
      {title:'Energy Boost',  meta:'Beats · 3:55',  dur:'3:55'},
      {title:'Power Up',      meta:'Beats · 4:20',  dur:'4:20'},
      {title:'Morning Drive', meta:'Upbeat · 3:10', dur:'3:10'}
    ]
  }
};

let currentProfile = null;
const profileOrder = ['class','dayoff','gym'];

// ============================================================
//  NAVIGATION
// ============================================================
const ALL_SCREENS = ['home','profiles','edit','analytics','settings'];
const NAV_SCREENS = ['home','profiles','analytics','settings'];

function goToScreen(name) {
  ALL_SCREENS.forEach(s => document.getElementById('screen-'+s)?.classList.remove('active'));
  const t = document.getElementById('screen-'+name);
  if (t) { t.classList.add('active'); t.scrollTop = 0; }
  const nav = name === 'edit' ? 'profiles' : name;
  NAV_SCREENS.forEach(s => document.getElementById('nav-'+s)?.classList.remove('active'));
  document.getElementById('nav-'+nav)?.classList.add('active');
  
  // Update toggle in settings when going there
  if (name === 'settings') {
    const toggle = document.getElementById('toggle-device-clock');
    if (toggle) toggle.checked = deviceSettings.showClock;
  }

  // Update lists when going home
  if (name === 'home') {
    renderSongsListHome();
  }
  
  lucide.createIcons();
}

// ============================================================
//  OPEN PROFILE → populate Edit screen
// ============================================================
function openProfile(id) {
  currentProfile = id;
  const p = profileData[id];

  // Header
  const hName = document.getElementById('edit-header-name');
  const hSub  = document.getElementById('edit-header-sub');
  if (hName) hName.textContent = 'Edit Profile';
  if (hSub)  hSub.textContent  = p.emoji + ' ' + p.name + ' · ' + p.tagline;

  // Day picker
  const chips = document.querySelectorAll('#day-picker-edit .day-pick-item');
  chips.forEach((chip, i) => chip.classList.toggle('active', p.days[i]));

  updateDayHint();
  renderDayTimes();

  // Sliders
  setSlider('light', p.light);
  setSlider('vol',   p.volume);
  setSlider('dur',   p.duration);

  // Main time display (first active day)
  const fi = p.days.findIndex(d=>d);
  renderMainTime(fi >= 0 ? p.dayTimes[fi] : '06:00');

  // Sounds
  renderSoundUI();

  // Alarm Song Picker
  renderAlarmSongList();

  goToScreen('edit');
}

// ---- MAIN TIME DISPLAY ----
function renderMainTime(t24) {
  const [h, m] = t24.split(':');
  const hNum   = parseInt(h, 10);
  const isPM   = hNum >= 12;
  const h12    = hNum === 0 ? 12 : hNum > 12 ? hNum-12 : hNum;
  const hEl = document.getElementById('edit-hour');
  const mEl = document.getElementById('edit-min');
  if (hEl) hEl.textContent = String(h12).padStart(2,'0');
  if (mEl) mEl.textContent = m;
  // AM/PM buttons
  ['edit-am','edit-pm'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    const isActive = id === 'edit-am' ? !isPM : isPM;
    el.style.background   = isActive ? 'rgba(255,104,1,0.15)' : 'var(--glass-bg)';
    el.style.borderColor  = isActive ? 'rgba(255,104,1,0.3)'  : 'rgba(255,255,255,0.12)';
    el.style.color        = isActive ? 'var(--orange)'        : 'var(--text-muted)';
  });
}

// ============================================================
//  PER-DAY TIMES
// ============================================================
function renderDayTimes() {
  const list = document.getElementById('day-times-list');
  if (!list || !currentProfile) return;
  const p = profileData[currentProfile];
  const active = p.days.map((on,i) => ({on,i})).filter(d=>d.on);

  if (!active.length) {
    list.innerHTML = '<p style="font-size:13px;color:var(--text-muted);text-align:center;padding:8px 0">No active days selected</p>';
    return;
  }
  list.innerHTML = active.map(({i}) => `
    <div class="day-time-row">
      <span class="day-time-label">${DAY_SHORT[i]}</span>
      <input class="day-time-input" type="time" value="${p.dayTimes[i]}"
        data-day="${i}" onchange="onDayTimeChange(${i},this.value)">
    </div>`).join('');
}

function onDayTimeChange(idx, val) {
  if (!currentProfile) return;
  profileData[currentProfile].dayTimes[idx] = val;
  const fi = profileData[currentProfile].days.findIndex(d=>d);
  if (fi === idx || fi < 0) renderMainTime(val);
}

// ---- DAY HINT ----
function updateDayHint() {
  const chips = document.querySelectorAll('#day-picker-edit .day-pick-item');
  const hint  = document.getElementById('day-hint');
  if (!hint) return;
  const active = [...chips].map((c,i) => c.classList.contains('active') ? DAY_SHORT[i] : null).filter(Boolean);
  hint.textContent = active.length ? active.join(' · ') : 'No days selected';
}

// ---- TOGGLE DAY ----
function toggleDay(el) {
  el.classList.toggle('active');
  if (currentProfile) {
    const chips = [...document.querySelectorAll('#day-picker-edit .day-pick-item')];
    profileData[currentProfile].days[chips.indexOf(el)] = el.classList.contains('active');
  }
  updateDayHint();
  renderDayTimes();
}

// ============================================================
//  SLIDERS
// ============================================================
function setSlider(type, value) {
  const cfg = {
    light:{valId:'light-val',fillId:'light-fill',sliderId:'light-slider',suffix:'%',   min:0, max:100},
    vol:  {valId:'vol-val',  fillId:'vol-fill',  sliderId:'vol-slider',  suffix:'%',   min:0, max:100},
    dur:  {valId:'dur-val',  fillId:'dur-fill',  sliderId:'dur-slider',  suffix:' min',min:5, max:30}
  }[type];
  if (!cfg) return;
  document.getElementById(cfg.sliderId).value = value;
  updateSlider(type, value);
}

function updateSlider(type, value) {
  const cfg = {
    light:{valId:'light-val',fillId:'light-fill',suffix:'%',   min:0, max:100},
    vol:  {valId:'vol-val',  fillId:'vol-fill',  suffix:'%',   min:0, max:100},
    dur:  {valId:'dur-val',  fillId:'dur-fill',  suffix:' min',min:5, max:30}
  }[type];
  if (!cfg) return;
  const el = document.getElementById(cfg.valId);
  const fl = document.getElementById(cfg.fillId);
  if (el) el.textContent = value + cfg.suffix;
  const pct = ((value - cfg.min) / (cfg.max - cfg.min)) * 100;
  if (fl) fl.style.width = pct + '%';
}

// ============================================================
//  SOUND TOGGLE (multi-select)
// ============================================================
function toggleSound(id) {
  if (!currentProfile) return;
  const sounds = profileData[currentProfile].sounds;
  const idx    = sounds.indexOf(id);
  if (idx >= 0) { if (sounds.length > 1) sounds.splice(idx,1); }
  else          { sounds.push(id); }
  renderSoundUI();
}

function renderSoundUI() {
  if (!currentProfile) return;
  const sounds = profileData[currentProfile].sounds;
  SOUND_IDS.forEach(id => {
    document.getElementById('sound-'+id)?.classList.toggle('selected', sounds.includes(id));
  });
}

// ============================================================
//  ALARM SONG PICKER
// ============================================================
function renderAlarmSongList() {
  const list = document.getElementById('alarm-song-list');
  const nameLabel = document.getElementById('alarm-song-name');
  if (!list || !currentProfile) return;
  const p = profileData[currentProfile];
  const songs = p.songs;
  
  if (nameLabel) nameLabel.textContent = songs[p.alarmSong] ? songs[p.alarmSong].title : 'None';
  
  list.innerHTML = songs.map((s, i) => `
    <div class="alarm-song-item ${p.alarmSong === i ? 'selected' : ''}" onclick="selectAlarmSong(${i})">
      <div class="song-radio"></div>
      <div class="alarm-song-name-text">${s.title}</div>
    </div>`).join('');
}

function selectAlarmSong(index) {
  if (!currentProfile) return;
  profileData[currentProfile].alarmSong = index;
  renderAlarmSongList();
}

// ============================================================
//  SONGS LIST (HOME)
// ============================================================
function renderSongsListHome() {
  const list  = document.getElementById('songs-list-home');
  const count = document.getElementById('songs-count-home');
  if (!list) return;

  const activeId = profileOrder.find(id => profileData[id].active);
  if (!activeId) return;
  const p = profileData[activeId];
  const songs = p.songs;

  if (count) count.textContent = songs.length + ' track' + (songs.length !== 1 ? 's' : '');
  
  if (!songs.length) {
    list.innerHTML = '<p style="font-size:13px;color:var(--text-muted);text-align:center;padding:12px 0">No songs found</p>';
    return;
  }

  list.innerHTML = songs.map((s, i) => {
    const isAlarm = p.alarmSong === i;
    const isSound = p.songSounds.includes(i);
    
    return `
      <div class="song-item">
        <div class="song-num">${i+1}</div>
        <div class="song-info">
          <div class="song-title">${s.title}</div>
          <div class="song-meta">${s.meta}</div>
        </div>
        <div class="song-actions">
          <div class="song-action-btn ${isAlarm ? 'active-alarm' : ''}" 
               title="Mark as Alarm" 
               onclick="toggleHomeSongAction(${i}, 'alarm')">
            <i data-lucide="bell" width="14" height="14"></i>
          </div>
          <div class="song-action-btn ${isSound ? 'active-sound' : ''}" 
               title="Mark as Sound" 
               onclick="toggleHomeSongAction(${i}, 'sound')">
            <i data-lucide="music" width="14" height="14"></i>
          </div>
        </div>
      </div>`;
  }).join('');
  
  lucide.createIcons();
}

function toggleHomeSongAction(index, type) {
  const activeId = profileOrder.find(id => profileData[id].active);
  if (!activeId) return;
  const p = profileData[activeId];

  if (type === 'alarm') {
    p.alarmSong = index;
  } else {
    const sIdx = p.songSounds.indexOf(index);
    if (sIdx >= 0) p.songSounds.splice(sIdx, 1);
    else p.songSounds.push(index);
  }

  renderSongsListHome();
  renderAllCards(); // update labels
}

// ============================================================
//  SAVE PROFILE
// ============================================================
function saveProfile() {
  if (!currentProfile) return;
  const p = profileData[currentProfile];

  p.light    = +document.getElementById('light-slider').value;
  p.volume   = +document.getElementById('vol-slider').value;
  p.duration = +document.getElementById('dur-slider').value;

  document.querySelectorAll('#day-times-list .day-time-input').forEach(inp => {
    p.dayTimes[+inp.dataset.day] = inp.value;
  });

  renderAllCards();
  updateActiveChip();
  updateCountdown();

  // Flash save button green
  const btn = document.querySelector('#screen-edit .btn-primary');
  if (btn) {
    const orig = btn.textContent;
    btn.textContent       = '✓ Saved!';
    btn.style.background  = 'linear-gradient(135deg,#22c55e,#16a34a)';
    btn.style.boxShadow   = '0 8px 24px rgba(34,197,94,0.35)';
    setTimeout(() => {
      btn.textContent     = orig;
      btn.style.background = '';
      btn.style.boxShadow  = '';
    }, 1600);
  }
  setTimeout(() => goToScreen('profiles'), 500);
}

// ============================================================
//  RE-RENDER PROFILE CARDS
// ============================================================
function renderAllCards() { profileOrder.forEach(renderCard); }

function renderCard(id) {
  const card = document.getElementById('card-'+id);
  if (!card) return;
  const p = profileData[id];
  const fi = p.days.findIndex(d=>d);
  const t  = fi >= 0 ? p.dayTimes[fi] : '—';
  const [hh,mm] = t.includes(':') ? t.split(':') : ['0','00'];
  const hNum = parseInt(hh, 10);
  const h12  = hNum === 0 ? 12 : hNum > 12 ? hNum-12 : hNum;
  const t12  = h12 + ':' + mm + (hNum >= 12 ? ' PM' : ' AM');
  
  // Combine ambient sounds and marked songs for the label
  const ambientLabels = p.sounds.map(s => SOUND_NAMES[s]||s);
  const songLabels = p.songSounds.map(idx => p.songs[idx].title);
  const soundLabel = [...ambientLabels, ...songLabels].join(', ');

  card.innerHTML = `
    <div class="profile-card-header">
      <div class="profile-card-title">
        <div class="profile-emoji">${p.emoji}</div>
        <div>
          <div class="profile-name">${p.name}</div>
          <div class="profile-tagline">${p.tagline}</div>
        </div>
      </div>
      ${p.active ? '<div class="profile-badge">ACTIVE</div>' : ''}
    </div>
    <div class="day-schedule">
      ${DAY_MINI.map((d,i) => `<div class="day-chip ${p.days[i]?'active':''}">${d}</div>`).join('')}
    </div>
    <div class="profile-card-details">
      <div class="detail-item">
        <div class="detail-label">TIME</div>
        <div class="detail-value" style="font-size:13px">${t12}</div>
      </div>
      <div class="detail-item">
        <div class="detail-label">LIGHT</div>
        <div class="detail-value">${p.light}%</div>
        <div class="detail-bar"><div class="detail-bar-fill" style="width:${p.light}%"></div></div>
      </div>
      <div class="detail-item">
        <div class="detail-label">SOUND</div>
        <div class="detail-value" style="font-size:11px;line-height:1.3">${soundLabel}</div>
      </div>
    </div>`;
  card.onclick = () => openProfile(id);
}

// ---- HOME CHIP ----
function updateActiveChip() {
  const id = profileOrder.find(id => profileData[id].active);
  if (!id) return;
  const p   = profileData[id];
  const el  = document.querySelector('.chip-name');
  if (el) el.textContent = p.name;
  
  // Also refresh songs list on home when chip changes
  renderSongsListHome();
}

// ============================================================
//  HERO CIRCLE ANIMATION
// ============================================================
function animateCircle() {
  const glowArc = document.querySelector('.hero-circle-svg circle:nth-child(2)');
  const mainArc = document.querySelector('.hero-circle-svg circle:nth-child(3)');
  if (!mainArc) return;
  const total = 2 * Math.PI * 100;
  const offset = total * 0.30;
  mainArc.style.strokeDashoffset = total;
  if (glowArc) glowArc.style.strokeDashoffset = total;
  setTimeout(() => {
    const tr = 'stroke-dashoffset 1.8s cubic-bezier(.4,0,.2,1)';
    mainArc.style.transition = tr; mainArc.style.strokeDashoffset = offset;
    if (glowArc) { glowArc.style.transition = tr; glowArc.style.strokeDashoffset = offset; }
  }, 300);
}

// ============================================================
//  WEEK BAR ANIMATION
// ============================================================
function animateWeekBars() {
  document.querySelectorAll('.week-bar-fill').forEach(fill => {
    const t = fill.style.height;
    fill.style.height = '0%';
    setTimeout(() => {
      fill.style.transition = 'height 0.7s cubic-bezier(.4,0,.2,1)';
      fill.style.height = t;
    }, 400 + Math.random() * 300);
  });
}

// ============================================================
//  COUNTDOWN TO NEXT ALARM
// ============================================================
function updateCountdown() {
  const el = document.getElementById('countdown-text');
  if (!el) return;

  const activeId = profileOrder.find(id => profileData[id].active);
  if (!activeId) { el.textContent = 'No active profile'; return; }

  const p  = profileData[activeId];
  const fi = p.days.findIndex(d => d);
  if (fi < 0) { el.textContent = 'No alarm set'; return; }

  const [ah, am] = p.dayTimes[fi].split(':').map(Number);
  const now   = new Date();
  const alarm = new Date(now);
  alarm.setHours(ah, am, 0, 0);
  if (alarm <= now) alarm.setDate(alarm.getDate() + 1); // next day

  const diffMin = Math.round((alarm - now) / 60000);
  const h = Math.floor(diffMin / 60);
  const m = diffMin % 60;

  let txt = '';
  if (h > 0 && m > 0) txt = `${h}h ${m}m to wake-up`;
  else if (h > 0)     txt = `${h}h to wake-up`;
  else if (m > 0)     txt = `${m}m to wake-up`;
  else                txt = 'Wake-up time!';
  el.textContent = txt;

  // Keep home alarm-time display in sync with active profile
  const h12  = ah === 0 ? 12 : ah > 12 ? ah - 12 : ah;
  const disp = String(h12).padStart(2,'0') + ':' + String(am).padStart(2,'0');
  const timeEl = document.querySelector('.alarm-time');
  if (timeEl) timeEl.textContent = disp;
}

// ============================================================
//  LIVE CLOCK
// ============================================================
function startClock() {
  const el = document.querySelector('.status-bar .time');
  if (!el) return;
  const tick = () => {
    const now = new Date();
    el.textContent = String(now.getHours()).padStart(2,'0') + ':' +
                     String(now.getMinutes()).padStart(2,'0');
  };
  tick();
  setInterval(tick, 30000);
}

// ============================================================
//  SMOOTH TRANSITIONS
// ============================================================
const styleEl = document.createElement('style');
styleEl.textContent = `
  .screen { transition:opacity .22s ease,transform .22s ease; opacity:0; transform:translateY(8px); }
  .screen.active { opacity:1; transform:translateY(0); }
`;
document.head.appendChild(styleEl);

// ============================================================
//  INIT
// ============================================================
window.addEventListener('DOMContentLoaded', () => {
  lucide.createIcons();
  renderAllCards();
  updateActiveChip();
  updateCountdown();
  setInterval(updateCountdown, 60000);
  animateCircle();
  animateWeekBars();
  startClock();
  
  // Render songs list on home initially
  renderSongsListHome();
});
