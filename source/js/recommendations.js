(() => {
  const browser = document.querySelector('.recommendation-browser');
  if (!browser) return;
  const filters = browser.querySelector('.recommendation-filters');
  const cards = [...browser.querySelectorAll('.recommendation-card, .project-card')];
  filters.hidden = false;
  filters.addEventListener('click', event => {
    const button = event.target.closest('button[data-category]');
    if (!button || !filters.contains(button)) return;
    for (const filter of filters.querySelectorAll('button')) {
      filter.setAttribute('aria-pressed', String(filter === button));
    }
    for (const card of cards) {
      card.hidden = button.dataset.category !== '全部' && card.dataset.category !== button.dataset.category;
    }
  });
})();
