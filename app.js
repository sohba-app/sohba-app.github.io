{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const p2=n=>String(n).padStart(2,'0'),key=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
const dt=k=>{const[a,b,c]=k.split('-').map(Number);return new Date(a,b-1,c,12)},add=(k,n)=>{const d=dt(k);d.setDate(d.getDate()+n);return key(d)};
const now=()=>key(new Date()),fmt=(d,o)=>d.toLocaleDateString('fr-FR',o),long=k=>fmt(dt(k),{weekday:'long',day:'numeric',month:'long'});
const hm=t=>new Date(t).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}),pl=(n,w)=>n+' '+w+(n>1?'s':'');
let sb,mid=null,mem={},pts={},ok=false,mode='new',urls={},ty='fajr',fil=[],more=false,lk={},eng={},tot={mois:0,total:0},seen=0,vu=Date.now(),tab='jour',per='m',ym=now().slice(0,7),sel='',cur=now(),busy=false,ask='',target=null;
const say=t=>{$('msg').textContent=t||'';$('msg').hidden=!t};
const cap=x=>String(x).replace(/^./u,c=>c.toUpperCase());
const T={fajr:{nom:'Fajr à la mosquée',q:'Fajr à la mosquée',q2:'Fajr à la mosquée',y:"J'y étais",n:'Pas cette fois',oui:'Présent à la mosquée',non:'Absent à la mosquée',tot:'fajr à la mosquée pour le groupe'},
  coran:{nom:'Lecture du Coran',q:'Lecture du Coran',q2:'Lecture du Coran',y:'Oui',n:'Non',oui:'Coran lu',non:'Coran non lu',tot:'jours de lecture du Coran pour le groupe'}};
const get=(m,k,y='fajr')=>pts[k]?.[m]?.[y]||null;
const list=()=>Object.entries(mem).map(([id,m])=>({id,...m})).sort((a,b)=>String(a.name).localeCompare(String(b.name),'fr'));
// L'heure n'est pas affichée ; seul un pointage rattrapé indique sa date.
const when=(e,k)=>key(new Date(e.at))===k?'':'pointé le '+fmt(new Date(e.at),{day:'numeric',month:'long'});
const fail=e=>{console.warn(e);const c=e?.code||'',m=e?.message||'';
  say(c==='user_already_exists'?'Ce prénom est déjà pris. Ajoute une initiale, ou touche « J\'ai déjà un compte ».':
  c==='invalid_credentials'?'Prénom ou mot de passe incorrect.':
  /saving new user/i.test(m)?"Inscription refusée : vérifie le code d'invitation, ou essaie un autre prénom.":
  /rate_limit/.test(c)?'Trop de tentatives. Réessaie dans quelques minutes.':
  c==='email_address_invalid'||c==='email_not_confirmed'||m==='confirm'?"Réglage à corriger par l'administrateur : désactiver « Confirm email » dans Supabase (voir le guide).":
  c==='weak_password'?'Mot de passe trop simple. Choisis-en un plus long.':
  "Ça n'a pas fonctionné. Vérifie ta connexion et réessaie.")};
const run=async p=>{const{data,error}=await p;if(error)throw error;return data};
const mail=async n=>{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(n.normalize('NFKC').trim().toLowerCase()));return[...new Uint8Array(b)].slice(0,16).map(x=>x.toString(16).padStart(2,'0')).join('')+'@membre.invalid'};

// Tout l'historique à l'ouverture, puis seulement les jours récents.
async function load(full){
  const from=full?'2000-01-01':add(now(),-14),rows=[],M=await run(sb.from('membres').select('id,nom,inscrit,avatar'));
  for(let i=0;;i+=1000){const x=await run(sb.from('pointages').select('membre,jour,type,present,excuse,a,photo').gte('jour',from).order('jour').order('membre').order('type').range(i,i+999));rows.push(...x);if(x.length<1000)break}
  const J=[],d0=new Date(Date.now()-15*864e5).toISOString();
  for(let i=0;;i+=1000){const x=await run(sb.from('likes').select('auteur,membre,jour').gte('a',d0).order('jour').order('membre').order('auteur').range(i,i+999));J.push(...x);if(x.length<1000)break}
  const E=await run(sb.from('engagements').select('membre,jour').gte('jour',add(now(),-1)));tot=await run(sb.rpc('total_groupe'))||tot;
  eng={};for(const x of E)(eng[x.jour]??=[]).push(x.membre);
  lk={};for(const x of J)(lk[x.membre+x.jour]??=[]).push(x.auteur);
  mem=Object.fromEntries(M.map(m=>[m.id,{name:m.nom,joined:m.inscrit,avatar:m.avatar}]));
  for(const k in pts)if(k>=from)delete pts[k];
  for(const x of rows)((pts[x.jour]??={})[x.membre]??={})[x.type]={s:x.present?1:0,x:x.excuse?1:0,at:x.a,photo:x.photo};
}
async function pics(){
  const L=[...document.querySelectorAll('img[data-p]')],T=Date.now(),miss=[...new Set(L.map(i=>i.dataset.p))].filter(p=>!(urls[p]?.t>T));
  if(miss.length)try{for(const x of await run(sb.storage.from('photos').createSignedUrls(miss,3600)))if(x.signedUrl)urls[x.path]={u:x.signedUrl,t:T+3e6}}catch(e){console.warn(e)}
  for(const i of L)if(urls[i.dataset.p]&&i.src!==urls[i.dataset.p].u)i.src=urls[i.dataset.p].u;
}
const rm=p=>sb.storage.from('photos').remove([p]).catch(()=>{});
async function act(f){if(busy)return;busy=true;say('');render();try{await f()}catch(e){fail(e)}busy=false;render()}

const CK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>';
const svg=p=>`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const IC={doua:svg('<path d="M7.900 22.800C7.100 20 3 18.600 3 15c0-1.900.6-3.200.8-5a1.150 1.150 0 0 1 2.300 0l.5 5M6.500 13.800L7.600 7.300A1.150 1.150 0 0 1 9.900 7.300L9.900 5A1.100 1.100 0 0 1 12.100 5V5.600A1 1 0 0 1 14.100 5.800V8A.95.95 0 0 1 16 8V20.500c0 2-1.500 2.700-1.800 4.600M9.900 7.300L9.100 13.600M12.100 5.600L11.600 13.200M14.100 8L13.900 13.600M5 24.800l1.300-2.600 8.800 4.400-1.300 2.700z"/><path transform="matrix(-1 0 0 1 32 0)" d="M7.900 22.800C7.100 20 3 18.600 3 15c0-1.900.6-3.200.8-5a1.150 1.150 0 0 1 2.300 0l.5 5M6.500 13.800L7.600 7.300A1.150 1.150 0 0 1 9.900 7.300L9.900 5A1.100 1.100 0 0 1 12.100 5V5.600A1 1 0 0 1 14.100 5.800V8A.95.95 0 0 1 16 8V20.500c0 2-1.500 2.700-1.800 4.600M9.900 7.300L9.100 13.600M12.100 5.600L11.600 13.200M14.100 8L13.900 13.600M5 24.800l1.300-2.600 8.800 4.400-1.300 2.700z"/>').replace('0 0 24 24','0 0 32 32'),fajr:svg('<path d="M3 21h18M6 21v-7h12v7M7 14c-1.500-4 3-5 5-8.500 2 3.500 6.500 4.500 5 8.500M12 5.500V3M10.500 21v-3q0-1 1.500-2 1.500 1 1.500 2v3"/>'),coran:svg('<path d="M12 6.500C9.500 4.500 6 4.300 3 5v11.500c3-.7 6.500-.5 9 1.500 2.500-2 6-2.200 9-1.500V5c-3-.7-6.500-.5-9 1.500zM12 6.500V18M7 21l5-3 5 3"/>'),photo:svg('<path d="M4 8.500h3.500L9 6h6l1.500 2.500H20V19H4z"/><circle cx="12" cy="13.500" r="3.200"/>')};
// nu : sans cercle gris de fond (calendrier : rien si aucune activité).
const ring=(f,c,inner,x,nu)=>`<span class="rg"><svg viewBox="0 0 60 60" fill="none" stroke-width="3.500">${nu?'':'<g stroke="var(--line)"><circle cx="30" cy="30" r="27.500"/><circle cx="30" cy="30" r="22"/></g>'}${x?'<circle cx="30" cy="30" r="27.500" stroke="var(--dim)" stroke-dasharray="3 5.600"/>':''}${f?'<circle cx="30" cy="30" r="27.500" stroke="var(--dawn)"/>':''}${c?'<circle cx="30" cy="30" r="22" stroke="var(--lu)"/>':''}</svg>${inner}</span>`;
const TON=['#ffb59c','#ffd78c','#9fd8cf','#f3a6b4','#b9d3f0','#d9c7a3'];
// Avatars : têtes sans visage. f fond, p peau, q qamis, h coiffe, k couleur de coiffe, b barbe, c couleur de barbe, l lunettes, t cravate (costume), r ruban du chapeau.
const AVA=[
  {f:'#2f6b72',p:'#c08a63',q:'#f7f2e7',h:'kufi',k:'#ffffff',b:'pleine',c:'#2a1c17'},
  {f:'#7a4a3a',p:'#8a5a3a',q:'#c8b08c',h:'brode',k:'#24424d',b:'courte',c:'#1d1411'},
  {f:'#3d5a80',p:'#e0b18c',q:'#dfe7e6',h:'fez',k:'#9b2f3a',b:'bouc',c:'#4a2f20'},
  {f:'#5a4a6b',p:'#a9744f',q:'#f1e6d0',h:'shemagh',k:'#b23a44',b:'pleine',c:'#2a1c17'},
  {f:'#2c5a48',p:'#d8a37c',q:'#7f979b',h:'turban',k:'#f5efe2',b:'longue',c:'#6b625a'},
  {f:'#8a6a3a',p:'#5d3a28',q:'#fbf8f1',h:'kufi',k:'#e9dcc3',b:'courte',c:'#17100d'},
  {f:'#24495a',p:'#c3906b',q:'#8c7a66',h:'capuche',k:'#8c7a66',b:'pleine',c:'#33221a'},
  {f:'#6b3f52',p:'#e8bd9a',q:'#5f7a6c',h:'bonnet',k:'#2f4a7a',b:'courte',c:'#7a4a2a'},
  {f:'#3f6b5a',p:'#94623f',q:'#dfe7e6',h:'brode',k:'#1f6b55',b:'pleine',c:'#1d1411',l:1},
  {f:'#4a5568',p:'#d2a07a',q:'#f7f2e7',h:'shemagh',k:'#f5efe2',b:'longue',c:'#d8d3ca'},
  {f:'#7d5a2f',p:'#6e4630',q:'#a5522b',h:'turban',k:'#1d5f66',b:'pleine',c:'#17100d'},
  {f:'#335c67',p:'#e0b18c',q:'#24424d',h:'kufi',k:'#6b4a2f',b:'',c:'#3a251a',l:1},
  {f:'#5b3a3a',p:'#7a4c30',q:'#e9dcc3',h:'fez',k:'#24424d',b:'courte',c:'#17100d'},
  {f:'#4d6a55',p:'#dca985',q:'#efe6d5',h:'capuche',k:'#efe6d5',b:'courte',c:'#4a2f20'},
  {f:'#6a5a35',p:'#b98259',q:'#f7f2e7',h:'brode',k:'#7a2740',b:'longue',c:'#8d857a'},
  {f:'#3a5663',p:'#dca985',q:'#26303d',h:'feutre',k:'#4a4f59',r:'#1b1f26',b:'courte',c:'#2e2019',t:'#8c2f3a'},
  {f:'#7a5240',p:'#7a4c30',q:'#3b4a63',h:'feutre',k:'#efe3c8',r:'#1d2733',b:'pleine',c:'#17100d',t:'#c9974f'},
  {f:'#51606b',p:'#e8bd9a',q:'#2b2b2f',h:'melon',k:'#1f2126',r:'#3d4048',b:'bouc',c:'#5a3a26',t:'#1f6b55'},
  {f:'#5d6b4a',p:'#b98259',q:'#6b5440',h:'gavroche',k:'#7d6a52',b:'courte',c:'#2a1c17',t:'#24424d',l:1}];
const BARBE={pleine:'M19.500 29c-.3 13 5 20.500 12.500 20.500S44.800 42 44.500 29c-1 4.500-2.800 6.500-5.300 6.300-2-2-4.400-2.600-7.200-2.600s-5.200.6-7.200 2.600c-2.500.2-4.300-1.800-5.300-6.300z',longue:'M19.500 29c-.6 16 5 28 12.500 28S45.100 45 44.500 29c-1 4.500-2.800 6.500-5.300 6.300-2-2-4.400-2.600-7.200-2.600s-5.200.6-7.200 2.600c-2.500.2-4.300-1.800-5.300-6.300z',courte:'M20 31c.6 10 5.500 15.300 12 15.300S43.400 41 44 31c-1.300 4.500-3 7.500-5.500 7.800-2-1.300-4-1.700-6.500-1.700s-4.500.4-6.500 1.700C23 38.500 21.300 35.500 20 31z',bouc:'M26.500 38q5.500-3.200 11 0 .5 9.500-5.500 9.500T26.500 38z'};
function tete(a){
  const o='fill="none" stroke="#06222a" stroke-opacity=".28" stroke-width="1.100" stroke-linecap="round"',c=a.k,cap='M18.800 25.500C17.600 12 22.500 8 32 8s14.400 4 13.200 17.500q-13.200-4.600-26.400 0z';
  const H={kufi:`<path fill="${c}" d="${cap}"/><path ${o} d="M18.900 21.500q13.100-4.500 26.200 0"/><path fill="none" stroke="#b98d4c" stroke-width="1.200" stroke-dasharray="1.600 1.800" d="M19 23.700q13-4.500 26 0"/>`,
    brode:`<path fill="${c}" d="${cap}"/><path fill="none" stroke="#ecc98a" stroke-width="1.200" stroke-linejoin="round" d="M18.700 20.500l3-2.600 3 1.500 3.300-2.700 4 1.700 4-1.700 3.300 2.700 3-1.500 3 2.600M19 24q13-4.500 26 0M32 8v5M26 9.200l1.200 4M38 9.200l-1.200 4"/>`,
    fez:`<path fill="${c}" d="M18.800 25.500L22 8.800q10-2.800 20 0l3.200 16.700q-13.200-4.600-26.400 0z"/><path fill="#06222a" fill-opacity=".16" d="M36.500 7.300q3 .4 5.500 1.500l3.200 16.700q-3-1.100-6-1.600z"/><path fill="none" stroke="#17100d" stroke-width="1.400" stroke-linecap="round" d="M32 7.400q8.500-.6 11.300 3.600l1.500 7"/><path fill="#17100d" d="M43.800 17.500l2.600-.4 1.300 6-4.400.6z"/>`,
    shemagh:`<path fill="${c==='#b23a44'?'#f8f3ea':c}" d="M12.500 55C10 39 11 21 17 14c4-6.500 26-6.500 30 0 6 7 7 25 4.500 41l-9-6c1.700-9 2.500-17 2.700-24q-13.200-5-26.400 0c.2 7 1 15 2.700 24z"/>${c==='#b23a44'?`<path fill="none" stroke="${c}" stroke-width="1.300" stroke-dasharray="1.800 1.600" d="M15 50c-1.500-9-1.800-17-.8-24M17.800 48.500c-1.300-8-1.700-15-1.300-22M49 50c1.500-9 1.800-17 .8-24M46.200 48.500c1.300-8 1.700-15 1.300-22M20.500 13.500q11.500-4 23 0"/>`:`<path ${o} d="M16 49c-1.400-9-1.600-16-.8-23M48 49c1.400-9 1.600-16 .8-23"/>`}<path fill="none" stroke="#17100d" stroke-width="2.100" d="M14.700 18.600q17.300-6.500 34.600 0M13.700 22.100q18.300-6.500 36.600 0"/>`,
    turban:`<path fill="${c}" d="M17 26C13.500 14 21 6.500 32 6.500S50.500 14 47 26q-15-5.500-30 0z"/><path ${o} d="M17.300 21.500q11-9.500 25-11M17.800 24.800q14-9.500 28.700-6.800M20.300 12.500q14-2.500 26.300 10"/>`,
    bonnet:`<path fill="${c}" d="M19 24C18 11 23 7 32 7s14 4 13 17z"/><path ${o} d="M25 9l-1.500 10M32 7v12M39 9l1.500 10"/><path fill="${c}" d="M17.800 19.500q14.200-3.500 28.400 0v6q-14.200-4-28.400 0z"/><path fill="#fff" fill-opacity=".16" d="M17.800 19.500q14.200-3.500 28.400 0v6q-14.200-4-28.400 0z"/>`,
    feutre:`<path fill="${c}" d="M19 25C18.500 14 21 8.800 25.500 8.300c3-.3 4.300 1.700 6.500 1.700s3.500-2 6.500-1.700C43 8.800 45.500 14 45 25q-13-4-26 0z"/><path fill="${a.r}" d="M19 25.200q-.1-3 .2-5.600 12.800-4 25.600 0 .3 2.600.2 5.600-13-4-26 0z"/><path fill="${c}" d="M9 25.300q23-7 46 0 1.500 3-2 3.100-21-5.500-42 0-3.500-.1-2-3.100z"/><path fill="#06222a" fill-opacity=".14" d="M9 26.800q23-7 46 0 .2 1.700-2 1.600-21-5.500-42 0-2.200.1-2-1.600z"/>`,
    melon:`<path fill="${c}" d="M19.300 25C18 12.500 23.500 7 32 7s14 5.500 12.700 18q-12.700-4-25.400 0z"/><path fill="${a.r}" d="M19.300 25.200q-.3-2.500-.2-4.700 12.900-4 25.800 0 .1 2.200-.2 4.700-12.700-4-25.400 0z"/><path fill="${c}" d="M12.800 23.500q1.700 1 4.500.7 14.700-4.200 29.400 0 2.800.3 4.500-.7 1.300 4.200-3.700 4.300-15.500-4.500-31 0-5-.1-3.700-4.300z"/>`,
    gavroche:`<path fill="${c}" d="M16.500 23.500C14.500 14 22 8.500 32.500 8.500S50 14 47.500 23.500q-15.500-5-31 0z"/><path ${o} d="M32 8.600q-9 4-11 13M32 8.600q9 4 11 13M32 8.600v11.500"/><circle cx="32" cy="8.800" r="1.300" fill="${c}"/><path fill="${c}" d="M17 23.300q15-5.300 30 0c.6 3.600-1.500 4.700-3.600 4.300q-11.400-3.800-22.800 0c-2.100.4-4.200-.7-3.600-4.300z"/><path fill="#06222a" fill-opacity=".22" d="M17 23.300q15-5.300 30 0c.6 3.600-1.500 4.700-3.600 4.300q-11.400-3.800-22.800 0c-2.100.4-4.200-.7-3.600-4.300z"/>`,
    capuche:`<path fill="${c}" d="M5 66C4 38 13 13 32 3.500 51 13 60 38 59 66L42.500 51.500c2.500-7 3.300-13 3-19C45.200 23.500 39.500 19 32 19s-13.200 4.500-13.500 13.500c-.3 6 .5 12 3 19z"/><path ${o} d="M21.500 51.500c-2.500-7-3.300-13-3-19C18.800 23.500 24.500 19 32 19s13.200 4.500 13.500 13.500c.3 6-.5 12-3 19M32 3.500V14"/>`}[a.h];
  // Fond du tissu derrière la tête, pour les coiffes qui l'enveloppent.
  const dos=a.h==='capuche'||a.h==='shemagh'?`<path fill="${c==='#b23a44'?'#f8f3ea':c}" d="M17.500 20h29v32q-14.500 8-29 0z"/><path fill="#06222a" fill-opacity=".5" d="M17.500 20h29v32q-14.500 8-29 0z"/>`:'';
  // Tempes : relient la coiffe à la barbe ou aux cheveux.
  const tp=`<path fill="${a.c}" d="M19.500 21.500h2.700c.2 4-.2 6.500-1.200 ${a.b?'11.500':'7'}h-1.500zM44.500 21.500h-2.700c-.2 4 .2 6.500 1.200 ${a.b?'11.500':'7'}h1.500z"/>`;
  const lun=a.l?'<g fill="#fff" fill-opacity=".18" stroke="#17100d" stroke-width="1.300"><circle cx="26.700" cy="29.500" r="3.700"/><circle cx="37.300" cy="29.500" r="3.700"/><path fill="none" d="M30.400 29.300q1.600-1 3.200 0"/></g>':'';
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><path fill="${a.f}" d="M0 0h64v64H0z"/>${dos}<path fill="${a.q}" d="M6 66c1-13 11-18 26-18s25 5 26 18z"/><path fill="#06222a" fill-opacity=".12" d="M40 48.700C51 50.500 57.300 56 58 66H44q0-10-4-17.300z"/><path fill="${a.p}" d="M26.500 40h11v9.500q-5.500 4-11 0z"/>${a.t?`<path fill="#fbf8f1" d="M24.500 48q7.500 6 15 0l1.500 4L32 66l-9-14z"/><path fill="${a.t}" d="M30 52.800h4l.9 2.700L34.800 66h-5.600l-.1-10.500z"/><path fill="${a.q}" d="M24.500 47.500L31 66H17l3-16.500zM39.500 47.500L33 66h14l-3-16.500z"/><path fill="#fff" fill-opacity=".1" d="M24.500 47.500L31 66h-4.500l-6-9 3-1.500-3.500-2z"/><path fill="#06222a" fill-opacity=".18" d="M39.500 47.500L33 66h4.500l6-9-3-1.500 3.500-2z"/>`:`<path ${o} d="M25 48.800q7 6 14 0M32 52.500V62"/>`}${dos?'':`<g fill="${a.p}"><ellipse cx="19.200" cy="30" rx="2.500" ry="3.500"/><ellipse cx="44.800" cy="30" rx="2.500" ry="3.500"/></g>`}<path fill="${a.p}" d="${a.h==='capuche'?'M19.500 24c0-5 5-8 12.500-8s12.500 3 12.500 8v6':'M19.500 20.500h25V30'}c0 9-5.500 16-12.500 16s-12.500-7-12.500-16z"/>${tp}${a.b?`<path fill="${a.c}" d="${BARBE[a.b]}"/>`:''}${lun}${H}</svg>`;
}
const av=(id,s)=>{const a=AVA[mem[id]?.avatar??-1],t=s?`width:${s}px;height:${s}px;font-size:${s*.42|0}px;`:'';
  return a?`<span class="av" style="${t}">${tete(a)}</span>`:`<span class="av" style="${t}background:${TON[Math.max(0,Object.keys(mem).sort().indexOf(id))%6]}">${esc([...String(mem[id]?.name||'?')][0].toUpperCase())}</span>`};
// Sens rendus librement en français ; références à côté.
const VS=[['Les œuvres les plus aimées d’Allah sont les plus régulières, même petites.','Sahih al-Bukhari, 6464']];
const TAP=['#8c2f3a','#1f6b55','#2c4f86','#a5522b','#7a2740','#1d5f66','#a8742c','#93303c'];
const TENUES=['--q:#f7f2e7;--k:#ffffff;--m:#8c2f3a;--p:#a9744f', '--q:#c8b08c;--k:#f3ead8;--m:#1f6b55;--p:#8a5a3a', '--q:#dfe7e6;--k:#24424d;--m:#a5522b;--p:#c08a63', '--q:#7f979b;--k:#f7f2e7;--m:#7a2740;--p:#6e4630', '--q:#f1e6d0;--k:#6b4a2f;--m:#2c4f86;--p:#b98259', '--q:#5f7a6c;--k:#ffffff;--m:#a8742c;--p:#94623f', '--q:#fbf8f1;--k:#e9dcc3;--m:#1d5f66;--p:#5d3a28', '--q:#8c7a66;--k:#24424d;--m:#93303c;--p:#c3906b'];
const PO=[[172,452,1.15],[229,455,1.2],[204,438,.95],[246,449,1.1],[152,450,1.1],[186,428,.8],[213,422,.7],[196,416,.6]];
function card(el,m,k){
  const mine=m===mid,t=k===now(),off=busy?'disabled':'';
  el.innerHTML=(t&&el.id==='today'?'':`<p>${esc(cap(long(k)))}</p>`)+part('fajr')+part('coran')+(mine&&!get(m,k)&&!get(m,k,'coran')?`<button class="exc" data-a="exc" ${off}>Voyage, maladie, garde : excuser ${t?'ce jour':'ce jour-là'}</button>`:'');el.dataset.k=k;el.setAttribute('aria-busy',busy);
  function part(y){const e=get(m,k,y),x=T[y];
    const suite=t&&mine&&e?.s&&y==='fajr'?stats(mid,'0000','fajr').run:0,lp=mine&&e?.s&&(t||!e.photo),aide=y==='coran'?'Appui long pour corriger':e?.photo?'Appui long pour modifier':'Appui long pour ajouter une photo';// Aujourd'hui, ma photo n'apparaît que dans « Ce matin ».
    // Validé : aucun bouton, les options s'ouvrent par appui long.
    let h=`<div class="hb ${y} ${e?.s?'ok':''}"><${lp?`button class="hd pl" data-pm="${k}" data-py="${y}" aria-label="${x.oui}. ${aide}"`:'div class="hd"'}><span class="tl">${IC[y]}</span><div><b>${e?(e.x?x.nom:e.s?x.oui:x.non):t?x.q:x.q2}</b><span class="dim">${e?(e.x?'Jour excusé':suite>1?suite+' fajrs consécutifs':esc(cap(when(e,k)))):''}</span>${lp?`<span class="dim lt">${busy?'Un instant…':aide}</span>`:''}</div>${e?.s?'<svg class="ck" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.700 4.700L19 7.500"/></svg>':''}</${lp?'button':'div'}>`;
    if(lp)return h+'</div>';
    // Ma photo : rien d'apparent, les options s'ouvrent par appui long.
    if(e?.photo&&mine)return h+`<button class="pm" data-pm="${k}" aria-label="Ta photo du jour. Appui long pour la changer ou corriger"><img data-p="${esc(e.photo)}" alt=""><span>${busy?'Un instant…':'Appui long pour modifier'}</span></button></div>`;
    if(e?.photo)h+=`<img data-p="${esc(e.photo)}" alt="Photo du jour">`;
    if(mine)h+=e?`<div class="row"><button data-y="${y}" data-a="del" ${off}>${ask===k+y?'Confirmer la suppression':'Corriger'}</button></div>`
      :`<div class="row two"><button class="go" data-y="${y}" data-a="1" ${off}>${x.y}</button><button data-y="${y}" data-a="0" ${off}>${x.n}</button></div>`;
    return h+'</div>'}
}
function click(ev){
  const b=ev.target.closest('[data-a]');if(!b||busy)return;const k=ev.currentTarget.dataset.k,a=b.dataset.a,y=b.dataset.y,e=get(mid,k,y);
  if(a==='del'){if(ask!==k+y){ask=k+y;render();return}ask='';act(async()=>{await run(sb.from('pointages').delete().eq('membre',mid).eq('jour',k).eq('type',y));if(e?.photo)await rm(e.photo);await load(k<add(now(),-14))});return}
  if(a==='exc'){ask='';act(async()=>{for(const y of['fajr','coran'])if(!get(mid,k,y))await run(sb.from('pointages').insert({membre:mid,jour:k,type:y,present:false,excuse:true}));await load(k<add(now(),-14))});return}
  ask='';act(async()=>{await run(sb.from('pointages').insert({membre:mid,jour:k,type:y,present:a==='1'}));await load(k<add(now(),-14));if(a==='1'&&y==='fajr'&&k===now())options(k,y,true)});
}
async function shrink(f){
  const u=URL.createObjectURL(f),i=new Image();
  try{i.src=u;await i.decode();const r=Math.min(1,1280/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(i.naturalWidth*r);c.height=Math.round(i.naturalHeight*r);c.getContext('2d').drawImage(i,0,0,c.width,c.height);
  return await new Promise((y,n)=>c.toBlob(b=>b?y(b):n(Error('image')),'image/jpeg',.8))}finally{URL.revokeObjectURL(u)}
}
$('file').onchange=()=>{const f=$('file').files[0],k=target;if(!f)return;act(async()=>{
  let b;try{b=await shrink(f)}catch{say("Cette image n'a pas pu être lue. Essaie avec une photo JPEG.");return}
  const old=get(mid,k);if(!old)return;const path=mid+'/'+k+'-'+crypto.randomUUID()+'.jpg';
  await run(sb.storage.from('photos').upload(path,b,{contentType:'image/jpeg'}));
  try{await run(sb.from('pointages').update({photo:path}).eq('membre',mid).eq('jour',k).eq('type','fajr'))}catch(e){rm(path);throw e}
  if(old.photo)await rm(old.photo);await load(k<add(now(),-14));
})};
$('today').onclick=$('day').onclick=click;
// Page encore en mémoire dans une version plus ancienne que ce fichier : on la recharge, une seule fois.
if(!$('vide')||$('run')){try{if(sessionStorage.getItem('sohba-maj')!=='5'){sessionStorage.setItem('sohba-maj','5');location.reload()}}catch{}}
// Appui long (ou clic droit) sur ma photo : changer ou corriger. Un simple toucher rappelle le geste.
let lpt=0,lpx,lpy,lpo=false,pmk='',pmy='fajr',pmd=false;
const mien=e=>{const b=e.target.closest?.('.pm,.pl,.ph');return b&&!busy&&mid&&(b.dataset.pm||b.dataset.ph===mid&&(b.dataset.k||now()))||''};
const options=(k,y='fajr',neuf=false)=>{clearTimeout(lpt);const x=get(mid,k,y);if(!x?.s||$('pmd').open)return;$('pmc').textContent=x.photo?'Changer la photo':'Ajouter une photo';$('pmh').hidden=!neuf;$('pme').hidden=neuf;$('pms').hidden=!x.photo;$('pms').textContent='Supprimer la photo';$('pmf').textContent=neuf?'Plus tard':'Fermer';pmk=k;pmy=y;$('pmc').hidden=y!=='fajr';$('pmd').setAttribute('aria-label',y==='fajr'?'Mon fajr à la mosquée':'Ma lecture du Coran');pmd=false;$('pme').textContent='Corriger';$('pmt').textContent='';$('pmd').showModal()};
document.addEventListener('pointerdown',e=>{lpo=false;pmd=!!e.target.closest?.('#pmd');clearTimeout(lpt);const k=mien(e),y=e.target.closest?.('.pl')?.dataset.py;if(!k||e.button)return;lpx=e.clientX;lpy=e.clientY;lpt=setTimeout(()=>{lpo=true;navigator.vibrate?.(15);options(k,y)},500)},true);
document.addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-lpx,e.clientY-lpy)>10)clearTimeout(lpt)},true);
for(const t of['pointerup','pointercancel','scroll'])document.addEventListener(t,()=>clearTimeout(lpt),true);
document.addEventListener('contextmenu',e=>{const k=mien(e);if(k){e.preventDefault();lpo=e.pointerType==='touch';options(k,e.target.closest('.pl')?.dataset.py)}});
// Le relâchement qui suit l'appui long ne doit ni agrandir la photo ni toucher un bouton du menu.
document.addEventListener('click',e=>{if(lpo||e.detail&&e.target.closest('#pmd')&&!pmd){lpo=false;e.stopPropagation();e.preventDefault();return}
  const b=e.target.closest('.pm,.pl');if(!b||busy)return;if(!e.detail)return options(b.dataset.pm,b.dataset.py);b.classList.add('tip');setTimeout(()=>b.classList.remove('tip'),2200)},true);
$('pmc').onclick=()=>{$('pmd').close();target=pmk;$('file').value='';$('file').click()};
$('pmf').onclick=()=>$('pmd').close();
// Retire la photo seule : le fajr reste validé.
$('pms').onclick=()=>{if($('pms').textContent==='Supprimer la photo'){$('pms').textContent='Confirmer';$('pme').textContent='Corriger';$('pmt').textContent='Seule la photo sera supprimée. Ton fajr reste validé.';return}
  $('pmd').close();const k=pmk,e=get(mid,k);if(e?.photo)act(async()=>{await run(sb.from('pointages').update({photo:null}).eq('membre',mid).eq('jour',k).eq('type','fajr'));await rm(e.photo);await load(k<add(now(),-14))})};
$('pme').onclick=()=>{if($('pme').textContent==='Corriger'){$('pms').textContent='Supprimer la photo';$('pme').textContent='Confirmer la suppression';$('pmt').textContent=(pmy==='fajr'?get(mid,pmk)?.photo?'Ta validation et ta photo seront effacées.':'Ta validation sera effacée.':'Ta lecture du jour sera effacée.')+' Tu pourras valider de nouveau.';return}
  $('pmd').close();const k=pmk,y=pmy,e=get(mid,k,y);if(e)act(async()=>{await run(sb.from('pointages').delete().eq('membre',mid).eq('jour',k).eq('type',y));if(e.photo)await rm(e.photo);await load(k<add(now(),-14))})};

function stats(m,from,ty){
  const t=now(),done=new Set(),exc=new Set();let start=mem[m].joined||t;
  for(const k in pts){const e=get(m,k,ty);if(!e)continue;if(e.s)done.add(k);if(e.x)exc.add(k);if(k<start)start=k}
  let best=0,run=0,n=0,days=0,ex=0;
  // Un jour excusé ne compte ni pour ni contre : la série reprend où elle en était.
  for(let k=start;k<=t;k=add(k,1)){if(exc.has(k)){if(k>=from)ex++;continue}if(k===t&&!get(m,t,ty))break;const y=done.has(k);run=y?run+1:0;best=Math.max(best,run);if(k>=from){days++;n+=y}}
  return{n,days,run,best,ex,rate:days?Math.round(100*n/days):0};
}
// « J'y serai » : l'intention se pose le jour pour le lendemain.
// Date hégirienne : calendrier d'Oumm al-Qura, calculé par le téléphone. La Grande Mosquée de Paris a la même date pour rajab 1448 ; mettre DECALAGE à -1 si elle commence un mois un jour plus tard, à 1 si un jour plus tôt.
const DECALAGE=0,LUNES=['Mouharram','Safar','Rabi al-awwal','Rabi ath-thani','Joumada al-oula','Joumada ath-thania','Rajab','Chaabane','Ramadan','Chawwal','Dhou al-qi’da','Dhou al-hijja'];
function hijri(){
  try{const f=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn',{day:'numeric',month:'numeric',year:'numeric',timeZone:'UTC'});if(!f.resolvedOptions().calendar.startsWith('islamic'))return[];
    const p=Object.fromEntries(f.formatToParts(new Date(add(now(),DECALAGE)+'T12:00:00Z')).map(x=>[x.type,x.value])),l=LUNES[p.month-1];if(!l||!+p.day)return[];const [a,...b]=l.split(' ');return[`${+p.day===1?'1er':+p.day} ${a}`,[...b,parseInt(p.year)].join(' ')]}catch{return[]}
}
// Douas du matin : arabe, phonétique, sens, source, répétitions. Une par jour, la même pour tout le groupe.
const DOUAS=[
["ٱللَّهُ لَآ إِلَٰهَ إِلَّا هُوَ ٱلْحَيُّ ٱلْقَيُّومُۚ لَا تَأْخُذُهُۥ سِنَةٌ وَلَا نَوْمٌۚ لَّهُۥ مَا فِي ٱلسَّمَٰوَٰتِ وَمَا فِي ٱلْأَرْضِۗ مَن ذَا ٱلَّذِي يَشْفَعُ عِندَهُۥٓ إِلَّا بِإِذْنِهِۦۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِۦٓ إِلَّا بِمَا شَآءَۚ وَسِعَ كُرْسِيُّهُ ٱلسَّمَٰوَٰتِ وَٱلْأَرْضَۖ وَلَا يَـُٔودُهُۥ حِفْظُهُمَاۚ وَهُوَ ٱلْعَلِيُّ ٱلْعَظِيمُ", "Allâhu lâ ilâha illâ huwa-l-hayyu-l-qayyûm, lâ ta’khudhuhu sinatun wa lâ nawm, lahu mâ fi-s-samâwâti wa mâ fi-l-ard, man dhâ-lladhî yashfa’u ’indahu illâ bi-idhnih, ya’lamu mâ bayna aydîhim wa mâ khalfahum, wa lâ yuhîtûna bi-shay’in min ’ilmihi illâ bimâ shâ’, wasi’a kursiyyuhu-s-samâwâti wa-l-ard, wa lâ ya’ûduhu hifzuhumâ, wa huwa-l-’aliyyu-l-’azîm.", "Allah, il n’y a de divinité que Lui, le Vivant, Celui qui subsiste par Lui-même. Ni somnolence ni sommeil ne Le saisissent. À Lui appartient tout ce qui est dans les cieux et tout ce qui est sur la terre. Qui peut intercéder auprès de Lui sans Sa permission ? Il sait ce qui est devant eux et ce qui est derrière eux, et ils n’embrassent de Sa science que ce qu’Il veut. Son Kursî s’étend sur les cieux et la terre, et leur garde ne Lui pèse pas. Il est le Très-Haut, l’Immense.", "Âyat al-Kursî · Coran, 2:255", 1],
["بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ\nقُلْ هُوَ ٱللَّهُ أَحَدٌ ﴿١﴾ ٱللَّهُ ٱلصَّمَدُ ﴿٢﴾ لَمْ يَلِدْ وَلَمْ يُولَدْ ﴿٣﴾ وَلَمْ يَكُن لَّهُۥ كُفُوًا أَحَدُۢ ﴿٤﴾", "Bismillâhi-r-rahmâni-r-rahîm. Qul huwa-llâhu ahad. Allâhu-s-samad. Lam yalid wa lam yûlad. Wa lam yakun lahu kufuwan ahad.", "Au nom d’Allah, le Tout Miséricordieux, le Très Miséricordieux. Dis : Il est Allah, l’Unique. Allah, Celui vers qui tout se tourne. Il n’a pas engendré et n’a pas été engendré. Et nul n’est égal à Lui.", "Sourate Al-Ikhlâs · Coran, 112", 3],
["بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ\nقُلْ أَعُوذُ بِرَبِّ ٱلْفَلَقِ ﴿١﴾ مِن شَرِّ مَا خَلَقَ ﴿٢﴾ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ ﴿٣﴾ وَمِن شَرِّ ٱلنَّفَّـٰثَٰتِ فِي ٱلْعُقَدِ ﴿٤﴾ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ ﴿٥﴾", "Bismillâhi-r-rahmâni-r-rahîm. Qul a’ûdhu bi-rabbi-l-falaq. Min sharri mâ khalaq. Wa min sharri ghâsiqin idhâ waqab. Wa min sharri-n-naffâthâti fi-l-’uqad. Wa min sharri hâsidin idhâ hasad.", "Au nom d’Allah, le Tout Miséricordieux, le Très Miséricordieux. Dis : je me réfugie auprès du Seigneur de l’aube naissante, contre le mal de ce qu’Il a créé, contre le mal de la nuit quand elle s’étend, contre le mal de celles qui soufflent sur les nœuds, et contre le mal de l’envieux quand il envie.", "Sourate Al-Falaq · Coran, 113", 3],
["بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ\nقُلْ أَعُوذُ بِرَبِّ ٱلنَّاسِ ﴿١﴾ مَلِكِ ٱلنَّاسِ ﴿٢﴾ إِلَٰهِ ٱلنَّاسِ ﴿٣﴾ مِن شَرِّ ٱلْوَسْوَاسِ ٱلْخَنَّاسِ ﴿٤﴾ ٱلَّذِي يُوَسْوِسُ فِي صُدُورِ ٱلنَّاسِ ﴿٥﴾ مِنَ ٱلْجِنَّةِ وَٱلنَّاسِ ﴿٦﴾", "Bismillâhi-r-rahmâni-r-rahîm. Qul a’ûdhu bi-rabbi-n-nâs. Maliki-n-nâs. Ilâhi-n-nâs. Min sharri-l-waswâsi-l-khannâs. Alladhî yuwaswisu fî sudûri-n-nâs. Mina-l-jinnati wa-n-nâs.", "Au nom d’Allah, le Tout Miséricordieux, le Très Miséricordieux. Dis : je me réfugie auprès du Seigneur des hommes, le Roi des hommes, le Dieu des hommes, contre le mal du tentateur qui se dérobe, celui qui souffle le mal dans le cœur des hommes, qu’il soit des djinns ou des hommes.", "Sourate An-Nâs · Coran, 114", 3],
["أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لاَ إِلَهَ إلاَّ اللَّهُ وَحْدَهُ لاَ شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذَا الْيَوْمِ وَخَيْرَ مَا بَعْدَهُ، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذَا الْيَوْمِ وَشَرِّ مَا بَعْدَهُ، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ", "Asbahnâ wa asbaha-l-mulku lillâh, wa-l-hamdu lillâh, lâ ilâha illallâhu wahdahu lâ sharîka lah, lahu-l-mulku wa lahu-l-hamdu wa huwa ’alâ kulli shay’in qadîr. Rabbi as’aluka khayra mâ fî hâdha-l-yawmi wa khayra mâ ba’dah, wa a’ûdhu bika min sharri mâ fî hâdha-l-yawmi wa sharri mâ ba’dah. Rabbi a’ûdhu bika mina-l-kasali wa sû’i-l-kibar. Rabbi a’ûdhu bika min ’adhâbin fi-n-nâri wa ’adhâbin fi-l-qabr.", "Nous voici au matin, et la royauté appartient à Allah. Louange à Allah. Il n’y a de divinité qu’Allah, seul, sans associé. À Lui la royauté, à Lui la louange, et Il est capable de toute chose. Seigneur, je Te demande le bien de ce jour et le bien de ce qui le suit. Je me réfugie auprès de Toi contre le mal de ce jour et le mal de ce qui le suit. Seigneur, je me réfugie auprès de Toi contre la paresse et les misères de la vieillesse. Seigneur, je me réfugie auprès de Toi contre un châtiment dans le Feu et un châtiment dans la tombe.", "Sahih Muslim, 2723", 1]
];
// Affichée de 3 h à midi, à la place de l'intention. Reste ouverte pendant les rafraîchissements.
function doua(){
  const b=$('doua');if(!b)return;const h=new Date().getHours(),k=now();b.hidden=h<3||h>=12||!$('eng').hidden;if(b.hidden||b.dataset.k===k)return;b.dataset.k=k;
  b.dataset.i=Math.round(dt(k)/864e5)%DOUAS.length;
  b.innerHTML=`<details><summary><span class="tl">${IC.doua}</span><b>Doua du matin</b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.500l6 6 6-6"/></svg></summary><div id="duaf"><button data-d="-1" aria-label="Doua précédente"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.500 6l-6 6 6 6"/></svg></button><button data-d="1" aria-label="Doua suivante"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.500 6l6 6-6 6"/></svg></button></div><div id="duat" aria-live="polite"></div><p id="duan" class="dim"></p></details>`;
  b.firstChild.ontoggle=fleches;douaVa(0);
}
// Flèches fixes, à mi-hauteur du texte arabe.
const fleches=()=>{const a=document.querySelector('#duat [lang=ar]');if(a?.offsetHeight)$('duaf').style.top=$('duat').offsetTop+a.offsetTop+a.offsetHeight/2+'px'};
addEventListener('resize',fleches);document.fonts?.addEventListener?.('loadingdone',fleches);
// Passe à une autre doua : on glisse vers la gauche pour la suivante, vers la droite pour la précédente.
function douaVa(d){
  const b=$('doua'),N=DOUAS.length,i=b.dataset.i=(+b.dataset.i+d+N)%N,[ar,ph,fr,src,n,tr]=DOUAS[i],t=$('duat');
  t.innerHTML=`<p lang="ar" dir="rtl">${esc(ar)}</p>${n>1?`<p class="fois">À dire ${n} fois</p>`:''}<p class="ph">${esc(ph)}</p><p>${esc(fr)}</p><p class="dim">${esc(src)}${tr?`<br>Traduction : ${esc(tr)}`:''}</p>`;
  fleches();$('duan').textContent=`${i+1} sur ${N}`;t.style.transform='';
  if(d&&!matchMedia('(prefers-reduced-motion:reduce)').matches)t.animate([{transform:`translateX(${d*60}px)`,opacity:0},{transform:'none',opacity:1}],{duration:220,easing:'ease-out'});
}
{ const b=$('doua');let x=null,y,h=0,dx=0;
  if(b){
    b.onclick=e=>{const a=e.target.closest('[data-d]');if(a)douaVa(+a.dataset.d)};
    b.addEventListener('touchstart',e=>{x=null;h=dx=0;if(e.touches.length===1&&e.target.closest('#duat,#duaf')){x=e.touches[0].clientX;y=e.touches[0].clientY}},{passive:true});
    b.addEventListener('touchmove',e=>{if(x===null)return;dx=e.touches[0].clientX-x;const dy=e.touches[0].clientY-y;
      if(!h){if(Math.hypot(dx,dy)<8)return;if(Math.abs(dy)>=Math.abs(dx)){x=null;return}h=1}$('duat').style.transform=`translateX(${dx*.6}px)`},{passive:true});
    b.addEventListener('touchend',()=>{if(x===null)return;x=null;if(h&&Math.abs(dx)>50)douaVa(dx<0?1:-1);else $('duat').style.transform=''});
    b.addEventListener('touchcancel',()=>{x=null;const t=$('duat');if(t)t.style.transform=''});
  }
}
// Intention : proposée de 17 h à 8 h, toujours pour le prochain fajr (donc « ce matin » après minuit).
function engage(){
  const h=new Date().getHours(),nuit=h<8;$('eng').hidden=h>=8&&h<17||nuit&&!!get(mid,now());if($('eng').hidden){$('eng').innerHTML='';return}
  const k=nuit?now():add(now(),1),L=(eng[k]||[]).filter(x=>mem[x]),me=L.includes(mid),o=L.filter(x=>x!==mid).map(x=>mem[x].name);
  const w=[...o.slice(0,3),...(o.length>3?[`${o.length-3} de plus`]:[]),...(me?['toi']:[])],tx=o.length?(w.length>1?w.slice(0,-1).join(', ')+' et '+w.at(-1):w[0])+(o.length+me>1?' y seront':' y sera'):me?"Tu y seras. Le groupe le voit.":"Personne ne s'est encore annoncé";
  $('eng').innerHTML=`<div><b>Intention : fajr à la mosquée ${nuit?'ce matin':'demain'}</b><span class="dim">${esc(tx)}</span></div><button data-e="${k}" class="${me?'':'go'}" aria-pressed="${me}" ${busy?'disabled':''}>${me?'Annuler':"J'y serai"}</button>`;
}
$('eng').onclick=e=>{const b=e.target.closest('[data-e]');if(!b)return;const k=b.dataset.e,on=(eng[k]||[]).includes(mid);
  act(async()=>{if(on)await run(sb.from('engagements').delete().eq('membre',mid).eq('jour',k));else await run(sb.from('engagements').insert({membre:mid,jour:k}));eng[k]=(eng[k]||[]).filter(x=>x!==mid);if(!on)eng[k].push(mid)})};
function render(){
  const t=now();
  $('load').hidden=ok;const j=ok&&!mid,inn=ok&&!!mid;$('join').hidden=!j;$('nav').hidden=$('who').hidden=!inn;
  if(inn)$('who').innerHTML=av(mid);
  const home=!inn||tab==='jour',done=y=>!!(inn&&get(mid,t,y)?.s);
  $('sky').className='sky'+(home?'':' mini')+(!inn||done('fajr')?' up':'')+(done('coran')?' lampe':'');
  const [dj,da]=inn&&home?hijri():[];if($('hj')){$('hj').textContent=da||'';$('hj').hidden=!da}$('hi').className=da?'date':'';
  $('hi').textContent=!inn?'Sohba':home?dj||mem[mid].name:{cal:'Mon suivi',fil:'Messages'}[tab];
  for(const x of['jour','cal','fil'])$('v-'+x).hidden=!inn||tab!==x;
  document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===tab));
  document.querySelectorAll('[data-per]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.per===per));
  if(j){const n=mode==='new';$('jt').textContent=n?'Rejoindre le groupe':'Se connecter';$('jb').textContent=busy?'Un instant…':n?'Rejoindre':'Se connecter';$('jb').disabled=busy;$('jm').textContent=n?"J'ai déjà un compte":"J'ai un code d'invitation";$('fc').hidden=!n;$('code').required=n;$('pw').autocomplete=n?'new-password':'current-password'}
  installer();$('ntc').hidden=!(inn&&PUSH&&prt&&!nt&&!ntx&&Notification.permission==='default'&&$('andro').hidden);
  if(!inn)return;
  document.querySelectorAll('.ty').forEach(d=>d.innerHTML=Object.keys(T).map(y=>`<button data-ty="${y}" aria-pressed="${y===ty}">${IC[y]}${T[y].nom}</button>`).join(''));
  $('v-stats').className=ty==='coran'?'co':'';
  const nw=fil.filter(m=>m.id>seen&&m.membre!==mid).length+events().filter(e=>e.photo&&e.membre!==mid&&+new Date(e.a)>vu).length;$('nb').hidden=!nw||tab==='fil';$('nb').textContent=nw;
  const L=list();
  if(tab==='jour'){card($('today'),mid,t);
    engage();doua();
    $('grp').innerHTML=[[tot.mois,'ce mois\u2011ci'],[tot.total,'depuis le début']].map(([n,l])=>`<div><span class="big">${n}</span><span class="dim">${n>1?'Fajrs':'Fajr'} à la mosquée ${l}</span></div>`).join('');
    const v=VS[Math.round(dt(t)/864e5)%VS.length];$('vs').innerHTML=(v[2]?`<p lang="ar" dir="rtl">${v[2]}</p>`:'')+`<p class="big">${v[0]}</p><p class="dim">${v[1]}</p>`;
    const f=L.map(m=>({...m,e:get(m.id,t),c:get(m.id,t,'coran')})).sort((a,b)=>(b.e?.s||0)-(a.e?.s||0)),n=f.filter(x=>x.e?.s).length;
    $('ft').textContent=n?`Ce matin, ${n} ${n>1?'frères':'frère'} à la mosquée`:'Ce matin à la mosquée';
    const la=f.filter(x=>x.e?.s).slice(0,8).map((x,i)=>{const a=AVA[mem[x.id].avatar??-1];return{p:PO[i],st:a?`--q:${a.q};--k:${a.k==='#b23a44'?'#f8f3ea':a.k};--m:${TAP[i]};--p:${a.p};--r:${a.r||''}`:TENUES[i],m:a?.t?'man2':'man'}});
    $('folk').innerHTML=la.sort((a,b)=>a.p[1]-b.p[1]).map(({p:[x,y,s],st,m})=>`<use href="#${m}" style="${st}" transform="translate(${x} ${y}) scale(${s})"/>`).join('');
    // Même vignette pour tous les présents : la photo, sinon l'avatar au centre. La mienne en premier.
    $('pix').innerHTML=f.filter(m=>m.e?.s).sort((a,b)=>(b.id===mid)-(a.id===mid)||!a.e.photo-!b.e.photo).map(m=>`<div class="pc${m.id===mid?' moi':''}">${m.e.photo?`<button class="ph" data-ph="${esc(m.id)}" aria-label="Voir la photo de ${esc(m.name)}"><img data-p="${esc(m.e.photo)}" alt=""></button><span class="pa">${av(m.id)}</span>`:`<div class="ph sp s${Object.keys(mem).sort().indexOf(m.id)%4}"><svg class="mt" aria-hidden="true"><rect width="100%" height="100%" fill="url(#kh)"/></svg>${av(m.id,92)}</div>`}<div><p><b>${esc(m.name)}</b>${m.c?.s?'<small>A lu le Coran</small>':''}</p>${heart(m.id,t)}</div></div>`).join('');
    // Rien sur ceux qui n'ont pas validé : on ne montre que les présents.
    if($('vide'))$('vide').hidden=n>0}
  if(tab==='cal'){
    const d=dt(ym+'-01'),pad=(d.getDay()+6)%7,len=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
    $('mt').textContent=cap(fmt(d,{month:'long',year:'numeric'}));$('next').disabled=ym>=t.slice(0,7);
    $('cal').innerHTML=['L','M','M','J','V','S','D'].map(x=>`<span class="dim">${x}</span>`).join('')+'<i></i>'.repeat(pad)+Array.from({length:len},(_,i)=>{const k=ym+'-'+p2(i+1),a=get(mid,k)?.s,c=get(mid,k,'coran')?.s;return`<button data-d="${k}" class="${k===sel?'sel':k===t?'auj':''}" ${k>t?'disabled':''} aria-label="${esc(long(k))} : fajr à la mosquée ${a?'fait':'non fait'}, Coran ${c?'lu':'non lu'}">${ring(a,c,i+1,get(mid,k)?.x||get(mid,k,'coran')?.x&&!a,1)}</button>`}).join('');
    if(sel)card($('day'),mid,sel);else $('day').innerHTML=''}
  if(tab==='cal'){const r=stats(mid,per==='m'?t.slice(0,7)+'-01':'0000',ty),a=stats(mid,'0000',ty);
    $('tr').innerHTML=`<svg viewBox="0 0 60 60" fill="none" stroke-width="4"><circle cx="30" cy="30" r="27" stroke="var(--line)"/><circle cx="30" cy="30" r="27" stroke="${ty==='coran'?'var(--lu)':'var(--dawn)'}" stroke-linecap="round" pathLength="100" stroke-dasharray="${r.rate} 100" ${r.rate?'':'hidden'}/></svg><span class="big">${r.rate}<small> %</small></span>`;
    $('tl').textContent=`${r.n} sur ${pl(r.days,'jour')} ${per==='m'?'ce mois\u2011ci':'depuis le début'}`;
    $('mes').innerHTML=[[a.run,a.run>1?'Jours consécutifs':'Jour consécutif'],[a.best,'Record de jours consécutifs'],[r.ex,'Jours excusés']].map(x=>`<div><span class="big">${x[0]}</span><span class="dim">${x[1]}</span></div>`).join('');}
  if(tab==='fil')talk();
  pics();
}
// Fil de discussion : les messages, et les fajrs validés tirés des pointages (le jour même, ou 14 jours avec une photo).
function events(){
  const lim=Math.max(Date.now()-14*864e5,more&&fil[0]?+new Date(fil[0].a):0),r=[];
  for(const k in pts)for(const m in pts[k]){const e=pts[k][m].fajr;if(e?.s&&(e.photo||k===now())&&+new Date(e.at)>=lim)r.push({ev:1,k,membre:m,a:e.at,photo:e.photo})}
  return r;
}
// Cœur : les autres aiment, l'auteur voit seulement le total.
function heart(m,k){
  const L=(lk[m+k]||[]).filter(x=>mem[x]),on=L.includes(mid),n=L.length||'',s='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.500C5 15.500 3 12 3 8.800A4.800 4.800 0 0 1 12 6.600a4.800 4.800 0 0 1 9 2.200c0 3.200-2 6.700-9 11.700z"/></svg>';
  return m===mid?(n?`<span class="lk on" role="img" aria-label="${pl(n,'like')}">${s}${n}</span>`:''):`<button class="lk ${on?'on':''}" data-lk="${esc(m)}" data-k="${k}" aria-pressed="${on}" aria-label="${on?'Ne plus aimer':'Aimer'} le fajr à la mosquée de ${esc(mem[m]?.name)}, ${pl(L.length,'like')}">${s}${n}</button>`;
}
const fans=(m,k)=>{const L=(lk[m+k]||[]).filter(x=>mem[x]).map(x=>x===mid?'toi':mem[x].name);return L.length?`<small>Aimé par ${esc(L.slice(0,3).join(', '))}${L.length>3?' et '+(L.length-3)+' de plus':''}</small>`:''};
const love=e=>{const b=e.target.closest('[data-lk]');if(!b)return;const m=b.dataset.lk,k=b.dataset.k,on=(lk[m+k]||[]).includes(mid);
  act(async()=>{if(on)await run(sb.from('likes').delete().eq('auteur',mid).eq('membre',m).eq('jour',k));else await run(sb.from('likes').insert({auteur:mid,membre:m,jour:k}));
    lk[m+k]=(lk[m+k]||[]).filter(x=>x!==mid);if(!on)lk[m+k].push(mid)})};
// Même cœur sur les messages. lm reste nul tant que la table n'existe pas : les cœurs sont alors masqués.
let lm=null;
function coeur(m){
  if(!lm)return'';const L=(lm[m.id]||[]).filter(x=>mem[x]),on=L.includes(mid),n=L.length||'',s='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.500C5 15.500 3 12 3 8.800A4.800 4.800 0 0 1 12 6.600a4.800 4.800 0 0 1 9 2.200c0 3.200-2 6.700-9 11.700z"/></svg>';
  return m.membre===mid?(n?`<span class="lk on" role="img" aria-label="${pl(n,'like')}, ${esc(L.map(x=>mem[x].name).join(', '))}">${s}${n}</span>`:''):`<button class="lk ${on?'on':''}" data-lm="${+m.id}" aria-pressed="${on}" aria-label="${on?'Ne plus aimer':'Aimer'} le message de ${esc(mem[m.membre]?.name||'Ancien membre')}, ${pl(L.length,'like')}">${s}${n}</button>`;
}
async function coeurs(){
  if(!fil.length)return;const J=[];
  try{for(let i=0;;i+=1000){const x=await run(sb.from('likes_messages').select('auteur,message').gte('message',fil[0].id).order('message').order('auteur').range(i,i+999));J.push(...x);if(x.length<1000)break}lm={};for(const x of J)(lm[x.message]??=[]).push(x.auteur)}catch(e){console.warn(e)}
}
$('msgs').addEventListener('click',e=>{const b=e.target.closest('[data-lm]');if(!b)return;const id=+b.dataset.lm,on=(lm[id]||[]).includes(mid);
  act(async()=>{if(on)await run(sb.from('likes_messages').delete().eq('auteur',mid).eq('message',id));else await run(sb.from('likes_messages').insert({auteur:mid,message:id}));
    lm[id]=(lm[id]||[]).filter(x=>x!==mid);if(!on)lm[id].push(mid)})});
$('msgs').addEventListener('click',love);$('pix').addEventListener('click',love);
// Pas d'enregistrement des photos par appui long ou clic droit (une capture d'écran reste possible).
for(const t of['contextmenu','dragstart'])document.addEventListener(t,e=>{if(e.target.closest('.ph,.pm,.pl,.hb img,#dlg'))e.preventDefault()});
function evt(e){
  const nom=e.membre===mid?'Tu as':esc(mem[e.membre]?.name||'Ancien membre')+' a',j=key(new Date(e.a))===e.k?'':' du '+esc(fmt(dt(e.k),{day:'numeric',month:'long'})),tx=`${nom} validé ${e.membre===mid?'ton':'son'} fajr à la mosquée${j}${e.photo?' et ajouté une photo':''}`;
  return e.photo?`<div class="ev"><button class="ph" data-ph="${esc(e.membre)}" data-k="${e.k}" aria-label="${tx}. Agrandir la photo"><img data-p="${esc(e.photo)}" alt=""></button><div>${av(e.membre)}<div><b>${tx}</b>${fans(e.membre,e.k)}</div>${heart(e.membre,e.k)}</div></div>`:`<div class="el">${IC.fajr}<span>${tx}</span>${heart(e.membre,e.k)}</div>`;
}
function talk(){
  const all=[...fil,...events()].sort((a,b)=>new Date(a.a)-new Date(b.a));
  let d='';$('old').hidden=!more;
  $('msgs').innerHTML=all.length?all.map(m=>{const k=key(new Date(m.a)),me=m.membre===mid,h=k===d?'':`<h3>${esc(cap(long(k)))}</h3>`;d=k;if(m.ev)return h+evt(m);return h+`<div class="ml ${me?'me':''}">${me?'':av(m.membre)}<div class="m"><small>${me?'':esc(mem[m.membre]?.name||'Ancien membre')+' · '}${hm(m.a)}${me?`<button data-m="${+m.id}">${ask==='m'+m.id?'Confirmer':'Supprimer'}</button>`:''}</small>${esc(m.texte)}</div>${coeur(m)}</div>`}).join(''):'<p class="dim">Aucun message pour le moment. Lance la discussion.</p>';
  if(reg&&!document.hidden)reg.getNotifications({tag:'msg'}).then(L=>L.forEach(x=>x.close())).catch(()=>{});
  const last=fil.at(-1)?.id||0;if(last>seen){seen=last;try{localStorage.setItem('fajr-vu',last)}catch{}}
  vu=Date.now();try{localStorage.setItem('fajr-vu-le',vu)}catch{}
}
const down=()=>scrollTo(0,document.body.scrollHeight);
// Les 100 derniers messages ; ceux déjà remontés plus haut restent affichés.
async function chat(){
  const r=(await run(sb.from('messages').select('id,membre,texte,a').order('id',{ascending:false}).limit(100))).reverse(),first=r[0]?.id??Infinity,old=r.length<100?[]:fil.filter(m=>m.id<first);
  if(!old.length)more=r.length===100;
  const n=[...old,...r],av0=JSON.stringify([fil,lm]);fil=n;await coeurs();return JSON.stringify([fil,lm])!==av0;
}
$('old').onclick=()=>act(async()=>{const r=(await run(sb.from('messages').select('id,membre,texte,a').lt('id',fil[0].id).order('id',{ascending:false}).limit(100))).reverse();more=r.length===100;fil=[...r,...fil];await coeurs()});
$('msgs').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;const id=+b.dataset.m;if(ask!=='m'+id){ask='m'+id;render();return}ask='';act(async()=>{await run(sb.from('messages').delete().eq('id',id));fil=fil.filter(m=>m.id!==id)})};
$('send').onsubmit=async e=>{e.preventDefault();const texte=$('tx').value.trim();if(!texte||busy)return;await act(async()=>{await run(sb.from('messages').insert({membre:mid,texte}));$('tx').value='';await chat()});down()};
$('tx').onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey))$('send').requestSubmit()};
const poll=async()=>{if(!ok||!mid||busy||document.hidden||tab!=='fil')return;const end=innerHeight+scrollY>document.body.scrollHeight-160;try{if(await chat()&&tab==='fil'&&!busy){render();if(end)down()}}catch(e){console.warn(e)}};
setInterval(poll,6000);
document.addEventListener('click',e=>{const b=e.target.closest('[data-ty]');if(b){ty=b.dataset.ty;ask='';render()}});
$('nav').onclick=e=>{const b=e.target.closest('[data-tab]');if(b){tab=b.dataset.tab;ask='';sel='';render();if(tab==='fil'){down();poll()}else scrollTo(0,0)}};
$('v-stats').onclick=e=>{const b=e.target.closest('[data-per]');if(b){per=b.dataset.per;render()}};
$('cal').onclick=e=>{const b=e.target.closest('[data-d]');if(b){const d=b.dataset.d;sel=sel===d?'':d;ask='';render();if(sel)$('day').scrollIntoView({block:'nearest',behavior:'smooth'})}};
const mv=n=>{const d=dt(ym+'-01');d.setMonth(d.getMonth()+n);ym=key(d).slice(0,7);render()};$('prev').onclick=()=>mv(-1);$('next').onclick=()=>mv(1);
const zoom=e=>{const b=e.target.closest('[data-ph]');if(!b)return;const m=b.dataset.ph,k=b.dataset.k||now(),x=get(m,k);if(!x?.photo)return;$('di').removeAttribute('src');$('di').dataset.p=x.photo;pics();$('dt').textContent=mem[m].name+', '+long(k);$('dlg').showModal()};$('pix').onclick=zoom;$('msgs').addEventListener('click',zoom);
$('dc').onclick=()=>$('dlg').close();
// Choix de l'avatar
const choisir=()=>{const c=mem[mid].avatar??-1;$('avg').innerHTML=`<button data-av="-1" aria-label="Initiale" aria-pressed="${c<0}"><span class="av" style="background:#9fd8cf">${esc([...mem[mid].name][0].toUpperCase())}</span></button>`+AVA.map((a,i)=>`<button data-av="${i}" aria-label="Avatar ${i+1}" aria-pressed="${c===i}"><span class="av">${tete(a)}</span></button>`).join('');$('avm').textContent='';if(!$('avd').open)$('avd').showModal()};
$('avb').onclick=()=>{$('acc').close();choisir()};$('avc').onclick=()=>$('avd').close();
$('avg').onclick=async e=>{const b=e.target.closest('[data-av]');if(!b)return;const n=+b.dataset.av,avatar=n<0?null:n;try{await run(sb.from('membres').update({avatar}).eq('id',mid));mem[mid].avatar=avatar;render();choisir()}catch(x){console.warn(x);$('avm').textContent="Ça n'a pas été enregistré. Réessaie."}};
$('who').onclick=()=>{$('am').textContent='';$('acc').showModal()};$('ac').onclick=()=>$('acc').close();
$('jm').onclick=()=>{mode=mode==='new'?'in':'new';say('');render()};
$('join').onsubmit=e=>{e.preventDefault();const nom=$('name').value.trim(),password=$('pw').value;if(!nom)return;
  act(async()=>{const email=await mail(nom);
    if(mode==='new'){const d=await run(sb.auth.signUp({email,password,options:{data:{nom,code:$('code').value.trim()}}}));if(!d.session)throw Error('confirm')}
    else await run(sb.auth.signInWithPassword({email,password}));
    $('pw').value='';if($('pw').type==='text')$('pwv').click();const neuf=mode==='new';await enter();if(neuf&&mid)setTimeout(choisir,300)})};
$('out').onclick=async()=>{await couper();await sb.auth.signOut({scope:'local'}).catch(()=>{});mid=null;mem={};pts={};urls={};fil=[];lk={};eng={};mode='in';$('acc').close();render()};
$('pf').onsubmit=async e=>{e.preventDefault();$('am').textContent='Un instant…';try{await run(sb.auth.updateUser({password:$('np').value}));$('np').value='';$('am').textContent='Mot de passe changé.'}catch(x){console.warn(x);$('am').textContent="Changement refusé. Déconnecte-toi, reconnecte-toi et réessaie, ou demande à l'administrateur."}};
$('bk').onclick=async()=>{try{await load(true);const c=v=>'"'+String(v).replace(/^[=+@-]/,"'$&").replace(/"/g,'""')+'"',L=[['Prénom','Jour','Objectif','Fait','Pointé le','Photo']];
  for(const k of Object.keys(pts).sort())for(const y in pts[k][mid]||{}){const x=pts[k][mid][y];L.push([mem[mid].name,k,T[y].nom,x.s?'Oui':x.x?'Excusé':'Non',new Date(x.at).toLocaleString('fr-FR'),x.photo||''])}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+L.map(r=>r.map(c).join(';')).join('\r\n')],{type:'text/csv'}));a.download='sohba-'+now()+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000);$('am').textContent='Fichier créé.'}catch(x){console.warn(x);$('am').textContent='Fichier impossible à créer pour le moment.'}};
const fresh=()=>{if(ok&&mid&&!busy&&!document.hidden)Promise.all([load(false),tab==='fil'?0:chat()]).then(()=>{if(mid&&!busy)render()}).catch(console.warn)};
const tick=()=>{const t=now();if(t!==cur){if(sel===cur)sel=t;if(ym===cur.slice(0,7))ym=t.slice(0,7);cur=t;if(ok)render()}};
setInterval(tick,30000);setInterval(fresh,30000);document.addEventListener('visibilitychange',()=>{tick();fresh()});

{const i=$('intro'),off=()=>i.remove();i.onclick=off;i.addEventListener('animationend',e=>{if(e.target===i)off()})}
// Installation : l'iPhone ne partage pas la connexion entre Safari et l'app installée, donc on installe avant de s'inscrire ; Android la partage.
const UA=navigator.userAgent,IOS=/iPhone|iPad|iPod/.test(UA)||/Macintosh/.test(UA)&&navigator.maxTouchPoints>1,AND=/Android/.test(UA),posee=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
let codeInv='',passe=false,invite=null,masque=false;try{codeInv=localStorage.getItem('sohba-code')||'';masque=!!localStorage.getItem('sohba-inst')}catch{}
const installer=()=>{
  const ins=ok&&!mid&&mode==='new'&&IOS&&!posee&&!passe;$('inst').hidden=!ins;if(ins)$('join').hidden=true;
  $('ic').hidden=!codeInv;$('icv').textContent=codeInv;
  $('andro').hidden=!(mid&&AND&&!posee&&!masque&&self===top);$('anb').hidden=!invite;$('ant').textContent=invite?"Pour l'ouvrir comme une app":"Menu ⋮ du navigateur, puis « Ajouter à l'écran d'accueil »";
};
$('icb').onclick=async()=>{try{await navigator.clipboard.writeText(codeInv);$('icb').textContent='Copié'}catch{$('icb').textContent='Note-le'}};
$('isk').onclick=()=>{passe=true;render()};
addEventListener('beforeinstallprompt',e=>{e.preventDefault();invite=e;installer()});
addEventListener('appinstalled',()=>{masque=true;installer()});
$('anb').onclick=async()=>{const i=invite;invite=null;if(i){i.prompt();const r=await i.userChoice.catch(()=>null);if(r?.outcome==='accepted')masque=true}installer()};
$('anx').onclick=()=>{masque=true;try{localStorage.setItem('sohba-inst','1')}catch{}installer()};
$('pwv').onclick=()=>{const v=$('pw').type==='password';$('pw').type=v?'text':'password';$('pwv').textContent=v?'Masquer':'Afficher';$('pwv').setAttribute('aria-pressed',v)};
// Notifications : réglages propres à chaque appareil. Sur iPhone, seulement depuis l'app installée.
const PUSH='serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window&&(!IOS||posee);
let reg=null,nt=null,prt=false,ntx=false;try{ntx=!!localStorage.getItem('sohba-ntx')}catch{}
const DEF={photo:true,message:true,soir:21};
const memo=v=>{try{v?localStorage.setItem('sohba-notif',JSON.stringify({m:mid,v})):localStorage.removeItem('sohba-notif')}catch{}};
const abo=()=>reg?.pushManager.getSubscription();
async function regler(v){
  let s=await abo();
  if(!s){const k=await run(sb.rpc('notif_cle'));if(!k)throw Error('clé absente');
    s=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(atob(k.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))})}
  const j=s.toJSON();await run(sb.rpc('notif_regler',{p_endpoint:s.endpoint,p_cle:j.keys.p256dh,p_auth:j.keys.auth,p_photo:v.photo,p_message:v.message,p_soir:v.soir}));nt=v;memo(v);
}
async function couper(){if(!reg||!mid)return;try{const s=await abo();if(s){await run(sb.rpc('notif_arreter',{p_endpoint:s.endpoint}));await s.unsubscribe()}}catch(e){console.warn(e)}nt=null;memo()}
async function brancher(){
  if(!PUSH)return;
  try{reg=await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;const s=await abo();nt=s&&Notification.permission==='granted'?await run(sb.rpc('notif_lire',{p_endpoint:s.endpoint})):null;
    // Abonnement perdu par le téléphone : on le rétablit avec les mêmes réglages.
    if(!nt&&Notification.permission==='granted'){let x;try{x=JSON.parse(localStorage.getItem('sohba-notif'))}catch{}if(x?.m===mid)await regler(x.v)}
    prt=true}catch(e){console.warn(e)}
  if(ok)render();
}
const BLOC="Les notifications sont bloquées. Autorise-les pour Sohba dans les réglages du téléphone, puis reviens ici.";
function panneau(t){
  const p=PUSH?Notification.permission:'',on=!!nt;$('ntr').hidden=!on;$('nto').hidden=!PUSH||!reg||p==='denied';$('nto').textContent=on?'Tout désactiver':'Activer sur ce téléphone';$('nto').className=on?'':'go';
  $('ntm').textContent=t||(!PUSH?IOS&&!posee?"Ajoute d'abord Sohba à l'écran d'accueil, puis ouvre-la depuis son icône.":"Ce navigateur ne permet pas les notifications.":p==='denied'?BLOC:on?'Choisis ce que tu veux recevoir sur ce téléphone.':"Reçois les photos du fajr, les messages et un rappel le soir. Tu choisis ensuite ce que tu gardes.");
  if(on){$('np1').checked=nt.photo;$('np2').checked=nt.message;$('np3').checked=nt.soir!=null;$('nhl').hidden=nt.soir==null;$('nph').value=nt.soir??21}
}
$('nph').innerHTML=[17,18,19,20,21,22,23].map(h=>`<option value="${h}">${h} h</option>`).join('');
async function activer(){
  if(!$('ntd').open)$('ntd').showModal();panneau('Un instant…');
  try{if(await Notification.requestPermission()!=='granted'){panneau(Notification.permission==='denied'?BLOC:"Tu n'as pas donné l'autorisation. Tu peux réessayer quand tu veux.");render();return}
    await regler(DEF);panneau("C'est activé. Choisis ce que tu veux recevoir.")}catch(e){console.warn(e);panneau("Ça n'a pas fonctionné. Vérifie ta connexion et réessaie.")}
  render();
}
$('ntb').onclick=()=>{$('acc').close();panneau();$('ntd').showModal()};$('ntf').onclick=()=>$('ntd').close();$('nta').onclick=activer;
$('ntx').onclick=()=>{ntx=true;try{localStorage.setItem('sohba-ntx','1')}catch{}render()};
$('nto').onclick=async()=>{if(!nt)return activer();$('nto').disabled=true;await couper();$('nto').disabled=false;panneau('Notifications désactivées sur ce téléphone.');render()};
$('ntr').onchange=async()=>{const v={photo:$('np1').checked,message:$('np2').checked,soir:$('np3').checked?+$('nph').value:null};$('nhl').hidden=v.soir==null;
  try{await regler(v);$('ntm').textContent='Enregistré.'}catch(e){console.warn(e);panneau("Ça n'a pas été enregistré. Réessaie.")}};
navigator.serviceWorker?.addEventListener('message',e=>{const o=e.data?.o;if(!ok||!mid||!['jour','fil'].includes(o))return;document.querySelectorAll('dialog[open]').forEach(d=>d.close());tab=o;ask='';sel='';render();if(o==='fil')chat().then(()=>{render();down()}).catch(console.warn);else{scrollTo(0,0);fresh()}});
async function enter(){
  const{session}=await run(sb.auth.getSession());if(!session){mid=null;return}
  try{seen=+localStorage.getItem('fajr-vu')||0;vu=+localStorage.getItem('fajr-vu-le')||+dt(now())-432e5}catch{}
  await Promise.all([load(true),chat()]);
  if(!mem[session.user.id]){await sb.auth.signOut({scope:'local'});mid=null;say("Ce compte ne fait plus partie du groupe.");return}
  mid=session.user.id;brancher();
}
async function start(){
  const F=window.FAJR||{};
  if(!/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(F.url||'')||/REMPLACER/.test(F.cle||'REMPLACER')){$('load').textContent="Installation à terminer : renseigne l'adresse et la clé dans le fichier config.js.";return}
  const h=location.hash.slice(1);if(h){try{codeInv=decodeURIComponent(h);localStorage.setItem('sohba-code',codeInv)}catch{}}
  const o=new URLSearchParams(location.search).get('o');if(['jour','fil'].includes(o))tab=o;if(h||o)history.replaceState(null,'',location.pathname);
  $('code').value=codeInv;
  sb=supabase.createClient(F.url,F.cle);
  try{await enter();ok=true;render();if(mid&&tab==='fil')down()}catch(e){console.warn(e);$('load').textContent='Connexion impossible pour le moment. Vérifie ton réseau, puis rouvre la page.'}
}
start();
}