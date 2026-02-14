/* Tonada Studio Prototype
   Offline interactive demo
*/

const el = (id) => document.getElementById(id);

const state = {
  brandType: "cafe",
  brandPersonality: "minimal",
  timeOfDay: "morning",
  mood: 55,
  energy: 60,
  crowd: 65,
  noise: 45,
  seasonCool: false,
  focusMode: false,
  seed: 1
};

const dictionaries = {
  brandType: {
    cafe: {
      base: "Warm, clean, and quietly confident",
      instruments: ["Rhodes", "soft drums", "upright bass", "vinyl texture", "gentle synth pad"],
      dont: ["aggressive distortion", "sudden drops", "harsh sibilant hats"],
      do: ["steady groove", "soft transients", "room friendly low end"]
    },
    gym: {
      base: "Focused drive with controlled aggression",
      instruments: ["tight kick", "punchy bass", "percussive synth", "staccato keys", "claps"],
      dont: ["sleepy melodies", "thin low end", "slow intros"],
      do: ["clear downbeats", "high energy build", "strong momentum"]
    },
    hotel: {
      base: "Luxury calm with subtle movement",
      instruments: ["silky pads", "brushed percussion", "warm strings", "clean piano", "soft bass"],
      dont: ["cheap synth leads", "over compressed mix", "cartoonish samples"],
      do: ["space and air", "smooth transitions", "elegant harmony"]
    },
    retail: {
      base: "Bright and confident, never distracting",
      instruments: ["light guitar", "clean pop drums", "sparkly synth", "subtle hooks", "hand percussion"],
      dont: ["long ambient drones", "dark heavy moods", "random tempo changes"],
      do: ["uplifting feel", "consistent pulse", "clear midrange"]
    },
    restaurant: {
      base: "Tasteful ambience that supports conversation",
      instruments: ["acoustic guitar", "soft keys", "brush kit", "light bass", "ambient room"],
      dont: ["loud bass peaks", "sharp transient spikes", "busy fills"],
      do: ["comfortable dynamics", "balanced spectrum", "gentle groove"]
    },
    cowork: {
      base: "Productive flow with minimal attention cost",
      instruments: ["minimal synth", "soft percussion", "sub bass", "airy plucks", "light arps"],
      dont: ["catchy vocals", "dramatic breaks", "complex solos"],
      do: ["repetition with variation", "steady tempo", "focus friendly mix"]
    }
  },
  personality: {
    minimal: {
      adjectives: ["minimal", "modern", "clean"],
      modeBias: "major",
      texture: ["clean", "precise", "airy"],
      avoid: ["too many layers", "busy percussion", "overt melodies"]
    },
    warm: {
      adjectives: ["warm", "inviting", "human"],
      modeBias: "major",
      texture: ["rounded", "organic", "soft"],
      avoid: ["cold sterile synths", "harsh highs", "clinical feel"]
    },
    luxury: {
      adjectives: ["premium", "elegant", "refined"],
      modeBias: "minor",
      texture: ["silky", "spacious", "smooth"],
      avoid: ["cheap presets", "over bright leads", "loose timing"]
    },
    bold: {
      adjectives: ["bold", "energetic", "confident"],
      modeBias: "minor",
      texture: ["punchy", "driven", "tight"],
      avoid: ["weak kick", "slow ramps", "low contrast"]
    },
    playful: {
      adjectives: ["playful", "colorful", "surprising"],
      modeBias: "major",
      texture: ["bouncy", "bright", "quirky"],
      avoid: ["too serious tone", "dark drones", "over polished feel"]
    }
  },
  timeOfDay: {
    morning: {tempoBias: -8, moodBias: +8, label: "Morning"},
    midday: {tempoBias: +0, moodBias: +0, label: "Midday"},
    evening: {tempoBias: -4, moodBias: -6, label: "Evening"},
    late: {tempoBias: -10, moodBias: -10, label: "Late"}
  }
};

const scales = {
  moodWord(v){
    if(v < 30) return "Calm";
    if(v < 70) return "Balanced";
    return "Excited";
  },
  energyWord(v){
    if(v < 30) return "Low";
    if(v < 70) return "Medium";
    return "High";
  },
  crowdWord(v){
    if(v < 30) return "Empty";
    if(v < 70) return "Busy";
    return "Packed";
  },
  noiseWord(v){
    if(v < 30) return "Quiet";
    if(v < 70) return "Moderate";
    return "Loud";
  }
};

function clamp(n, a, b){ return Math.max(a, Math.min(b, n)); }
function lerp(a, b, t){ return a + (b - a) * t; }
function pct(n, a, b){ return (n - a) / (b - a); }

function seededRand(){
  state.seed = (state.seed * 1664525 + 1013904223) % 4294967296;
  return state.seed / 4294967296;
}

function pick(arr){
  return arr[Math.floor(seededRand() * arr.length)];
}

function uniq(arr){
  return [...new Set(arr)];
}

function calcSonicDNA(){
  const bt = dictionaries.brandType[state.brandType];
  const p = dictionaries.personality[state.brandPersonality];
  const t = dictionaries.timeOfDay[state.timeOfDay];

  const moodAdj = state.mood + t.moodBias + (state.focusMode ? -10 : 0);
  const energyAdj = state.energy + (state.focusMode ? -8 : 0);

  const mood01 = clamp(moodAdj, 0, 100) / 100;
  const energy01 = clamp(energyAdj, 0, 100) / 100;
  const crowd01 = state.crowd / 100;
  const noise01 = state.noise / 100;

  const bpmBase = 92 + t.tempoBias + (state.brandType === "gym" ? 28 : 0) + (state.brandType === "retail" ? 8 : 0);
  const bpm = Math.round(clamp(bpmBase + lerp(-10, 22, energy01) + lerp(-6, 10, crowd01), 70, 155));

  const intensity = clamp(Math.round(lerp(20, 95, (energy01 * 0.55 + mood01 * 0.25 + crowd01 * 0.20))), 18, 96);

  const mode = decideMode(p.modeBias, mood01, energy01);
  const key = decideKey(state.brandType, state.brandPersonality);

  const texture = decideTexture(p.texture, noise01, state.seasonCool, state.focusMode);

  const instruments = decideInstruments(bt.instruments, p, state.brandType, state.focusMode, state.seasonCool);

  const doRules = buildDo(bt, p, noise01, state.focusMode, intensity);
  const dontRules = buildDont(bt, p, noise01, state.focusMode);

  const identity = buildIdentity(bt.base, p.adjectives, state.brandType, state.timeOfDay, scales.moodWord(state.mood), scales.energyWord(state.energy), state.focusMode);

  const promptOne = buildPromptOne(state.brandType, state.brandPersonality, bpm, key, mode, texture, instruments, intensity, state.focusMode);

  const explain = buildExplain(bpm, intensity, mode, texture, instruments, noise01, crowd01);

  return { bpm, intensity, key, mode, texture, instruments, doRules, dontRules, identity, promptOne, explain };
}

function decideMode(modeBias, mood01, energy01){
  const wantMajor = (modeBias === "major");
  const happy = (mood01 > 0.58);
  const driven = (energy01 > 0.62);
  if(wantMajor){
    if(happy) return "Major";
    return driven ? "Mixolydian" : "Dorian";
  } else {
    if(happy && driven) return "Dorian";
    return (mood01 < 0.45) ? "Minor" : "Phrygian";
  }
}

function decideKey(brandType, personality){
  const pool = ["C", "D", "E", "F", "G", "A", "B"];
  const bias = {
    cafe: ["D","F","G","A"],
    gym: ["E","F","A","B"],
    hotel: ["C","D","F","G"],
    retail: ["C","E","G","A"],
    restaurant: ["D","F","G"],
    cowork: ["C","D","E","G"]
  }[brandType] || pool;

  const alt = personality === "playful" ? ["C","E","A"] : (personality === "luxury" ? ["D","F","G"] : bias);
  return pick(alt);
}

function decideTexture(baseTexture, noise01, seasonCool, focusMode){
  const a = [...baseTexture];
  if(noise01 > 0.65) a.push("tight");
  if(noise01 < 0.35) a.push("delicate");
  if(seasonCool) a.push("glassy");
  else a.push("warm");
  if(focusMode) a.push("minimal");
  return uniq(a).slice(0, 4);
}

function decideInstruments(base, p, brandType, focusMode, seasonCool){
  let arr = [...base];
  if(brandType === "gym") arr.push("riser FX", "driving hats");
  if(brandType === "hotel") arr.push("soft mallets");
  if(p.adjectives.includes("minimal")) arr.push("subtle click percussion");
  if(p.adjectives.includes("playful")) arr.push("quirky plucks");
  if(seasonCool) arr.push("crisp top layer");
  if(focusMode){
    arr = arr.filter(x => !x.includes("hook") && !x.includes("lead"));
    arr.push("low complexity rhythm");
  }
  return uniq(arr).slice(0, 8);
}

function buildDo(bt, p, noise01, focusMode, intensity){
  const list = [];
  list.push(...bt.do);
  if(p.adjectives.includes("premium")) list.push("use tasteful voicings and wide stereo space");
  if(p.adjectives.includes("bold")) list.push("keep drums tight with strong groove clarity");
  if(p.adjectives.includes("warm")) list.push("favor rounded transients and gentle saturation");
  if(noise01 > 0.65) list.push("keep mids clean so music stays readable in noise");
  if(focusMode) list.push("reduce hook density and avoid lyrical content");
  if(intensity > 75) list.push("use controlled builds, avoid sudden jumps");
  return uniq(list).slice(0, 6);
}

function buildDont(bt, p, noise01, focusMode){
  const list = [];
  list.push(...bt.dont);
  list.push(...p.avoid);
  if(noise01 < 0.35) list.push("avoid sharp hats and bright spikes");
  if(focusMode) list.push("avoid dramatic drops or attention grabbing motifs");
  return uniq(list).slice(0, 6);
}

function buildIdentity(base, adjectives, brandType, timeOfDay, moodWord, energyWord, focusMode){
  const space = {
    cafe: "a cafe space",
    gym: "a training space",
    hotel: "a lounge space",
    retail: "a retail space",
    restaurant: "a dining space",
    cowork: "a coworking space"
  }[brandType] || "a space";

  const focus = focusMode ? "with a focus friendly mix" : "with a natural flow";
  const adj = adjectives.join(", ");
  return `${base}. ${adj}. Designed for ${space} in the ${timeOfDay}, feeling ${moodWord} with ${energyWord} energy, ${focus}.`;
}

function buildPromptOne(brandType, personality, bpm, key, mode, textureArr, instruments, intensity, focusMode){
  const space = {
    cafe: "cafe",
    gym: "gym",
    hotel: "hotel lounge",
    retail: "retail store",
    restaurant: "restaurant",
    cowork: "coworking space"
  }[brandType] || "space";
  const vibe = {
    minimal: "minimal modern",
    warm: "warm inviting",
    luxury: "premium elegant",
    bold: "bold energetic",
    playful: "playful bright"
  }[personality] || "modern";
  const texture = textureArr.join(", ");
  const inst = instruments.slice(0, 5).join(", ");
  const focus = focusMode ? "no vocals, low attention cost" : "no distracting vocals";
  return `Create a ${vibe} track for a ${space} at ${bpm} BPM in ${key} ${mode}. Texture: ${texture}. Instruments: ${inst}. Intensity ${intensity} out of 100, ${focus}, smooth transitions.`;
}

function buildExplain(bpm, intensity, mode, texture, instruments, noise01, crowd01){
  const lines = [];
  lines.push(`Tempo is set to ${bpm} to match energy and crowd flow.`);
  lines.push(`Intensity is ${intensity}, balancing engagement with comfort.`);
  lines.push(`Mode is ${mode} to shape emotional color without overpowering the space.`);
  lines.push(`Texture picks ${texture.join(", ")} to stay readable at the current noise level.`);
  lines.push(`Instrumentation prioritizes ${instruments.slice(0, 3).join(", ")} for a consistent brand imprint.`);
  lines.push(`Noise and crowd influence the mix clarity and rhythmic density to avoid fatigue.`);
  return lines.join(" ");
}

function buildPromptPack(dna){
  const shortPrompt = dna.promptOne;

  const detailedPrompt = [
    `Goal: brand owned adaptive music that stays consistent with the Sonic DNA.`,
    `Tempo: ${dna.bpm} BPM.`,
    `Key and mode: ${dna.key} ${dna.mode}.`,
    `Intensity: ${dna.intensity} out of 100.`,
    `Texture: ${dna.texture.join(", ")}.`,
    `Instrumentation palette: ${dna.instruments.join(", ")}.`,
    `Do: ${dna.doRules.join("; ")}.`,
    `Do not: ${dna.dontRules.join("; ")}.`,
    `Structure: intro 8 bars, loop friendly body 32 bars, gentle variation every 8 bars, seamless ending.`,
    `Mix: keep midrange clear, avoid harsh highs, low end controlled, no sudden peaks.`,
    `Transitions: allow smooth crossfade to nearby mood and energy states.`
  ].join("\n");

  const loopPrompt = [
    `Create a loopable version at ${dna.bpm} BPM in ${dna.key} ${dna.mode}.`,
    `Keep the motif subtle, repeat with micro variation, and ensure seamless loop points.`,
    `No vocals. Avoid attention grabbing breaks. Maintain ${dna.texture.join(", ")} texture.`
  ].join("\n");

  const transitionPrompt = [
    `Create a 10 second transition layer that can move between two nearby contexts without a drop.`,
    `Keep tempo locked at ${dna.bpm} BPM. Use filter, pad, and percussion density changes.`,
    `Preserve brand timbre. No sudden hits. Keep the energy curve smooth.`
  ].join("\n");

  const fallbackPrompt = [
    `Regenerate with stricter guardrails.`,
    `No vocals. No harsh highs. No distortion. No sudden drops.`,
    `Keep ${dna.texture.join(", ")} texture and the same BPM, key, and mode.`,
    `Focus on comfort and consistency, small variations only.`
  ].join("\n");

  return { shortPrompt, detailedPrompt, loopPrompt, transitionPrompt, fallbackPrompt };
}

function buildPayload(dna){
  return {
    brand: {
      space_type: state.brandType,
      personality: state.brandPersonality,
      time_of_day: state.timeOfDay,
      focus_mode: state.focusMode,
      cool_season_palette: state.seasonCool
    },
    context: {
      mood: state.mood,
      energy: state.energy,
      crowd: state.crowd,
      noise: state.noise
    },
    sonic_dna: {
      identity: dna.identity,
      bpm: dna.bpm,
      intensity: dna.intensity,
      key: dna.key,
      mode: dna.mode,
      texture: dna.texture,
      instruments: dna.instruments,
      do: dna.doRules,
      do_not: dna.dontRules
    },
    prompts: buildPromptPack(dna),
    generated_at: new Date().toISOString()
  };
}

function setTab(view){
  document.querySelectorAll(".tab").forEach(b => {
    const active = b.dataset.view === view;
    b.classList.toggle("is-active", active);
    b.setAttribute("aria-selected", active ? "true" : "false");
  });
  document.querySelectorAll(".view").forEach(v => v.classList.remove("is-active"));
  el(`view-${view}`).classList.add("is-active");
  window.scrollTo({top:0, behavior:"smooth"});
}

function showToast(msg){
  const t = el("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => t.classList.remove("show"), 1400);
}

function copyText(text){
  navigator.clipboard.writeText(text).then(() => showToast("Copied"));
}

function renderDNA(){
  const dna = calcSonicDNA();

  el("identity").textContent = dna.identity;

  el("bpm").textContent = String(dna.bpm);
  el("intensity").textContent = String(dna.intensity);

  const bpmPct = clamp((dna.bpm - 70) / (155 - 70), 0, 1);
  el("bpmBar").style.width = `${Math.round(bpmPct * 100)}%`;

  const intPct = clamp(dna.intensity / 100, 0, 1);
  el("intensityBar").style.width = `${Math.round(intPct * 100)}%`;

  el("keyMode").innerHTML = pill(`${dna.key} ${dna.mode}`);
  el("texture").innerHTML = dna.texture.map(t => pill(t)).join("");

  el("instruments").innerHTML = dna.instruments.map(x => `<span class="tag">${escapeHtml(x)}</span>`).join("");

  el("doRules").innerHTML = dna.doRules.map(r => `<li>${escapeHtml(r)}</li>`).join("");
  el("dontRules").innerHTML = dna.dontRules.map(r => `<li>${escapeHtml(r)}</li>`).join("");

  el("promptOne").textContent = dna.promptOne;
  el("explain").textContent = dna.explain;

  const pack = buildPromptPack(dna);
  el("packShort").textContent = pack.shortPrompt;
  el("packLong").textContent = pack.detailedPrompt;
  el("packLoop").textContent = pack.loopPrompt;
  el("packTransition").textContent = pack.transitionPrompt;
  el("packFallback").textContent = pack.fallbackPrompt;

  const payload = buildPayload(dna);
  el("jsonOut").textContent = JSON.stringify(payload, null, 2);

  return { dna, payload };
}

function pill(text){
  return `<span class="pillchip">${escapeHtml(text)}</span>`;
}

function escapeHtml(s){
  return String(s)
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;")
    .replaceAll("'","&#039;");
}

function wireControls(){
  const ids = ["brandType","brandPersonality","timeOfDay","mood","energy","crowd","noise","seasonCool","focusMode"];
  ids.forEach(id => {
    const node = el(id);
    node.addEventListener("input", () => {
      if(node.type === "checkbox") state[id] = node.checked;
      else state[id] = node.value;
      if(id === "mood") state.mood = Number(node.value);
      if(id === "energy") state.energy = Number(node.value);
      if(id === "crowd") state.crowd = Number(node.value);
      if(id === "noise") state.noise = Number(node.value);

      el("moodVal").textContent = scales.moodWord(state.mood);
      el("energyVal").textContent = scales.energyWord(state.energy);
      el("crowdVal").textContent = scales.crowdWord(state.crowd);
      el("noiseVal").textContent = scales.noiseWord(state.noise);

      renderDNA();
    });
  });

  el("generateBtn").addEventListener("click", () => {
    state.seed = Math.floor(Math.random() * 1e9) + 1;
    renderDNA();
    showToast("Fresh variation generated");
  });

  el("exportBtn").addEventListener("click", () => {
    const { payload } = renderDNA();
    const blob = new Blob([JSON.stringify(payload, null, 2)], {type:"application/json"});
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "tonada_payload.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 500);
    showToast("JSON exported");
  });

  el("copyPromptBtn").addEventListener("click", () => copyText(el("promptOne").textContent));
  el("copyReasonBtn").addEventListener("click", () => copyText(el("explain").textContent));
  el("copyJsonBtn").addEventListener("click", () => copyText(el("jsonOut").textContent));

  document.querySelectorAll("[data-copy]").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-copy");
      copyText(el(id).textContent);
    });
  });

  el("copyShareBtn").addEventListener("click", () => {
    const msg = `Hi Jonathan, I built a small offline interactive prototype that explores how brand owned music could adapt to venue context in real time. It generates Sonic DNA, prompt packs, and an API ready JSON output. Happy to share it and walk through it in a quick call.`;
    copyText(msg);
  });
}

const scenes = [
  {
    title: "Morning cafe focus",
    desc: "Quiet productivity with warm minimal groove and low attention cost.",
    set: { brandType:"cafe", brandPersonality:"warm", timeOfDay:"morning", mood:48, energy:45, crowd:35, noise:22, focusMode:true, seasonCool:false },
    badges: ["Calm", "Focus", "Warm"]
  },
  {
    title: "Lunch retail flow",
    desc: "Uplifting energy with clear pulse and bright friendly texture.",
    set: { brandType:"retail", brandPersonality:"minimal", timeOfDay:"midday", mood:62, energy:65, crowd:70, noise:55, focusMode:false, seasonCool:true },
    badges: ["Upbeat", "Clear", "Modern"]
  },
  {
    title: "Evening hotel lounge",
    desc: "Elegant calm, smooth transitions, spacious premium ambience.",
    set: { brandType:"hotel", brandPersonality:"luxury", timeOfDay:"evening", mood:40, energy:38, crowd:45, noise:30, focusMode:false, seasonCool:false },
    badges: ["Premium", "Smooth", "Spacious"]
  },
  {
    title: "Late gym peak",
    desc: "High momentum with tight drums and controlled intensity.",
    set: { brandType:"gym", brandPersonality:"bold", timeOfDay:"late", mood:72, energy:88, crowd:85, noise:75, focusMode:false, seasonCool:true },
    badges: ["High", "Tight", "Drive"]
  },
  {
    title: "Rainy day restaurant",
    desc: "Soft conversation friendly groove with rounded transients.",
    set: { brandType:"restaurant", brandPersonality:"warm", timeOfDay:"evening", mood:28, energy:34, crowd:40, noise:26, focusMode:false, seasonCool:false },
    badges: ["Calm", "Cozy", "Tasteful"]
  },
  {
    title: "Weekend playful cafe",
    desc: "Bright bouncy color with gentle hooks and smile energy.",
    set: { brandType:"cafe", brandPersonality:"playful", timeOfDay:"midday", mood:78, energy:60, crowd:72, noise:58, focusMode:false, seasonCool:false },
    badges: ["Playful", "Bright", "Fun"]
  }
];

function renderScenes(){
  const grid = el("sceneGrid");
  grid.innerHTML = scenes.map((s, i) => `
    <div class="scene" data-scene="${i}">
      <h3>${escapeHtml(s.title)}</h3>
      <p>${escapeHtml(s.desc)}</p>
      <div class="meta">${s.badges.map(b => `<span class="badge">${escapeHtml(b)}</span>`).join("")}</div>
    </div>
  `).join("");

  grid.querySelectorAll(".scene").forEach(card => {
    card.addEventListener("click", async () => {
      const idx = Number(card.getAttribute("data-scene"));
      await applyScene(scenes[idx].set);
      showToast("Scene applied");
      setTab("demo");
    });
  });
}

async function applyScene(target){
  const steps = 14;
  const start = {...state};

  for(let i=1;i<=steps;i++){
    const t = i/steps;

    state.brandType = target.brandType;
    state.brandPersonality = target.brandPersonality;
    state.timeOfDay = target.timeOfDay;

    state.mood = Math.round(lerp(start.mood, target.mood, t));
    state.energy = Math.round(lerp(start.energy, target.energy, t));
    state.crowd = Math.round(lerp(start.crowd, target.crowd, t));
    state.noise = Math.round(lerp(start.noise, target.noise, t));

    state.focusMode = target.focusMode;
    state.seasonCool = target.seasonCool;

    syncControls();
    renderDNA();

    await new Promise(r => setTimeout(r, 22));
  }
}

function syncControls(){
  el("brandType").value = state.brandType;
  el("brandPersonality").value = state.brandPersonality;
  el("timeOfDay").value = state.timeOfDay;

  el("mood").value = state.mood;
  el("energy").value = state.energy;
  el("crowd").value = state.crowd;
  el("noise").value = state.noise;

  el("seasonCool").checked = state.seasonCool;
  el("focusMode").checked = state.focusMode;

  el("moodVal").textContent = scales.moodWord(state.mood);
  el("energyVal").textContent = scales.energyWord(state.energy);
  el("crowdVal").textContent = scales.crowdWord(state.crowd);
  el("noiseVal").textContent = scales.noiseWord(state.noise);
}

function wireTabs(){
  document.querySelectorAll(".tab").forEach(btn => {
    btn.addEventListener("click", () => setTab(btn.dataset.view));
  });
}

const matcherProfiles = [
  { id:"cafe_minimal", label:"Cafe minimal modern", set:{brandType:"cafe", brandPersonality:"minimal", timeOfDay:"morning", mood:52, energy:52, crowd:55, noise:35, focusMode:true, seasonCool:true} },
  { id:"hotel_luxury", label:"Hotel lounge premium", set:{brandType:"hotel", brandPersonality:"luxury", timeOfDay:"evening", mood:38, energy:35, crowd:45, noise:28, focusMode:false, seasonCool:false} },
  { id:"gym_bold", label:"Gym bold drive", set:{brandType:"gym", brandPersonality:"bold", timeOfDay:"late", mood:70, energy:85, crowd:80, noise:70, focusMode:false, seasonCool:true} },
  { id:"retail_warm", label:"Retail warm inviting", set:{brandType:"retail", brandPersonality:"warm", timeOfDay:"midday", mood:60, energy:62, crowd:68, noise:55, focusMode:false, seasonCool:false} },
  { id:"cowork_minimal", label:"Cowork minimal focus", set:{brandType:"cowork", brandPersonality:"minimal", timeOfDay:"midday", mood:46, energy:44, crowd:45, noise:32, focusMode:true, seasonCool:true} },
  { id:"restaurant_warm", label:"Restaurant warm ambience", set:{brandType:"restaurant", brandPersonality:"warm", timeOfDay:"evening", mood:32, energy:34, crowd:42, noise:26, focusMode:false, seasonCool:false} }
];

function initMatcher(){
  const a = el("matchA");
  const b = el("matchB");
  a.innerHTML = matcherProfiles.map(p => `<option value="${p.id}">${escapeHtml(p.label)}</option>`).join("");
  b.innerHTML = matcherProfiles.map(p => `<option value="${p.id}">${escapeHtml(p.label)}</option>`).join("");
  b.value = "hotel_luxury";

  el("compareBtn").addEventListener("click", () => {
    const pa = matcherProfiles.find(x => x.id === a.value);
    const pb = matcherProfiles.find(x => x.id === b.value);
    const out = compareProfiles(pa, pb);
    el("compareOut").innerHTML = out;
    showToast("Comparison updated");
  });

  const pa = matcherProfiles[0];
  const pb = matcherProfiles.find(x => x.id === "hotel_luxury");
  el("compareOut").innerHTML = compareProfiles(pa, pb);
}

function compareProfiles(pa, pb){
  const dnaA = calcDNAFromSet(pa.set);
  const dnaB = calcDNAFromSet(pb.set);

  const diffBpm = dnaB.bpm - dnaA.bpm;
  const diffInt = dnaB.intensity - dnaA.intensity;

  const txt = [];
  txt.push(`<div><span class="k">BPM</span> A ${dnaA.bpm} and B ${dnaB.bpm}. ${diffBpm === 0 ? "Same tempo target." : (diffBpm > 0 ? "B is faster for more momentum." : "B is slower for more comfort.")}</div>`);
  txt.push(`<div><span class="k">Intensity</span> A ${dnaA.intensity} and B ${dnaB.intensity}. ${diffInt === 0 ? "Same intensity." : (diffInt > 0 ? "B is more intense." : "B is more relaxed.")}</div>`);
  txt.push(`<div><span class="k">Mode</span> A ${escapeHtml(dnaA.key)} ${escapeHtml(dnaA.mode)} and B ${escapeHtml(dnaB.key)} ${escapeHtml(dnaB.mode)}.</div>`);
  txt.push(`<div><span class="k">Texture</span> A ${escapeHtml(dnaA.texture.join(", "))}. B ${escapeHtml(dnaB.texture.join(", "))}.</div>`);
  txt.push(`<div><span class="k">Palette</span> A highlights ${escapeHtml(dnaA.instruments.slice(0,3).join(", "))}. B highlights ${escapeHtml(dnaB.instruments.slice(0,3).join(", "))}.</div>`);

  txt.push(`<div class="box"><strong>Quick action plan</strong><div style="margin-top:8px">Keep B brand timbre, then shift toward A by lowering intensity, simplifying percussion, and warming the texture. Maintain a stable tempo and crossfade using transition layers rather than drops.</div></div>`);

  return txt.join("");
}

function calcDNAFromSet(set){
  const saved = {...state};
  Object.assign(state, set);
  const dna = calcSonicDNA();
  Object.assign(state, saved);
  return dna;
}

function init(){
  wireTabs();
  wireControls();
  renderScenes();
  initMatcher();
  syncControls();
  renderDNA();
}

init();
