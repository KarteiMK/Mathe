/* Lernkarten-App – zentrale Logik für index.html und alle Themenseiten.
   Themenseiten definieren `const CARDS=[...]` und rufen LK.initTopic('M'|'ER'|'IR', CARDS) auf.
   index.html ruft LK.initIndex() auf. */
(function(){
'use strict';

/* ---------- robuster Speicher (localStorage -> Cookie -> Sitzung) ---------- */
var LS_R='lk32741_v2';      /* Bewertungen: {cardId:'k'|'u'|'f'} */
var LS_T='lk32741_totals';   /* Kartenanzahl pro Gebiet: {'M':130,'ER':92} */
var store=(function(){
  var mem={};
  try{ localStorage.setItem('__lk_t','1'); localStorage.removeItem('__lk_t');
    return { get:function(k){return localStorage.getItem(k)}, set:function(k,v){localStorage.setItem(k,v)}, mode:function(){return 'localStorage (dauerhaft)'} };
  }catch(e){}
  try{ document.cookie='__lk_t=1;path=/;max-age=10';
    if(document.cookie.indexOf('__lk_t=')>=0){
      return { get:function(k){ var m=document.cookie.match(new RegExp('(?:^|;\\s*)'+k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'=([^;]*)')); return m?decodeURIComponent(m[1]):null },
               set:function(k,v){ document.cookie=k+'='+encodeURIComponent(v)+';path=/;max-age=31536000;SameSite=Lax' },
               mode:function(){return 'Cookie (eingeschränkt)'} };
    }
  }catch(e){}
  return { get:function(k){return (k in mem)?mem[k]:null}, set:function(k,v){mem[k]=v}, mode:function(){return 'nur diese Sitzung'} };
})();

function loadRatings(){ try{ return JSON.parse(store.get(LS_R)||'null')||{} }catch(e){ return {} } }
function saveRatings(r){ try{ store.set(LS_R, JSON.stringify(r)) }catch(e){} }
function loadTotals(){ try{ return JSON.parse(store.get(LS_T)||'null')||{} }catch(e){ return {} } }
function saveTotals(t){ try{ store.set(LS_T, JSON.stringify(t)) }catch(e){} }
window.addEventListener('pagehide', function(){ saveRatings(ratings); saveTotals(totalsCache); });
document.addEventListener('visibilitychange', function(){ if(document.visibilityState==='hidden'){ saveRatings(ratings); saveTotals(totalsCache); } });

var ratings=loadRatings();
var totalsCache=loadTotals();

/* ---------- Hilfsfunktionen ---------- */
function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;') }
function fmt(s){ return esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>') }
var PNAME={H:'Hoch',M:'Mittel',N:'Niedrig'};
/* countsGebiet zählt die Bewertungen aller Karten eines Gebiets */
function countsGebiet(g, cards){
  var k=0,u=0,f=0,n=0,i,r;
  for(i=0;i<cards.length;i++){ r=ratings[cards[i].id]; if(r==='k')k++; else if(r==='u')u++; else if(r==='f')f++; else n++; }
  return {k:k,u:u,f:f,n:n,t:cards.length};
}

/* ---------- Gebiete ---------- */
var AREAS=[
 { g:'M',  name:'32741 — Wirtschaftsmathematik & Statistik', page:'mathe.html',
   desc:'Lineare Algebra & Lineare Optimierung · Diff.rechnung mehrerer Variablen & Nichtlineare Optimierung · Differential- & Differenzengleichungen · Induktive Statistik & Regressionsanalyse', t:130 },
 { g:'ER', name:'31011 — Externes Rechnungswesen', page:'externesrechnungswesen.html',
   desc:'Organisation & Kontenplan · Steuerlehre · Buchhaltung (Doppik, Erfolgsermittlung, Abgrenzung, Abschluss) · Jahresabschluss, Bilanzpolitik & -analyse', t:92 },
 { g:'IR', name:'31031 — Internes Rechnungswesen & funktionale Steuerung', page:'internesrechnungswesen.html',
   desc:'Einheit 1: KLR – Grundstruktur von Kostenrechnungssystemen · Einheit 2: KLR – Systeme der KLR · Einheit 3: Produktion & Logistik · Einheit 4: Marketing', t:112 }
];
var UNITS={
 M:[['1','Einheit 1: Lineare Algebra & Lineare Optimierung'],['2','Einheit 2: Diff.rechnung mehrerer Variablen & Nichtlineare Optimierung'],['3','Einheit 3: Differential- & Differenzengleichungen'],['4','Einheit 4: Induktive Statistik & Regressionsanalyse']],
 ER:[['1.1','Heft 1.1: Organisation & Leistungsnachweis'],['1.2','Heft 1.2: Kontenplan'],['1.3','Heft 1.3: Grundbegriffe, GoB & Glossar'],['2','Heft 2: Steuerlehre'],['3.1','Heft 3.1: Grundlagen der Buchhaltung'],['3.2','Heft 3.2: Doppik auf Basis der Bilanz'],['3.3','Heft 3.3: Erfolgsermittlung & Erfolgsverbuchung'],['3.4','Heft 3.4: Abgrenzung, Eröffnung/Abschluss, Organisation'],['3.5','Heft 3.5: Vorräte, Zahlungsverkehr & AfA'],['4.1','Heft 4.1: Bilanzierungsregeln, -zwecke & Bilanztheorie'],['4.2','Heft 4.2: Handelsrechtliche Grundlagen & Bilanzierung'],['4.3','Heft 4.3: Bewertung, GuV, Anhang & Offenlegung'],['4.4','Heft 4.4: Jahresabschlusspolitik & -analyse']],
 IR:[['1.1','Einheit 1: KLR – Grundstruktur von Kostenrechnungssystemen'],['2','Einheit 2: KLR – Systeme der KLR'],['3','Einheit 3: Einführung in die Produktion und Logistik'],['4','Einheit 4: Einführung in das Marketing']]
};

/* ---------- index.html: Gebietsübersicht ---------- */
function initIndex(){
  var app=document.getElementById('app');
  /* aktuelle Gesamtzahlen aus dem Speicher übernehmen, sonst Fallback aus AREAS */
  var totals=loadTotals();
  function areaCard(a){
    var t=totals[a.g]||a.t;
    var i,r;
    /* IDs gehören eindeutig zu einem Gebiet (Präfix ER- bzw. IR-; M-IDs tragen keines) */
    var ids=Object.keys(ratings), gk=0,gu=0,gf=0;
    for(i=0;i<ids.length;i++){ var id=ids[i]; var owner=id.indexOf('ER-')===0?'ER':(id.indexOf('IR-')===0?'IR':'M'); if(owner===a.g){ r=ratings[id]; if(r==='k')gk++; else if(r==='u')gu++; else if(r==='f')gf++; } }
    var pct=t?Math.round(100*gk/t):0;
    return '<a class="panel area" href="'+a.page+'">'+
      '<h2 style="margin-top:0">'+esc(a.name)+'</h2>'+
      '<p class="sub" style="margin-bottom:10px">'+esc(a.desc)+'</p>'+
      '<div class="statline"><span><b>'+gk+'</b> von '+t+' als korrekt bewertet</span><span>'+pct+'%</span></div>'+
      '<div class="bar"><div style="width:'+pct+'%"></div></div>'+
      '<div class="statline"><span><span class="dot" style="background:#16a34a"></span>'+gk+' korrekt</span><span><span class="dot" style="background:#d97706"></span>'+gu+' unsicher</span><span><span class="dot" style="background:#dc2626"></span>'+gf+' falsch</span><span>'+(t-gk-gu-gf)+' neu</span></div>'+
      '<div class="go">Lernen →</div>'+
    '</a>';
  }
  function render(){
    var sm=store.mode();
    var totalAll=0,i; for(i=0;i<AREAS.length;i++){ totalAll+=(totals[AREAS[i].g]||AREAS[i].t); }
    var html='<h1>Lernkarten</h1>'+
     '<p class="sub">Gebiete wählen und üben · '+totalAll+' Karten gesamt · Speicher: '+esc(sm)+(sm.indexOf('localStorage')===0?'':' — bitte regelmäßig exportieren')+'</p>';
    for(i=0;i<AREAS.length;i++){ html+=areaCard(AREAS[i]); }
    html+='<div class="panel">'+
      '<h2>Fortschritt sichern &amp; laden</h2>'+
      '<p class="sub" style="margin-bottom:10px">Bewertungen werden lokal im Browser gespeichert (Modus: <b>'+esc(sm)+'</b>). Exportiere regelmäßig als JSON, um den Stand zu sichern oder auf ein anderes Gerät zu übertragen.</p>'+
      '<button class="btn btn-s" id="exp">Fortschritt exportieren (JSON ins Feld kopieren)</button>'+
      '<textarea id="io" rows="4" style="width:100%;margin-top:10px;font-size:12px;border:1px solid #cbd5e1;border-radius:10px;padding:8px" placeholder="Exportierter JSON-Code steht hier; zum Importieren Code einfügen und dann Importieren klicken"></textarea>'+
      '<button class="btn btn-s" id="imp">Fortschritt importieren</button>'+
      '<button class="btn btn-s" id="reset">Gesamten Fortschritt zurücksetzen</button>'+
    '</div>'+
    '<p class="note">In den Gebieten: Karte antippen zum Umdrehen, dann bewerten: ✗ falsch (1), ⚠ unsicher (2), ✓ korrekt (3). Tastatur: Leertaste/Enter = umdrehen, Esc = Menü.</p>';
    app.innerHTML=html;
    document.getElementById('exp').onclick=function(){
      var io=document.getElementById('io'); io.value=JSON.stringify(ratings); io.focus(); io.select();
      try{ document.execCommand('copy') }catch(e){}
    };
    document.getElementById('imp').onclick=function(){
      var io=document.getElementById('io');
      try{ var d=JSON.parse(io.value); if(!d||typeof d!=='object')throw 0; ratings=d; saveRatings(ratings); render(); }
      catch(e){ alert('Ungültiger JSON-Code — Import fehlgeschlagen.') }
    };
    document.getElementById('reset').onclick=function(){
      if(confirm('Gesamten Lernfortschritt (alle Gebiete) wirklich löschen?')){ ratings={}; saveRatings(ratings); render(); }
    };
  }
  render();
}

/* ---------- Themenseiten ---------- */
function initTopic(g, CARDS){
  var app=document.getElementById('app');
  var area=null,i; for(i=0;i<AREAS.length;i++){ if(AREAS[i].g===g)area=AREAS[i]; }
  var totals=loadTotals(); totals[g]=CARDS.length; saveTotals(totals); totalsCache=totals;

  var filters={e:'all',p:'all',mode:'all',shuffle:false};
  var deck=[],idx=0,flipped=false,sess={k:0,u:0,f:0},view='menu';

  function filtered(){
    var c=CARDS.filter(function(x){
      if(filters.e!=='all'&&String(x.e)!==filters.e)return false;
      if(filters.p==='H'&&x.p!=='H')return false;
      if(filters.p==='HM'&&x.p==='N')return false;
      if(filters.mode==='new'&&ratings[x.id])return false;
      if(filters.mode==='retry'&&ratings[x.id]!=='u'&&ratings[x.id]!=='f')return false;
      return true;
    });
    if(filters.shuffle){ c=c.slice(); for(var i=c.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=c[i]; c[i]=c[j]; c[j]=t; } }
    return c;
  }

  function renderMenu(){
    view='menu';
    var c=countsGebiet(g,CARDS); var pct=c.t?Math.round(100*c.k/c.t):0;
    app.innerHTML=
     '<div class="topbar"><a class="btn btn-s" href="index.html">⌂ Alle Gebiete</a><span></span><span></span></div>'+
     '<h1 style="margin-top:14px">'+esc(area?area.name:g)+'</h1>'+
     '<p class="sub">'+c.t+' Karten · Fortschritt lokal gespeichert ('+esc(store.mode())+')</p>'+
     '<div class="panel">'+
      '<div class="statline"><span><b>'+c.k+'</b> von '+c.t+' als korrekt bewertet</span><span>'+pct+'%</span></div>'+
      '<div class="bar"><div style="width:'+pct+'%"></div></div>'+
      '<div class="statline"><span><span class="dot" style="background:#16a34a"></span>'+c.k+' korrekt</span><span><span class="dot" style="background:#d97706"></span>'+c.u+' unsicher</span><span><span class="dot" style="background:#dc2626"></span>'+c.f+' falsch</span><span>'+c.n+' neu</span></div>'+
     '</div>'+
     '<div class="panel">'+
      '<h2>Lernrunde starten</h2>'+
      '<div class="field"><label>Einheit / Heft</label><select id="fE"></select></div>'+
      '<div class="field"><label>Priorität</label><select id="fP">'+
       '<option value="all">Alle</option><option value="HM">Hoch + Mittel</option><option value="H">Nur Hoch</option>'+
      '</select></div>'+
      '<div class="field"><label>Karten</label><select id="fM">'+
       '<option value="all">Alle Karten</option><option value="new">Nur neue (noch nie bewertet)</option><option value="retry">Nur Unsichere &amp; Falsche</option>'+
      '</select></div>'+
      '<label class="check"><input type="checkbox" id="fS"> Zufällige Reihenfolge</label>'+
      '<div class="statline" id="cnt"></div>'+
      '<button class="btn btn-p" id="start">Lernen starten</button>'+
      '<a class="btn btn-s" href="index.html">← Zurück zum Hauptmenü</a>'+
     '</div>'+
     '<p class="note">Karte antippen zum Umdrehen, dann bewerten: ✗ falsch (1), ⚠ unsicher (2), ✓ korrekt (3). Tastatur: Leertaste/Enter = umdrehen, Esc = Menü.</p>';
    var fE=document.getElementById('fE'),fP=document.getElementById('fP'),fM=document.getElementById('fM'),fS=document.getElementById('fS'),cnt=document.getElementById('cnt');
    function fillUnits(){ var u=UNITS[g]||[]; var h='<option value="all">Alle</option>'; for(var i=0;i<u.length;i++){ h+='<option value="'+u[i][0]+'">'+u[i][1]+'</option>' } fE.innerHTML=h; if(fE.querySelector('option[value="'+filters.e+'"]')){fE.value=filters.e}else{filters.e='all';fE.value='all'} }
    fillUnits();
    fP.value=filters.p; fM.value=filters.mode; fS.checked=filters.shuffle;
    function upd(){ filters.e=fE.value; filters.p=fP.value; filters.mode=fM.value; filters.shuffle=fS.checked; var n=filtered().length; cnt.textContent=n+' Karte'+(n===1?'':'n')+' in dieser Auswahl'; }
    fE.onchange=upd; fP.onchange=upd; fM.onchange=upd; fS.onchange=upd; upd();
    document.getElementById('start').onclick=function(){
      deck=filtered();
      if(!deck.length){ cnt.textContent='Keine Karten in dieser Auswahl — bitte Filter anpassen.'; return }
      idx=0; flipped=false; sess={k:0,u:0,f:0}; renderStudy();
    };
  }

  function renderStudy(){
    view='study';
    var c=deck[idx],n=deck.length,dis=flipped?'':'disabled';
    app.innerHTML=
     '<div class="topbar"><span style="display:flex;gap:8px"><a class="btn btn-s" href="index.html">⌂ Alle Gebiete</a><button class="btn btn-s" id="mBtn">☰ Menü</button></span><span>Karte '+(idx+1)+' / '+n+'</span><span>'+sess.k+' ✓ &nbsp;'+sess.u+' ⚠ &nbsp;'+sess.f+' ✗</span></div>'+
     '<div class="bar"><div style="width:'+(idx/n*100)+'%"></div></div>'+
     '<div class="meta"><span class="bdg b-id">'+c.id+'</span><span class="bdg b-e">'+(g==='ER'?'Heft '+esc(String(c.e)):(g==='IR'?'Einheit '+esc(String(c.e)):'E'+c.e))+'</span><span class="bdg b-'+c.p+'">'+PNAME[c.p]+'</span><span class="bdg b-t">'+esc(c.t)+'</span><span style="font-size:13px;color:#64748b">'+esc(c.th)+'</span></div>'+
     '<div class="flip'+(flipped?' flipped':'')+'" id="card"><div class="flip-inner">'+
      '<div class="face front"><div class="lab">FRAGE</div><div class="txt">'+fmt(c.f)+'</div></div>'+
      '<div class="face back"><div class="lab">ANTWORT</div><div class="txt">'+fmt(c.a)+'</div></div>'+
     '</div></div>'+
     '<div class="rates">'+
      '<button class="rate r-f" id="bF" '+dis+'>✗ Falsch <span style="font-weight:400;font-size:12px">(1)</span></button>'+
      '<button class="rate r-u" id="bU" '+dis+'>⚠ Unsicher <span style="font-weight:400;font-size:12px">(2)</span></button>'+
      '<button class="rate r-k" id="bK" '+dis+'>✓ Korrekt <span style="font-weight:400;font-size:12px">(3)</span></button>'+
     '</div>'+
     '<p class="hint">Karte antippen: '+(flipped?'zur Frage':'zur Antwort')+' zeigen</p>';
    document.getElementById('card').onclick=function(){ flipped=!flipped; renderStudy() };
    document.getElementById('bF').onclick=function(){ rate('f') };
    document.getElementById('bU').onclick=function(){ rate('u') };
    document.getElementById('bK').onclick=function(){ rate('k') };
    document.getElementById('mBtn').onclick=renderMenu;
  }

  function rate(r){
    if(view!=='study'||!flipped)return;
    ratings[deck[idx].id]=r; saveRatings(ratings); sess[r]++; idx++;
    if(idx>=deck.length){ renderDone() } else { flipped=false; renderStudy() }
  }

  function renderDone(){
    view='done';
    var total=sess.k+sess.u+sess.f;
    app.innerHTML=
     '<h1>Runde geschafft</h1><p class="sub">'+total+' Karten bearbeitet</p>'+
     '<div class="panel">'+
      '<div class="row"><span><span class="dot" style="background:#16a34a"></span>Korrekt</span><b>'+sess.k+'</b></div>'+
      '<div class="row"><span><span class="dot" style="background:#d97706"></span>Unsicher</span><b>'+sess.u+'</b></div>'+
      '<div class="row"><span><span class="dot" style="background:#dc2626"></span>Falsch</span><b>'+sess.f+'</b></div>'+
     '</div>'+
     '<div class="panel">'+
      '<button class="btn btn-p" id="dRetry">Unsichere &amp; Falsche wiederholen</button>'+
      '<button class="btn btn-s" id="dAgain">Diese Auswahl erneut lernen</button>'+
      '<button class="btn btn-s" id="dMenu">Zurück zum Gebiets-Menü</button>'+
      '<a class="btn btn-s" href="index.html">⌂ Zum Hauptmenü (alle Gebiete)</a>'+
     '</div>';
    document.getElementById('dRetry').onclick=function(){ filters.mode='retry'; startRound() };
    document.getElementById('dAgain').onclick=function(){ filters.mode='all'; startRound() };
    document.getElementById('dMenu').onclick=renderMenu;
  }

  function startRound(){ deck=filtered(); if(!deck.length){ renderMenu(); return } idx=0; flipped=false; sess={k:0,u:0,f:0}; renderStudy() }

  document.addEventListener('keydown', function(e){
    if(view!=='study')return;
    if(e.key==='Escape'){ renderMenu(); return }
    if(e.key===' '||e.key==='Enter'){ e.preventDefault(); flipped=!flipped; renderStudy() }
    else if(e.key==='1')rate('f');
    else if(e.key==='2')rate('u');
    else if(e.key==='3')rate('k');
  });

  renderMenu();
}

window.LK={ initIndex:initIndex, initTopic:initTopic };
})();
