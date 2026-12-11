const starterSounds = [
 {id:"airhorn",name:"Air Horn",icon:"📢",category:"Hype",color:"#ff8b75",kind:"synth"},
 {id:"laser",name:"Laser",icon:"⚡",category:"Sci-fi",color:"#75d9ff",kind:"synth"},
 {id:"rimshot",name:"Ba Dum Tss",icon:"🥁",category:"Funny",color:"#ffbd70",kind:"synth"},
 {id:"success",name:"Success",icon:"🏆",category:"Celebration",color:"#82dfa9",kind:"synth"},
 {id:"fail",name:"Fail",icon:"🫠",category:"Funny",color:"#ff829b",kind:"synth"},
 {id:"notification",name:"Notification",icon:"🔔",category:"Alerts",color:"#b59aff",kind:"synth"},
 {id:"boing",name:"Boing",icon:"🌀",category:"Funny",color:"#f0a2ff",kind:"synth"},
 {id:"heartbeat",name:"Heartbeat",icon:"💗",category:"Effects",color:"#ff82b7",kind:"synth"},
 {id:"whoosh",name:"Whoosh",icon:"💨",category:"Effects",color:"#8cb4ff",kind:"synth"}
];
const $ = id => document.getElementById(id);
const starterGrid=$("starterGrid"),customGrid=$("customGrid"),fileInput=$("fileInput"),editDialog=$("editDialog");
let customSounds=[],editingId=null,activeSources=[],toastTimer=null,masterVolume=.75;
let audioContext;
function dbOpen(){return new Promise((resolve,reject)=>{const req=indexedDB.open("soundhub-db",1);req.onupgradeneeded=()=>req.result.createObjectStore("sounds",{keyPath:"id"});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
async function dbAll(){const db=await dbOpen();return new Promise((resolve,reject)=>{const r=db.transaction("sounds").objectStore("sounds").getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function dbPut(sound){const db=await dbOpen();return new Promise((resolve,reject)=>{const r=db.transaction("sounds","readwrite").objectStore("sounds").put(sound);r.onsuccess=resolve;r.onerror=()=>reject(r.error);});}
async function dbDelete(id){const db=await dbOpen();return new Promise((resolve,reject)=>{const r=db.transaction("sounds","readwrite").objectStore("sounds").delete(id);r.onsuccess=resolve;r.onerror=()=>reject(r.error);});}
function notify(message){const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2300);}
function escapeHTML(value){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
const randomButtonGradients = new Map();
function randomGradient(sound){
  if(!randomButtonGradients.has(sound.id)){
    const hue=Math.floor(Math.random()*360);
    const hue2=(hue+25+Math.floor(Math.random()*55))%360;
    const color1='hsl('+hue+' 88% 58%)';
    const color2='hsl('+hue2+' 88% 66%)';
    randomButtonGradients.set(sound.id,'linear-gradient(110deg,'+color1+' 0%,'+color2+' 100%)');
  }
  return randomButtonGradients.get(sound.id);
}
function cardMarkup(sound,index,isCustom){
  const label=isCustom?"Uploaded audio":sound.category;
  const gradient=randomGradient(sound);
  return '<button class="sound-card" type="button" data-id="'+escapeHTML(sound.id)+'" style="--card-color:'+escapeHTML(sound.color||"#987cff")+';--card-gradient:'+gradient+'" aria-label="Play '+escapeHTML(sound.name)+'"><span class="sound-icon">'+(isCustom?"♫":sound.icon)+'</span><span class="sound-info"><span class="sound-name">'+escapeHTML(sound.name)+'</span><span class="sound-sub">'+label+(index<9&&!isCustom?' · '+(index+1):"")+'</span></span><span class="play-indicator">▶</span>'+(isCustom?'<span class="card-menu" role="button" tabindex="0" data-edit="'+escapeHTML(sound.id)+'" aria-label="Edit '+escapeHTML(sound.name)+'">···</span>':"")+'</button>';
}
function render(){const q=$("search").value.trim().toLowerCase();const starters=starterSounds.filter(s=>(s.name+" "+s.category).toLowerCase().includes(q));starterGrid.innerHTML=starters.map(s=>cardMarkup(s,starterSounds.indexOf(s),false)).join("");$("starterCount").textContent=starters.length;const customs=customSounds.filter(s=>s.name.toLowerCase().includes(q));customGrid.innerHTML=customs.map((s,i)=>cardMarkup(s,i,true)).join("");$("customCount").textContent=customSounds.length;$("emptyState").style.display=customSounds.length?"none":"block";if(q&&!starters.length&&!customs.length)$("emptyState").textContent="No sounds found. Try another search.";}
function getAudio(){if(!audioContext)audioContext=new (window.AudioContext||window.webkitAudioContext)();if(audioContext.state==="suspended")audioContext.resume();return audioContext;}
function tone(ctx,frequency,start,duration,type,volume,endFrequency){const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type=type||"sine";osc.frequency.setValueAtTime(frequency,start);if(endFrequency)osc.frequency.exponentialRampToValueAtTime(Math.max(1,endFrequency),start+duration);gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),start+.012);gain.gain.exponentialRampToValueAtTime(.0001,start+duration);osc.connect(gain);gain.connect(ctx.destination);osc.start(start);osc.stop(start+duration+.03);activeSources.push(osc);}
function noise(ctx,start,duration,volume,filterType,frequency){const n=Math.floor(ctx.sampleRate*duration),buffer=ctx.createBuffer(1,n,ctx.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<n;i++)data[i]=Math.random()*2-1;const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();src.buffer=buffer;filter.type=filterType||"lowpass";filter.frequency.value=frequency||1200;gain.gain.setValueAtTime(volume,start);gain.gain.exponentialRampToValueAtTime(.0001,start+duration);src.connect(filter);filter.connect(gain);gain.connect(ctx.destination);src.start(start);activeSources.push(src);}
function playSynth(id){const c=getAudio(),t=c.currentTime,v=masterVolume*.34;switch(id){
case"airhorn":tone(c,440,t,.75,"sawtooth",v);tone(c,554,t,.75,"sawtooth",v*.85);tone(c,659,t,.75,"sawtooth",v*.75);break;
case"laser":tone(c,1100,t,.48,"sawtooth",v,95);break;
case"rimshot":noise(c,t,.12,v,"highpass",1800);tone(c,170,t+.12,.28,"triangle",v*.8,65);tone(c,95,t+.22,.22,"sine",v);break;
case"success":[523,659,784,1046].forEach((f,i)=>tone(c,f,t+i*.12,.42,"sine",v));break;
case"fail":tone(c,310,t,.32,"triangle",v,220);tone(c,220,t+.3,.5,"triangle",v,115);break;
case"notification":tone(c,880,t,.16,"sine",v);tone(c,1175,t+.13,.28,"sine",v);break;
case"boing":tone(c,180,t,.55,"sine",v,650);break;
case"heartbeat":tone(c,85,t,.13,"sine",v*1.4);tone(c,65,t+.19,.18,"sine",v);tone(c,85,t+.55,.13,"sine",v*1.4);tone(c,65,t+.74,.18,"sine",v);break;
case"whoosh":noise(c,t,.65,v,"lowpass",1800);break;
}}
function playSound(id){const s=starterSounds.find(x=>x.id===id);if(s){playSynth(id);flash(id);return;}const custom=customSounds.find(x=>x.id===id);if(custom){const url=URL.createObjectURL(custom.blob),audio=new Audio(url);audio.volume=masterVolume;activeSources.push(audio);audio.onended=()=>{URL.revokeObjectURL(url);activeSources=activeSources.filter(x=>x!==audio);};audio.onerror=()=>notify("Couldn't play that audio file.");audio.play().catch(()=>notify("Tap the sound again to allow audio playback."));flash(id);}}
function flash(id){const card=document.querySelector('.sound-card[data-id="'+CSS.escape(id)+'"]');if(card){card.classList.add("playing");setTimeout(()=>card.classList.remove("playing"),450);}}
function stopAll(){activeSources.forEach(src=>{try{if(src instanceof HTMLAudioElement){src.pause();src.currentTime=0;}else src.stop();}catch(e){}});activeSources=[];notify("All sounds stopped");}
async function addFiles(files){const allowed=["audio/mpeg","audio/wav","audio/x-wav","audio/ogg","audio/mp4","audio/aac","audio/webm"];let added=0;for(const file of files){if(!file.type.startsWith("audio/")&&!/\.(mp3|wav|ogg)$/i.test(file.name)){continue;}if(file.size>25*1024*1024){notify(file.name+" is over the 25 MB limit.");continue;}const sound={id:"user-"+Date.now()+"-"+Math.random().toString(36).slice(2,8),name:file.name.replace(/\.[^.]+$/,"").slice(0,36),color:["#8b72f8","#68c8d9","#f39b78","#d78be8","#76c99b"][added%5],blob:file};try{await dbPut(sound);added++;}catch(e){notify("Browser storage is full. Try a smaller file.");break;}}customSounds=await dbAll();render();if(added)notify("Added "+added+" sound"+(added===1?"":"s")+" to your board.");else if(!files.length)notify("Choose an audio file first.");}
function openEdit(id){const sound=customSounds.find(s=>s.id===id);if(!sound)return;editingId=id;$("soundName").value=sound.name;$("soundColor").value=sound.color||"#8b72f8";editDialog.showModal();}
$("editForm").addEventListener("submit",async e=>{if(e.submitter&&e.submitter.value==="cancel")return;e.preventDefault();const s=customSounds.find(x=>x.id===editingId);if(!s)return;s.name=$("soundName").value.trim()||"My sound";s.color=$("soundColor").value;await dbPut(s);editDialog.close();render();notify("Sound updated.");});
$("starterGrid").addEventListener("click",e=>{const card=e.target.closest(".sound-card");if(card)playSound(card.dataset.id);});
$("customGrid").addEventListener("click",async e=>{const edit=e.target.closest("[data-edit]");if(edit){e.stopPropagation();openEdit(edit.dataset.edit);return;}const card=e.target.closest(".sound-card");if(card)playSound(card.dataset.id);});
$("customGrid").addEventListener("contextmenu",async e=>{const card=e.target.closest(".sound-card");if(!card)return;e.preventDefault();const s=customSounds.find(x=>x.id===card.dataset.id);if(s&&confirm('Delete "'+s.name+'"?')){await dbDelete(s.id);customSounds=await dbAll();render();notify("Sound deleted.");}});
$("search").addEventListener("input",render);
$("masterVolume").addEventListener("input",e=>{masterVolume=Number(e.target.value)/100;$("volumeValue").value=e.target.value+"%";});
$("stopAll").addEventListener("click",stopAll);
$("addSound").addEventListener("click",()=>$("fileInput").click());
$("browseFiles").addEventListener("click",()=>$("fileInput").click());
fileInput.addEventListener("change",e=>{addFiles(Array.from(e.target.files));fileInput.value="";});
document.addEventListener("keydown",e=>{if(e.target.matches("input,textarea")||editDialog.open)return;if(e.key.toLowerCase()===" "){e.preventDefault();stopAll();return;}const n=Number(e.key);if(n>=1&&n<=9)playSound(starterSounds[n-1].id);});
["dragenter","dragover"].forEach(name=>document.addEventListener(name,e=>{e.preventDefault();document.body.classList.add("dragging");}));
["dragleave","drop"].forEach(name=>document.addEventListener(name,e=>{e.preventDefault();if(name==="drop")addFiles(Array.from(e.dataTransfer.files));document.body.classList.remove("dragging");}));
(async()=>{try{customSounds=await dbAll();}catch(e){notify("This browser may not support local sound storage.");}render();})();
const memeSearchInput = document.getElementById("memeSearch");
if (memeSearchInput) {
  memeSearchInput.addEventListener("input", () => {
    const query = memeSearchInput.value.trim().toLowerCase();
    document.querySelectorAll("#memeGrid .external-sound-card").forEach(card => {
      card.hidden = !card.dataset.memeName.includes(query);
    });
  });
}

// Show/hide the community meme library; remember the preference on this device.
const memeToggle = document.getElementById("toggleMemeSounds");
const memeGrid = document.getElementById("memeGrid");
const memeSearch = document.getElementById("memeSearch");
if (memeToggle && memeGrid && memeSearch) {
  const setMemeVisibility = visible => {
    memeGrid.hidden = !visible;
    memeSearch.hidden = !visible;
    memeToggle.textContent = visible ? "Hide meme sounds" : "Show meme sounds";
    memeToggle.setAttribute("aria-expanded", String(visible));
    try { localStorage.setItem("soundhub-memes-visible", String(visible)); } catch (e) {}
  };
  let memesVisible = true;
  try { memesVisible = localStorage.getItem("soundhub-memes-visible") !== "false"; } catch (e) {}
  setMemeVisibility(memesVisible);
  memeToggle.addEventListener("click", () => setMemeVisibility(memeGrid.hidden));
}


// Dev Uploaded: public shared sounds, with password-protected admin uploads.
const SB_URL = "https://frnytbbrqoruitvgxmcu.supabase.co";
const SB_KEY = "sb_publishable_DXwVGBEE7fDJbEQg5gD7-g_kJCqWOYU";
const DEV_BUCKET = "dev-uploaded";
let devSounds = [];
let devAdminPassword = "";
const devGrid = $("devUploadedGrid");
const devCount = $("devUploadedCount");
const devPanel = $("devUploadPanel");
const devFileInput = $("devFileInput");

function devFileName(path) {
  return path.replace(/^[0-9a-f-]{36}-/i, "").replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");
}
async function loadDevSounds() {
  try {
    const response = await fetch(SB_URL + "/storage/v1/object/list/" + DEV_BUCKET, {
      method: "POST",
      headers: { apikey: SB_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ prefix: "", limit: 500, offset: 0, sortBy: { column: "name", order: "asc" } })
    });
    if (!response.ok) throw new Error("Could not load shared sounds (" + response.status + ").");
    const files = await response.json();
    devSounds = files.filter(f => f.name && !f.name.endsWith("/")).map(f => ({
      id: f.name,
      name: devFileName(f.name),
      url: SB_URL + "/storage/v1/object/public/" + DEV_BUCKET + "/" + encodeURIComponent(f.name).replace(/%2F/g,"/")
    }));
    renderDevSounds();
  } catch (err) {
    devGrid.innerHTML = '<p class="empty-state">' + escapeHTML(err.message) + '</p>';
  }
}
function renderDevSounds() {
  devCount.textContent = devSounds.length;
  devGrid.innerHTML = devSounds.map(s => '<button class="sound-card" type="button" data-dev-id="' + escapeHTML(s.id) + '"><span class="sound-icon">♫</span><span class="sound-info"><span class="sound-name">' + escapeHTML(s.name) + '</span><span class="sound-sub">Shared sound</span></span><span class="play-indicator">▶</span></button>').join("");
}
$("devAdminButton").addEventListener("click", () => {
  if (devPanel.hidden) {
    const password = prompt("Enter the Dev Uploaded admin password:");
    if (password === null || !password) return;
    devAdminPassword = password;
    devPanel.hidden = false;
    $("devAdminButton").textContent = "Lock admin";
    notify("Admin upload unlocked for this tab.");
  } else {
    devAdminPassword = "";
    devPanel.hidden = true;
    $("devAdminButton").textContent = "Admin upload";
    notify("Admin upload locked.");
  }
});
$("devChooseFile").addEventListener("click", () => devFileInput.click());
devFileInput.addEventListener("change", async e => {
  const file = e.target.files[0];
  if (!file) return;
  if (!devAdminPassword) { notify("Unlock admin upload first."); return; }
  const form = new FormData();
  form.append("file", file);
  $("devChooseFile").disabled = true;
  $("devChooseFile").textContent = "Uploading...";
  try {
    const response = await fetch(SB_URL + "/functions/v1/soundhub-upload", {
      method: "POST",
      headers: { "x-admin-password": devAdminPassword, apikey: SB_KEY },
      body: form
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Upload failed.");
    notify("Uploaded " + file.name + " for everyone!");
    await loadDevSounds();
  } catch (err) {
    notify(err.message);
    if (err.message.toLowerCase().includes("incorrect")) {
      devAdminPassword = "";
      devPanel.hidden = true;
      $("devAdminButton").textContent = "Admin upload";
    }
  } finally {
    $("devChooseFile").disabled = false;
    $("devChooseFile").textContent = "Choose audio";
    devFileInput.value = "";
  }
});
devGrid.addEventListener("click", e => {
  const card = e.target.closest("[data-dev-id]");
  if (!card) return;
  const sound = devSounds.find(s => s.id === card.dataset.devId);
  if (!sound) return;
  const audio = new Audio(sound.url);
  audio.volume = masterVolume;
  activeSources.push(audio);
  audio.onended = () => { activeSources = activeSources.filter(x => x !== audio); };
  audio.onerror = () => notify("Couldn't play this shared sound.");
  audio.play().catch(() => notify("Tap again to play this sound."));
});
loadDevSounds();
