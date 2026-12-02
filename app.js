/* Municipal exploration: dated descriptive measures, no composite vulnerability score. */
(() => {
'use strict';
const $=id=>document.getElementById(id), municipal=window.MUNICIPALITIES||[], points=window.COMMUNITIES||[];
const records=municipal.map(f=>f.attributes), byId=new Map(records.map(r=>[r.id,r])), byGeoid=new Map(records.map(r=>[r.geoid,r]));
const types={T:'Town',C:'City',V:'Village'},colors={'Very High':'#ff7770',High:'#f8b45d',Concern:'#b0c2ce'};
const normalize=s=>s.toLowerCase().replace(/saint/g,'st').replace(/[^a-z0-9]/g,'');
let view,municipalLayer,pointLayer,selectionLayer,Graphic,allPoints=[],selectedId;
[...new Set(records.map(r=>r.county))].sort().forEach(c=>{const o=document.createElement('option');o.value=c;o.textContent=c;$('county').append(o)});
function matches(){const q=normalize($('search').value);return records.filter(r=>(!q||normalize(r.name).includes(q))&&(!$('county').value||r.county===$('county').value)&&(!$('risk').value||r.risk===$('risk').value));}
function select(record,zoom=true){
 selectedId=record.id;
 $('communityName').textContent=record.name;
 $('location').textContent=`${types[record.type]||record.type} · ${record.county} County`;
 $('classification').textContent=record.risk;
 $('classification').style.color=colors[record.risk]||'#d7e3eb';
 $('riskNote').textContent=record.risk==='Not listed in DNR source'?'No designation was found in the supplied DNR list. This does not establish low wildfire risk.':record.risk==='Concern'?'DNR Community of Concern: a localized area of elevated risk. This is not simply a lower step on the High / Very High scale.':'DNR designation from the supplied community list. This differs from current daily fire danger.';
 const fmt=new Intl.NumberFormat('en-US');
 $('population').textContent=record.population==null?'Not available':fmt.format(record.population);
 $('fireCount').textContent=fmt.format(record.fireCount);
 $('reportedAcres').textContent=new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(record.reportedAcres);
 $('leadingCause').textContent=record.causeTotal===0?'No recorded fires':`${record.leadingCause}: ${record.leadingCauseCount} of ${record.causeTotal} recorded fires${record.leadingCause.includes('(tied)')?' per tied category':''}`;
 $('matchNote').textContent=record.population==null?'Population unavailable for this boundary record; municipality changes need review.':'';
 document.querySelectorAll('.result').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.id)===record.id)));
 if(selectionLayer&&Graphic){selectionLayer.removeAll();selectionLayer.visible=true;const f=municipal.find(f=>f.attributes.id===record.id);const graphic=new Graphic({geometry:f.geometry,symbol:{type:'simple-fill',color:[107,223,237,.06],outline:{color:'#6bdfed',width:2.5}}});selectionLayer.add(graphic);if(zoom&&view)view.goTo(graphic.geometry.extent.expand(1.5)).catch(e=>{if(e.name!=='AbortError')console.warn(e)})}
}
function render(){
 const found=matches(),ids=new Set(found.map(r=>r.id));
 $('count').textContent=`${found.length.toLocaleString()} matching municipalities${found.length>50?' · first 50 listed':''}`;
 $('results').replaceChildren();
 found.slice().sort((a,b)=>a.name.localeCompare(b.name)||a.county.localeCompare(b.county)||a.type.localeCompare(b.type)).slice(0,50).forEach(r=>{
 const b=document.createElement('button');b.type='button';b.className='result';b.dataset.id=r.id;b.setAttribute('aria-pressed',String(r.id===selectedId));const n=document.createElement('span');n.textContent=r.name;const sub=document.createElement('small');sub.textContent=`${types[r.type]} · ${r.county} · ${r.fireCount} recorded fires`;b.append(n,sub);b.addEventListener('click',()=>select(r));$('results').append(b);
 });
 if(!found.length)$('results').textContent='No municipalities match. Try a different name or filter.';
 if(municipalLayer){municipalLayer.definitionExpression=ids.size?'id IN ('+[...ids].join(',')+')':'1=0';municipalLayer.visible=$('municipalities').checked;}
 if(pointLayer){pointLayer.removeAll();pointLayer.addMany(allPoints.filter(g=>ids.has(g.attributes.municipalId)));pointLayer.visible=$('points').checked;}
 if(selectionLayer)selectionLayer.visible=ids.has(selectedId)&&($('points').checked||$('municipalities').checked);
 $('municipalLegend').hidden=!$('municipalities').checked;
}
['search','county','risk'].forEach(id=>$(id).addEventListener(id==='search'?'input':'change',render));
['points','municipalities'].forEach(id=>$(id).addEventListener('change',render));
$('reset').addEventListener('click',()=>{$('search').value='';$('county').value='';$('risk').value='';render();if(view)view.goTo({center:[-90,45.5],zoom:7}).catch(()=>{})});
render();
if(typeof window.require!=='function'){$('status').textContent='Map library unavailable. Community search and summaries still work.';return;}
window.require(['esri/Map','esri/Basemap','esri/layers/TileLayer','esri/views/MapView','esri/layers/FeatureLayer','esri/layers/GraphicsLayer','esri/Graphic'],(Map,Basemap,TileLayer,MapView,FeatureLayer,GraphicsLayer,ArcGraphic)=>{
 Graphic=ArcGraphic;
 const basemap=new Basemap({baseLayers:[new TileLayer({url:'https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer'})],referenceLayers:[new TileLayer({url:'https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer'})]});
 const sym=color=>({type:'simple-fill',color,outline:{color:[175,197,211,.45],width:.5}});
 municipalLayer=new FeatureLayer({title:'Municipal recorded wildfire counts, 2012–2025',source:municipal.map(f=>new Graphic(f)),objectIdField:'id',geometryType:'polygon',spatialReference:{wkid:4326},fields:[{name:'id',type:'oid'},...['population','fireCount','leadingCauseCount','causeTotal'].map(name=>({name,type:'integer'})),{name:'reportedAcres',type:'double'},...['geoid','name','county','type','risk','leadingCause'].map(name=>({name,type:'string'}))],outFields:['*'],popupEnabled:false,renderer:{type:'class-breaks',field:'fireCount',defaultSymbol:sym([50,65,80,.35]),classBreakInfos:[{minValue:0,maxValue:0,label:'0 recorded',symbol:sym([68,82,96,.3])},{minValue:1,maxValue:9,label:'1–9',symbol:sym([44,112,130,.55])},{minValue:10,maxValue:24,label:'10–24',symbol:sym([34,162,166,.65])},{minValue:25,maxValue:49,label:'25–49',symbol:sym([229,159,70,.7])},{minValue:50,maxValue:100000,label:'50+',symbol:sym([222,91,65,.75])}]}});
 pointLayer=new GraphicsLayer({title:'DNR-listed communities'});selectionLayer=new GraphicsLayer({title:'Selected municipality'});
 const map=new Map({basemap,layers:[municipalLayer,selectionLayer,pointLayer]});view=new MapView({container:'viewDiv',map,center:[-90,45.5],zoom:7,popupEnabled:false});
 allPoints=points.map(p=>{const m=byGeoid.get(p.geoid);return m?new Graphic({geometry:{type:'point',longitude:p.longitude,latitude:p.latitude},attributes:{municipalId:m.id},symbol:{type:'simple-marker',size:8,color:colors[p.risk],outline:{color:'#17222c',width:.8}}}):null}).filter(Boolean);
 render();
 view.on('click',async event=>{try{const hit=await view.hitTest(event,{include:[pointLayer,municipalLayer]});const point=hit.results.find(r=>r.type==='graphic'&&r.graphic.layer===pointLayer);const polygon=hit.results.find(r=>r.type==='graphic'&&r.graphic.layer===municipalLayer);if(point)select(byId.get(point.graphic.attributes.municipalId),false);else if(polygon)select(byId.get(polygon.graphic.attributes.id),false);}catch(e){console.warn(e)}});
 view.when(()=>{$('status').textContent='Select a municipality or DNR community point to explore.'},()=>{$('status').textContent='Map unavailable. Community search and summaries still work.'});
 municipalLayer.load().catch(()=>{$('status').textContent='Municipal polygons could not load. Search still provides community summaries.'});
},()=>{$('status').textContent='Map modules unavailable. Community search and summaries still work.'});
})();
