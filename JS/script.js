/***********************************************
 * Configuration
 * If hosting page on ESP32/Same origin, leave BASE_URL=''
 * Otherwise set to 'http://ESP32_IP_ADDRESS' (without trailing slash)
 ***********************************************/
const BASE_URL = ''; // e.g. 'http://192.168.1.45'

// polling interval (ms)
const POLL_MS = 1000;

// show friendly defaults
let state = {
  temp: -1, hum: -1, ldr: -1,
  pump: false, light: false,
  pumpAccum: 0, lightAccum: 0,
  pumpStart: 0, lightStart: 0,
  autoPump: true, autoLight: true
};

// util: format seconds to HH:MM:SS
function sec2hms(s){
  s = Math.floor(s);
  const h = Math.floor(s/3600); s%=3600;
  const m = Math.floor(s/60); const sec = s%60;
  return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')+':'+String(sec).padStart(2,'0');
}

// update DOM with state
function refreshUI(){
  document.getElementById('tempVal').innerText = state.temp>=0? state.temp.toFixed(1): '--';
  document.getElementById('humVal').innerText = state.hum>=0? state.hum.toFixed(1): '--';
  document.getElementById('ldrVal').innerText = state.ldr>=0? state.ldr: '--';

  document.getElementById('pumpStateBig').innerText = state.pump? 'ON':'OFF';
  document.getElementById('pumpTotal').innerText = sec2hms(state.pumpAccum + (state.pump? Math.floor((Date.now()-state.pumpStart)/1000) : 0));
  document.getElementById('pumpTimer').innerText = sec2hms(state.pumpAccum + (state.pump? Math.floor((Date.now()-state.pumpStart)/1000) : 0));
  document.getElementById('pumpAuto').innerText = state.autoPump? 'ON':'OFF';
  document.getElementById('pumpSince').innerText = state.pump? 'مشتغلة الآن': '--';

  document.getElementById('lightStateBig').innerText = state.light? 'ON':'OFF';
  document.getElementById('lightStatusText').innerText = state.light? 'تشغيل':'اطفـاء';
  document.getElementById('lightTotal').innerText = sec2hms(state.lightAccum + (state.light? Math.floor((Date.now()-state.lightStart)/1000) : 0));
  document.getElementById('lightTimer').innerText = sec2hms(state.lightAccum + (state.light? Math.floor((Date.now()-state.lightStart)/1000) : 0));
  document.getElementById('lightAuto').innerText = state.autoLight? 'ON':'OFF';
  document.getElementById('lightSince').innerText = state.light? 'مشتغل الآن':'--';

  document.getElementById('pumpIcon').style.opacity = state.pump? '1':'0.6';
  document.getElementById('lightIcon').style.opacity = state.light? '1':'0.6';

  document.getElementById('autoPumpToggle').checked = state.autoPump;
  document.getElementById('autoLightToggle').checked = state.autoLight;
}

// fetch /data endpoint
async function fetchData(){
  const url = (BASE_URL || '') + '/data';
  try{
    const res = await fetch(url, {cache:'no-store'});
    if(!res.ok) throw new Error('no data');
    const d = await res.json();

    state.temp = (d.temp !== undefined)? d.temp: state.temp;
    state.hum = (d.hum !== undefined)? d.hum: state.hum;
    if(d.ldr !== undefined) state.ldr = d.ldr;

    if(d.pump !== undefined){
      const newPump = !!(+d.pump);
      if(newPump !== state.pump){
        if(newPump){ state.pumpStart = Date.now(); }
        else { state.pumpAccum += Math.floor((Date.now()-state.pumpStart)/1000); state.pumpStart = 0; }
      }
      state.pump = newPump;
    }

    if(d.light !== undefined){
      const newLight = !!(+d.light);
      if(newLight !== state.light){
        if(newLight){ state.lightStart = Date.now(); }
        else { state.lightAccum += Math.floor((Date.now()-state.lightStart)/1000); state.lightStart = 0; }
      }
      state.light = newLight;
    }

    if(d.autoPump!==undefined) state.autoPump = !!(+d.autoPump);
    if(d.autoLight!==undefined) state.autoLight = !!(+d.autoLight);

  }catch(err){
    if(state.temp < 0){
      state.temp = 27 + Math.random()*3;
      state.hum = 45 + Math.random()*10;
      state.ldr = 800 - Math.floor(Math.random()*500);
      state.pump = false; 
      state.light = false;
    }
  } finally {
    refreshUI();
  }
}

// actions
async function apiCall(path){
  const url = (BASE_URL || '') + path;
  try{
    const res = await fetch(url, {cache:'no-store'});
    return res.ok;
  }catch(e){
    return false;
  }
}

async function togglePump(){
  await apiCall('/pump/toggle');
  state.pump = !state.pump;
  if(state.pump){ state.pumpStart = Date.now(); }
  else { state.pumpAccum += Math.floor((Date.now()-state.pumpStart)/1000); state.pumpStart=0; }
  refreshUI();
}

async function toggleLight(){
  await apiCall('/light/toggle');
  state.light = !state.light;
  if(state.light){ state.lightStart = Date.now(); }
  else { state.lightAccum += Math.floor((Date.now()-state.lightStart)/1000); state.lightStart=0; }
  refreshUI();
}

async function setAutoPump(){
  const v = document.getElementById('autoPumpToggle').checked?1:0;
  await apiCall('/pump/auto?val='+v);
  state.autoPump = !!v;
  refreshUI();
}

async function setAutoLight(){
  const v = document.getElementById('autoLightToggle').checked?1:0;
  await apiCall('/light/auto?val='+v);
  state.autoLight = !!v;
  refreshUI();
}

fetchData();
setInterval(fetchData, POLL_MS);
setInterval(refreshUI, 1000);
