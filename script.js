const audio = document.getElementById("audioPlayer");
const categoryContainer = document.getElementById("categoryContainer");
const categoriesSection = document.getElementById("library");
const currentTimeEl = document.getElementById("currentTime");
const libraryCount = document.getElementById("libraryCount");
const nextBtn = document.getElementById("nextBtn");
const playFeatured = document.getElementById("playFeatured");
const playPauseBtn = document.getElementById("playPauseBtn");
const playerArtist = document.getElementById("playerArtist");
const playerCover = document.getElementById("playerCover");
const playerTitle = document.getElementById("playerTitle");
const prevBtn = document.getElementById("prevBtn");
const repeatBtn = document.getElementById("repeatBtn");
const resultCount = document.getElementById("resultCount");
const searchInput = document.getElementById("searchInput");
const searchResults = document.getElementById("searchResults");
const searchResultsSection = document.getElementById("searchResultsSection");
const seekBar = document.getElementById("seekBar");
const shuffleBtn = document.getElementById("shuffleBtn");
const totalTimeEl = document.getElementById("totalTime");
const volumeSlider = document.getElementById("volumeSlider");

let songs = [];
let currentIndex = 0;
let isPlaying = false;
let isSeeking = false;
let isShuffle = false;
let repeatMode = "all"; // "off", "all", or "one"

const repeatLabels = {
  off: "Repeat off",
  all: "Repeat all",
  one: "Repeat one",
};

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return "0:00";
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainder}`;
}

function parseDuration(duration) {
  const [minutes, seconds] = duration.split(":").map(Number);
  return minutes * 60 + seconds;
}

function normalize(value) {
  return value.trim().toLowerCase();
}

function createSongCard(song, index) {
  const button = document.createElement("button");
  button.className = "song-card";
  button.type = "button";
  button.dataset.index = index;
  button.setAttribute("aria-label", `Play ${song.title} by ${song.artist}`);

  button.innerHTML = `
    <img class="song-cover" src="${song.cover}" alt="${song.title} cover" />
    <h3 class="song-title">${song.title}</h3>
    <p class="song-artist">${song.artist}</p>
    <p class="song-meta">
      <span>${song.category}</span>
      <span>${song.duration}</span>
    </p>
  `;

  button.addEventListener("click", () => playSong(index));
  return button;
}

// Build Spotify-style horizontal shelves from the category value in songs.json.
function renderCategories(list = songs) {
  const grouped = list.reduce((collection, song, index) => {
    const item = { ...song, originalIndex: songs.indexOf(song) === -1 ? index : songs.indexOf(song) };
    collection[item.category] = collection[item.category] || [];
    collection[item.category].push(item);
    return collection;
  }, {});

  categoryContainer.innerHTML = "";

  Object.entries(grouped).forEach(([category, categorySongs]) => {
    const block = document.createElement("section");
    block.className = "category-block";
    block.innerHTML = `
      <div class="section-heading">
        <h2>${category}</h2>
        <p>${categorySongs.length} songs</p>
      </div>
      <div class="song-grid"></div>
    `;

    const grid = block.querySelector(".song-grid");
    categorySongs.forEach((song) => grid.appendChild(createSongCard(song, song.originalIndex)));
    categoryContainer.appendChild(block);
  });

  updateActiveCards();
}

// Search stays client-side and updates immediately as the user types.
function renderSearchResults(query) {
  const term = normalize(query);
  const matches = songs.filter((song) => {
    return normalize(song.title).includes(term) || normalize(song.artist).includes(term);
  });

  searchResults.innerHTML = "";
  searchResultsSection.hidden = term.length === 0;
  categoriesSection.hidden = term.length > 0;

  if (!term) return;

  resultCount.textContent = `${matches.length} match${matches.length === 1 ? "" : "es"}`;

  if (matches.length === 0) {
    searchResults.innerHTML = `<p class="empty-state">No songs found. Try another title or artist.</p>`;
    return;
  }

  matches.forEach((song) => {
    searchResults.appendChild(createSongCard(song, songs.indexOf(song)));
  });

  updateActiveCards();
}

function updateActiveCards() {
  document.querySelectorAll(".song-card").forEach((card) => {
    const isActive = Number(card.dataset.index) === currentIndex;
    card.classList.toggle("active", isActive);
  });
}

function loadSong(index) {
  currentIndex = index;
  const song = songs[currentIndex];

  audio.src = song.file;
  playerTitle.textContent = song.title;
  playerArtist.textContent = song.artist;
  playerCover.src = song.cover;
  playerCover.alt = `${song.title} cover`;
  totalTimeEl.textContent = song.duration;
  seekBar.value = 0;
  currentTimeEl.textContent = "0:00";
  updateActiveCards();
}

// Loading and playing are separated so controls can update the current track
// without forcing playback, such as on initial page load.
function playSong(index = currentIndex) {
  if (!songs.length) return;
  loadSong(index);

  audio.play()
    .then(() => setPlaying(true))
    .catch(() => {
      setPlaying(false);
      playerArtist.textContent = "Tap play again if your browser paused autoplay.";
    });
}

function setPlaying(playing) {
  isPlaying = playing;
  playPauseBtn.textContent = playing ? "❚❚" : "▶";
  playPauseBtn.setAttribute("aria-label", playing ? "Pause" : "Play");
}

function togglePlay() {
  if (!songs.length) return;

  if (!audio.src) {
    playSong(0);
    return;
  }

  if (audio.paused) {
    audio.play()
      .then(() => setPlaying(true))
      .catch(() => setPlaying(false));
  } else {
    audio.pause();
    setPlaying(false);
  }
}

// Shuffle avoids replaying the same song when there is more than one choice.
function getNextIndex() {
  if (isShuffle && songs.length > 1) {
    let nextIndex = currentIndex;
    while (nextIndex === currentIndex) {
      nextIndex = Math.floor(Math.random() * songs.length);
    }
    return nextIndex;
  }

  if (currentIndex === songs.length - 1) {
    return repeatMode === "all" ? 0 : currentIndex;
  }

  return currentIndex + 1;
}

function playNext() {
  const nextIndex = getNextIndex();
  if (nextIndex === currentIndex && repeatMode === "off") {
    setPlaying(false);
    audio.currentTime = 0;
    return;
  }
  playSong(nextIndex);
}

function playPrevious() {
  if (audio.currentTime > 3) {
    audio.currentTime = 0;
    return;
  }

  const previousIndex = currentIndex === 0 ? songs.length - 1 : currentIndex - 1;
  playSong(previousIndex);
}

function updateProgress() {
  if (isSeeking) return;

  const duration = audio.duration || parseDuration(songs[currentIndex]?.duration || "0:00");
  const progress = duration ? (audio.currentTime / duration) * 100 : 0;
  seekBar.value = progress;
  currentTimeEl.textContent = formatTime(audio.currentTime);
  totalTimeEl.textContent = formatTime(duration);
}

function seekToPosition(value) {
  const duration = audio.duration || parseDuration(songs[currentIndex]?.duration || "0:00");
  audio.currentTime = (Number(value) / 100) * duration;
  currentTimeEl.textContent = formatTime(audio.currentTime);
}

function cycleRepeatMode() {
  repeatMode = repeatMode === "off" ? "all" : repeatMode === "all" ? "one" : "off";
  repeatBtn.classList.toggle("active", repeatMode !== "off");
  repeatBtn.textContent = repeatMode === "one" ? "↺1" : "↻";
  repeatBtn.setAttribute("aria-label", repeatLabels[repeatMode]);
}

function wireEvents() {
  playPauseBtn.addEventListener("click", togglePlay);
  nextBtn.addEventListener("click", playNext);
  prevBtn.addEventListener("click", playPrevious);

  shuffleBtn.addEventListener("click", () => {
    isShuffle = !isShuffle;
    shuffleBtn.classList.toggle("active", isShuffle);
    shuffleBtn.setAttribute("aria-label", isShuffle ? "Shuffle on" : "Shuffle off");
  });

  repeatBtn.addEventListener("click", cycleRepeatMode);

  volumeSlider.addEventListener("input", (event) => {
    audio.volume = Number(event.target.value);
  });

  searchInput.addEventListener("input", (event) => {
    renderSearchResults(event.target.value);
  });

  seekBar.addEventListener("input", (event) => {
    isSeeking = true;
    seekToPosition(event.target.value);
  });

  seekBar.addEventListener("change", () => {
    isSeeking = false;
  });

  audio.addEventListener("timeupdate", updateProgress);
  audio.addEventListener("loadedmetadata", updateProgress);
  audio.addEventListener("play", () => setPlaying(true));
  audio.addEventListener("pause", () => setPlaying(false));

  audio.addEventListener("ended", () => {
    if (repeatMode === "one") {
      playSong(currentIndex);
      return;
    }
    playNext();
  });

  playFeatured.addEventListener("click", () => {
    const trendingIndex = songs.findIndex((song) => song.category === "Trending");
    playSong(trendingIndex >= 0 ? trendingIndex : 0);
  });

  document.querySelectorAll("[data-view-link]").forEach((link) => {
    link.addEventListener("click", () => {
      document.querySelectorAll("[data-view-link]").forEach((item) => item.classList.remove("active"));
      link.classList.add("active");

      if (link.dataset.viewLink === "home") {
        searchInput.value = "";
        renderSearchResults("");
      }

      if (link.dataset.viewLink === "search") searchInput.focus();
    });
  });
}

async function init() {
  try {
    const response = await fetch("songs.json");
    songs = await response.json();
    audio.volume = Number(volumeSlider.value);
    libraryCount.textContent = `${songs.length} songs across ${new Set(songs.map((song) => song.category)).size} moods.`;
    renderCategories();
    loadSong(0);
    wireEvents();
    repeatBtn.classList.add("active");
    repeatBtn.setAttribute("aria-label", repeatLabels[repeatMode]);
  } catch (error) {
    categoryContainer.innerHTML = `<p class="empty-state">Could not load songs.json. Please run SoulSync from a local server.</p>`;
  }
}

init();
