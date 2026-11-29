const reduce = matchMedia('(prefers-reduced-motion: reduce)');
if ('IntersectionObserver' in window && !reduce.matches) {
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.remove('waiting');
    observer.unobserve(entry.target);
  }), { threshold: 0.1 });
  const items = [...document.querySelectorAll('.reveal')];
  for (const item of items) {
    if (item.getBoundingClientRect().top > innerHeight + 12) {
      item.classList.add('waiting');
      observer.observe(item);
    }
  }
  const showAll = () => { observer.disconnect(); items.forEach(item => item.classList.remove('waiting')); };
  reduce.addEventListener('change', () => { if (reduce.matches) showAll(); });
  document.addEventListener('focusin', e => e.target.closest('.waiting')?.classList.remove('waiting'));
}
