(() => {
  const collection = document.querySelector('.world-collection');
  if (!collection) return;
  const items = [...collection.querySelectorAll('.collection-item')];
  for (const item of items) {
    const dialog = item.querySelector('dialog');
    item.querySelector('.collection-open').addEventListener('click', () => dialog.showModal());
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
  }

  const filters = collection.querySelector('.collection-filters');
  if (!filters) return;
  filters.hidden = false;
  const buttons = filters.querySelectorAll('button');
  for (const button of buttons) {
    button.addEventListener('click', () => {
      for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
      const filter = button.dataset.filter;
      for (const item of items) {
        item.hidden = filter !== '全部' && item.dataset.category !== filter;
      }
      collection.querySelector('h1 small span').textContent = items.filter(item => !item.hidden).length;
    });
  }
})();
