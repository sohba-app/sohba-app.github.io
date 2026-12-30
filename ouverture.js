// Animation d'ouverture : true = à chaque ouverture ; false = seulement à la première de la journée.
const TOUJOURS = true;
try {
  const j = new Date().toDateString();
  if (!TOUJOURS && localStorage.getItem('fajr-ouverture') === j) document.documentElement.className = 'deja';
  else localStorage.setItem('fajr-ouverture', j);
} catch {}
