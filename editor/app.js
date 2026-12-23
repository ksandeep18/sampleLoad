
let data,approvals=[],mode='restriction',visibleRows=[];function setMode(m){mode=m;render()}function updateTabs(){for(let [id,m] of [['restrictionTab','restriction'],['historyTab','all'],['approvalTab','approvals']]){let el=document.getElementById(id);el.classList.toggle('active',mode===m);el.setAttribute('aria-pressed',String(mode===m))}document.getElementById('approvalSection').classList.toggle('hidden',mode!=='approvals');document.getElementById('summary').classList.toggle('hidden',mode==='approvals');document.getElementById('metrics').classList.toggle('hidden',mode==='approvals');document.getElementById('insights').classList.toggle('hidden',mode==='approvals');document.querySelector('.wrap').classList.toggle('hidden',mode==='approvals');document.getElementById('exportButton').classList.toggle('hidden',mode==='approvals')}const normalizeArea=x=>String(x??'').trim().replace(/\s+/g,' ').toLowerCase();const bad=x=>x==='Offline'||x==='Partially Online';const nextDay=d=>{let t=new Date(d+'T00:00:00Z');t.setUTCDate(t.getUTCDate()+1);return t.toISOString().slice(0,10)};const fmtDate=d=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(String(d)))return String(d??'');let [y,m,day]=d.split('-');return day+'/'+m+'/'+y};const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function render(){if(!data)return;updateTabs();if(!data.dates.length){visibleRows=[];document.getElementById('metrics').innerHTML='';document.getElementById('insights').innerHTML='';document.getElementById('summary').textContent='No records yet. Import existing JSON or upload a daily Excel report.';document.getElementById('grid').innerHTML='';document.getElementById('restrictionButtonLabel').textContent='Load Restriction';return;}let ds=data.dates,latest=ds.at(-1),q=document.getElementById('search').value.toLowerCase(),a=document.getElementById('area').value;let rs=Object.entries(data.outlets).map(([id,o])=>{let st=ds.map(d=>o.statuses[d]||'Not Available'),con=0;for(let v of [...st].reverse()){if(bad(v))con++;else break}return {id,o,st,con,off:st.filter(v=>v==='Offline').length,part:st.filter(v=>v==='Partially Online').length}}).filter(r=>(mode==='all'||(bad(r.st.at(-1))&&!isApproved(r.id,nextDay(latest))))&&(!a||normalizeArea(r.o.area)===normalizeArea(a))&&(r.id.toLowerCase().includes(q)||String(r.o.name).toLowerCase().includes(q))).sort((a,b)=>(b.off+b.part)-(a.off+a.part)||b.con-a.con);visibleRows=rs;let total=rs.length,offlineNow=rs.filter(r=>r.st.at(-1)==='Offline').length,partialNow=rs.filter(r=>r.st.at(-1)==='Partially Online').length,repeat=rs.filter(r=>r.off+r.part>=5).length;document.getElementById('metrics').innerHTML=[[mode==='all'?'Outlets in history':'Restricted outlets on '+fmtDate(nextDay(latest)),total,'#1d4ed8'],['Offline on '+fmtDate(latest),offlineNow,'#dc3545'],['Partially online on '+fmtDate(latest),partialNow,'#d97706'],['Affected 5+ days',repeat,'#7c3aed']].map(([label,value,color])=>'<div class="metric" style="--accent:'+color+'"><span>'+label+'</span><strong>'+value+'</strong></div>').join('');let leaders=rs.filter(r=>r.off+r.part>0).sort((a,b)=>(b.off+b.part)-(a.off+a.part)).slice(0,8);document.getElementById('insights').innerHTML='<div class="insights-head"><div><strong>Repeated Offline and Partially Online Issues</strong><small>Most affected outlets in the selected view, last 7 days</small></div><span>Offline / Partially Online</span></div><div class="bars">'+leaders.map(r=>'<div class="barrow"><span title="'+esc(r.o.name)+'">'+esc(r.o.name)+'</span><div class="bartrack"><div class="baroff" style="width:'+(r.off/7*100)+'%"></div><div class="barpartial" style="width:'+(r.part/7*100)+'%"></div></div><b>'+ (r.off+r.part)+'/7</b></div>').join('')+'</div>';let hdr=['RO ID','Retail Outlet','Sales Area',...ds.map(fmtDate),'Offline Days','Partial Days','Affected Days'];let html='<thead><tr>'+hdr.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>';for(let r of rs){let vals=[r.id,r.o.name,r.o.area,...r.st,r.off,r.part,r.off+r.part];html+='<tr>'+vals.map((v,i)=>'<td class="'+(i>=3&&i<3+ds.length?String(v).replaceAll(' ',''):'')+'">'+esc(v)+'</td>').join('')+'</tr>'}document.getElementById('grid').innerHTML=html+'</tbody>';document.getElementById('restrictionButtonLabel').textContent=fmtDate(nextDay(latest))+' Load Restriction';document.getElementById('summary').textContent=`${mode==='all'?'All outlets':'Restriction list'}: ${rs.length} | Period: ${fmtDate(ds[0])} to ${fmtDate(latest)} | Restriction date: ${fmtDate(nextDay(latest))}`}

function isApproved(ro,day){return approvals.some(x=>x.ro===ro&&day<=x.end)}
function renderApprovals(){if(!data.dates.length){document.getElementById('approvalsTable').textContent='Import connectivity records first.';return;}let latest=nextDay(data.dates.at(-1));document.getElementById('approvalsTable').innerHTML='<p>Saved approvals: '+approvals.length+' | Active for restriction date ('+fmtDate(latest)+'): '+approvals.filter(x=>latest<=x.end).length+'</p><table><tr><th>RO ID</th><th>Valid through</th><th>Status for '+esc(fmtDate(latest))+'</th><th>Action</th></tr>'+approvals.map((x,i)=>'<tr><td>'+esc(x.ro)+'</td><td>'+esc(fmtDate(x.end))+'</td><td>'+(latest<=x.end?'Active':'Inactive')+'</td><td><button onclick="removeApproval('+i+')">Remove</button></td></tr>').join('')+'</table>'}
async function saveApproval(){let ro=document.getElementById('approvalRo').value.trim(),end=document.getElementById('approvalEnd').value;if(!ro||!end){alert('Enter RO ID and valid through date');return}if(!confirm('Save HQ approval for RO '+ro+' through '+end+' (inclusive)?'))return;await approvalRequest({action:'add',ro,end})}
async function removeApproval(i){let x=approvals[i];if(confirm('Remove approval for RO '+x.ro+'?'))await approvalRequest({action:'remove',ro:x.ro,start:x.start,end:x.end})}

let busy=false, imported=false;
const statuses=new Set(['Fully Online','Partially Online','Offline']);
const validDay=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!isNaN(Date.parse(d+'T00:00:00Z'))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const msg=(id,s)=>document.getElementById(id).textContent=s;
function syncView(){
  let select=document.getElementById('area'),old=select.value;
  let areas=[...new Set(Object.values(data.outlets).map(o=>String(o.area??'').trim().replace(/\s+/g,' ')))].sort();
  select.replaceChildren(new Option('All sales areas',''),...areas.filter(Boolean).map(a=>new Option(a,a)));
  if(areas.includes(old))select.value=old;
  msg('storageStatus',Object.keys(data.outlets).length+' outlets • '+data.dates.length+'/7 report dates • '+approvals.length+' saved approvals');
  render();renderApprovals();
}
async function load(){
  try{
    data={dates:[],outlets:{}};approvals=[];
    document.getElementById('date').value=new Date(Date.now()+19800000).toISOString().slice(0,10);
    syncView();
  }catch(e){msg('storageStatus','Storage error: '+e.message)}
}
async function commit(d,a){
  data=d;approvals=a;syncView();
}
async function upload(){
  const f=document.getElementById('file').files[0],day=document.getElementById('date').value;
  if(!data||busy)return;
  if(!imported){msg('message','Import the latest dashboard.json first.');return;}
  if(!f||!validDay(day)){msg('message','Choose an Excel file and valid date.');return;}
  if(f.size<100||f.size>15000000){msg('message','Invalid file size (maximum 15 MB).');return;}
  if(!confirm('Replace report data for '+fmtDate(day)+' with '+f.name+'?'))return;
  busy=true;msg('message','Processing…');
  try{
    const rows=await readExcel(await f.arrayBuffer()),incoming=new Map();
    for(const row of rows){
      if(row.A==null||!statuses.has(row.V))continue;
      const key=String(row.A).trim();
      if(!key)continue;
      if(incoming.has(key))throw Error('Duplicate RO ID '+key);
      incoming.set(key,{name:row.B??'',area:row.D??'',status:row.V});
    }
    if(!incoming.size)throw Error('No valid status rows found in columns A/B/D/V');
    const d=structuredClone(data),dates=[...new Set([...d.dates,day])].sort().slice(-7);
    if(!dates.includes(day))throw Error('Date is older than the current seven-report window.');
    // Null-prototype map prevents unusual outlet IDs from touching object prototypes.
    d.outlets=Object.assign(Object.create(null),d.outlets);
    for(const o of Object.values(d.outlets))delete o.statuses[day];
    for(const [key,x] of incoming){
      if(!own(d.outlets,key))d.outlets[key]={name:x.name,area:x.area,statuses:{}};
      const o=d.outlets[key];o.name=x.name;o.area=x.area;o.statuses[day]=x.status;
    }
    for(const [key,o] of Object.entries(d.outlets)){
      o.statuses=Object.fromEntries(Object.entries(o.statuses).filter(([k])=>dates.includes(k)));
      if(!Object.keys(o.statuses).length)delete d.outlets[key];
    }
    d.dates=dates;await commit(d,approvals);
    msg('message','Updated '+fmtDate(day)+': '+incoming.size+' outlets.');
  }catch(e){msg('message','Error: '+e.message)}finally{busy=false}
}
async function approvalRequest(p){
  if(!data||busy)return;
  if(!imported){msg('approvalMessage','Import the latest dashboard.json first.');return;}
  busy=true;
  try{
    const a=structuredClone(approvals),item={ro:String(p.ro).trim(),start:p.start||'0001-01-01',end:p.end};
    if(!validDay(item.start)||!validDay(item.end)||item.start>item.end)throw Error('Invalid approval dates');
    if(p.action==='add'&&!own(data.outlets,item.ro))throw Error('RO ID not found in connectivity records');
    const i=a.findIndex(x=>x.ro===item.ro&&x.start===item.start&&x.end===item.end);
    if(p.action==='add'){if(i<0)a.push(item)}
    else if(p.action==='remove'){if(i<0)throw Error('Approval not found');a.splice(i,1)}
    else throw Error('Unknown action');
    await commit(data,a);msg('approvalMessage','Approval list updated.');
  }catch(e){msg('approvalMessage','Error: '+e.message)}finally{busy=false}
}
function downloadFile(blob,name){
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function exportReport(){
  if(!data?.dates.length){alert('Import data first.');return}
  if(mode==='restriction'){
    const latest=data.dates.at(-1),day=nextDay(latest),rows=visibleRows.filter(r=>bad(data.outlets[r.id]?.statuses[latest])&&!isApproved(r.id,day)).map((r,i)=>[i+1,r.id,String(r.o.name),'STOP']);
    downloadFile(makeRestrictionWorkbook(rows),'Load_Restriction_'+fmtDate(day).replaceAll('/','-')+'.xlsx');
  }else{
    const cells=[...document.querySelectorAll('#grid tr')].map(tr=>[...tr.children].map(c=>{let v=c.textContent;if(/^[=+@\-\t\r]/.test(v))v="'"+v;return '"'+v.replaceAll('"','""')+'"'}).join(','));
    downloadFile(new Blob(['\uFEFF'+cells.join('\r\n')],{type:'text/csv;charset=utf-8'}),'Gulbarga_7_Day_History.csv');
  }
}
function validateData(d){
  if(!d||!Array.isArray(d.dates)||d.dates.length>7||!d.outlets||typeof d.outlets!=='object'||Array.isArray(d.outlets))throw Error('Invalid data JSON');
  if(d.dates.some(x=>!validDay(x))||new Set(d.dates).size!==d.dates.length)throw Error('Invalid report dates');
  const dates=[...d.dates].sort(),outlets=Object.create(null);
  for(const [id,o] of Object.entries(d.outlets)){
    if(!id.trim()||!o||!o.statuses||typeof o.statuses!=='object'||Array.isArray(o.statuses))throw Error('Invalid outlet record');
    const st=Object.entries(o.statuses);
    if(st.some(([day,s])=>!dates.includes(day)||!statuses.has(s)))throw Error('Invalid outlet status');
    if(st.length)outlets[id]={name:String(o.name??''),area:String(o.area??''),statuses:Object.fromEntries(st)};
  }
  return {dates,outlets};
}
function validateApprovals(a){
  if(!Array.isArray(a))throw Error('Invalid approval JSON');
  return a.map(x=>{
    const ro=String(x?.ro??'').trim(),start=x?.start||'0001-01-01',end=x?.end;
    if(!ro||!validDay(start)||!validDay(end)||start>end)throw Error('Invalid saved approval');
    return {ro,start,end};
  });
}
async function restoreBackup(){
  if(!data||busy)return;
  const files=[...document.getElementById('restoreFiles').files];
  if(!files.length){msg('storageStatus','Select old data.json / approvals.json or a combined backup.');return;}
  if(!confirm('Load the selected dashboard data and replace this draft?'))return;
  busy=true;
  try{
    let d=data,a=approvals,hasD=false,hasA=false;
    for(const f of files){
      if(f.size>30000000)throw Error('Backup is too large');
      const x=JSON.parse(await f.text());
      if(x?.data&&Array.isArray(x.approvals)){
        if(hasD||hasA)throw Error('Import combined backup separately');d=validateData(x.data);a=validateApprovals(x.approvals);hasD=hasA=true;
      }else if(Array.isArray(x)){if(hasA)throw Error('Multiple approvals files');a=validateApprovals(x);hasA=true}
      else {if(hasD)throw Error('Multiple data files');d=validateData(x);hasD=true}
    }
    if(!hasD||!hasA)throw Error('Select the current dashboard.json.');
    await commit(d,a);imported=true;msg('storageStatus','Import complete • '+Object.keys(d.outlets).length+' outlets • '+a.length+' approvals');
    document.getElementById('restoreFiles').value='';
  }catch(e){msg('storageStatus','Import failed: '+e.message)}finally{busy=false}
}
function downloadPublishFile(){
  if(!imported||busy){alert('Import the latest dashboard.json first.');return}
  downloadFile(new Blob([JSON.stringify({data,approvals},null,2)],{type:'application/json'}),'dashboard.json');
  msg('storageStatus','Downloaded dashboard.json. Replace docs/dashboard.json in GitHub to publish.');
}
load();
