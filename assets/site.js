// Apply shared chrome to current and future editorial pages.
(function(){if(!document.querySelector('script[src="/assets/chrome.js"]')){const s=document.createElement('script');s.src='/assets/chrome.js';document.head.appendChild(s)}})();
const h1=document.querySelector('h1');if(h1)h1.innerHTML=h1.textContent.split(' ').map((w,i)=>`<span class="word" style="animation-delay:${i*60}ms">${w}</span>`).join(' ');
document.querySelectorAll('section,.loop,.panel,.step,.course').forEach((el,i)=>{el.classList.add('reveal');el.style.transitionDelay=(i%4*60)+'ms'});
const io=typeof IntersectionObserver==="function"?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.1}):null;
document.querySelectorAll('.reveal').forEach(el=>io?io.observe(el):el.classList.add('in'));
addEventListener('scroll',()=>{const d=document.documentElement,p=d.scrollTop/Math.max(1,d.scrollHeight-innerHeight)*100;const bar=document.getElementById('scrollbar');if(bar)bar.style.width=p+'%';const header=document.querySelector('header');if(header)header.classList.toggle('scrolled',d.scrollTop>10)},{passive:true});

// Editorial course landing pages must lead to real lessons, not just summaries.
(function(){
 const full={'forward-deployed-engineering':'/fde/','gtm-engineering':'/gtm/','research-animated':'/research/','ai-engineering':'/ai/','inference-engineering':'/inference/','quantum-computing-cirq':'/cirq/'};
 const match=location.pathname.match(/^\/courses\/([^/]+)\/?$/);if(!match||!full[match[1]])return;
 const hero=document.querySelector('main .hero');if(!hero||hero.querySelector('[data-full-course]'))return;
 const row=document.createElement('p');row.className='link-list';const a=document.createElement('a');a.className='cta';a.href=full[match[1]];a.textContent='Open full learning track →';a.dataset.fullCourse='1';row.append(a);
 if(match[1]==='ai-engineering'){const r=document.createElement('a');r.href='/resources/tinylm/';r.textContent='TinyLM training study →';row.append(r)}
 hero.append(row);
})();
