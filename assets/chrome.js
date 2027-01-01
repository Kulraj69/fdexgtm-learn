// One shared, accessible site navigation. Existing links remain if JS is disabled.
(function(){
  var nav=document.querySelector('nav.topnav')||document.querySelector('header nav[aria-label="Main"]');
  if(!nav||nav.dataset.ffNav)return;
  nav.dataset.ffNav='1'; nav.classList.add('ff-nav','topnav');nav.setAttribute('aria-label','Main navigation');
  var existing=nav.querySelector('.auth-slot');
  var brand=document.createElement('a');brand.href='/';brand.className='brand';brand.append('frontier',Object.assign(document.createElement('span'),{textContent:'·'}),'fieldwork');
  var links=document.createElement('div');links.className='navlinks';
  var p=location.pathname;
  var items=[['Courses','/courses/',/^\/(?:courses|fde|gtm|ai|inference|research|cirq|topics)(?:\/|$)/],['Roadmap','/roadmap/',/^\/roadmap(?:\/|$)/],['Resources','/resources/',/^\/resources(?:\/|$)/],['Search','/search/',/^\/search(?:\/|$)/],['Playground','/playground/',/^\/playground(?:\/|$)/],['About','/about/',/^\/(?:about|faq)(?:\/|$)/]];
  items.forEach(function(item){var a=document.createElement('a');a.className='navlink';a.href=item[1];a.textContent=item[0];if(item[2].test(p)){a.classList.add('is-active');if(p===item[1])a.setAttribute('aria-current','page');else a.setAttribute('aria-current','location')}links.append(a)});
  if(existing)links.append(existing);
  nav.replaceChildren(brand,links);
  // Modern homepage puts nav inside a wrapper; nav itself now holds the shared width.
  if(nav.parentElement&&nav.parentElement.classList.contains('wrap')&&nav.parentElement.parentElement.tagName==='HEADER'){
    nav.parentElement.parentElement.classList.add('ff-header');
  }
})();
