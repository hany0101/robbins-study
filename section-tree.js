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
   <span class="home-sec-num">${n}.</span><span class="tree-title">${escapeHtml(group)}</span><small>${links.length||items.length}개 항목</small><span class="tree-arrow" aria-hidden="true"></span>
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
