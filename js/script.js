const menuToggle=document.getElementById('menuToggle');
const navigation=document.getElementById('navigation');
menuToggle.addEventListener('click',()=>{const open=navigation.classList.toggle('open');menuToggle.setAttribute('aria-expanded',String(open));});
navigation.querySelectorAll('a').forEach(link=>link.addEventListener('click',()=>{navigation.classList.remove('open');menuToggle.setAttribute('aria-expanded','false');}));
const progress=document.getElementById('progress');
const navLinks=[...document.querySelectorAll('.nav-link')];
const sections=[...document.querySelectorAll('main section[id]')];
function onScroll(){const max=document.documentElement.scrollHeight-innerHeight;progress.style.width=(max>0?scrollY/max*100:0)+'%';let current='home';sections.forEach(section=>{if(scrollY>=section.offsetTop-150)current=section.id;});navLinks.forEach(link=>link.classList.toggle('active',link.getAttribute('href')==='#'+current));}
window.addEventListener('scroll',onScroll,{passive:true});onScroll();
const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('visible');observer.unobserve(entry.target);}}),{threshold:.12});
document.querySelectorAll('.reveal').forEach(el=>observer.observe(el));
document.querySelectorAll('.timeline-trigger').forEach(button=>button.addEventListener('click',()=>{const item=button.closest('.timeline-item');const opening=!item.classList.contains('open');document.querySelectorAll('.timeline-item').forEach(other=>{other.classList.remove('open');other.querySelector('.timeline-trigger').setAttribute('aria-expanded','false');});if(opening){item.classList.add('open');button.setAttribute('aria-expanded','true');}}));
const photos=[
 ['assets/images/activity-01.jpg','Field visit and interaction at Rebala Gram Sachivalayam'],
 ['assets/images/activity-02.jpg','Community interaction during the drinking-water field study'],
 ['assets/images/activity-03.jpg','Observation of a public water facility'],
 ['assets/images/activity-04.jpg','Community visit and field documentation'],
 ['assets/images/activity-05.jpg','Observation of the overhead water storage facility']
];
const lightbox=document.getElementById('lightbox'),lightboxImage=document.getElementById('lightboxImage'),lightboxCaption=document.getElementById('lightboxCaption');let activePhoto=0;
function showPhoto(index){activePhoto=(index+photos.length)%photos.length;lightboxImage.src=photos[activePhoto][0];lightboxImage.alt=photos[activePhoto][1];lightboxCaption.textContent=photos[activePhoto][1];}
function closePhoto(){lightbox.classList.remove('show');lightbox.setAttribute('aria-hidden','true');document.body.style.overflow='';}
document.querySelectorAll('.gallery-card').forEach(card=>card.addEventListener('click',()=>{showPhoto(Number(card.dataset.index));lightbox.classList.add('show');lightbox.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';}));
document.getElementById('lightboxClose').addEventListener('click',closePhoto);
document.getElementById('lightboxPrev').addEventListener('click',()=>showPhoto(activePhoto-1));
document.getElementById('lightboxNext').addEventListener('click',()=>showPhoto(activePhoto+1));
lightbox.addEventListener('click',event=>{if(event.target===lightbox)closePhoto();});
document.addEventListener('keydown',event=>{if(!lightbox.classList.contains('show'))return;if(event.key==='Escape')closePhoto();if(event.key==='ArrowLeft')showPhoto(activePhoto-1);if(event.key==='ArrowRight')showPhoto(activePhoto+1);});
