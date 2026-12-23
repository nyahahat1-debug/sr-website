(() => {
  const tabs = Array.from(document.querySelectorAll('.biz-tab'));
  const group = document.querySelector('.biz-tabs');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  function selectTab(tab) {
    for (const item of tabs) {
      const selected = item === tab;
      item.setAttribute('aria-pressed', String(selected));
      item.classList.toggle('on', selected);
      document.getElementById(item.dataset.target).classList.toggle('on', selected);
    }
  }

  function openSection() {
    const tab = tabs.find(item => '#' + item.dataset.target === location.hash);
    if (!tab) return;
    selectTab(tab);
    group.scrollIntoView({block: 'start', behavior: 'instant'});
  }

  for (const tab of tabs) {
    tab.setAttribute('aria-controls', tab.dataset.target);
    tab.addEventListener('click', () => {
      selectTab(tab);
      history.replaceState(null, '', '#' + tab.dataset.target);
      group.scrollIntoView({block: 'nearest', behavior: reduce.matches ? 'instant' : 'smooth'});
    });
  }
  selectTab(tabs[0]);
  window.addEventListener('load', openSection);
  window.addEventListener('hashchange', openSection);
})();
