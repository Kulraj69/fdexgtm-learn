const h1=document.querySelector('h1');if(h1)h1.innerHTML=h1.textContent.split(' ').map((w,i)=>`<span class="word" style="animation-delay:${i*60}ms">${w}</span>`).join(' ');
document.querySelectorAll('section,.loop,.panel,.step,.course').forEach((el,i)=>{el.classList.add('reveal');el.style.transitionDelay=(i%4*60)+'ms'});
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.1});
document.querySelectorAll('.reveal').forEach(el=>io.observe(el));
addEventListener('scroll',()=>{const d=document.documentElement,p=d.scrollTop/Math.max(1,d.scrollHeight-innerHeight)*100;document.getElementById('scrollbar').style.width=p+'%';document.querySelector('header').classList.toggle('scrolled',d.scrollTop>10)},{passive:true});
