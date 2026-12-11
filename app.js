let homeCategory='Hot';
function renderSongs(target,filter='',category='Hot'){
 const host=$(target);if(!host)return;host.innerHTML='';
 const matches=songs.filter(s=>(s.title+' '+s.artist+' '+s.tag).toLowerCase().includes(filter.toLowerCase())&&(category==='Hot'?s.tag==='Hot':category==='AI Tuner'?true:category==='Official'?s.tag==='Official':s.tag==='Original Songs'));
 if(!matches.length){host.innerHTML='<div class="empty-card"><b>No songs in this section yet</b><p>Try another category or search.</p></div>';return}
 matches.forEach((s,i)=>{
  const el=document.createElement('div');el.className='song starmaker-song';
  const art=document.createElement('div');art.className='song-art';art.textContent=['♫','🎹','🎤','🎼'][i%4];
  const info=document.createElement('div');info.className='song-info';
  const title=document.createElement('b');title.textContent=s.title;
  const artist=document.createElement('div');artist.className='song-artist';artist.textContent=s.artist;
  const meta=document.createElement('small');meta.textContent='🔥 Popular · '+s.count+' recordings';
  info.append(title,artist,meta);
  const button=document.createElement('button');button.textContent='Sing';button.onclick=()=>{selected=s;$('#selectedTitle').textContent=s.title;$('#selectedArtist').textContent=s.artist;showTab('sing')};
  el.append(art,info,button);host.append(el);
 });
}
function showTab(name){$('.page').forEach(p=>p.classList.toggle('active',p.id==='page-'+name));$('.tab').forEach(t=>t.classList.toggle('active',t.dataset.tab===name));window.scrollTo({top:0,behavior:'smooth'})}
$('[data-tab]').forEach(b=>b.addEventListener('click',()=>showTab(b.dataset.tab)));$('#profileBtn')?.addEventListener('click',()=>showTab('profile'));
$('#songSearch').addEventListener('input',e=>renderSongs('#homeSongs',e.target.value,homeCategory));$('#discoverSearch').addEventListener('input',e=>renderSongs('#discoverSongs',e.target.value));
$('.music-category').forEach(btn=>btn.addEventListener('click',()=>{$('.music-category').forEach(x=>x.classList.toggle('active',x===btn));homeCategory=btn.dataset.musicCategory;renderSongs('#homeSongs',$('#songSearch').value,homeCategory)}));
renderSongs('#homeSongs');renderSongs('#discoverSongs');

const songs=[{title:'Morning Raag',artist:'Sargam Studio',tag:'Hot',count:'1.2k',badge:'Points'},{title:'Acoustic Feel',artist:'Sargam Studio',tag:'Hot',count:'850',badge:'Points'},{title:'Easy Melody',artist:'Sargam Studio',tag:'Hot',count:'620',badge:'Points'},{title:'Sunrise Harmony',artist:'Sargam Studio',tag:'Official',count:'430',badge:'Points'},{title:'Original Vocal Practice',artist:'Sargam Studio',tag:'Original Songs',count:'120',badge:'Original'}]
