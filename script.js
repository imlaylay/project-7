/*
  Animal Orchestra
  Sample-based instrument player.
  Add licensed audio samples in sounds/<instrument>/<NOTE>.mp3
  Example: sounds/accordion/C4.mp3, sounds/flute/D4.mp3, etc.
*/
const instruments = {
  accordion: { name: "Accordion Cat", folder: "accordion", key: "A" },
  flute:     { name: "Flute Mouse", folder: "flute", key: "S" },
  guitar:    { name: "Guitar Puppy", folder: "guitar", key: "D" },
  piano:     { name: "Piano Hamster", folder: "piano", key: "F" }
};

const notes = ["C4", "D4", "E4", "F4", "G4", "A4", "B4"];
const noteKeys = ["a", "s", "d", "f", "g", "h", "j"];
const selected = new Set();
const activeVoices = new Map();
let muted = false;
let toastTimer;

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

const stageStatus = $("#stageStatus");
const selectedName = $("#selectedInstrumentName");
const soundNote = $("#soundNote");
const toast = $("#toast");

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
}

function syncSelection() {
  $$("[data-instrument]").forEach((button) => {
    const active = selected.has(button.dataset.instrument);
    button.setAttribute("aria-pressed", String(active));
  });

  const names = [...selected].map((id) => instruments[id].name);
  selectedName.textContent = names.length ? names.join(" + ") : "Choose your musicians";
  stageStatus.textContent = names.length
    ? `${names.length} musician${names.length > 1 ? "s" : ""} in your band`
    : "Choose a musician to begin";

  soundNote.textContent = names.length
    ? "Your selected instruments will play together when you press a note."
    : "Select one or more animals above. Their instruments will play the same notes together.";
}

function toggleInstrument(id) {
  if (!instruments[id]) return;
  if (selected.has(id)) {
    selected.delete(id);
    stopInstrument(id);
    showToast(`${instruments[id].name} left the band`);
  } else {
    selected.add(id);
    showToast(`${instruments[id].name} joined the band`);
  }
  syncSelection();
}

$$("[data-instrument]").forEach((button) => {
  button.addEventListener("click", () => toggleInstrument(button.dataset.instrument));
});

function samplePath(instrumentId, note) {
  return `sounds/${instruments[instrumentId].folder}/${note}.mp3`;
}

function playSample(instrumentId, note) {
  if (muted) return;
  const key = `${instrumentId}-${note}`;
  stopVoice(key);

  const audio = new Audio(samplePath(instrumentId, note));
  audio.preload = "auto";
  audio.volume = instrumentId === "flute" ? 3.0 : 0.85;
  activeVoices.set(key, audio);
  

  audio.addEventListener("ended", () => activeVoices.delete(key), { once: true });
  audio.addEventListener("error", () => {
    activeVoices.delete(key);
    showToast(`Add a ${note} sample for ${instruments[instrumentId].name} in the sounds folder.`);
  }, { once: true });

  audio.play().catch(() => {
    activeVoices.delete(key);
    showToast("Audio could not play. Click the page once and check your sound files.");
  });
}

function stopVoice(key) {
  const audio = activeVoices.get(key);
  if (audio) {
    audio.pause();
    audio.currentTime = 0;
    activeVoices.delete(key);
  }
}

function stopInstrument(id) {
  [...activeVoices.keys()].filter((key) => key.startsWith(`${id}-`)).forEach(stopVoice);
}

function stopAll() {
  [...activeVoices.keys()].forEach(stopVoice);
  $$(".piano-key").forEach((key) => key.classList.remove("is-playing"));
}

function animateSelectedAnimals() {
  selected.forEach((id) => {
    $$(`[data-instrument="${id}"]`).forEach((button) => {
      const image = $("img", button);
      if (!image) return;
      image.classList.remove("is-playing-anim");
      // Restart CSS animation after the browser has applied the class removal.
      void image.offsetWidth;
      image.classList.add("is-playing-anim");
    });
  });
}

function playNote(note, keyButton) {
  if (selected.size === 0) {
    showToast("Choose at least one animal first!");
    return;
  }
  selected.forEach((id) => playSample(id, note));
  animateSelectedAnimals();
  if (keyButton) {
    keyButton.classList.add("is-playing");
    setTimeout(() => keyButton.classList.remove("is-playing"), 140);
  }
}

$$(".piano-key").forEach((button) => {
  button.addEventListener("click", () => playNote(button.dataset.note, button));
});

document.addEventListener("keydown", (event) => {
  if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
  const target = event.target;
  if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
  const index = noteKeys.indexOf(event.key.toLowerCase());
  if (index === -1) return;
  event.preventDefault();
  const keyButton = $(`.piano-key[data-note="${notes[index]}"]`);
  playNote(notes[index], keyButton);
});

$("#stopButton").addEventListener("click", () => {
  stopAll();
  showToast("All instruments stopped");
});

$("#clearButton").addEventListener("click", () => {
  stopAll();
  selected.clear();
  syncSelection();
  showToast("Your band is cleared");
});

$("#soundToggle").addEventListener("click", () => {
  muted = !muted;
  $("#soundToggle").classList.toggle("is-muted", muted);
  $("#soundToggle").setAttribute("aria-pressed", String(!muted));
  $("#soundToggleText").textContent = muted ? "SOUND OFF" : "SOUND ON";
  if (muted) stopAll();
});

syncSelection();
