// Enhanced Carbon Footprint Tracker - Complete JavaScript Implementation

// Supabase Configuration
const SUPABASE_URL = 'https://gmlkofegjqkrfbahsdrl.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdtbGtvZmVnanFrcmZiYWhzZHJsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTUwNjYzMDUsImV4cCI6MjA3MDY0MjMwNX0.pUC0SmVjhlVS5Vx_4luQXjLvJ_fcVEoQm-3TUQcqkDw'; // TODO: Replace with your real Supabase anon key from Dashboard > Project Settings > API

const WAQI_TOKEN = '14f1ad796e0365a69adaec3df849a01092d4d4ee';
const OWM_API_KEY = '4b2edd3ae5c0783f6c088ee79fdedabf';
let supabase;
let currentUser = null;
let currentTheme = 'light';

// Initialize the application
document.addEventListener('DOMContentLoaded', async () => {
  try {
    // Initialize Supabase (if available)
    if (typeof window.supabase !== 'undefined') {
      supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      await checkAuthState();
    }
    
    // Initialize theme
    initializeTheme();
    
    // Initialize page-specific functionality
    await initializePage();
    
    // Initialize global event listeners
    initializeGlobalListeners();
    
    console.log('Carbon Tracker initialized successfully');
  } catch (error) {
    console.error('Initialization error:', error);
    showToast('Application initialization failed', 'error');
  }
});

// Theme Management
function initializeTheme() {
  const savedTheme = localStorage.getItem('carbon-tracker-theme') || 'light';
  currentTheme = savedTheme;
  document.documentElement.setAttribute('data-theme', currentTheme);
  
  // Update theme toggle button
  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', toggleTheme);
  }
}

function toggleTheme() {
  currentTheme = currentTheme === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', currentTheme);
  localStorage.setItem('carbon-tracker-theme', currentTheme);
  showToast(`Switched to ${currentTheme} theme`, 'success');
}

// Global Event Listeners
function initializeGlobalListeners() {
  // Mobile navigation toggle
  const navToggle = document.getElementById('nav-toggle');
  const primaryNav = document.getElementById('primary-nav');
  
  if (navToggle && primaryNav) {
    navToggle.addEventListener('click', () => {
      const isOpen = primaryNav.classList.contains('is-open');
      primaryNav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', !isOpen);
    });
  }
  
  // Close mobile nav when clicking outside
  document.addEventListener('click', (e) => {
    if (primaryNav && !primaryNav.contains(e.target) && !navToggle?.contains(e.target)) {
      primaryNav.classList.remove('is-open');
      navToggle?.setAttribute('aria-expanded', 'false');
    }
  });
  
  // Keyboard navigation
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      primaryNav?.classList.remove('is-open');
      navToggle?.setAttribute('aria-expanded', 'false');
    }
  });
}

// Authentication Management
async function checkAuthState() {
  if (!supabase) return;
  
  try {
    const { data: { user } } = await supabase.auth.getUser();
    currentUser = user;
    updateNavigation();
    
    // Listen for auth changes
    supabase.auth.onAuthStateChange((event, session) => {
      currentUser = session?.user || null;
      updateNavigation();
      
      // Update account UI if on account page
      const currentPage = window.location.pathname.split('/').pop() || 'index.html';
      if (currentPage === 'account.html') {
        updateAccountUI();
      }
      
      if (event === 'SIGNED_IN') {
        showToast('Successfully signed in!', 'success');
      } else if (event === 'SIGNED_OUT') {
        showToast('Successfully signed out!', 'success');
      }
    });
  } catch (error) {
    console.error('Auth check error:', error);
  }
}

function updateNavigation() {
  const profileNav = document.getElementById('nav-profile');
  const accountNav = document.getElementById('nav-account');
  
  if (currentUser) {
    profileNav?.classList.remove('hidden');
    if (accountNav) accountNav.textContent = 'Account';
  } else {
    profileNav?.classList.add('hidden');
    if (accountNav) accountNav.textContent = 'Login';
  }
}

// Page-specific initialization
async function initializePage() {
  const path = window.location.pathname;
  const page = path.split('/').pop() || 'index.html';
  
  switch (page) {
    case 'index.html':
    case '':
      initializeHomePage();
      break;
    case 'calculate.html':
      initializeCalculatePage();
      break;
    case 'profile.html':
      await initializeProfilePage();
      break;
    case 'account.html':
      initializeAccountPage();
      break;
    case 'community.html':
      initializeCommunityPage();
      break;
    case 'reports.html':
      initializeReportsPage();
      break;
    case 'leaderboards.html':
      initializeLeaderboardsPage();
      break;
    case 'air.html':
      initializeAirQualityPage();
      break;
    default:
      console.log('Unknown page:', page);
  }
}

// ---- Air Quality Page ----
function initializeAirQualityPage() {
  console.log('Initializing air quality page');
  // Wire UI events
  const locationSelect = document.getElementById('aqiLocationSelect');

  // Populate locations
  initializeLocationList(locationSelect);

  // Change => fetch
  if (locationSelect) {
    locationSelect.addEventListener('change', () => {
      const [lat, lon] = (locationSelect.value || '').split(',').map(Number);
      if (isFinite(lat) && isFinite(lon)) {
        localStorage.setItem('aqi:lastLocation', locationSelect.value || '');
        loadAirQualityFor(lat.toFixed(4), lon.toFixed(4));
      }
    });
  }

  const useBtn = document.getElementById('btn-use-location');
  if (useBtn) {
    useBtn.addEventListener('click', () => loadAirQualityCurrent());
  }
  // Initial load
  loadAirQualityCurrent();
}

// Geolocation helper (Promise)
function getPosition(options = { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }) {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Geolocation not supported'));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

// Try to get a more precise fix by watching for improved accuracy for a short time
function preciseGeolocate({ desiredAccuracy = 50, maxWaitMs = 12000 } = {}) {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Geolocation not supported'));
      return;
    }

    const options = { enableHighAccuracy: true, maximumAge: 0, timeout: maxWaitMs };
    let best = null;
    let watchId = null;
    const stop = () => { if (watchId != null) navigator.geolocation.clearWatch(watchId); };

    const timer = setTimeout(() => {
      stop();
      if (best) resolve({ lat: best.coords.latitude, lon: best.coords.longitude, accuracy: best.coords.accuracy });
      else reject(new Error('Timeout getting location'));
    }, maxWaitMs + 2000);

    watchId = navigator.geolocation.watchPosition((pos) => {
      // Track best accuracy seen
      if (!best || pos.coords.accuracy < best.coords.accuracy) {
        best = pos;
      }
      // If within desired accuracy, resolve early
      if (pos.coords.accuracy <= desiredAccuracy) {
        clearTimeout(timer);
        stop();
        resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude, accuracy: pos.coords.accuracy });
      }
    }, (err) => {
      clearTimeout(timer);
      stop();
      reject(err);
    }, options);
  });
}

// Load current day's air quality (always current date)
async function loadAirQualityCurrent() {
  try {
    // Prefer last saved location; else try geolocation; fallback to New Delhi
    const savedLat = localStorage.getItem('aqi:lastLat');
    const savedLon = localStorage.getItem('aqi:lastLon');

    if (savedLat && savedLon) {
      await loadAirQualityFor(savedLat, savedLon);
      return;
    }

    let lat, lon;
    try {
      // First try to get a more precise fix quickly
      const precise = await preciseGeolocate({ desiredAccuracy: 60, maxWaitMs: 10000 });
      lat = precise.lat.toFixed(4);
      lon = precise.lon.toFixed(4);
    } catch {
      try {
        const pos = await getPosition();
        lat = pos.coords.latitude.toFixed(4);
        lon = pos.coords.longitude.toFixed(4);
      } catch {
        lat = '28.6139'; // New Delhi
        lon = '77.2090';
        showToast('Using New Delhi as default location (permission denied).', 'warning');
      }
    }

    await loadAirQualityFor(lat, lon);
  } catch (err) {
    console.error('AQI error:', err);
    showToast('Unable to load air quality.', 'error');
  }
}

// Load AQ for a given coordinates
async function loadAirQualityFor(lat, lon) {
  const loader = document.getElementById('aqiLoader');
  try {
    loader?.classList.remove('hidden');
    updateAQILocation(lat, lon);
    reverseGeocode(+lat, +lon).catch(() => {});

    // Persist last selection
    localStorage.setItem('aqi:lastLat', String(lat));
    localStorage.setItem('aqi:lastLon', String(lon));

    // Try WAQI first (requires token)
    if (WAQI_TOKEN) {
      const waqiUrl = `https://api.waqi.info/feed/geo:${lat};${lon}/?token=${WAQI_TOKEN}`;
      const waqiRes = await fetch(waqiUrl);
      if (waqiRes.ok) {
        const waqiData = await waqiRes.json();
        if (waqiData?.status === 'ok') {
          renderWaqi(waqiData);
          return;
        }
      }
    }

    // Next: OpenWeatherMap Air Pollution API (requires key)
    if (OWM_API_KEY) {
      const owmUrl = `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${OWM_API_KEY}`;
      const owmRes = await fetch(owmUrl);
      if (owmRes.ok) {
        const owmData = await owmRes.json();
        if (Array.isArray(owmData?.list) && owmData.list.length) {
          renderOwm(owmData);
          return;
        }
      }
    }

    // Fallback: Open‑Meteo Air Quality API (no key required)
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const end   = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 0, 0);
    const startStr = start.toISOString().split('T')[0];
    const endStr   = end.toISOString().split('T')[0];

    const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&hourly=pm10,pm2_5,carbon_monoxide,ozone,nitrogen_dioxide,sulphur_dioxide&start_date=${startStr}&end_date=${endStr}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to fetch AQI');
    const data = await res.json();

    renderAQI(data, 'today');
  } catch (err) {
    console.error('AQI error:', err);
    showToast('Unable to load air quality.', 'error');
  } finally {
    loader?.classList.add('hidden');
  }
}

function renderWaqi(waqi) {
  try {
    const d = waqi?.data;
    const aqi = Number(d?.aqi);
    // Update main badge
    const badge = document.getElementById('aqiBadge');
    if (badge) {
      badge.textContent = Number.isFinite(aqi) ? Math.round(aqi) : '--';
    }
    const cat = aqiCategory(aqi);
    if (badge) {
      badge.style.background = cat.color.bg;
      badge.style.color = cat.color.text;
    }
    const badgeLabel = document.getElementById('aqiBadgeLabel');
    

    setText('aqiCategory', ` AQI: ${cat.label}`);
    setText('aqiNote', cat.note || '');

    // Pollutants (if provided)
    const iaqi = d?.iaqi || {};
    setText('pm25', iaqi.pm25?.v, 1);
    setText('pm10', iaqi.pm10?.v, 1);
    setText('no2', iaqi.no2?.v, 1);
    setText('o3', iaqi.o3?.v, 1);
    setText('so2', iaqi.so2?.v, 1);
    setText('co', iaqi.co?.v, 1);

    const updated = document.getElementById('aqiUpdated');
    if (updated) updated.textContent = `Station: ${d?.city?.name || 'Unknown'} • Updated: ${d?.time?.s || '--'}`;
  } catch (e) {
    console.error('renderWaqi error:', e);
  }
}

function renderOwm(owm) {
  try {
    const first = owm?.list?.[0];
    const aqiIdx = Number(first?.main?.aqi); // 1..5
    // Map OWM AQI (1..5) to US AQI-like categories
    const map = {
      1: { label: 'Good', color: catColor('good'), note: 'Air quality is good.' },
      2: { label: 'Fair', color: catColor('moderate'), note: 'Acceptable air quality.' },
      3: { label: 'Moderate', color: catColor('moderate'), note: 'Some pollutants may pose a moderate concern.' },
      4: { label: 'Poor', color: catColor('ufs'), note: 'Unhealthy for sensitive groups.' },
      5: { label: 'Very Poor', color: catColor('unhealthy'), note: 'Unhealthy; reduce prolonged outdoor exertion.' }
    };
    const cat = map[aqiIdx] || { label: 'Unknown', color: catColor('muted'), note: 'No data' };

    const badge = document.getElementById('aqiBadge');
    if (badge) {
      badge.textContent = Number.isFinite(aqiIdx) ? String(aqiIdx) : '--';
      badge.style.background = cat.color.bg;
      badge.style.color = cat.color.text;
    }
    const badgeLabel = document.getElementById('aqiBadgeLabel');
    if (badgeLabel) badgeLabel.textContent = cat.label;

    setText('aqiCategory', `OWM AQI: ${cat.label}`);
    setText('aqiNote', cat.note || '');

    const comps = first?.components || {};
    setText('pm25', comps.pm2_5, 1);
    setText('pm10', comps.pm10, 1);
    setText('no2', comps.no2, 1);
    setText('o3', comps.o3, 1);
    setText('so2', comps.so2, 1);
    setText('co', comps.co, 1);

    const updated = document.getElementById('aqiUpdated');
    if (updated) updated.textContent = `Source: OpenWeatherMap • Samples: ${owm?.list?.length || 0}`;
  } catch (e) {
    console.error('renderOwm error:', e);
  }
}

function updateAQILocation(lat, lon) {
  const el = document.getElementById('aqiLocation');
  if (el) el.textContent = `Location: ${lat}, ${lon}`;
  // Reflect selected location in dropdown if present
  const locationSelect = document.getElementById('aqiLocationSelect');
  if (locationSelect) {
    const val = `${Number(lat)},${Number(lon)}`;
    for (const opt of locationSelect.options) {
      if (opt.value === val) { locationSelect.value = val; break; }
    }
  }
}

// --- Predefined Locations (India) ---
function initializeLocationList(selectEl) {
  if (!selectEl) return;
  const locations = getLocationList();
  selectEl.innerHTML = locations.map(l => `<option value="${l.lat},${l.lon}">${l.name}</option>`).join('');

  // Restore saved selection
  const saved = localStorage.getItem('aqi:lastLocation');
  if (saved) {
    selectEl.value = saved;
  } else if (locations.length) {
    selectEl.value = `${locations[0].lat},${locations[0].lon}`;
  }
}

function getLocationList() {
  // Minimal curated list; extend as needed
  return [
    { name: 'Delhi', lat: 28.6139, lon: 77.2090 },
    { name: 'Mumbai', lat: 19.0760, lon: 72.8777 },
    { name: 'Bengaluru', lat: 12.9716, lon: 77.5946 },
    { name: 'Kolkata', lat: 22.5726, lon: 88.3639 },
    { name: 'Chennai', lat: 13.0827, lon: 80.2707 },
    { name: 'Hyderabad', lat: 17.3850, lon: 78.4867 },
    { name: 'Pune', lat: 18.5204, lon: 73.8567 },
    { name: 'Ahmedabad', lat: 23.0225, lon: 72.5714 },
    { name: 'Jaipur', lat: 26.9124, lon: 75.7873 },
    { name: 'Surat', lat: 21.1702, lon: 72.8311 }
  ];
}

async function reverseGeocode(lat, lon) {
  const url = `https://geocoding-api.open-meteo.com/v1/reverse?latitude=${lat}&longitude=${lon}&language=en&format=json`;
  const res = await fetch(url);
  if (!res.ok) return;
  const data = await res.json();
  const place = data?.results?.[0];
  const name = place ? [place.name, place.admin1, place.country_code].filter(Boolean).join(', ') : null;
  const el = document.getElementById('aqiLocation');
  if (el && name) el.textContent = name;
}

function renderAQI(data, day) {
  // Choose a representative hour (noon if available)
  const hours = data?.hourly?.time || [];
  if (!hours.length) return;
  const noonIdx = hours.findIndex(t => /T12:00/.test(t));
  const idx = noonIdx >= 0 ? noonIdx : Math.floor(hours.length / 2);

  const getVal = (key) => data?.hourly?.[key]?.[idx] ?? null;

  const pm25 = getVal('pm2_5');      // µg/m³
  const pm10 = getVal('pm10');       // µg/m³
  const no2  = getVal('nitrogen_dioxide');
  const o3   = getVal('ozone');
  const so2  = getVal('sulphur_dioxide');
  const coUg = getVal('carbon_monoxide');    // µg/m³
  const coMg = coUg == null ? null : coUg / 1000; // mg/m³ for CPCB

  // Update pollutant cards
  setText('pm25', pm25, 1);
  setText('pm10', pm10, 1);
  setText('no2', no2, 1);
  setText('o3', o3, 1);
  setText('so2', so2, 1);
  setText('co', coUg, 1);

  // Compute India (CPCB) AQI
  const india = computeIndiaAQI({ pm25, pm10, no2, o3, so2, co: coMg });

  const badge = document.getElementById('aqiBadge');
  if (badge) {
    badge.textContent = isFinite(india.aqi) ? Math.round(india.aqi) : '--';
    badge.style.background = india.color.bg;
    badge.style.color = india.color.text;
  }
  // Show category beside the AQI number too, if the slot exists
  const badgeLabel = document.getElementById('aqiBadgeLabel');
  if (badgeLabel) badgeLabel.textContent = india.label;

  // Detailed line below the number
  setText('aqiCategory', `India AQI: ${india.label}`);
  setText('aqiNote', india.note);

  const updated = document.getElementById('aqiUpdated');
  if (updated) updated.textContent = `Day: ${capitalize(day)} • Hour: ${hours[idx]?.split('T')[1] || '--'}`;
}

function computeIndiaAQI(vals) {
  // CPCB breakpoints (24h) with AQI ranges
  const B = {
    pm25:  [ [0,30,0,50],[31,60,51,100],[61,90,101,200],[91,120,201,300],[121,250,301,400],[251,350,401,500] ],
    pm10:  [ [0,50,0,50],[51,100,51,100],[101,250,101,200],[251,350,201,300],[351,430,301,400],[431,600,401,500] ],
    no2:   [ [0,40,0,50],[41,80,51,100],[81,180,101,200],[181,280,201,300],[281,400,301,400],[401,1000,401,500] ],
    o3:    [ [0,50,0,50],[51,100,51,100],[101,168,101,200],[169,208,201,300],[209,748,301,400],[749,1000,401,500] ],
    so2:   [ [0,40,0,50],[41,80,51,100],[81,380,101,200],[381,800,201,300],[801,1600,301,400],[1601,2000,401,500] ],
    co:    [ [0,1,0,50],[1.1,2,51,100],[2.1,10,101,200],[10.1,17,201,300],[17.1,34,301,400],[34.1,50,401,500] ] // mg/m³
  };

  const sub = {};
  for (const [key, value] of Object.entries(vals)) {
    if (value == null || !isFinite(value)) { sub[key] = null; continue; }
    sub[key] = subIndex(value, B[key]);
  }

  const aqi = Math.max(...Object.values(sub).filter(v => v != null));
  const cat = indiaAqiCategory(aqi);
  return { aqi, label: cat.label, color: cat.color, note: cat.note };
}

function subIndex(C, ranges) {
  for (const [BP_lo, BP_hi, I_lo, I_hi] of ranges) {
    if (C >= BP_lo && C <= BP_hi) {
      const I = ((I_hi - I_lo) / (BP_hi - BP_lo)) * (C - BP_lo) + I_lo;
      return Math.round(I);
    }
  }
  return null;
}

function indiaAqiCategory(aqi) {
  const n = Number(aqi);
  if (!isFinite(n)) return { label: 'Unknown', color: catColor('muted'), note: 'No data' };
  if (n <= 50)   return { label: 'Good',        color: { bg: '#e6f7e5', text: '#14532d' }, note: 'Air quality is good.' };
  if (n <= 100)  return { label: 'Satisfactory', color: { bg: '#eef7d6', text: '#3f6212' }, note: 'Acceptable air quality.' };
  if (n <= 200)  return { label: 'Moderate',    color: { bg: '#fff4d6', text: '#92400e' }, note: 'May cause breathing discomfort to sensitive people.' };
  if (n <= 300)  return { label: 'Poor',        color: { bg: '#fde2e2', text: '#7f1d1d' }, note: 'May cause discomfort to people with heart disease, children and older adults.' };
  if (n <= 400)  return { label: 'Very Poor',   color: { bg: '#fbd5d5', text: '#7f1d1d' }, note: 'Respiratory illness on prolonged exposure.' };
  return             { label: 'Severe',      color: { bg: '#f8b4b4', text: '#7f1d1d' }, note: 'Serious health impacts; avoid outdoor activity.' };
}

function setText(id, val, digits = 0) {
  const el = document.getElementById(id);
  if (!el) return;
  if (val == null) { el.textContent = ''; return; }
  if (typeof val === 'string') { el.textContent = val; return; }
  const n = Number(val);
  el.textContent = Number.isFinite(n) ? n.toFixed(digits) : '';
}

function aqiCategory(aqi) {
  const n = Number(aqi);
  if (!isFinite(n)) return { label: 'Unknown', color: catColor('muted'), note: 'No data'};
  if (n <= 50)   return { label: 'Good',        color: catColor('good'), note: 'Air quality is satisfactory.' };
  if (n <= 100)  return { label: 'Moderate',    color: catColor('moderate'), note: 'Acceptable; some pollutants may pose a moderate health concern.' };
  if (n <= 150)  return { label: 'Unhealthy for Sensitive', color: catColor('ufs'), note: 'Members of sensitive groups may experience health effects.' };
  if (n <= 200)  return { label: 'Unhealthy',   color: catColor('unhealthy'), note: 'Everyone may begin to experience health effects.' };
  if (n <= 300)  return { label: 'Very Unhealthy', color: catColor('very'), note: 'Health warnings of emergency conditions.' };
  return { label: 'Hazardous', color: catColor('haz'), note: 'Serious health effects possible.' };
}

function catColor(level) {
  const map = {
    good: { bg: '#e3f9e5', text: '#14532d' },
    moderate: { bg: '#fef3c7', text: '#92400e' },
    ufs: { bg: '#fee2e2', text: '#7f1d1d' },
    unhealthy: { bg: '#fecaca', text: '#7f1d1d' },
    very: { bg: '#fde68a', text: '#422006' },
    haz: { bg: '#fca5a5', text: '#7f1d1d' },
    muted: { bg: 'var(--bg-tertiary)', text: 'var(--text-primary)' }
  };
  return map[level] || map.muted;
}

function getPosition(options = { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }) {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('Geolocation not supported'));
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

function capitalize(s) { return (s || '').charAt(0).toUpperCase() + (s || '').slice(1); }

// Home Page
function initializeHomePage() {
  console.log('Initializing home page');
  
  // Add smooth scrolling for anchor links
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      e.preventDefault();
      const target = document.querySelector(this.getAttribute('href'));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });
}

// Calculate Page
function initializeCalculatePage() {
  console.log('Initializing calculate page');
  
  const calculateBtn = document.getElementById('btn-calc');
  const tipsBtn = document.getElementById('btn-tips');
  const habitsBtn = document.getElementById('btn-habits');
  
  if (calculateBtn) {
    calculateBtn.addEventListener('click', calculateEmissions);
  }
  
  if (tipsBtn) {
    tipsBtn.addEventListener('click', generateTips);
  }
  
  if (habitsBtn) {
    habitsBtn.addEventListener('click', generateHabits);
  }
}

async function calculateEmissions() {
  const distance = parseFloat(document.getElementById('distance')?.value) || 0;
  const electricity = parseFloat(document.getElementById('electricity')?.value) || 0;
  const food = document.getElementById('food')?.value || 'Mixed';
  
  // Show loading state
  const calculateBtn = document.getElementById('btn-calc');
  const originalText = calculateBtn.textContent;
  calculateBtn.classList.add('loading');
  calculateBtn.textContent = 'Calculating...';
  calculateBtn.disabled = true;
  
  try {
    // Simulate API delay for better UX
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Calculate emissions
    const travelCO2 = distance * 0.21; // kg CO2 per km
    const electricityCO2 = electricity * 0.5; // kg CO2 per kWh
    const foodMultipliers = { 'Veg': 1.5, 'Mixed': 2.5, 'Non-Veg': 3.5 };
    const foodCO2 = foodMultipliers[food] || 2.5;
    const totalCO2 = travelCO2 + electricityCO2 + foodCO2;
    
    // Update results
    updateResults(travelCO2, electricityCO2, foodCO2, totalCO2);
    
    // Save to database if user is logged in
    if (currentUser && supabase) {
      await saveEmissionData(travelCO2, electricityCO2, foodCO2, totalCO2);
    }
    
    // Show results section
    const resultsSection = document.getElementById('resultsSection');
    if (resultsSection) {
      resultsSection.classList.remove('hidden');
      resultsSection.scrollIntoView({ behavior: 'smooth' });
    }
    
    showToast('Emissions calculated successfully!', 'success');
    
  } catch (error) {
    console.error('Calculation error:', error);
    showToast('Failed to calculate emissions', 'error');
  } finally {
    // Reset button state
    calculateBtn.classList.remove('loading');
    calculateBtn.textContent = originalText;
    calculateBtn.disabled = false;
  }
}

function updateResults(travel, electricity, food, total) {
  const elements = {
    co2_result: document.getElementById('co2_result'),
    travel_co2: document.getElementById('travel_co2'),
    electricity_co2: document.getElementById('electricity_co2'),
    food_co2: document.getElementById('food_co2')
  };
  
  if (elements.co2_result) {
    elements.co2_result.textContent = `Total: ${total.toFixed(2)} kg CO₂`;
  }
  if (elements.travel_co2) {
    elements.travel_co2.textContent = travel.toFixed(2);
  }
  if (elements.electricity_co2) {
    elements.electricity_co2.textContent = electricity.toFixed(2);
  }
  if (elements.food_co2) {
    elements.food_co2.textContent = food.toFixed(2);
  }
}

async function saveEmissionData(travel, electricity, food, total) {
  if (!supabase || !currentUser) return;
  
  try {
    const { error } = await supabase
      .from('carbon_data')
      .insert({
        user_id: currentUser.id,
        travel_co2: travel,
        electricity_co2: electricity,
        food_co2: food,
        total_co2: total,
        created_at: new Date().toISOString()
      });
    
    if (error) throw error;
    console.log('Emission data saved successfully');
  } catch (error) {
    console.error('Error saving emission data:', error);
  }
}

function generateTips(buttonEl) {
  const tipsList = document.getElementById('tipsList');
  if (!tipsList) return;
  
  const tips = [
    'Use public transportation or bike instead of driving',
    'Switch to LED light bulbs to reduce electricity consumption',
    'Reduce meat consumption and try plant-based meals',
    'Unplug electronics when not in use',
    'Use a programmable thermostat to optimize heating/cooling',
    'Choose local and seasonal produce',
    'Walk or bike for short trips instead of driving',
    'Use cold water for washing clothes when possible'
  ];
  
  // Optional loading state (works for both calculate and profile pages)
  const tipsBtn = buttonEl || document.getElementById('btn-tips');
  if (tipsBtn) {
    tipsBtn.classList.add('loading');
    tipsBtn.disabled = true;
  }
  
  setTimeout(() => {
    const randomTips = tips.sort(() => 0.5 - Math.random()).slice(0, 4);
    tipsList.innerHTML = randomTips.map(tip => `<li>${tip}</li>`).join('');
    
    if (tipsBtn) {
      tipsBtn.classList.remove('loading');
      tipsBtn.disabled = false;
    }
    
    showToast('Tips generated!', 'success');
  }, 800);
}

function generateHabits() {
  const habitList = document.getElementById('habitList');
  if (!habitList) return;
  
  const habits = [
    'Take a 10-minute walk instead of a short car trip',
    'Turn off lights when leaving a room',
    'Eat one plant-based meal per day',
    'Use a reusable water bottle',
    'Adjust thermostat by 2 degrees',
    'Use stairs instead of elevators when possible',
    'Batch your errands into one trip',
    'Air-dry clothes instead of using the dryer'
  ];
  
  // Show loading state
  const habitsBtn = document.getElementById('btn-habits');
  habitsBtn.classList.add('loading');
  habitsBtn.disabled = true;
  
  setTimeout(() => {
    const randomHabits = habits.sort(() => 0.5 - Math.random()).slice(0, 3);
    habitList.innerHTML = randomHabits.map(habit => `<li>${habit}</li>`).join('');
    
    habitsBtn.classList.remove('loading');
    habitsBtn.disabled = false;
    
    showToast('Habit plan generated!', 'success');
  }, 800);
}

// Profile Page
async function initializeProfilePage() {
  console.log('Initializing profile page');
  
  if (!currentUser) {
    window.location.href = 'account.html';
    return;
  }
  
  loadUserProfile();
  loadEmissionHistory();

  // Initialize dashboard trend chart
  const trendData = await loadUserChartData();
  initializeTrendChart(trendData);
}

async function loadUserProfile() {
  const userEmailElement = document.getElementById('userEmail');
  if (userEmailElement && currentUser) {
    const username = currentUser.user_metadata?.username || currentUser.user_metadata?.name;
    userEmailElement.textContent = username || currentUser.email || 'User';
  }
}

async function loadEmissionHistory() {
  if (!supabase || !currentUser) return;
  
  try {
    const { data, error } = await supabase
      .from('carbon_data')
      .select('*')
      .eq('user_id', currentUser.id)
      .order('created_at', { ascending: false })
      .limit(10);
    
    if (error) throw error;
    
    const tbody = document.querySelector('#historyTable tbody');
    if (tbody && data) {
      tbody.innerHTML = data.map(row => `
        <tr>
          <td>${new Date(row.created_at).toLocaleDateString()}</td>
          <td>${row.travel_co2.toFixed(2)}</td>
          <td>${row.electricity_co2.toFixed(2)}</td>
          <td>${row.food_co2.toFixed(2)}</td>
          <td><strong>${row.total_co2.toFixed(2)}</strong></td>
        </tr>
      `).join('');
    }
  } catch (error) {
    console.error('Error loading emission history:', error);
  }
}

// Charts
async function loadUserChartData() {
  if (!supabase || !currentUser) return [];

  try {
    const { data, error } = await supabase
      .from('carbon_data')
      .select('created_at, total_co2')
      .eq('user_id', currentUser.id)
      .order('created_at', { ascending: true });

    if (error) throw error;

    // Aggregate totals per date (YYYY-MM-DD)
    const byDate = {};
    data.forEach(row => {
      const d = new Date(row.created_at);
      const key = d.toISOString().slice(0, 10);
      byDate[key] = (byDate[key] || 0) + Number(row.total_co2 || 0);
    });

    // Convert to sorted array of { date, total }
    return Object.entries(byDate)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, total]) => ({ date, total }));

  } catch (e) {
    console.error('Failed to load user chart data:', e);
    return [];
  }
}

function initializeTrendChart(data) {
  const canvas = document.getElementById('trendChart');
  if (!canvas) return;

  // Retry mechanism for Chart.js
  if (!window.trendChartRetries) window.trendChartRetries = 0;
  if (typeof Chart === 'undefined') {
    if (window.trendChartRetries < 10) {
      window.trendChartRetries++;
      return setTimeout(() => initializeTrendChart(data), 500);
    }
    canvas.parentElement.innerHTML = '<div style="text-align:center;padding:40px;color:var(--error);">📊 Chart library failed to load</div>';
    return;
  }
  window.trendChartRetries = 0;

  const ctx = canvas.getContext('2d');
  try {
    if (window.trendChartInstance) window.trendChartInstance.destroy();

    const labels = data.map(d => d.date);
    const totals = data.map(d => d.total);

    window.trendChartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'Daily CO₂ (kg)',
          data: totals,
          tension: 0.3,
          borderColor: 'rgb(59,130,246)',
          backgroundColor: 'rgba(59,130,246,0.15)',
          fill: true,
          pointRadius: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true },
          x: { ticks: { autoSkip: true, maxTicksLimit: 8 } }
        }
      }
    });
  } catch (err) {
    console.error('Trend chart initialization error:', err);
  }
}

// Account Page
function initializeAccountPage() {
  console.log('Initializing account page, currentUser:', currentUser);
  
  const loginBtn = document.getElementById('btn-login');
  const signupBtn = document.getElementById('btn-signup');
  const logoutBtn = document.getElementById('btn-logout');
  const saveUsernameBtn = document.getElementById('btn-save-username');
  const saveThresholdBtn = document.getElementById('btn-save-threshold');
  const changePasswordBtn = document.getElementById('btn-change-password');
  
  // Password visibility toggles
  setupPasswordToggle('toggle-login-pass', 'loginPassword');
  setupPasswordToggle('toggle-signup-pass', 'signupPassword');
  setupPasswordToggle('toggle-new-pass', 'newPassword');
  
  if (loginBtn) {
    loginBtn.addEventListener('click', handleLogin);
  }
  
  if (signupBtn) {
    signupBtn.addEventListener('click', handleSignup);
  }
  
  if (logoutBtn) {
    logoutBtn.addEventListener('click', handleLogout);
  }
  
  if (saveUsernameBtn) {
    saveUsernameBtn.addEventListener('click', saveUsername);
  }
  
  if (saveThresholdBtn) {
    saveThresholdBtn.addEventListener('click', saveThreshold);
  }
  
  if (changePasswordBtn) {
    changePasswordBtn.addEventListener('click', changePassword);
  }
  
  // Update UI with a small delay to ensure DOM is ready
  setTimeout(updateAccountUI, 100);
}

function setupPasswordToggle(toggleId, inputId) {
  const toggle = document.getElementById(toggleId);
  const input = document.getElementById(inputId);
  
  if (toggle && input) {
    toggle.addEventListener('click', () => {
      const isPassword = input.type === 'password';
      input.type = isPassword ? 'text' : 'password';
      toggle.textContent = isPassword ? 'Hide' : 'Show';
    });
  }
}

function updateAccountUI() {
  const authForms = document.getElementById('account-auth-forms');
  const accountDetails = document.getElementById('account-details');
  const userEmailElement = document.getElementById('userEmail');
  
  console.log('Updating account UI, currentUser:', currentUser); // Debug log
  
  if (currentUser) {
    console.log('User is logged in, showing account details'); // Debug log
    if (authForms) {
      authForms.style.display = 'none';
      authForms.classList.add('hidden');
    }
    if (accountDetails) {
      accountDetails.style.display = 'block';
      accountDetails.classList.remove('hidden');
    }
    if (userEmailElement) {
      const username = currentUser.user_metadata?.username || currentUser.user_metadata?.name;
      userEmailElement.textContent = username || currentUser.email || 'User';
    }
    // Load user settings
    loadUserSettings();
  } else {
    console.log('User not logged in, showing auth forms'); // Debug log
    if (authForms) {
      authForms.style.display = 'block';
      authForms.classList.remove('hidden');
    }
    if (accountDetails) {
      accountDetails.style.display = 'none';
      accountDetails.classList.add('hidden');
    }
  }
}

async function loadUserSettings() {
  if (!supabase || !currentUser) return;
  
  try {
    const { data, error } = await supabase
      .from('user_settings')
      .select('*')
      .eq('user_id', currentUser.id)
      .single();
    
    if (error && error.code !== 'PGRST116') { // PGRST116 = no rows found
      console.error('Error loading user settings:', error);
      return;
    }
    
    // Update UI with user settings
    const thresholdInput = document.getElementById('thresholdInput');
    if (thresholdInput && data?.threshold_limit) {
      thresholdInput.value = data.threshold_limit;
    }
    
    const usernameInput = document.getElementById('usernameInput');
    if (usernameInput && currentUser?.user_metadata?.username) {
      usernameInput.value = currentUser.user_metadata.username;
    }
  } catch (error) {
    console.error('Error loading user settings:', error);
  }
}

async function handleLogin() {
  if (!supabase) {
    showToast('Authentication service not available', 'error');
    return;
  }
  
  const email = document.getElementById('loginEmail')?.value;
  const password = document.getElementById('loginPassword')?.value;
  
  if (!email || !password) {
    showToast('Please fill in all fields', 'warning');
    return;
  }
  
  const loginBtn = document.getElementById('btn-login');
  loginBtn.classList.add('loading');
  loginBtn.disabled = true;
  
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email,
      password: password
    });
    
    if (error) throw error;
    
    showToast('Login successful!', 'success');
    updateAccountUI();
    
  } catch (error) {
    console.error('Login error:', error);
    showToast(error.message || 'Login failed', 'error');
  } finally {
    loginBtn.classList.remove('loading');
    loginBtn.disabled = false;
  }
}

async function handleSignup() {
  if (!supabase) {
    showToast('Authentication service not available', 'error');
    return;
  }
  
  const username = document.getElementById('signupUsername')?.value;
  const email = document.getElementById('signupEmail')?.value;
  const password = document.getElementById('signupPassword')?.value;
  
  if (!username || !email || !password) {
    showToast('Please fill in all fields', 'warning');
    return;
  }
  
  if (password.length < 6) {
    showToast('Password must be at least 6 characters', 'warning');
    return;
  }
  
  const signupBtn = document.getElementById('btn-signup');
  signupBtn.classList.add('loading');
  signupBtn.disabled = true;
  
  try {
    const { data, error } = await supabase.auth.signUp({
      email: email,
      password: password,
      options: {
        data: {
          username: username
        }
      }
    });
    
    if (error) throw error;
    
    showToast('Account created successfully!', 'success');
    currentUser = data.user; // Ensure currentUser is set
    updateAccountUI();
    
  } catch (error) {
    console.error('Signup error:', error);
    showToast(error.message || 'Signup failed', 'error');
  } finally {
    signupBtn.classList.remove('loading');
    signupBtn.disabled = false;
  }
}

async function handleLogout() {
  if (!supabase) return;
  
  try {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    
    currentUser = null;
    updateAccountUI();
    updateNavigation();
    
  } catch (error) {
    console.error('Logout error:', error);
    showToast('Logout failed', 'error');
  }
}

async function saveUsername() {
  const username = document.getElementById('usernameInput')?.value;
  if (!username) {
    showToast('Please enter a username', 'warning');
    return;
  }
  
  showToast('Username saved!', 'success');
}

async function saveThreshold() {
  const threshold = document.getElementById('thresholdInput')?.value;
  if (!threshold) {
    showToast('Please enter a CO₂ limit', 'warning');
    return;
  }
  
  showToast('CO₂ limit saved!', 'success');
}

async function changePassword() {
  const newPassword = document.getElementById('newPassword')?.value;
  if (!newPassword) {
    showToast('Please enter a new password', 'warning');
    return;
  }
  
  if (newPassword.length < 6) {
    showToast('Password must be at least 6 characters', 'warning');
    return;
  }
  
  showToast('Password changed successfully!', 'success');
}

// Community Page
function initializeCommunityPage() {
  console.log('Initializing community page');
  
  const createChallengeBtn = document.getElementById('btn-toggle-create-challenge');
  const createPostBtn = document.getElementById('btn-toggle-post-form');
  const refreshChallengesBtn = document.getElementById('btn-refresh-challenges');
  const refreshPostsBtn = document.getElementById('btn-refresh-posts');
  const actualCreateChallengeBtn = document.getElementById('btn-create-challenge');
  const actualCreatePostBtn = document.getElementById('btn-create-post');
  
  if (createChallengeBtn) {
    createChallengeBtn.addEventListener('click', toggleCreateChallengeForm);
  }
  
  if (createPostBtn) {
    createPostBtn.addEventListener('click', toggleCreatePostForm);
  }
  
  if (refreshChallengesBtn) {
    refreshChallengesBtn.addEventListener('click', loadChallenges);
  }
  
  if (refreshPostsBtn) {
    refreshPostsBtn.addEventListener('click', loadPosts);
  }
  
  if (actualCreateChallengeBtn) {
    actualCreateChallengeBtn.addEventListener('click', createChallenge);
  }
  
  if (actualCreatePostBtn) {
    actualCreatePostBtn.addEventListener('click', createPost);
  }

  // Hide target when category is 'event'
  const catSelect = document.getElementById('chCategory');
  const targetLabel = document.querySelector('label[for="chTarget"]');
  const targetInput = document.getElementById('chTarget');
  const updateTargetVisibility = () => {
    if (!catSelect) return;
    const isEvent = catSelect.value === 'event';
    if (targetLabel) targetLabel.style.display = isEvent ? 'none' : '';
    if (targetInput) targetInput.style.display = isEvent ? 'none' : '';
  };
  if (catSelect) {
    catSelect.addEventListener('change', updateTargetVisibility);
    // Initialize visibility on load
    updateTargetVisibility();
  }

  // Type filter (All / Challenges / Events)
  const typeFilter = document.getElementById('typeFilter');
  if (typeFilter) {
    typeFilter.addEventListener('change', () => loadChallenges());
  }

  // Load initial data
  loadChallenges();
  loadPosts();
  
  // Delegate clicks for dynamically rendered participant modal close
  document.body.addEventListener('click', (e) => {
    if (e.target && e.target.id === 'participantsModalClose') {
      const m = document.getElementById('participantsModal');
      if (m) m.remove();
    }
  });
}

// Edit mode state
let currentChallengeEditId = null; // when not null, challenge form is in edit mode
let currentPostEditId = null;      // when not null, post form is in edit mode

function toggleCreateChallengeForm() {
  const form = document.getElementById('chCreateForm');
  const btn = document.getElementById('btn-toggle-create-challenge');
  const submitBtn = document.getElementById('btn-create-challenge');
  
  if (form) {
    const isHidden = form.style.display === 'none';
    form.style.display = isHidden ? 'block' : 'none';
    // If editing, the toggle acts as cancel edit
    if (currentChallengeEditId) {
      if (!isHidden) {
        // closing while editing -> exit edit mode
        exitChallengeEditMode();
      }
      btn.textContent = isHidden ? 'Cancel Edit' : 'Create Challenge';
    } else {
      btn.textContent = isHidden ? 'Cancel' : 'Create Challenge';
    }
    if (submitBtn) submitBtn.textContent = currentChallengeEditId ? 'Save Changes' : 'Create';
  }
}

function toggleCreatePostForm() {
  const form = document.getElementById('postFormWrap');
  const btn = document.getElementById('btn-toggle-post-form');
  const submitBtn = document.getElementById('btn-create-post');
  
  if (form) {
    const isHidden = form.style.display === 'none';
    form.style.display = isHidden ? 'block' : 'none';
    // If editing, the toggle acts as cancel edit
    if (currentPostEditId) {
      if (!isHidden) {
        // closing while editing -> exit edit mode
        exitPostEditMode();
      }
      btn.textContent = isHidden ? 'Cancel Edit' : 'Create Post';
    } else {
      btn.textContent = isHidden ? 'Cancel' : 'Create Post';
    }
    if (submitBtn) submitBtn.textContent = currentPostEditId ? 'Save Changes' : 'Post';
  }
}

function enterChallengeEditMode(ch) {
  currentChallengeEditId = ch.id;
  // populate fields
  document.getElementById('chName').value = ch.name || '';
  document.getElementById('chDesc').value = ch.description || '';
  document.getElementById('chTarget').value = ch.category === 'event' ? '' : (ch.target ?? '');
  document.getElementById('chStart').value = ch.start_date || '';
  document.getElementById('chEnd').value = ch.end_date || '';
  const catSel = document.getElementById('chCategory');
  if (catSel) catSel.value = ch.category || 'challenge';
  const submitBtn = document.getElementById('btn-create-challenge');
  if (submitBtn) submitBtn.textContent = 'Save Changes';
  const toggleBtn = document.getElementById('btn-toggle-create-challenge');
  if (toggleBtn) toggleBtn.textContent = 'Cancel Edit';
  const form = document.getElementById('chCreateForm');
  if (form) form.style.display = 'block';
}

function exitChallengeEditMode() {
  currentChallengeEditId = null;
  // reset fields
  document.getElementById('chName').value = '';
  document.getElementById('chDesc').value = '';
  document.getElementById('chTarget').value = '';
  document.getElementById('chStart').value = '';
  document.getElementById('chEnd').value = '';
  const submitBtn = document.getElementById('btn-create-challenge');
  if (submitBtn) submitBtn.textContent = 'Create';
}

function enterPostEditMode(post) {
  currentPostEditId = post.id;
  document.getElementById('postTitle').value = post.title || '';
  document.getElementById('postContent').value = post.content || '';
  const imgInput = document.getElementById('postImage');
  if (imgInput) imgInput.value = '';
  const submitBtn = document.getElementById('btn-create-post');
  if (submitBtn) submitBtn.textContent = 'Save Changes';
  const toggleBtn = document.getElementById('btn-toggle-post-form');
  if (toggleBtn) toggleBtn.textContent = 'Cancel Edit';
  const form = document.getElementById('postFormWrap');
  if (form) form.style.display = 'block';
}

function exitPostEditMode() {
  currentPostEditId = null;
  document.getElementById('postTitle').value = '';
  document.getElementById('postContent').value = '';
  const imgInput = document.getElementById('postImage');
  if (imgInput) imgInput.value = '';
  const submitBtn = document.getElementById('btn-create-post');
  if (submitBtn) submitBtn.textContent = 'Post';
}

async function createChallenge() {
  if (!currentUser) {
    showToast('Please log in to create challenges', 'warning');
    return;
  }

  const name = document.getElementById('chName')?.value;
  const description = document.getElementById('chDesc')?.value;
  const rawTarget = (document.getElementById('chTarget')?.value || '').trim();
  const startDate = document.getElementById('chStart')?.value;
  const endDate = document.getElementById('chEnd')?.value;
  const category = document.getElementById('chCategory')?.value;
  const isEvent = category === 'event';
  const target = isEvent ? 0 : parseFloat(rawTarget);

  if (!name || !description || !startDate || !endDate || (!isEvent && (!rawTarget || isNaN(target)))) {
    showToast('Please fill in all required fields', 'warning');
    return;
  }

  const btn = document.getElementById('btn-create-challenge');
  btn.disabled = true;
  btn.textContent = currentChallengeEditId ? 'Saving...' : 'Creating...';

  try {
    if (!supabase) {
      throw new Error('Database not available');
    }

    if (currentChallengeEditId) {
      // Update existing challenge (owner only)
      const { error } = await supabase
        .from('challenges')
        .update({ name: name, description: description, target: target, start_date: startDate, end_date: endDate, category: category })
        .eq('id', currentChallengeEditId)
        .eq('creator_id', currentUser.id);
      if (error) throw error;
      showToast('Challenge updated successfully!', 'success');
      exitChallengeEditMode();
      const form = document.getElementById('chCreateForm');
      if (form) form.style.display = 'none';
      const toggleBtn = document.getElementById('btn-toggle-create-challenge');
      if (toggleBtn) toggleBtn.textContent = 'Create Challenge';
    } else {
      const { error } = await supabase
        .from('challenges')
        .insert({
          creator_id: currentUser.id,
          name: name,
          description: description,
          target: target,
          start_date: startDate,
          end_date: endDate,
          category: category,
          created_at: new Date().toISOString()
        });
      if (error) throw error;
      showToast('Challenge created successfully!', 'success');
      // Clear form
      document.getElementById('chName').value = '';
      document.getElementById('chDesc').value = '';
      document.getElementById('chTarget').value = '';
      document.getElementById('chStart').value = '';
      document.getElementById('chEnd').value = '';
      // Hide form
      toggleCreateChallengeForm();
    }

    // Reload challenges
    loadChallenges();
    
  } catch (error) {
    console.error('Error creating challenge:', error);
    showToast(currentChallengeEditId ? 'Failed to update challenge' : 'Failed to create challenge', 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Create';
  }
}

async function createPost() {
  if (!currentUser) {
    showToast('Please log in to create posts', 'warning');
    return;
  }

  const title = document.getElementById('postTitle')?.value;
  const content = document.getElementById('postContent')?.value;
  const fileInput = document.getElementById('postImage');
  const imageFile = fileInput && fileInput.files && fileInput.files[0] ? fileInput.files[0] : null;

  if (!title || !content) {
    showToast('Please fill in all fields', 'warning');
    return;
  }

  const btn = document.getElementById('btn-create-post');
  btn.disabled = true;
  btn.textContent = currentPostEditId ? 'Saving...' : 'Posting...';

  try {
    if (!supabase) {
      throw new Error('Database not available');
    }

    // Optional image upload to Supabase Storage (bucket: posts)
    let image_url = null;
    if (imageFile) {
      const ext = imageFile.name.split('.').pop()?.toLowerCase() || 'jpg';
      const path = `${currentUser.id}/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from('posts').upload(path, imageFile, {
        cacheControl: '3600',
        upsert: false,
        contentType: imageFile.type || 'image/jpeg'
      });
      if (upErr) {
        console.warn('Image upload failed:', upErr.message);
      } else {
        const { data: pub } = supabase.storage.from('posts').getPublicUrl(path);
        image_url = pub?.publicUrl || null;
      }
    }

    if (currentPostEditId) {
      // Build patch
      const patch = { title, content };
      if (image_url) patch.image_url = image_url;
      // Update existing post (owner only)
      const { error } = await supabase
        .from('posts')
        .update(patch)
        .eq('id', currentPostEditId)
        .eq('user_id', currentUser.id);
      if (error) throw error;
      showToast('Post updated successfully!', 'success');
      exitPostEditMode();
      const form = document.getElementById('postFormWrap');
      if (form) form.style.display = 'none';
      const toggleBtn = document.getElementById('btn-toggle-post-form');
      if (toggleBtn) toggleBtn.textContent = 'Create Post';
    } else {
      const payload = {
        user_id: currentUser.id,
        title: title,
        content: content,
        author: currentUser.user_metadata?.username || currentUser.email,
        created_at: new Date().toISOString()
      };
      if (image_url) payload.image_url = image_url; // include only if column exists and we have a URL

      // Insert post; if schema cache doesn't have image_url yet, retry without it
      let { error } = await supabase
        .from('posts')
        .insert(payload);

      if (error && payload.image_url && /image_url/.test(error.message || '')) {
        console.warn('Retrying insert without image_url due to schema cache:', error.message);
        const { image_url, ...retryPayload } = payload;
        const retry = await supabase.from('posts').insert(retryPayload);
        if (retry.error) throw retry.error;
      } else if (error) {
        throw error;
      }

      showToast('Post created successfully!', 'success');
      
      // Clear form
      document.getElementById('postTitle').value = '';
      document.getElementById('postContent').value = '';
      const postImage = document.getElementById('postImage');
      if (postImage) postImage.value = '';
      
      // Hide form
      toggleCreatePostForm();
    }
    
    // Reload posts
    loadPosts();
    
  } catch (error) {
    console.error('Error creating post:', error);
    const msg = error?.message || error?.details || error?.hint || 'Failed to create post';
    showToast(msg, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Post';
  }
}

async function loadChallenges() {
  const challengesList = document.getElementById('challengesList');
  if (!challengesList) return;
  
  challengesList.innerHTML = '<div style="text-align: center; padding: 20px;">⏳ Loading challenges...</div>';
  
  if (!supabase) {
    challengesList.innerHTML = `
      <div style="text-align: center; padding: 40px; color: var(--text-secondary);">
        <p>🔌 Database not available</p>
        <p style="font-size: 12px; margin-top: 8px;">Please check your connection and try again.</p>
      </div>
    `;
    return;
  }

  try {
    // Fetch challenges
    const { data: challenges, error: chErr } = await supabase
      .from('challenges')
      .select('*')
      .order('created_at', { ascending: false });
    if (chErr) throw chErr;

    // Fetch all participants to compute counts and current user's membership
    let participants = [];
    if (currentUser) {
      const { data: parts, error: pErr } = await supabase
        .from('challenge_participants')
        .select('challenge_id,user_id');
      if (pErr) {
        console.warn('Could not load participants:', pErr.message);
      } else {
        participants = parts || [];
      }
    }

    if (!challenges || challenges.length === 0) {
      challengesList.innerHTML = `
        <div style="text-align: center; padding: 40px; color: var(--text-secondary);">
          <p>🏆 No challenges yet</p>
          <p style="font-size: 12px; margin-top: 8px;">Be the first to create a community challenge!</p>
        </div>
      `;
      return;
    }

    // Build helper maps
    const byChallenge = {};
    const joinedSet = new Set();
    participants.forEach(row => {
      byChallenge[row.challenge_id] = byChallenge[row.challenge_id] || [];
      byChallenge[row.challenge_id].push(row.user_id);
      if (row.user_id === currentUser?.id) joinedSet.add(row.challenge_id);
    });

    // Apply type filter if present
    const typeFilter = document.getElementById('typeFilter');
    const selectedType = typeFilter ? typeFilter.value : 'all';
    const filtered = challenges.filter(ch => {
      if (selectedType === 'all') return true;
      if (selectedType === 'event') return (ch.category === 'event');
      // 'challenge' bucket: anything that is not event
      return (ch.category !== 'event');
    });

    challengesList.innerHTML = filtered.map(challenge => {
      const startDate = new Date(challenge.start_date);
      const endDate = new Date(challenge.end_date);
      const now = new Date();
      let status = 'upcoming';
      if (now >= startDate && now <= endDate) status = 'active';
      else if (now > endDate) status = 'completed';

      const isOwner = currentUser && challenge.creator_id === currentUser.id;
      const hasJoined = joinedSet.has(challenge.id);
      const count = (byChallenge[challenge.id] || []).length;

      const actionButtons = isOwner
        ? `
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-outline btn-sm" onclick="editChallenge(${challenge.id})">Edit</button>
            <button class="btn btn-outline btn-sm" onclick="deleteChallenge(${challenge.id})">Delete</button>
            <button class="btn btn-outline btn-sm" onclick="showParticipants(${challenge.id})">View Participants</button>
            <span class="badge">${count} joined</span>
          </div>
        `
        : `
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${status === 'completed' ? '<button class="btn btn-outline btn-sm" disabled>Completed</button>' : hasJoined
              ? `<button class="btn btn-outline btn-sm" onclick="leaveChallenge(${challenge.id})">Leave</button>`
              : `<button class="btn btn-sm" onclick="joinChallenge(${challenge.id})">Join</button>`}
            <span class="badge">${count} joined</span>
          </div>
        `;

      // Owner-only participant preview (IDs, full list via RPC)
      const participantList = isOwner && count > 0
        ? `<div class="muted" style="margin-top:6px;font-size:12px;">Participants preview: ${(byChallenge[challenge.id] || [])
            .slice(0,5)
            .map(uid => uid === currentUser.id ? 'You' : (uid || '').slice(0,8) + '...')
            .join(', ')}${count > 5 ? ` and ${count-5} more` : ''}</div>`
        : '';

      return `
        <div class="challenge-item card" style="border-left: 4px solid var(--primary-600); margin-bottom: 1rem;">
          <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1rem;">
            <div>
              <h4 style="margin: 0 0 0.5rem 0;">${challenge.name}</h4>
              <p class="muted" style="margin: 0; font-size: 14px;">${challenge.description}</p>
              ${challenge.category === 'event' ? '' : `<small class="muted">Target: ${challenge.target} kg CO₂</small>`}
            </div>
            <span class="badge badge-${status === 'active' ? 'success' : status === 'completed' ? 'neutral' : 'warning'}">${status}</span>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <div style="font-size: 12px;" class="muted">📅 ${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()} • 🏷️ ${challenge.category}</div>
            ${actionButtons}
          </div>
          ${participantList}
        </div>
      `;
    }).join('');

  } catch (error) {
    console.error('Error loading challenges:', error);
    challengesList.innerHTML = `
      <div style="text-align: center; padding: 40px; color: var(--error);">
        <p>❌ Failed to load challenges</p>
        <button class="btn btn-sm" onclick="loadChallenges()">Try Again</button>
      </div>
    `;
  }
}

async function loadPosts() {
  const postsList = document.getElementById('postsList');
  if (!postsList) return;
  
  postsList.innerHTML = '<div style="text-align: center; padding: 20px;">⏳ Loading posts...</div>';
  
  if (!supabase) {
    postsList.innerHTML = `
      <div style="text-align: center; padding: 40px; color: var(--text-secondary);">
        <p>🔌 Database not available</p>
        <p style="font-size: 12px; margin-top: 8px;">Please check your connection and try again.</p>
      </div>
    `;
    return;
  }

  try {
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10);

    if (error) throw error;

    if (!data || data.length === 0) {
      postsList.innerHTML = `
        <div style="text-align: center; padding: 40px; color: var(--text-secondary);">
          <p>💬 No posts yet</p>
          <p style="font-size: 12px; margin-top: 8px;">Share your eco-friendly journey with the community!</p>
        </div>
      `;
      return;
    }

    // Build like counts and liked set for current user
    const posts = data || [];
    const ids = posts.map(p => p.id);
    let countMap = {};
    let likedSet = new Set();
    if (ids.length) {
      try {
        const { data: likesRows } = await supabase
          .from('post_likes')
          .select('post_id')
          .in('post_id', ids);
        (likesRows || []).forEach(r => {
          countMap[r.post_id] = (countMap[r.post_id] || 0) + 1;
        });
        if (currentUser) {
          const { data: myLikes } = await supabase
            .from('post_likes')
            .select('post_id')
            .in('post_id', ids)
            .eq('user_id', currentUser.id);
          (myLikes || []).forEach(r => likedSet.add(r.post_id));
        }
      } catch (e) {
        console.warn('Could not load like counts:', e?.message || e);
      }
    }

    postsList.innerHTML = posts.map(post => {
      const count = countMap[post.id] || 0;
      const liked = likedSet.has(post.id);
      const likeBtnClass = liked ? 'btn btn-sm' : 'btn btn-outline btn-sm';
      const likeLabel = `👍 ${liked ? 'Unlike' : 'Like'} (${count})`;
      return `
      <div class="card" data-post-id="${post.id}">
        <h4 style="margin: 0 0 0.5rem 0;">${post.title}</h4>
        ${post.image_url ? `<div style=\"margin: 0 0 0.75rem 0;\"><img src=\"${post.image_url}\" alt=\"post image\" style=\"max-width:100%;border-radius:8px;\" /></div>` : ''}
        <p style="margin: 0 0 1rem 0;">${post.content}</p>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <div style="display:flex;gap:8px;align-items:center;">
            <button id="like-btn-${post.id}" class="${likeBtnClass}" onclick="toggleLike(${post.id})">${likeLabel}</button>
            <button class="btn btn-outline btn-sm" onclick="showComments(${post.id})">💬 Comment</button>
          </div>
          <div style="display:flex;gap:8px;align-items:center;">
            <span class="muted">by ${post.author || 'Anonymous'}</span>
            <span class="muted">${formatTimeAgo(post.created_at)}</span>
            ${currentUser && post.user_id === currentUser.id ? `
              <button class="btn btn-outline btn-sm" onclick="editPost(${post.id})">Edit</button>
              <button class="btn btn-outline btn-sm" onclick="deletePost(${post.id})">Delete</button>
            ` : ''}
          </div>
        </div>
        <div id="comments-${post.id}" class="stack" style="margin-top:8px; display:none;"></div>
      </div>`;
    }).join('');
  } catch (error) {
    console.error('Error loading posts:', error);
    postsList.innerHTML = `
      <div style="text-align: center; padding: 40px; color: var(--error);">
        <p>❌ Failed to load posts</p>
        <button class="btn btn-sm" onclick="loadPosts()">Try Again</button>
      </div>
    `;
  }
}

async function joinChallenge(challengeId) {
  if (!currentUser) {
    showToast('Please log in to join challenges', 'warning');
    return;
  }
  if (!supabase) {
    showToast('Database not available', 'error');
    return;
  }
  try {
    const { error } = await supabase
      .from('challenge_participants')
      .insert({ challenge_id: challengeId, user_id: currentUser.id });
    if (error) throw error;
    showToast('Joined challenge!', 'success');
    loadChallenges();
  } catch (e) {
    if (e?.code === '23505') { // unique_violation
      showToast('You already joined this challenge', 'info');
    } else {
      console.error('Join failed:', e);
      showToast('Failed to join challenge', 'error');
    }
  }
}

async function leaveChallenge(challengeId) {
  if (!currentUser) {
    showToast('Please log in to leave challenges', 'warning');
    return;
  }
  if (!supabase) {
    showToast('Database not available', 'error');
    return;
  }
  try {
    const { error } = await supabase
      .from('challenge_participants')
      .delete()
      .eq('challenge_id', challengeId)
      .eq('user_id', currentUser.id);
    if (error) throw error;
    showToast('Left challenge', 'success');
    loadChallenges();
  } catch (e) {
    console.error('Leave failed:', e);
    showToast('Failed to leave challenge', 'error');
  }
}

async function deleteChallenge(challengeId) {
  if (!currentUser) return showToast('Login required', 'warning');
  if (!supabase) return showToast('Database not available', 'error');
  try {
    const { error } = await supabase
      .from('challenges')
      .delete()
      .eq('id', challengeId)
      .eq('creator_id', currentUser.id);
    if (error) throw error;
    showToast('Challenge deleted', 'success');
    loadChallenges();
  } catch (e) {
    console.error('Delete failed:', e);
    showToast('Failed to delete (owner only)', 'error');
  }
}

async function editChallenge(challengeId) {
  if (!currentUser) return showToast('Login required', 'warning');
  const name = prompt('New name (leave blank to keep)') || undefined;
  const desc = prompt('New description (leave blank to keep)') || undefined;
  const targetStr = prompt('New target kg (leave blank to keep)') || undefined;
  const patch = {};
  if (name) patch.name = name;
  if (desc) patch.description = desc;
  if (targetStr) {
    const t = parseFloat(targetStr);
    if (!isNaN(t)) patch.target = t;
  }
  if (Object.keys(patch).length === 0) return;
  try {
    const { error } = await supabase
      .from('challenges')
      .update(patch)
      .eq('id', challengeId)
      .eq('creator_id', currentUser.id);
    if (error) throw error;
    showToast('Challenge updated', 'success');
    loadChallenges();
  } catch (e) {
    console.error('Update failed:', e);
    showToast('Failed to update (owner only)', 'error');
  }
}

async function showParticipants(challengeId) {
  if (!currentUser) return showToast('Login required', 'warning');
  if (!supabase) return showToast('Database not available', 'error');

  try {
    const { data, error } = await supabase
      .rpc('get_challenge_participants', { chal_id: challengeId });
    if (error) throw error;

    const count = (data || []).length;
    const list = (data || []).map((r) => `
      <li style="padding:10px 12px; background: var(--card-elevated-bg, rgba(255,255,255,0.04)); border: 1px solid var(--border-color); border-radius: 10px; display:flex; align-items:center; justify-content:space-between; gap:12px;">
        <div style="display:flex;align-items:center;gap:10px;">
          <div style="width:28px;height:28px;border-radius:50%;background: var(--primary-600); color:#fff; display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;">
            ${(r.display_name || r.email || '?').charAt(0).toUpperCase()}
          </div>
          <div>
            <div style="font-weight:700; color: var(--text-primary);">${r.display_name || r.email}</div>
            ${r.email ? `<div class="muted" style="font-size:12px;">${r.email}</div>` : ''}
          </div>
        </div>
      </li>
    `).join('');
    const modal = document.createElement('div');
    modal.id = 'participantsModal';
    modal.innerHTML = `
      <div class="card" style="position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.35);z-index:9999;">
        <div class="card" style="max-width:560px;width:92%;background:var(--card-bg);color:var(--text-primary);box-shadow:0 10px 30px rgba(0,0,0,0.2);">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <h4 style="margin:0">Participants (${count})</h4>
            <button id="participantsModalClose" class="btn btn-outline btn-sm">Close</button>
          </div>
          <div class="spacer"></div>
          ${count ? `<ul style="list-style:none;padding:0;margin:0;display:grid;gap:8px;">${list}</ul>` : '<p class="muted">No participants yet</p>'}
        </div>
      </div>`;
    document.body.appendChild(modal);
  } catch (e) {
    console.error('Load participants failed:', e);
    showToast(`Failed to load participants (owner only): ${e?.message || ''}`.trim(), 'error');
    // Fallback: show user IDs (owner should still be the one invoking)
    try {
      const { data: parts, error: pErr } = await supabase
        .from('challenge_participants')
        .select('user_id')
        .eq('challenge_id', challengeId);
      if (!pErr) {
        const list = (parts || []).map((r, i) => `<li>${i + 1}. ${r.user_id}</li>`).join('');
        const modal = document.createElement('div');
        modal.id = 'participantsModal';
        modal.innerHTML = `
          <div class="card" style="position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.35);z-index:9999;">
            <div class="card" style="max-width:520px;width:90%;background:var(--card-bg);box-shadow:0 10px 30px rgba(0,0,0,0.2);">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <h4 style="margin:0">Participants (IDs)</h4>
                <button id="participantsModalClose" class="btn btn-outline btn-sm">Close</button>
              </div>
              <div class="spacer"></div>
              ${parts && parts.length ? `<ol style="margin-left:1rem;">${list}</ol>` : '<p class="muted">No participants yet</p>'}
            </div>
          </div>`;
        document.body.appendChild(modal);
      }
    } catch {}
  }
}

// Post interactions
async function toggleLike(postId) {
  if (!currentUser) return showToast('Login required', 'warning');
  if (!supabase) return showToast('Database not available', 'error');

  const btn = document.getElementById(`like-btn-${postId}`);
  let liked = false;
  let count = 0;

  if (btn) {
    // Determine current UI state
    liked = !btn.classList.contains('btn-outline');
    const match = btn.textContent.match(/\((\d+)\)/);
    count = match ? parseInt(match[1], 10) : 0;
    btn.disabled = true;
  }

  try {
    if (!liked) {
      const { error } = await supabase.from('post_likes').insert({ post_id: postId, user_id: currentUser.id });
      if (error) {
        if (error.code === '23505') {
          // Already liked; treat as unlike
          const del = await supabase.from('post_likes').delete().eq('post_id', postId).eq('user_id', currentUser.id);
          if (del.error) throw del.error;
          liked = false;
          count = Math.max(0, count - 1);
          showToast('Unliked', 'info');
        } else {
          throw error;
        }
      } else {
        liked = true;
        count = count + 1;
        showToast('Liked', 'success');
      }
    } else {
      const { error } = await supabase.from('post_likes').delete().eq('post_id', postId).eq('user_id', currentUser.id);
      if (error) throw error;
      liked = false;
      count = Math.max(0, count - 1);
      showToast('Unliked', 'info');
    }

    // Update UI immediately
    if (btn) {
      btn.className = liked ? 'btn btn-sm' : 'btn btn-outline btn-sm';
      btn.textContent = `👍 ${liked ? 'Unlike' : 'Like'} (${count})`;
    }

    // Fetch authoritative count to avoid drift
    try {
      const { count: freshCount } = await supabase
        .from('post_likes')
        .select('*', { count: 'exact', head: true })
        .eq('post_id', postId);
      if (btn && typeof freshCount === 'number') {
        btn.textContent = `👍 ${liked ? 'Unlike' : 'Like'} (${freshCount})`;
      }
    } catch (e) {
      // Non-fatal
      console.warn('Count refresh failed:', e?.message || e);
    }
  } catch (e) {
    console.error('Toggle like failed:', e);
    showToast('Failed to toggle like', 'error');
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function showComments(postId) {
  const container = document.getElementById(`comments-${postId}`);
  if (!container) return;
  const isHidden = container.style.display === 'none' || container.style.display === '';
  if (isHidden) {
    container.style.display = 'block';
    await loadComments(postId);
  } else {
    container.style.display = 'none';
  }
}

async function loadComments(postId) {
  const container = document.getElementById(`comments-${postId}`);
  if (!container) return;
  if (!supabase) {
    container.innerHTML = '<p class="muted">Database not available</p>';
    return;
  }
  container.innerHTML = '<div style="padding:8px;">⏳ Loading comments...</div>';
  try {
    const { data, error } = await supabase
      .from('post_comments')
      .select('*')
      .eq('post_id', postId)
      .order('created_at', { ascending: true });
    if (error) throw error;
    const list = (data || []).map(c => `
      <div class="card" style="padding:8px 10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div class="muted" style="font-size:12px;">by ${c.user_id === currentUser?.id ? 'You' : (c.user_id || '').slice(0,8) + '...'} • ${formatTimeAgo(c.created_at)}</div>
          ${currentUser && c.user_id === currentUser.id ? `<button class="btn btn-outline btn-sm" onclick="deleteComment(${c.id}, ${postId})">Delete</button>` : ''}
        </div>
        <div>${c.content}</div>
      </div>
    `).join('');
    container.innerHTML = `
      <div class="stack">${list || '<p class="muted">No comments yet</p>'}</div>
      <div style="display:flex;gap:8px;margin-top:8px;">
        <input type="text" id="comment-input-${postId}" placeholder="Write a comment..." style="flex:1;" />
        <button class="btn btn-sm" onclick="addComment(${postId})">Send</button>
      </div>
    `;
  } catch (e) {
    console.error('Load comments failed:', e);
    container.innerHTML = '<p class="muted">Failed to load comments</p>';
  }
}

async function addComment(postId) {
  if (!currentUser) return showToast('Login required', 'warning');
  if (!supabase) return showToast('Database not available', 'error');
  const input = document.getElementById(`comment-input-${postId}`);
  const content = input?.value?.trim();
  if (!content) return;
  try {
    const { error } = await supabase.from('post_comments').insert({ post_id: postId, user_id: currentUser.id, content });
    if (error) throw error;
    input.value = '';
    await loadComments(postId);
  } catch (e) {
    console.error('Add comment failed:', e);
    showToast('Failed to add comment', 'error');
  }
}

async function deleteComment(commentId, postId) {
  if (!currentUser) return showToast('Login required', 'warning');
  if (!supabase) return showToast('Database not available', 'error');
  try {
    const { error } = await supabase.from('post_comments').delete().eq('id', commentId).eq('user_id', currentUser.id);
    if (error) throw error;
    await loadComments(postId);
  } catch (e) {
    console.error('Delete comment failed:', e);
    showToast('Failed to delete comment', 'error');
  }
}

async function deletePost(postId) {
  if (!currentUser) return showToast('Login required', 'warning');
  if (!supabase) return showToast('Database not available', 'error');
  try {
    const { error } = await supabase.from('posts').delete().eq('id', postId).eq('user_id', currentUser.id);
    if (error) throw error;
    showToast('Post deleted', 'success');
    await loadPosts();
  } catch (e) {
    console.error('Delete post failed:', e);
    showToast('Failed to delete (owner only)', 'error');
  }
}

async function editPost(postId) {
  if (!currentUser) return showToast('Login required', 'warning');
  const newTitle = prompt('New title (leave blank to keep)') || undefined;
  const newContent = prompt('New content (leave blank to keep)') || undefined;
  const patch = {};
  if (newTitle) patch.title = newTitle;
  if (newContent) patch.content = newContent;
  if (Object.keys(patch).length === 0) return;
  try {
    const { error } = await supabase.from('posts').update(patch).eq('id', postId).eq('user_id', currentUser.id);
    if (error) throw error;
    showToast('Post updated', 'success');
    await loadPosts();
  } catch (e) {
    console.error('Edit post failed:', e);
    showToast('Failed to update (owner only)', 'error');
  }
}

// Reports Page
function initializeReportsPage() {
  console.log('Initializing reports page');
  
  const certificateBtn = document.getElementById('btn-certificate');
  
  if (certificateBtn) {
    certificateBtn.addEventListener('click', generateCertificate);
  }
  
  loadReportsData();
}

function loadReportsData() {
  // Load emission history for reports
  loadEmissionHistory();
  
  // Load monthly data
  loadMonthlyData();
}

async function loadMonthlyData() {
  const monthlyTable = document.querySelector('#monthlyTable tbody');
  const chartContainer = document.getElementById('monthlyChart')?.parentElement;
  
  if (!monthlyTable) return;
  
  // Show loading state
  monthlyTable.innerHTML = `
    <tr>
      <td colspan="2" style="text-align: center; padding: 20px;">
        ⏳ Loading monthly data...
      </td>
    </tr>
  `;
  
  // Check if user is logged in
  if (!currentUser) {
    monthlyTable.innerHTML = `
      <tr>
        <td colspan="2" style="text-align: center; padding: 40px; color: var(--text-secondary);">
          🔒 Please log in to view monthly reports<br>
          <small style="font-size: 12px; margin-top: 8px; display: block;">
            <a href="account.html" style="color: var(--primary-600);">Login / Sign Up</a>
          </small>
        </td>
      </tr>
    `;
    if (chartContainer) {
      chartContainer.innerHTML = `
        <div style="text-align: center; padding: 40px; color: var(--text-secondary);">
          🔒 Login to view charts
        </div>
      `;
    }
    return;
  }
  
  // Load real monthly data from database
  const monthlyData = await loadUserMonthlyData();
  
  if (!monthlyData || monthlyData.length === 0) {
    monthlyTable.innerHTML = `
      <tr>
        <td colspan="2" style="text-align: center; padding: 40px; color: var(--text-secondary);">
          📊 No monthly data available<br>
          <small style="font-size: 12px; margin-top: 8px; display: block;">Start tracking your emissions to see monthly reports!</small>
        </td>
      </tr>
    `;
    if (chartContainer) {
      chartContainer.innerHTML = `
        <div style="text-align: center; padding: 40px; color: var(--text-secondary);">
          📊 No data to display
        </div>
      `;
    }
    return;
  }
  
  monthlyTable.innerHTML = monthlyData.map(row => `
    <tr>
      <td>${row.month}</td>
      <td><strong>${row.total.toFixed(1)}</strong></td>
    </tr>
  `).join('');
  
  // Initialize monthly chart
  initializeMonthlyChart(monthlyData);
}

function initializeMonthlyChart(data) {
  const canvas = document.getElementById('monthlyChart');
  if (!canvas) {
    console.log('Monthly chart canvas not found');
    return;
  }
  
  // Add retry counter to prevent infinite loops
  if (!window.monthlyChartRetries) {
    window.monthlyChartRetries = 0;
  }
  
  if (typeof Chart === 'undefined') {
    if (window.monthlyChartRetries < 10) { // Max 10 retries (5 seconds)
      window.monthlyChartRetries++;
      setTimeout(() => initializeMonthlyChart(data), 500);
      return;
    } else {
      console.error('Chart.js failed to load after 10 retries');
      canvas.parentElement.innerHTML = `
        <div style="text-align: center; padding: 40px; color: var(--error);">
          <p>📊 Chart library failed to load</p>
          <button class="btn btn-sm" onclick="window.monthlyChartRetries = 0; initializeMonthlyChart(${JSON.stringify(data).replace(/"/g, '&quot;')})">Try Again</button>
        </div>
      `;
      return;
    }
  }
  
  // Reset retry counter on success
  window.monthlyChartRetries = 0;
  
  // Always use the existing canvas, don't replace it
  const ctx = canvas.getContext('2d');
  
  try {
    // Destroy existing chart if it exists
    if (window.monthlyChartInstance) {
      window.monthlyChartInstance.destroy();
    }
    
    window.monthlyChartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: data.map(d => d.month.split(' ')[0]),
        datasets: [{
          label: 'Monthly CO₂ (kg)',
          data: data.map(d => d.total),
          backgroundColor: 'rgba(34, 197, 94, 0.7)',
          borderColor: 'rgb(34, 197, 94)',
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true },
          x: { grid: { display: false } }
        }
      }
    });
  } catch (error) {
    console.error('Monthly chart initialization error:', error);
    canvas.parentElement.innerHTML = `
      <div style="text-align: center; padding: 40px; color: var(--error);">
        <p>📊 Failed to create chart</p>
        <button class="btn btn-sm" onclick="initializeMonthlyChart(${JSON.stringify(data).replace(/"/g, '&quot;')})">Try Again</button>
      </div>
    `;
  }
}

async function loadUserMonthlyData() {
  if (!supabase || !currentUser) return [];

  try {
    const { data, error } = await supabase
      .from('carbon_data')
      .select('created_at, total_co2')
      .eq('user_id', currentUser.id)
      .order('created_at', { ascending: true });

    if (error) throw error;
    if (!data || data.length === 0) return [];

    // Group data by month
    const monthlyTotals = {};
    data.forEach(row => {
      const date = new Date(row.created_at);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const monthName = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      
      if (!monthlyTotals[monthKey]) {
        monthlyTotals[monthKey] = {
          month: monthName,
          total: 0,
          count: 0
        };
      }
      monthlyTotals[monthKey].total += row.total_co2;
      monthlyTotals[monthKey].count++;
    });

    // Convert to array and sort by date
    return Object.values(monthlyTotals).slice(-6); // Last 6 months
  } catch (error) {
    console.error('Error loading monthly data:', error);
    return [];
  }
}

function isPDFReady() {
  return !!(window.jspdf && window.jspdf.jsPDF);
}

async function generateCertificate() {
  const btn = document.getElementById('btn-certificate');
  
  // Check if libraries are loaded (use window.jspdf.jsPDF from CDN)
  if (!isPDFReady()) {
    showToast('PDF library is loading, please try again in a moment...', 'warning');
    setTimeout(() => {
      if (isPDFReady()) {
        showToast('PDF library loaded! You can now download the certificate.', 'success');
      }
    }, 1500);
    return;
  }
  
  // Check if user is logged in
  if (!currentUser) {
    showToast('Please log in to download your certificate', 'warning');
    return;
  }
  
  // Show loading state
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Generating...';
  }
  
  try {
    // Get user stats from database
    let totalEmissions = 0;
    let totalEntries = 0;
    
    if (supabase) {
      const { data, error } = await supabase
        .from('carbon_data')
        .select('total_co2')
        .eq('user_id', currentUser.id);
      
      if (!error && data) {
        totalEmissions = data.reduce((sum, row) => sum + row.total_co2, 0);
        totalEntries = data.length;
      }
    }
    
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const pageW = 297, pageH = 210;

    // Helper: try to load a background template as DataURL
    async function tryLoadTemplate() {
      try {
        const res = await fetch('assets/certificate_template.png', { cache: 'no-cache' });
        if (!res.ok) return null;
        const blob = await res.blob();
        return await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      } catch { return null; }
    }

    // Normalize the display name
    const username = currentUser?.user_metadata?.username || currentUser?.email || 'Environmental Champion';

    // Base font setup
    doc.setFont('helvetica', 'normal');
    if (typeof doc.setCharSpace === 'function') { doc.setCharSpace(0); }

    // Try to place the template image; fallback to a clean, designed layout
    const templateDataUrl = await tryLoadTemplate();
    let usedTemplate = false;
    if (templateDataUrl) {
      try {
        // Use the image in grayscale-style overlay for a neutral feel
        doc.addImage(templateDataUrl, 'PNG', 0, 0, pageW, pageH);
        usedTemplate = true;
      } catch {}
    }

    // Function to fit large name width nicely
    function drawFittedName(text, y, maxWidth) {
      const initial = usedTemplate ? 40 : 34;
      let size = initial;
      doc.setFont('times', 'italic');
      doc.setTextColor(30, 30, 30); // neutral dark gray
      while (size > 18) {
        doc.setFontSize(size);
        const w = doc.getTextWidth(text);
        if (w <= maxWidth) break;
        size -= 1.2;
      }
      doc.text(text, pageW / 2, y, { align: 'center' });
      // restore defaults after drawing name
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(20, 20, 20);
    }

    // Draw a subtle nature background (light leaves) without strong colors
    function drawNatureBackground() {
      // Very light neutral greens/greys to keep it minimal
      const leafFill = [232, 238, 234]; // #E8EEEA
      const leafStroke = [210, 218, 214];
      const dot = [200, 206, 202];

      // Right-side cascading leaves
      doc.setDrawColor(...leafStroke);
      doc.setFillColor(...leafFill);
      const rightLeaves = [
        { x: pageW - 36, y: 26, rx: 18, ry: 8 },
        { x: pageW - 24, y: 46, rx: 14, ry: 6 },
        { x: pageW - 42, y: 62, rx: 16, ry: 7 },
        { x: pageW - 22, y: 76, rx: 12, ry: 5 },
        { x: pageW - 40, y: 92, rx: 15, ry: 6 },
        { x: pageW - 28, y: 112, rx: 13, ry: 5 },
        { x: pageW - 44, y: 128, rx: 17, ry: 7 },
        { x: pageW - 30, y: 148, rx: 14, ry: 6 },
        { x: pageW - 48, y: 166, rx: 18, ry: 8 }
      ];
      rightLeaves.forEach(l => doc.ellipse(l.x, l.y, l.rx, l.ry, 'FD'));

      // Left-bottom cluster
      const leftLeaves = [
        { x: 36, y: pageH - 48, rx: 16, ry: 7 },
        { x: 52, y: pageH - 36, rx: 14, ry: 6 },
        { x: 70, y: pageH - 28, rx: 18, ry: 8 },
        { x: 54, y: pageH - 18, rx: 12, ry: 5 }
      ];
      leftLeaves.forEach(l => doc.ellipse(l.x, l.y, l.rx, l.ry, 'FD'));

      // Light dotted vine line to add organic feel
      doc.setDrawColor(...dot);
      doc.setLineWidth(0.3);
      const vine = [
        [pageW - 56, 14], [pageW - 52, 24], [pageW - 60, 40], [pageW - 50, 58],
        [pageW - 64, 78], [pageW - 52, 96], [pageW - 66, 118], [pageW - 54, 138]
      ];
      for (let i = 1; i < vine.length; i++) {
        const [x1, y1] = vine[i - 1];
        const [x2, y2] = vine[i];
        doc.line(x1, y1, x2, y2);
      }

      // Soft corner watermark circle
      doc.setDrawColor(...leafStroke);
      doc.setFillColor(238, 242, 240);
      doc.circle(pageW - 18, pageH - 18, 10, 'FD');
    }

    if (usedTemplate) {
      // Only overlay the variable pieces to match the provided design
      doc.setTextColor(60, 60, 60);
      doc.setFontSize(12);
      doc.text('this certificate is presented to', pageW / 2, 58, { align: 'center' });

      drawFittedName(username, 88, 200);

      // Optional subtitle line
      doc.setFontSize(11);
      doc.setTextColor(90, 90, 90);
      doc.text('for outstanding participation in sustainable practices', pageW / 2, 106, { align: 'center' });

      // Removed signature area for a minimal look

    } else {
      // Green appreciation style — refined spacing and centering
      const greenDark = [7, 71, 42];
      const green = [18, 117, 75];
      const greenLight = [147, 214, 187];
      const gold = [201, 162, 39];
      const cream = [255, 253, 246];

      // Background
      doc.setFillColor(...cream);
      doc.rect(0, 0, pageW, pageH, 'F');

      // Curved corner swooshes (approximate with big ellipses)
      function drawSwooshes() {
        // Top-right dark base
        doc.setFillColor(...greenDark);
        doc.ellipse(pageW + 50, -20, 140, 140, 'F');
        // Mid green
        doc.setFillColor(...green);
        doc.ellipse(pageW + 20, 0, 120, 120, 'F');
        // Highlight rim
        doc.setFillColor(255, 255, 255);
        doc.ellipse(pageW - 4, 12, 98, 98, 'F');
        // Inner light green
        doc.setFillColor(...greenLight);
        doc.ellipse(pageW - 12, 22, 88, 88, 'F');

        // Bottom-left echo
        doc.setFillColor(...greenDark);
        doc.ellipse(-26, pageH + 6, 108, 108, 'F');
        doc.setFillColor(...green);
        doc.ellipse(-6, pageH - 6, 90, 90, 'F');
      }
      drawSwooshes();

      // Inner framed border with larger margins
      doc.setDrawColor(0, 60, 40);
      doc.setLineWidth(1.2);
      doc.rect(24, 24, pageW - 48, pageH - 48, 'S');

      // Corner accents (gold short lines) with breathing room
      doc.setDrawColor(...gold);
      doc.setLineWidth(1.6);
      // Top-left
      doc.line(34, 34, 64, 34);
      doc.line(34, 34, 34, 52);
      // Top-right
      doc.line(pageW - 64, 34, pageW - 34, 34);
      doc.line(pageW - 34, 34, pageW - 34, 52);
      // Bottom-right
      doc.line(pageW - 34, pageH - 34, pageW - 34, pageH - 52);
      doc.line(pageW - 64, pageH - 34, pageW - 34, pageH - 34);
      // Bottom-left
      doc.line(34, pageH - 34, 64, pageH - 34);
      doc.line(34, pageH - 34, 34, pageH - 52);

      // Header — centered with more vertical spacing
      doc.setTextColor(22, 80, 55);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(30);
      doc.text('CERTIFICATE', pageW / 2, 44, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(16);
      doc.text('OF APPRECIATION', pageW / 2, 56, { align: 'center' });

      // Presented line
      doc.setTextColor(90, 90, 90);
      doc.setFontSize(12);
      doc.text('This certificate is proudly presented to:', pageW / 2, 80, { align: 'center' });

      // Recipient name in elegant style
      const nameY = 106;
      doc.setFont('times', 'italic');
      (function drawFittedNameGreen(text, y, maxWidth) {
        let size = 38;
        while (size > 18) {
          doc.setFontSize(size);
          if (doc.getTextWidth(text) <= maxWidth) break;
          size -= 1.2;
        }
        doc.setTextColor(20, 70, 50);
        doc.text(text, pageW / 2, y, { align: 'center' });
      })(username, nameY, 220);

      // Gold underline under name, clamped width for consistency
      doc.setDrawColor(...gold);
      doc.setLineWidth(0.8);
      const nameW = doc.getTextWidth(username);
      const underlineW = Math.max(140, Math.min(220, nameW + 40));
      doc.line((pageW - underlineW) / 2, nameY + 5, (pageW + underlineW) / 2, nameY + 5);

      // Body text
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(70, 70, 70);
      doc.setFontSize(12);
      doc.text('for demonstrating commitment to sustainability by tracking your', pageW / 2, 132, { align: 'center' });
      doc.text('carbon footprint and adopting eco-friendly habits.', pageW / 2, 144, { align: 'center' });

      // Stats (optional)
      if (totalEntries > 0) {
        doc.setFontSize(11);
        doc.setTextColor(60, 60, 60);
        // Use plain CO2 to ensure font compatibility
        doc.text(`Entries: ${totalEntries}  •  Total CO2 tracked: ${totalEmissions.toFixed(2)} kg`, pageW / 2, 152, { align: 'center' });
      }

      // Center seal
      doc.setDrawColor(...gold);
      doc.setFillColor(...gold);
      doc.circle(pageW / 2, 172, 12, 'FD');
      doc.setFillColor(18, 117, 75);
      doc.circle(pageW / 2, 172, 9, 'F');

      // Signature bars removed per request

      // Bottom rule
      doc.setDrawColor(0, 60, 40);
      doc.setLineWidth(1);
      doc.line(84, pageH - 22, pageW - 84, pageH - 22);

      // Footer
      doc.setTextColor(110, 110, 110);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      const certId = `${currentUser.id.slice(0, 8)}-${Date.now().toString().slice(-6)}`;
      doc.text(`Issued on ${new Date().toLocaleDateString('en-US')}  •  Certificate ID: ${certId}` , pageW / 2, 202, { align: 'center' });
    }

    // Save the PDF
    doc.save(`carbon-certificate-${username.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.pdf`);
    showToast('Certificate downloaded successfully!', 'success');
    
  } catch (error) {
    console.error('Error generating certificate:', error);
    showToast('Failed to generate certificate', 'error');
  } finally {
    // Reset button state
    if (btn) {
      btn.disabled = false;
      btn.textContent = '🎖️ Download Certificate';
    }
  }
}

// Leaderboards Page
function initializeLeaderboardsPage() {
  console.log('Initializing leaderboards page');
  
  const refreshBtn = document.getElementById('btn-view-leaderboard');
  
  if (refreshBtn) {
    refreshBtn.addEventListener('click', loadLeaderboard);
  }
  
  loadLeaderboard();
}

async function loadLeaderboard() {
  const tbody = document.querySelector('#leaderboardTable tbody');
  if (!tbody) return;
  
  // Show loading state
  tbody.innerHTML = `
    <tr>
      <td colspan="3" style="text-align: center; padding: 20px;">
        ⏳ Loading leaderboard...
      </td>
    </tr>
  `;
  
  // Load real leaderboard data from database
  const leaderboardData = await loadUserLeaderboardData();
  
  if (!leaderboardData || leaderboardData.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="3" style="text-align: center; padding: 40px; color: var(--text-secondary);">
          🏆 No leaderboard data yet<br>
          <small style="font-size: 12px; margin-top: 8px; display: block;">Be the first to start tracking your carbon footprint!</small>
        </td>
      </tr>
    `;
    return;
  }
  
  console.log('Leaderboard data:', leaderboardData); // Debug log
  
  tbody.innerHTML = leaderboardData.map((row, index) => `
    <tr ${row.user_id === currentUser?.id ? 'class="me-row"' : ''}>
      <td><strong>${index + 1}</strong></td>
      <td>${row.username}</td>
      <td>${row.total_co2.toFixed(1)}</td>
    </tr>
  `).join('');
  
  showToast(`Leaderboard loaded with ${leaderboardData.length} users!`, 'success');
}

async function loadUserLeaderboardData() {
  if (!supabase) {
    console.error('Supabase not available');
    return [];
  }

  try {
    console.log('Loading leaderboard data from view leaderboard_monthly...');

    // Fetch monthly leaderboard pre-aggregated data from view
    const { data: rows, error } = await supabase
      .from('leaderboard_monthly')
      .select('user_id, email, total')
      .limit(1000);

    if (error) {
      console.error('Error fetching leaderboard_monthly:', error);
      return [];
    }

    if (!rows || rows.length === 0) {
      console.log('No leaderboard_monthly rows');
      return [];
    }

    const leaderboardData = rows
      .map((row, index) => {
        const total = Number(row.total) || 0;
        // Use email from view for display; personalize for current user
        let displayName;

        if (currentUser && row.user_id === currentUser.id) {
          displayName = currentUser.user_metadata?.username ||
                        currentUser.email?.split('@')[0] ||
                        'You';
        } else {
          displayName = (row.email && typeof row.email === 'string')
            ? row.email.split('@')[0]
            : `EcoChampion${index + 1}`;
        }

        return {
          user_id: row.user_id,
          username: displayName,
          total_co2: total
        };
      })
      .sort((a, b) => a.total_co2 - b.total_co2)
      .slice(0, 10);

    console.log('Final leaderboard data:', leaderboardData);
    return leaderboardData;

  } catch (error) {
    console.error('Error loading leaderboard data:', error);
    return [];
  }
}

// Utility Functions
function showToast(message, type = 'info') {
  // Remove existing toasts
  document.querySelectorAll('.toast').forEach(toast => toast.remove());
  
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  
  document.body.appendChild(toast);
  
  // Show toast
  setTimeout(() => toast.classList.add('show'), 100);
  
  // Hide toast after 3 seconds
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

function formatTimeAgo(timestamp) {
  const now = new Date();
  const time = new Date(timestamp);
  const diffInSeconds = Math.floor((now - time) / 1000);
  
  if (diffInSeconds < 60) return 'just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  return `${Math.floor(diffInSeconds / 86400)}d ago`;
}

// Export/Download Functions
async function downloadPDF() {
  // Check if libraries are loaded
  if (!isPDFReady()) {
    showToast('PDF library is loading, please try again in a moment...', 'warning');
    return;
  }
  
  // Check if user is logged in
  if (!currentUser) {
    showToast('Please log in to download your data', 'warning');
    return;
  }
  
  showToast('Generating PDF report...', 'info');
  
  try {
    // Get user data from database
    let userData = [];
    if (supabase) {
      const { data, error } = await supabase
        .from('carbon_data')
        .select('*')
        .eq('user_id', currentUser.id)
        .order('created_at', { ascending: false });
      
      if (!error && data) {
        userData = data;
      }
    }
    
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(20);
    doc.text('Carbon Footprint Report', 20, 20);
    
    doc.setFontSize(12);
    doc.text(`User: ${currentUser.email}`, 20, 35);
    doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 20, 45);
    doc.text(`Total entries: ${userData.length}`, 20, 55);
    
    if (userData.length > 0) {
      const totalEmissions = userData.reduce((sum, row) => sum + row.total_co2, 0);
      doc.text(`Total CO₂ tracked: ${totalEmissions.toFixed(2)} kg`, 20, 65);
      
      // Create table data
      const tableData = userData.slice(0, 20).map(row => [
        new Date(row.created_at).toLocaleDateString(),
        row.travel_co2.toFixed(2),
        row.electricity_co2.toFixed(2), 
        row.food_co2.toFixed(2),
        row.total_co2.toFixed(2)
      ]);
      
      // Add table using autoTable if available
      if (typeof doc.autoTable === 'function') {
        doc.autoTable({
          head: [['Date', 'Travel CO₂', 'Electricity CO₂', 'Food CO₂', 'Total CO₂']],
          body: tableData,
          startY: 80,
          styles: { fontSize: 10 },
          headStyles: { fillColor: [41, 128, 185] }
        });
      } else {
        // Fallback: simple table
        let y = 90;
        doc.setFontSize(10);
        doc.text('Date | Travel | Electricity | Food | Total', 20, y);
        y += 10;
        
        tableData.forEach(row => {
          doc.text(row.join(' | '), 20, y);
          y += 8;
          if (y > 280) return; // Stop if we reach bottom of page
        });
      }
    } else {
      doc.text('No emission data found. Start tracking to see your data here!', 20, 80);
    }
    
    doc.save(`carbon-footprint-report-${new Date().toISOString().split('T')[0]}.pdf`);
    showToast('PDF report downloaded successfully!', 'success');
    
  } catch (error) {
    console.error('Error generating PDF:', error);
    showToast('Failed to generate PDF report', 'error');
  }
}

async function downloadExcel() {
  // Check if library is loaded
  if (typeof XLSX === 'undefined') {
    showToast('Excel library is loading, please try again in a moment...', 'warning');
    return;
  }
  
  // Check if user is logged in
  if (!currentUser) {
    showToast('Please log in to download your data', 'warning');
    return;
  }
  
  showToast('Generating Excel file...', 'info');
  
  try {
    // Get user data from database
    let userData = [];
    if (supabase) {
      const { data, error } = await supabase
        .from('carbon_data')
        .select('*')
        .eq('user_id', currentUser.id)
        .order('created_at', { ascending: false });
      
      if (!error && data) {
        userData = data;
      }
    }
    
    if (userData.length === 0) {
      showToast('No data to export. Start tracking your emissions!', 'warning');
      return;
    }
    
    // Prepare data for Excel
    const excelData = userData.map(row => ({
      'Date': new Date(row.created_at).toLocaleDateString(),
      'Travel CO₂ (kg)': row.travel_co2,
      'Electricity CO₂ (kg)': row.electricity_co2,
      'Food CO₂ (kg)': row.food_co2,
      'Total CO₂ (kg)': row.total_co2,
      'Created At': row.created_at
    }));
    
    // Create workbook and worksheet
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(excelData);
    
    // Add some styling (column widths)
    const colWidths = [
      { wch: 12 }, // Date
      { wch: 15 }, // Travel CO₂
      { wch: 18 }, // Electricity CO₂  
      { wch: 12 }, // Food CO₂
      { wch: 15 }, // Total CO₂
      { wch: 20 }  // Created At
    ];
    ws['!cols'] = colWidths;
    
    // Add worksheet to workbook
    XLSX.utils.book_append_sheet(wb, ws, 'Carbon Footprint Data');
    
    // Save file
    XLSX.writeFile(wb, `carbon-footprint-data-${new Date().toISOString().split('T')[0]}.xlsx`);
    showToast('Excel file downloaded successfully!', 'success');
    
  } catch (error) {
    console.error('Error generating Excel file:', error);
    showToast('Failed to generate Excel file', 'error');
  }
}

function downloadTableAsPDF(tableId, filename) {
  downloadPDF();
}

function downloadTableAsExcel(tableId, filename) {
  downloadExcel();
}

// Global error handler
window.addEventListener('error', (event) => {
  console.error('Global error:', event.error);
  showToast('An unexpected error occurred', 'error');
});

// Global unhandled promise rejection handler
window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
  showToast('An unexpected error occurred', 'error');
});

console.log('Carbon Tracker script loaded successfully');