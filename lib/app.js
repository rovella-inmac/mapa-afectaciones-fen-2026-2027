(()=>{
const B=window.FEN,REP=B.reportes,CU=B.cuencas,NOMS=Object.keys(CU);
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const nf=(n,d=0)=>Number(n).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const PIN='#D9233A';
const I={
 eye:'<svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>',
 eyeOff:'<svg viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 5.1A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.8 9.8 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>',
 chev:'<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>',
 zoom:'<svg viewBox="0 0 24 24"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>',
 flecha:'<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
};
const pinSvg=c=>'<svg class="pin" viewBox="0 0 28 36"><path d="M14 1.5C7.1 1.5 2 6.6 2 13c0 8.3 12 21.5 12 21.5S26 21.3 26 13C26 6.6 20.9 1.5 14 1.5Z" fill="'+c+'" stroke="#fff" stroke-width="2"/><path d="M14 7.5v7.2" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/><circle cx="14" cy="19" r="1.7" fill="#fff"/></svg>';
const pinMini=c=>pinSvg(c).replace('class="pin" ','');
const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const DIAS=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
const fLarga=iso=>{if(!iso)return 'Sin fecha';const [y,m,d]=iso.split('-').map(Number),f=new Date(y,m-1,d),w=DIAS[f.getDay()];return w[0].toUpperCase()+w.slice(1)+' '+d+' de '+MESES[m-1]+' de '+y};
const fCorta=iso=>iso?iso.split('-').reverse().join('/'):'Sin fecha';
const cod=d=>/^\d/.test(d)?'DI '+d:d;
const titulo=r=>r.zona||r.est||(r.desc||'Reporte '+r.n);
const parts=s=>s?String(s).split(' / ').map(x=>x.trim()).filter(Boolean):[];
const orPC=a=>a.length?a:['Por confirmar'];
const AGR=[
 ['sector','Sector / localidad',r=>orPC(parts(r.sector))],
 ['distrito','Distrito',r=>orPC(parts(r.distrito))],
 ['sc','Subcontrato',r=>orPC(parts(r.sc))],
 ['pq','Paquete',r=>orPC(parts(r.pq)).map(v=>v==='Por confirmar'?v:'PQ '+v)],
 ['est','Estructura',r=>r.dks.length?r.dks.map(cod):[r.zona||'Sin estructura']],
 ['tipo','Tipo de afectación',r=>[r.tipo||'Sin clasificar']]
];
const orden=(a,b)=>(b.fecha||'').localeCompare(a.fecha||'')||(Number(a.n)||0)-(Number(b.n)||0);

let cur=NOMS[0],fecha=null,agr='sector',sel=null,fotoI=0;
const ocultos=new Set(),abiertos={};let detOn=false;
const rsC=()=>REP.filter(r=>r.cuenca===cur).sort(orden);
const vis=()=>rsC().filter(r=>!fecha||r.fecha===fecha);

const map=L.map('map',{zoomControl:true,maxZoom:18,minZoom:8});
map.attributionControl.setPrefix('');
[['pCuenca',390],['pDist',400],['pOut',420],['pIn',430],['pHl',440],['pHit',450],['pLbl',460]].forEach(([n,z])=>{const p=map.createPane(n);p.style.zIndex=z;if(n==='pLbl')p.style.pointerEvents='none'});
map.createPane('pCp').style.zIndex=610;map.createPane('pAf').style.zIndex=650;
let TILES={};
const OffL=L.GridLayer.extend({createTile:function(c,done){const cv=document.createElement('canvas');cv.width=cv.height=256;const g=cv.getContext('2d');g.imageSmoothingQuality='high';
 const k=c.z+'/'+c.x+'/'+c.y;
 if(TILES[k]){const im=new Image();im.onload=()=>{g.drawImage(im,0,0,256,256);done(null,cv)};im.onerror=()=>done(null,cv);im.src='data:image/webp;base64,'+TILES[k];return cv}
 for(let d=1;d<=c.z-8;d++){const z=c.z-d,x=c.x>>d,y=c.y>>d,kk=z+'/'+x+'/'+y;if(TILES[kk]){const n=1<<d,sw=256/n,im=new Image();im.onload=()=>{g.drawImage(im,(c.x-(x<<d))*sw,(c.y-(y<<d))*sw,sw,sw,0,0,256,256);done(null,cv)};im.onerror=()=>done(null,cv);im.src='data:image/webp;base64,'+TILES[kk];return cv}}
 setTimeout(()=>done(null,cv),0);return cv}});
const tl=new OffL({maxZoom:18,attribution:'Imagen © Esri'}).addTo(map);
const cargarTeselas=slug=>{const v='TILES_'+slug.toUpperCase();
 if(window[v]){TILES=window[v];tl.redraw();return}
 $('cargando').hidden=false;const s=document.createElement('script');s.src='teselas/'+slug.toLowerCase()+'.js';
 s.onload=s.onerror=()=>{$('cargando').hidden=true;if(CU[cur].slug===slug){TILES=window[v]||{};tl.redraw()}};document.body.appendChild(s)};

let LY={},DQ={},AFM={};const hl=L.layerGroup().addTo(map),LINES=[];
const ll=p=>p.map(q=>[q[1],q[0]]);
const wf=()=>Math.max(.65,Math.min(1.25,.65+(map.getZoom()-11)*.12));
const restyle=()=>{const f=wf();LINES.forEach(it=>{it.line.setStyle({weight:it.w*f});it.cas.setStyle({weight:(it.w+3)*f})})};
map.on('zoomend',()=>{restyle();map.getContainer().classList.toggle('zlo',map.getZoom()<12)});

let vuelo=0;
function volar(dest,cb,bajar){
 const t=++vuelo,fin=()=>{if(t===vuelo&&cb)cb()};
 map.closePopup();
 let c,z;
 if(dest instanceof L.LatLngBounds){if(!dest.isValid())return;
  if(dest.getNorthEast().equals(dest.getSouthWest())){c=dest.getCenter();z=15}else{c=null;z=Math.min(16,map.getBoundsZoom(dest.pad(.15)));c=dest.getCenter()}}
 else{c=L.latLng(dest.c);z=dest.z;if(bajar){const p=map.project(c,z);c=map.unproject(p.add(bajar),z)}}
 if(map.getCenter().distanceTo(c)<3&&map.getZoom()===z){fin();return}
 map.once('moveend',fin);map.flyTo(c,z,{duration:.8});
}

const situ=d=>d.lay==='sc00'?'Finalizado':d.lay.startsWith('out')?'Sin IGP64':'Con IGP64';
const popDique=d=>{
 const af=vis().filter(r=>r.dks.includes(d.dq));
 let h='<div class="pp"><h3>'+esc(cod(d.dq))+'</h3><div class="sub">'+esc([d.sc,d.pq&&'Paquete '+d.pq,d.loc].filter(Boolean).join(' · '))+'</div><table>'+
 '<tr><td>Situación</td><td>'+situ(d)+'</td></tr>'+(d.est?'<tr><td>Estado</td><td>'+esc(d.est)+'</td></tr>':'')+(d.tipo?'<tr><td>Tipo</td><td>'+esc(d.tipo)+'</td></tr>':'')+
 '<tr><td>Distrito</td><td>'+esc(d.dist)+'</td></tr>'+(d.dt?'<tr><td>Longitud</td><td>'+nf(d.dt)+' m</td></tr>':'')+(d.pct!=null&&d.lay!=='sc00'?'<tr><td>Avance</td><td>'+nf(d.pct,1)+' %</td></tr>':'')+'</table>';
 h+=af.length?'<div class="afs"><b>'+af.length+(af.length>1?' afectaciones reportadas':' afectación reportada')+'</b>'+af.map(r=>'<button data-id="'+r.id+'">'+esc(fCorta(r.fecha))+' · '+esc(titulo(r))+'</button>').join('')+'</div>':'<div class="afs" style="color:var(--muted)">Sin afectaciones reportadas'+(fecha?' en esta fecha':'')+'.</div>';
 return h+'</div>'};

function construir(){
 Object.values(LY).forEach(g=>map.removeLayer(g));LY={};DQ={};LINES.length=0;hl.clearLayers();
 const C=CU[cur],mkG=id=>{const g=L.featureGroup();LY[id]=g;g.addTo(map);return g};
 const gcu=mkG('cuenca');C.cuenca.forEach(r=>{L.polyline(ll(r),{pane:'pCuenca',color:'#0b1230',weight:5,opacity:.35,interactive:false}).addTo(gcu);L.polyline(ll(r),{pane:'pCuenca',color:'#fff',weight:2,opacity:.95,interactive:false}).addTo(gcu)});
 const gd=mkG('dist'),gdl=mkG('distL');
 C.distritos.forEach(d=>{d.p.forEach(r=>L.polyline(ll(r),{pane:'pDist',color:'#FDE68A',weight:2,dashArray:'10 6',interactive:false}).addTo(gd));
  L.marker(d.c,{pane:'pLbl',interactive:false,icon:L.divIcon({className:'',html:'<span class="lbl d" style="position:absolute;transform:translate(-50%,-50%)">'+esc(d.n)+'</span>',iconSize:[0,0]})}).addTo(gdl)});
 C.capas.forEach(c=>mkG(c.id));
 const cmap=Object.fromEntries(C.capas.map(c=>[c.id,c]));
 C.diques.forEach(d=>{const c=cmap[d.lay];if(!c)return;DQ[d.dq]=d;d.lls=[];
  const pane=d.lay.startsWith('out')?'pOut':'pIn',w=c.white?2.6:c.w;
  d.p.forEach(p=>{const q=ll(p);d.lls.push(q);
   const cas=L.polyline(q,{pane,color:c.cas,weight:w+3,opacity:c.co,lineCap:'round',lineJoin:'round',interactive:false}).addTo(LY[c.id]);
   const line=L.polyline(q,{pane,color:c.color,weight:w,opacity:1,fill:d.boc,fillColor:c.color,fillOpacity:.9,lineCap:'round',lineJoin:'round',interactive:false}).addTo(LY[c.id]);
   const hit=L.polyline(q,{pane:'pHit',color:'#000',weight:20,opacity:.001}).addTo(LY[c.id]);
   hit.bindTooltip(esc(cod(d.dq)+(d.boc||d.lay==='sc00'?'':' · '+d.sc)),{sticky:true,direction:'top',className:'tt',offset:[0,-8]});
   hit.on('click',e=>{L.DomEvent.stop(e);L.popup({maxWidth:320}).setLatLng(e.latlng).setContent(popDique(d)).openOn(map)});
   LINES.push({line,cas,w})});
  d.bb=L.latLngBounds(d.lls.flat())});
 const gcp=mkG('cps');
 C.cps.forEach(p=>{const m=L.marker([p.y,p.x],{pane:'pCp',icon:L.divIcon({className:'',html:'<div class="cpm"></div>',iconSize:[12,12],iconAnchor:[6,6]})}).addTo(gcp);
  m.bindTooltip(esc(p.n),{permanent:true,direction:'right',offset:[6,0],className:'lbl cpl'});
  m.bindPopup('<div class="pp"><h3>'+esc(p.n)+'</h3>'+(p.pob?'<table><tr><td>Población</td><td>'+nf(p.pob)+' hab.</td></tr></table>':'')+'</div>');p.m=m});
 mkG('af');
 restyle();
 map.fitBounds(L.latLngBounds(C.diques.flatMap(d=>d.p.flat().map(q=>[q[1],q[0]]))).pad(.04),{animate:false});
 map.getContainer().classList.toggle('zlo',map.getZoom()<12);
 cargarTeselas(C.slug);
}

const mini=r=>{const f=r.fotos[0];
 return '<div class="mini">'+(f?'<img src="'+f.t+'" alt="">':'<div class="nofoto">Sin foto</div>')+'<div class="bd"><h3>'+esc(titulo(r))+'</h3><div class="cuando">'+esc(fLarga(r.fecha))+'</div>'+
 '<div class="meta">'+esc([r.sector,r.sc,r.pq&&'PQ '+r.pq].filter(Boolean).join(' · '))+'</div>'+(r.desc?'<div class="meta" style="color:var(--muted)">'+esc(r.desc)+'</div>':'')+
 '<button class="ver" data-det>Ver más'+I.flecha+'</button></div></div>'};
function pintarAf(){
 const g=LY.af;g.clearLayers();AFM={};const grp={};
 vis().filter(r=>r.x!=null&&!ocultos.has(r.id)).forEach(r=>{const k=r.x.toFixed(4)+','+r.y.toFixed(4);(grp[k]=grp[k]||[]).push(r)});
 Object.values(grp).forEach(a=>a.forEach((r,i)=>{
  const n=a.length,ang=n>1?(i/n)*2*Math.PI-Math.PI/2:0,R=n>1?Math.min(22,10+n*3):0,dx=Math.round(Math.cos(ang)*R),dy=Math.round(Math.sin(ang)*R);
  const m=L.marker([r.y,r.x],{pane:'pAf',riseOnHover:true,title:titulo(r),icon:L.divIcon({className:'',html:'<div class="pinw'+(r.id===sel?' sel':'')+'">'+pinSvg(PIN)+'</div>',iconSize:[28,36],iconAnchor:[14-dx,36-dy],popupAnchor:[dx,-34+dy]})}).addTo(g);
  m.bindTooltip('<b>'+esc(titulo(r))+'</b><br>'+esc(fCorta(r.fecha)),{direction:'top',offset:[dx,-38+dy],className:'tt'});
  m.on('click',()=>seleccionar(r.id,true));AFM[r.id]={m,off:[dx,-34+dy]}}));
}

function detalle(){
 const lista=vis(),i=lista.findIndex(x=>x.id===sel),r=lista[i],b=$('detBody');
 $('dPos').textContent=lista.length?(i>=0?(i+1)+' de '+lista.length:lista.length+(lista.length>1?' afectaciones':' afectación')):'—';
 $('dPrev').disabled=!lista.length||i===0;$('dNext').disabled=!lista.length||i===lista.length-1;
 if(!r){if(detOn)panelDet(false);b.innerHTML=lista.length?'<div class="vacio"><b>Detalle de la afectación</b>Elige una afectación en el mapa o en la lista de capas, o recórrelas con las flechas.<br><button id="dEmpezar">Ver la primera</button></div>':
  '<div class="vacio"><b>Sin afectaciones</b>'+(rsC().length?'No hay reportes en esta fecha.':'Aún no hay reportes de '+esc(cur)+'.')+'</div>';
  const e=$('dEmpezar');if(e)e.onclick=()=>seleccionar(lista[0].id,true);return}
 const f=r.fotos[fotoI]||r.fotos[0];
 const fila=(t,v)=>'<tr><th>'+t+'</th><td>'+(v||'<span class="nd0">Por confirmar</span>')+'</td></tr>';
 const ub=r.ub==='exacta'?'<div class="ubic"><b>Ubicación exacta</b></div>':r.ub==='referencial'?'<div class="ubic"><b>Ubicación referencial</b></div>':'<div class="ubic pend"><b>Ubicación por confirmar</b></div>';
 b.innerHTML='<div class="dv">'+(f?'<button class="ph" data-lb aria-label="Ampliar foto"><img src="'+f.f+'" alt="Foto: '+esc(titulo(r))+'"><span>'+I.zoom+'Ampliar</span></button>'+
  (r.fotos.length>1?'<div class="minis">'+r.fotos.map((x,j)=>'<button data-fi="'+j+'" class="'+(j===fotoI?'on':'')+'"><img src="'+x.t+'" alt=""></button>').join('')+'</div>':''):'<div class="nofoto">Sin foto</div>')+
 '<div class="bd"><h2>'+esc(titulo(r))+'</h2><div class="cuando">'+esc(fLarga(r.fecha))+'</div>'+
 '<div class="tags"><span class="tag">'+esc(r.tipo||'Tipo sin clasificar')+'</span></div>'+
 (r.desc?'<p class="desc">'+esc(r.desc)+'</p>':'')+
 '<h4>Clasificación</h4><table>'+fila('Distrito',esc(r.distrito))+fila('Sector / localidad',esc(r.sector))+fila('Subcontrato',esc(r.sc))+fila('Paquete',esc(r.pq))+
 fila('Estructura',r.dks.length?r.dks.map(d=>'<button data-dq="'+esc(d)+'">'+esc(cod(d))+'</button>').join(' / '):esc(r.est))+
 fila('Zona de afectación',esc(r.zona))+fila('Tipo de afectación',esc(r.tipo))+fila('Fecha del reporte',fCorta(r.fecha))+
 (r.ref?fila('Referencia de ubicación',esc(r.ref)):'')+'</table>'+
 ub+'</div></div>';
 b.scrollTop=0;
 b.querySelectorAll('[data-lb]').forEach(x=>x.onclick=abrirLb);
 b.querySelectorAll('[data-fi]').forEach(x=>x.onclick=()=>{fotoI=+x.dataset.fi;detalle()});
 b.querySelectorAll('[data-dq]').forEach(x=>x.onclick=()=>irDique(DQ[x.dataset.dq]));
}
$('dPrev').onclick=()=>{const l=vis(),i=l.findIndex(x=>x.id===sel);if(i>0)seleccionar(l[i-1].id,true)};
$('dNext').onclick=()=>{const l=vis(),i=l.findIndex(x=>x.id===sel);if(i<l.length-1)seleccionar(l[i+1].id,true)};
function panelDet(on){detOn=on;map.closePopup();$('app').classList.toggle('sin-det',!on);
 setTimeout(()=>{map.invalidateSize({pan:false});const r=REP.find(x=>x.id===sel);if(r&&r.x!=null&&r.cuenca===cur)ubicar(r)},330)}
$('dOcultar').onclick=()=>panelDet(false);

const POP=L.popup({className:'af',maxWidth:300,minWidth:0,autoPan:false});
function ubicar(r){
 if(r.x==null){vuelo++;map.closePopup();if(!detOn)panelDet(true);return}
 if(ocultos.has(r.id)){ocultos.delete(r.id);pintarAf();arbol()}
 if(!map.hasLayer(LY.af))LY.af.addTo(map);
 const a0=AFM[r.id],z=Math.max(map.getZoom(),15),h=map.getSize().y,o=a0?a0.off:[0,-34],bajar=L.point(o[0],o[1]+34-(detOn?0:Math.max(0,Math.min(h/2-30,370-h/2))));
 volar({c:[r.y,r.x],z},()=>{const a=AFM[r.id];if(detOn||sel!==r.id||!a)return;
  POP.options.offset=L.point(a.off);POP.setLatLng(a.m.getLatLng()).setContent(mini(r)).openOn(map)},bajar);
}
function seleccionar(id,mover){
 const r=REP.find(x=>x.id===id);if(!r)return;
 if(r.cuenca!==cur){cur=r.cuenca;construir()}
 if(r.fecha!==fecha)fecha=r.fecha||'';
 sel=id;fotoI=0;hl.clearLayers();refrescar();hash();
 if(mover)ubicar(r);
}
map.on('popupopen',e=>{const el=e.popup.getElement();
 el.querySelectorAll('button[data-id]').forEach(b=>b.onclick=()=>seleccionar(b.dataset.id,true));
 el.querySelectorAll('[data-det]').forEach(b=>b.onclick=()=>panelDet(true))});

function irDique(d){if(!d)return;if(LY[d.lay]&&!map.hasLayer(LY[d.lay]))LY[d.lay].addTo(map),arbol();
 hl.clearLayers();d.lls.forEach(q=>L.polyline(q,{pane:'pHl',color:'#FDE047',weight:12,opacity:.55,lineCap:'round',interactive:false}).addTo(hl));
 volar(d.bb,()=>L.popup({maxWidth:320}).setLatLng(d.bb.getCenter()).setContent(popDique(d)).openOn(map))}

let gruposAf={};
function arbol(){
 const C=CU[cur],fs=vis(),cnt={};fs.forEach(r=>r.dks.forEach(d=>cnt[d]=(cnt[d]||0)+1));
 const on=id=>LY[id]&&map.hasLayer(LY[id]);
 const nodo=o=>{let st='';const ids=o.ids||[];
  if(o.af){const a=o.af.filter(r=>r.x!=null),v=a.filter(r=>!ocultos.has(r.id));st=!a.length?'na':v.length===0?'off':v.length<a.length?'parc':''}
  else if(ids.length){const k=ids.filter(on);st=k.length===0?'off':k.length<ids.length?'parc':''}
  const eye=o.af?(st==='na'?'<span></span>':'<button class="ojo '+st+'" data-afk="'+esc(o.key)+'" aria-label="Mostrar u ocultar">'+(st==='off'?I.eyeOff:I.eye)+'</button>'):ids.length?'<button class="ojo '+st+'" data-ids="'+ids.join(',')+'" aria-label="Mostrar u ocultar">'+(st==='off'?I.eyeOff:I.eye)+'</button>':'<span></span>';
  return '<div class="nd'+(o.cls||'')+(o.kids!=null&&!abiertos[o.key]?' cerr':'')+'" style="--ind:'+(o.ind||0)+'px">'+
  (o.kids!=null?'<button class="ch" data-k="'+esc(o.key)+'" aria-label="Expandir o contraer">'+I.chev+'</button>':'<span></span>')+eye+
  (o.sw||'<span></span>')+'<span class="t"'+(o.go?' data-go="'+esc(o.go)+'"':'')+(o.ir?' data-ir="'+esc(o.ir)+'"':'')+(o.tip?' title="'+esc(o.tip)+'"':'')+'>'+o.t+(o.em?'<em>'+o.em+'</em>':'')+'</span>'+
  (o.v!=null&&o.v!==''?'<span class="v'+(o.vc||'')+'">'+o.v+'</span>':'<span></span>')+'</div>'+
  (o.kids!=null?'<div class="kids'+(abiertos[o.key]?'':' hide')+'">'+o.kids+'</div>':'')};
 const fa=AGR.find(a=>a[0]===agr)||AGR[0],gr={};fs.forEach(r=>fa[2](r).forEach(v=>(gr[v]=gr[v]||[]).push(r)));gruposAf=gr;
 const ult=v=>v==='Por confirmar'||v==='Sin clasificar'||v==='Sin estructura';
 const gks=Object.keys(gr).sort((a,b)=>ult(a)-ult(b)||a.localeCompare(b,'es',{numeric:true}));
 const conPunto=a=>a.some(r=>r.x!=null);
 let kAf='<div class="agr">Agrupar por<select id="agr">'+AGR.map(a=>'<option value="'+a[0]+'"'+(a[0]===agr?' selected':'')+'>'+a[1]+'</option>').join('')+'</select></div>';
 kAf+=fs.length?gks.map(k=>nodo({cls:' g1',ind:12,key:'ag:'+k,af:gr[k],t:esc(k),go:conPunto(gr[k])?'ag:'+k:'',v:gr[k].length,vc:' q',kids:gr[k].map(r=>nodo({ind:30,cls:r.id===sel?' sel':'',sw:'<span class="swp">'+pinMini(r.x!=null?PIN:'#A7B0BF')+'</span>',t:esc(titulo(r)),em:esc(fCorta(r.fecha)+(r.ub==='pendiente'?' · Ubicación por confirmar':r.sector?' · '+r.sector:'')),ir:'r:'+r.id})).join('')})).join(''):
  '<div class="nd" style="--ind:12px"><span></span><span></span><span></span><span class="t" style="color:var(--muted)">'+(rsC().length?'Sin reportes en esta fecha.':'Sin afectaciones reportadas en '+esc(cur)+'.')+'</span><span></span></div>';
 let h=nodo({cls:' g0',key:'af',t:'Afectaciones',ids:['af'],go:conPunto(fs)?'af':'',sw:'<span class="swp">'+pinMini(PIN)+'</span>',v:fs.length,kids:kAf});
 h+=nodo({cls:' g0',key:'Límites',t:'Límites',ids:['cuenca','dist','distL'],go:'l:cuenca',kids:
  nodo({ind:16,t:'Límite de cuenca',ids:['cuenca'],go:'l:cuenca',sw:'<span class="sw lc"></span>'})+nodo({ind:16,t:'Límite distrital',em:'INEI',ids:['dist'],go:'l:dist',sw:'<span class="sw d"></span>'})+nodo({ind:16,t:'Distritos',ids:['distL'],go:'l:distL',sw:'<span class="sw lbl">ABC</span>'})});
 const num=s=>/^\d+$/.test(s)?[0,+s]:[1,s];
 const sub=C.capas.map(c=>{const ds=C.diques.filter(d=>d.lay===c.id).sort((a,b)=>{const x=num(a.dq),y=num(b.dq);return x[0]-y[0]||(x[0]?String(x[1]).localeCompare(y[1]):x[1]-y[1])});
  const set=new Set(ds.map(d=>d.dq)),tot=fs.filter(r=>r.dks.some(x=>set.has(x))).length;
  const kids=ds.map(d=>nodo({ind:30,t:esc(cod(d.dq)),em:esc(d.boc?d.sc+' · PQ '+d.pq:d.loc),ir:'d:'+d.dq,v:cnt[d.dq]||'',sw:'<span class="sw" style="width:16px;border-top-width:3px;border-top-color:'+(c.white?'#fff':c.color)+(c.white?';box-shadow:0 0 0 1px #5B6B7E':'')+'"></span>'})).join('');
  return nodo({ind:12,key:'c:'+c.id,t:esc(c.label),em:esc(c.sub),ids:[c.id],go:'l:'+c.id,v:tot||'',sw:'<span class="sw'+(c.white?' w':'')+'" style="border-top-color:'+c.color+'"></span>',kids})}).join('');
 h+=nodo({cls:' g0',key:'Subcontratos',t:'Subcontratos',ids:C.capas.map(c=>c.id),go:'l:'+C.capas.map(c=>c.id).join(','),kids:sub});
 h+=nodo({cls:' g0',key:'CP',t:'Centros poblados',ids:['cps'],go:'l:cps',sw:'<span class="sw cp"></span>',kids:C.cps.map((p,i)=>[p,i]).sort((a,b)=>a[0].n.localeCompare(b[0].n)).map(([p,i])=>nodo({ind:16,t:esc(p.n),em:p.pob?nf(p.pob)+' hab.':'',ir:'p:'+i})).join('')});
 $('tree').innerHTML=h;
 $('agr').onchange=e=>{agr=e.target.value;arbol()};
}
$('tree').addEventListener('click',e=>{
 const ch=e.target.closest('.ch');if(ch){abiertos[ch.dataset.k]=!abiertos[ch.dataset.k];arbol();return}
 const oa=e.target.closest('[data-afk]');if(oa){const k=oa.dataset.afk,rs=(gruposAf[k.slice(3)]||[]).filter(r=>r.x!=null),todos=rs.every(r=>ocultos.has(r.id));rs.forEach(r=>todos?ocultos.delete(r.id):ocultos.add(r.id));pintarAf();arbol();return}
 const oj=e.target.closest('[data-ids]');if(oj){const ids=oj.dataset.ids.split(','),o=ids.some(i=>map.hasLayer(LY[i]));ids.forEach(i=>o?map.removeLayer(LY[i]):LY[i].addTo(map));arbol();return}
 const t=e.target.closest('[data-ir]');if(t){const k=t.dataset.ir.slice(0,1),v=t.dataset.ir.slice(2);
  if(k==='r')seleccionar(v,true);else if(k==='d')irDique(DQ[v]);else{const p=CU[cur].cps[+v];if(!map.hasLayer(LY.cps))LY.cps.addTo(map),arbol();volar({c:[p.y,p.x],z:15},()=>p.m.openPopup())}return}
 const go=e.target.closest('[data-go]');if(go&&go.dataset.go){const g=go.dataset.go,b=L.latLngBounds([]);
  if(g==='af'||g.startsWith('ag:')){(g==='af'?vis():gruposAf[g.slice(3)]||[]).forEach(r=>{if(r.x!=null)b.extend([r.y,r.x])});if(!map.hasLayer(LY.af))LY.af.addTo(map)}
  else g.slice(2).split(',').forEach(id=>{const G=LY[id];if(!G)return;if(!map.hasLayer(G))G.addTo(map);const bb=G.getBounds();if(bb.isValid())b.extend(bb)});
  volar(b);arbol()}
});

function cabecera(){
 const rs=rsC(),ult=rs.map(r=>r.fecha).filter(Boolean).sort().pop()||B.generado;
 $('titulo').textContent='Mapa de afectaciones por el FEN';
 $('corte').textContent='Corte de información: '+fCorta(ult);
 document.title='Mapa de afectaciones por el FEN · '+cur;
 $('cuencas').innerHTML=NOMS.map(n=>'<button role="tab" aria-selected="'+(n===cur)+'" data-c="'+esc(n)+'">'+esc(n.toUpperCase())+'<span class="n">'+REP.filter(r=>r.cuenca===n).length+'</span></button>').join('');
 const ks=fechasC(),ant=fAnterior(ks),sig=fSiguiente(ks),nv=vis().length;
 $('fTxt').textContent=fecha?fCorta(fecha):'Sin reportes';
 $('fAnt').disabled=!ant;$('fSig').disabled=!sig;$('fTodas').disabled=!ks.length||fecha===ks[ks.length-1];$('fCal').disabled=!ks.length;$('fIn').value=fecha;
 $('fNota').textContent=!rs.length?'Sin reportes todavía.':fecha?(nv?nv+(nv>1?' afectaciones':' afectación'):'Sin reportes')+' · '+fLarga(fecha):rs.length+(rs.length>1?' afectaciones':' afectación')+' en '+ks.length+(ks.length>1?' fechas':' fecha');
 const v=vis(),est=new Set();v.forEach(r=>r.dks.forEach(d=>est.add(d)));
 $('resumen').innerHTML='<div><b>'+v.length+'</b><span>'+(v.length===1?'afectación':'afectaciones')+'</span></div><div><b>'+est.size+'</b><span>estructuras afectadas</span></div><div><b>'+v.filter(r=>r.ub==='pendiente').length+'</b><span>ubicación por confirmar</span></div>';
}
$('cuencas').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(!b||b.dataset.c===cur)return;cur=b.dataset.c;fecha=ultima();sel=null;ocultos.clear();vuelo++;map.closePopup();construir();refrescar();hash()});
function fechasC(){return [...new Set(rsC().map(r=>r.fecha).filter(Boolean))].sort()}
function ultima(){const k=fechasC();return k.length?k[k.length-1]:''}
function fAnterior(ks){return fecha?ks.filter(k=>k<fecha).pop():undefined}
function fSiguiente(ks){return fecha?ks.find(k=>k>fecha):undefined}
function ponerFecha(f){fecha=f||ultima();sel=null;hl.clearLayers();map.closePopup();refrescar();
 const b=L.latLngBounds(vis().filter(r=>r.x!=null).map(r=>[r.y,r.x]));if(b.isValid())volar(b);hash()}
$('fAnt').onclick=()=>{const f=fAnterior(fechasC());if(f)ponerFecha(f)};
$('fSig').onclick=()=>{const f=fSiguiente(fechasC());if(f)ponerFecha(f)};
$('fTodas').onclick=()=>ponerFecha(ultima());
const calApagar=()=>$('fCal').classList.remove('on');
const calendario=()=>{const i=$('fIn');i.value=fecha;$('fCal').classList.add('on');try{i.showPicker()}catch(e){i.focus();i.click()}setTimeout(()=>{document.addEventListener('pointerdown',calApagar,{once:true,capture:true})},0)};
['change','blur','cancel'].forEach(ev=>$('fIn').addEventListener(ev,calApagar));addEventListener('focus',calApagar);
$('fCal').onclick=calendario;$('fTxt').onclick=calendario;
$('fIn').addEventListener('change',e=>{if(e.target.value!==fecha)ponerFecha(e.target.value)});

function refrescar(){cabecera();pintarAf();arbol();detalle()}
function hash(){const h='#'+CU[cur].slug.toLowerCase()+(sel?'/'+sel.split('-').slice(1).join('-'):'');if(location.hash!==h)history.replaceState(null,'',h)}

let lbArr=[];
function abrirLb(){const r=REP.find(x=>x.id===sel);if(!r||!r.fotos.length)return;lbArr=r.fotos;$('lb').hidden=false;lbPint()}
function lbPint(){const r=REP.find(x=>x.id===sel);$('lbImg').src=lbArr[fotoI].f;$('lbCap').textContent=titulo(r)+' · '+fCorta(r.fecha)+(lbArr.length>1?' · Foto '+(fotoI+1)+' de '+lbArr.length:'');$('lbPrev').hidden=$('lbNext').hidden=lbArr.length<2}
const lbMov=d=>{fotoI=(fotoI+d+lbArr.length)%lbArr.length;lbPint();detalle()};
$('lbClose').onclick=()=>$('lb').hidden=true;$('lb').onclick=e=>{if(e.target.id==='lb')$('lb').hidden=true};
$('lbPrev').onclick=()=>lbMov(-1);$('lbNext').onclick=()=>lbMov(1);
document.addEventListener('keydown',e=>{if($('lb').hidden)return;if(e.key==='Escape')$('lb').hidden=true;if(e.key==='ArrowLeft')lbMov(-1);if(e.key==='ArrowRight')lbMov(1)});

const h=location.hash.slice(1).split('/'),hc=NOMS.find(n=>CU[n].slug.toLowerCase()===h[0]);if(hc)cur=hc;fecha=ultima();
construir();refrescar();
if(h[1]){const id=CU[cur].slug+'-'+h[1];if(REP.some(r=>r.id===id))setTimeout(()=>seleccionar(id,true),300)}
addEventListener('resize',()=>map.invalidateSize());
})();
