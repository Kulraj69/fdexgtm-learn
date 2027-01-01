// Interactive roadmap: click node -> brief/build, status done/learning/skipped, localStorage progress.
(function(){
  var tree=document.querySelector('[data-tree]');
  function key(slug){return 'ff-roadmap-'+slug}
  function load(slug){try{return JSON.parse(localStorage.getItem(key(slug))||'{}')}catch(e){return{}}}
  function save(slug,s){try{localStorage.setItem(key(slug),JSON.stringify(s))}catch(e){}}
  // Hub cards: show saved progress
  document.querySelectorAll('[data-roadmap-card]').forEach(function(card){
    var slug=card.getAttribute('data-roadmap-card'),s=load(slug);
    var total=24; // 6 stages + 18 topics per roadmap
    var done=Object.values(s).filter(function(v){return v==='done'||v==='skipped'}).length;
    var pct=Math.round(done/total*100);
    var p=card.querySelector('[data-pct]'),b=card.querySelector('[data-bar]');
    if(p)p.textContent=pct+'%'; if(b)b.style.width=pct+'%';
  });
  if(!tree)return;
  var slug=tree.getAttribute('data-tree'),state=load(slug),current=null;
  var nodes=[].slice.call(tree.querySelectorAll('.node'));
  var detail=document.querySelector('[data-detail]');
  function paint(){
    var c={done:0,learning:0,skipped:0};
    nodes.forEach(function(n){var v=state[n.getAttribute('data-node')];n.classList.remove('done','learning','skipped');if(v){n.classList.add(v);c[v]++}});
    var done=c.done+c.skipped,pct=nodes.length?Math.round(done/nodes.length*100):0;
    var counts=document.querySelector('[data-counts]'),p=document.querySelector('.rm-progress [data-pct]'),b=document.querySelector('.rm-progress [data-bar]');
    if(counts)counts.textContent=c.done+' done · '+c.learning+' learning · '+c.skipped+' skipped · '+nodes.length+' nodes';
    if(p)p.textContent=pct+'%'; if(b)b.style.width=pct+'%';
  }
  nodes.forEach(function(n){n.addEventListener('click',function(){
    current=n;nodes.forEach(function(x){x.classList.toggle('selected',x===n)});
    detail.querySelector('[data-d-title]').textContent=n.getAttribute('data-title');
    detail.querySelector('[data-d-brief]').textContent=n.getAttribute('data-brief');
    detail.querySelector('[data-d-build]').textContent=n.getAttribute('data-build');
    if(innerWidth<900)detail.scrollIntoView({behavior:'smooth',block:'nearest'});
  })});
  detail.querySelectorAll('[data-set]').forEach(function(btn){btn.addEventListener('click',function(){
    if(!current)return;var v=btn.getAttribute('data-set'),id=current.getAttribute('data-node');
    if(v)state[id]=v;else delete state[id];save(slug,state);paint();
  })});
  var reset=document.querySelector('[data-reset]');
  if(reset)reset.addEventListener('click',function(){state={};save(slug,state);paint()});
  var share=document.querySelector('[data-share]');
  if(share)share.addEventListener('click',function(){
    var c={done:0,learning:0,skipped:0};Object.values(state).forEach(function(v){if(c[v]!==undefined)c[v]++});
    var txt=document.title+': '+c.done+' done, '+c.learning+' learning, '+c.skipped+' skipped of '+nodes.length+' nodes — '+location.href;
    if(navigator.clipboard)navigator.clipboard.writeText(txt);
    share.textContent='Copied ✓';setTimeout(function(){share.textContent='Copy progress summary'},1600);
  });
  paint();
})();
