const buildings=[
  {name:'Equinox Tower',city:'Jakarta, Indonesia',height:'218 m',floors:'48',format:'Custom',color:'#4f6c61',coordinates:[106.8272,-6.1754]},
  {name:'Marina Spire',city:'Singapore',height:'286 m',floors:'62',format:'glTF',color:'#748b83',coordinates:[103.8545,1.2868]},
  {name:'Nusa Residences',city:'Bali, Indonesia',height:'74 m',floors:'18',format:'GLB',color:'#63806d',coordinates:[115.1889,-8.4095]},
  {name:'Vertex One',city:'Dubai, UAE',height:'310 m',floors:'71',format:'GLB',color:'#8a674e',coordinates:[55.2708,25.2048]},
  {name:'Cendana House',city:'Bandung, Indonesia',height:'52 m',floors:'14',format:'GLB',color:'#4c727c',coordinates:[107.6191,-6.9175]},
  {name:'The Meridian',city:'Kuala Lumpur, Malaysia',height:'265 m',floors:'58',format:'glTF',color:'#6b6078',coordinates:[101.6869,3.139]}
];

const choices=document.querySelector('#buildingChoices');
choices.innerHTML=buildings.map((building,index)=>`<button class="building-choice ${index===0?'active':''}" data-index="${index}" style="--model-color:${building.color}"><span class="model-swatch"></span><span><strong>${building.name}</strong><small>${building.city}</small></span><i></i></button>`).join('');

const tokenDialog=document.querySelector('#tokenDialog');
const selectionCard=document.querySelector('#selectionCard');
let map;
const markers=[];
let is3d=true;
let measuring=false;
let measurePoints=[];

function measureGeoJSON(){const features=[];if(measurePoints.length>=2)features.push({type:'Feature',geometry:{type:'LineString',coordinates:measurePoints},properties:{}});if(measurePoints.length)features.push({type:'Feature',geometry:{type:'MultiPoint',coordinates:measurePoints},properties:{}});return {type:'FeatureCollection',features}}
function ensureMeasureLayers(){
  if(!map||map.getSource('measure-source'))return;
  map.addSource('measure-source',{type:'geojson',data:measureGeoJSON()});
  map.addLayer({id:'measure-line',type:'line',source:'measure-source',paint:{'line-color':'#4264fb','line-width':4,'line-dasharray':[2,1]}});
  map.addLayer({id:'measure-points',type:'circle',source:'measure-source',paint:{'circle-radius':5,'circle-color':'#d9ff43','circle-stroke-color':'#0c252c','circle-stroke-width':2}});
}
function measuredDistance(){
  let total=0;
  for(let i=1;i<measurePoints.length;i++){
    const [lng1,lat1]=measurePoints[i-1].map(value=>value*Math.PI/180);const [lng2,lat2]=measurePoints[i].map(value=>value*Math.PI/180);
    const dLat=lat2-lat1,dLng=lng2-lng1;const a=Math.sin(dLat/2)**2+Math.cos(lat1)*Math.cos(lat2)*Math.sin(dLng/2)**2;total+=6371000*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));
  }
  return total<1000?`${total.toFixed(1)} m`:`${(total/1000).toFixed(2)} km`;
}
function resetMeasure(){measurePoints=[];map?.getSource('measure-source')?.setData(measureGeoJSON());document.querySelector('#measureReadout').textContent='Klik peta untuk mulai mengukur · Esc untuk reset'}

function enableMiddleMouseRotate(){
  const canvas=map.getCanvas();
  let rotating=false;
  let previousX=0;
  let previousY=0;
  const stopRotation=()=>{rotating=false;canvas.classList.remove('middle-rotating')};
  canvas.addEventListener('mousedown',event=>{
    if(event.button!==1)return;
    event.preventDefault();
    rotating=true;previousX=event.clientX;previousY=event.clientY;
    canvas.classList.add('middle-rotating');
  });
  window.addEventListener('mousemove',event=>{
    if(!rotating)return;
    event.preventDefault();
    const deltaX=event.clientX-previousX;
    const deltaY=event.clientY-previousY;
    previousX=event.clientX;previousY=event.clientY;
    map.setBearing(map.getBearing()+deltaX*.35);
    map.setPitch(Math.max(0,Math.min(85,map.getPitch()-deltaY*.25)));
  },{passive:false});
  window.addEventListener('mouseup',event=>{if(event.button===1)stopRotation()});
  window.addEventListener('blur',stopRotation);
  canvas.addEventListener('auxclick',event=>{if(event.button===1)event.preventDefault()});
}

function createTowerModel(){
  const tower=new THREE.Group();
  const facade=new THREE.MeshStandardMaterial({color:0x294d59,metalness:.35,roughness:.38});
  const glass=new THREE.MeshStandardMaterial({color:0x7bc6d8,metalness:.55,roughness:.2});
  const accent=new THREE.MeshStandardMaterial({color:0xd9ff43,emissive:0x344400,roughness:.45});
  const podium=new THREE.Mesh(new THREE.BoxGeometry(58,22,42),facade);podium.position.y=11;tower.add(podium);
  const shaft=new THREE.Mesh(new THREE.BoxGeometry(38,168,30),glass);shaft.position.y=106;tower.add(shaft);
  const crown=new THREE.Mesh(new THREE.BoxGeometry(30,28,24),facade);crown.position.y=204;tower.add(crown);
  const spire=new THREE.Mesh(new THREE.CylinderGeometry(1.2,3,32,8),accent);spire.position.y=234;tower.add(spire);
  for(let floor=0;floor<16;floor++){
    const band=new THREE.Mesh(new THREE.BoxGeometry(39,.65,31),accent);band.position.y=29+floor*10.2;tower.add(band);
  }
  const base=new THREE.Mesh(new THREE.CylinderGeometry(43,43,1.5,40),new THREE.MeshStandardMaterial({color:0x34413c,roughness:1}));base.position.y=.75;tower.add(base);
  return tower;
}

function addPortfolioTower(){
  if(!window.THREE||map.getLayer('portfolio-skyscraper'))return;
  const origin=buildings[0].coordinates;
  const altitude=0;
  const rotation=[Math.PI/2,0,0];
  const mercator=mapboxgl.MercatorCoordinate.fromLngLat(origin,altitude);
  const scale=mercator.meterInMercatorCoordinateUnits();
  const transform={translateX:mercator.x,translateY:mercator.y,translateZ:mercator.z,rotateX:rotation[0],rotateY:rotation[1],rotateZ:rotation[2],scale};

  const customLayer={
    id:'portfolio-skyscraper',type:'custom',renderingMode:'3d',slot:'middle',
    onAdd(currentMap,gl){
      this.camera=new THREE.Camera();
      this.scene=new THREE.Scene();
      const sun=new THREE.DirectionalLight(0xffffff,1.35);sun.position.set(80,120,160);this.scene.add(sun);
      this.scene.add(new THREE.AmbientLight(0xbcd4ff,.8));
      const tower=createTowerModel();
      tower.rotation.y=-.3;this.tower=tower;this.scene.add(tower);
      this.renderer=new THREE.WebGLRenderer({canvas:currentMap.getCanvas(),context:gl,antialias:true});
      this.renderer.autoClear=false;
    },
    render(gl,matrix){
      const rotationX=new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(1,0,0),transform.rotateX);
      const rotationY=new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(0,1,0),transform.rotateY);
      const rotationZ=new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(0,0,1),transform.rotateZ);
      const projection=new THREE.Matrix4().fromArray(matrix);
      const model=new THREE.Matrix4().makeTranslation(transform.translateX,transform.translateY,transform.translateZ).scale(new THREE.Vector3(transform.scale,-transform.scale,transform.scale)).multiply(rotationX).multiply(rotationY).multiply(rotationZ);
      this.camera.projectionMatrix=projection.multiply(model);
      this.renderer.resetState();this.renderer.render(this.scene,this.camera);map.triggerRepaint();
    }
  };
  map.addLayer(customLayer);
}

function showBuilding(index){
  const building=buildings[index];
  document.querySelectorAll('.building-choice').forEach((button,i)=>button.classList.toggle('active',i===index));
  document.querySelector('#selectedName').textContent=building.name;
  document.querySelector('#selectedLocation').textContent=building.city;
  document.querySelector('#selectedHeight').textContent=building.height;
  document.querySelector('#selectedFloors').textContent=building.floors;
  document.querySelector('#selectedFormat').textContent=building.format;
  selectionCard.classList.add('visible');
  markers.forEach((marker,i)=>marker.getElement().classList.toggle('selected',i===index));
  if(map) map.flyTo({center:building.coordinates,zoom:16.3,pitch:is3d?65:0,bearing:is3d?-24:0,duration:1700,essential:true});
  else tokenDialog.showModal();
}

choices.addEventListener('click',event=>{const button=event.target.closest('.building-choice');if(button)showBuilding(Number(button.dataset.index))});
document.querySelector('#closeCard').addEventListener('click',()=>selectionCard.classList.remove('visible'));
document.querySelector('#menuButton').addEventListener('click',()=>document.querySelector('#sidebar').classList.toggle('open'));
document.querySelector('#closeSidebar').addEventListener('click',()=>document.querySelector('#sidebar').classList.remove('open'));
document.querySelectorAll('.visibility').forEach(button=>button.addEventListener('click',event=>{event.stopPropagation();button.classList.toggle('active')}));

function initMap(token){
  if(!token||map)return;
  mapboxgl.accessToken=token;
  document.querySelector('#mapLoading')?.remove();
  map=new mapboxgl.Map({container:'map',style:'mapbox://styles/fajartegar/cmsmocxzu011r01sdbaf8876r',center:[106.8272,-6.1754],zoom:15.6,pitch:55,bearing:-12.8,antialias:true,dragRotate:true,touchZoomRotate:true,touchPitch:true});
  map.dragRotate.enable();
  map.touchZoomRotate.enableRotation();
  enableMiddleMouseRotate();
  map.on('style.load',()=>{
    try{
      map.setConfigProperty('basemap','lightPreset','dusk');
      map.setConfigProperty('basemap','show3dObjects',true);
      map.setConfigProperty('basemap','showPointOfInterestLabels',true);
      map.setConfigProperty('basemap','showRoadLabels',true);
      map.setConfigProperty('basemap','showPlaceLabels',true);
    }catch(error){}
    addPortfolioTower();
    if(!document.querySelector('#modelVisibility').classList.contains('active'))map.setLayoutProperty('portfolio-skyscraper','visibility','none');
    ensureMeasureLayers();
    if(markers.length===0)buildings.forEach((building,index)=>{
      const element=document.createElement('button');element.className='building-marker';element.title=building.name;element.style.cssText='width:18px;height:18px;border-radius:2px;border:3px solid white;background:#8a52de;box-shadow:0 2px 8px #0009;cursor:pointer';
      element.addEventListener('click',()=>showBuilding(index));
      markers.push(new mapboxgl.Marker({element}).setLngLat(building.coordinates).setPopup(new mapboxgl.Popup({offset:14}).setHTML(`<strong>${building.name}</strong><br>${building.city}<br>${building.height} · ${building.floors} floors`)).addTo(map));
    });
  });
  map.on('move',()=>{const center=map.getCenter();document.querySelector('#coordinates').textContent=`${center.lat.toFixed(3)}, ${center.lng.toFixed(3)}`;document.querySelector('#zoomLevel').textContent=`Zoom ${map.getZoom().toFixed(2)}`});
  map.on('click',event=>{if(!measuring)return;measurePoints.push([event.lngLat.lng,event.lngLat.lat]);map.getSource('measure-source')?.setData(measureGeoJSON());document.querySelector('#measureReadout').textContent=measurePoints.length<2?'Pilih titik berikutnya':`Jarak: ${measuredDistance()} · Klik untuk melanjutkan · Esc untuk reset`});
  map.on('error',event=>{if(event?.error?.status===401){localStorage.removeItem('buildora-mapbox-token');alert('Token Mapbox tidak valid.')}});
}

document.querySelector('#connectButton').addEventListener('click',()=>tokenDialog.showModal());
document.querySelector('#closeDialog').addEventListener('click',()=>tokenDialog.close());
document.querySelector('#tokenForm').addEventListener('submit',event=>{event.preventDefault();const token=document.querySelector('#mapToken').value.trim();localStorage.setItem('buildora-mapbox-token',token);tokenDialog.close();initMap(token)});
document.querySelector('#zoomIn').addEventListener('click',()=>map?.zoomIn());
document.querySelector('#zoomOut').addEventListener('click',()=>map?.zoomOut());
document.querySelector('#resetNorth').addEventListener('click',()=>map?.easeTo({bearing:0,pitch:is3d?55:0}));
document.querySelector('#toggle3d').addEventListener('click',event=>{is3d=!is3d;event.currentTarget.classList.toggle('active',is3d);map?.easeTo({pitch:is3d?60:0,bearing:is3d?-18:0,duration:800})});
document.querySelector('#searchInput').addEventListener('keydown',event=>{if(event.key!=='Enter'||!map)return;const parts=event.target.value.split(',').map(Number);if(parts.length===2&&parts.every(Number.isFinite))map.flyTo({center:[parts[1],parts[0]],zoom:16})});
document.querySelector('#modelVisibility').addEventListener('click',event=>{if(map?.getLayer('portfolio-skyscraper'))map.setLayoutProperty('portfolio-skyscraper','visibility',event.currentTarget.classList.contains('active')?'visible':'none')});
document.querySelector('#locateButton').addEventListener('click',()=>navigator.geolocation?.getCurrentPosition(position=>map?.flyTo({center:[position.coords.longitude,position.coords.latitude],zoom:16}),()=>showToast('Lokasi tidak dapat diakses')));
document.querySelector('#fullscreenButton').addEventListener('click',()=>document.fullscreenElement?document.exitFullscreen():document.querySelector('.workspace').requestFullscreen());
document.querySelector('#measureButton').addEventListener('click',event=>{measuring=!measuring;event.currentTarget.classList.toggle('active',measuring);document.querySelector('.map-area').classList.toggle('measure-mode',measuring);document.querySelector('#measureReadout').classList.toggle('active',measuring);if(measuring)ensureMeasureLayers()});
window.addEventListener('keydown',event=>{if(event.key==='Escape'&&measuring)resetMeasure()});

const toolPanel=document.querySelector('#toolPanel');
const toolTitle=document.querySelector('#toolTitle');
const toolEyebrow=document.querySelector('#toolEyebrow');
const toolContent=document.querySelector('#toolContent');
const basemaps=[
  {name:'Fajartegar Standard',style:'mapbox://styles/fajartegar/cmsmocxzu011r01sdbaf8876r',color:'linear-gradient(135deg,#dce5de,#648275)'},
  {name:'Standard 3D',style:'mapbox://styles/mapbox/standard',color:'linear-gradient(135deg,#d5dfd6,#869c8e)'},
  {name:'Satellite',style:'mapbox://styles/mapbox/standard-satellite',color:'linear-gradient(135deg,#345343,#9b8262)'},
  {name:'Streets',style:'mapbox://styles/mapbox/streets-v12',color:'linear-gradient(135deg,#d9ecf2,#f2d3a9)'},
  {name:'Dark',style:'mapbox://styles/mapbox/dark-v11',color:'linear-gradient(135deg,#17242b,#55626a)'}
];
function showToast(message){const toast=document.querySelector('#studioToast');toast.textContent=message;toast.classList.add('show');clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>toast.classList.remove('show'),2400)}
function openTool(title,content,eyebrow='MAP TOOLS'){toolTitle.textContent=title;toolEyebrow.textContent=eyebrow;toolContent.innerHTML=content;toolPanel.classList.add('open')}
function openStyles(){openTool('Basemap styles',`<div class="tool-section"><small>CHOOSE BASEMAP</small>${basemaps.map((item,index)=>`<button class="basemap-option ${index===0?'active':''}" data-style="${item.style}"><span class="basemap-swatch" style="--swatch:${item.color}"></span><span><b>${item.name}</b><br><small>Mapbox basemap</small></span></button>`).join('')}</div>`,'STYLE EDITOR')}
document.querySelector('#closeToolPanel').addEventListener('click',()=>toolPanel.classList.remove('open'));
document.querySelector('#stylesMenu').addEventListener('click',openStyles);
document.querySelector('#dataMenu').addEventListener('click',()=>openTool('Project data',`<div class="tool-section"><small>LOADED DATA</small><p class="tool-info"><b>${buildings.length} building records</b><br>1 custom Three.js model<br>6 georeferenced locations<br>Mapbox Standard vector data</p></div><div class="tool-section"><button class="tool-action" onclick="document.querySelector('.upload-model').click()">＋ Import GLB / GeoJSON</button></div>`,'DATA MANAGER'));
document.querySelector('#settingsMenu').addEventListener('click',()=>openTool('Map settings',`<div class="tool-section"><small>BASEMAP LABELS</small><label class="tool-toggle">Place labels <input type="checkbox" data-config="showPlaceLabels" checked></label><label class="tool-toggle">Road labels <input type="checkbox" data-config="showRoadLabels" checked></label><label class="tool-toggle">Points of interest <input type="checkbox" data-config="showPointOfInterestLabels" checked></label><label class="tool-toggle">3D objects <input type="checkbox" data-config="show3dObjects" checked></label></div>`,'CONFIGURATION'));
document.querySelector('#helpMenu').addEventListener('click',()=>openTool('Navigation help',`<div class="tool-section"><small>MAP CONTROLS</small><p class="tool-info"><b>Pan</b> — klik kiri + geser<br><b>Rotate</b> — klik tengah + geser<br><b>Zoom</b> — scroll mouse<br><b>Measure</b> — pilih ikon ⌁ lalu klik titik<br><b>Mobile</b> — gunakan dua jari untuk rotasi</p></div>`,'HELP'));
document.querySelector('#shareMenu').addEventListener('click',async()=>{const center=map?.getCenter();const url=new URL(location.href);if(center){url.searchParams.set('lng',center.lng.toFixed(5));url.searchParams.set('lat',center.lat.toFixed(5));url.searchParams.set('z',map.getZoom().toFixed(2))}try{await navigator.clipboard.writeText(url);showToast('Link peta berhasil disalin')}catch(error){prompt('Salin link peta:',url)}});
document.querySelector('#publishMenu').addEventListener('click',()=>window.open('https://github.com/fajartegar/3d-building-portfolio/actions','_blank'));
toolContent.addEventListener('click',event=>{const option=event.target.closest('.basemap-option');if(!option||!map)return;document.querySelectorAll('.basemap-option').forEach(button=>button.classList.toggle('active',button===option));document.querySelector('#activeStyleName').textContent=option.querySelector('b').textContent;map.setStyle(option.dataset.style);showToast('Basemap sedang dimuat')});
toolContent.addEventListener('change',event=>{if(!event.target.dataset.config||!map)return;try{map.setConfigProperty('basemap',event.target.dataset.config,event.target.checked)}catch(error){showToast('Pengaturan ini khusus Mapbox Standard')}});

const configuredToken=window.BUILDORA_CONFIG?.mapboxToken||localStorage.getItem('buildora-mapbox-token');
if(configuredToken)initMap(configuredToken);

const previewDialog=document.querySelector('#modelPreviewDialog');
let previewRenderer,previewScene,previewCamera,previewControls,previewFrame;
function resetPreviewCamera(){
  if(!previewCamera||!previewControls)return;
  previewCamera.position.set(235,145,285);previewControls.target.set(0,105,0);previewControls.update();
}
function openModelPreview(){
  document.querySelector('#previewTitle').textContent=document.querySelector('#selectedName').textContent;
  previewDialog.showModal();
  if(!previewRenderer){
    const stage=document.querySelector('#previewStage');
    previewRenderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
    previewRenderer.setPixelRatio(Math.min(devicePixelRatio,2));
    previewRenderer.setSize(stage.clientWidth,stage.clientHeight);
    previewRenderer.outputEncoding=THREE.sRGBEncoding;
    previewRenderer.shadowMap.enabled=true;stage.appendChild(previewRenderer.domElement);
    previewScene=new THREE.Scene();
    previewCamera=new THREE.PerspectiveCamera(35,stage.clientWidth/stage.clientHeight,.1,2000);
    previewScene.add(new THREE.HemisphereLight(0xe9f4ff,0x607066,1.15));
    const key=new THREE.DirectionalLight(0xffffff,1.35);key.position.set(180,260,160);key.castShadow=true;previewScene.add(key);
    const tower=createTowerModel();tower.rotation.y=-.25;tower.traverse(object=>{if(object.isMesh){object.castShadow=true;object.receiveShadow=true}});previewScene.add(tower);
    const ground=new THREE.Mesh(new THREE.CircleGeometry(105,64),new THREE.MeshStandardMaterial({color:0x96a69d,roughness:1}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;previewScene.add(ground);
    previewControls=new THREE.OrbitControls(previewCamera,previewRenderer.domElement);previewControls.enableDamping=true;previewControls.dampingFactor=.06;previewControls.autoRotate=false;previewControls.minDistance=180;previewControls.maxDistance=650;previewControls.maxPolarAngle=Math.PI/2.02;
    resetPreviewCamera();
  }
  const animate=()=>{previewFrame=requestAnimationFrame(animate);previewControls.update();previewRenderer.render(previewScene,previewCamera)};animate();
}
document.querySelector('#previewButton').addEventListener('click',openModelPreview);
document.querySelector('#closePreview').addEventListener('click',()=>previewDialog.close());
document.querySelector('#resetPreview').addEventListener('click',resetPreviewCamera);
previewDialog.addEventListener('close',()=>{cancelAnimationFrame(previewFrame)});
