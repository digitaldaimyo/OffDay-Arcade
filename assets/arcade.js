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
