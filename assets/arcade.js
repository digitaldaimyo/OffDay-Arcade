const cards = [...document.querySelectorAll('.card[data-genre]')];
const search = document.querySelector('#search');
const genre = document.querySelector('#genre');
const count = document.querySelector('#result-count');
const empty = document.querySelector('#no-results');
function filter() {
  const q = search.value.trim().toLowerCase();
  let n = 0;
  for (const card of cards) {
    card.hidden = !card.dataset.search.includes(q) || (genre.value && genre.value !== card.dataset.genre);
    if (!card.hidden) n++;
  }
  count.textContent = n + (n === 1 ? ' game' : ' games');
  empty.hidden = n !== 0 || cards.length === 0;
  const surprise = document.querySelector('#random');
  if (surprise) surprise.disabled = n === 0;
}
if (search && genre) {
  search.addEventListener('input', filter);
  genre.addEventListener('change', filter);
  filter();
}
const random = document.querySelector('#random');
if (random) random.addEventListener('click', () => {
  const visible = cards.filter(card => !card.hidden);
  if (visible.length) location.href = visible[Math.floor(Math.random() * visible.length)].querySelector('.play').href;
});

const dialog = document.querySelector('#trailer-dialog');
if (dialog) {
  const player = document.querySelector('#trailer-player');
  const heading = document.querySelector('#trailer-title');
  const error = document.querySelector('#trailer-error');
  let trigger = null;
  document.querySelectorAll('[data-video]').forEach(button => {
    button.addEventListener('click', () => {
      if (typeof dialog.showModal !== 'function') {
        location.href = button.closest('.card').querySelector('.secondary').href;
        return;
      }
      trigger = button;
      heading.textContent = button.dataset.title;
      error.hidden = true;
      player.src = button.dataset.video;
      dialog.showModal();
      player.play().catch(() => {});
    });
  });
  player.addEventListener('error', () => { if (dialog.open) error.hidden = false; });
  document.querySelector('#close-trailer').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    player.pause();
    player.removeAttribute('src');
    player.load();
    if (trigger) trigger.focus();
    trigger = null;
  });
}
document.querySelectorAll('.media video').forEach(video => {
  video.addEventListener('play', () => {
    document.querySelectorAll('.media video').forEach(other => { if (other !== video) other.pause(); });
  });
});
