// Two levels below the chapter. Only source coordinates are used for navigation.
const readerBranches = new Map();
function toggleReaderBranch(button) {
 const show=button.getAttribute('aria-expanded')!=='true';
 const panel=button.nextElementSibling;
 button.setAttribute('aria-expanded',String(show));
 panel.hidden=!show;
 readerBranches.set(button.dataset.branch,show);
}
function treeInfo(m) {
 if(m?.readerBranch)return m.readerBranch;
 const index=window.readerTreeIndex;
 return index && index.ids[m.packOrder]===boardTitleKey(m.packId) && index.outline[m.packOrder];
}
function applySectionNumbers(rows) {
 if(!rows.every(m=>treeInfo(m)))return rows;
 for(const m of rows){
  const [n,group,child,title]=treeInfo(m);
  m.number=child?n+'-'+child:String(n);
  m.partTitle=m.number.padStart(2,'0')+' · '+(child?group+' › '+title:group);
 }
 return rows;
}
function treeSections(metas,area,render){
 const rows=[];
 if(!metas.every(m=>treeInfo(m)))return metas.map((m,i)=>render(m,i,parseCleanSectionParts(m.partTitle,i+1))).join('');
 for(const [idx,m] of metas.entries()){
  const [n,group,child,title,anchors]=treeInfo(m);
  let row=rows.at(-1);
  if(!row||row.n!==n){
   row={n,group,items:[],anchors};
   rows.push(row);
  }
  row.items.push({m,child,title,idx});
 }
 return rows.map(({n,group,items,anchors})=>{
  const first=items[0],m=first.m;
  const code=area+'-'+m.chapterId+'-'+n;
  const current=items.some(({m})=>m.packId===state.activePackId);
  const active=area==='toc' && state.activeView==='study' && current;
  const num=n+'.';
  const links=[];
  for(const [addr,label,part=0] of anchors) {
   const src=m.members.find(v=>v.packOrder===Math.floor(addr/100));
   if(!src || addr%100>src.cardCount)continue;
   const idx=addr%100-1;
   links.push(`<button type="button" class="tree-jump" data-pack="${attrText(src.packId)}" onclick="openPackFromNav(this.dataset.pack,${idx},'lecture','${m.chapterId}',false,${part})"><span>${links.length+1}.</span>${escapeHtml(label)}</button>`);
  }
  if(!first.child && !links.length)return render(m,first.idx,{numStr:num,cleanTitle:group});
  const open=readerBranches.get(code)??active;
  const children=links.length?render(m,first.idx,{numStr:'↗',cleanTitle:'절 처음부터 읽기'})+'<div class="tree-jumps">'+links.join('')+'</div>':
    items.map(({m,idx,child,title})=>render(m,idx,{numStr:child+'.',cleanTitle:title})).join('');
  return `<section class="reader-branch${active?' reading':''}"><button type="button" class="tree-toggle" data-branch="${code}" aria-expanded="${open}" aria-controls="${code}" onclick="toggleReaderBranch(this)">
   <span class="home-sec-num">${n}.</span><span class="tree-title">${escapeHtml(group)}</span><small>${links.length?'본문 바로가기 '+links.length:items.length}개 항목</small><span class="tree-arrow" aria-hidden="true"></span>
  </button><div id="${code}" class="tree-children${links.length?' with-links':''}"${open?'':' hidden'}>${children}</div></section>`;
 }).join('');
}

// Only collapse known name–symbol pairs in study notes. A symbol alone is
// ambiguous (e.g. APC, RAS). Preserve other definitions and protein aliases.
const compactStudyTerms = (() => {
 const names = new Map();
 function add(symbol, pattern) {
  names.set(symbol.toUpperCase(), new RegExp('(?:^|[^a-z0-9])(' +
    pattern.replaceAll('[- ]', '[-\\s]').replaceAll(' ', '\\s+') + ')$', 'i'));
 }
 const viral = '(?: viral oncogene(?: homolog(?:ue)?)?| proto-oncogene(?:, GTPase)?)?';
 add('RAS', 'rat sarcoma' + viral);
 add('KRAS', '(?:v-Ki-ras2 |v-Ki-ras )?Kirsten rat sarcoma' + viral);
 add('HRAS', '(?:v-Ha-ras )?Harvey rat sarcoma' + viral);
 add('NRAS', '(?:neuroblastoma (?:RAS|rat sarcoma)|N-Ras)' + viral);
 add('BRAF', 'B-Raf proto-oncogene(?:, serine/threonine kinase)?|(?:v-raf )?murine sarcoma viral oncogene homolog B1?');
 add('MYC', '(?:v-myc (?:avian )?)?myelocytomatosis' + viral + '(?:, bHLH transcription factor)?|MYC proto-oncogene(?:, bHLH transcription factor)?');
 add('MYCN', '(?:v-myc (?:avian )?)?myelocytomatosis viral oncogene neuroblastoma[- ]derived homolog|MYCN proto-oncogene(?:, bHLH transcription factor)?');
 add('NMYC', 'neuroblastoma MYC oncogene');
 add('LMYC', 'lung carcinoma MYC oncogene');
 add('TP53', 'tumou?r protein p?53');
 add('APC', 'adenomatous polyposis coli');
 add('PTEN', 'phosphatase and tensin homolog(?:ue)?(?: deleted on chromosome 10)?');
 add('TERT', 'telomerase reverse transcriptase');
 add('CTNNB1', 'catenin (?:beta|β)[- ]1');
 add('CDH1', 'cadherin 1');
 add('MDM2', '(?:mouse|murine) double minute 2(?: homolog)?');
 add('MLH1', 'mutL homolog 1');
 for (const n of [2,6]) add('MSH'+n, 'mutS homolog '+n);
 add('PMS2', 'postmeiotic segregation increased 2|PMS1 homolog 2, mismatch repair system component');
 for (const n of [1,2]) add('BRCA'+n, 'breast cancer(?: susceptibility)?(?: gene)? '+n);
 for (const n of [2,6]) add('BCL'+n, 'B[- ]cell lymphoma[- ]'+n);
 add('BAX', 'BCL-?2[- ]associated X protein');
 add('BCR', 'breakpoint cluster region');
 add('ABL', 'Abelson murine leukemia viral oncogene homolog');
 add('ALK', 'anaplastic lymphoma kinase');
 add('KIT', 'KIT proto-oncogene(?:, receptor tyrosine kinase)?|stem cell growth factor receptor tyrosine kinase');
 add('RET', 'rearranged during transfection|RET proto-oncogene');
 add('EGFR', 'epidermal growth factor receptor');
 add('HER2', 'human epidermal growth factor receptor[- ]2');
 add('ERBB2', 'erb-b2 receptor tyrosine kinase 2');
 add('MET', 'mesenchymal[- ]epithelial transition factor');
 add('ROS1', 'c-ros oncogene 1|ROS proto-oncogene 1, receptor tyrosine kinase');
 add('PDGFRA', 'platelet[- ]derived growth factor receptor (?:alpha|α)');
 add('PDGFRB', 'platelet[- ]derived growth factor receptor (?:beta|β)');
 add('PIK3CA', 'phosphatidylinositol-4,5-bisphosphate 3-kinase catalytic subunit (?:alpha|α)');
 add('PI3K', '(?:phosphatidylinositol|phosphoinositide)[- ]3[- ]kinase');
 add('MAPK', 'mitogen[- ]activated protein kinase');
 add('AKT', 'AKT serine/threonine kinase');
 add('TGF-β', 'transforming growth factor[- ](?:beta|β)');
 add('Wnt', 'wingless[- ]related integration site|wingless/integrated');
 add('CpG', 'cytosine-phosphate-guanine');
 add('SMAD', 'mothers against decapentaplegic homolog');
 add('SMADs', 'mothers against decapentaplegic homologs');
 for (const n of [1,2,3,4,5,6,7,9]) add('SMAD'+n, '(?:mothers against decapentaplegic homolog|SMAD family member) '+n);
 for (const n of [1,2]) add('TGFBR'+n, 'transforming growth factor[- ](?:beta|β) receptor '+n);
 for (const n of [1,2,3,4]) add('FGFR'+n, 'fibroblast growth factor receptor '+n);
 for (const n of ['',1,2,3]) add('NTRK'+n, 'neurotrophic receptor tyrosine kinase'+(n?' '+n:''));
 for (const n of ['',1,2]) add('IDH'+n, 'isocitrate dehydrogenase'+(n?' '+n:''));
 for (const n of [1,2,3]) add('JAK'+n, 'Janus kinase '+n);
 for (const n of [2,4,6]) add('CDK'+n, 'cyclin-dependent kinase '+n);
 for (const n of ['1A','1B','1C','2A','2B']) add('CDKN'+n, 'cyclin-dependent kinase inhibitor '+n);

 // Hidden runs still count in textContent and cloned ranges. Saved highlights,
 // masks, section offsets and new strokes all use the original UTF-16 positions.
 return function compactStudyTerms(block, key, annotations) {
  if (!/^(?:c:.*:(?:p:\d+|b:\d+|intro|exam)|(?:sc|cmp|ddx):.+)$/.test(key)) return;
  const text = block.textContent;
  if (!text.includes('(')) return;
  const normalized = text.replace(/[‐‑‒–—−]/g, '-');
  const origin = Number(block.dataset.origin) || 0;
  const hide = [];
  for (const hit of normalized.matchAll(/\s*\(\s*([A-Za-z0-9β-]{2,10})\s*\)/g)) {
   const rule = names.get(hit[1].toUpperCase());
   if (!rule) continue;
   const name = rule.exec(normalized.slice(0, hit.index));
   if (!name) continue;
   const left = hit.index - name[1].length, right = hit.index + hit[0].length;
   const start = hit.index + hit[0].indexOf(hit[1]), end = start + hit[1].length;
   // Keep a definition readable if a user marked just the part we'd hide.
   if (Array.isArray(annotations) && annotations.some(a =>
     a.start < origin+right && a.end > origin+left &&
     (a.end <= origin+start || a.start >= origin+end))) continue;
   hide.push([left,start],[end,right]);
  }
  if (!hide.length) return;

  // Walk before editing so that names crossing emphasis boundaries work too.
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  const nodes = [];
  let node;
  while ((node = walker.nextNode())) nodes.push(node);
  let pos = 0, i = 0;
  for (const node of nodes) {
   if (i === hide.length) break;
   const next = pos + node.length;
   if (next > pos && hide[i][0] < next) {
    const frag = document.createDocumentFragment();
    let from = 0;
    while (i < hide.length && hide[i][0] < next) {
     const [a,b] = hide[i];
     const first = Math.max(0,a-pos), last = Math.min(next,b)-pos;
     if (first > from) frag.append(node.data.slice(from,first));
     const span = document.createElement('span');
     span.hidden = true;
     span.textContent = node.data.slice(first,last);
     frag.appendChild(span);
     from = last;
     if (b > next) break;
     i++;
    }
    if (from < node.length) frag.append(node.data.slice(from));
    node.replaceWith(frag);
   }
   pos = next;
  }
 };
})();

// This shared reader script loads before the inline renderers are defined.
// Shorten display text only after the renderer has restored the source HTML
// and attached any saved annotations. Never edit packs or saved positions.
document.addEventListener('DOMContentLoaded', () => {
 const render = renderAnnotationsIntoElement;
 renderAnnotationsIntoElement = function (block, key) {
  render(block, key);
  compactStudyTerms(block, key, progress.textAnnotations[key]);
 };

 // The summary normally skips the annotation renderer for unmarked cells.
 const applyMarks = applySummaryMarks;
 applySummaryMarks = function (box) {
  applyMarks(box);
  for (const el of box.querySelectorAll('[data-ann-block]')) {
   if (el.dataset.baseHtml === undefined && el.textContent.includes('(')) {
    renderAnnotationsIntoElement(el, el.dataset.annBlock);
   }
  }
 };
}, {once:true});


// A file can span several sections and a section can span several files.
// A view ID belongs only to the UI. Its coordinates point back to the source
// paragraphs used by saved positions, annotations and incoming question links.
function projectSections(metas,rows,raw){
 const plan=readerSectionPlan.chapters[metas[0]?.chapterId];
 if(!plan || !rows.every(treeInfo))return rows;
 if(!metas.every(m=>m.cardOutline?.length===Number(m.cardCount))){
  // A light catalogue may contain only counts. Check the actual saved cards.
  const loaded=metas.map(m=>raw.get(m.packId));
  if(!loaded.every((p,i)=>p && revisionOf(p)===String(metas[i].updated??'') && validSection(p,metas[i])))return rows;
  metas=metas.map((m,i)=>({...m,cardOutline:buildMetaFromPack(loaded[i]).cardOutline}));
 }
 const sig=boardTitleKey(metas.map(m=>m.packId+':'+m.cardOutline.map(c=>c.cardId).join(',')).join('\n'));
 if(sig!==plan[0])return rows;
 const edits=plan[1], sources=new Map(metas.map(m=>[+m.packOrder,m]));
 const out=[], parents=new Map(), seen=new Set();
 for(const row of rows){
  const [n,name,,title,links]=treeInfo(row);
  if(!parents.has(n))parents.set(n,[]);
  const siblings=parents.get(n);
  const group=readerSectionPlan.labels[row.packOrder]||name;
  const parts=edits[row.packOrder];
  if(!parts){
   siblings.push({...row,readerBranch:[n,group,0,title,links]});
   continue;
  }
  for(const [label,spans,counts] of parts){
   const coords=[];
   for(const [order,start,end] of spans){
    const m=sources.get(order);
    if(!m || start<1 || end>m.cardCount || end<start)return rows;
    for(let i=start-1;i<end;i++){
     const key=order+':'+i;
     if(seen.has(key))return rows;
     seen.add(key);
     coords.push([m,i]);
    }
   }
   const [first,i]=coords[0], [qCount,figCount,bqCount]=counts;
   siblings.push({...first,packOrder:row.packOrder,packId:first.packId+'~'+(i+1),
    members:[...new Set(coords.map(([m])=>m))],_coords:coords,
    cardOutline:coords.map(([m,j])=>m.cardOutline[j]),cardCount:coords.length,
    qCount,figCount,bqCount,readerBranch:[n,group,0,label,[]]});
  }
 }
 for(const siblings of parents.values()){
  siblings.forEach((g,i)=>{
   if(siblings.length>1){
    g.readerBranch[2]=i+1;
    g.readerBranch[4]=[];
   }
   out.push(g);
  });
 }
 if(out.reduce((n,g)=>n+Number(g.cardCount),0)!==metas.reduce((n,m)=>n+Number(m.cardCount),0))return rows;
 return printedSections(out,metas[0].chapterId);
}

function indexReaderSection(positions,g){
 positions.set(g.packId,{group:g,offset:0});
 g._coords.forEach(([m,i],at)=>{
  let entry=positions.get(m.packId);
  if(!entry)positions.set(m.packId,entry={index:[]});
  const pos={group:g,offset:at-i};
  entry.index[i]=pos;
  if(!i)Object.assign(entry,pos);
 });
}

function sliceReaderPack(p,g){
 const indices=g._coords.filter(([m])=>m.packId===p.packId).map(([,i])=>i);
 if(indices.length===p.cards.length)return p;
 const cards=indices.map(i=>p.cards[i]), ids=new Set(cards.map(c=>c.cardId));
 const first=indices.includes(0);
 const vit=p.packOrder===915 && vitaminBoundary(p.cards);
 const questions=(p.questions||[]).map(q=>vit && vitaminQuestion(q.qid)?{...q,cardId:p.cards[3].cardId}:q).filter(q=>ids.has(q.cardId) ||
  (first && !p.cards.some(c=>c.cardId===q.cardId)));
 const entries=readerSectionPlan.summary[p.packOrder];
 const own=(items,slot)=>(items||[]).filter((_,i)=>indices.includes((entries?.[slot]?.[i]||1)-1));
 function references(source,field){
  const used=new Set(cards.flatMap(c=>c[field]||[]));
  if(vit && field==='figIds' && indices.includes(4))used.delete('fig-9-25');
  const all=new Set(p.cards.flatMap(c=>c[field]||[]));
  if(field==='relatedQids' && /^ch0[1-9]$/.test(p.chapterId)){
   // A shared figure can link to a board question in both reading sections.
   for(const f of Object.values(references(p.figures,'figIds')))
    for(const q of f.relatedQids||[])used.add(q);
   for(const f of Object.values(p.figures||{}))
    for(const q of f.relatedQids||[])all.add(q);
  }
  return Object.fromEntries(Object.entries(source||{}).filter(([key])=>used.has(key)||(first && !all.has(key))));
 }
 return {...p,cards,questions,summaryCards:own(p.summaryCards,0),ddxSets:own(p.ddxSets,1),
  figures:references(p.figures,'figIds'),boardQuestions:references(p.boardQuestions,'relatedQids')};
}

function paragraphSummary(pack){
 const rows=reviewRows(pack);
 if(!rows.length)return '';
 return '<div class="grid-cards">'+rows.map(({card,points})=>
  '<div class="pcard"><h4>'+escapeHtml(card.title)+'</h4>'+points.map(pt=>
  '<div class="meta-row" data-ann-block="'+attrText(pt.key)+'">• '+formatBodyHtml(pt.value)+'</div>'
  ).join('')+'</div>').join('')+'</div>';
}

// Headings for boundary paragraphs that used to share the previous page.
const sectionPageNames={
 ch03_p03_c08:'Leukocyte activation',
 ch06_p05_c09:'Diseases of the immune system',
 ch06_p09_c07:'Immune regulation and self-tolerance',
 ch06_p11_c09:'General features of autoimmune diseases',
 ch08_p04_c02:'Host damage by microbes · Key Concepts'
};

// File order, inclusive card ranges and pre-load counts. Fall back on changed source IDs.

// The print chapter has a separate heading for Progression. The source puts
// it in the pack for Reversible Cell Injury. Split the headings after grouping
// so that subsequent parent numbers are the same in both navigation panels.
function printedSections(out,ch){
 if(!/^ch0[1-9]$/.test(ch))return out;
 for(const g of out){
  const b=g.readerBranch;
  const counts={"207":[4,7],"612":[7,7]}[g.packOrder];
  if(!g._coords && counts)[g.figCount,g.bqCount]=counts;
  const [m,i]=g._coords?.[0]||[g.members[0],0];
  const addr=m.packOrder*100+i+1;
  if(ch==='ch02'){
   if(g.packOrder===204){
    b[0]=i===0?4:5;
    b[1]=b[3];b[2]=0;b[3]='';
   }else if(b[0]>=5)b[0]++;
  }
  if(b[2] && printLabels[addr])b[3]=printLabels[addr];
  if(!b[2] && printLinks[addr])b[4]=printLinks[addr];
 }
 return out;
}

// Preserve the raw cards, source offsets and note keys. Two English passages
// begin with the end of the preceding topic. Only the English boundary moves.
function printedPieces(pack,pages){
 if(!/^ch0[369]$/.test(pack.chapterId))return;
 const pieces=pages.flatMap(p=>p.pieces);
 const one=id=>pieces.find(x=>x.c.cardId===id);
 const source=n=>state.packs.find(p=>p.packOrder===n)?.cards;
 if(pack.chapterId==='ch03' || pack.chapterId==='ch06'){
  const [prev,next,c,start]=pack.chapterId==='ch03'?
   ['ch03_p06_c01','ch03_p06_c02',source(306)?.[1],'**Vasoactive Amines']:
   ['ch06_p08_c09','ch06_p09_c01',source(609)?.[0],'Cell-mediated hypersensitivity is'];
  const left=one(prev),right=one(next);
  if(!c || c.cardId!==next || (!left&&!right))return;
  const endOffset=c.translationKo?.indexOf(start);
  if(!(endOffset>0))return;
  if(left)left.continuation={c,offset:0,endOffset,paras:[]};
  if(right)right.offset=endOffset;
  return;
 }
 if(!pack._coords || pack.packOrder!==914)return;
 const c=vitaminBoundary(source(915));
 if(!c)return;
 const offset=c.translationKo.indexOf('An excess of osteoid');
 const d=one('ch09_p15_c04'),vitC=one(c.cardId);
 if(d){
  const paras=[1,2].map(j=>({j,a:0,b:c.explanationParagraphs[j].length,kind:'m'}));
  pages.find(p=>p.pieces.includes(d)).pieces.push({c,i:d.i,part:1,paras,offset,endOffset:c.translationKo.length,
   figs:c.figIds,qids:[],split:true});
 }
 if(vitC){
  vitC.paras=vitC.paras.slice(0,1);
  vitC.endOffset=offset;vitC.figs=[];vitC.split=true;
 }
}
function vitaminBoundary(cards){
 const c=cards?.[4];
 if(c?.cardId==='ch09_p15_c05' && cards[3]?.cardId==='ch09_p15_c04' && c.explanationParagraphs?.length===3
  && c.summaryBullets?.length===4 && c.translationKo?.indexOf('An excess of osteoid')>0
  && boardTitleKey([...c.explanationParagraphs,c.translationKo].join('\n'))===945354647)return c;
}
function vitaminQuestion(id){
 return /^(PX:)?RC4_CH09_Q(39|42)$/i.test(id);
}
function printedQuestionCard(pack,q){
 if(pack.packOrder===915 && vitaminQuestion(q?.qid) && vitaminBoundary(pack.cards))return pack.cards[3].cardId;
 return q?.cardId;
}
function printedSummary(pack,rows){
 if(pack._coords && pack.packOrder===914){
  const c=vitaminBoundary(state.packs.find(p=>p.packOrder===915)?.cards);
  if(c)for(const r of rows){
   if(r.card===c){
    r.card={...c,title:'Vitamin C (Ascorbic Acid) and Scurvy'};
    r.points=r.points.slice(0,2);
   }else if(r.card.cardId==='ch09_p15_c04'){
    r.card={...r.card,title:'Rickets and Osteomalacia · Morphology'};
    for(const i of [2,3])r.points.push({value:c.summaryBullets[i],key:'c:'+c.cardId+':b:'+i});
   }
  }
 }
 return rows;
}

const printLabels={"10401":"Cytoskeleton, Cell–Cell Interactions, Biosynthesis and Waste Disposal","20301":"Integrated Stress Response and Unfolded Protein Response","21001":"Mitochondrial Damage, Membrane Damage and Damage to DNA","21501":"Lipids, Proteins, Hyaline Change and Glycogen","30503":"Neutrophil Extracellular Traps, Leukocyte-Mediated Injury and Termination of Acute Inflammation","30901":"Morphologic Patterns, Outcomes and Summary of Acute Inflammation","40101":"Hydrostatic and Osmotic Pressure, Sodium and Water Retention","51707":"Gonadal and Somatic Mosaicism","51901":"Large-Scale Genomic Alterations, Polymorphic Markers and Epigenetic Alterations","61501":"Rheumatoid Arthritis and Sjögren Syndrome","80804":"Poxviruses (Mpox)","81007":"Chronic Productive and Transforming Viral Infections · Epstein-Barr Virus","91301":"Dietary Insufficiency, Malnutrition, Cachexia and Eating Disorders","50401":"Structural Protein Defects · Marfan Syndrome","50405":"Structural Protein Defects · Ehlers-Danlos Syndromes","50701":"Enzyme Defects · Lysosomal Storage Diseases","81101":"Gram-Positive Bacteria · Staphylococcal, Streptococcal and Enterococcal Infections","81301":"Gram-Negative Bacteria · Neisserial Infections","81501":"Mycobacterial Infections · Tuberculosis","81801":"Spirochete Infections · Syphilis","81809":"Spirochete Infections · Lyme Disease","82001":"Yeast Infections · Candidiasis","82007":"Yeast Infections · Cryptococcosis and Pneumocystis Infection","82201":"Protozoal Infections · Malaria and Babesiosis","82501":"Metazoal Infections · Intestinal Nematodes and Cestodes"};

const printLinks={"10601":[[10602,"Signal Transduction Pathways"],[10604,"Modular Signaling Proteins, Hubs, and Nodes"],[10604,"Transcription Factors",1]],"20201":[[20204,"Causes of Cell Injury"]],"21201":[[21201,"Hypoxia and Ischemia"],[21203,"Ischemia-Reperfusion Injury"],[21205,"Chemical (Toxic) Injury"]],"21701":[[21702,"Dystrophic Calcification"],[21704,"Metastatic Calcification"]],"41001":[[41004,"Factors That Influence Development of an Infarct"]],"50101":[[50104,"Mutations"]],"70101":[[70102,"Benign Tumors"],[70103,"Malignant Tumors"],[70104,"Mixed Tumors"]],"90701":[[90703,"Smoking and Lung Cancer"],[90704,"Smoking and Other Diseases"]]};

const printTopics={"p10604":"Modular Signaling Proteins, Hubs, and Nodes","p20303":"Unfolded Protein Response and Endoplasmic Reticulum Stress","p20304":"Cellular Stress Responses · Key Concepts","p20401":"Progression of Cell Injury and Death","p21007":"Damage to DNA","p21505":"Hyaline Change","p30506":"Other Functional Responses of Activated Leukocytes","p30507":"Termination of the Acute Inflammatory Response","p30901":"Morphologic Patterns of Acute Inflammation","p30906":"Summary of Acute Inflammation","p31602":"Factors That Influence Tissue Repair","p40106":"Sodium and Water Retention","p41004":"Factors That Influence Development of an Infarct","p50306":"Disorders of Epigenetic Machinery","p51205":"Structural Abnormalities of Chromosomes","p52006":"Liquid Biopsies and ctDNA Analysis","p60607":"Sensitization and Activation of Mast Cells","p61501":"Rheumatoid Arthritis and Sjögren Syndrome","p61701":"Inflammatory Myopathies","p61702":"Polyarteritis Nodosa and Other Vasculitides","p62306":"Etiology: Properties of HIV","p63004":"ATTR (Transthyretin) Amyloidosis","p63005":"AA Amyloidosis","p63007":"Other Types of Amyloidosis","p70102":"Benign Tumors","p70103":"Malignant Tumors","p70104":"Mixed Tumors","p70301":"Metastasis","p70302":"Pathways of Spread","p71905":"Direct-Acting Carcinogens","p71906":"Indirect-Acting Carcinogens","p72404":"Molecular Profiling of Tumors","p72407":"Tumor Markers","p72409":"Digital Pathology","p80106":"Release From the Body and Transmission of Microbes","p80107":"Microbial Entry and Transmission · Key Concepts","p80303":"Mechanisms of Bacterial Injury","p80403":"Suppurative (Purulent) Inflammation","p80404":"Mononuclear and Granulomatous Inflammation","p80405":"Tissue Necrosis","p81007":"Chronic Productive and Transforming Viral Infections","p90703":"Smoking and Lung Cancer","p90704":"Smoking and Other Diseases","p91207":"Fibrosis","p91208":"Cancer Risks From Exposures to Radiation","p91307":"Malnutrition in High-Resource Countries","p91308":"Severe Acute Malnutrition · Morphology","p91309":"Cachexia and Anorexia Nervosa","p91704":"Diet and Systemic Diseases","p21803":"DNA Damage","p21804":"Cellular Senescence","p21805":"Defective Protein Homeostasis","p21806":"Dysregulated Nutrient Sensing","p30105":"Historical Highlights","p30106":"Causes of Inflammation","p30107":"Recognition of Microbes and Damaged Cells","p31001":"Causes of Chronic Inflammation","p31003":"Morphologic Features of Chronic Inflammation","p40102":"Increased Hydrostatic Pressure","p40103":"Reduced Plasma Osmotic Pressure","p40104":"Mechanisms of Edema · Table 4.1","p40402":"Normal Hemostasis","p51201":"Normal Karyotype","p51202":"Commonly Used Cytogenetic Terminology","p51707":"Gonadal Mosaicism","p51708":"Somatic Mosaicism","p51802":"Diagnostic Methods and Indications for Testing","p51907":"Epigenetic Alterations","p60602":"Classification of Hypersensitivity Reactions","p60701":"Mediators of Immediate Hypersensitivity","p60702":"Late-Phase Reaction","p60703":"Development of Allergies","p60705":"Systemic Anaphylaxis","p60706":"Local Immediate Hypersensitivity Reactions","p62002":"Primary Immunodeficiencies","p62601":"Natural History of HIV Infection","p62605":"Clinical Features of AIDS","p62902":"Properties of Amyloid Proteins","p62903":"Chemical Nature of Amyloid","p63002":"AL Amyloidosis","p70402":"Global Impact of Cancer","p70406":"Age","p70407":"Acquired Predisposing Conditions","p70408":"Genetic Predisposition and Environmental Factors","p71907":"Chemical Carcinogenesis and Mutational Signatures","p80101":"Microbial Entry and Dissemination","p81008":"Epstein-Barr Virus and Infectious Mononucleosis","p90705":"Environmental Tobacco Smoke and Vaping","p91206":"Total-Body Irradiation","p91302":"Dietary Insufficiency","p50201":"Single-Gene Disorders","p50202":"Transmission Patterns of Single-Gene Disorders","p70201":"Characteristics of Benign and Malignant Neoplasms","p70202":"Differentiation and Anaplasia","p21809":"Cell Injury, Cell Death and Adaptations · Summary","p10604b":"Transcription factors","p30804b":"Neuropeptides","p60507b":"Decline of Immune Responses and Immunologic Memory","p61701b":"Mixed Connective Tissue Disease","p61802b":"Patterns and Mechanisms of Graft Rejection","p80404b":"Cytopathic-Cytoproliferative Reaction","p80405b":"Chronic Inflammation and Scarring","p91206b":"Acute Effects on Hematopoietic and Lymphoid Systems","p91207b":"DNA Damage and Carcinogenesis"};

const printCards={"1875165350":["p10604","b",[[1,0,1888,"p10604b"]],[[0],[],0],849153510],"2860383860":["p20303","b",[],[[],[],0],785010293],"2648958245":["p20304","k",[],[[],[],0],4289845779],"2947009665":["p20401","b",[],[[],[],0],481768050],"3383374848":["p21007","b",[],[[],[],0],1386423496],"2396951413":["p21505","b",[],[[],[],0],1220954440],"3149614986":["p21803","b",[],[[],[],0],244526596],"52361462":["p21804","b",[],[[],[],0],1241218009],"671642671":["p21805","b",[],[[],[],0],2284921650],"4285176890":["p21806","b",[],[[],[],0],241893732],"3348943933":["p21806","b",[],[[],[],0],2187015579],"575990857":["p21809","b",[],[[],[],0],2928597740],"1264222603":["p30105","b",[],[[],[],0],505785771],"2953927951":["p30106","b",[],[[],[],0],3262900805],"1472902616":["p30107","b",[],[[],[],0],1055964998],"1824161484":["p30107","k",[],[[],[],0],422535385],"1645799051":[79,"b",[[1,0,452,80]],[[],[],0],358162971,{"e4":1}],"1447771913":[86,"b",[[1,0,652,87]],[[1],[],0],2570835910],"450787043":[90,"b",[[1,0,717,"p30506"]],[[],[],0],3672230579],"2704823138":["p30506","b",[],[[],[],0],3323025536],"3391816303":["p30507","b",[],[[],[],0],1665676733],"62037864":["p30507","k",[],[[],[],0],2127041959],"2769987960":[100,"b",[[1,0,681,"p30804b"]],[[],[0],0],399289818],"29203416":["p30901","b",[[1,0,536,102]],[[1],[1],1],175335732,{"e1":1,"RC4_CH03_Q21":1}],"3518640919":["p30906","b",[],[[],[],0],2493816114],"2513516559":["p30906","b",[],[[],[],0],1406812068],"1050902831":["p30906","k",[],[[],[],0],4081917602],"3803400601":["p31001","b",[],[[],[],0],1185339722],"2129709729":["p31001","b",[],[[],[],0],933016995],"1526030738":["p31003","b",[],[[],[],0],3675499024],"255142662":[116,"b",[[1,0,641,117]],[[],[0,0],0],281785329],"2680260209":[117,"b",[[1,0,702,118]],[[1],[1,1],1],267723585],"3895800188":["p31602","b",[],[[],[],0],2875980087],"3219056796":["p40102","b",[],[[],[],0],271159398],"3367892333":["p40103","b",[],[[],[],0],3531593004],"2495813833":["p40104","b",[],[[],[],0],835395840],"996706283":["p40104","b",[],[[],[],0],114905492],"1837730607":["p40106","b",[],[[],[],0],3339292202],"790156291":["p40402","b",[],[[],[],0],384135021],"2028168656":["p40402","b",[],[[],[],0],3763720881],"4147490320":["p41004","b",[],[[],[],0],3698616659],"386612883":["p41004","k",[],[[],[],0],355091273],"352510223":["p50201","b",[],[[],[],0],4259952893],"1146076714":["p50202","b",[],[[],[],0],1325756019],"2216092932":["p50306","b",[],[[],[],0],2502321349],"2056518210":["p51201","b",[],[[],[],0],1168499502],"3340659656":["p51202","b",[],[[],[],0],210291848],"3402762979":["p51205","b",[],[[],[],0],2537867431],"3235789391":["p51205","b",[],[[],[],0],3132003895],"1862488836":["p51205","b",[],[[],[],0],760208885],"3954621538":["p51205","b",[],[[],[],0],1424949594],"1707204489":["p51707","b",[],[[],[],0],1659030219],"4259383281":["p51708","b",[],[[],[],0],4097207042],"1871062409":["p51708","b",[],[[],[],0],2844217074],"1700967094":["p51802","b",[],[[],[],0],1519204830],"1951939368":["p51907","b",[],[[],[],0],400199497],"2117716382":[204,"b",[[1,0,654,"p52006"]],[[1],[],0],1922385264,{"e3":1}],"4039584138":["p52006","b",[],[[],[],0],4009908251],"1018833743":[223,"b",[[1,0,232,"p60507b"]],[[],[],0],2335909857],"4057713784":["p60602","b",[],[[],[],0],4022148773],"3823638591":[227,"b",[[1,0,326,"p60607"]],[[],[],0],965218428],"1129095422":["p60607","b",[],[[],[],0],396067276],"478457629":["p60701","b",[],[[],[],0],309861725],"726930678":["p60701","b",[],[[],[],0],2766537879],"1187405147":["p60702","b",[],[[],[],0],2586303733],"3094448438":["p60703","b",[],[[],[],0],4293648800],"3768499012":["p60703","b",[],[[],[],0],1584271818],"2693173476":["p60705","b",[],[[],[],0],651891960],"367311516":["p60706","b",[],[[],[],0],3258108823],"2001225026":["p60706","k",[],[[],[],0],2613599647],"3858349525":["p61501","b",[],[[],[],0],4142553237],"1578862071":["p61701","b",[[0,89,229,"p61701b"]],[[],[],0],460700808,{"e1":1,"RC4_CH06_Q32":1,"RC4_CH06_Q34":1}],"794583572":["p61702","b",[],[[],[],0],3085149914],"949937231":[253,"b",[[0,171,284,"p61802b"]],[[1],[1,1,1],1],2669679065],"3562581482":["p62002","b",[],[[],[],0],1933403787],"2696424097":[273,"b",[[1,0,808,"p62306"]],[[],[0],0],836158488],"3425252232":["p62306","b",[],[[],[],0],2439302977],"1110874729":[277,"b",[],[[],[],0],1106142332],"3418845007":["p62601","b",[],[[],[],0],1761227182],"3749774058":["p62601","b",[],[[],[],0],1696177471],"1689200949":["p62601","b",[],[[],[],0],3894485745],"3600495342":["p62601","b",[],[[],[],0],722986381],"2727671252":["p62601","b",[],[[],[],0],622505400],"2352277401":["p62605","b",[],[[],[],0],1878274048],"1949634486":[280,"b",[],[[],[],0],120942124],"2681334386":[281,"b",[],[[],[],0],4236542898],"2501087023":["p62902","b",[],[[],[],0],106518614],"1431758895":["p62903","b",[],[[],[],0],1914279167],"3045144425":["p62903","b",[],[[],[],0],1738515326],"1186034842":["p63002","p",[],[[],[],0],2195327468],"213978364":["p63002","p",[[1,0,801,"p63004"]],[[],[1],1],1711965664],"2991273623":["p63004","p",[],[[],[],0],4253906485],"1922038229":["p63005","p",[],[[],[],0],3329129710],"2975402259":["p63005","p",[[1,0,711,"p63007"]],[[],[],0],968360084],"1652235350":["p63007","p",[],[[],[],0],3892293261],"1759557379":["p70102","b",[],[[],[],0],386518449],"3029667274":["p70103","b",[],[[],[],0],3301681744],"1531542295":["p70104","b",[],[[],[],0],2033029575],"2418866542":["p70201","b",[],[[],[],0],1018954045],"1982039421":["p70202","b",[],[[],[],0],298908810],"4133181815":["p70202","b",[],[[],[],0],1999496098],"3005518535":["p70202","b",[],[[],[],0],1021590702],"3942605968":["p70301","b",[[2,0,2036,"p70302"]],[[],[0,0,0,1],0],2661765818],"3265108513":["p70302","b",[],[[],[],0],2468292490],"3040964334":["p70302","b",[],[[],[],0],1076641968],"2737891160":["p70302","b",[],[[],[],0],1457176405],"868239966":["p70402","b",[],[[],[],0],3479987852],"2708687898":["p70402","b",[],[[],[],0],1137457158],"2907238718":["p70406","b",[],[[],[],0],1756357233],"3048712476":["p70407","b",[],[[],[],0],2728098004],"4183882321":["p70408","b",[],[[],[],0],2158020206],"2312012877":["p70408","k",[],[[],[],0],3375174851],"3787218648":["p71905","b",[[1,0,577,"p71906"]],[[0,0],[1],1],1735157045],"4159476561":["p71906","b",[],[[],[],0],201432666],"1806873853":["p71907","b",[],[[],[],0],3576781831],"281151628":["p71907","k",[],[[],[],0],1158646185],"1656228981":["p72404","b",[],[[],[],0],1209692583],"3204264196":["p72404","b",[],[[],[],0],2551580159],"775487893":["p72404","b",[],[[],[],0],2418078515],"504423814":["p72407","b",[],[[],[],0],3472756035],"1688072216":["p72407","b",[[1,0,1159,"p72409"]],[[],[],0],1526034677],"435697424":["p72409","b",[],[[],[],0],1098581405],"2300200462":["p80101","b",[],[[],[],0],14577817],"517645497":["p80106","b",[],[[],[],0],4183975100],"4251559092":["p80107","k",[],[[],[],0],3135659829],"3643471512":["p80107","k",[],[[],[],0],2894751651],"2747688613":[354,"b",[[2,0,1102,"p80303"]],[[0,1],[],0],2078061077],"1015094383":["p80303","b",[],[[],[],0],3298524145],"445248311":["p80303","b",[],[[],[],0],3000023446],"2606378374":["p80303","b",[],[[],[],0],1296312462],"2335390254":["p80303","b",[],[[],[],0],3961905574],"4174566878":["p80303","b",[],[[],[],0],200412153],"3790871565":["p80403","b",[[1,0,1173,"p80404"]],[[1],[0,1,0,1],0],2536216555,{"e1":1}],"2135570375":["p80404","b",[[1,0,632,"p80404b"]],[[1],[0,0],0],2326817331],"2479609331":["p80405","b",[[1,0,597,"p80405b"]],[[1],[0],0],3436555998,{"e2":1}],"1098241546":[358,"b",[[1,290,937,359]],[[0],[],0],90776547],"1491033247":["p81007","bp",[[0,326,642,"p81008"]],[[],[],0],3658470435,{"e3":1}],"946666409":["p81008","b",[],[[],[],0],1340706917],"3450681876":["p81008","m",[],[[],[],0],355814844],"4189367758":["p81008","c",[],[[],[],0],1631592851],"1685938878":["p90703","b",[],[[],[],0],1003684612],"2934950985":["p90704","b",[],[[],[],0],2882126476],"2911468651":["p90705","b",[],[[],[],0],2233827628],"924774666":[448,"b",[[1,108,1130,449]],[[0],[],0],1109087597],"2422059378":["p91206","b",[[1,0,485,"p91206b"]],[[0],[1],1],4092525300,{"e2":1}],"3136702700":["p91207","b",[[1,0,821,"p91207b"]],[[0,0],[1],1],500704016],"4127865210":["p91208","b",[],[[],[],0],1697843677],"3132748834":["p91208","b",[],[[],[],0],2231966976],"3539716254":["p91208","k",[],[[],[],0],1043828661],"4129998539":["p91302","b",[],[[],[],0],3289676593],"2835281028":["p91302","b",[],[[],[],0],383321360],"1747399955":["p91307","b",[],[[],[],0],1434365625],"170555284":["p91308","m",[],[[],[],0],2766846506],"3766290568":["p91309","b",[],[[],[],0],2240266996],"3076698264":["p91704","b",[],[[],[],0],3882821148],"1084903462":["p91704","b",[],[[],[],0],855611934]};

const readerSectionPlan={"chapters":{"ch01":[2730789917,{"108":[["Structure and Functions",[[108,1,2]],[1,2,3]],["Components of the Extracellular Matrix",[[108,3,6]],[5,4,6]]]}],"ch02":[1616317811,{"203":[["Stress Responses",[[203,1,4]],[2,3,1]],["Autophagy",[[203,5,8]],[3,1,1]]],"204":[["Progression of Cell Injury and Death",[[204,1,1]],[1,3,1]],["Reversible Cell Injury",[[204,2,4]],[2,2,1]]]}],"ch03":[2510657241,{"301":[["Definitions and General Features",[[301,1,5]],[3,3,0]],["Causes and Recognition of Inflammation",[[301,6,8]],[3,0,0]]],"303":[["Leukocyte Recruitment to Sites of Inflammation",[[303,1,7]],[8,3,8]]],"304":[["Phagocytosis and Intracellular Killing",[[303,8,8],[304,1,6],[305,1,2]],[10,3,2]],["Neutrophil Extracellular Traps, Leukocyte Injury, and Resolution",[[305,3,8]],[3,2,2]]],"306":[["Vasoactive Amines and Arachidonic Acid Metabolites",[[306,1,6],[307,1,1]],[9,3,9]],["Cytokines and Chemokines",[[307,2,6]],[2,2,4]],["Complement and Other Inflammatory Mediators",[[307,7,7],[308,1,6]],[7,2,4]]],"316":[["Healing of Skin Wounds and Factors That Influence Tissue Repair",[[316,1,2]],[6,3,0]],["Abnormalities in Tissue Repair",[[316,3,5]],[3,2,3]]]}],"ch04":[140280790,{"404":[["Normal Hemostasis and Platelet Activation",[[404,1,6]],[6,3,6]],["Coagulation Cascade and Endothelial Regulation",[[404,7,7],[405,1,6]],[9,5,6]]],"406":[["Hemorrhagic Disorders",[[406,1,3]],[3,1,0]],["Thrombosis and Hypercoagulability",[[406,4,9],[407,1,1]],[5,3,10]],["HIT, Vaccine-Induced Thrombotic Thrombocytopenia, and Antiphospholipid Syndrome",[[407,2,5]],[4,0,0]],["Morphology, Fate, and Clinical Features of Thrombi",[[408,1,6]],[8,3,4]],["Disseminated Intravascular Coagulation",[[408,7,7]],[1,0,0]]],"409":[["Pulmonary and Systemic Thromboembolism",[[409,1,4]],[2,2,5]],["Fat, Air, and Amniotic Fluid Embolism",[[409,5,9]],[5,2,2]]]}],"ch05":[3843837566,{"504":[["Marfan Syndrome",[[504,1,4],[505,4,4]],[4,2,4]],["Ehlers-Danlos Syndromes",[[504,5,5],[505,1,3],[505,5,5]],[5,1,1]]],"507":[["Lysosomal Storage Diseases: General Principles",[[507,1,4]],[2,3,1]],["Tay-Sachs and Niemann-Pick Diseases",[[507,5,6],[508,1,4]],[6,2,1]],["Gaucher Disease and Mucopolysaccharidoses",[[508,5,6],[509,1,6],[510,1,1]],[6,1,6]],["Glycogen Storage Diseases",[[510,2,4]],[5,4,1]],["Disorders of Epigenetic Machinery",[[510,5,6]],[1,1,0]]],"517":[["Mitochondrial Inheritance and Leber Hereditary Optic Neuropathy",[[517,1,2]],[2,1,2]],["Genomic Imprinting",[[517,3,6]],[2,1,1]],["Mosaicism",[[517,7,9]],[2,1,0]]],"512":[["Normal Karyotype and Commonly Used Cytogenetic Terminology",[[512,1,4]],[2,1,2]],["Structural Abnormalities of Chromosomes",[[512,5,8]],[3,1,1]]]}],"ch06":[4275378094,{"605":[["Overview of Lymphocyte Activation and Immune Responses",[[605,1,8]],[4,4,4]]],"606":[["Classification and Type I Hypersensitivity",[[605,9,9],[606,1,8],[607,1,7]],[9,5,9]]],"608":[["Type II Hypersensitivity: Antibody-Mediated Reactions",[[608,1,4]],[4,2,9]],["Type III Hypersensitivity: Immune Complex Disease",[[608,5,9]],[4,2,6]]],"609":[["Type IV Hypersensitivity",[[609,1,6]],[7,3,4]]],"610":[["Immunologic Tolerance",[[609,7,7],[610,1,8]],[3,2,8]]],"611":[["Mechanisms of Autoimmunity",[[611,1,8]],[3,5,9]],["General Features of Autoimmune Diseases",[[611,9,9]],[1,1,0]]],"620":[["Primary Immunodeficiencies: Defects in Innate Immunity",[[620,1,4]],[3,1,3]],["Severe Combined Immunodeficiency",[[620,5,8]],[3,1,0]],["Defects in B and T Cell Development and Activation",[[621,1,6],[622,1,2]],[9,0,5]],["Immune Dysregulation and Syndromic Immunodeficiencies",[[622,3,7]],[4,0,3]],["Secondary Immunodeficiencies",[[622,8,8]],[0,1,0]]],"623":[["HIV Infection and AIDS: Epidemiology and Viral Structure",[[623,1,6]],[3,3,2]],["HIV Entry, Replication, and Immune Dysfunction",[[624,1,7],[625,1,6]],[10,2,4]],["Natural History and Clinical Features of HIV Infection",[[625,7,7],[626,1,5]],[5,3,2]],["Opportunistic Infections and AIDS-Associated Neoplasms",[[626,6,6],[627,1,6],[628,1,2]],[8,2,6]],["HIV Treatment, Pathology, and Prevention",[[628,3,7]],[3,0,2]]],"629":[["Properties of Amyloid Proteins",[[629,1,4]],[3,1,5]],["Pathogenesis and Classification of Amyloidosis",[[630,1,7]],[6,2,5]],["Morphology and Clinical Features of Amyloidosis",[[631,1,7]],[3,1,6]]],"617":[["Inflammatory Myopathies and Mixed Connective Tissue Disease",[[617,1,1]],[3,0,0]],["Polyarteritis Nodosa and Other Vasculitides",[[617,2,2]],[0,0,0]],["IgG4-Related Disease",[[617,3,3]],[2,1,0]]]}],"ch07":[3550452709,{"704":[["Cancer Incidence and Mortality",[[704,1,3]],[2,1,0]],["Environmental Factors",[[704,4,5]],[2,2,0]],["Age and Predisposition to Cancer",[[704,6,9]],[3,1,1]]],"706":[["Oncogenes, Growth Factors, and Their Receptors",[[706,1,8]],[2,3,7]],["Oncogenic Signaling, Transcription Factors, and Cell Cycle Control",[[706,9,11],[707,1,7]],[9,4,11]]],"708":[["Tumor Suppressor Genes and RB",[[708,1,6]],[4,3,12]],["TP53",[[709,1,7]],[5,1,6]],["Other Tumor Suppressor Genes",[[710,1,6]],[7,4,7]]],"712":[["Evasion of Cell Death",[[712,1,5]],[3,1,1]],["Replicative Immortality",[[712,6,8]],[3,2,2]]],"715":[["Evasion of Immune Surveillance",[[715,1,6]],[4,4,3]],["Cancer-Enabling Inflammation",[[715,7,8]],[1,0,0]]],"717":[["Genetic Alterations in Cancer",[[717,1,7]],[3,5,3]],["Epigenetic Alterations and Noncoding RNAs",[[717,8,11]],[2,1,0]]],"720":[["Radiation Carcinogenesis",[[720,1,4]],[3,0,3]],["Microbial Carcinogenesis",[[720,5,10],[721,1,6]],[9,2,5]]]}],"ch08":[540079593,{"801":[["Microbial Entry, Dissemination, and Transmission",[[801,1,8]],[4,2,0]],["The Microbiome",[[801,9,10]],[1,0,0]]],"802":[["Host Defenses and Immune Evasion",[[802,1,3]],[2,2,1]],["Susceptibility to Infection",[[802,4,6]],[4,0,0]]],"803":[["Host Damage by Microbes",[[803,1,7],[804,2,2]],[6,2,1]]],"804":[["Inflammatory Responses to Infection",[[804,1,1],[804,3,5]],[4,4,4]],["Sexually Transmitted Infections",[[804,6,7]],[1,1,0]]],"805":[["Acute Viral Infections and COVID-19",[[805,1,7],[806,1,1]],[4,2,0]],["Measles and Mumps",[[806,2,6]],[3,1,2]],["Poliomyelitis and West Nile Virus Infection",[[806,7,7],[807,1,3]],[3,0,0]],["Viral Hemorrhagic Fevers, Zika, and Dengue",[[807,4,6],[808,1,3]],[4,1,0]],["Mpox",[[808,4,7]],[1,1,1]]],"809":[["Herpes Simplex and Varicella-Zoster Virus Infections",[[809,1,6],[810,1,1]],[5,3,3]],["Cytomegalovirus Infection",[[810,2,6]],[2,1,2]],["Epstein-Barr Virus and Infectious Mononucleosis",[[810,7,10]],[3,1,2]]],"811":[["Staphylococcal, Streptococcal, and Enterococcal Infections",[[811,1,6],[812,1,1]],[7,4,3]],["Diphtheria and Listeriosis",[[812,2,6]],[3,1,1]],["Anthrax and Nocardiosis",[[812,7,11]],[3,3,0]]],"813":[["Neisserial Infections",[[813,1,4]],[3,0,0]],["Pertussis and Pseudomonas Infections",[[813,5,8],[814,1,1]],[5,2,0]],["Plague, Chancroid, and Granuloma Inguinale",[[814,2,7]],[5,0,0]]],"815":[["Tuberculosis",[[815,1,6],[816,1,5]],[9,6,6]],["Nontuberculous Mycobacterial Infections",[[816,6,6],[817,1,2]],[1,1,1]],["Leprosy",[[817,3,6]],[3,1,4]]],"818":[["Syphilis",[[818,1,8]],[5,5,3]],["Lyme Disease",[[818,9,11]],[2,1,0]]],"819":[["Anaerobic Bacterial Infections",[[819,1,6]],[5,1,0]],["Chlamydial and Rickettsial Infections",[[819,7,12]],[7,3,1]]],"820":[["Candidiasis",[[820,1,6]],[1,1,0]],["Cryptococcosis and Pneumocystis Infection",[[820,7,10]],[2,2,1]]],"821":[["Mold Infections",[[821,1,5]],[3,2,1]],["Dimorphic Fungal Infections",[[821,6,11]],[2,3,0]]],"822":[["Malaria and Babesiosis",[[822,1,7]],[7,4,0]],["Leishmaniasis and African Trypanosomiasis",[[823,1,6],[824,1,1]],[6,2,0]],["Chagas Disease and Toxoplasmosis",[[824,2,7]],[4,1,1]]],"825":[["Intestinal Nematodes and Cestodes",[[825,1,6]],[4,2,0]],["Trichinellosis and Schistosomiasis",[[826,1,7]],[5,3,0]],["Filariasis and Onchocerciasis",[[826,8,11]],[3,2,0]]]}],"ch09":[671030808,{"907":[["",[[907,1,5],[908,2,2]],[4,5,1]]],"908":[["",[[908,1,1],[908,3,9]],[5,2,0]]],"914":[["Vitamin A",[[914,1,5]],[11,4,3]],["Vitamin D",[[914,6,8],[915,1,4]],[6,3,0]],["Vitamin C",[[915,5,8]],[3,3,0]]]}],"ch10":[3321620257,{"1001":[["Definitions and Patterns of Malformation",[[1001,1,4]],[7,4,3]],["Causes and Mechanisms of Malformations",[[1001,5,10]],[6,2,2]]],"1002":[["Prematurity and Fetal Growth Restriction",[[1002,1,3]],[6,0,4]],["Neonatal Respiratory Distress Syndrome",[[1002,4,9]],[6,2,6]],["Necrotizing Enterocolitis",[[1002,10,11]],[2,1,1]]],"1004":[["Immune Hydrops",[[1004,1,4]],[4,2,3]],["Nonimmune Hydrops",[[1004,5,8]],[5,4,3]]],"1005":[["Phenylketonuria",[[1005,1,5]],[3,2,1]],["Galactosemia",[[1005,6,8]],[3,0,0]]]}],"ch11":[2400016159,{"1102":[["Vascular Anomalies",[[1102,1,1]],[2,0,0]],["Endothelial Cells",[[1102,2,3]],[2,2,1]],["Vascular Smooth Muscle Cells and Intimal Thickening",[[1102,4,6]],[1,0,2]]],"1103":[["Hypertension and Blood Pressure Regulation",[[1103,1,7]],[2,3,0]],["Mechanisms of Hypertension and Vascular Injury",[[1103,8,12]],[8,2,1]]],"1105":[["Epidemiology and Risk Factors",[[1105,1,7]],[7,3,0]],["Pathogenesis and Plaque Morphology",[[1105,8,8],[1106,1,6]],[11,7,4]]],"1108":[["Pathogenesis of Aneurysms",[[1108,1,3]],[3,3,3]],["Abdominal and Thoracic Aortic Aneurysms",[[1108,4,7]],[3,1,4]],["Aortic Dissection",[[1108,8,11]],[3,3,4]]],"1109":[["Overview and Infectious Vasculitis",[[1109,1,2]],[1,0,0]],["Large and Medium Vessel Disease and Immune Complex Vasculitis",[[1109,3,9],[1110,1,7]],[11,7,11]],["ANCA-Associated Vasculitis and Behçet Syndrome",[[1110,8,8],[1111,1,7]],[6,3,12]]],"1112":[["Raynaud Phenomenon and Myocardial Vasospasm",[[1112,1,2]],[2,1,0]],["Venous and Lymphatic Disorders",[[1112,3,6]],[8,0,0]]]}],"ch12":[357467114,{"1201":[["Myocardium and Valves",[[1201,1,3]],[1,0,0]],["Conduction System and Blood Supply",[[1201,4,5]],[2,0,0]],["Effects of Aging on the Heart",[[1201,6,7]],[1,1,0]]],"1207":[["Right-to-Left Shunts",[[1207,1,5]],[6,3,4]],["Obstructive Lesions",[[1207,6,11]],[3,1,2]]],"1209":[["Myocardial Infarction – Pathogenesis and Distribution",[[1209,1,6]],[5,4,7]],["Infarct Morphology and Reperfusion Injury",[[1210,1,4]],[4,4,4]],["Myocardial Infarction – Clinical Features and Complications",[[1210,5,9]],[6,2,1]]],"1211":[["Chronic Ischemic Heart Disease",[[1211,1,3]],[2,1,3]],["Arrhythmias and Sudden Cardiac Death",[[1211,4,8]],[3,1,1]]],"1212":[["Systemic Hypertensive Heart Disease",[[1212,1,2]],[3,1,0]],["Cor Pulmonale",[[1212,3,5]],[3,2,0]]],"1213":[["Valvular Dysfunction and Calcific Degeneration",[[1213,1,7]],[5,3,2]],["Mitral Valve Prolapse",[[1213,8,10]],[3,1,1]]],"1214":[["Rheumatic Fever and Rheumatic Heart Disease",[[1214,1,6]],[6,2,7]]],"1215":[["Infective Endocarditis",[[1214,7,7],[1215,1,4]],[5,2,3]],["Noninfected Vegetations",[[1215,5,6]],[2,2,1]],["Carcinoid Heart Disease",[[1215,7,9]],[1,1,0]],["Prosthetic Valves",[[1215,10,12]],[3,1,3]]],"1216":[["Dilated and Arrhythmogenic Cardiomyopathies",[[1216,1,5]],[5,6,0]],["Hypertrophic Cardiomyopathy",[[1216,6,9]],[3,3,4]]],"1217":[["Restrictive Cardiomyopathy and Cardiac Amyloidosis",[[1217,1,4]],[3,1,2]],["Myocarditis and Toxic Myocardial Injury",[[1217,5,11]],[2,1,2]]],"1218":[["Pericardial Effusion and Hemopericardium",[[1218,1,1]],[1,0,0]],["Pericarditis",[[1218,2,5]],[5,3,0]]],"1219":[["Primary Cardiac Tumors",[[1219,1,4]],[5,1,4]],["Metastatic Neoplasms",[[1219,5,5]],[0,0,0]]],"1220":[["Cardiac Transplantation",[[1220,1,2]],[5,1,0]],["Mechanical Devices and Ventricular Support",[[1220,3,4]],[1,0,0]]]}],"ch13":[109570166,{"1303":[["Leukocytosis",[[1303,1,2]],[8,3,0]],["Reactive Lymph Node Changes",[[1303,3,8]],[7,1,3]],["Hemophagocytic Lymphohistiocytosis",[[1303,9,10]],[1,0,0]]],"1305":[["Classification of Lymphoid Neoplasms",[[1305,1,4]],[4,4,1]],["Precursor B- and T-Cell Neoplasms",[[1305,5,11]],[5,2,2]]],"1306":[["CLL/SLL and Follicular Lymphoma",[[1306,1,7]],[5,6,6]],["DLBCL, Burkitt, Mantle Cell and Marginal Zone Lymphomas",[[1306,8,8],[1307,1,7],[1308,1,2]],[14,4,18]],["Hairy Cell Leukemia and B-Cell Neoplasms",[[1308,3,8]],[2,1,0]]],"1310":[["Plasma Cell Neoplasms and Multiple Myeloma",[[1310,1,6],[1311,1,1]],[6,3,3]],["Monoclonal Gammopathies and Lymphoplasmacytic Lymphoma",[[1311,2,7]],[5,1,1]]],"1312":[["Pathogenesis, Histologic Subtypes and Clinical Features",[[1312,1,10]],[10,8,8]],["Pathogenic Lessons From Lymphoid Neoplasms",[[1312,11,11]],[0,1,0]]],"1313":[["Clonal Hematopoiesis",[[1313,1,3]],[1,1,0]],["Acute Myeloid Leukemia",[[1313,4,9]],[6,3,2]]],"1315":[["Myeloproliferative Neoplasms and Chronic Myeloid Leukemia",[[1315,1,5]],[3,4,1]],["Polycythemia Vera",[[1315,6,8],[1316,1,1]],[4,2,2]],["Essential Thrombocythemia",[[1316,2,4]],[2,1,1]],["Primary Myelofibrosis",[[1316,5,8]],[2,2,3]],["Langerhans Cell Histiocytosis",[[1316,9,11]],[3,1,7]]]}],"ch14":[362937706,{"1401":[["Anemia and Blood Loss",[[1401,1,3]],[3,2,0]],["Hemolytic Anemias and Hereditary Spherocytosis",[[1401,4,10]],[6,4,1]],["G6PD Deficiency and Sickle Cell Disease",[[1402,1,7],[1403,1,4]],[11,6,1]],["Thalassemias",[[1403,5,6],[1404,1,7]],[9,3,0]],["Acquired Hemolytic Anemias",[[1405,1,7]],[12,3,3]]],"1406":[["Megaloblastic Anemias – B12 and Folate Deficiency",[[1406,1,8],[1407,1,5]],[8,7,1]],["Iron Metabolism and Iron Deficiency Anemia",[[1407,6,8],[1408,1,5]],[5,4,2]],["Anemia of Chronic Inflammation and Bone Marrow Failure",[[1408,6,7],[1409,1,8]],[13,3,5]]],"1411":[["Hemostasis and Vessel Wall Abnormalities",[[1411,1,3]],[4,0,0]],["Thrombocytopenia and Immune Thrombocytopenic Purpura",[[1411,4,10]],[3,2,1]],["Acute and Secondary Thrombocytopenias, TTP and HUS",[[1412,1,7]],[7,1,0]],["Platelet Function Disorders",[[1412,8,9]],[2,0,0]]],"1414":[["Disseminated Intravascular Coagulation",[[1414,1,6]],[2,1,1]],["Transfusion Reactions",[[1414,7,10]],[5,0,0]]]}],"ch15":[2909442612,{"1501":[["Congenital Anomalies and Atelectasis",[[1501,1,2]],[4,2,1]],["Pulmonary Edema – Hemodynamic and Microvascular Causes",[[1501,3,7]],[2,1,1]]],"1505":[["Chronic Obstructive Pulmonary Disease",[[1505,1,10]],[11,5,1]],["Other Forms of Emphysema",[[1505,11,11]],[1,1,0]]],"1508":[["Interstitial Pneumonias and Autoimmune Lung Disease",[[1508,1,9],[1509,1,2]],[10,4,8]],["Pneumoconioses",[[1509,3,8],[1510,1,6]],[11,4,5]],["Drug- and Radiation-Induced Lung Injury",[[1510,7,7]],[1,0,2]]],"1511":[["Sarcoidosis",[[1511,1,6]],[6,1,4]],["Hypersensitivity Pneumonitis and Pulmonary Eosinophilia",[[1511,7,10]],[3,1,3]]],"1512":[["Smoking-Related Interstitial Diseases and Pulmonary LCH",[[1512,1,5]],[3,1,3]],["Pulmonary Alveolar Proteinosis and Surfactant Dysfunction",[[1512,6,10]],[3,1,6]]],"1513":[["Pulmonary Embolism and Infarction",[[1513,1,5]],[4,1,0]],["Pulmonary Hypertension",[[1513,6,9]],[5,2,0]]],"1517":[["Community-Acquired Viral Pneumonia",[[1517,1,7]],[7,1,3]],["Hospital-Acquired Pneumonia",[[1517,8,10]],[0,0,4]]],"1520":[["Lung Carcinoma – Epidemiology and Molecular Pathogenesis",[[1520,1,6]],[7,2,4]],["Lung Carcinoma – Classification, Morphology and Spread",[[1521,1,7],[1522,1,2]],[12,4,7]],["Lung Carcinoma – Staging, Therapy and Systemic Effects",[[1522,3,6]],[6,2,3]],["Neuroendocrine Proliferations and Carcinoid Tumors",[[1522,7,10]],[3,1,1]]],"1524":[["Pleural Effusion and Pneumothorax",[[1524,1,3]],[4,1,0]],["Pleural Tumors",[[1524,4,8]],[6,3,3]]]}],"ch16":[1417875711,{"1608":[["Otitis Media and Cholesteatoma",[[1608,1,2]],[4,0,0]],["Otosclerosis and Tumors of the External Ear",[[1608,3,4]],[2,0,0]]],"1612":[["Benign Salivary Gland Tumors",[[1612,1,5]],[5,4,4]],["Malignant Salivary Gland Tumors",[[1612,6,12]],[5,3,3]]]}],"ch17":[1717433063,{"1706":[["Esophageal Lacerations and Esophagitis",[[1706,1,8]],[8,4,3]],["Esophageal Varices",[[1707,1,3]],[2,1,0]],["Barrett Esophagus",[[1707,4,6]],[4,2,2]]],"1711":[["Chronic Gastritis and H. pylori Infection",[[1711,1,6]],[4,2,1]],["Autoimmune and Other Forms of Gastritis",[[1711,7,9],[1712,1,3]],[3,3,0]],["Peptic Ulcer Disease and Other Complications of Gastritis",[[1712,4,9]],[4,3,0]]],"1714":[["Gastric Polyps and Adenomas",[[1714,1,6]],[8,2,1]],["Gastric Adenocarcinoma",[[1715,1,6]],[5,2,2]],["Gastric Lymphoma and Neuroendocrine Tumors",[[1715,7,9],[1716,1,3]],[6,2,1]],["Gastrointestinal Stromal Tumor",[[1716,4,8]],[5,1,7]]],"1720":[["Malabsorption, Diarrhea and Celiac Disease",[[1720,1,8]],[5,3,0]],["Other Enteropathies and Malabsorption Syndromes",[[1720,9,10],[1721,1,4]],[6,0,0]],["Enterocolitis – Cholera, Campylobacter and Shigella",[[1721,5,5],[1722,1,8],[1723,1,1]],[6,3,2]],["Salmonella, Yersinia and Pathogenic E. coli",[[1723,2,7],[1724,1,2]],[6,1,3]],["C. difficile Colitis and Whipple Disease",[[1724,3,8]],[3,2,3]],["Viral Gastroenteritis",[[1725,1,5]],[5,1,1]],["Parasitic Enterocolitis",[[1726,1,8]],[6,1,7]]],"1728":[["Inflammatory Bowel Disease – Pathogenesis",[[1728,1,5]],[2,3,0]],["Crohn Disease",[[1728,6,10]],[6,2,3]],["Ulcerative Colitis and Colitis-Associated Neoplasia",[[1729,1,5]],[4,3,6]],["Other Forms of Colitis",[[1729,6,8]],[2,1,4]]],"1732":[["Colorectal Adenomas and Inherited Cancer Syndromes",[[1732,1,6]],[10,5,5]],["Colorectal Adenocarcinoma",[[1733,1,7]],[5,8,6]]],"1734":[["Anal Canal Lesions",[[1734,1,1]],[2,1,0]],["Acute Appendicitis",[[1734,2,4]],[2,0,1]],["Appendiceal Tumors",[[1734,5,6]],[2,0,0]]],"1735":[["Peritonitis and Sclerosing Retroperitonitis",[[1735,1,3]],[3,0,0]],["Peritoneal Tumors",[[1735,4,4]],[1,0,0]]]}],"ch18":[2290282610,{"1802":[["Liver Injury, Repair and Fibrosis",[[1802,1,5]],[2,4,2]],["Acute and Chronic Liver Failure and Cirrhosis",[[1802,6,11],[1803,1,1]],[5,3,2]],["Portal Hypertension and Acute-on-Chronic Liver Failure",[[1803,2,7]],[9,2,0]]],"1804":[["Viral Hepatitis A and B",[[1804,1,6]],[7,3,4]],["Viral Hepatitis C, D and E",[[1804,7,8],[1805,1,3]],[5,2,0]],["Clinicopathologic Patterns of Viral Hepatitis",[[1805,4,8]],[6,5,3]],["Bacterial, Fungal and Parasitic Liver Infections",[[1805,9,10]],[3,0,0]]],"1808":[["Alcohol-Associated Liver Disease",[[1808,1,9]],[6,4,1]],["Metabolic Dysfunction-Associated Steatotic Liver Disease",[[1809,1,5]],[6,3,3]]],"1810":[["Hemochromatosis",[[1810,1,7]],[5,3,0]],["Wilson Disease",[[1810,8,10]],[2,1,0]],["α1-Antitrypsin Deficiency",[[1811,1,5]],[4,1,1]]],"1812":[["Cholestasis and Hyperbilirubinemia",[[1812,1,7]],[5,3,1]],["Biliary Obstruction, Sepsis and Hepatolithiasis",[[1812,8,10],[1813,1,2]],[4,5,1]],["Neonatal Cholestasis and Biliary Atresia",[[1813,3,6]],[4,2,3]],["Autoimmune Cholangiopathies – PBC and PSC",[[1814,1,9]],[6,5,8]]],"1816":[["Hepatic Inflow and Intrahepatic Blood Flow Disorders",[[1816,1,4]],[1,3,0]],["Hepatic Venous Outflow Obstruction and Passive Congestion",[[1816,5,12]],[4,3,1]]],"1818":[["Nonneoplastic Nodules and Benign Liver Tumors",[[1818,1,7]],[6,4,8]],["Hepatoblastoma and Hepatocellular Carcinoma",[[1819,1,6]],[8,5,1]],["Cholangiocarcinoma, Other Malignancies and Metastases",[[1819,7,11]],[7,1,2]]]}],"ch19":[769428768,{"1902":[["Acute Pancreatitis",[[1902,1,8]],[9,5,0]],["Chronic Pancreatitis",[[1903,1,5]],[6,2,1]]],"1904":[["Congenital Cysts",[[1904,1,1]],[3,0,0]],["Pseudocysts",[[1904,2,3]],[2,1,0]]],"1905":[["Cystic and Solid Pseudopapillary Neoplasms",[[1905,1,4]],[9,3,9]],["Pancreatic Ductal Adenocarcinoma",[[1906,1,8]],[6,5,3]],["Acinar Cell Carcinoma and Pancreatoblastoma",[[1906,9,10]],[2,0,0]]]}],"ch20":[3093193318,{"2002":[["Structure of the Glomerulus",[[2002,1,5]],[3,6,2]],["Pathologic Responses of the Glomerulus to Injury",[[2002,6,8]],[1,0,0]],["Pathogenesis of Glomerular Injury",[[2003,1,7],[2004,1,7]],[7,4,5]],["Nephritic Syndrome",[[2005,1,10]],[12,4,6]],["Nephrotic Syndrome",[[2006,1,8],[2007,1,8],[2008,1,8]],[21,11,18]],["Other Glomerular Diseases",[[2009,1,9]],[9,2,7]],["Glomerular Lesions Associated With Systemic Diseases",[[2010,1,7]],[9,1,7]]],"2011":[["Pyelonephritis and Urinary Tract Infection",[[2011,1,10]],[8,7,0]],["Tubulointerstitial Nephritis",[[2012,1,2]],[0,1,0]],["Tubulointerstitial Nephritis Induced by Drugs and Toxins",[[2012,3,7]],[8,1,1]],["Acute Tubular Injury/Necrosis",[[2013,1,6]],[6,3,2]],["Other Tubulointerstitial Diseases",[[2014,1,6]],[7,3,1]]],"2015":[["Nephrosclerosis",[[2015,1,6]],[5,3,0]],["Renal Artery Stenosis",[[2015,7,9]],[1,1,0]],["Thrombotic Microangiopathies",[[2016,1,7]],[3,3,1]],["Other Vascular Disorders",[[2016,8,11]],[5,1,0]]],"2017":[["Agenesis of the Kidney",[[2017,1,2]],[1,0,0]],["Hypoplasia",[[2017,3,3]],[1,0,0]],["Ectopic Kidneys and Horseshoe Kidney",[[2017,4,4]],[1,0,0]]],"2018":[["Autosomal Dominant (Adult) Polycystic Kidney Disease",[[2018,1,6]],[5,3,3]],["Autosomal Recessive (Childhood) Polycystic Kidney Disease",[[2018,7,8]],[2,1,1]],["Cystic Diseases of the Renal Medulla",[[2019,1,3]],[3,0,0]],["Multicystic Renal Dysplasia",[[2019,4,4]],[1,1,0]],["Acquired Cystic Disease",[[2019,5,5]],[2,0,0]],["Simple Cysts",[[2019,6,7]],[1,0,0]]],"2022":[["Benign Neoplasms",[[2022,1,3]],[1,0,2]],["Malignant Neoplasms",[[2022,4,10]],[15,4,9]]]}],"ch21":[662771262,{"2102":[["Bladder Anomalies, Cystitis and Metaplasia",[[2102,1,7]],[6,2,3]],["Bladder Neoplasms",[[2103,1,11]],[9,9,8]],["Bladder Outlet Obstruction",[[2104,1,2]],[4,1,0]]],"2106":[["Nonneoplastic Penile Disorders and Condyloma",[[2106,1,4]],[4,1,0]],["Penile Intraepithelial Neoplasia and Carcinoma",[[2106,5,10]],[5,3,3]]],"2107":[["Cryptorchidism",[[2107,1,4]],[3,1,3]],["Testicular Atrophy, Epididymo-Orchitis and Torsion",[[2107,5,10]],[6,2,2]],["Paratesticular Tumors and Testicular Germ Cell Tumors",[[2108,1,7],[2109,1,7]],[17,10,21]],["Sex Cord–Stromal and Other Testicular Tumors",[[2109,8,11]],[2,1,3]],["Tunica Vaginalis and Related Lesions",[[2109,12,12]],[1,0,0]]],"2110":[["Prostatitis and Benign Prostatic Hyperplasia",[[2110,1,7]],[8,4,6]],["Prostatic Adenocarcinoma",[[2111,1,6],[2112,1,5]],[13,9,9]],["Other Prostatic Tumors",[[2112,6,6]],[3,0,0]]]}],"ch22":[2984429788,{"2201":[["Infections of the Lower Genital Tract",[[2201,1,5]],[3,3,0]],["Pelvic Inflammatory Disease",[[2201,6,8]],[2,1,1]]],"2205":[["Developmental Anomalies of the Vagina",[[2205,1,2]],[2,0,0]],["Vaginal Intraepithelial Lesions and Tumors",[[2205,3,4]],[3,1,0]]],"2207":[["HPV and Cervical Intraepithelial Lesions",[[2207,1,5]],[8,4,7]],["Invasive Cervical Carcinoma, Screening, and Prevention",[[2207,6,11]],[4,3,1]]],"2214":[["",[[2214,1,2]],[4,0,2]]],"2215":[["Ovarian Structure, Nonneoplastic and Functional Cysts",[[2214,3,3],[2215,1,3]],[5,0,0]]],"2216":[["Classification of Ovarian Tumors",[[2216,1,4]],[2,2,0]],["Serous Tumors of the Ovary",[[2216,5,9]],[5,4,5]],["Mucinous and Other Epithelial Tumors of the Ovary",[[2216,10,10],[2217,1,7]],[6,3,4]],["Germ Cell Tumors of the Ovary",[[2218,1,7]],[7,5,1]],["Sex Cord–Stromal Tumors of the Ovary",[[2219,1,8]],[7,3,8]],["Metastatic Tumors of the Ovary",[[2219,9,9]],[0,0,2]]],"2222":[["Third Trimester and Peripartum Placental Disorders",[[2222,1,5]],[3,4,1]],["Preeclampsia and Eclampsia",[[2222,6,10]],[3,2,0]]],"2223":[["Hydatidiform and Invasive Moles",[[2223,1,5]],[5,3,3]],["Gestational Choriocarcinoma and Extravillous Trophoblastic Tumors",[[2223,6,9]],[4,3,3]]]}],"ch23":[3033404858,{"2301":[["Disorders of Development",[[2301,1,2]],[2,1,0]],["Clinical Presentations of Breast Disease",[[2301,3,3]],[3,1,0]]],"2302":[["Acute Mastitis and Squamous Metaplasia of Lactiferous Ducts",[[2302,1,3]],[2,1,1]],["Duct Ectasia and Fat Necrosis",[[2302,4,7]],[2,1,1]],["Lymphocytic Mastopathy and Granulomatous Mastitis",[[2302,8,10]],[3,0,4]]],"2303":[["Fibrocystic Changes and Proliferations Without Atypia",[[2303,1,6]],[8,6,3]],["Atypical Hyperplasia and Precursor Lesions",[[2303,7,10]],[5,2,5]]],"2304":[["Ductal Carcinoma in Situ",[[2304,1,4]],[7,2,2]],["Lobular Carcinoma in Situ",[[2304,5,8]],[4,1,2]]],"2305":[["Epidemiology and Risk Factors",[[2305,1,5]],[4,3,2]],["Pathogenesis of Familial and Sporadic Breast Cancer",[[2306,1,7]],[7,5,8]],["Histologic Types and Clinical Presentation",[[2307,1,6]],[11,4,12]],["Staging, Prognostic and Predictive Factors",[[2307,7,10]],[9,2,7]],["Management and Male Breast Cancer",[[2308,1,3]],[6,2,5]]],"2309":[["Intralobular Stromal Tumors",[[2309,1,7]],[6,4,4]],["Interlobular Stromal Tumors",[[2309,8,9]],[2,0,4]]]}],"ch24":[3231409475,{"2403":[["Pituitary Neuroendocrine Tumors and Lactotroph PitNETs",[[2403,1,8]],[6,6,5]],["Somatotroph, Corticotroph, and Other Pituitary Tumors",[[2404,1,9]],[5,1,1]]],"2410":[["Hashimoto and Painless Thyroiditis",[[2410,1,8]],[4,2,2]],["Subacute Granulomatous and Riedel Thyroiditis",[[2410,9,12]],[3,1,3]]],"2413":[["Thyroid Nodules and Follicular Adenoma",[[2413,1,4]],[3,2,0]],["Molecular Pathogenesis, Papillary and Follicular Carcinomas",[[2413,5,10],[2414,1,1]],[10,4,12]],["Follicular-Patterned Tumors and Other Thyroid Carcinomas",[[2414,2,7]],[11,2,5]]],"2416":[["Primary Hyperparathyroidism",[[2416,1,7]],[6,4,8]],["Secondary Hyperparathyroidism",[[2416,8,11]],[1,0,2]]],"2419":[["Diabetes Mellitus: Diagnosis and Classification",[[2419,1,7]],[1,2,0]],["Insulin Secretion and Signaling",[[2419,8,9],[2420,1,2]],[3,4,0]],["Type 1 Diabetes Mellitus",[[2420,3,5]],[3,1,0]],["Type 2 Diabetes Mellitus",[[2420,6,10]],[3,2,1]],["Monogenic Diabetes and Diabetes in Pregnancy",[[2421,1,3]],[3,2,1]],["Clinical Features and Acute Complications of Diabetes",[[2421,4,7]],[4,1,0]],["Chronic Complications of Diabetes",[[2421,8,11],[2422,1,7]],[10,6,4]]],"2424":[["Adrenal Cortex and Cushing Syndrome",[[2424,1,1],[2425,1,6],[2426,1,2]],[9,5,2]],["Hyperaldosteronism",[[2426,3,6]],[5,2,0]],["Adrenogenital Syndromes",[[2427,1,5]],[5,1,1]],["Acute Adrenocortical Insufficiency and Addison Disease",[[2428,1,9]],[7,4,2]],["Secondary Adrenocortical Insufficiency",[[2428,10,11]],[1,0,0]],["Adrenocortical Neoplasms and Other Lesions",[[2429,1,4]],[7,4,2]]],"2431":[["Overview and MEN Type 1",[[2431,1,3]],[4,0,3]],["MEN Types 2 and 4",[[2432,1,2]],[4,1,0]]]}],"ch25":[1471499560,{"2502":[["Freckles and Lentigines",[[2502,1,4]],[3,0,0]],["Melanocytic and Dysplastic Nevi",[[2502,5,9]],[4,6,2]],["Melanoma",[[2503,1,7]],[6,2,2]]],"2504":[["Seborrheic Keratosis",[[2504,1,3]],[2,1,1]],["Acanthosis Nigricans",[[2504,4,5]],[2,0,0]],["Fibroepithelial Polyps and Epithelial Cysts",[[2504,6,8]],[3,0,0]]],"2506":[["Actinic Keratosis and Squamous Cell Carcinoma",[[2506,1,5]],[7,2,1]],["Basal Cell and Merkel Cell Carcinomas",[[2506,6,10]],[5,3,2]]],"2507":[["Benign Fibrous Histiocytoma",[[2507,1,2]],[3,1,0]],["Dermatofibrosarcoma Protuberans",[[2507,3,4]],[3,1,0]]],"2508":[["Mycosis Fungoides",[[2508,1,2]],[2,1,0]],["Mastocytosis",[[2508,3,4]],[3,1,2]]],"2509":[["Ichthyosis",[[2509,1,2]],[1,1,0]],["Acute Inflammatory Dermatoses",[[2509,3,9]],[6,4,1]]],"2510":[["Psoriasis",[[2510,1,2]],[8,1,0]],["Seborrheic Dermatitis",[[2510,3,4]],[1,0,0]],["Lichen Planus",[[2510,5,7]],[4,1,0]]],"2511":[["Inflammatory Blistering Diseases",[[2511,1,8]],[6,7,9]],["Noninflammatory Blistering Diseases",[[2511,9,11]],[1,3,4]]],"2512":[["Acne Vulgaris",[[2512,1,2]],[3,1,0]],["Rosacea",[[2512,3,4]],[1,0,0]]],"2514":[["Viral Infections",[[2514,1,5]],[5,2,2]],["Bacterial and Superficial Fungal Infections",[[2514,6,9]],[6,1,0]]]}],"ch26":[3961245409,{"2603":[["Osteopenia, Osteoporosis, Osteomalacia, and Rickets",[[2603,1,6]],[5,3,1]],["Hyperparathyroidism and Renal Osteodystrophy",[[2603,7,9],[2604,1,2]],[3,2,0]],["Paget Disease of Bone",[[2604,3,5]],[4,2,1]]],"2608":[["Bone-Forming Tumors",[[2608,1,6]],[8,4,2]],["Cartilage-Forming Tumors",[[2609,1,10]],[6,3,1]],["Ewing Sarcoma, Giant Cell Tumor, and Tumor-Like Lesions",[[2610,1,6],[2611,1,6]],[10,6,15]],["Metastatic Tumors of Bone",[[2611,7,8]],[3,0,5]]],"2613":[["Osteoarthritis",[[2613,1,3]],[3,4,1]],["Rheumatoid and Juvenile Idiopathic Arthritis",[[2613,4,9]],[5,5,1]],["Seronegative Spondyloarthropathies",[[2614,1,2]],[4,0,0]],["Infectious Arthritis",[[2614,3,6]],[4,0,0]],["Crystal-Induced Arthritis",[[2615,1,9]],[7,5,2]]]}],"ch27":[2159300413,{"2701":[["Types and Patterns of Peripheral Neuropathy",[[2701,1,4]],[3,4,1]],["Inflammatory and Vasculitic Neuropathies",[[2701,5,10]],[4,2,3]],["Infectious Neuropathies",[[2702,1,2]],[2,0,0]],["Diabetic, Metabolic, and Other Acquired Neuropathies",[[2702,3,7],[2703,1,2]],[9,1,1]],["Inherited Neuropathies",[[2703,3,6]],[1,1,0]]],"2704":[["Myasthenia Gravis and Lambert-Eaton Myasthenic Syndrome",[[2704,1,4]],[4,0,0]],["Congenital Myasthenic Syndromes and Toxin-Mediated Disorders",[[2704,5,7]],[2,0,0]]],"2705":[["Atrophy, Neurogenic Changes, and Myopathic Changes",[[2705,1,4]],[5,3,2]],["Inflammatory, Toxic, and Metabolic Myopathies",[[2706,1,8],[2707,1,2]],[7,2,2]],["Congenital Myopathies and Muscular Dystrophies",[[2707,3,11],[2708,1,1]],[6,3,3]],["Channelopathies, Metabolic and Mitochondrial Myopathies",[[2708,2,8]],[4,1,2]]],"2709":[["Neurofibromatosis",[[2709,1,3]],[1,0,2]],["Schwannoma and Neurofibroma",[[2709,4,8]],[2,1,3]],["Malignant and Other Peripheral Nerve Sheath Tumors",[[2709,9,12]],[1,0,0]]]}],"ch28":[1232037377,{"2801":[["Neuronal Injury",[[2801,1,3]],[2,1,4]],["Glial Cells and Their Reactions",[[2801,4,8]],[3,2,6]]],"2802":[["Cerebral Edema and Hydrocephalus",[[2802,1,3]],[5,2,0]],["Raised Intracranial Pressure and Herniation",[[2802,4,6]],[4,2,0]]],"2803":[["Neural Tube Defects",[[2803,1,4]],[1,1,1]],["Forebrain Anomalies",[[2803,5,6]],[2,1,1]],["Posterior Fossa Anomalies, Syringomyelia, and Hydromyelia",[[2803,7,10]],[4,1,2]]],"2804":[["Hypoxia, Focal Ischemia, and Infarction",[[2804,1,1],[2805,1,8]],[11,4,2]],["Global Hypoxic-Ischemic Injury",[[2805,9,11]],[2,1,1]],["Intracerebral and Subarachnoid Hemorrhage",[[2806,1,7]],[7,4,4]],["Vascular Malformations",[[2806,8,10]],[2,1,0]],["Vascular Dementia",[[2806,11,12]],[1,0,0]]],"2807":[["Skull Fractures and Parenchymal Injuries",[[2807,1,7]],[5,1,0]],["Traumatic Vascular Injuries",[[2808,1,4]],[5,4,1]],["Chronic Traumatic Encephalopathy and Spinal Cord Injury",[[2808,5,8]],[1,0,0]]],"2810":[["Acute Meningitis",[[2810,1,4]],[6,2,2]],["Focal Suppurative Infections",[[2810,5,7]],[3,1,0]],["Chronic Bacterial Meningoencephalitis",[[2811,1,5]],[5,0,0]],["Arboviral and Herpesvirus Infections",[[2812,1,6]],[5,2,2]],["Poliomyelitis, Rabies, and Subacute Sclerosing Panencephalitis",[[2812,7,8],[2813,1,3]],[3,1,1]],["HIV Encephalitis and Progressive Multifocal Leukoencephalopathy",[[2813,4,7]],[3,2,4]],["Fungal and Parasitic Infections",[[2813,8,11]],[4,2,1]]],"2814":[["Multiple Sclerosis",[[2814,1,7]],[3,2,3]],["Neuromyelitis Optica and Other Demyelinating Diseases",[[2814,8,11]],[4,0,1]]],"2815":[["Neurodegeneration and Prion Diseases",[[2815,1,6]],[4,3,2]],["Alzheimer Disease",[[2816,1,7]],[5,4,8]],["Frontotemporal Lobar Degeneration",[[2817,1,5]],[3,1,2]],["Parkinson Disease and Dementia With Lewy Bodies",[[2817,6,10]],[3,1,6]],["Atypical Parkinsonian Syndromes",[[2818,1,5]],[2,1,0]],["Huntington Disease",[[2818,6,9]],[2,1,2]],["Spinocerebellar Degenerations",[[2819,1,3]],[2,0,0]],["Amyotrophic Lateral Sclerosis and Other Motor Neuron Diseases",[[2819,4,10]],[3,1,3]]],"2820":[["Neuronal Storage Diseases and Leukodystrophies",[[2820,1,3]],[3,1,0]],["Mitochondrial Encephalomyopathies",[[2820,4,6]],[1,0,0]]],"2821":[["Vitamin Deficiencies",[[2821,1,3]],[3,0,3]],["Metabolic Disturbances and Toxic Injuries",[[2821,4,7]],[2,1,3]]],"2822":[["Astrocytic Gliomas",[[2822,1,6]],[7,4,6]],["Oligodendroglioma and Pilocytic Astrocytoma",[[2822,7,7],[2823,1,3]],[6,2,6]],["Ependymal, Choroid Plexus, Neuronal, and Glioneuronal Tumors",[[2823,4,8]],[5,1,2]],["Embryonal Tumors",[[2824,1,3]],[2,1,0]],["Primary CNS Lymphoma",[[2824,4,5]],[2,0,1]],["Meningiomas",[[2824,6,8]],[4,1,3]],["Metastatic Tumors and Paraneoplastic Syndromes",[[2824,9,10],[2825,1,2]],[3,0,2]],["Familial Tumor Syndromes",[[2825,3,8]],[6,0,8]]]}],"ch29":[249469415,{"2901":[["Proptosis and Orbital Inflammation",[[2901,1,3]],[4,2,0]],["Orbital Neoplasms",[[2901,4,5]],[0,0,0]]],"2903":[["Nonneoplastic Conjunctival Lesions",[[2903,1,3]],[4,2,0]],["Conjunctival Neoplasms",[[2903,4,5]],[1,1,0]]],"2904":[["Scleral Disorders, Keratitis, and Corneal Ulcers",[[2904,1,3]],[1,2,0]],["Corneal Degenerations and Dystrophies",[[2904,4,7]],[5,2,0]]],"2905":[["Cataract and Anterior Segment Inflammation",[[2905,1,3]],[4,1,0]],["Glaucoma",[[2905,4,7]],[2,1,0]]],"2906":[["Uveitis",[[2906,1,2]],[2,1,0]],["Uveal Neoplasms",[[2906,3,6]],[3,1,0]]],"2907":[["Retinitis and Endophthalmitis",[[2907,1,3]],[0,2,0]],["Retinal Detachment and Vascular Diseases",[[2907,4,10]],[10,7,0]],["Macular Degeneration and Other Retinal Degenerations",[[2908,1,3]],[4,2,0]],["Retinal Neoplasms",[[2908,4,7]],[4,1,1]]],"2909":[["Anterior Ischemic Optic Neuropathy and Papilledema",[[2909,1,2]],[2,1,0]],["Glaucomatous Optic Neuropathy",[[2909,3,4]],[2,1,0]],["Other Optic Neuropathies and Optic Neuritis",[[2909,5,7]],[1,0,0]]]}]},"labels":{"1002":"Prematurity, Fetal Growth Restriction and Neonatal Complications","1102":"Vascular Anomalies and Responses to Injury","1312":"Hodgkin Lymphoma and Principles of Lymphoid Neoplasia","2214":"Fallopian Tubes","1109":"Vasculitis","1112":"Vasospasm, Veins and Lymphatics","1220":"Cardiac Transplantation and Devices","1501":"Congenital Anomalies, Atelectasis and Pulmonary Edema","301":"Overview of Inflammation: Definitions and General Features","105":"Cellular Metabolism and Mitochondrial Function"},"summary":{"108":[[2,3,4,6],[3,2]],"203":[[2,3,5],[8]],"301":[[2,4,7],[4,7]],"303":[[2,5,6],[3,6]],"305":[[1,3,7],[1,7]],"307":[[1,3,5],[5,7]],"404":[[2,5,7],[4,5]],"406":[[2,5,7],[2,7]],"407":[[1,2,4],[4]],"408":[[2,4,7],[2,4]],"409":[[2,4,5,8],[4,8]],"504":[[2,5],[5]],"505":[[2,3],[2]],"507":[[2,5],[3]],"508":[[2,6],[5]],"510":[[3,6],[3]],"517":[[2,4,8],[4]],"605":[[1,3,6],[3]],"608":[[2,4,6],[9]],"609":[[1,3,5],[3]],"611":[[5,6,9],[6]],"620":[[3,4,6],[6]],"622":[[1,8],[5]],"625":[[1,6],[4]],"628":[[2,5],[5]],"704":[[4,7],[7]],"706":[[7,10],[10]],"712":[[2,6],[8]],"715":[[3,7],[5]],"717":[[2,8],[2]],"720":[[2,7,9],[7]],"801":[[3,5,9],[3]],"802":[[2,3,6],[6]],"804":[[3,5,6],[4]],"806":[[1,4,5],[4]],"807":[[2,5],[5]],"808":[[2,3,6],[6]],"810":[[1,4,8],[8]],"812":[[2,5,8],[8]],"813":[[3,6,8],[6]],"814":[[2,4],[6]],"816":[[1,4],[3]],"817":[[2,4],[5]],"818":[[3,10],[10]],"819":[[3,8],[11]],"820":[[4,9],[9]],"821":[[3,8],[8]],"824":[[3,6],[3]],"826":[[4,9],[9]],"908":[[5,7],[5]],"914":[[3,7],[7]],"915":[[3,6],[6]],"1001":[[2,5,8],[3]],"1002":[[2,5,10],[2]],"1004":[[2,5,7],[8]],"1005":[[1,3,6],[6]],"1102":[[1,2,5],[5]],"1103":[[6,9,11],[11]],"1105":[[4,6,8],[6]],"1108":[[1,5,9],[10]],"1109":[[2,6,9],[6]],"1110":[[3,5,8],[7]],"1112":[[1,4,6],[4]],"1201":[[2,3,6],[3]],"1207":[[1,7],[7]],"1210":[[2,4,8],[2]],"1211":[[1,6,7],[6]],"1212":[[1,3],[4]],"1213":[[5,7,8],[8]],"1214":[[3,4,7],[7]],"1215":[[2,7,10],[5]],"1216":[[2,5,6],[8]],"1217":[[3,8,10],[8]],"1218":[[1,3,5],[5]],"1219":[[1,3,5],[3]],"1220":[[1,2,4],[2]],"1303":[[1,6,9],[7]],"1305":[[3,5,9],[8]],"1306":[[1,6,8],[8]],"1308":[[2,3],[8]],"1311":[[1,2,4],[7]],"1312":[[3,5,7],[5]],"1313":[[2,5,7],[5]],"1315":[[2,6],[6]],"1316":[[2,5,9],[8]],"1401":[[3,5,7],[5]],"1403":[[2,4,6],[2]],"1407":[[1,3,7],[3]],"1408":[[1,2,6],[6]],"1411":[[1,5,8],[8]],"1412":[[2,5,8],[5]],"1414":[[2,4,8],[9]],"1501":[[2,4],[3]],"1505":[[2,6],[8]],"1509":[[1,5],[7]],"1510":[[1,4,7],[7]],"1511":[[3,7,10],[8]],"1512":[[3,6],[6]],"1513":[[2,6],[6]],"1517":[[2,9],[9]],"1522":[[4,8],[8]],"1524":[[1,6],[6]],"1608":[[2,3],[3]],"1612":[[2,6,8],[12]],"1707":[[1,4,6],[6]],"1711":[[4,7],[7]],"1712":[[1,5,8],[1]],"1715":[[5,4,7],[4]],"1716":[[2,5],[5]],"1720":[[1,4],[10]],"1721":[[2,5],[2]],"1723":[[2,4],[6]],"1724":[[2,4],[6]],"1728":[[2,7],[2]],"1729":[[2,7],[7]],"1734":[[1,5],[3]],"1735":[[1,4],[4]],"1802":[[2,7],[8]],"1803":[[2,6],[3]],"1804":[[3,7],[7]],"1805":[[2,9],[7]],"1810":[[1,8],[9]],"1812":[[7,8],[7]],"1813":[[1,3],[3]],"1816":[[2,5,10],[8]],"1819":[[2,5,7],[8]],"1904":[[1,2],[2]],"1906":[[2,5,9],[9]],"2002":[[2,6,7],[6]],"2012":[[1,3,6],[3]],"2015":[[2,5,7],[7]],"2016":[[3,5,8],[1]],"2017":[[2,4],[4]],"2018":[[2,7],[7]],"2019":[[1,4,5],[5]],"2022":[[1,4,9],[4]],"2106":[[3,5,8],[7]],"2107":[[1,6,9],[8]],"2109":[[2,7,9],[10]],"2112":[[1,2,6],[3]],"2201":[[3,5,7],[6]],"2205":[[2,3],[4]],"2207":[[3,5,7],[5]],"2214":[[1,3],[2]],"2216":[[2,8,10],[10]],"2219":[[2,5,9],[8]],"2222":[[3,5,7],[3]],"2223":[[3,7,9],[6]],"2301":[[1,3,3],[3]],"2302":[[2,5,9],[10]],"2303":[[3,5,8],[8]],"2304":[[3,6],[8]],"2307":[[2,4,9],[4]],"2309":[[3,6,8],[8]],"2410":[[3,9],[12]],"2413":[[3,6,8],[10]],"2414":[[3,5],[7]],"2416":[[4,6,9],[11]],"2419":[[2,3,8],[2]],"2420":[[2,4,9],[6]],"2421":[[1,6,9],[7]],"2426":[[1,3],[4]],"2428":[[4,6,10],[10]],"2502":[[3,5,8],[7]],"2504":[[2,4,6],[8]],"2506":[[4,7,9],[10]],"2507":[[1,3],[4]],"2508":[[1,3],[4]],"2509":[[2,6,8],[7]],"2510":[[1,3,5],[7]],"2511":[[4,6,9],[5]],"2512":[[1,3],[4]],"2514":[[3,8],[8]],"2603":[[3,6,8],[8]],"2604":[[1,4],[4]],"2611":[[3,5,7],[4]],"2613":[[2,6,9],[9]],"2614":[[1,3,5],[4]],"2701":[[3,8,10],[3]],"2702":[[1,4,6],[4]],"2703":[[1,4,5],[4]],"2704":[[2,4,5],[7]],"2707":[[2,3,8],[10]],"2708":[[1,4,7],[4]],"2709":[[2,7,10],[12]],"2801":[[2,5,6],[8]],"2802":[[2,3,5],[5]],"2803":[[3,6,8],[8]],"2805":[[3,6,10],[6]],"2806":[[2,6,9],[10]],"2808":[[2,5,7],[2]],"2810":[[2,4,7],[7]],"2812":[[2,5,7],[8]],"2813":[[2,7,9],[9]],"2814":[[4,8,10],[11]],"2817":[[3,8],[10]],"2818":[[3,4,7],[8]],"2819":[[2,5,9],[10]],"2820":[[3,5],[3]],"2821":[[1,4],[7]],"2822":[[4,5,7],[7]],"2823":[[2,5,8],[8]],"2824":[[2,4,9],[7]],"2825":[[1,4,6],[8]],"2901":[[1,2,4],[4]],"2903":[[2,3,4],[4]],"2904":[[2,4,6],[6]],"2905":[[2,3,5],[5]],"2906":[[2,3,4],[4]],"2907":[[2,7,9],[8]],"2908":[[1,3,5],[7]],"2909":[[1,3,5],[7]],"204":[[1,2,4],[1,3]],"316":[[1,3,4],[3,4]],"512":[[1,5],[5]],"617":[[1,3],[3]],"626":[[1,6],[2]]}};
