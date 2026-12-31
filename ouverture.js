// Animation d'ouverture : à la première ouverture du matin (3 h à midi), et à la toute première ouverture de l'app.
try {
  const d = new Date(), jour = d.toDateString(), vu = localStorage.getItem('fajr-ouverture');
  const matin = d.getHours() >= 3 && d.getHours() < 12;
  if (!vu || matin && vu !== jour) localStorage.setItem('fajr-ouverture', matin ? jour : 'vue');
  else document.documentElement.className = 'deja';
} catch {}
