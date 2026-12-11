
const songs=[{title:'Morning Raag',artist:'Sargam Studio',tag:'Hot',count:'1.2k',badge:'Points'},{title:'Acoustic Feel',artist:'Sargam Studio',tag:'Hot',count:'850',badge:'Points'},{title:'Easy Melody',artist:'Sargam Studio',tag:'Hot',count:'620',badge:'Points'},{title:'Sunrise Harmony',artist:'Sargam Studio',tag:'Official',count:'430',badge:'Points'},{title:'Original Vocal Practice',artist:'Sargam Studio',tag:'Original Songs',count:'120',badge:'Original'}];
const $=s=>document.querySelector(s);const $$=s=>[...document.querySelectorAll(s)];let selected=songs[0],recorder=null,chunks=[],audioUrl=null,latestRecordingBlob=null,started=0,tick=null,authMode='login',authMethod='email',supabaseClient=null,currentUser=null,otpPending=false;
const authRedirectUrl=()=>'https://sargamstudio.github.io/Sargam-studio/';
function toast(t,type='auto'){
 const el=$('#toast');if(!el)return;
 const message=String(t??'Something went wrong.');
 const isError=type==='error'||(type==='auto'&&/error|failed|could not|cannot|not found|expired|denied|allow microphone|unsupported|limit|invalid|check your|try again/i.test(message));
 el.textContent=message;el.classList.toggle('toast-error',isError);el.classList.toggle('toast-success',!isError);
 el.setAttribute('role',isError?'alert':'status');el.setAttribute('aria-live',isError?'assertive':'polite');el.classList.add('show');
 clearTimeout(window.__sargamToastTimer);
 if(!isError)window.__sargamToastTimer=setTimeout(()=>el.classList.remove('show'),4200);
}
function showAppError(context,error){
 const detail=String(error?.message||error||'Unknown error').replace(/\s+/g,' ').trim();
 console.error('[Sargam Studio]',context,error);
 toast(context+': '+detail,'error');
}
function readSavedLanguages(){try{const value=JSON.parse(localStorage.getItem('sargamLanguages')||'null');return Array.isArray(value)?value:[]}catch{return []}}
/* Full-screen first launch language chooser and interface translations */
const languageScreen=$('#languageScreen');
const languageDict={
 English:{welcome:'Welcome to Sargam Studio!',search:'Search songs and singers...',hot:'Popular',tuner:'AI Tuner',official:'Official',original:'Original Songs',moment:'Moments',party:'Party',sing:'Sing',message:'Messages',profile:'Profile',login:'Log in to unlock all features',google:'Continue with Google',facebook:'Continue with Facebook',email:'Use email',phone:'Continue with mobile number',started:'Get Started'},
 Hindi:{welcome:'Sargam Studio में आपका स्वागत है!',search:'गाने और गायकों को खोजें...',hot:'लोकप्रिय',tuner:'AI ट्यूनर',official:'ऑफिशियल',original:'ओरिजिनल गाने',moment:'मोमेंट',party:'पार्टी',sing:'गाएँ',message:'मैसेज',profile:'प्रोफ़ाइल',login:'लॉगिन के बाद सभी सुविधाएँ पाएँ',google:'Google से जारी रखें',facebook:'Facebook से जारी रखें',email:'ईमेल इस्तेमाल करें',phone:'मोबाइल नंबर से जारी रखें',started:'शुरू करें'},
 Marathi:{welcome:'Sargam Studio मध्ये तुमचे स्वागत आहे!',search:'गाणी आणि गायक शोधा...',hot:'लोकप्रिय',tuner:'AI ट्यूनर',official:'ऑफिशियल',original:'मूळ गाणी',discover:'शोधा',sing:'गाणे गा',activity:'अ‍ॅक्टिव्हिटी',profile:'प्रोफाइल',login:'लॉगिन केल्यानंतर सर्व सुविधा मिळवा',google:'Google सह पुढे जा',facebook:'Facebook सह पुढे जा',email:'ईमेल वापरा',phone:'मोबाइल नंबर वापरा',started:'सुरू करा'},
 Bhojpuri:{welcome:'Sargam Studio में रउआ के स्वागत बा!',search:'गाना आ गायक खोजीं...',hot:'लोकप्रिय',tuner:'AI ट्यूनर',official:'ऑफिशियल',original:'ओरिजिनल गाना',discover:'खोजीं',sing:'गाईं',activity:'गतिविधि',profile:'प्रोफाइल',login:'लॉगिन के बाद सभ सुविधा पाईं',google:'Google से जारी रखीं',facebook:'Facebook से जारी रखीं',email:'ईमेल इस्तेमाल करीं',phone:'मोबाइल नंबर से जारी रखीं',started:'शुरू करीं'},
 Tamil:{welcome:'Sargam Studio-க்கு வரவேற்கிறோம்!',search:'பாடல்கள் மற்றும் பாடகர்களைத் தேடுங்கள்...',hot:'பிரபலமானவை',tuner:'AI ட்யூனர்',official:'அதிகாரப்பூர்வம்',original:'அசல் பாடல்கள்',discover:'கண்டறி',sing:'பாடு',activity:'செயல்பாடு',profile:'சுயவிவரம்',login:'உள்நுழைந்து அனைத்து அம்சங்களையும் பெறுங்கள்',google:'Google மூலம் தொடரவும்',facebook:'Facebook மூலம் தொடரவும்',email:'மின்னஞ்சலைப் பயன்படுத்தவும்',phone:'மொபைல் எண்ணைப் பயன்படுத்தவும்',started:'தொடங்கு'},
 Bengali:{welcome:'Sargam Studio-তে স্বাগতম!',search:'গান ও গায়ক খুঁজুন...',hot:'জনপ্রিয়',tuner:'AI টিউনার',official:'অফিশিয়াল',original:'মৌলিক গান',discover:'আবিষ্কার',sing:'গান করুন',activity:'কার্যকলাপ',profile:'প্রোফাইল',login:'সব সুবিধা পেতে লগইন করুন',google:'Google দিয়ে চালিয়ে যান',facebook:'Facebook দিয়ে চালিয়ে যান',email:'ইমেল ব্যবহার করুন',phone:'মোবাইল নম্বর ব্যবহার করুন',started:'শুরু করুন'},
 Telugu:{welcome:'Sargam Studio కి స్వాగతం!',search:'పాటలు మరియు గాయకులను వెతకండి...',hot:'పాపులర్',tuner:'AI ట్యూనర్',official:'అధికారికం',original:'ఒరిజినల్ పాటలు',discover:'కనుగొనండి',sing:'పాడండి',activity:'కార్యకలాపం',profile:'ప్రొఫైల్',login:'అన్ని ఫీచర్ల కోసం లాగిన్ అవ్వండి',google:'Google తో కొనసాగండి',facebook:'Facebook తో కొనసాగండి',email:'ఈమెయిల్ ఉపయోగించండి',phone:'మొబైల్ నంబర్ ఉపయోగించండి',started:'ప్రారంభించండి'},
 Gujarati:{welcome:'Sargam Studio માં આપનું સ્વાગત છે!',search:'ગીતો અને ગાયકો શોધો...',hot:'લોકપ્રિય',tuner:'AI ટ્યુનર',official:'ઓફિશિયલ',original:'મૂળ ગીતો',discover:'શોધો',sing:'ગાઓ',activity:'પ્રવૃત્તિ',profile:'પ્રોફાઇલ',login:'બધી સુવિધાઓ માટે લોગિન કરો',google:'Google સાથે ચાલુ રાખો',facebook:'Facebook સાથે ચાલુ રાખો',email:'ઈમેલ વાપરો',phone:'મોબાઇલ નંબર વાપરો',started:'શરૂ કરો'},
 Kannada:{welcome:'Sargam Studio ಗೆ ಸ್ವಾಗತ!',search:'ಹಾಡುಗಳು ಮತ್ತು ಗಾಯಕರನ್ನು ಹುಡುಕಿ...',hot:'ಜನಪ್ರಿಯ',tuner:'AI ಟ್ಯೂನರ್',official:'ಅಧಿಕೃತ',original:'ಮೂಲ ಹಾಡುಗಳು',moment:'ಕ್ಷಣಗಳು',party:'ಪಾರ್ಟಿ',sing:'ಹಾಡಿ',message:'ಸಂದೇಶಗಳು',profile:'ಪ್ರೊಫೈಲ್',login:'ಎಲ್ಲಾ ವೈಶಿಷ್ಟ್ಯಗಳಿಗಾಗಿ ಲಾಗಿನ್ ಮಾಡಿ',google:'Google ಮೂಲಕ ಮುಂದುವರಿಸಿ',facebook:'Facebook ಮೂಲಕ ಮುಂದುವರಿಸಿ',email:'ಇಮೇಲ್ ಬಳಸಿ',phone:'ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯೊಂದಿಗೆ ಮುಂದುವರಿಸಿ',started:'ಪ್ರಾರಂಭಿಸಿ'},
 Malayalam:{welcome:'Sargam Studio-ലേക്ക് സ്വാഗതം!',search:'പാട്ടുകളും ഗായകരെയും തിരയുക...',hot:'ജനപ്രിയം',tuner:'AI ട്യൂണർ',official:'ഔദ്യോഗികം',original:'ഒറിജിനൽ പാട്ടുകൾ',moment:'മൊമെന്റുകൾ',party:'പാർട്ടി',sing:'പാടുക',message:'സന്ദേശങ്ങൾ',profile:'പ്രൊഫൈൽ',login:'എല്ലാ ഫീച്ചറുകൾക്കും ലോഗിൻ ചെയ്യുക',google:'Google ഉപയോഗിച്ച് തുടരുക',facebook:'Facebook ഉപയോഗിച്ച് തുടരുക',email:'ഇമെയിൽ ഉപയോഗിക്കുക',phone:'മൊബൈൽ നമ്പർ ഉപയോഗിച്ച് തുടരുക',started:'ആരംഭിക്കുക'},
 Indonesian:{welcome:'Selamat datang di Sargam Studio!',search:'Cari lagu dan penyanyi...',hot:'Populer',tuner:'AI Tuner',official:'Resmi',original:'Lagu orisinal',moment:'Momen',party:'Pesta',sing:'Bernyanyi',message:'Pesan',profile:'Profil',login:'Masuk untuk membuka semua fitur',google:'Lanjutkan dengan Google',facebook:'Lanjutkan dengan Facebook',email:'Gunakan email',phone:'Lanjutkan dengan nomor ponsel',started:'Mulai'},
 Odia:{welcome:'Sargam Studio କୁ ସ୍ୱାଗତ!',search:'ଗୀତ ଏବଂ ଗାୟକ ଖୋଜନ୍ତୁ...',hot:'ଲୋକପ୍ରିୟ',tuner:'AI ଟ୍ୟୁନର',official:'ଅଫିସିଆଲ',original:'ମୌଳିକ ଗୀତ',moment:'ମୁହୂର୍ତ୍ତ',party:'ପାର୍ଟି',sing:'ଗାଆନ୍ତୁ',message:'ବାର୍ତ୍ତା',profile:'ପ୍ରୋଫାଇଲ',login:'ସମସ୍ତ ସୁବିଧା ପାଇଁ ଲଗଇନ୍ କରନ୍ତୁ',google:'Google ସହିତ ଜାରି ରଖନ୍ତୁ',facebook:'Facebook ସହିତ ଜାରି ରଖନ୍ତୁ',email:'ଇମେଲ୍ ବ୍ୟବହାର କରନ୍ତୁ',phone:'ମୋବାଇଲ୍ ନମ୍ବର ସହିତ ଜାରି ରଖନ୍ତୁ',started:'ଆରମ୍ଭ କରନ୍ତୁ'},
 Rajasthani:{welcome:'Sargam Studio में थारो स्वागत है!',search:'गाणा अर गायक खोजो...',hot:'लोकप्रिय',tuner:'AI ट्यूनर',official:'ऑफिशियल',original:'मूल गाणा',moment:'मोमेंट',party:'पार्टी',sing:'गाओ',message:'संदेश',profile:'प्रोफाइल',login:'सभी सुविधा खातर लॉगिन करो',google:'Google सूं चालू राखो',facebook:'Facebook सूं चालू राखो',email:'ईमेल काम में लो',phone:'मोबाइल नंबर सूं चालू राखो',started:'शुरू करो'},
 Punjabi:{welcome:'Sargam Studio ਵਿੱਚ ਤੁਹਾਡਾ ਸੁਆਗਤ ਹੈ!',search:'ਗੀਤ ਅਤੇ ਗਾਇਕ ਲੱਭੋ...',hot:'ਪ੍ਰਸਿੱਧ',tuner:'AI ਟਿਊਨਰ',official:'ਆਫ਼ਿਸ਼ਲ',original:'ਅਸਲ ਗੀਤ',discover:'ਖੋਜੋ',sing:'ਗਾਓ',activity:'ਗਤੀਵਿਧੀ',profile:'ਪ੍ਰੋਫ਼ਾਈਲ',login:'ਸਾਰੀਆਂ ਸਹੂਲਤਾਂ ਲਈ ਲਾਗਇਨ ਕਰੋ',google:'Google ਨਾਲ ਜਾਰੀ ਰੱਖੋ',facebook:'Facebook ਨਾਲ ਜਾਰੀ ਰੱਖੋ',email:'ਈਮੇਲ ਵਰਤੋ',phone:'ਮੋਬਾਈਲ ਨੰਬਰ ਵਰਤੋ',started:'ਸ਼ੁਰੂ ਕਰੋ'}
};
function applyAppLanguage(){
 const saved=readSavedLanguages();
 const lang=saved[0]||'Hindi',d=languageDict[lang]||{};
 document.documentElement.lang=({Hindi:'hi',English:'en',Marathi:'mr',Bhojpuri:'bho',Tamil:'ta',Bengali:'bn',Telugu:'te',Kannada:'kn',Malayalam:'ml',Indonesian:'id',Odia:'or',Rajasthani:'hi',Punjabi:'pa',Gujarati:'gu'})[lang]||'en';
 const set=(sel,val)=>{const el=$(sel);if(el&&val)el.textContent=val};
 set('.home-welcome',d.welcome||'Unlock more interesting features in Sargam Studio!');
 const search=$('#songSearch');if(search)search.placeholder=d.search||'Hot Search: Search songs, singers...';
 const cats=$$('.music-category');['hot','tuner','official','original'].forEach((k,i)=>{if(cats[i])cats[i].textContent=['🔥 ','','', ''][i]+(d[k]||['Hot','AI Tuner','Official','Original Songs'][i])});
 const nav=$$('.tab');const navKeys=[['moment','discover'],['party'],['sing'],['message','activity'],['profile']];nav.forEach((el,i)=>{const t=el.querySelector('small');const label=navKeys[i].map(k=>d[k]).find(Boolean);if(t&&label)t.textContent=label});
 const title=$('#authTitle');if(title&&d.login)title.textContent=d.login;
 const labels=[['#googleLogin',d.google],['#facebookLogin',d.facebook],['#emailLogin',d.email],['#phoneLogin',d.phone],['#languageStart',d.started]];
 labels.forEach(([s,v])=>{const el=$(s);if(el&&v){const icon=el.querySelector('span');el.textContent=v;if(icon)el.prepend(icon)}});
}
if(languageScreen){
 const saved=readSavedLanguages();
 if(saved?.length){languageScreen.hidden=true;$$('.language-option').forEach(o=>{const on=o.dataset.language===saved[0];o.classList.toggle('selected',on);o.setAttribute('aria-pressed',String(on))})}
 $$('.language-option').forEach(option=>option.addEventListener('click',()=>{
  $$('.language-option').forEach(item=>{const on=item===option;item.classList.toggle('selected',on);item.setAttribute('aria-pressed',String(on))});
 }));
 $('#languageStart').addEventListener('click',()=>{
  const chosen=$$('.language-option.selected').map(x=>x.dataset.language);
  if(!chosen.length){toast('Please select a language.');return}
  try{localStorage.setItem('sargamLanguages',JSON.stringify([chosen[0]]))}catch(e){console.warn('Could not save language preference',e)}
  languageScreen.hidden=true;applyAppLanguage();
 });
 applyAppLanguage();
}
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
function showTab(name){const requested=name;const aliases={home:'moment',discover:'moment',activity:'message',profile:'me'};name=aliases[name]||name;const target=document.getElementById('page-'+name);if(!target){console.warn('Unknown Sargam page:',name);toast('This section is not available yet.');return false}$$('.page').forEach(p=>p.classList.toggle('active',p===target));$$('.tab').forEach(t=>t.classList.toggle('active',t.dataset.tab===name));window.scrollTo({top:0,behavior:'smooth'});if(name==='party')refreshPartyRooms();if(name==='moment')refreshMomentPosts();if(name==='message'){refreshMessageConversations();refreshNotifications();refreshNotificationCount();}if(name==='me'){refreshProfileSongStats();refreshSingerStats();refreshWallet();checkAdminAccess()}if(requested==='discover')setTimeout(()=>{const search=$('#songSearch');search?.scrollIntoView({behavior:'smooth',block:'center'});search?.focus()},120);return true}
$$('[data-tab]').forEach(b=>b.addEventListener('click',()=>showTab(b.dataset.tab)));$('#profileBtn')?.addEventListener('click',()=>showTab('profile'));
$('#songSearch')?.addEventListener('input',e=>renderSongs('#homeSongs',e.target.value,homeCategory));$('#discoverSearch')?.addEventListener('input',e=>renderSongs('#discoverSongs',e.target.value));
$$('.music-category').forEach(btn=>btn.addEventListener('click',()=>{$$('.music-category').forEach(x=>x.classList.toggle('active',x===btn));homeCategory=btn.dataset.musicCategory;renderSongs('#homeSongs',$('#songSearch').value,homeCategory)}));
renderSongs('#homeSongs');renderSongs('#discoverSongs');

$('#momentSearchBtn')?.addEventListener('click',()=>{$('#songSearch')?.focus();$('#songSearch')?.scrollIntoView({behavior:'smooth',block:'center'})});
$('#momentStartSing')?.addEventListener('click',()=>showTab('sing'));
$$('[data-go]').forEach(btn=>btn.addEventListener('click',()=>showTab(btn.dataset.go)));
async function submitContentReport(userId,postId=null){
 if(!currentUser||!supabaseClient){openAuth('login');return}
 const reason=(prompt('Report reason: spam, harassment, hate, impersonation, copyright, or other','spam')||'').trim().toLowerCase();
 if(!['spam','harassment','hate','impersonation','copyright','other'].includes(reason)){toast('Choose a valid report reason.');return}
 const details=(prompt('Optional details (maximum 500 characters):')||'').trim().slice(0,500);
 const {error}=await supabaseClient.from('content_reports').insert({reporter_id:currentUser.id,reported_user_id:userId,moment_post_id:postId,reason,details:details||null});
 if(error){toast('Report could not be sent: '+error.message);return}
 toast('Report submitted privately. Thank you.');
}
async function toggleUserBlock(userId,displayName='this singer'){
 if(!currentUser||!supabaseClient){openAuth('login');return}
 if(userId===currentUser.id)return;
 const {data,error}=await supabaseClient.from('user_blocks').select('blocked_id').eq('blocker_id',currentUser.id).eq('blocked_id',userId).maybeSingle();
 if(error){toast('Could not check block status: '+error.message);return}
 if(data){
  if(!confirm('Unblock '+displayName+'?'))return;
  const result=await supabaseClient.from('user_blocks').delete().eq('blocker_id',currentUser.id).eq('blocked_id',userId);
  if(result.error){toast(result.error.message);return}
  toast('Singer unblocked.');
 }else{
  if(!confirm('Block '+displayName+'? Their Moments will be hidden from your feed.'))return;
  const result=await supabaseClient.from('user_blocks').insert({blocker_id:currentUser.id,blocked_id:userId});
  if(result.error){toast(result.error.message);return}
  toast('Singer blocked.');
 }
 refreshMomentPosts();refreshSingerDiscovery($('#singerSearch')?.value||'');
}
let activeMomentFeed='For You';
async function refreshMomentPosts(){
 const host=$('#momentPosts');if(!host)return;
 const composer=$('#momentCaption'),publish=$('#publishMomentBtn');
 if(!supabaseClient||!currentUser){
  host.innerHTML='<div class="empty-card"><div class="empty-icon">✉</div><b>Sign in to see community moments</b><p>Share your singing updates and connect with other singers.</p><button class="primary" id="momentSignInBtn" type="button">Sign in</button></div>';
  if(composer)composer.disabled=true;if(publish)publish.disabled=true;
  $('#momentSignInBtn')?.addEventListener('click',()=>openAuth('login'));
  return;
 }
 if(composer)composer.disabled=false;if(publish)publish.disabled=false;
 let followedIds=null;
 try{
 if(activeMomentFeed==='Following'){
  const {data:followRows,error:followError}=await supabaseClient.from('singer_follows').select('following_id').eq('follower_id',currentUser.id);
  if(followError)throw followError;
  followedIds=(followRows||[]).map(x=>x.following_id);
  if(!followedIds.length){host.innerHTML='<div class="empty-card"><div class="empty-icon">♡</div><b>You are not following anyone yet</b><p>Discover singers above and tap Follow to see their moments here.</p></div>';return}
 }
 host.innerHTML='<div class="empty-card"><b>Loading moments…</b></div>';
  const {data:posts,error}=await supabaseClient.from('moment_posts').select('id,user_id,author_name,caption,created_at').order('created_at',{ascending:false}).limit(40);
  if(error)throw error;
  const {data:blocks,error:blockError}=await supabaseClient.from('user_blocks').select('blocked_id').eq('blocker_id',currentUser.id);if(blockError)throw blockError;const blockedIds=new Set((blocks||[]).map(x=>x.blocked_id));const visiblePosts=(followedIds?posts.filter(p=>followedIds.includes(p.user_id)):posts).filter(p=>!blockedIds.has(p.user_id));
  if(!visiblePosts?.length){host.innerHTML='<div class="empty-card"><div class="empty-icon">♫</div><b>No moments yet</b><p>Be the first singer to share a moment with the community.</p></div>';return}
  const ids=visiblePosts.map(p=>p.id);
  const [{data:likes,error:likesError},{data:comments,error:commentsError}]=await Promise.all([
   supabaseClient.from('moment_post_likes').select('post_id,user_id').in('post_id',ids),
   supabaseClient.from('moment_post_comments').select('id,post_id,user_id,author_name,body,created_at').in('post_id',ids).order('created_at',{ascending:true})
  ]);
  if(likesError)throw likesError;if(commentsError)throw commentsError;
  const likeRows=likes||[],commentRows=comments||[];
  const rows=visiblePosts.map(post=>({...post,likes:likeRows.filter(x=>x.post_id===post.id),comments:commentRows.filter(x=>x.post_id===post.id)}));
  if(activeMomentFeed==='Popular')rows.sort((a,b)=>b.likes.length-a.likes.length||new Date(b.created_at)-new Date(a.created_at));
  host.innerHTML='';
  rows.forEach(post=>{
   const card=document.createElement('article');card.className='moment-post';
   const head=document.createElement('div');head.className='moment-post-head';
   const avatar=document.createElement('div');avatar.className='moment-post-avatar';avatar.textContent=(post.author_name||'S').trim().charAt(0).toUpperCase();
   const identity=document.createElement('div');identity.className='moment-post-identity';
   const author=document.createElement('b');author.textContent=post.author_name||'Singer';
   const date=document.createElement('small');date.textContent=new Date(post.created_at).toLocaleString();
   identity.append(author,date);head.append(avatar,identity);
   if(post.user_id===currentUser.id){const del=document.createElement('button');del.className='moment-delete';del.type='button';del.textContent='Delete';del.onclick=async()=>{if(!confirm('Delete this moment?'))return;const {error}=await supabaseClient.from('moment_posts').delete().eq('id',post.id).eq('user_id',currentUser.id);if(error)toast(error.message);else refreshMomentPosts()};head.append(del)}else{const safety=document.createElement('div');safety.className='moment-safety-actions';const report=document.createElement('button');report.type='button';report.className='safety-action';report.textContent='Report';report.onclick=()=>submitContentReport(post.user_id,post.id);const block=document.createElement('button');block.type='button';block.className='safety-action';block.textContent='Block singer';block.onclick=()=>toggleUserBlock(post.user_id,post.author_name||'this singer');safety.append(report,block);head.append(safety)}
   const caption=document.createElement('p');caption.className='moment-post-caption';caption.textContent=post.caption;
   const actions=document.createElement('div');actions.className='moment-post-actions';
   const like=document.createElement('button');like.type='button';like.className='moment-like'+(post.likes.some(x=>x.user_id===currentUser.id)?' liked':'');like.textContent=(post.likes.some(x=>x.user_id===currentUser.id)?'♥':'♡')+' '+post.likes.length+' Likes';
   like.onclick=async()=>{const liked=post.likes.some(x=>x.user_id===currentUser.id);const result=liked?await supabaseClient.from('moment_post_likes').delete().eq('post_id',post.id).eq('user_id',currentUser.id):await supabaseClient.from('moment_post_likes').insert({post_id:post.id,user_id:currentUser.id});if(result.error)toast(result.error.message);else refreshMomentPosts()};
   const commentCount=document.createElement('span');commentCount.className='moment-comment-count';commentCount.textContent='💬 '+post.comments.length+' Comments';actions.append(like,commentCount);
   const commentsBox=document.createElement('div');commentsBox.className='moment-comments';
   post.comments.slice(-5).forEach(comment=>{const line=document.createElement('p');line.className='moment-comment';const name=document.createElement('b');name.textContent=comment.author_name+': ';line.append(name,document.createTextNode(comment.body));commentsBox.append(line)});
   const form=document.createElement('form');form.className='moment-comment-form';
   const input=document.createElement('input');input.maxLength=300;input.required=true;input.placeholder='Write a comment…';
   const send=document.createElement('button');send.type='submit';send.textContent='Send';form.append(input,send);
   form.onsubmit=async e=>{e.preventDefault();const body=input.value.trim();if(!body)return;send.disabled=true;const authorName=currentUser.user_metadata?.display_name||currentUser.email?.split('@')[0]||'Singer';const {error}=await supabaseClient.from('moment_post_comments').insert({post_id:post.id,user_id:currentUser.id,author_name:authorName,body});if(error){toast(error.message);send.disabled=false}else refreshMomentPosts()};
   card.append(head,caption,actions,commentsBox,form);host.append(card);
  });
 }catch(error){console.error('Moment feed error',error);host.innerHTML='<div class="empty-card"><b>Could not load moments</b><p>'+String(error.message||'Please refresh and try again.')+'</p></div>'}
}
$('#publishMomentBtn')?.addEventListener('click',async()=>{
 if(!currentUser){openAuth('login');return}
 const input=$('#momentCaption'),caption=input?.value.trim();if(!caption){toast('Write something before posting.');return}
 const button=$('#publishMomentBtn');button.disabled=true;
 const authorName=currentUser.user_metadata?.display_name||currentUser.email?.split('@')[0]||'Singer';
 const {error}=await supabaseClient.from('moment_posts').insert({user_id:currentUser.id,author_name:authorName,caption});
 button.disabled=false;if(error){toast(error.message);return}input.value='';toast('Your moment was posted!');refreshMomentPosts();
});
$('#refreshMomentsBtn')?.addEventListener('click',refreshMomentPosts);
$$('[data-feed]').forEach(btn=>btn.addEventListener('click',()=>{$$('[data-feed]').forEach(x=>x.classList.toggle('active',x===btn));activeMomentFeed=btn.dataset.feed;refreshMomentPosts()}));



let activeParty=null,partyChannel=null,partyLocalStream=null,partyMuted=false;
const partyPeers=new Map(),partyIceQueue=new Map();
function partySignal(to,kind,data){if(!partyChannel||!currentUser)return Promise.resolve();return partyChannel.send({type:'broadcast',event:'signal',payload:{to,from:currentUser.id,kind,...data}})}
function partyPeerAudioId(userId){return 'party-audio-'+userId.replace(/[^a-zA-Z0-9_-]/g,'')}
function closePartyPeer(userId){const pc=partyPeers.get(userId);if(pc){pc.ontrack=null;pc.onicecandidate=null;pc.close();partyPeers.delete(userId)}$('#'+partyPeerAudioId(userId))?.remove();partyIceQueue.delete(userId)}
function updatePartyPeople(){
 const box=$('#partyLivePeople');if(!box||!partyChannel)return;
 const state=partyChannel.presenceState();
 const people=Object.values(state).flat().filter(x=>x&&x.user_id);
 const micLimit=partyRoomMode==='solo'?1:9;
 const requested=people.filter(x=>x.speakerRequested).sort((a,b)=>String(a.speakerRequestedAt||a.joined_at||'').localeCompare(String(b.speakerRequestedAt||b.joined_at||'')));
 const speakers=requested.slice(0,micLimit);
 const activeIds=new Set(speakers.map(x=>x.user_id));
 const waiting=requested.slice(micLimit);
 box.innerHTML='';
 people.forEach(person=>{
  const item=document.createElement('span');
  item.className='party-live-person'+(activeIds.has(person.user_id)?' is-speaker':waiting.some(x=>x.user_id===person.user_id)?' is-waiting':' is-listener');
  const role=person.user_id===activeParty?.hostId?' · Host':'';
  const stateLabel=activeIds.has(person.user_id)?' 🎤 On mic':waiting.some(x=>x.user_id===person.user_id)?' ⏳ Mic queue':' 👂 Listening';
  item.textContent=(person.display_name||'Singer')+(person.user_id===currentUser?.id?' (You)':'')+role+stateLabel;
  box.append(item);
 });
 const online=$('#partyOnlineCount');if(online)online.textContent=people.length+' Online';
 const grid=$('#partySeatGrid');
 if(grid){
  grid.innerHTML='';
  const visibleSeats=partyRoomMode==='solo'?1:9;
  for(let i=0;i<visibleSeats;i++){
   const person=speakers[i];
   const seat=document.createElement('div');
   seat.className='party-seat'+(person?'':' empty');
   const avatar=document.createElement('span');
   avatar.className='party-seat-avatar'+(person?.user_id===currentUser?.id?' you':'')+(person?.user_id===activeParty?.hostId?' host':'');
   avatar.textContent=person?'🎤':'＋';
   const label=document.createElement('small');
   label.textContent=person?(person.display_name||'Singer')+(person.user_id===activeParty?.hostId?' · Host':''):'Open mic';
   seat.append(avatar,label);grid.append(seat);
  }
 }
 const status=$('#partyLiveStatus');
 if(status)status.textContent=people.length+' members · '+speakers.length+'/'+micLimit+' live mics · '+waiting.length+' waiting · '+(people.length-speakers.length-waiting.length)+' listening';
}
async function createPartyPeer(userId,initiator){
 if(partyPeers.has(userId)||!partyChannel)return partyPeers.get(userId);
 const iceServers=[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'}];const configuredTurn=window.SARGAM_CONFIG?.turnServers;if(Array.isArray(configuredTurn))configuredTurn.forEach(server=>{if(server&&server.urls)iceServers.push(server)});const pc=new RTCPeerConnection({iceServers});
 partyPeers.set(userId,pc);
 if(partyLocalStream)partyLocalStream.getAudioTracks().forEach(track=>pc.addTrack(track,partyLocalStream));
 pc.onicecandidate=e=>{if(e.candidate)partySignal(userId,'ice',{candidate:e.candidate.toJSON()})};
 pc.ontrack=e=>{
  let audio=$('#'+partyPeerAudioId(userId));
  if(!audio){audio=document.createElement('audio');audio.id=partyPeerAudioId(userId);audio.autoplay=true;audio.playsInline=true;audio.setAttribute('aria-label','Sargam singer audio');$('#partyRemoteAudio')?.append(audio)}
  audio.srcObject=e.streams[0];audio.play().catch(()=>{const s=$('#partyLiveStatus');if(s)s.textContent='Tap the page once to enable incoming audio.'});
 };
 pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed'||pc.connectionState==='closed'){$('#partyLiveStatus').textContent='Audio connection issue. Try leaving and rejoining.'}};
 if(initiator){const offer=await pc.createOffer();await pc.setLocalDescription(offer);await partySignal(userId,'offer',{description:pc.localDescription.toJSON()})}
 return pc;
}
async function syncPartyPeers(){
 if(!partyChannel||!currentUser)return;
 const everyone=Object.values(partyChannel.presenceState()).flat().filter(x=>x?.user_id);
 const requested=everyone.filter(x=>x.speakerRequested).sort((a,b)=>String(a.speakerRequestedAt||a.joined_at||'').localeCompare(String(b.speakerRequestedAt||b.joined_at||'')));
 const micLimit=partyRoomMode==='solo'?1:9;
 const activeSpeakers=requested.slice(0,micLimit).map(x=>x.user_id),activeSet=new Set(activeSpeakers),presentIds=new Set(everyone.map(x=>x.user_id));
 const amSpeaker=activeSet.has(currentUser.id);
 if(partyLocalStream)partyLocalStream.getAudioTracks().forEach(track=>track.enabled=amSpeaker&&!partyMuted);
 const targets=amSpeaker?[...presentIds].filter(id=>id!==currentUser.id):activeSpeakers.filter(id=>id!==currentUser.id);
 for(const id of [...partyPeers.keys()])if(!presentIds.has(id)||!targets.includes(id))closePartyPeer(id);
 for(const id of targets)if(currentUser.id.localeCompare(id)<0&&!partyPeers.has(id))try{await createPartyPeer(id,true)}catch(e){showAppError('Party audio connection failed',e)}
 updatePartyPeople();
 const status=$('#partyLiveStatus');
 if(status){const waiting=everyone.filter(x=>x.speakerRequested&&!activeSet.has(x.user_id)).length;const memberLimit=Number(activeParty?.maxMembers||80);status.textContent='Members: '+everyone.length+'/'+memberLimit+' · Live mics: '+activeSpeakers.length+'/'+micLimit+' · Listeners: '+(everyone.length-activeSpeakers.length-waiting)+(waiting?' · '+waiting+' waiting for a mic':'')+(amSpeaker?' · You are on mic':' · You are listening');}
}
async function handlePartySignal(payload){
 if(!payload||payload.to!==currentUser?.id||!activeParty)return;
 try{
  let pc=partyPeers.get(payload.from);
  if(payload.kind==='offer'){
   if(!pc)pc=await createPartyPeer(payload.from,false);
   await pc.setRemoteDescription(new RTCSessionDescription(payload.description));
   const queued=partyIceQueue.get(payload.from)||[];for(const candidate of queued)await pc.addIceCandidate(new RTCIceCandidate(candidate));partyIceQueue.delete(payload.from);
   const answer=await pc.createAnswer();await pc.setLocalDescription(answer);await partySignal(payload.from,'answer',{description:pc.localDescription.toJSON()});
  }else if(payload.kind==='answer'&&pc){
   await pc.setRemoteDescription(new RTCSessionDescription(payload.description));
   const queued=partyIceQueue.get(payload.from)||[];for(const candidate of queued)await pc.addIceCandidate(new RTCIceCandidate(candidate));partyIceQueue.delete(payload.from);
  }else if(payload.kind==='ice'&&payload.candidate){
   if(pc?.remoteDescription)await pc.addIceCandidate(new RTCIceCandidate(payload.candidate));
   else{const queue=partyIceQueue.get(payload.from)||[];queue.push(payload.candidate);partyIceQueue.set(payload.from,queue)}
  }
 }catch(e){const status=$('#partyLiveStatus');if(status)status.textContent='Could not connect one singer: '+(e.message||'network issue');showAppError('Party audio connection failed',e)}
}
async function openPartyLive(roomId,roomCode,roomName,hostId=null,roomMode='multi',memberRole='singer'){
 if(!supabaseClient||!currentUser){openAuth('login');toast('Sign in first to use live mic.');return}
 if(!window.RTCPeerConnection){toast('Live party audio is not supported in this browser.');return}
 if(activeParty?.roomId===roomId)return;
 if(activeParty)await leavePartyLive();
 try{
  $('#partyLivePanel').hidden=false;$('#partyLiveTitle').textContent=roomName||'Sargam Party';$('#partyLiveRoomCode').textContent=roomCode||'000000';$('#partyLiveStatus').textContent='Joining as listener…';
  partyMuted=true;const {data:roomRules,error:rulesError}=await supabaseClient.from('party_rooms').select('sing_policy,room_photo_url,max_members').eq('id',roomId).single();if(rulesError)throw rulesError;activeParty={roomId,roomCode,roomName,hostId,memberRole,singPolicy:roomRules?.sing_policy||'anyone',roomPhotoUrl:roomRules?.room_photo_url||null,maxMembers:Number(roomRules?.max_members||80)};const roomAvatar=$('#partyRoomOwnerAvatar');if(roomAvatar){roomAvatar.style.backgroundImage=roomRules?.room_photo_url?'url("'+roomRules.room_photo_url.replace(/"/g,'%22')+'")':'';roomAvatar.style.backgroundSize='cover';roomAvatar.style.backgroundPosition='center';roomAvatar.textContent=roomRules?.room_photo_url?'':'♫'}partySongQueue=[];renderPartySongQueue();renderPartyRoomMode(roomMode,false);
  $('#partyMicToggle').textContent='🎤';$('#partyMicToggle').setAttribute('aria-label','Request microphone');$('#partyMicToggle').classList.remove('muted');
  const {data:authState,error:authStateError}=await supabaseClient.auth.getSession();if(authStateError||!authState.session?.access_token)throw new Error('Your login session expired. Sign in again to join live audio.');await supabaseClient.realtime.setAuth(authState.session.access_token);partyChannel=supabaseClient.channel('party-room:'+roomId,{config:{private:true,broadcast:{self:false},presence:{key:currentUser.id}}});
  partyChannel.on('broadcast',{event:'signal'},({payload})=>handlePartySignal(payload));
  partyChannel.on('broadcast',{event:'party_message'},({payload})=>{if(payload?.message)partyRoomNotice(payload.message,'message',payload.name||'Singer')});
  partyChannel.on('broadcast',{event:'party_song_start'},({payload})=>handlePartySongStart(payload));
  partyChannel.on('postgres_changes',{event:'*',schema:'public',table:'party_room_songs',filter:'room_id=eq.'+roomId},()=>refreshPartySongQueue());
  partyChannel.on('broadcast',{event:'party_mode'},({payload})=>{if(payload?.mode)renderPartyRoomMode(payload.mode,false)});
  partyChannel.on('broadcast',{event:'party_song_request'},({payload})=>{if(payload?.title)addPartyQueueItem(payload,false)});
  partyChannel.on('broadcast',{event:'party_song_remove'},({payload})=>{if(payload?.id)removePartyQueueItem(payload.id,false)});
  partyChannel.on('broadcast',{event:'party_duet'},({payload})=>partyRoomNotice(payload?.message||'Duet invite received.','duet'));
  partyChannel.on('broadcast',{event:'party_gift'},({payload})=>partyRoomNotice((payload?.name||'Singer')+' sent '+(payload?.gift||'🎁')+' (free room gift).','gift'));
  partyChannel.on('broadcast',{event:'room_background'},({payload})=>{if(payload?.url)$('#partyLivePanel').style.backgroundImage='linear-gradient(#171323d9,#171323e8),url("'+payload.url+'")'});
  partyChannel.on('presence',{event:'sync'},()=>syncPartyPeers());
  partyChannel.subscribe(async(status,channelError)=>{
   if(status==='SUBSCRIBED'){
    try{await partyChannel.track({user_id:currentUser.id,display_name:currentUser.user_metadata?.display_name||currentUser.email?.split('@')[0]||'Singer',joined_at:new Date().toISOString(),speakerRequested:false,speakerRequestedAt:null});$('#partyLiveStatus').textContent='You joined as a listener. Tap the microphone to request a live mic.';await refreshPartyChatHistory();await refreshPartySongQueue();syncPartyPeers()}
    catch(e){$('#partyLiveStatus').textContent='Room mein connect nahi ho paya. Dobara join karein.';showAppError('Party room presence',e)}
   }else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED'){const detail=channelError?.message||status;const s=$('#partyLiveStatus');if(s)s.textContent='Party connection failed: '+detail;showAppError('Party room connection failed',detail);if(partyLocalStream){partyLocalStream.getTracks().forEach(t=>t.stop());partyLocalStream=null}}
  });
  $('#partyLivePanel').scrollIntoView({behavior:'smooth',block:'center'});
 }catch(e){if(partyLocalStream){partyLocalStream.getTracks().forEach(t=>t.stop());partyLocalStream=null}if(partyChannel){try{await supabaseClient.removeChannel(partyChannel)}catch(cleanupError){console.warn(cleanupError)}partyChannel=null}activeParty=null;$('#partyLivePanel').hidden=true;showAppError('Could not enter party room',e.name==='NotAllowedError'?'Microphone permission was denied. Allow microphone access in browser site settings and retry.':e)}
}
async function leavePartyLive(){
 if(partyChannel){try{await partyChannel.untrack();await supabaseClient.removeChannel(partyChannel)}catch(e){console.warn(e)}partyChannel=null}
 for(const id of [...partyPeers.keys()])closePartyPeer(id);
 if(partyLocalStream){partyLocalStream.getTracks().forEach(t=>t.stop());partyLocalStream=null}
 activeParty=null;partyMuted=false;const panel=$('#partyLivePanel');if(panel)panel.hidden=true;const player=$('#partySongPlayer');if(player){player.pause();player.removeAttribute('src');player.load()}if(partySongObjectUrl){URL.revokeObjectURL(partySongObjectUrl);partySongObjectUrl=null}
}
$('#partyMicToggle')?.addEventListener('click',async()=>{
 if(!activeParty||!partyChannel||!currentUser)return;
 const button=$('#partyMicToggle');if(button)button.disabled=true;
 try{
  if(activeParty.singPolicy==='following'&&activeParty.hostId!==currentUser.id){
   const {data:follows,error}=await supabaseClient.from('singer_follows').select('following_id').eq('follower_id',currentUser.id).eq('following_id',activeParty.hostId).maybeSingle();
   if(error)throw error;
   if(!follows){toast('Mic use karne ke liye pehle Host ko follow karein.','error');return}
  }
  const people=Object.values(partyChannel.presenceState()).flat(),mine=people.find(x=>x?.user_id===currentUser.id);
  if(!mine)throw new Error('Room connection abhi taiyar nahi hai. Thodi der baad dobara try karein.');
  if(mine.speakerRequested){
   partyMuted=true;if(partyLocalStream)partyLocalStream.getAudioTracks().forEach(t=>t.enabled=false);
   await partyChannel.track({...mine,speakerRequested:false,speakerRequestedAt:null});
   if(button){button.textContent='🎤';button.setAttribute('aria-label','Request microphone')}
   toast('Aap mic se hatkar listener ban gaye.');await syncPartyPeers();return;
  }
  if(!window.isSecureContext){throw new Error('Microphone ke liye secure HTTPS page kholein.')}
  if(!navigator.mediaDevices?.getUserMedia){throw new Error('Is browser mein microphone access supported nahi hai. Chrome mein page kholkar try karein.')}
  if(!partyLocalStream)partyLocalStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});
  partyMuted=true;partyLocalStream.getAudioTracks().forEach(t=>t.enabled=false);
  await partyChannel.track({...mine,speakerRequested:true,speakerRequestedAt:new Date().toISOString()});
  if(button){button.textContent='🎙';button.setAttribute('aria-label','Leave microphone')}
  toast('Mic request bhej di gayi. Seat milne par aapki awaaz live hogi.');await syncPartyPeers();
 }catch(e){
  if(partyLocalStream&&!Object.values(partyChannel?.presenceState?.()||{}).flat().some(x=>x?.user_id===currentUser.id&&x?.speakerRequested)){partyLocalStream.getTracks().forEach(t=>t.stop());partyLocalStream=null}
  showAppError('Microphone',e.name==='NotAllowedError'?'Browser mein microphone permission Allow karein.':e.name==='NotFoundError'?'Phone mein microphone nahi mila.':e.name==='NotReadableError'?'Microphone kisi doosri app mein use ho raha hai.':e);
 }finally{if(button)button.disabled=false}
});
$('#partyLiveExit')?.addEventListener('click',leavePartyLive);

async function refreshPartyRooms(){
 const host=$('#partyRoomsList');if(!host)return;
 if(!supabaseClient||!currentUser){host.innerHTML='<div class="empty-card"><div class="empty-icon">🔒</div><b>Sign in to use Party Rooms</b><p>Create an account or sign in, then create a room or join with a code.</p><button class="primary" id="partySignInBtn">Sign in</button></div>';$('#partySignInBtn')?.addEventListener('click',()=>openAuth('login'));return}
 host.innerHTML='<div class="empty-card"><b>Loading rooms…</b></div>';
 try{
  const {data:rooms,error}=await supabaseClient.from('party_rooms').select('id,room_code,host_id,room_name,status,max_members,room_level,room_points,room_mode,room_photo_url,room_announcement,join_policy,sing_policy,room_language,created_at').eq('status','open').order('created_at',{ascending:false}).limit(30);
  if(error)throw error;
  if(!rooms?.length){host.innerHTML='<div class="empty-card"><div class="empty-icon">♫</div><b>No open rooms yet</b><p>Create the first Sargam Party and invite your friends.</p></div>';return}
  const ids=rooms.map(r=>r.id);
  const {data:members,error:memberError}=await supabaseClient.from('party_room_members').select('room_id,user_id,member_role').in('room_id',ids);
  if(memberError)throw memberError;
  host.innerHTML='';
  rooms.forEach(room=>{
   const joined=(members||[]).some(m=>m.room_id===room.id&&m.user_id===currentUser.id);
   const count=(members||[]).filter(m=>m.room_id===room.id).length;
   const card=document.createElement('div');card.className='party-room-card';
   const top=document.createElement('div');top.className='party-room-top';
   const icon=document.createElement('div');icon.className='party-room-icon';icon.textContent='♫';
   const info=document.createElement('div');info.className='party-room-info';
   const title=document.createElement('b');title.textContent=room.room_name;
   const meta=document.createElement('small');const level=Number(room.room_level||1),points=Number(room.room_points||0);meta.textContent=(room.host_id===currentUser.id?'Your room':'Sargam singer')+' · '+count+'/'+room.max_members+' members · Level '+level+' · '+points.toLocaleString()+' room points';
   info.append(title,meta);top.append(icon,info);
   const code=document.createElement('div');code.className='party-room-code';code.textContent='ROOM CODE  '+room.room_code;
   const actions=document.createElement('div');actions.className='party-room-actions';
   const action=document.createElement('button');action.className=joined?'secondary':'primary';action.textContent=joined?'Leave room':'Join room';
   action.addEventListener('click',async()=>{action.disabled=true;try{if(joined){const {error}=await supabaseClient.from('party_room_members').delete().eq('room_id',room.id).eq('user_id',currentUser.id);if(error)throw error;toast('You left the room.')}else{const {error}=await supabaseClient.from('party_room_members').insert({room_id:room.id,user_id:currentUser.id,member_role:'singer'});if(error)throw error;toast('You joined '+room.room_name+'.')}refreshPartyRooms()}catch(e){showAppError('Could not update room membership',e);action.disabled=false}});
   actions.append(action);
   if(joined){const live=document.createElement('button');live.className='primary';live.textContent='🎙 Enter Live Mic';live.addEventListener('click',()=>openPartyLive(room.id,room.room_code,room.room_name,room.host_id,room.room_mode,(members||[]).find(m=>m.room_id===room.id&&m.user_id===currentUser.id)?.member_role||'singer'));actions.append(live)}
   if(room.room_photo_url){icon.textContent='';icon.style.backgroundImage='url("'+room.room_photo_url.replace(/"/g,'%22')+'")';icon.style.backgroundSize='cover';icon.style.backgroundPosition='center'}if(room.room_announcement){const announcement=document.createElement('small');announcement.className='party-room-announcement';announcement.textContent=room.room_announcement;info.append(announcement)}
   if(room.host_id===currentUser.id){const close=document.createElement('button');close.className='text-btn';close.textContent='Close room';close.addEventListener('click',async()=>{const {error}=await supabaseClient.from('party_rooms').update({status:'closed'}).eq('id',room.id).eq('host_id',currentUser.id);if(error){toast(error.message);return}toast('Party room closed.');refreshPartyRooms()});actions.append(close)}
   card.append(top,code,actions);host.append(card);
  });
 }catch(e){host.innerHTML='';const card=document.createElement('div');card.className='empty-card app-error-card';const title=document.createElement('b');title.textContent='Could not load party rooms';const detail=document.createElement('p');detail.textContent=String(e.message||e);const retry=document.createElement('button');retry.className='secondary';retry.textContent='Try again';retry.addEventListener('click',refreshPartyRooms);card.append(title,detail,retry);host.append(card);showAppError('Party rooms could not load',e)}
}
function choosePartyCoverFile(){
 return new Promise(resolve=>{
  const input=document.createElement('input');input.type='file';input.accept='image/jpeg,image/png,image/webp';
  input.addEventListener('change',()=>resolve(input.files?.[0]||null),{once:true});
  input.addEventListener('cancel',()=>resolve(null),{once:true});
  input.click();
 });
}
$('#createPartyBtn')?.addEventListener('click',async()=>{
 if(!supabaseClient||!currentUser){openAuth('login');toast('Sign in first to create a party.');return}
 const roomName=(prompt('Room Name:','Sargam Party')||'').trim().slice(0,50);if(!roomName)return;
 const modeInput=(prompt('Room Mode likhen: MULTI ya SOLO','MULTI')||'MULTI').trim().toLowerCase();
 if(!['multi','solo'].includes(modeInput)){toast('Mode sirf MULTI ya SOLO ho sakta hai.','error');return}
 const joinInput=(prompt('Who Can Join? ANYONE / FOLLOWING','ANYONE')||'ANYONE').trim().toLowerCase();
 const joinMap={anyone:'anyone',following:'following'};
 if(!joinMap[joinInput]){toast('Join option sahi nahi hai.','error');return}
 const singInput=(prompt('Who Can Sing? ANYONE / FOLLOWING','ANYONE')||'ANYONE').trim().toLowerCase();
 const singMap={anyone:'anyone',following:'following'};
 if(!singMap[singInput]){toast('Singer option sahi nahi hai.','error');return}
 const language=(prompt('Room Language:','Hindi')||'Hindi').trim().slice(0,30);if(!language)return;
 const announcement=(prompt('Room Announcement (kam se kam 30 characters):','Welcome to our Sargam Party Room! Please respect everyone and enjoy singing together.')||'').trim().slice(0,500);
 if(announcement.length<30){toast('Room announcement kam se kam 30 characters ka hona chahiye.','error');return}
 try{
  const {data:room,error}=await supabaseClient.from('party_rooms').insert({
   host_id:currentUser.id,room_name:roomName,room_level:1,max_members:80,room_mode:modeInput,
   room_announcement:announcement,join_policy:joinMap[joinInput],
   sing_policy:singMap[singInput],room_language:language
  }).select('id,room_code').single();
  if(error)throw error;
  const {error:joinError}=await supabaseClient.from('party_room_members').insert({room_id:room.id,user_id:currentUser.id,member_role:'host'});
  if(joinError)throw joinError;
  if(confirm('Room cover photo add karna hai?')){
   const coverFile=await choosePartyCoverFile();
   if(coverFile){
    if(!['image/jpeg','image/png','image/webp'].includes(coverFile.type)||coverFile.size>5*1024*1024){toast('JPG, PNG ya WEBP photo 5 MB se chhoti honi chahiye.','error')}
    else{
     const ext=coverFile.type==='image/png'?'png':coverFile.type==='image/webp'?'webp':'jpg';
     const path=currentUser.id+'/'+room.id+'.'+ext;
     const {error:uploadError}=await supabaseClient.storage.from('party-room-covers').upload(path,coverFile,{upsert:true,contentType:coverFile.type});
     if(uploadError)showAppError('Room photo upload nahi hua',uploadError);
     else{
      const {data:publicData}=supabaseClient.storage.from('party-room-covers').getPublicUrl(path);
      const {error:photoError}=await supabaseClient.from('party_rooms').update({room_photo_url:publicData.publicUrl}).eq('id',room.id);
      if(photoError)showAppError('Room photo save nahi hua',photoError);
     }
    }
   }
  }
  await refreshPartyRooms();alert('Party Room ban gaya! Room ID: '+room.room_code);
  toast('Party Room created.');openPartyLive(room.id,room.room_code,roomName,currentUser.id,modeInput,'host');
 }catch(e){showAppError('Could not create party',e)}
});
$('#joinPartyBtn')?.addEventListener('click',async()=>{if(!supabaseClient||!currentUser){openAuth('login');toast('Sign in first to join a party.');return}const code=(prompt('Enter the 6-digit numeric room ID:')||'').trim();if(!code)return;if(!/^\d{6}$/.test(code)){toast('Room ID must contain exactly 6 numbers.','error');return}try{const {data:room,error}=await supabaseClient.from('party_rooms').select('id,room_name,host_id,room_mode,join_policy,sing_policy,room_language,room_announcement,room_photo_url').eq('room_code',code).eq('status','open').maybeSingle();if(error)throw error;if(!room)throw new Error('Room not found. Check the code and try again.');const {error:joinError}=await supabaseClient.from('party_room_members').insert({room_id:room.id,user_id:currentUser.id,member_role:'singer'});if(joinError&&joinError.code!=='23505')throw joinError;toast('Joined '+room.room_name+'.');refreshPartyRooms();openPartyLive(room.id,code,room.room_name,room.host_id,room.room_mode)}catch(e){showAppError('Could not join party room',e)}});
$('#refreshPartyBtn')?.addEventListener('click',refreshPartyRooms);

function setTimer(){const sec=Math.floor((Date.now()-started)/1000);$('#timer').textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0')}

let recordingsDb=null;
function openRecordingsDb(){return new Promise((resolve,reject)=>{const req=indexedDB.open('SargamStudioLocal',1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('recordings'))req.result.createObjectStore('recordings',{keyPath:'id'})};req.onsuccess=()=>{recordingsDb=req.result;resolve(recordingsDb)};req.onerror=()=>reject(req.error)})}
function recordingsStore(mode='readonly'){return recordingsDb.transaction('recordings',mode).objectStore('recordings')}
async function refreshSavedRecordings(){
 const host=$('#savedRecordings');if(!host)return;host.innerHTML='';
 try{
  if(!recordingsDb)await openRecordingsDb();
  const localRows=await new Promise((resolve,reject)=>{const q=recordingsStore().getAll();q.onsuccess=()=>resolve(q.result.map(x=>({...x,cloud:false})));q.onerror=()=>reject(q.error)});
  let cloudRows=[];
  if(supabaseClient&&currentUser){
   const {data,error}=await supabaseClient.from('recordings').select('id,title,audio_path,mime_type,duration_seconds,created_at').eq('user_id',currentUser.id).order('created_at',{ascending:false});
   if(error)throw error;
   cloudRows=(data||[]).map(x=>({...x,cloud:true,createdAt:new Date(x.created_at).getTime()}));
  }
  const rows=[...cloudRows,...localRows].sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
  if(!rows.length){host.innerHTML='<p class="tiny-note">No saved recordings yet. Record your voice and save it here.</p>';return}
  rows.forEach(item=>{
   const row=document.createElement('div');row.className='saved-record';
   const info=document.createElement('div');info.className='saved-record-info';
   const name=document.createElement('b');name.textContent=item.title||'My singing';
   const date=document.createElement('small');date.textContent=(item.cloud?'Cloud · ':'This device · ')+new Date(item.createdAt).toLocaleString();
   info.append(name,date);
   const play=document.createElement('button');play.className='secondary';play.textContent='▶';play.setAttribute('aria-label','Play saved recording');play.onclick=()=>loadSavedRecording(item);
   const del=document.createElement('button');del.className='secondary';del.textContent='Delete';del.onclick=async()=>{if(!confirm('Delete this saved recording?'))return;try{
    if(item.cloud){const {error:storageError}=await supabaseClient.storage.from('recordings').remove([item.audio_path]);if(storageError)throw storageError;const {error}=await supabaseClient.from('recordings').delete().eq('id',item.id).eq('user_id',currentUser.id);if(error)throw error}
    else await new Promise((resolve,reject)=>{const q=recordingsStore('readwrite').delete(item.id);q.onsuccess=resolve;q.onerror=()=>reject(q.error)});
    if(audioUrl){URL.revokeObjectURL(audioUrl);audioUrl=null}refreshSavedRecordings();toast('Recording deleted.');
   }catch(e){toast('Delete failed: '+e.message)}};
   row.append(info,play,del);host.append(row);
  });
 }catch(e){host.textContent='Could not load recordings: '+(e.message||'Please try again.')}
}
async function saveCurrentRecording(){
 if(!latestRecordingBlob)return;
 const title=selected.title||'My singing';
 try{
  if(supabaseClient&&currentUser){
   const ext=latestRecordingBlob.type.includes('mp4')?'m4a':latestRecordingBlob.type.includes('ogg')?'ogg':latestRecordingBlob.type.includes('mpeg')?'mp3':'webm';
   const filePath=currentUser.id+'/'+(crypto.randomUUID?crypto.randomUUID():Date.now().toString())+'.'+ext;
   const {error:uploadError}=await supabaseClient.storage.from('recordings').upload(filePath,latestRecordingBlob,{contentType:latestRecordingBlob.type||'audio/webm',upsert:false});
   if(uploadError)throw uploadError;
   const {error:rowError}=await supabaseClient.from('recordings').insert({user_id:currentUser.id,title,audio_path:filePath,mime_type:latestRecordingBlob.type||'audio/webm',duration_seconds:Math.max(1,Math.round((Date.now()-started)/1000))});
   if(rowError){await supabaseClient.storage.from('recordings').remove([filePath]);throw rowError}
   toast('Recording saved securely to your account.');
  }else{
   if(!recordingsDb)await openRecordingsDb();
   const item={id:Date.now(),title,createdAt:Date.now(),blob:latestRecordingBlob};
   await new Promise((resolve,reject)=>{const q=recordingsStore('readwrite').put(item);q.onsuccess=resolve;q.onerror=()=>reject(q.error)});
   toast('Saved on this device. Sign in to sync it to your account.');
  }
  refreshSavedRecordings();
 }catch(e){toast('Could not save: '+(e.message||'Please try again.'))}
}
async function loadSavedRecording(item){
 try{
  let blob=item.blob;
  if(item.cloud){const {data,error}=await supabaseClient.storage.from('recordings').download(item.audio_path);if(error)throw error;blob=data}
  if(audioUrl)URL.revokeObjectURL(audioUrl);
  latestRecordingBlob=blob;audioUrl=URL.createObjectURL(blob);$('#playback').src=audioUrl;$('#playback').hidden=false;$('#playBtn').disabled=false;$('#downloadBtn').disabled=false;$('#keepRecordingBtn').disabled=true;$('#recordStatus').textContent='Playing saved recording: '+(item.title||'My singing');
  buildEffectGraph();if(audioContext?.state==='suspended')await audioContext.resume();$('#playback').play();
 }catch(e){toast('Could not open recording: '+(e.message||'Please retry.'))}
}
$('#downloadBtn').onclick=()=>{if(!latestRecordingBlob)return;const a=document.createElement('a');a.href=URL.createObjectURL(latestRecordingBlob);a.download='sargam-studio-recording.webm';a.click()};
$('#keepRecordingBtn').onclick=saveCurrentRecording;
openRecordingsDb().then(refreshSavedRecordings).catch(()=>{$('#savedRecordings').textContent='Local recording storage is unavailable in this browser.'});


$('#recordBtn').onclick=async()=>{if(recorder&&recorder.state==='recording'){recorder.stop();return}try{if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw new Error('Recording is not supported in this browser.');const stream=await navigator.mediaDevices.getUserMedia({audio:true});chunks=[];recorder=new MediaRecorder(stream);recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};recorder.onstop=()=>{const blob=new Blob(chunks,{type:recorder.mimeType||'audio/webm'});latestRecordingBlob=blob;$('#keepRecordingBtn').disabled=false;if(audioUrl)URL.revokeObjectURL(audioUrl);audioUrl=URL.createObjectURL(blob);$('#playback').src=audioUrl;$('#playback').hidden=false;$('#playBtn').disabled=false;$('#downloadBtn').disabled=false;$('#recordStatus').textContent='Recording ready. Play it or save the audio.';stream.getTracks().forEach(t=>t.stop());$('#recordBtn').classList.remove('recording');$('#level').classList.remove('live');clearInterval(tick)};recorder.start();started=Date.now();setTimer();tick=setInterval(setTimer,500);$('#recordBtn').classList.add('recording');$('#level').classList.add('live');$('#recordStatus').textContent='Recording… tap the mic to finish'}catch(e){toast(e.message==='Recording is not supported in this browser.'?e.message:'Microphone permission is needed. Allow it in browser settings and use HTTPS.')}};
let audioContext=null,mediaSource=null,effectNodes=[],activeEffect='normal';
function clearEffectGraph(){if(mediaSource){mediaSource.disconnect();effectNodes.forEach(n=>{try{n.disconnect()}catch(e){}});effectNodes=[]}}
function buildEffectGraph(){
 const audio=$('#playback');if(!audioUrl)return;
 const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx){$('#effectStatus').textContent='Voice effects are not supported in this browser.';return}
 try{
  if(!audioContext){audioContext=new Ctx();mediaSource=audioContext.createMediaElementSource(audio)}
  clearEffectGraph();
  if(activeEffect==='normal'){mediaSource.connect(audioContext.destination)}
  else if(activeEffect==='echo'){
   const dry=audioContext.createGain(),delay=audioContext.createDelay(1),feedback=audioContext.createGain(),wet=audioContext.createGain();
   delay.delayTime.value=.28;feedback.gain.value=.32;wet.gain.value=.42;
   mediaSource.connect(dry);dry.connect(audioContext.destination);mediaSource.connect(delay);delay.connect(feedback);feedback.connect(delay);delay.connect(wet);wet.connect(audioContext.destination);effectNodes=[dry,delay,feedback,wet];
  }else{
   const filter=audioContext.createBiquadFilter(),gain=audioContext.createGain();
   filter.type=activeEffect==='deep'?'lowshelf':'highshelf';filter.frequency.value=activeEffect==='deep'?180:2800;filter.gain.value=activeEffect==='deep'?7:6;gain.gain.value=.92;
   mediaSource.connect(filter);filter.connect(gain);gain.connect(audioContext.destination);effectNodes=[filter,gain];
  }
  $('#effectStatus').textContent=({normal:'Normal voice selected',echo:'Echo effect selected',deep:'Deep voice effect selected',bright:'Bright voice effect selected'})[activeEffect];
 }catch(e){$('#effectStatus').textContent='Could not apply this effect on this device.'}
}
$$('.effect-chip').forEach(btn=>btn.addEventListener('click',async()=>{activeEffect=btn.dataset.effect;$$('.effect-chip').forEach(x=>x.classList.toggle('active',x===btn));if(audioUrl){buildEffectGraph();if(audioContext?.state==='suspended')await audioContext.resume()}else{$('#effectStatus').textContent='Effect selected. Record a voice, then press Play to hear it.'}}));
$('#playBtn').onclick=async()=>{if(!audioUrl)return;buildEffectGraph();if(audioContext?.state==='suspended')await audioContext.resume();$('#playback').play()};
function openDrawer(){ $('#drawerBackdrop').hidden=false;$('#menuBtn').setAttribute('aria-expanded','true');refreshWallet() }
function closeDrawer(){ $('#drawerBackdrop').hidden=true;$('#menuBtn').setAttribute('aria-expanded','false') }
$('#menuBtn').onclick=openDrawer;$('#drawerClose').onclick=closeDrawer;
$('#drawerBackdrop').addEventListener('click',e=>{if(e.target===$('#drawerBackdrop'))closeDrawer()});
function showDrawerPanel(name){['Profile','Password','Email','Recharge','Delete'].forEach(x=>$('#drawer'+x).hidden=x.toLowerCase()!==name);if(name==='recharge')loadCoinHistory();if(name==='delete'){$('#deleteAccountConfirm').value='';$('#deleteAccountBtn').disabled=true}}
$$('[data-drawer-action]').forEach(btn=>btn.addEventListener('click',()=>{const name=btn.dataset.drawerAction;if(!currentUser){toast('Please sign in first.');openAuth('login');return}showDrawerPanel(name);if(name==='profile')$('#editDisplayName')?.focus()}));
async function refreshWallet(){if(!supabaseClient||!currentUser){$('#coinBalance').textContent='0';return}try{const {data,error}=await supabaseClient.from('wallets').select('coin_balance').eq('user_id',currentUser.id).maybeSingle();if(error)throw error;$('#coinBalance').textContent=Number(data?.coin_balance||0).toLocaleString('en-IN')}catch(e){$('#coinBalance').textContent='—';console.warn('Wallet load failed',e)}}
async function loadCoinHistory(){if(!supabaseClient||!currentUser){$('#coinHistory').innerHTML='<p class="tiny-note">Sign in to view your coin history.</p>';return}try{const {data,error}=await supabaseClient.from('coin_transactions').select('id,amount_paise,coins,status,created_at').eq('user_id',currentUser.id).order('created_at',{ascending:false}).limit(10);if(error)throw error;const host=$('#coinHistory');host.innerHTML='';if(!data?.length){host.innerHTML='<p class="tiny-note">No recharge history yet.</p>';return}data.forEach(item=>{const row=document.createElement('div');row.className='coin-history-row';const left=document.createElement('span');left.textContent='₹'+(item.amount_paise/100).toFixed(0)+' · '+item.coins+' coins';const right=document.createElement('small');right.textContent=item.status+' · '+new Date(item.created_at).toLocaleDateString();row.append(left,right);host.append(row)})}catch(e){$('#coinHistory').textContent='Could not load history: '+e.message}}
$('#saveDisplayName').onclick=async()=>{if(!currentUser||!supabaseClient){toast('Please sign in first.');return}const display_name=$('#editDisplayName').value.trim();if(display_name.length<2||display_name.length>60){toast('Name must be 2 to 60 characters.');return}const {data,error}=await supabaseClient.auth.updateUser({data:{display_name}});if(error){toast('Name update failed: '+error.message);return}updateProfile(data.user);const {error:profileError}=await supabaseClient.from('singer_profiles').upsert({user_id:currentUser.id,display_name},{onConflict:'user_id'});if(profileError){toast('Account name saved, but singer profile sync failed: '+profileError.message);return}toast('Profile name updated.')};
$('#saveProfileBio').onclick=async()=>{if(!currentUser||!supabaseClient){toast('Please sign in first.');return}const bio=$('#editProfileBio').value.trim();if(bio.length>180){toast('Bio must be 180 characters or less.');return}const {data,error}=await supabaseClient.auth.updateUser({data:{bio}});if(error){toast('Bio update failed: '+error.message,'error');return}updateProfile(data.user);toast('Profile bio updated.')};
$('#saveAccountPassword').onclick=async()=>{if(!currentUser||!supabaseClient){toast('Please sign in first.');return}const password=$('#newAccountPassword').value;if(password.length<8){toast('Password must be at least 8 characters.');return}const {error}=await supabaseClient.auth.updateUser({password});if(error){toast('Password update failed: '+error.message);return}$('#newAccountPassword').value='';toast('Password updated successfully.')};
$('#saveAccountEmail').onclick=async()=>{if(!currentUser||!supabaseClient){toast('Please sign in first.');return}const email=$('#newAccountEmail').value.trim();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){toast('Enter a valid email address.');return}const {error}=await supabaseClient.auth.updateUser({email});if(error){toast('Email update failed: '+error.message);return}toast('Confirmation link sent. Confirm the new email to finish changing it.')};

$('#deleteAccountConfirm')?.addEventListener('input',e=>{$('#deleteAccountBtn').disabled=e.target.value!=='DELETE MY ACCOUNT'});
$('#deleteAccountBtn')?.addEventListener('click',async()=>{
 if(!currentUser||!supabaseClient){toast('Please sign in first.');return}
 if($('#deleteAccountConfirm').value!=='DELETE MY ACCOUNT'){toast('Type the confirmation phrase exactly.');return}
 if(!confirm('Final warning: permanently delete your account and all cloud data? This cannot be undone.'))return;
 const button=$('#deleteAccountBtn');button.disabled=true;button.textContent='Deleting account…';
 try{
  const {data,error}=await supabaseClient.functions.invoke('sargam-account-admin',{body:{action:'delete_account',confirmation:'DELETE MY ACCOUNT'}});
  if(error)throw error;if(!data?.success)throw new Error(data?.error||'Account deletion did not complete.');
  await supabaseClient.auth.signOut({scope:'local'});closeDrawer();updateProfile(null);toast('Your Sargam Studio account and cloud files were deleted.');
 }catch(e){toast('Account was not deleted: '+(e.message||'Please retry.'));button.disabled=false;button.textContent='Delete my account permanently'}
});
async function callAdminFunction(body){
 const {data,error}=await supabaseClient.functions.invoke('sargam-account-admin',{body});
 if(error)throw error;if(data?.error)throw new Error(data.error);return data;
}
async function checkAdminAccess(){
 const entry=$('#adminEntry');if(!entry)return;
 if(!currentUser||!supabaseClient){entry.hidden=true;$('#adminPanel').hidden=true;return}
 try{const data=await callAdminFunction({action:'list_reports'});entry.hidden=data.role!=='admin'&&data.role!=='moderator';}
 catch(e){entry.hidden=true;$('#adminPanel').hidden=true;}
}
function makeAdminActionButton(label,decision,reportId){
 const button=document.createElement('button');button.type='button';button.className='admin-action';button.textContent=label;
 button.addEventListener('click',async()=>{if(!confirm('Confirm moderation action: '+label+'?'))return;button.disabled=true;try{await callAdminFunction({action:'moderate_report',report_id:reportId,decision});toast('Moderation action saved.');await refreshAdminReports()}catch(e){toast('Action failed: '+(e.message||'Please retry.'));button.disabled=false}});
 return button;
}
async function refreshAdminReports(){
 const host=$('#adminReportsList');if(!host)return;
 if(!currentUser||!supabaseClient){host.textContent='Please sign in with an approved moderator account.';return}
 host.textContent='Loading reports…';$('#refreshAdminReports').disabled=true;
 try{
  const data=await callAdminFunction({action:'list_reports'});$('#adminEntry').hidden=false;$('#adminPanelNotice').textContent=data.reports.length+' report(s) · Access: '+data.role;
  host.innerHTML='';
  if(!data.reports.length){host.innerHTML='<div class="empty-card">No reports to review. Great!</div>';return}
  data.reports.forEach(report=>{
   const card=document.createElement('article');card.className='admin-report-card';
   const head=document.createElement('div');head.className='admin-report-head';
   const title=document.createElement('b');title.textContent='Report · '+report.reason;
   const status=document.createElement('span');status.className='admin-report-status';status.textContent=report.status;
   head.append(title,status);
   const meta=document.createElement('small');meta.textContent='Created '+new Date(report.created_at).toLocaleString()+' · Report ID '+report.id;
   const detail=document.createElement('p');detail.textContent=report.details||'No additional details supplied.';
   const target=document.createElement('small');target.textContent='Reported account: '+report.reported_user_id;
   card.append(head,meta,detail,target);
   if(report.post){const post=document.createElement('blockquote');post.textContent='Moment by '+(report.post.author_name||'Singer')+': '+(report.post.caption||'');card.append(post)}
   if(report.status==='pending'||report.status==='reviewed'){
    const actions=document.createElement('div');actions.className='admin-report-actions';
    actions.append(makeAdminActionButton('Mark reviewed','reviewed',report.id),makeAdminActionButton('Dismiss','dismissed',report.id));
    if(report.post)actions.append(makeAdminActionButton('Delete Moment','delete_moment',report.id));
    else actions.append(makeAdminActionButton('Mark actioned','actioned',report.id));
    card.append(actions);
   }
   host.append(card);
  });
 }catch(e){host.textContent='Admin access unavailable: '+(e.message||'Please retry.');}
 finally{$('#refreshAdminReports').disabled=false}
}
$('#openAdminPanel')?.addEventListener('click',()=>{$('#adminPanel').hidden=false;refreshAdminReports();$('#adminPanel').scrollIntoView({behavior:'smooth',block:'start'})});
$('#refreshAdminReports')?.addEventListener('click',refreshAdminReports);
async function startCoinRecharge(rupees,button){
 if(!currentUser||!supabaseClient){openAuth('login');toast('Sign in before recharging coins.');return}
 if(!Number.isInteger(rupees)||rupees<10||rupees>5000){toast('Choose a valid recharge amount.');return}
 if(typeof window.Razorpay!=='function'){toast('Secure payment screen could not load. Check your internet and try again.');return}
 if(button)button.disabled=true;
 $('#paymentNote').textContent='Creating a secure payment order…';
 try{
  const {data,error}=await supabaseClient.functions.invoke('sargam-recharge',{body:{action:'create_order',amount_rupees:rupees}});
  if(error)throw error;if(!data?.success)throw new Error(data?.error||'Could not start recharge.');
  const checkout=new window.Razorpay({
   key:data.key_id,amount:data.amount,currency:data.currency,order_id:data.order_id,
   name:'Sargam Studio',description:rupees+' coins recharge',
   prefill:{email:currentUser.email||''},notes:{transaction_id:data.transaction_id},
   theme:{color:'#c45aab'},
   handler:async response=>{
    $('#paymentNote').textContent='Payment received. Verifying securely…';
    try{
     const result=await supabaseClient.functions.invoke('sargam-recharge',{body:{
      action:'verify_payment',transaction_id:data.transaction_id,
      razorpay_order_id:response.razorpay_order_id,
      razorpay_payment_id:response.razorpay_payment_id,
      razorpay_signature:response.razorpay_signature
     }});
     if(result.error)throw result.error;
     if(!result.data?.success)throw new Error(result.data?.error||'Payment verification is pending.');
     $('#paymentNote').textContent='Recharge successful: '+result.data.coins_added+' coins added.';
     toast(result.data.coins_added+' coins added to your wallet!');
     refreshWallet();loadCoinHistory();
    }catch(e){
     $('#paymentNote').textContent='Payment submitted; wallet verification needs attention. Payment ID: '+response.razorpay_payment_id;
     toast('Payment verification pending. Keep your payment ID for support.');
     loadCoinHistory();
    }
   },
   modal:{ondismiss:()=>{$('#paymentNote').textContent='Payment window closed. No coins were added.'}}
  });
  checkout.on('payment.failed',response=>{const reason=response.error?.description||'Payment failed';$('#paymentNote').textContent=reason;toast(reason)});
  checkout.open();
 }catch(e){
  const message=e.message||'Recharge could not start.';
  $('#paymentNote').textContent=message;toast(message);
 }finally{if(button)button.disabled=false}
}
$$('[data-recharge]').forEach(btn=>btn.addEventListener('click',()=>startCoinRecharge(Number(btn.dataset.recharge),btn)));

function authConfigured(){return !!(window.SARGAM_CONFIG?.supabaseUrl&&window.SARGAM_CONFIG?.supabaseAnonKey&&window.supabase?.createClient)}
function openAuth(mode='login'){$('#authBackdrop').classList.add('open');$('#authChoiceActions').hidden=false;$('#authDetail').hidden=true;$('#authTitle').textContent='Enjoy all features after log in.';applyAppLanguage();$('#authDetailMessage').textContent='';if(mode!=='login')showAuthDetails(mode)}
function showAuthDetails(mode='login',method='email'){$('#authChoiceActions').hidden=true;$('#authDetail').hidden=false;$('#authTitle').textContent='Welcome to Sargam';applyAppLanguage();setAuthMethod(method);setAuthMode(mode);$('#authDetailMessage').textContent='';}

function closeAuth(){$('#authBackdrop').classList.remove('open')}
function setAuthMode(mode){authMode=mode;const registering=mode==='register',recovery=mode==='recovery';$('#loginTab').hidden=recovery;$('#registerTab').hidden=recovery;$('#loginTab').classList.toggle('active',!registering&&!recovery);$('#registerTab').classList.toggle('active',registering);$('#nameField').hidden=!registering;$('#authName').required=registering;$('#authPassword').autocomplete=registering||recovery?'new-password':'current-password';$('#authPassword').placeholder=recovery?'Enter your new password':'At least 8 characters';$('#authSubmit').textContent=recovery?'Update password':registering?(authMethod==='email'?'Create account':'Send signup OTP'):(authMethod==='email'?'Sign in securely':'Send login OTP');$('#authTitle').textContent=recovery?'Set a new password':registering?'Create your singer account':'Welcome to Sargam';$('#forgotPassword').hidden=authMethod!=='email'||registering||recovery;document.querySelectorAll('.auth-methods').forEach(el=>el.hidden=recovery);otpPending=false;$('#otpField').hidden=true;$('#authOtp').required=false;$('#resendOtp').hidden=true;$('#passwordField').hidden=recovery?false:authMethod!=='email';$('#emailField').hidden=recovery?true:authMethod!=='email';$('#phoneField').hidden=recovery?true:authMethod==='email';$('#authPassword').required=authMethod==='email'||recovery;$('#authEmail').required=authMethod==='email'&&!recovery;$('#authPhone').required=authMethod==='phone'&&!recovery;}
function setAuthMethod(method){authMethod=method;const email=method==='email';$('#emailMethod').classList.toggle('active',email);$('#phoneMethod').classList.toggle('active',!email);$('#emailField').hidden=!email;$('#passwordField').hidden=!email;$('#phoneField').hidden=email;$('#authEmail').required=email;$('#authPassword').required=email;$('#authPhone').required=!email;setAuthMode(authMode);$('#authDetailMessage').textContent=email?'Use email and password, or create an account.':'Use your full phone number with country code, e.g. +91…'}
function updateProfile(user){
 currentUser=user||null;
 const identifier=user?(user.email||user.phone||'Singer'):'You are browsing as a guest';
 const displayName=user?(user.user_metadata?.display_name||user.email?.split('@')[0]||user.phone||'Singer'):'Guest singer';
 $('#profileName').textContent=displayName;
 $('#profileHandle').textContent='@'+(user?.user_metadata?.username||user?.email?.split('@')[0]||user?.phone?.replace(/\\D/g,'').slice(-8)||'guest').toLowerCase().replace(/[^a-z0-9_]/g,'');
 const avatarUrl=user?.user_metadata?.avatar_url;const coverUrl=user?.user_metadata?.profile_cover_url;const avatar=$('#profileAvatar');avatar.textContent=avatarUrl?'':(displayName.trim().charAt(0).toUpperCase()||'♫');avatar.style.backgroundImage=avatarUrl?'url("'+avatarUrl+'")':'';avatar.classList.toggle('has-photo',!!avatarUrl);const cover=$('#profileCover');if(cover)cover.style.backgroundImage=coverUrl?'linear-gradient(#120d1b66,#120d1b88),url("'+coverUrl+'")':'';
 $('#profileEmail').textContent=identifier;$('#profileBio').textContent=user?.user_metadata?.bio||'Your voice, your stage. Add a short bio to introduce yourself.';$('#profileLevel').textContent='LV. '+String(user?.user_metadata?.singer_level??0);$('#signupBtn').hidden=!!user;$('#userActions').hidden=!user;
 $('#drawerGuestNote').textContent=user?'Signed in as '+identifier:'Sign in to edit your account and sync your wallet.';
 $('#editDisplayName').value=user?.user_metadata?.display_name||'';$('#editProfileBio').value=user?.user_metadata?.bio||'';
 $('#profileFollowers').textContent='0';$('#profileFollowing').textContent='0';$('#profileSongCount').textContent='…';
 if(typeof refreshSavedRecordings==='function')refreshSavedRecordings();if(typeof refreshWallet==='function')refreshWallet();refreshProfileSongStats();refreshMomentPosts();refreshSingerStats();refreshSingerDiscovery();checkAdminAccess();
}
async function refreshSingerStats(){
 if(!currentUser||!supabaseClient){$('#profileFollowers').textContent='0';$('#profileFollowing').textContent='0';return}
 try{
  const [followers,following]=await Promise.all([
   supabaseClient.from('singer_follows').select('follower_id',{count:'exact',head:true}).eq('following_id',currentUser.id),
   supabaseClient.from('singer_follows').select('following_id',{count:'exact',head:true}).eq('follower_id',currentUser.id)
  ]);
  if(followers.error||following.error)throw followers.error||following.error;
  $('#profileFollowers').textContent=String(followers.count||0);$('#profileFollowing').textContent=String(following.count||0);$('#profileFollowersDetail').textContent=String(followers.count||0)+' followers';$('#profileFollowingDetail').textContent='Following '+String(following.count||0)+' singers';
 }catch(e){console.warn('Singer stats unavailable',e)}
}
let singerSearchTimer=null;
async function refreshSingerDiscovery(query=''){
 const host=$('#singerDiscoveryList');if(!host)return;
 if(!currentUser||!supabaseClient){host.innerHTML='<div class="empty-card"><b>Sign in to discover singers</b><p>Find singers and follow them to build your music community.</p><button class="primary" id="singerSignInBtn" type="button">Sign in</button></div>';$('#singerSignInBtn')?.addEventListener('click',()=>openAuth('login'));return}
 host.innerHTML='<div class="empty-card">Finding singers…</div>';
 try{
  let request=supabaseClient.from('singer_profiles').select('user_id,display_name,username').neq('user_id',currentUser.id).order('created_at',{ascending:false}).limit(40);
  const term=query.trim();if(term)request=request.ilike('display_name','%'+term.replace(/[,%()]/g,'')+'%');
  const {data:profiles,error}=await request;if(error)throw error;
  if(!profiles?.length){host.innerHTML='<div class="empty-card"><b>No singers found</b><p>Try another name. Invite friends to join Sargam Studio.</p></div>';return}
  const ids=profiles.map(p=>p.user_id);const {data:blockedRows,error:blockedError}=await supabaseClient.from('user_blocks').select('blocked_id').eq('blocker_id',currentUser.id).in('blocked_id',ids);if(blockedError)throw blockedError;const blockedSet=new Set((blockedRows||[]).map(x=>x.blocked_id));
  const [{data:following,error:followError},{data:counts,error:countError}]=await Promise.all([
   supabaseClient.from('singer_follows').select('following_id').eq('follower_id',currentUser.id).in('following_id',ids),
   supabaseClient.from('singer_follows').select('following_id').in('following_id',ids)
  ]);
  if(followError)throw followError;if(countError)throw countError;
  host.innerHTML='';
  profiles.forEach(profile=>{
   const card=document.createElement('article');card.className='singer-discovery-card';
   const avatar=document.createElement('div');avatar.className='singer-discovery-avatar';avatar.textContent=(profile.display_name||'S').trim().charAt(0).toUpperCase();
   const details=document.createElement('div');details.className='singer-discovery-details';
   const name=document.createElement('b');name.textContent=profile.display_name||'Singer';
   const handle=document.createElement('small');handle.textContent='@'+(profile.username||'singer');
   const followerCount=document.createElement('small');followerCount.textContent=(counts||[]).filter(x=>x.following_id===profile.user_id).length+' followers';
   details.append(name,handle,followerCount);
   const isFollowing=(following||[]).some(x=>x.following_id===profile.user_id);
   const btn=document.createElement('button');btn.type='button';btn.className='singer-follow-btn'+(isFollowing?' following':'');btn.textContent=isFollowing?'Following':'＋ Follow';
   btn.onclick=async()=>{btn.disabled=true;const result=isFollowing?await supabaseClient.from('singer_follows').delete().eq('follower_id',currentUser.id).eq('following_id',profile.user_id):await supabaseClient.from('singer_follows').insert({follower_id:currentUser.id,following_id:profile.user_id});if(result.error){toast(result.error.message);btn.disabled=false;return}refreshSingerDiscovery($('#singerSearch')?.value||'');refreshSingerStats()};
   const safety=document.createElement('div');safety.className='singer-safety-actions';const block=document.createElement('button');block.type='button';block.className='safety-action';block.textContent=blockedSet.has(profile.user_id)?'Unblock':'Block';block.onclick=()=>toggleUserBlock(profile.user_id,profile.display_name||'this singer');const report=document.createElement('button');report.type='button';report.className='safety-action';report.textContent='Report';report.onclick=()=>submitContentReport(profile.user_id);safety.append(block,report);card.append(avatar,details,btn,safety);host.append(card);
  });
 }catch(error){console.error('Singer discovery error',error);host.innerHTML='<div class="empty-card"><b>Could not load singers</b><p>'+String(error.message||'Please try again.')+'</p></div>'}
}
$('#singerSearch')?.addEventListener('input',e=>{clearTimeout(singerSearchTimer);const value=e.target.value;singerSearchTimer=setTimeout(()=>refreshSingerDiscovery(value),250)});
async function refreshProfileSongStats(){
 const countEl=$('#profileSongCount'),preview=$('#profileSongPreview'),songList=$('#profileSongList');if(!countEl)return;
 const hosts=[preview,songList].filter(Boolean);
 const renderEmpty=message=>hosts.forEach(host=>host.innerHTML='<p class="tiny-note">'+message+'</p>');
 if(!currentUser||!supabaseClient){countEl.textContent='0';renderEmpty('Sign in and save a recording to build your song list.');return}
 try{
  const {data,error}=await supabaseClient.from('recordings').select('id,title,created_at').eq('user_id',currentUser.id).order('created_at',{ascending:false}).limit(20);if(error)throw error;
  const {count,error:countError}=await supabaseClient.from('recordings').select('id',{count:'exact',head:true}).eq('user_id',currentUser.id);if(countError)throw countError;
  countEl.textContent=String(count||0);
  if(!data?.length){renderEmpty('No songs yet. Record your voice and save your first song.');return}
  hosts.forEach(host=>{host.innerHTML='';data.slice(0,host===songList?20:3).forEach(item=>{const row=document.createElement('div');row.className='profile-song-row';const title=document.createElement('b');title.textContent=item.title||'My singing';const date=document.createElement('small');date.textContent=new Date(item.created_at).toLocaleDateString();row.append(title,date);host.append(row)})});
 }catch(e){countEl.textContent='—';renderEmpty('Could not load songs: '+(e.message||'Please try again.'))}
}

/* Private one-to-one messaging */
let activeMessageUser=null,messageRealtimeChannel=null,messageSearchTimer=null;
function messageProfileLabel(profile){return profile?.display_name||profile?.username||'Sargam singer'}
function renderMessagePerson(profile,preview=''){
 const button=document.createElement('button');button.type='button';button.className='message-person';
 const avatar=document.createElement('span');avatar.className='message-person-avatar';avatar.textContent=messageProfileLabel(profile).trim().charAt(0).toUpperCase()||'♫';
 const info=document.createElement('span');info.className='message-person-info';
 const name=document.createElement('b');name.textContent=messageProfileLabel(profile);
 const handle=document.createElement('small');handle.textContent=profile?.username?'@'+profile.username:'Sargam singer';
 const last=document.createElement('span');last.textContent=preview;
 info.append(name,handle,last);button.append(avatar,info);
 button.addEventListener('click',()=>openMessageThread(profile));return button;
}
async function searchMessageSingers(query){
 const host=$('#messageSearchResults');if(!host)return;
 if(!currentUser||!supabaseClient){host.hidden=false;host.innerHTML='<div class="empty-card"><b>Sign in first</b><p>Log in to find and message singers.</p><button class="primary" id="messageSignInBtn" type="button">Sign in</button></div>';$('#messageSignInBtn')?.addEventListener('click',()=>openAuth('login'));return}
 const term=query.trim();if(term.length<2){host.hidden=true;host.innerHTML='';return}
 host.hidden=false;host.textContent='Searching singers…';
 try{
  const safe=term.replace(/[,%()]/g,' ').trim();
  const {data,error}=await supabaseClient.from('singer_profiles').select('user_id,display_name,username').neq('user_id',currentUser.id).or('display_name.ilike.%'+safe+'%,username.ilike.%'+safe+'%').limit(15);
  if(error)throw error;
  host.innerHTML='';
  if(!data?.length){host.innerHTML='<div class="empty-card"><b>No singers found</b><p>Try another name or username.</p></div>';return}
  data.forEach(profile=>host.append(renderMessagePerson(profile,'Tap to start a private chat')));
 }catch(e){host.textContent='Could not search singers: '+(e.message||'Please retry.')}
}
async function refreshMessageConversations(){
 const host=$('#messageConversations');if(!host)return;
 if(!supabaseClient||!currentUser){host.innerHTML='<div class="empty-card"><div class="empty-icon">🔒</div><b>Sign in to use Messages</b><p>Chat privately with other Sargam singers.</p><button class="primary" id="messageLoginBtn" type="button">Sign in</button></div>';$('#messageLoginBtn')?.addEventListener('click',()=>openAuth('login'));return}
 host.innerHTML='<div class="empty-card">Loading conversations…</div>';
 try{
  const id=currentUser.id;
  const {data,error}=await supabaseClient.from('direct_messages').select('id,sender_id,recipient_id,body,read_at,created_at').or('sender_id.eq.'+id+',recipient_id.eq.'+id).order('created_at',{ascending:false}).limit(200);
  if(error)throw error;
  const latest=new Map();
  (data||[]).forEach(msg=>{const other=msg.sender_id===id?msg.recipient_id:msg.sender_id;if(!latest.has(other))latest.set(other,msg)});
  if(!latest.size){host.innerHTML='<div class="empty-card"><div class="empty-icon">✉</div><b>No conversations yet</b><p>Search a singer above and send your first message.</p></div>';return}
  const ids=[...latest.keys()];
  const {data:profiles,error:profileError}=await supabaseClient.from('singer_profiles').select('user_id,display_name,username').in('user_id',ids);
  if(profileError)throw profileError;
  const map=new Map((profiles||[]).map(p=>[p.user_id,p]));
  host.innerHTML='';
  ids.forEach(other=>{const msg=latest.get(other);const profile=map.get(other)||{user_id:other,display_name:'Sargam singer'};const preview=(msg.sender_id===id?'You: ':'')+msg.body;host.append(renderMessagePerson(profile,preview.slice(0,90)))});
 }catch(e){host.textContent='Could not load messages: '+(e.message||'Please retry.')}
}

async function refreshNotifications(){
 const host=$('#notificationsList');if(!host)return;
 if(!supabaseClient||!currentUser){host.innerHTML='<div class="tiny-note">Sign in to see your activity notifications.</div>';return}
 host.innerHTML='<div class="tiny-note">Loading activity…</div>';
 try{
  const {data,error}=await supabaseClient.from('notifications')
   .select('id,actor_id,actor_name,notification_type,message,entity_id,read_at,created_at')
   .order('created_at',{ascending:false}).limit(40);
  if(error)throw error;
  if(!data?.length){host.innerHTML='<div class="empty-card"><b>You are all caught up</b><p>New messages, followers and Moment activity will appear here.</p></div>';return}
  host.innerHTML='';
  data.forEach(item=>{
   const button=document.createElement('button');button.type='button';button.className='notification-row'+(item.read_at?' read':' unread');
   const icon=document.createElement('span');icon.className='notification-icon';
   icon.textContent=({message:'✉',follow:'♥',moment_like:'♡',moment_comment:'💬'})[item.notification_type]||'♫';
   const copy=document.createElement('span');copy.className='notification-copy';
   const title=document.createElement('b');title.textContent=item.actor_name||'Singer';
   const body=document.createElement('span');body.textContent=' '+item.message;
   const time=document.createElement('small');time.textContent=new Date(item.created_at).toLocaleString();
   copy.append(title,body,time);button.append(icon,copy);
   if(!item.read_at){const dot=document.createElement('i');dot.className='notification-dot';button.append(dot)}
   button.addEventListener('click',async()=>{
    if(!item.read_at){
     const {error:readError}=await supabaseClient.from('notifications').update({read_at:new Date().toISOString()}).eq('id',item.id);
     if(readError){showAppError('Could not mark notification read',readError);return}
    }
    await refreshNotificationCount();
    if(item.notification_type==='message'&&item.actor_id){
     const {data:profile,error:profileError}=await supabaseClient.from('singer_profiles').select('user_id,display_name,username').eq('user_id',item.actor_id).maybeSingle();
     if(profileError){showAppError('Could not open sender profile',profileError);return}
     if(profile){showTab('message');await openMessageThread(profile)}
    }else if(item.notification_type==='moment_like'||item.notification_type==='moment_comment'){
     showTab('moment');refreshMomentPosts();
    }else{
     await refreshNotifications();
    }
   });
   host.append(button);
  });
 }catch(e){host.innerHTML='';const error=document.createElement('div');error.className='empty-card';error.textContent='Could not load notifications: '+(e.message||'Please retry.');host.append(error)}
}
async function refreshNotificationCount(){
 const badge=$('#messageUnreadBadge'),label=$('#notificationCount');
 if(!badge&&!label)return;
 if(!supabaseClient||!currentUser){if(badge)badge.hidden=true;if(label)label.textContent='0';return}
 try{
  const {count,error}=await supabaseClient.from('notifications').select('id',{count:'exact',head:true}).is('read_at',null);
  if(error)throw error;
  const total=Number(count||0);
  if(badge){badge.textContent=total>99?'99+':String(total);badge.hidden=total===0}
  if(label)label.textContent=String(total);
 }catch(e){console.warn('Notification count unavailable',e)}
}
$('#notificationsRefreshBtn')?.addEventListener('click',()=>{refreshNotifications();refreshNotificationCount()});

async function openMessageThread(profile){
 if(!currentUser||!supabaseClient){openAuth('login');return}
 activeMessageUser=profile;$('#messageThreadName').textContent=messageProfileLabel(profile);$('#messageThreadHandle').textContent=profile.username?'@'+profile.username:'Sargam singer';
 $('#messageThreadPanel').hidden=false;$('#messageConversations').hidden=true;$('#messageSearchResults').hidden=true;
 await refreshMessageThread();$('#messageComposer').focus();
}
async function refreshMessageThread(){
 if(!activeMessageUser||!currentUser||!supabaseClient)return;
 const host=$('#messageThread');host.innerHTML='<p class="tiny-note">Loading messages…</p>';
 const me=currentUser.id,other=activeMessageUser.user_id;
 try{
  const filter='and(sender_id.eq.'+me+',recipient_id.eq.'+other+'),and(sender_id.eq.'+other+',recipient_id.eq.'+me+')';
  const {data,error}=await supabaseClient.from('direct_messages').select('id,sender_id,recipient_id,body,created_at,read_at').or(filter).order('created_at',{ascending:true}).limit(150);
  if(error)throw error;
  host.innerHTML='';
  if(!data?.length){host.innerHTML='<p class="tiny-note">Say hello and start the conversation.</p>'}
  (data||[]).forEach(msg=>{const bubble=document.createElement('div');bubble.className='message-bubble'+(msg.sender_id===me?' mine':'');const body=document.createElement('div');body.textContent=msg.body;const time=document.createElement('time');time.textContent=new Date(msg.created_at).toLocaleString();bubble.append(body,time);host.append(bubble)});
  host.scrollTop=host.scrollHeight;
  const {error:readError}=await supabaseClient.from('direct_messages').update({read_at:new Date().toISOString()}).eq('sender_id',other).eq('recipient_id',me).is('read_at',null);
  if(readError)console.warn('Could not mark messages read',readError);
 }catch(e){host.textContent='Could not open chat: '+(e.message||'Please retry.')}
}
async function sendDirectMessage(event){
 event.preventDefault();if(!currentUser||!activeMessageUser)return;
 const field=$('#messageComposer'),body=field.value.trim();if(!body)return;
 const send=$('#messageSendForm button[type="submit"]');send.disabled=true;
 try{
  const {error}=await supabaseClient.from('direct_messages').insert({sender_id:currentUser.id,recipient_id:activeMessageUser.user_id,body});
  if(error)throw error;field.value='';await refreshMessageThread();await refreshMessageConversations();
 }catch(e){toast('Message not sent: '+(e.message||'Please retry.'))}
 finally{send.disabled=false;field.focus()}
}
function setupMessageRealtime(){
 if(!supabaseClient||!currentUser)return;
 if(messageRealtimeChannel){supabaseClient.removeChannel(messageRealtimeChannel);messageRealtimeChannel=null}
 messageRealtimeChannel=supabaseClient.channel('sargam-direct-messages-'+currentUser.id)
  .on('postgres_changes',{event:'INSERT',schema:'public',table:'direct_messages'},payload=>{
   const m=payload.new||{};if(m.sender_id===currentUser?.id||m.recipient_id===currentUser?.id){refreshMessageConversations();if(activeMessageUser&&(m.sender_id===activeMessageUser.user_id||m.recipient_id===activeMessageUser.user_id))refreshMessageThread()}
  })
  .on('postgres_changes',{event:'INSERT',schema:'public',table:'notifications',filter:'recipient_id=eq.'+currentUser.id},()=>{refreshNotifications();refreshNotificationCount()})
  .subscribe();
 refreshNotificationCount();
}
$('#messageSearch')?.addEventListener('input',e=>{clearTimeout(messageSearchTimer);const q=e.target.value;messageSearchTimer=setTimeout(()=>searchMessageSingers(q),250)});
$('#clearMessageSearch')?.addEventListener('click',()=>{$('#messageSearch').value='';$('#messageSearchResults').hidden=true;$('#messageSearchResults').innerHTML=''});
$('#messageSendForm')?.addEventListener('submit',sendDirectMessage);
$('#messageBackBtn')?.addEventListener('click',()=>{activeMessageUser=null;$('#messageThreadPanel').hidden=true;$('#messageConversations').hidden=false;refreshMessageConversations()});

async function ensureSupabaseLibrary(){
 if(window.supabase?.createClient)return;
 await new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src='https://unpkg.com/@supabase/supabase-js@2';
  script.async=true;
  script.onload=()=>window.supabase?.createClient?resolve():reject(new Error('Supabase SDK loaded but createClient is missing'));
  script.onerror=()=>reject(new Error('Could not load Supabase SDK from either CDN'));
  document.head.appendChild(script);
 });
}
async function initAuth(){
 try{
  if(!window.SARGAM_CONFIG?.supabaseUrl||!window.SARGAM_CONFIG?.supabaseAnonKey)throw new Error('Cloud configuration is missing (config.js).');
  await ensureSupabaseLibrary();
  supabaseClient=window.supabase.createClient(window.SARGAM_CONFIG.supabaseUrl,window.SARGAM_CONFIG.supabaseAnonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  const {data,error}=await supabaseClient.auth.getSession();
  if(error)throw error;
  updateProfile(data.session?.user||null);
  if(data.session?.user){
   try{setupMessageRealtime()}catch(realtimeError){console.warn('Message realtime setup skipped',realtimeError)}
  }
  supabaseClient.auth.onAuthStateChange((event,session)=>{
   updateProfile(session?.user||null);
   if(session?.user){try{setupMessageRealtime()}catch(realtimeError){console.warn('Message realtime setup skipped',realtimeError)}}
   else if(messageRealtimeChannel){supabaseClient.removeChannel(messageRealtimeChannel);messageRealtimeChannel=null;activeMessageUser=null;}
   if(event==='PASSWORD_RECOVERY'){openAuth('recovery');$('#authDetailMessage').textContent='Enter a new password for your account.';return}
   if(session?.user&&event!=='PASSWORD_RECOVERY'){closeAuth();if(event==='SIGNED_IN'){showTab('profile');refreshPartyRooms()}}
  });
 }catch(e){
  console.error('Auth initialization failed',e);
  const detail=String(e?.message||e||'Unknown connection error');
  const message='Account service could not connect: '+detail;
  const authMessage=$('#authMessage');if(authMessage)authMessage.textContent=message;
  const authDetailMessage=$('#authDetailMessage');if(authDetailMessage)authDetailMessage.textContent=message;
  toast(message,'error');
 }
}

$('#profileSettingsBtn').onclick=()=>{if(currentUser){openDrawer();showDrawerPanel('profile')}else openAuth('login')};$('#viewMyRecordings').onclick=()=>{showTab('sing');setTimeout(()=>$('#savedRecordings')?.scrollIntoView({behavior:'smooth',block:'center'}),120)};
$('#signupBtn').onclick=()=>{if(!authConfigured()){toast('Supabase connection is missing from this app build.');return}openAuth('login')};
$('#emailLogin').onclick=()=>showAuthDetails('login','email');
$('#phoneLogin').onclick=()=>showAuthDetails('login','phone');
$('#backToChoices').onclick=()=>{$('#authChoiceActions').hidden=false;$('#authDetail').hidden=true;$('#authTitle').textContent='Enjoy all features after log in.'};
$('#googleLogin').onclick=async()=>{if(!$('#termsAgree').checked){$('#authMessage').textContent='Please agree to the Terms and Privacy Policy.';return}if(!supabaseClient){$('#authMessage').textContent='Account service is not configured.';return}try{const {error}=await supabaseClient.auth.signInWithOAuth({provider:'google',options:{redirectTo:authRedirectUrl()}});if(error)throw error}catch(e){const raw=String(e.message||'');const friendly=/provider.*not enabled/i.test(raw)?'Google sign-in abhi Supabase mein enable nahi hai. Google OAuth Client ID aur Client Secret configure karna zaroori hai.':(raw||'Google sign-in could not start.');$('#authMessage').textContent=friendly;$('#authDetailMessage').textContent=friendly;toast(friendly,'error')}};
$('#facebookLogin').onclick=async()=>{if(!$('#termsAgree').checked){$('#authMessage').textContent='Please agree to the Terms and Privacy Policy.';return}if(!supabaseClient){$('#authMessage').textContent='Account service is not configured.';return}try{const {error}=await supabaseClient.auth.signInWithOAuth({provider:'facebook',options:{redirectTo:authRedirectUrl()}});if(error)throw error}catch(e){const raw=String(e.message||'');const friendly=/provider.*not enabled/i.test(raw)?'Facebook sign-in abhi Supabase mein enable nahi hai. Facebook App ID aur App Secret configure karna zaroori hai.':(raw||'Facebook sign-in could not start.');$('#authMessage').textContent=friendly;$('#authDetailMessage').textContent=friendly;toast(friendly,'error')}};
$('#termsLink').onclick=e=>{e.preventDefault();$('#authMessage').textContent='Terms of Service: Use Sargam Studio respectfully and only upload content you have rights to.'};
$('#privacyLink').onclick=e=>{e.preventDefault();$('#authMessage').textContent='Privacy: Account and recording data is handled according to Sargam Studio privacy settings.'};
$('#authClose').onclick=closeAuth;$('#authBackdrop').addEventListener('click',e=>{if(e.target===$('#authBackdrop'))closeAuth()});$('#loginTab').onclick=()=>setAuthMode('login');$('#registerTab').onclick=()=>setAuthMode('register');$('#emailMethod').onclick=()=>setAuthMethod('email');$('#phoneMethod').onclick=()=>setAuthMethod('phone');
$('#authForm').addEventListener('submit',async e=>{e.preventDefault();if(!supabaseClient){$('#authDetailMessage').textContent='Account service is not configured. No data was sent.';return}$('#authSubmit').disabled=true;$('#authDetailMessage').textContent='Please wait…';try{if(authMode!=='recovery'&&!$('#termsAgree').checked)throw new Error('Please accept the Terms and Privacy Policy to continue.');
 if(authMode==='recovery'){const password=$('#authPassword').value;if(password.length<8)throw new Error('Use a password with at least 8 characters.');const {error}=await supabaseClient.auth.updateUser({password});if(error)throw error;toast('Password updated successfully.');closeAuth();setAuthMode('login');}
 else if(authMethod==='email'){
  const email=$('#authEmail').value.trim(),password=$('#authPassword').value,name=$('#authName').value.trim();if(password.length<8)throw new Error('Use a password with at least 8 characters.');
  if(authMode==='register'){const {data,error}=await supabaseClient.auth.signUp({email,password,options:{data:{display_name:name||email.split('@')[0]},emailRedirectTo:authRedirectUrl()}});if(error)throw error;if(data.session){toast('Account created successfully.');closeAuth()}else{$('#authDetailMessage').textContent='Account created. Check your email confirmation link, then sign in.'}}
  else{const {error}=await supabaseClient.auth.signInWithPassword({email,password});if(error)throw error;toast('Signed in successfully.');closeAuth()}
 }else{
  const phone=$('#authPhone').value.trim();if(!/^\+[1-9]\d{7,14}$/.test(phone))throw new Error('Enter phone number with country code, e.g. +919876543210.');
  if(!otpPending){const name=$('#authName').value.trim();const {error}=await supabaseClient.auth.signInWithOtp({phone,options:{shouldCreateUser:authMode==='register',data:{display_name:name||'Singer'}}});if(error)throw error;otpPending=true;$('#otpField').hidden=false;$('#authOtp').required=true;$('#resendOtp').hidden=false;$('#authSubmit').textContent='Verify OTP';$('#authDetailMessage').textContent='OTP requested. Enter the 6-digit code sent to your phone.'}
  else{const token=$('#authOtp').value.trim();if(!/^\d{6}$/.test(token))throw new Error('Enter the 6-digit OTP.');const {error}=await supabaseClient.auth.verifyOtp({phone,token,type:'sms'});if(error)throw error;toast('Phone verified. You are signed in.');closeAuth()}
 }
 }catch(err){$('#authDetailMessage').textContent=err.message||'Could not complete authentication. Please try again.'}finally{$('#authSubmit').disabled=false}});
$('#resendOtp').onclick=async()=>{if(!supabaseClient)return;$('#authDetailMessage').textContent='Requesting a new OTP…';try{const phone=$('#authPhone').value.trim();const {error}=await supabaseClient.auth.signInWithOtp({phone,options:{shouldCreateUser:authMode==='register'}});if(error)throw error;$('#authDetailMessage').textContent='A new OTP was sent. Enter the latest 6-digit code.'}catch(e){$('#authDetailMessage').textContent=e.message||'Could not resend OTP.'}};
$('#forgotPassword').onclick=async()=>{if(!supabaseClient)return;const email=$('#authEmail').value.trim();if(!email){$('#authDetailMessage').textContent='Enter your email address first.';return}$('#authDetailMessage').textContent='Sending password reset email…';try{const {error}=await supabaseClient.auth.resetPasswordForEmail(email,{redirectTo:authRedirectUrl()});if(error)throw error;$('#authDetailMessage').textContent='If the email is registered, a password reset link has been sent.'}catch(e){$('#authDetailMessage').textContent=e.message||'Could not send reset email.'}};
$('#logoutBtn').onclick=async()=>{if(!supabaseClient)return;const {error}=await supabaseClient.auth.signOut();if(error){toast('Sign out failed. Please retry.');return}updateProfile(null);toast('You have signed out.')};$('#refreshProfileBtn').onclick=async()=>{if(!supabaseClient)return;const {data,error}=await supabaseClient.auth.getUser();if(error){toast('Could not refresh profile.');return}updateProfile(data.user||null);await Promise.all([refreshSingerStats(),refreshProfileSongStats(),refreshWallet()]);toast('Profile refreshed.')};

// Profile image and cover uploads. Images are resized before upload to keep mobile data usage low.
async function uploadSargamImage(file,kind){
 if(!currentUser||!supabaseClient){openAuth('login');return}
 if(!file||!file.type.startsWith('image/')){toast('Please choose an image file.');return}
 if(file.size>8*1024*1024){toast('Image must be smaller than 8 MB.');return}
 try{
  const image=await new Promise((resolve,reject)=>{const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{URL.revokeObjectURL(url);resolve(img)};img.onerror=reject;img.src=url});
  const canvas=document.createElement('canvas'),max=kind==='avatar'?640:1500,scale=Math.min(1,max/Math.max(image.width,image.height));
  canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale);
  canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.84));if(!blob)throw new Error('Image processing failed.');
  const path=currentUser.id+'/'+kind+'-'+Date.now()+'.jpg';
  const {error:upErr}=await supabaseClient.storage.from('profile-media').upload(path,blob,{contentType:'image/jpeg',upsert:true});if(upErr)throw upErr;
  const {data}=supabaseClient.storage.from('profile-media').getPublicUrl(path);
  const key=kind==='avatar'?'avatar_url':'profile_cover_url';
  const {data:userData,error}=await supabaseClient.auth.updateUser({data:{[key]:data.publicUrl}});
  if(error)throw error;
  updateProfile(userData.user||currentUser);
  toast(kind==='avatar'?'Profile photo updated.':'Profile cover updated.');
 }catch(e){toast('Photo upload failed: '+(e.message||'Check profile-media Storage setup.'))}
}
$('#profileAvatar')?.addEventListener('click',()=>{if(!currentUser){openAuth('login');return}$('#profilePhotoInput')?.click()});
$('#profileCover')?.addEventListener('click',e=>{if(e.target.closest('button,a'))return;if(!currentUser){openAuth('login');return}$('#profileCoverInput')?.click()});
const profilePhotoPicker=document.createElement('input');profilePhotoPicker.type='file';profilePhotoPicker.accept='image/*';profilePhotoPicker.hidden=true;profilePhotoPicker.id='profilePhotoInput';document.body.append(profilePhotoPicker);
profilePhotoPicker.addEventListener('change',e=>{uploadSargamImage(e.target.files?.[0],'avatar');e.target.value=''});
$('#profileCoverInput')?.addEventListener('change',e=>{uploadSargamImage(e.target.files?.[0],'cover');e.target.value=''});
$('#partyBackgroundInput')?.addEventListener('change',async e=>{
 const file=e.target.files?.[0];e.target.value='';
 if(!file||!currentUser||!supabaseClient||!activeParty){toast('Join a live party first.');return}
 try{
  const path=currentUser.id+'/party-'+activeParty.roomId+'-'+Date.now()+'.jpg';
  const {error}=await supabaseClient.storage.from('profile-media').upload(path,file,{contentType:file.type,upsert:true});if(error)throw error;
  const {data}=supabaseClient.storage.from('profile-media').getPublicUrl(path);
  $('#partyLivePanel').style.backgroundImage='linear-gradient(#171323d9,#171323e8),url("'+data.publicUrl+'")';
  if(partyChannel)await partyChannel.send({type:'broadcast',event:'room_background',payload:{url:data.publicUrl}});
  toast('Party background updated for this session.');
 }catch(err){toast('Room photo upload failed: '+(err.message||'Check Storage setup.'))}
});
function partyRoomNotice(message,kind='message',authorName=''){
 const host=$('#partyRoomChat');if(!host)return;
 const empty=host.querySelector('.party-chat-empty');if(empty)empty.remove();
 const line=document.createElement('div');line.className='party-chat-line';
 const label=document.createElement('b');label.textContent=kind==='gift'?'🎁 Gift':kind==='duet'?'🎤 Duet invite':'💬 '+(authorName||currentUser?.user_metadata?.display_name||'Singer');
 const body=document.createElement('span');body.textContent=message;line.append(label,body);host.append(line);host.scrollTop=host.scrollHeight;
}
async function refreshPartyChatHistory(){
 if(!activeParty||!supabaseClient)return;
 const host=$('#partyRoomChat');if(!host)return;
 try{
  const {data,error}=await supabaseClient.from('party_room_messages').select('id,author_name,body,created_at').eq('room_id',activeParty.roomId).order('created_at',{ascending:true}).limit(100);
  if(error)throw error;
  host.innerHTML='';
  if(!data?.length){host.innerHTML='<div class="party-chat-empty">Welcome! Say hello to everyone 👋</div>';return}
  data.forEach(row=>partyRoomNotice(row.body,'message',row.author_name));
 }catch(error){showAppError('Party chat history could not load',error)}
}
$('#partyDuetBtn')?.addEventListener('click',async()=>{
 if(!activeParty||!partyChannel){toast('Join the live mic first.');return}
 const name=currentUser?.user_metadata?.display_name||'Singer';
 await partyChannel.send({type:'broadcast',event:'party_duet',payload:{name,message:name+' is inviting you to sing a duet!'}});
 partyRoomNotice(name+' invited the room to a duet.','duet');toast('Duet invite sent to the room.');
});
async function sendPartyChatMessage(message){
 if(!activeParty||!partyChannel||!currentUser){toast('Join the party room first.');return}
 message=(message||'').trim().slice(0,240);if(!message)return;
 const name=(currentUser.user_metadata?.display_name||currentUser.email?.split('@')[0]||'Singer').slice(0,80);
 try{
  const {error:saveError}=await supabaseClient.from('party_room_messages').insert({room_id:activeParty.roomId,user_id:currentUser.id,author_name:name,body:message});
  if(saveError)throw saveError;
  const {error:broadcastError}=await partyChannel.send({type:'broadcast',event:'party_message',payload:{name,message}});
  partyRoomNotice(message,'message',name);
  if(broadcastError)toast('Message saved. Live delivery may be delayed.');
 }catch(error){showAppError('Party message could not be saved',error)}
}
$('#partyChatForm')?.addEventListener('submit',async e=>{e.preventDefault();const input=$('#partyChatInput');const message=input?.value||'';await sendPartyChatMessage(message);if(input)input.value=''});
$('#partySongListBtn')?.addEventListener('click',()=>{
 const panel=$('#partyLivePanel');if(!panel)return;
 const expanded=panel.classList.toggle('show-party-songs');
 const button=$('#partySongListBtn');if(button){button.setAttribute('aria-expanded',String(expanded));button.textContent=expanded?'✕ Close Songs':'🎵 Song List'}
 if(expanded)$('#partySongSearch')?.focus();
});
$('#partyInviteBtn')?.addEventListener('click',async()=>{
 if(!activeParty){toast('Join a Party Room first.');return}
 const code=activeParty.roomCode||$('#partyLiveRoomCode')?.textContent||'';
 const message='Join my Sargam Studio Party Room! Room ID: '+code;
 const url=location.href.split('?')[0]+'?room='+encodeURIComponent(code);
 try{
  if(navigator.share){await navigator.share({title:'Sargam Studio Party',text:message,url});}
  else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(message+' '+url);toast('Room invite copied. Share it with friends.');}
  else{prompt('Copy this room invite:',message+' '+url);}
 }catch(error){if(error?.name!=='AbortError')showAppError('Party invite could not be shared',error)}
});
$('#partyChatBtn')?.addEventListener('click',async()=>{
 const message=(prompt('Write a party room message:')||'').trim();
 if(message)await sendPartyChatMessage(message);
});
$('#partyGiftBtn')?.addEventListener('click',async()=>{
 if(!activeParty||!partyChannel){toast('Join the live mic first.');return}
 const gift=(prompt('Choose a free gift: 🌹 Rose, ❤️ Heart, ⭐ Star, 🎁 Gift','🌹')||'').trim().slice(0,12);if(!gift)return;
 const name=currentUser?.user_metadata?.display_name||'Singer';
 await partyChannel.send({type:'broadcast',event:'party_gift',payload:{name,gift}});
 partyRoomNotice(name+' sent '+gift+' (free room gift).','gift');toast('Free gift sent!');
});



/* Party Room singing mode, persistent queue and shared karaoke playback */
let partySongQueue=[];
let partyRoomMode='multi';
let partySongObjectUrl=null;
let partySongLoading=false;
function renderPartyRoomMode(mode,broadcast=true){
 partyRoomMode=mode==='solo'?'solo':'multi';
 document.querySelectorAll('[data-party-mode]').forEach(button=>button.classList.toggle('active',button.dataset.partyMode===partyRoomMode));
 const hint=$('#partyModeHint');if(hint)hint.textContent=partyRoomMode==='solo'?'Solo performance mode · one singer at a time':'Sing together with up to 9 live mics';
 const grid=$('#partySeatGrid');if(grid)grid.classList.toggle('solo-mode',partyRoomMode==='solo');
 if(partyChannel)syncPartyPeers();
 if(broadcast&&partyChannel){
  partyChannel.send({type:'broadcast',event:'party_mode',payload:{mode:partyRoomMode,by:currentUser?.id}});
  if(activeParty?.hostId===currentUser?.id||activeParty?.memberRole==='co_owner'){
   supabaseClient.rpc('change_party_room_mode',{p_room_id:activeParty.roomId,p_room_mode:partyRoomMode})
    .then(({error})=>{if(error){showAppError('Room mode could not be saved',error);toast('Room mode save nahi hua.','error')}});
  }
 }
}
document.querySelectorAll('[data-party-mode]').forEach(button=>button.addEventListener('click',()=>{
 if(!activeParty){toast('Join a Party Room first.');return}
 if(activeParty.hostId!==currentUser?.id&&activeParty.memberRole!=='co_owner'){toast('Only the Host or Co-owner can change Room Mode.');return}
 renderPartyRoomMode(button.dataset.partyMode,true);
}));
$('#partyRoomInfoBtn')?.addEventListener('click',async()=>{
 if(!activeParty||!supabaseClient)return;
 try{
  const {data:room,error}=await supabaseClient.from('party_rooms')
   .select('room_name,room_code,room_level,room_points,max_members,room_mode,room_announcement,join_policy,sing_policy,room_language,room_photo_url')
   .eq('id',activeParty.roomId).single();
  if(error)throw error;
  const details='Room: '+room.room_name+'\\nID: '+room.room_code+'\\nLevel: '+room.room_level+'\\nMembers limit: '+room.max_members+'\\nMode: '+String(room.room_mode||'multi').toUpperCase()+'\\nJoin: '+room.join_policy+'\\nSing: '+room.sing_policy+'\\nLanguage: '+room.room_language+'\\n\\nAnnouncement:\\n'+(room.room_announcement||'Not set');
  alert(details);
  if(activeParty.hostId!==currentUser?.id)return;
  if(!confirm('Room announcement ya cover photo URL update karna hai?'))return;
  const announcement=(prompt('New announcement (minimum 30 characters):',room.room_announcement||'')||'').trim();
  if(announcement.length<30){toast('Announcement kam se kam 30 characters ka hona chahiye.','error');return}
  const photo=(prompt('Cover photo URL (blank = keep current):',room.room_photo_url||'')||'').trim();
  const update={room_announcement:announcement};
  if(photo){if(!/^https?:\/\//i.test(photo)){toast('Photo URL http/https hona chahiye.','error');return}update.room_photo_url=photo}
  const {error:updateError}=await supabaseClient.from('party_rooms').update(update).eq('id',activeParty.roomId);
  if(updateError)throw updateError;
  toast('Room info updated.');
 }catch(e){showAppError('Room info could not be loaded',e)}
});
$('#partyManageBtn')?.addEventListener('click',async()=>{
 if(!activeParty||!supabaseClient)return;
 if(activeParty.hostId!==currentUser?.id){toast('Co-owner manage kar sakta hai mode; co-owner appointment sirf Host karega.');return}
 try{
  const {data:members,error}=await supabaseClient.from('party_room_members').select('user_id,member_role').eq('room_id',activeParty.roomId).neq('member_role','host');
  if(error)throw error;
  if(!members?.length){toast('Abhi room mein koi aur member nahi hai.');return}
  const ids=members.map(m=>m.user_id);
  const {data:profiles,error:profileError}=await supabaseClient.from('profiles').select('id,display_name,username').in('id',ids);
  if(profileError)throw profileError;
  const lines=members.map((m,i)=>{const p=(profiles||[]).find(x=>x.id===m.user_id);return (i+1)+'. '+(p?.display_name||p?.username||m.user_id.slice(0,8))+' — '+m.member_role}).join('\\n');
  const choice=prompt('ROOM MEMBERS / CO-OWNER MANAGEMENT\\n'+lines+'\\n\\nMember number choose karein:');
  if(choice===null)return;
  const index=Number(choice)-1;
  if(!Number.isInteger(index)||index<0||index>=members.length){toast('Member number sahi nahi hai.','error');return}
  const member=members[index],makeCoOwner=member.member_role!=='co_owner';
  const {error:roleError}=await supabaseClient.rpc('set_party_room_co_owner',{p_room_id:activeParty.roomId,p_user_id:member.user_id,p_make_co_owner:makeCoOwner});
  if(roleError)throw roleError;
  toast(makeCoOwner?'Co-owner appointed.':'Co-owner removed.');
  await refreshPartyRooms();
 }catch(e){showAppError('Room management failed',e)}
});
function renderPartySongQueue(){
 const host=$('#partySongQueue');if(!host)return;
 host.innerHTML='';
 const count=$('#partyQueueCount');if(count)count.textContent=partySongQueue.length+' song'+(partySongQueue.length===1?'':'s');
 if(!partySongQueue.length){host.innerHTML='<div class="party-queue-empty">No songs in queue yet. Upload a karaoke track to start singing!</div>';return}
 partySongQueue.forEach((song,index)=>{
  const row=document.createElement('div');row.className='party-queue-row'+(song.status==='playing'?' is-playing':'');
  const number=document.createElement('span');number.className='party-queue-number';number.textContent=String(index+1);
  const details=document.createElement('div');details.className='party-queue-details';
  const title=document.createElement('b');title.textContent=song.title;
  const by=document.createElement('small');by.textContent='Requested by '+(song.requester_name||'Singer')+(song.audio_path?' · Karaoke audio':' · title only');
  details.append(title,by);row.append(number,details);
  if(song.audio_path){
   const play=document.createElement('button');play.type='button';play.className='party-queue-play';play.textContent=song.status==='playing'?'▶ Listen':'▶ Play';
   play.addEventListener('click',()=>startPartySong(song,true));row.append(play);
  }
  if(song.requested_by===currentUser?.id||activeParty?.hostId===currentUser?.id){
   const remove=document.createElement('button');remove.type='button';remove.className='party-queue-remove';remove.textContent='×';remove.setAttribute('aria-label','Remove song from queue');
   remove.addEventListener('click',()=>removePartyQueueItem(song.id));row.append(remove);
  }
  host.append(row);
 });
}
async function refreshPartySongQueue(){
 if(!activeParty||!supabaseClient)return;
 try{
  const {data,error}=await supabaseClient.from('party_room_songs').select('id,room_id,requested_by,requester_name,title,audio_path,audio_mime,duration_seconds,status,created_at').eq('room_id',activeParty.roomId).in('status',['queued','playing']).order('created_at',{ascending:true}).limit(50);
  if(error)throw error;
  partySongQueue=data||[];renderPartySongQueue();
 }catch(error){showAppError('Singing queue could not load',error)}
}
async function addPartyQueueItem(){
 if(!activeParty||!partyChannel||!currentUser){toast('Join a Party Room first.');return}
 const title=($('#partySongSearch')?.value||'').trim().slice(0,120);
 const file=$('#partySongAudioFile')?.files?.[0];
 if(!title){toast('Enter the song name first.');return}
 if(!file){toast('Choose the karaoke audio file so everyone can hear it.');return}
 if(!file.type.startsWith('audio/')){toast('Please choose an audio file.');return}
 if(file.size>20*1024*1024){toast('Audio file must be 20 MB or smaller.');return}
 const button=$('#partySongRequestBtn');if(button)button.disabled=true;
 const hint=$('#partyAudioHint');if(hint)hint.textContent='Uploading karaoke audio… please wait.';
 let path=null;
 try{
  const ext=(file.name.split('.').pop()||'audio').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,8)||'audio';
  path=activeParty.roomId+'/'+(crypto.randomUUID?crypto.randomUUID():Date.now().toString())+'.'+ext;
  const {error:uploadError}=await supabaseClient.storage.from('party-songs').upload(path,file,{contentType:file.type,upsert:false});
  if(uploadError)throw uploadError;
  const {error}=await supabaseClient.from('party_room_songs').insert({
   room_id:activeParty.roomId,requested_by:currentUser.id,
   requester_name:(currentUser.user_metadata?.display_name||currentUser.email?.split('@')[0]||'Singer').slice(0,80),
   title,audio_path:path,audio_mime:file.type,status:'queued'
  });
  if(error)throw error;
  $('#partySongSearch').value='';$('#partySongAudioFile').value='';
  if(hint)hint.textContent='Track added. Room members can now play it from the shared queue.';
  await refreshPartySongQueue();toast('Karaoke track added to the room queue.');
 }catch(error){
  if(path)await supabaseClient.storage.from('party-songs').remove([path]).catch(()=>{});
  if(hint)hint.textContent='Upload failed: '+(error.message||'Please try again.');
  showAppError('Karaoke track could not be added',error);
 }finally{if(button)button.disabled=false}
}
$('#partySongRequestBtn')?.addEventListener('click',addPartyQueueItem);
document.querySelectorAll('[data-party-preset]').forEach(button=>button.addEventListener('click',()=>{
 const input=$('#partySongSearch');if(input){input.value=button.dataset.partyPreset;input.focus();toast('Now choose a karaoke audio file and tap Add.')}
}));
async function removePartyQueueItem(id){
 const song=partySongQueue.find(item=>item.id===id);if(!song||!activeParty)return;
 try{
  const {error}=await supabaseClient.from('party_room_songs').delete().eq('id',id).eq('room_id',activeParty.roomId);
  if(error)throw error;
  if(song.audio_path&&song.requested_by===currentUser?.id)await supabaseClient.storage.from('party-songs').remove([song.audio_path]);
  await refreshPartySongQueue();
 }catch(error){showAppError('Song could not be removed from queue',error)}
}
async function startPartySong(song,broadcast=true,startedAt=Date.now()){
 if(!song?.audio_path||!activeParty||!supabaseClient||partySongLoading)return;
 partySongLoading=true;
 const panel=$('#partyNowPlaying'),player=$('#partySongPlayer'),status=$('#partyPlayerStatus');
 try{
  if(status)status.textContent='Loading room karaoke audio…';
  const {data,error}=await supabaseClient.storage.from('party-songs').download(song.audio_path);
  if(error)throw error;
  if(partySongObjectUrl)URL.revokeObjectURL(partySongObjectUrl);
  partySongObjectUrl=URL.createObjectURL(data);player.src=partySongObjectUrl;
  $('#partyNowPlayingTitle').textContent=song.title;
  if(panel)panel.hidden=false;
  await new Promise((resolve,reject)=>{player.oncanplay=resolve;player.onerror=()=>reject(new Error('This audio format could not be played on your device.'));player.load()});
  const elapsed=Math.max(0,(Date.now()-startedAt)/1000);
  try{player.currentTime=Math.min(elapsed,Math.max(0,(player.duration||elapsed)-0.5))}catch(e){}
  await player.play();
  if(status)status.textContent='Playing in this room · use headphones to avoid echo.';
  if(broadcast&&partyChannel){
   const startedAt=Date.now();
   await partyChannel.send({type:'broadcast',event:'party_song_start',payload:{song_id:song.id,started_at:startedAt}});
   const {error:statusError}=await supabaseClient.from('party_room_songs').update({status:'playing'}).eq('id',song.id).eq('room_id',activeParty.roomId);
   if(statusError)console.warn('Could not mark room song as playing',statusError);
  }
 }catch(error){if(status)status.textContent='Playback failed: '+(error.message||'Tap play again.');showAppError('Room karaoke could not play',error)}
 finally{partySongLoading=false}
}

$('#partySongPlayer')?.addEventListener('ended',async()=>{
 const player=$('#partySongPlayer');const song=partySongQueue.find(item=>item.status==='playing'&&item.audio_path);
 if(!song||activeParty?.hostId!==currentUser?.id)return;
 const {error}=await supabaseClient.from('party_room_songs').update({status:'completed'}).eq('id',song.id).eq('room_id',activeParty.roomId);
 if(error)showAppError('Could not finish the room song',error);
 else{const status=$('#partyPlayerStatus');if(status)status.textContent='Song finished · choose the next track from the queue.';await refreshPartySongQueue()}
});
async function handlePartySongStart(payload){
 if(!payload?.song_id||!activeParty)return;
 const song=partySongQueue.find(item=>item.id===payload.song_id);
 if(!song?.audio_path)return;
 await startPartySong(song,false,Number(payload.started_at)||Date.now());
}

/* Profile section navigation and profile metadata */
function setProfileSection(name){
 const allowed=['overview','moments','songs','followers','following','gifts','rank','covers','duets','albums','drafts'];
 const key=allowed.includes(name)?name:'songs';
 document.querySelectorAll('[data-profile-panel]').forEach(panel=>panel.classList.toggle('active',panel.dataset.profilePanel===key));
 document.querySelectorAll('#profileSectionTabs [data-profile-tab]').forEach(button=>button.classList.toggle('active',button.dataset.profileTab===key));
 if(key==='songs'||key==='covers'||key==='drafts'||key==='albums')refreshProfileSongStats();
 if(key==='followers'||key==='following'){refreshSingerStats();refreshProfileConnections(key)}
 if(key==='moments')refreshMyProfileMoments();
 if(key==='gifts')refreshProfileGiftHistory();
 if(key==='rank')refreshProfileActivityRank();
 if(key==='albums')refreshProfileAlbums();
}
document.querySelectorAll('[data-profile-tab]').forEach(button=>button.addEventListener('click',()=>setProfileSection(button.dataset.profileTab)));
document.querySelectorAll('[data-open-main-tab]').forEach(button=>button.addEventListener('click',()=>{const tab=button.dataset.openMainTab;document.querySelector('[data-tab="'+tab+'"]')?.click()}));


// Profile sections: load real account data instead of decorative counters.
async function refreshProfileConnections(kind){
 const host=$('#profile'+(kind==='followers'?'Followers':'Following')+'List');
 if(!host)return;
 if(!currentUser||!supabaseClient){host.innerHTML='<p class="tiny-note">Sign in to view this list.</p>';return}
 host.innerHTML='<p class="tiny-note">Loading singers…</p>';
 try{
  const column=kind==='followers'?'following_id':'follower_id';
  const target=kind==='followers'?'follower_id':'following_id';
  const {data:edges,error}=await supabaseClient.from('singer_follows').select(target).eq(column,currentUser.id).order('created_at',{ascending:false}).limit(100);
  if(error)throw error;
  const ids=(edges||[]).map(row=>row[target]);
  if(!ids.length){host.innerHTML='<div class="profile-info-card"><b>No '+kind+' yet</b><p>'+ (kind==='followers'?'When singers follow you, they will appear here.':'Find singers in Moment and follow their music.')+'</p></div>';return}
  const {data:profiles,error:profileError}=await supabaseClient.from('singer_profiles').select('user_id,display_name,username').in('user_id',ids);
  if(profileError)throw profileError;
  const byId=new Map((profiles||[]).map(p=>[p.user_id,p]));
  host.innerHTML='';
  ids.forEach(id=>{
   const p=byId.get(id)||{user_id:id,display_name:'Sargam singer'};
   const row=document.createElement('div');row.className='profile-connection-row';
   const avatar=document.createElement('span');avatar.className='profile-connection-avatar';avatar.textContent=(p.display_name||'S').trim().charAt(0).toUpperCase();
   const info=document.createElement('span');info.className='profile-connection-info';
   const name=document.createElement('b');name.textContent=p.display_name||'Singer';
   const handle=document.createElement('small');handle.textContent=p.username?'@'+p.username:'Sargam singer';
   info.append(name,handle);row.append(avatar,info);host.append(row);
  });
 }catch(error){host.innerHTML='';const msg=document.createElement('p');msg.className='tiny-note';msg.textContent='Could not load '+kind+': '+(error.message||'Please retry.');host.append(msg)}
}
async function refreshMyProfileMoments(){
 const panel=document.querySelector('[data-profile-panel="moments"]');
 if(!panel||!currentUser||!supabaseClient)return;
 const old=panel.querySelector('.profile-moments-list');
 if(old)old.remove();
 const host=document.createElement('div');host.className='profile-moments-list';host.innerHTML='<p class="tiny-note">Loading your Moments…</p>';panel.append(host);
 try{
  const {data,error}=await supabaseClient.from('moment_posts').select('id,caption,created_at').eq('user_id',currentUser.id).order('created_at',{ascending:false}).limit(30);
  if(error)throw error;
  host.innerHTML='';
  if(!data?.length){host.innerHTML='<div class="profile-info-card"><b>No Moments yet</b><p>Share your first update from the Moment tab.</p><button class="primary" type="button" data-open-main-tab="moment">Open Moments</button></div>';host.querySelector('[data-open-main-tab]')?.addEventListener('click',()=>showTab('moment'));return}
  data.forEach(item=>{const card=document.createElement('article');card.className='profile-info-card';const caption=document.createElement('p');caption.textContent=item.caption||'Shared a Moment';const date=document.createElement('small');date.textContent=new Date(item.created_at).toLocaleString();card.append(caption,date);host.append(card)});
 }catch(error){host.textContent='Could not load Moments: '+(error.message||'Please retry.')}
}


async function refreshProfileGiftHistory(){
 const host=$('#profileGiftHistory'),balance=$('#profileGiftBalance');if(!host||!balance)return;
 if(!currentUser||!supabaseClient){balance.textContent='Sign in required';host.textContent='Sign in to view wallet history.';return}
 try{
  const [{data:wallet,error:walletError},{data:rows,error}]=await Promise.all([
   supabaseClient.from('wallets').select('coin_balance').eq('user_id',currentUser.id).maybeSingle(),
   supabaseClient.from('coin_transactions').select('id,amount_paise,coins,status,created_at').eq('user_id',currentUser.id).order('created_at',{ascending:false}).limit(20)
  ]);
  if(walletError)throw walletError;if(error)throw error;
  balance.textContent=Number(wallet?.coin_balance||0).toLocaleString('en-IN')+' coins';const coinStat=$('#profileCoinValue');if(coinStat)coinStat.textContent=Number(wallet?.coin_balance||0).toLocaleString('en-IN');
  host.innerHTML='';
  if(!rows?.length){host.innerHTML='<p class="tiny-note">No wallet transactions yet.</p>';return}
  rows.forEach(item=>{const row=document.createElement('div');row.className='profile-connection-row';const left=document.createElement('b');left.textContent=(Number(item.coins)||0)+' coins';const right=document.createElement('small');right.textContent=item.status+' · '+new Date(item.created_at).toLocaleDateString();row.append(left,right);host.append(row)});
 }catch(e){host.textContent='Wallet history unavailable: '+(e.message||'Please retry.')}
}
async function refreshProfileActivityRank(){
 const score=$('#profileActivityScore'),breakdown=$('#profileActivityBreakdown');if(!score||!breakdown)return;
 if(!currentUser||!supabaseClient){score.textContent='Sign in required';breakdown.textContent='Sign in to calculate activity.';return}
 score.textContent='Calculating…';
 try{
  const [{count:songs,error:songError},{count:moments,error:momentError},{count:followers,error:followError}]=await Promise.all([
   supabaseClient.from('recordings').select('id',{count:'exact',head:true}).eq('user_id',currentUser.id),
   supabaseClient.from('moment_posts').select('id',{count:'exact',head:true}).eq('user_id',currentUser.id),
   supabaseClient.from('singer_follows').select('follower_id',{count:'exact',head:true}).eq('following_id',currentUser.id)
  ]);
  if(songError)throw songError;if(momentError)throw momentError;if(followError)throw followError;
  const total=(songs||0)*10+(moments||0)*5+(followers||0)*2;
  score.textContent=total.toLocaleString('en-IN')+' activity points';const rankStat=$('#profileRankValue');if(rankStat)rankStat.textContent=total.toLocaleString('en-IN');
  breakdown.textContent='Songs: '+(songs||0)+' · Moments: '+(moments||0)+' · Followers: '+(followers||0);
 }catch(e){score.textContent='Could not calculate';breakdown.textContent=e.message||'Please retry.'}
}
async function refreshProfileAlbums(){
 const host=$('#profileAlbumList');if(!host)return;
 if(!currentUser||!supabaseClient){host.textContent='Sign in to view your music collection.';return}
 host.textContent='Loading your music…';
 try{
  const {data,error}=await supabaseClient.from('recordings').select('id,title,created_at,duration_seconds').eq('user_id',currentUser.id).order('created_at',{ascending:false}).limit(50);
  if(error)throw error;host.innerHTML='';
  if(!data?.length){host.innerHTML='<p class="tiny-note">No saved performances yet. Record and save your first song.</p>';return}
  data.forEach(item=>{const row=document.createElement('div');row.className='profile-song-row';const title=document.createElement('b');title.textContent=item.title||'My singing';const meta=document.createElement('small');meta.textContent=new Date(item.created_at).toLocaleDateString()+' · '+Math.max(1,Number(item.duration_seconds)||0)+' sec';row.append(title,meta);host.append(row)});
 }catch(e){host.textContent='Could not load collection: '+(e.message||'Please retry.')}
}
document.querySelectorAll('[data-profile-shortcut]').forEach(button=>button.addEventListener('click',()=>{
 const target=button.dataset.profileShortcut;
 if(target==='wallet'){if(!currentUser){openAuth('login');return}openDrawer();showDrawerPanel('recharge');return}
 if(target==='settings'){if(!currentUser){openAuth('login');return}openDrawer();showDrawerPanel('profile');return}
 if(target==='party'||target==='message'){showTab(target);return}
 setProfileSection(target);
}));
$('#profileOpenWallet')?.addEventListener('click',()=>{if(!currentUser){openAuth('login');return}openDrawer();showDrawerPanel('recharge')});
$('#profileOpenDrafts')?.addEventListener('click',()=>{showTab('sing');setTimeout(()=>$('#savedRecordings')?.scrollIntoView({behavior:'smooth',block:'center'}),120)});

setAuthMethod('email');initAuth();
// Sargam Studio is online-first: do not register an offline service worker.
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.getRegistrations().then(registrations=>registrations.forEach(registration=>registration.unregister())).catch(()=>{}));

/* Global visible diagnostics: never hide errors behind a clipped toast. */
window.addEventListener('error',event=>showAppError('Application error',event.message||'A script error occurred'));
window.addEventListener('unhandledrejection',event=>showAppError('Application operation failed',event.reason));
