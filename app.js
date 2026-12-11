
const songs=[{title:'Morning Raag',artist:'Sargam Studio',tag:'Hot',count:'1.2k',badge:'Points'},{title:'Acoustic Feel',artist:'Sargam Studio',tag:'Hot',count:'850',badge:'Points'},{title:'Easy Melody',artist:'Sargam Studio',tag:'Hot',count:'620',badge:'Points'},{title:'Sunrise Harmony',artist:'Sargam Studio',tag:'Official',count:'430',badge:'Points'},{title:'Original Vocal Practice',artist:'Sargam Studio',tag:'Original Songs',count:'120',badge:'Original'}];
const $=s=>document.querySelector(s);const $$=s=>[...document.querySelectorAll(s)];let selected=songs[0],recorder=null,chunks=[],audioUrl=null,latestRecordingBlob=null,started=0,tick=null,authMode='login',authMethod='email',supabaseClient=null,currentUser=null,otpPending=false;
const authRedirectUrl=()=>'https://sargamstudio.github.io/Sargam-studio/';
function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2600)}
/* First-launch language selection */
const languageScreen=$('#languageScreen');
if(languageScreen){
 const savedLanguages=JSON.parse(localStorage.getItem('sargamLanguages')||'null');
 if(savedLanguages?.length) languageScreen.hidden=true;
 $( '.language-option' ).forEach(option=>option.addEventListener('click',()=>{
  option.classList.toggle('selected');
  option.setAttribute('aria-pressed',option.classList.contains('selected')?'true':'false');
 }));
 $('#languageStart').addEventListener('click',()=>{
  const chosen=$( '.language-option.selected' ).map(x=>x.dataset.language);
  if(!chosen.length){toast('Please select at least one language.');return}
  localStorage.setItem('sargamLanguages',JSON.stringify(chosen));
  languageScreen.hidden=true;
  if(!currentUser)openAuth('login');
  toast('Your languages are saved!');
 });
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
function showTab(name){$$('.page').forEach(p=>p.classList.toggle('active',p.id==='page-'+name));$$('.tab').forEach(t=>t.classList.toggle('active',t.dataset.tab===name));window.scrollTo({top:0,behavior:'smooth'})}
$$('[data-tab]').forEach(b=>b.addEventListener('click',()=>showTab(b.dataset.tab)));$('#profileBtn')?.addEventListener('click',()=>showTab('profile'));
$('#songSearch').addEventListener('input',e=>renderSongs('#homeSongs',e.target.value,homeCategory));$('#discoverSearch').addEventListener('input',e=>renderSongs('#discoverSongs',e.target.value));
$$('.music-category').forEach(btn=>btn.addEventListener('click',()=>{$$('.music-category').forEach(x=>x.classList.toggle('active',x===btn));homeCategory=btn.dataset.musicCategory;renderSongs('#homeSongs',$('#songSearch').value,homeCategory)}));
renderSongs('#homeSongs');renderSongs('#discoverSongs');
function setTimer(){const sec=Math.floor((Date.now()-started)/1000);$('#timer').textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0')}

let recordingsDb=null;
function openRecordingsDb(){return new Promise((resolve,reject)=>{const req=indexedDB.open('SargamStudioLocal',1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('recordings'))req.result.createObjectStore('recordings',{keyPath:'id'})};req.onsuccess=()=>{recordingsDb=req.result;resolve(recordingsDb)};req.onerror=()=>reject(req.error)})}
function recordingsStore(mode='readonly'){return recordingsDb.transaction('recordings',mode).objectStore('recordings')}
async function refreshSavedRecordings(){
 const host=$('#savedRecordings');host.innerHTML='';
 try{
  let rows=[];
  if(supabaseClient&&currentUser){
   const {data,error}=await supabaseClient.from('recordings').select('id,title,audio_path,mime_type,duration_seconds,created_at').eq('user_id',currentUser.id).order('created_at',{ascending:false});
   if(error)throw error;
   rows=(data||[]).map(x=>({...x,cloud:true,createdAt:new Date(x.created_at).getTime()}));
  }else{
   if(!recordingsDb)await openRecordingsDb();
   rows=await new Promise((resolve,reject)=>{const q=recordingsStore().getAll();q.onsuccess=()=>resolve(q.result.sort((a,b)=>b.createdAt-a.createdAt));q.onerror=()=>reject(q.error)});
  }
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
$('#downloadBtn').onclick=()=>{if(!latestRecordingBlob)return;const a=document.createElement('a');a.href=URL.createObjectURL(latestRecordingBlob);a.download='sargam-studio-recording.webm';a.click()};
$('#keepRecordingBtn').onclick=saveCurrentRecording;
openRecordingsDb().then(refreshSavedRecordings).catch(()=>{$('#savedRecordings').textContent='Local recording storage is unavailable in this browser.'});

function openDrawer(){ $('#drawerBackdrop').hidden=false;$('#menuBtn').setAttribute('aria-expanded','true');refreshWallet() }
function closeDrawer(){ $('#drawerBackdrop').hidden=true;$('#menuBtn').setAttribute('aria-expanded','false') }
$('#menuBtn').onclick=openDrawer;$('#drawerClose').onclick=closeDrawer;
$('#drawerBackdrop').addEventListener('click',e=>{if(e.target===$('#drawerBackdrop'))closeDrawer()});
function showDrawerPanel(name){['Profile','Password','Email','Recharge'].forEach(x=>$('#drawer'+x).hidden=x.toLowerCase()!==name);if(name==='Recharge')loadCoinHistory()}
$$('[data-drawer-action]').forEach(btn=>btn.addEventListener('click',()=>{const name=btn.dataset.drawerAction;if(!currentUser){toast('Please sign in first.');openAuth('login');return}showDrawerPanel(name);if(name==='Profile')$('#editDisplayName').focus()}));
async function refreshWallet(){if(!supabaseClient||!currentUser){$('#coinBalance').textContent='0';return}try{const {data,error}=await supabaseClient.from('wallets').select('coin_balance').eq('user_id',currentUser.id).maybeSingle();if(error)throw error;$('#coinBalance').textContent=Number(data?.coin_balance||0).toLocaleString('en-IN')}catch(e){$('#coinBalance').textContent='—';console.warn('Wallet load failed',e)}}
async function loadCoinHistory(){if(!supabaseClient||!currentUser){$('#coinHistory').innerHTML='<p class="tiny-note">Sign in to view your coin history.</p>';return}try{const {data,error}=await supabaseClient.from('coin_transactions').select('id,amount_paise,coins,status,created_at').eq('user_id',currentUser.id).order('created_at',{ascending:false}).limit(10);if(error)throw error;const host=$('#coinHistory');host.innerHTML='';if(!data?.length){host.innerHTML='<p class="tiny-note">No recharge history yet.</p>';return}data.forEach(item=>{const row=document.createElement('div');row.className='coin-history-row';const left=document.createElement('span');left.textContent='₹'+(item.amount_paise/100).toFixed(0)+' · '+item.coins+' coins';const right=document.createElement('small');right.textContent=item.status+' · '+new Date(item.created_at).toLocaleDateString();row.append(left,right);host.append(row)})}catch(e){$('#coinHistory').textContent='Could not load history: '+e.message}}
$('#saveDisplayName').onclick=async()=>{if(!currentUser||!supabaseClient){toast('Please sign in first.');return}const display_name=$('#editDisplayName').value.trim();if(display_name.length<2||display_name.length>60){toast('Name must be 2 to 60 characters.');return}const {data,error}=await supabaseClient.auth.updateUser({data:{display_name}});if(error){toast('Name update failed: '+error.message);return}updateProfile(data.user);toast('Profile name updated.')};
$('#saveAccountPassword').onclick=async()=>{if(!currentUser||!supabaseClient){toast('Please sign in first.');return}const password=$('#newAccountPassword').value;if(password.length<8){toast('Password must be at least 8 characters.');return}const {error}=await supabaseClient.auth.updateUser({password});if(error){toast('Password update failed: '+error.message);return}$('#newAccountPassword').value='';toast('Password updated successfully.')};
$('#saveAccountEmail').onclick=async()=>{if(!currentUser||!supabaseClient){toast('Please sign in first.');return}const email=$('#newAccountEmail').value.trim();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){toast('Enter a valid email address.');return}const {error}=await supabaseClient.auth.updateUser({email});if(error){toast('Email update failed: '+error.message);return}toast('Confirmation link sent. Confirm the new email to finish changing it.')};
$$('[data-recharge]').forEach(btn=>btn.addEventListener('click',()=>{const rupees=Number(btn.dataset.recharge);$('#paymentNote').textContent='₹'+rupees+' = '+rupees+' coins. Payment gateway is not connected yet, so no money has been charged and no coins were added.';toast('Recharge will be enabled after secure payment setup.')}));

function authConfigured(){return !!(window.SARGAM_CONFIG?.supabaseUrl&&window.SARGAM_CONFIG?.supabaseAnonKey&&window.supabase?.createClient)}
function openAuth(mode='login'){$('#authBackdrop').classList.add('open');$('#authChoiceActions').hidden=false;$('#authDetail').hidden=true;$('#authTitle').textContent='Enjoy all features after log in.';$('#authDetailMessage').textContent='';if(mode!=='login')showAuthDetails(mode)}
function showAuthDetails(mode='login',method='email'){$('#authChoiceActions').hidden=true;$('#authDetail').hidden=false;$('#authTitle').textContent='Welcome to Sargam';setAuthMethod(method);setAuthMode(mode);$('#authDetailMessage').textContent='';}

function closeAuth(){$('#authBackdrop').classList.remove('open')}
function setAuthMode(mode){authMode=mode;const registering=mode==='register',recovery=mode==='recovery';$('#loginTab').hidden=recovery;$('#registerTab').hidden=recovery;$('#loginTab').classList.toggle('active',!registering&&!recovery);$('#registerTab').classList.toggle('active',registering);$('#nameField').hidden=!registering;$('#authName').required=registering;$('#authPassword').autocomplete=registering||recovery?'new-password':'current-password';$('#authPassword').placeholder=recovery?'Enter your new password':'At least 8 characters';$('#authSubmit').textContent=recovery?'Update password':registering?(authMethod==='email'?'Create account':'Send signup OTP'):(authMethod==='email'?'Sign in securely':'Send login OTP');$('#authTitle').textContent=recovery?'Set a new password':registering?'Create your singer account':'Welcome to Sargam';$('#forgotPassword').hidden=authMethod!=='email'||registering||recovery;document.querySelectorAll('.auth-methods').forEach(el=>el.hidden=recovery);otpPending=false;$('#otpField').hidden=true;$('#authOtp').required=false;$('#resendOtp').hidden=true;$('#passwordField').hidden=recovery?false:authMethod!=='email';$('#emailField').hidden=recovery?true:authMethod!=='email';$('#phoneField').hidden=recovery?true:authMethod==='email';$('#authPassword').required=authMethod==='email'||recovery;$('#authEmail').required=authMethod==='email'&&!recovery;$('#authPhone').required=authMethod==='phone'&&!recovery;}
function setAuthMethod(method){authMethod=method;const email=method==='email';$('#emailMethod').classList.toggle('active',email);$('#phoneMethod').classList.toggle('active',!email);$('#emailField').hidden=!email;$('#passwordField').hidden=!email;$('#phoneField').hidden=email;$('#authEmail').required=email;$('#authPassword').required=email;$('#authPhone').required=!email;setAuthMode(authMode);$('#authMessage').textContent=email?'Use email and password, or create an account.':'Use your full phone number with country code, e.g. +91…'}
function updateProfile(user){
 currentUser=user||null;
 const identifier=user?(user.email||user.phone||'Singer'):'You are browsing as a guest';
 const displayName=user?(user.user_metadata?.display_name||user.email?.split('@')[0]||user.phone||'Singer'):'Guest singer';
 $('#profileName').textContent=displayName;
 $('#profileHandle').textContent='@'+(user?.user_metadata?.username||user?.email?.split('@')[0]||user?.phone?.replace(/\\D/g,'').slice(-8)||'guest').toLowerCase().replace(/[^a-z0-9_]/g,'');
 $('#profileAvatar').textContent=displayName.trim().charAt(0).toUpperCase()||'♫';
 $('#profileEmail').textContent=identifier;$('#signupBtn').hidden=!!user;$('#userActions').hidden=!user;
 $('#drawerGuestNote').textContent=user?'Signed in as '+identifier:'Sign in to edit your account and sync your wallet.';
 $('#editDisplayName').value=user?.user_metadata?.display_name||'';
 $('#profileFollowers').textContent='0';$('#profileFollowing').textContent='0';$('#profileSongCount').textContent='…';
 if(typeof refreshSavedRecordings==='function')refreshSavedRecordings();if(typeof refreshWallet==='function')refreshWallet();refreshProfileSongStats();
}
async function refreshProfileSongStats(){
 const countEl=$('#profileSongCount'),preview=$('#profileSongPreview');if(!countEl)return;
 if(!currentUser||!supabaseClient){countEl.textContent='0';preview.innerHTML='<p class="tiny-note">Sign in and save a recording to build your song list.</p>';return}
 try{
  const {data,error}=await supabaseClient.from('recordings').select('id,title,created_at').eq('user_id',currentUser.id).order('created_at',{ascending:false}).limit(3);if(error)throw error;
  const {count,error:countError}=await supabaseClient.from('recordings').select('id',{count:'exact',head:true}).eq('user_id',currentUser.id);if(countError)throw countError;
  countEl.textContent=String(count||0);preview.innerHTML='';
  if(!data?.length){preview.innerHTML='<p class="tiny-note">No songs yet. Record your voice and save your first song.</p>';return}
  data.forEach(item=>{const row=document.createElement('div');row.className='profile-song-row';const title=document.createElement('b');title.textContent=item.title||'My singing';const date=document.createElement('small');date.textContent=new Date(item.created_at).toLocaleDateString();row.append(title,date);preview.append(row)});
 }catch(e){countEl.textContent='0';preview.innerHTML='<p class="tiny-note">Could not load songs right now.</p>'}
}
async function initAuth(){if(!authConfigured()){updateProfile(null);return}try{supabaseClient=window.supabase.createClient(window.SARGAM_CONFIG.supabaseUrl,window.SARGAM_CONFIG.supabaseAnonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});const {data,error}=await supabaseClient.auth.getSession();if(error)throw error;updateProfile(data.session?.user||null);supabaseClient.auth.onAuthStateChange((event,session)=>{updateProfile(session?.user||null);if(event==='PASSWORD_RECOVERY'){openAuth('recovery');$('#authMessage').textContent='Enter a new password for your account.';return}if(session?.user&&event!=='PASSWORD_RECOVERY'){closeAuth();if(event==='SIGNED_IN')showTab('profile')}})}catch(e){console.error('Auth initialization failed',e);toast('Account service could not connect. Please try again later.')}}

$('#profileSettingsBtn').onclick=()=>{if(currentUser){$('#drawerBackdrop').hidden=false;refreshWallet()}else openAuth('login')};$('#viewMyRecordings').onclick=()=>showTab('recordings');
$('#signupBtn').onclick=()=>{if(!authConfigured()){toast('Supabase connection is missing from this app build.');return}openAuth('login')};
$('#emailLogin').onclick=()=>showAuthDetails('login','email');
$('#phoneLogin').onclick=()=>showAuthDetails('login','phone');
$('#backToChoices').onclick=()=>{$('#authChoiceActions').hidden=false;$('#authDetail').hidden=true;$('#authTitle').textContent='Enjoy all features after log in.'};
$('#googleLogin').onclick=async()=>{if(!$('#termsAgree').checked){$('#authMessage').textContent='Please agree to the Terms and Privacy Policy.';return}if(!supabaseClient){$('#authMessage').textContent='Account service is not configured.';return}try{const {error}=await supabaseClient.auth.signInWithOAuth({provider:'google',options:{redirectTo:authRedirectUrl()}});if(error)throw error}catch(e){$('#authMessage').textContent=e.message||'Google sign-in could not start.'}};
$('#facebookLogin').onclick=async()=>{if(!$('#termsAgree').checked){$('#authMessage').textContent='Please agree to the Terms and Privacy Policy.';return}if(!supabaseClient){$('#authMessage').textContent='Account service is not configured.';return}try{const {error}=await supabaseClient.auth.signInWithOAuth({provider:'facebook',options:{redirectTo:authRedirectUrl()}});if(error)throw error}catch(e){$('#authMessage').textContent=e.message||'Facebook sign-in could not start.'}};
$('#termsLink').onclick=e=>{e.preventDefault();$('#authMessage').textContent='Terms of Service: Use Sargam Studio respectfully and only upload content you have rights to.'};
$('#privacyLink').onclick=e=>{e.preventDefault();$('#authMessage').textContent='Privacy: Account and recording data is handled according to Sargam Studio privacy settings.'};
$('#authClose').onclick=closeAuth;$('#authBackdrop').addEventListener('click',e=>{if(e.target===$('#authBackdrop'))closeAuth()});$('#loginTab').onclick=()=>setAuthMode('login');$('#registerTab').onclick=()=>setAuthMode('register');$('#emailMethod').onclick=()=>setAuthMethod('email');$('#phoneMethod').onclick=()=>setAuthMethod('phone');
$('#authForm').addEventListener('submit',async e=>{e.preventDefault();if(!supabaseClient){$('#authDetailMessage').textContent='Account service is not configured. No data was sent.';return}$('#authSubmit').disabled=true;$('#authDetailMessage').textContent='Please wait…';try{
 if(authMode==='recovery'){const password=$('#authPassword').value;if(password.length<8)throw new Error('Use a password with at least 8 characters.');const {error}=await supabaseClient.auth.updateUser({password});if(error)throw error;toast('Password updated successfully.');closeAuth();setAuthMode('login');}
 else if(authMethod==='email'){
  const email=$('#authEmail').value.trim(),password=$('#authPassword').value,name=$('#authName').value.trim();if(password.length<8)throw new Error('Use a password with at least 8 characters.');
  if(authMode==='register'){const {data,error}=await supabaseClient.auth.signUp({email,password,options:{data:{display_name:name||email.split('@')[0]},emailRedirectTo:authRedirectUrl()}});if(error)throw error;if(data.session){toast('Account created successfully.');closeAuth()}else{$('#authMessage').textContent='Account created. Check your email confirmation link, then sign in.'}}
  else{const {error}=await supabaseClient.auth.signInWithPassword({email,password});if(error)throw error;toast('Signed in successfully.');closeAuth()}
 }else{
  const phone=$('#authPhone').value.trim();if(!/^\+[1-9]\d{7,14}$/.test(phone))throw new Error('Enter phone number with country code, e.g. +919876543210.');
  if(!otpPending){const name=$('#authName').value.trim();const {error}=await supabaseClient.auth.signInWithOtp({phone,options:{shouldCreateUser:authMode==='register',data:{display_name:name||'Singer'}}});if(error)throw error;otpPending=true;$('#otpField').hidden=false;$('#authOtp').required=true;$('#resendOtp').hidden=false;$('#authSubmit').textContent='Verify OTP';$('#authMessage').textContent='OTP requested. Enter the 6-digit code sent to your phone.'}
  else{const token=$('#authOtp').value.trim();if(!/^\d{6}$/.test(token))throw new Error('Enter the 6-digit OTP.');const {error}=await supabaseClient.auth.verifyOtp({phone,token,type:'sms'});if(error)throw error;toast('Phone verified. You are signed in.');closeAuth()}
 }
 }catch(err){$('#authMessage').textContent=err.message||'Could not complete authentication. Please try again.'}finally{$('#authSubmit').disabled=false}});
$('#resendOtp').onclick=async()=>{if(!supabaseClient)return;$('#authMessage').textContent='Requesting a new OTP…';try{const phone=$('#authPhone').value.trim();const {error}=await supabaseClient.auth.signInWithOtp({phone,options:{shouldCreateUser:authMode==='register'}});if(error)throw error;$('#authDetailMessage').textContent='A new OTP was requested.'}catch(e){$('#authDetailMessage').textContent=e.message||'Could not resend OTP.'}};
$('#forgotPassword').onclick=async()=>{if(!supabaseClient)return;const email=$('#authEmail').value.trim();if(!email){$('#authMessage').textContent='Enter your email address first.';return}$('#authDetailMessage').textContent='Sending password reset email…';try{const {error}=await supabaseClient.auth.resetPasswordForEmail(email,{redirectTo:authRedirectUrl()});if(error)throw error;$('#authDetailMessage').textContent='If the email is registered, a password reset link has been sent.'}catch(e){$('#authDetailMessage').textContent=e.message||'Could not send reset email.'}};
$('#logoutBtn').onclick=async()=>{if(!supabaseClient)return;const {error}=await supabaseClient.auth.signOut();if(error){toast('Sign out failed. Please retry.');return}updateProfile(null);toast('You have signed out.')};$('#refreshProfileBtn').onclick=async()=>{if(!supabaseClient)return;const {data,error}=await supabaseClient.auth.getUser();if(error){toast('Could not refresh profile.');return}updateProfile(data.user||null);toast('Profile refreshed.')};
setAuthMethod('email');initAuth();if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
