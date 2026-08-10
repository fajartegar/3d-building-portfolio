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
  map=new mapboxgl.Map({container:'map',style:'mapbox://styles/mapbox/standard',center:[106.8272,-6.1754],zoom:15.6,pitch:62,bearing:-18,antialias:true,dragRotate:true,touchZoomRotate:true,touchPitch:true});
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
    buildings.forEach((building,index)=>{
      const element=document.createElement('button');element.className='building-marker';element.title=building.name;element.style.cssText='width:18px;height:18px;border-radius:2px;border:3px solid white;background:#8a52de;box-shadow:0 2px 8px #0009;cursor:pointer';
      element.addEventListener('click',()=>showBuilding(index));
      markers.push(new mapboxgl.Marker({element}).setLngLat(building.coordinates).setPopup(new mapboxgl.Popup({offset:14}).setHTML(`<strong>${building.name}</strong><br>${building.city}<br>${building.height} · ${building.floors} floors`)).addTo(map));
    });
  });
  map.on('move',()=>{const center=map.getCenter();document.querySelector('#coordinates').textContent=`${center.lat.toFixed(3)}, ${center.lng.toFixed(3)}`;document.querySelector('#zoomLevel').textContent=`Zoom ${map.getZoom().toFixed(2)}`});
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
