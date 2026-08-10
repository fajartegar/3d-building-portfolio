const projects = [
  {name:'Equinox Tower',city:'Jakarta, Indonesia',type:'commercial',label:'Commercial',year:'2026',height:'218 m',floors:'48',format:'GLB 2.0',size:'1.8 MB',description:'Facade office tower dengan texture atlas dan tiga tingkat LOD untuk performa stabil pada web map.',color:'#bfc9c5',building:'#32433b',coordinates:[106.8272,-6.1754]},
  {name:'Marina Spire',city:'Singapore',type:'landmark',label:'Landmark',year:'2025',height:'286 m',floors:'62',format:'glTF',size:'2.1 MB',description:'Model landmark bergeometri efisien dengan material PBR dan pencahayaan yang disiapkan untuk Mapbox.',color:'#d9d3c3',building:'#7b8b84',coordinates:[103.8545,1.2868]},
  {name:'Nusa Residences',city:'Bali, Indonesia',type:'residential',label:'Residential',year:'2026',height:'74 m',floors:'18',format:'GLB 2.0',size:'1.2 MB',description:'Kompleks residensial tropis dengan footprint georeferenced dan detail balkon yang dioptimalkan.',color:'#cbd8ca',building:'#596f62',coordinates:[115.1889,-8.4095]},
  {name:'Vertex One',city:'Dubai, UAE',type:'commercial',label:'Commercial',year:'2025',height:'310 m',floors:'71',format:'GLB 2.0',size:'2.4 MB',description:'Skyscraper mixed-use dengan siluet kompleks, compressed mesh, dan real-world scale.',color:'#d9c9b5',building:'#815f49',coordinates:[55.2708,25.2048]},
  {name:'Cendana House',city:'Bandung, Indonesia',type:'residential',label:'Residential',year:'2025',height:'52 m',floors:'14',format:'GLB 2.0',size:'980 KB',description:'Residential mid-rise ringan untuk visualisasi kawasan perkotaan pada perangkat desktop dan mobile.',color:'#c9d5d9',building:'#46626a',coordinates:[107.6191,-6.9175]},
  {name:'The Meridian',city:'Kuala Lumpur, Malaysia',type:'landmark',label:'Landmark',year:'2024',height:'265 m',floors:'58',format:'glTF',size:'1.9 MB',description:'Digital twin landmark dengan metadata bangunan dan posisi geografis yang telah divalidasi.',color:'#d8d1da',building:'#60566a',coordinates:[101.6869,3.139]}
];

const grid = document.querySelector('#projectGrid');
function renderProjects(filter='all'){
  grid.innerHTML = projects.filter(p=>filter==='all'||p.type===filter).map((p,i)=>`
    <article class="project-card" data-index="${projects.indexOf(p)}">
      <div class="project-image" style="--card-bg:${p.color};--building:${p.building}"><span class="project-tag">${p.label}</span></div>
      <div class="project-meta"><div><h3>${p.name}</h3><p>${p.city}</p></div><b>${p.year} ↗</b></div>
    </article>`).join('');
}
renderProjects();

document.querySelectorAll('.filters button').forEach(button=>button.addEventListener('click',()=>{
  document.querySelector('.filters .active').classList.remove('active');button.classList.add('active');renderProjects(button.dataset.filter);
}));

const dialog=document.querySelector('#tokenDialog');
document.querySelector('#tokenButton').addEventListener('click',()=>dialog.showModal());
document.querySelector('#openMapButton').addEventListener('click',()=>{document.querySelector('#mapSection').scrollIntoView();if(!localStorage.getItem('buildora-mapbox-token'))setTimeout(()=>dialog.showModal(),500)});
document.querySelector('.dialog-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
document.querySelector('#tokenForm').addEventListener('submit',e=>{e.preventDefault();const token=document.querySelector('#mapToken').value.trim();localStorage.setItem('buildora-mapbox-token',token);dialog.close();initMap(token)});

let map;
function initMap(token){
  if(!token||map)return;
  mapboxgl.accessToken=token;
  document.querySelector('.map-placeholder')?.remove();
  map=new mapboxgl.Map({container:'map',style:'mapbox://styles/mapbox/standard',center:[106.8272,-6.1754],zoom:14.5,pitch:62,bearing:-22,antialias:true});
  map.addControl(new mapboxgl.NavigationControl({visualizePitch:true}),'bottom-right');
  map.on('style.load',()=>{
    try{map.setConfigProperty('basemap','lightPreset','dusk');map.setConfigProperty('basemap','show3dObjects',true)}catch(e){}
    projects.forEach(project=>{
      const el=document.createElement('button');el.title=project.name;el.style.cssText='width:18px;height:18px;border:4px solid #17231e;border-radius:50%;background:#d9ff43;box-shadow:0 2px 9px #0006;cursor:pointer';
      new mapboxgl.Marker({element:el}).setLngLat(project.coordinates).setPopup(new mapboxgl.Popup({offset:18}).setHTML(`<strong>${project.name}</strong><br>${project.city}<br><small>${project.label} · ${project.year}</small>`)).addTo(map);
    });
  });
  map.on('error',e=>{if(e?.error?.status===401){localStorage.removeItem('buildora-mapbox-token');alert('Token Mapbox tidak valid. Silakan masukkan token public yang benar.')}});
}

const projectDialog=document.querySelector('#projectDialog');
let selectedProject;
grid.addEventListener('click',e=>{
  const card=e.target.closest('.project-card');if(!card)return;
  selectedProject=projects[card.dataset.index];
  document.querySelector('#detailName').textContent=selectedProject.name;
  document.querySelector('#detailLocation').textContent=`${selectedProject.city} · ${selectedProject.year}`;
  document.querySelector('#detailHeight').textContent=selectedProject.height;
  document.querySelector('#detailFloors').textContent=selectedProject.floors;
  document.querySelector('#detailFormat').textContent=selectedProject.format;
  document.querySelector('#detailSize').textContent=selectedProject.size;
  document.querySelector('#detailDescription').textContent=selectedProject.description;
  document.querySelector('#dialogModel').style.background=selectedProject.color;
  document.querySelector('.mini-building').style.background=`linear-gradient(90deg,${selectedProject.building} 72%,#1c2923 72%)`;
  projectDialog.showModal();
});
document.querySelector('.project-close').addEventListener('click',()=>projectDialog.close());
document.querySelector('#viewOnMap').addEventListener('click',()=>{
  projectDialog.close();document.querySelector('#mapSection').scrollIntoView();
  if(map)map.flyTo({center:selectedProject.coordinates,zoom:16,pitch:65,bearing:-20,duration:1800});else setTimeout(()=>dialog.showModal(),500);
});
const savedToken=window.BUILDORA_CONFIG?.mapboxToken||localStorage.getItem('buildora-mapbox-token');if(savedToken)initMap(savedToken);
