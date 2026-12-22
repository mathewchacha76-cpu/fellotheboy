const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
let data;
async function call(url,method='GET',body,type='application/json'){
 const r=await fetch(url,{method,headers:body?{'Content-Type':type}:{},body:body&&type==='application/json'?JSON.stringify(body):body});
 const j=await r.json();if(!r.ok)throw Error(j.error);return j}
const table=(id,head,rows)=>$(id).innerHTML=`<tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr>`+rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('');
const when=t=>new Date(t).toLocaleString('en-KE'),ksh=v=>v==null?'Not set':'KSh '+v.toLocaleString();
async function load(){data=await call('/api/admin/data');$('#login').hidden=true;$('#dash').hidden=false;
 $('#pf').elements.category.innerHTML=data.categories.map(c=>`<option>${esc(c.name)}</option>`).join('');
 table('#products',['Name','Price','Stock',''],data.products.map(p=>[esc(p.name),ksh(p.price),p.available?'In':'Out',`<button data-edit="${p.id}">Edit</button> <button data-del="${p.id}">Delete</button>`]));
 table('#history',['Product','Old','New','When','Admin'],data.history.map(h=>[esc(h.product),ksh(h.old),ksh(h.new),when(h.at),esc(h.admin)]));
 table('#messages',['Name','Contact','Message','When'],data.messages.map(m=>[esc(m.name),esc(m.contact),esc(m.message),when(m.at)]))}
const run=f=>async e=>{e.preventDefault();$('#msg').textContent='';try{await f(e)}catch(x){$('#msg').textContent=x.message;scrollTo(0,0)}};
const fields=f=>Object.fromEntries(new FormData(f));
$('#login').onsubmit=run(async e=>{await call('/api/login','POST',fields(e.target));e.target.reset();await load()});
$('#logout').onclick=run(async()=>{await call('/api/admin/logout','POST',{});location.reload()});
const clear=()=>{const f=$('#pf');f.reset();f.elements.id.value=''};
$('#pf').onreset=()=>$('#pf').elements.id.value='';
$('#pf').onsubmit=run(async e=>{const f=e.target,b=fields(f),file=f.elements.photo.files[0];delete b.photo;
 const {id}=await call('/api/admin/products'+(b.id?'/'+b.id:''),b.id?'PUT':'POST',b);f.elements.id.value=id;
 if(file)await call(`/api/admin/products/${id}/image`,'PUT',file,file.type);clear();await load()});
$('#products').onclick=run(async e=>{const {edit,del}=e.target.dataset,f=$('#pf');
 if(del&&confirm('Delete this product?')){await call('/api/admin/products/'+del,'DELETE');await load()}
 if(edit){const p=data.products.find(x=>x.id==edit);for(const k of ['id','name','category','description','price'])f.elements[k].value=p[k]??'';f.elements.available.checked=!!p.available;f.scrollIntoView()}});
$('#cf').onsubmit=run(async e=>{await call('/api/admin/categories','POST',fields(e.target));e.target.reset();await load()});
$('#mf').onsubmit=run(async e=>{await call('/api/admin/pin','POST',fields(e.target));$('#msg').textContent='Pin saved.'});
load().catch(()=>{});
