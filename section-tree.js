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
