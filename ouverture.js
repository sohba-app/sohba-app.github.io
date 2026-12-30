// Animation complète à la première ouverture de la journée ; ensuite, accès direct.
try {
  const j = new Date().toDateString();
  if (localStorage.getItem('fajr-ouverture') === j) document.documentElement.className = 'deja';
  else localStorage.setItem('fajr-ouverture', j);
} catch {}
