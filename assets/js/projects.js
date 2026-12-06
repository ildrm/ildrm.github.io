(() => {
  const form = document.getElementById('repo-controls');
  const list = document.getElementById('repo-list');
  const search = document.getElementById('repo-search');
  const language = document.getElementById('repo-language');
  const type = document.getElementById('repo-status');
  const sort = document.getElementById('repo-sort');
  const result = document.getElementById('repo-result');
  const empty = document.getElementById('repo-empty');
  const entries = Array.from(list.children, row => ({
    row,
    name: row.querySelector('.repo-name').textContent,
    description: row.querySelector('.repo-name').textContent.toLowerCase() + ' ' + row.querySelector('.repo-summary').textContent.toLowerCase(),
    language: row.dataset.language,
    type: row.dataset.status
  }));
  function filter() {
    const query = search.value.trim().toLowerCase();
    let shown = 0;
    for (const entry of entries) {
      entry.row.hidden = !entry.description.includes(query) ||
        (language.value !== '' && entry.language !== language.value) ||
        (type.value !== '' && entry.type !== type.value);
      if (!entry.row.hidden) shown++;
    }
    empty.hidden = shown !== 0;
    result.textContent = shown === entries.length ? `Showing all ${shown} repositories.` : `Showing ${shown} of ${entries.length} repositories.`;
  }
  function reorder() {
    const collator = new Intl.Collator('en', { sensitivity: 'base' });
    const byName = (a, b) => collator.compare(a.name, b.name);
    entries.sort((a, b) => {
      if (sort.value === 'language') return collator.compare(a.language, b.language) || byName(a, b);
      return sort.value === 'name-desc' ? byName(b, a) : byName(a, b);
    });
    const fragment = document.createDocumentFragment();
    for (const { row } of entries) fragment.append(row);
    list.append(fragment);
  }
  form.addEventListener('submit', event => event.preventDefault());
  search.addEventListener('input', filter);
  language.addEventListener('change', filter);
  type.addEventListener('change', filter);
  sort.addEventListener('change', reorder);
  document.getElementById('repo-reset').addEventListener('click', () => {
    form.reset();
    reorder();
    filter();
    search.focus();
  });
  document.documentElement.classList.add('js');
  filter();
})();
