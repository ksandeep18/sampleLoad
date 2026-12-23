// Minimal XLSX reader/writer for the dashboard's tabular report format.
// Native browser ZIP decompression; no third-party CDN or network dependency.
const enc=new TextEncoder(), dec=new TextDecoder();
function xml(s){const d=new DOMParser().parseFromString(s,'application/xml');if(d.querySelector('parsererror'))throw Error('Invalid Excel XML');return d}
const els=(n,name)=>Array.from(n.getElementsByTagNameNS('*',name));
const textRuns=n=>els(n,'t').map(t=>t.textContent).join('');
function resolvePart(base,target){
  if(target.startsWith('/'))return target.slice(1);
  const p=base.split('/');p.pop();for(const x of target.split('/')){if(x==='..')p.pop();else if(x!=='.')p.push(x)}return p.join('/');
}
async function unzipParts(buffer){
  const bytes=new Uint8Array(buffer),v=new DataView(buffer);
  let e=-1;for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(v.getUint32(i,true)===0x06054b50&&i+22+v.getUint16(i+20,true)===bytes.length){e=i;break}
  if(e<0)throw Error('Not a supported XLSX ZIP file');
  const n=v.getUint16(e+10,true);let p=v.getUint32(e+16,true),total=0;const entries=new Map();
  for(let i=0;i<n;i++){
    if(v.getUint32(p,true)!==0x02014b50)throw Error('Invalid ZIP directory');
    const flags=v.getUint16(p+8,true),method=v.getUint16(p+10,true),size=v.getUint32(p+20,true),raw=v.getUint32(p+24,true),nameLen=v.getUint16(p+28,true),extra=v.getUint16(p+30,true),comment=v.getUint16(p+32,true),offset=v.getUint32(p+42,true),name=dec.decode(bytes.slice(p+46,p+46+nameLen));
    if(flags&1)throw Error('Encrypted Excel files are not supported');
    total+=raw;if(total>150000000)throw Error('Expanded workbook is too large');
    entries.set(name,{method,size,raw,offset});p+=46+nameLen+extra+comment;
  }
  return async name=>{
    const z=entries.get(name);if(!z)return null;
    const o=z.offset;if(v.getUint32(o,true)!==0x04034b50)throw Error('Invalid ZIP entry');
    const start=o+30+v.getUint16(o+26,true)+v.getUint16(o+28,true),compressed=bytes.slice(start,start+z.size);
    if(z.method===0)return dec.decode(compressed);
    if(z.method!==8)throw Error('Unsupported ZIP compression');
    const reader=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    let chunks=[],length=0;while(true){const {value,done}=await reader.read();if(done)break;length+=value.length;if(length>z.raw||length>150000000){await reader.cancel();throw Error('Invalid expanded Excel size')}chunks.push(value)}
    if(length!==z.raw)throw Error('Incomplete Excel entry');
    return dec.decode(await new Blob(chunks).arrayBuffer());
  };
}
async function readExcel(buffer){
  const part=await unzipParts(buffer),root=await part('_rels/.rels');
  if(!root)throw Error('Missing workbook relationships');
  const rel=els(xml(root),'Relationship').find(r=>r.getAttribute('Type').endsWith('/officeDocument'));
  if(!rel)throw Error('Workbook not found');
  const wbPath=resolvePart('root',rel.getAttribute('Target')),wb=xml(await part(wbPath));
  const split=wbPath.lastIndexOf('/'),relPath=wbPath.slice(0,split+1)+'_rels/'+wbPath.slice(split+1)+'.rels';
  const relationships=els(xml(await part(relPath)),'Relationship');
  const sheet=els(wb,'sheet')[Number(els(wb,'workbookView')[0]?.getAttribute('activeTab')||0)]||els(wb,'sheet')[0];
  if(!sheet)throw Error('No Excel worksheet found');
  const id=Array.from(sheet.attributes).find(a=>a.localName==='id')?.value;
  const sheetRel=relationships.find(r=>r.getAttribute('Id')===id);
  if(!sheetRel)throw Error('Worksheet relationship missing');
  const sheetXml=xml(await part(resolvePart(wbPath,sheetRel.getAttribute('Target'))));
  const ssRel=relationships.find(r=>r.getAttribute('Type').endsWith('/sharedStrings'));
  const strings=ssRel?els(xml(await part(resolvePart(wbPath,ssRel.getAttribute('Target')))),'si').map(textRuns):[];
  const result=[];
  for(const row of els(sheetXml,'row')){
    if(Number(row.getAttribute('r'))===1)continue;
    const out={};for(const c of els(row,'c')){
      const col=c.getAttribute('r')?.match(/^[A-Z]+/)?.[0];if(!['A','B','D','V'].includes(col))continue;
      const t=c.getAttribute('t'),value=els(c,'v')[0]?.textContent;
      if(t==='inlineStr')out[col]=textRuns(c);
      else if(t==='s')out[col]=strings[Number(value)];
      else if(t==='e')continue;
      else if(value!==undefined)out[col]=value;
    }
    result.push(out);
  }
  return result;
}
const escapeXml=s=>String(s??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const crcTable=Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
function crc32(b){let c=0xffffffff;for(const x of b)c=crcTable[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0}
function zipStored(files){
  const local=[],central=[];let offset=0,centralSize=0;
  for(const [name,value] of Object.entries(files)){
    const n=enc.encode(name),b=enc.encode(value),crc=crc32(b);
    const l=new Uint8Array(30+n.length),lv=new DataView(l.buffer);
    lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint16(6,0x800,true);lv.setUint16(12,33,true);lv.setUint32(14,crc,true);lv.setUint32(18,b.length,true);lv.setUint32(22,b.length,true);lv.setUint16(26,n.length,true);l.set(n,30);
    const c=new Uint8Array(46+n.length),cv=new DataView(c.buffer);
    cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x800,true);cv.setUint16(14,33,true);cv.setUint32(16,crc,true);cv.setUint32(20,b.length,true);cv.setUint32(24,b.length,true);cv.setUint16(28,n.length,true);cv.setUint32(42,offset,true);c.set(n,46);
    local.push(l,b);central.push(c);offset+=l.length+b.length;centralSize+=c.length;
  }
  const end=new Uint8Array(22),ev=new DataView(end.buffer);ev.setUint32(0,0x06054b50,true);ev.setUint16(8,central.length,true);ev.setUint16(10,central.length,true);ev.setUint32(12,centralSize,true);ev.setUint32(16,offset,true);
  return new Blob([...local,...central,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
function makeRestrictionWorkbook(rows){
  const prefix='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main',rels='http://schemas.openxmlformats.org/officeDocument/2006/relationships',pkg='http://schemas.openxmlformats.org/package/2006/relationships';
  const values=[['S.NO','CC CODE','RO NAME','STOP'],...rows];
  const body=values.map((r,i)=>'<row r="'+(i+1)+'">'+r.map((v,j)=>{const coord='ABCD'[j]+(i+1),style=i===0?1:j===3?2:j===2?4:3;return i>0&&j===0?'<c r="'+coord+'" s="'+style+'"><v>'+Number(v)+'</v></c>':'<c r="'+coord+'" s="'+style+'" t="inlineStr"><is><t xml:space="preserve">'+escapeXml(v)+'</t></is></c>'}).join('')+'</row>').join('');
  const link=(id,type,target)=>'<Relationship Id="'+id+'" Type="'+rels+'/'+type+'" Target="'+target+'"/>';
  return zipStored({
    '[Content_Types].xml':prefix+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
    '_rels/.rels':prefix+'<Relationships xmlns="'+pkg+'">'+link('rId1','officeDocument','xl/workbook.xml')+'</Relationships>',
    'xl/workbook.xml':prefix+'<workbook xmlns="'+ns+'" xmlns:r="'+rels+'"><sheets><sheet name="Load Restriction" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels':prefix+'<Relationships xmlns="'+pkg+'">'+link('rId1','worksheet','worksheets/sheet1.xml')+link('rId2','styles','styles.xml')+'</Relationships>',
    'xl/styles.xml':prefix+'<styleSheet xmlns="'+ns+'"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF15334A"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFC00000"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'+[[1,2,'center'],[1,3,'center'],[0,0,'center'],[0,0,'left']].map(([f,l,a])=>'<xf numFmtId="0" fontId="'+f+'" fillId="'+l+'" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="'+a+'" vertical="center"/></xf>').join('')+'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
    'xl/worksheets/sheet1.xml':prefix+'<worksheet xmlns="'+ns+'"><dimension ref="A1:D'+values.length+'"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+[12,19,48,15].map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('')+'</cols><sheetData>'+body+'</sheetData><autoFilter ref="A1:D'+values.length+'"/></worksheet>'
  });
}
