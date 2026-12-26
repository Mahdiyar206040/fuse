(()=>{
"use strict";
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const state={view:"home",conversation:null,conversationKind:"direct",channel:null,activeChannel:null,filter:"all",profile:null,me:null,modal:null,returnFocus:null,activeServer:null,activeServerData:null,selectedMessage:null,longPressTimer:null,editingMessage:null,serverImageData:"",crop:null,navigationToken:0,ssImage:"",ssRoleColor:"#7c5cff"};
const TOPIC_TYPES=[
 {id:"text",icon:"#",title:"متنی",desc:"گفتگوی آزاد همه اعضا"},
 {id:"news",icon:"✦",title:"خبر",desc:"اعلان رسمی؛ فقط مدیرها می‌نویسند"},
 {id:"stage",icon:"◉",title:"استیج",desc:"رویداد زنده؛ مدیرها روی صحنه‌اند"}];
const ROLE_COLORS=["#7c5cff","#38bdf8","#4adebb","#fb7185","#fbbf24","#a78bfa","#f0abfc","#34d399"];
const toast=(message,type="info")=>{const el=$("#toast");el.textContent=message;el.dataset.type=type;el.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove("show"),2800)};
const csrf=()=>{const m=document.cookie.match(/(?:^|; )csrftoken=([^;]+)/);return m?decodeURIComponent(m[1]):""};
async function api(url,options={}){const headers={"Accept":"application/json",...(options.body?{"Content-Type":"application/json"}:{}),...(options.method&&options.method!=="GET"?{"X-CSRFToken":csrf()}:{}),...(options.headers||{})};const response=await fetch(url,{credentials:"same-origin",...options,headers});if(response.status===401||response.redirected){location.assign("/");throw new Error("session_expired")}const data=await response.json().catch(()=>({}));if(!response.ok){const error=new Error(data.error||"request_failed");error.status=response.status;throw error}return data}
const escapeHTML=s=>String(s??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const time=s=>s?new Date(s).toLocaleTimeString("fa-IR",{hour:"2-digit",minute:"2-digit"}):"";
const dayLabel=s=>new Date(s).toLocaleDateString("fa-IR",{weekday:"long",day:"numeric",month:"long"});
function setView(name){
 state.navigationToken++;
 if(name==="messages"){
  state.activeServer=null;state.channel=null;state.activeChannel=null;state.activeServerData=null;
  $("#serverSidebar").hidden=true;$("#serverWelcome").hidden=true;
  $("#chat").classList.remove("server-selected");$(".app-shell").classList.remove("server-mode");
  $$("#serverRail .server-rail-item").forEach(button=>button.classList.remove("active"));
  $("#newChannel").hidden=true;$("#newChat").hidden=false;$("#joinServer").hidden=false;
 }
 if(name!=="messages"&&name!=="server"){
  state.activeServer=null;state.channel=null;state.activeChannel=null;state.conversation=null;state.activeServerData=null;
  $("#serverSidebar").hidden=true;$("#serverWelcome").hidden=true;
  $("#chat").classList.remove("server-selected");$(".app-shell").classList.remove("server-mode");
  $$("#serverRail .server-rail-item").forEach(button=>button.classList.remove("active"));
  $("#newChannel").hidden=true;$("#newChat").hidden=false;$("#joinServer").hidden=false;
 }
 state.view=name;$("#home").classList.toggle("hidden",name!=="home");$("#chat").classList.toggle("hidden",name!=="messages"&&name!=="server");$("#settings").classList.toggle("hidden",name!=="settings");
 $$(["[data-view]"]).forEach(button=>button.classList.toggle("active",button.dataset.view===name&&!(name==="messages"&&state.activeServer)));
 if(name==="settings"){$("#sideTitle").textContent="تنظیمات";$("#context").textContent="تنظیمات";$("#contextType").textContent="/ حساب و شخصی‌سازی";loadProfile()}
 else if(name==="home"){$("#sideTitle").textContent="اخبار FUSE";$("#context").textContent="FUSE — خانه";$("#contextType").textContent="/ اخبار، معرفی و آموزش"}
 else if(state.activeServer){
  $("#sideTitle").textContent=$("#serverSidebarTitle").textContent;
  if(state.channel){$("#contextType").textContent="/ تاپیک سرور"}
  else{$("#context").textContent=$("#serverSidebarTitle").textContent;$("#contextType").textContent="/ تاپیک‌های سرور"}
 }else{
  $("#sideTitle").textContent="گفتگوهای خصوصی";
  if(!state.conversation)$("#context").textContent="گفتگوهای خصوصی";
  $("#contextType").textContent="/ پیام‌های شخصی و گروه‌ها";
 }
 if(name==="messages"&&state.conversation)loadMessages();
 if(name==="messages"&&!state.conversation&&!state.channel&&!state.activeServer)loadConversations();
}
$$(["[data-view]"]).forEach(b=>b.addEventListener("click",()=>{if(b.dataset.view==="messages"){clearInlineEdit();state.activeServer=null;state.channel=null;state.conversation=null;renderEmpty()}setView(b.dataset.view)}));
function showModal({title,description,submit="ادامه",fields}){state.returnFocus=document.activeElement;$("#modalTitle").textContent=title;$("#modalDescription").textContent=description;$("#modalSubmit").textContent=submit;$("#modalFields").innerHTML=fields.map(f=>{const id="modal-"+f.name;const label=escapeHTML(f.label);if(f.type==="textarea")return '<label class="field modal-field" for="'+id+'"><span>'+label+'</span><textarea id="'+id+'" name="'+f.name+'" rows="3" maxlength="'+(f.max||240)+'" placeholder="'+escapeHTML(f.placeholder||"")+" " '+(f.required?"required":"")+'></textarea></label>';return '<label class="field modal-field" for="'+id+'"><span>'+label+'</span><input id="'+id+'" name="'+f.name+'" type="'+(f.type||"text")+'" maxlength="'+(f.max||120)+'" placeholder="'+escapeHTML(f.placeholder||"")+" " '+(f.required?"required":"")+' autocomplete="off"></label>'}).join("");$("#modalBackdrop").hidden=false;document.body.classList.add("modal-open");const first=$("#modalFields input,#modalFields textarea");if(first)first.focus()}
function closeModal(){if($("#modalBackdrop").hidden)return;$("#modalBackdrop").hidden=true;document.body.classList.remove("modal-open");if(state.returnFocus?.focus)state.returnFocus.focus();state.modal=null}
$("#modalClose").addEventListener("click",closeModal);$("#modalCancel").addEventListener("click",closeModal);$("#modalBackdrop").addEventListener("click",e=>{if(e.target===$("#modalBackdrop"))closeModal()});document.addEventListener("keydown",e=>{if(e.key==="Escape"){closeModal();closeServerSettings()}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();$("#search").focus()}});
function messageFor(error){const map={email_delivery_unavailable:"ارسال ایمیل در دسترس نیست؛ تنظیمات ایمیل سرور را بررسی کن.",user_not_found:"یک یا چند نام کاربری پیدا نشد.",direct_messages_disabled:"این کاربر دریافت پیام خصوصی را غیرفعال کرده است.",invalid_conversation:"اطلاعات گفتگو معتبر نیست.",direct_requires_one_user:"برای گفتگوی خصوصی فقط یک مخاطب انتخاب کن.",group_title_required:"نام گروه را وارد کن.",invalid_server_name:"نام سرور باید بین ۲ تا ۸۰ نویسه باشد.",invite_not_found:"کد دعوت معتبر نیست.",session_expired:"نشست شما پایان یافته است.",permission_denied:"اجازه انجام این کار را نداری.",invalid_topic_kind:"نوع تاپیک معتبر نیست.",topic_post_restricted:"در تاپیک‌های خبر و استیج فقط مدیرها می‌توانند پیام بفرستند.",invalid_role_name:"نام نقش باید بین ۲ تا ۴۰ نویسه باشد.",invalid_role_color:"رنگ نقش معتبر نیست.",role_name_taken:"نقشی با این نام از قبل وجود دارد.",role_not_found:"این نقش دیگر وجود ندارد.",member_not_found:"این عضو دیگر در سرور نیست.",owner_role_locked:"نقش سازندهٔ سرور قابل تغییر نیست.",wrong_current_password:"رمز عبور فعلی درست نیست.",weak_password:"رمز جدید باید حداقل ۸ کاراکتر و امن باشد.",invalid_server_image:"تصویر سرور معتبر نیست."};return map[error.message]||"عملیات انجام نشد. ورودی‌ها را بررسی و دوباره تلاش کن."}

/* ---------- گفتگوی جدید (خصوصی / گروه) ---------- */
function newConversation(){
 state.modal={mode:"direct"};
 showModal({title:"شروع یک ارتباط تازه",description:"نوع گفتگو را انتخاب کن؛ پیام خصوصی یا یک گروه تازه.",submit:"ایجاد گفتگو",fields:[]});
 const fields=$("#modalFields");
 fields.innerHTML='<div class="mode-cards"><button type="button" class="mode-card active" data-mode="direct"><i>◉</i><b>پیام خصوصی</b><small>گفتگوی یک‌به‌یک</small></button><button type="button" class="mode-card" data-mode="group"><i>⌘</i><b>گروه جدید</b><small>جمع خودت را بساز</small></button></div><label class="field modal-field" id="groupTitleField" hidden><span>نام گروه</span><input id="modal-title" name="title" maxlength="80" placeholder="مثلاً تیم بازی"></label><label class="field modal-field"><span id="usernamesLabel">نام کاربری مخاطب</span><input id="modal-usernames" name="usernames" maxlength="500" placeholder="مثلاً player_one" autocomplete="off"></label>';
 fields.querySelectorAll(".mode-card").forEach(card=>card.addEventListener("click",()=>{
  const mode=card.dataset.mode;state.modal={mode};
  fields.querySelectorAll(".mode-card").forEach(c=>c.classList.toggle("active",c===card));
  $("#groupTitleField").hidden=mode!=="group";
  $("#groupTitleField input").required=mode==="group";
  $("#usernamesLabel").textContent=mode==="group"?"نام کاربری اعضا (با کاما جدا کن)":"نام کاربری مخاطب";
  fields.querySelector("input[name=usernames]").placeholder=mode==="group"?"player_one, player_two":"مثلاً player_one";
  (mode==="group"?$("#groupTitleField input"):fields.querySelector("input[name=usernames]")).focus();
 }));
 fields.querySelector("input[name=usernames]").focus();
}
function openNewConversation(){newConversation()}
function renderConversations(items){const root=$("#conversations");root.innerHTML="";if(!items||!items.length){root.innerHTML='<div class="list-empty conversation-none"><span class="none-icon">◌</span><b>موردی نیست</b><small>هنوز گفتگویی شروع نکرده‌ای. با «گفتگوی جدید» اولین گفتگو را بساز.</small></div>';return}
 items.forEach(c=>{const b=document.createElement("button");b.type="button";b.className="conversation"+(c.id===state.conversation?" active":"");
 const isGroup=c.kind==="group",peer=(c.members||[])[0];
 const label=isGroup?(c.title||"گروه"):(peer?.display_name||peer?.username||c.title||"گفتگو");
 const avatar=(!isGroup&&peer?.avatar_data)?'<img src="'+peer.avatar_data+'" alt="">':escapeHTML((isGroup?(c.title||"G"):(peer?.display_name||peer?.username||c.title||"?")).slice(0,1).toUpperCase());
 b.dataset.name=label+" "+(c.members||[]).map(m=>m.display_name||m.username).join(" ");
 b.innerHTML='<i class="person '+(isGroup?"group-avatar":"direct-avatar")+'">'+avatar+'</i><span><b>'+escapeHTML(label)+(isGroup?' <em>گروه</em>':"")+'</b><small>'+escapeHTML(c.last_message?.content||"هنوز پیامی ارسال نشده")+'</small></span><time>'+time(c.last_message?.created_at)+'</time>';
 b.addEventListener("click",()=>openConversation(c.id,label,c.kind));root.append(b)})}
async function loadConversations(){try{const d=await api("/api/conversations/");renderConversations(d.conversations||[]);if(state.conversation&&!(d.conversations||[]).some(c=>c.id===state.conversation)){state.conversation=null;state.channel=null;renderEmpty()}}catch(e){$("#conversations").innerHTML='<div class="list-empty">بارگذاری گفتگوها انجام نشد.</div>';toast(messageFor(e),"error")}}
function renderEmpty(){stopPresence();clearInlineEdit();$("#newChannel").hidden=true;$("#newChat").hidden=false;$("#joinServer").hidden=false;$("#chat").classList.remove("server-selected");$(".app-shell").classList.remove("server-mode");$("#serverSidebar").hidden=true;$("#serverWelcome").hidden=true;$$("#serverRail .server-rail-item").forEach(button=>button.classList.remove("active"));$("#emptyChat").hidden=false;$("#feed").innerHTML="";$("#composerWrap").hidden=true;$("#context").textContent="گفتگوهای خصوصی";$("#contextType").textContent="/ پیام‌های شخصی و گروه‌ها";
 $("#conversationHeadingTitle").textContent="گفتگوهای خصوصی";$("#conversationHeadingSubtitle").textContent="گفتگوهای شخصی و گروهی تو، همین‌جا.";state.editingMessage=null}
async function openConversation(id,title,kind){
 kind=kind||state.conversationKind||"direct";state.conversationKind=kind;
 stopPresence();clearInlineEdit();$("#chat").classList.remove("server-selected");$(".app-shell").classList.remove("server-mode");$("#serverSidebar").hidden=true;$("#serverWelcome").hidden=true;$$("#serverRail .server-rail-item").forEach(button=>button.classList.remove("active"));state.activeServer=null;state.channel=null;state.activeChannel=null;state.activeServerData=null;state.conversation=id;
 $("#newChat").hidden=false;$("#newChannel").hidden=true;$("#joinServer").hidden=false;setView("messages");$("#emptyChat").hidden=true;$("#composerWrap").hidden=false;
 $("#conversationHeadingTitle").textContent=title;
 $("#conversationHeadingSubtitle").textContent=kind==="group"?"گروه تو؛ همه اعضا همین‌جا هستند.":"گفتگوی خصوصی با "+title;
 $("#context").textContent=title;$("#contextType").textContent=kind==="group"?"/ گروه":"/ پیام خصوصی";
 $("#message").disabled=false;const submit=$("#form button[type=submit]");if(submit)submit.disabled=false;
 $("#message").placeholder=kind==="group"?"پیام به گروه…":"پیام به "+title+"…";
 $("#composeHint").textContent="Enter برای ارسال · Shift + Enter برای خط جدید";
 await loadConversations();await loadMessages();
}
/* ---------- رندر پیام‌ها (حباب‌های جدید + نشان ویرایش + نقش‌ها) ---------- */
function authorMeta(m){
 const member=state.activeServerData?(state.activeServerData.members||[]).find(mm=>mm.id===m.sender.id):null;
 return member||null;
}
function startInlineEdit(m){
 state.editingMessage={...m,channel:state.channel,conversation:state.conversation};
 $("#message").value=m.content;$("#composeHint").textContent="در حال ویرایش پیام · Enter برای ذخیره";
 $("#cancelEdit").hidden=false;$("#form button[type=submit]").textContent="✓";$("#message").focus();
}
async function deleteMessage(m){
 try{const url=m.channel?"/api/channels/"+m.channel+"/messages/"+m.id+"/":"/api/conversations/"+m.conversation+"/messages/"+m.id+"/";
  await api(url,{method:"DELETE"});m.channel?await loadChannelMessages():await loadMessages();toast("پیام حذف شد.","success")}catch(error){toast(messageFor(error),"error")}
}
function drawMessages(items){
 const feed=$("#feed");feed.innerHTML="";
 if(!items.length){feed.innerHTML='<div class="message-empty">اولین پیام این گفتگو را تو شروع کن.</div>';return}
 let lastDay=null,prev=null;
 items.forEach((m,index)=>{
  const day=new Date(m.created_at).toDateString();
  if(day!==lastDay){lastDay=day;const sep=document.createElement("div");sep.className="date-sep";sep.innerHTML="<span>"+dayLabel(m.created_at)+"</span>";feed.append(sep)}
  const grouped=prev&&prev.sender.id===m.sender.id&&m.is_mine===prev.is_mine&&(new Date(m.created_at)-new Date(prev.created_at))<300000;
  const row=document.createElement("article");row.className="message"+(m.is_mine?" own":"")+(grouped?" grouped":"");row.style.animationDelay=Math.min(index*22,320)+"ms";
  const gutter=document.createElement("div");gutter.className="message-gutter";
  const avatar=document.createElement("button");avatar.type="button";avatar.className="message-avatar profile-trigger";avatar.title="مشاهده پروفایل";
  avatar.innerHTML=m.sender.avatar_data?'<img src="'+m.sender.avatar_data+'" alt="">':escapeHTML((m.sender.display_name||m.sender.username||"?").slice(0,1).toUpperCase());
  avatar.addEventListener("click",()=>openUserProfile(m.sender.id));
  gutter.append(avatar);
  const bubble=document.createElement("div");bubble.className="message-bubble";
  const meta=document.createElement("div");meta.className="message-meta";
  const name=document.createElement("button");name.className="message-author profile-trigger";name.type="button";
  name.textContent=m.is_mine?"تو":(m.sender.display_name||m.sender.username);
  name.addEventListener("click",()=>openUserProfile(m.sender.id));
  const member=authorMeta(m);
  if(member&&member.role_color&&!m.is_mine){name.style.color=member.role_color}
  const stamp=document.createElement("time");stamp.textContent=time(m.created_at);
  meta.append(name,stamp);
  if(m.edited_at){const edited=document.createElement("span");edited.className="message-edited";edited.textContent="ویرایش شد";edited.title="این پیام ویرایش شده است";meta.append(edited)}
  if(member&&member.role_name&&!m.is_mine){const chip=document.createElement("i");chip.className="message-role-chip";chip.textContent=member.role_name;chip.style.color=member.role_color;meta.append(chip)}
  const text=document.createElement("p");text.textContent=m.content;
  bubble.append(meta,text);
  if(m.is_mine){
   const actions=document.createElement("div");actions.className="message-hover-actions";
   const editBtn=document.createElement("button");editBtn.type="button";editBtn.textContent="✎";editBtn.title="ویرایش پیام";editBtn.addEventListener("click",()=>startInlineEdit(m));
   const delBtn=document.createElement("button");delBtn.type="button";delBtn.textContent="✕";delBtn.title="حذف پیام";delBtn.addEventListener("click",()=>deleteMessage(m));
   actions.append(editBtn,delBtn);bubble.append(actions);
  }
  row.append(gutter,bubble);
  row.addEventListener("contextmenu",e=>{e.preventDefault();if(m.is_mine)showMessageMenu(m,e.clientX,e.clientY)});
  row.addEventListener("touchstart",e=>{if(!m.is_mine)return;const t=e.touches[0];state.longPressTimer=setTimeout(()=>showMessageMenu(m,t.clientX,t.clientY),550)},{passive:true});
  ["touchend","touchcancel","touchmove"].forEach(type=>row.addEventListener(type,()=>clearTimeout(state.longPressTimer),{passive:true}));
  feed.append(row);prev=m;
 });
 $("#chat").scrollTop=$("#chat").scrollHeight;
}
function showMessageMenu(message,x,y){state.selectedMessage={...message,channel:state.channel,conversation:state.conversation};const menu=$("#messageMenu");menu.hidden=false;menu.style.left=Math.max(8,Math.min(x,innerWidth-170))+"px";menu.style.top=Math.max(8,Math.min(y,innerHeight-100))+"px"}
document.addEventListener("click",e=>{if(!e.target.closest("#messageMenu"))$("#messageMenu").hidden=true});
$("#messageMenu").addEventListener("click",async e=>{const action=e.target.closest("[data-message-action]")?.dataset.messageAction;const m=state.selectedMessage;if(!action||!m)return;$("#messageMenu").hidden=true;if(action==="edit"){startInlineEdit(m)}else if(action==="delete"){await deleteMessage(m)}});
async function loadMessages(){if(!state.conversation)return;try{const d=await api("/api/conversations/"+state.conversation+"/messages/");drawMessages(d.messages)}catch(e){toast(messageFor(e),"error")}}
async function loadChannelMessages(){if(!state.channel)return;try{const d=await api("/api/channels/"+state.channel+"/messages/");drawMessages(d.messages)}catch(e){toast(messageFor(e),"error")}}
function clearInlineEdit(){state.editingMessage=null;$("#message").value="";$("#composeHint").textContent="Enter برای ارسال · Shift + Enter برای خط جدید";$("#cancelEdit").hidden=true;$("#form button[type=submit]").textContent="➤"}
$("#cancelEdit").addEventListener("click",clearInlineEdit);
$("#message").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();$("#form").requestSubmit()}});
$("#form").addEventListener("submit",async e=>{
 e.preventDefault();const input=$("#message"),content=input.value.trim();if(!content)return;if(!state.conversation&&!state.channel)return;
 const submit=$("#form button[type=submit]");submit.disabled=true;
 try{
  if(state.editingMessage){const m=state.editingMessage,url=m.channel?"/api/channels/"+m.channel+"/messages/"+m.id+"/":"/api/conversations/"+m.conversation+"/messages/"+m.id+"/";
   await api(url,{method:"PATCH",body:JSON.stringify({content})});clearInlineEdit();toast("پیام ویرایش شد.","success")}
  else if(state.channel)await api("/api/channels/"+state.channel+"/send/",{method:"POST",body:JSON.stringify({content})});
  else await api("/api/conversations/"+state.conversation+"/send/",{method:"POST",body:JSON.stringify({content})});
  input.value="";
  if(state.channel)await loadChannelMessages();else await loadMessages();
  if(!state.channel)await loadConversations();
 }catch(error){toast(messageFor(error),"error")}finally{submit.disabled=false;input.focus()}
});
/* ---------- سرورها ---------- */
async function loadServers(){try{const d=await api("/api/servers/");state.servers=d.servers||[];renderServerRail(state.servers)}catch(e){toast("دریافت سرورها انجام نشد.","error")}}
let presenceTimer=null;
async function sendPresenceHeartbeat(){try{await api("/api/presence/",{method:"POST",body:"{}"});if(state.activeServer){const data=await api("/api/servers/");const current=(data.servers||[]).find(s=>Number(s.id)===Number(state.activeServer));if(current){state.activeServerData=current;renderServerInfo(current);if(!$("#serverSettingsBackdrop").hidden){renderSSRoles(current);renderSSMembers(current)}}}}catch(error){console.warn("Presence heartbeat failed",error)}}
function startPresence(){if(presenceTimer)return;sendPresenceHeartbeat();presenceTimer=setInterval(sendPresenceHeartbeat,30000)}
function stopPresence(){if(presenceTimer){clearInterval(presenceTimer);presenceTimer=null}}
function renderServerRail(servers){
 const rail=$("#serverRail");if(!rail)return;rail.innerHTML="";
 servers.forEach(server=>{
  const button=document.createElement("button");button.type="button";button.className="server-rail-item"+(Number(server.id)===Number(state.activeServer)?" active":"");button.title=server.name;button.setAttribute("aria-label",server.name);
  if(server.image_data){const img=document.createElement("img");img.src=server.image_data;img.alt="";button.append(img)}else button.textContent=(server.name||"S").slice(0,1).toUpperCase();
  button.addEventListener("click",()=>selectServer(server.id));rail.append(button);
 });
}
function topicIcon(kind){return kind==="news"?"✦":kind==="stage"?"◉":"#"}
function iAmServerAdmin(server){
 if(!server)return false;if(server.is_owner)return true;
 const me=state.me;if(!me)return false;
 return (server.members||[]).some(mm=>mm.id===me.id&&mm.is_admin);
}
async function selectServer(id){
 const navigation=++state.navigationToken;
 try{
  const data=await api("/api/servers/");
  if(navigation!==state.navigationToken)return;
  const server=data.servers.find(item=>Number(item.id)===Number(id));
  if(!server){toast("این سرور دیگر در دسترس نیست.","error");await loadServers();return}
  state.activeServer=server.id;state.activeServerData=server;state.conversation=null;state.channel=null;state.activeChannel=null;clearInlineEdit();startPresence();renderServerInfo(server);
  renderServerRail(data.servers);$(".app-shell").classList.add("server-mode");$("#serverSidebar").hidden=false;$("#chat").classList.add("server-selected");
  $("#serverSidebarTitle").textContent=server.name;$("#serverWelcomeTitle").textContent="به "+server.name+" خوش آمدی";$("#serverWelcome").hidden=false;
  $("#channelList").innerHTML="";server.channels.forEach(channel=>{
   const button=document.createElement("button");button.type="button";button.className="channel-link kind-"+(channel.kind||"text");button.dataset.channelId=channel.id;
   const hash=document.createElement("span");hash.className="topic-icon";hash.textContent=topicIcon(channel.kind);
   const label=document.createElement("b");label.textContent=channel.name;button.append(hash,label);
   if(channel.topic){const topic=document.createElement("small");topic.textContent=channel.topic;button.append(topic)}
   if(channel.kind&&channel.kind!=="text"){const badge=document.createElement("i");badge.className="topic-badge";badge.textContent=channel.kind==="news"?"خبر":"استیج";button.append(badge)}
   button.addEventListener("click",()=>openChannel(channel,server));$("#channelList").append(button);
  });
  if(!server.channels.length){const empty=document.createElement("p");empty.className="channel-empty";empty.textContent="هنوز تاپیکی در این سرور نیست. اولین تاپیک را بساز.";$("#channelList").append(empty)}
  $("#emptyChat").hidden=true;$("#feed").innerHTML="";$("#composerWrap").hidden=true;
  $("#newChat").hidden=true;$("#newChannel").hidden=false;$("#joinServer").hidden=true;
  $("#conversationHeadingTitle").textContent=server.name;$("#conversationHeadingSubtitle").textContent="تاپیک‌ها در ستون کناری قرار دارند.";
  $("#context").textContent=server.name;$("#contextType").textContent="/ تاپیک‌های سرور";setView("server");
  const general=server.channels.find(channel=>channel.kind==="text")||server.channels[0];
  if(general)openChannel(general,server);
 }catch(error){if(navigation===state.navigationToken)toast(messageFor(error),"error")}
}
function openChannel(channel,server){
 state.navigationToken++;clearInlineEdit();
 state.channel=channel.id;state.activeChannel=channel;state.conversation=null;
 $(".app-shell").classList.add("server-mode");$("#serverSidebar").hidden=false;$("#chat").classList.add("server-selected");
 $("#serverWelcome").hidden=true;$("#emptyChat").hidden=true;$("#composerWrap").hidden=false;
 $$("#channelList .channel-link").forEach(button=>button.classList.toggle("active",Number(button.dataset.channelId)===Number(channel.id)));
 const title=server.name+" / "+topicIcon(channel.kind)+" "+channel.name;
 $("#sideTitle").textContent=server.name;$("#context").textContent=title;$("#contextType").textContent=channel.kind==="news"?"/ تاپیک خبر":(channel.kind==="stage"?"/ تاپیک استیج":"/ تاپیک متنی");
 const canPost=(channel.kind||"text")==="text"||iAmServerAdmin(server);
 $("#message").disabled=!canPost;const submit=$("#form button[type=submit]");if(submit)submit.disabled=!canPost;
 $("#message").placeholder=channel.kind==="news"?"یک خبر بنویس…":(channel.kind==="stage"?"پیامت را روی صحنه بنویس…":"پیامت رو بنویس…");
 $("#composeHint").textContent=!canPost?(channel.kind==="news"?"در تاپیک خبر فقط مدیرها می‌توانند بنویسند.":"روی استیج فقط مدیرها صحبت می‌کنند؛ تو تماشاچی هستی."):"Enter برای ارسال · Shift + Enter برای خط جدید";
 $("#composerWrap").classList.toggle("restricted",!canPost);
 const feedEl=$("#feed");feedEl.classList.toggle("news-feed",channel.kind==="news");feedEl.classList.toggle("stage-feed",channel.kind==="stage");
 setView("server");loadChannelMessages();
}
function renderServerInfo(server){
 const image=$("#serverProfileImage"),fallback=$("#serverProfileFallback");
 if(server.image_data){image.src=server.image_data;image.hidden=false;fallback.hidden=true}else{image.hidden=true;fallback.hidden=false;fallback.textContent=(server.name||"S").slice(0,1).toUpperCase()}
 $("#serverProfileName").textContent=server.name||"سرور";$("#serverProfileDescription").textContent=server.description||"این سرور هنوز توضیحی ندارد.";
 $("#serverProfileCount").textContent=(server.member_count||0)+" عضو";$("#serverOnlineCount").textContent=(server.online_count||0)+" آنلاین";
 $("#serverOwnerSettings").hidden=!server.is_owner;
 $("#serverOwnerSettings").onclick=()=>openServerSettings();
}
/* ---------- ساخت تاپیک (به‌جای کانال) ---------- */
function createTopic(){
 if(!state.activeServer){toast("ابتدا یک سرور انتخاب کن.","error");return}
 state.modal={mode:"topic",topicKind:"text"};
 showModal({title:"ساخت تاپیک جدید",description:"نوع تاپیک را انتخاب کن؛ هر تاپیک حال‌وهوای خودش را دارد.",submit:"ساخت تاپیک",fields:[]});
 const fields=$("#modalFields");
 fields.innerHTML='<div class="topic-type-cards">'+TOPIC_TYPES.map(t=>'<button type="button" class="topic-type-card'+(t.id==="text"?" active":"")+"\" data-kind=\""+t.id+'"><i>'+t.icon+'</i><b>'+t.title+'</b><small>'+t.desc+'</small></button>').join("")+'</div><label class="field modal-field"><span>نام تاپیک</span><input id="modal-name" name="name" maxlength="60" placeholder="مثلاً game-talk" required autocomplete="off"></label><label class="field modal-field"><span>توضیح کوتاه</span><input id="modal-topic" name="topic" maxlength="180" placeholder="مثلاً گفتگوی آزاد درباره بازی‌ها" autocomplete="off"></label>';
 fields.querySelectorAll(".topic-type-card").forEach(card=>card.addEventListener("click",()=>{
  state.modal={mode:"topic",topicKind:card.dataset.kind};
  fields.querySelectorAll(".topic-type-card").forEach(c=>c.classList.toggle("active",c===card));
 }));
 fields.querySelector("input[name=name]").focus();
}
$("#newChannel").addEventListener("click",createTopic);$("#serverSidebarCreateChannel").addEventListener("click",createTopic);
/* ---------- پنجره تنظیمات سرور (بخش‌بخش) ---------- */
function switchSSTab(tab){$$("[data-ss-tab]").forEach(b=>b.classList.toggle("active",b.dataset.ssTab===tab));$$("[data-ss-panel]").forEach(p=>p.hidden=p.dataset.ssPanel!==tab)}
$$("[data-ss-tab]").forEach(b=>b.addEventListener("click",()=>switchSSTab(b.dataset.ssTab)));
function closeServerSettings(){if(!$("#serverSettingsBackdrop")||$("#serverSettingsBackdrop").hidden)return;$("#serverSettingsBackdrop").hidden=true;state.ssImage=""}
$("#serverSettingsClose").addEventListener("click",closeServerSettings);
$("#serverSettingsBackdrop").addEventListener("click",e=>{if(e.target===$("#serverSettingsBackdrop"))closeServerSettings()});
function openServerSettings(){
 const server=state.activeServerData;if(!server)return;
 if(!server.is_owner){toast("فقط سازنده سرور به تنظیمات دسترسی دارد.","error");return}
 state.ssImage=server.image_data||"";
 $("#ssServerName").textContent=server.name;
 renderSSGeneral(server);renderSSInvite(server);renderSSRoles(server);renderSSMembers(server);
 switchSSTab("general");
 $("#serverSettingsBackdrop").hidden=false;
}
function renderSSGeneral(server){
 const panel=$('[data-ss-panel="general"]');
 panel.innerHTML='<header class="ss-panel-head"><div><b>عمومی</b><small>نام، معرفی و تصویر سرور</small></div><span class="ss-pill">IDENTITY</span></header>'+
 '<div class="ss-general-grid"><button type="button" class="ss-icon-picker" id="ssIconPicker" aria-label="تصویر سرور">'+(state.ssImage?'<img src="'+state.ssImage+'" alt="">':'<span>'+escapeHTML((server.name||"S").slice(0,1).toUpperCase())+'</span>')+'<small>＋ تغییر تصویر</small></button><input id="ssIconFile" type="file" accept="image/png,image/jpeg,image/webp" hidden>'+
 '<div class="ss-fields"><label class="field"><span>نام سرور</span><input id="ssName" maxlength="80" value="'+escapeHTML(server.name)+'"></label><label class="field"><span>معرفی سرور</span><textarea id="ssDescription" rows="3" maxlength="240" placeholder="این سرور درباره چیه؟">'+escapeHTML(server.description||"")+'</textarea></label></div></div>'+
 '<div class="ss-panel-actions"><span id="ssGeneralState" class="save-state"></span><button class="primary-button" id="ssSaveGeneral" type="button">ذخیره تغییرات</button></div>';
 $("#ssIconPicker").addEventListener("click",()=>$("#ssIconFile").click());
 $("#ssIconFile").addEventListener("change",e=>{const file=e.target.files?.[0];if(file)openCropper(file,1,data=>{state.ssImage=data;const picker=$("#ssIconPicker");picker.querySelector("img")?.remove();picker.querySelector("span")?.remove();const img=document.createElement("img");img.src=data;picker.prepend(img)});e.target.value=""});
 $("#ssSaveGeneral").addEventListener("click",async()=>{
  const button=$("#ssSaveGeneral"),st=$("#ssGeneralState");button.disabled=true;st.textContent="در حال ذخیره…";
  try{const name=$("#ssName").value.trim(),description=$("#ssDescription").value.trim();
   if(name.length<2){st.textContent="نام سرور باید حداقل ۲ نویسه باشد.";st.classList.add("dirty");return}
   await api("/api/servers/"+state.activeServer+"/",{method:"PATCH",body:JSON.stringify({name,description,image_data:state.ssImage||""})});
   st.textContent="با موفقیت ذخیره شد";st.classList.remove("dirty");toast("تنظیمات سرور ذخیره شد.","success");
   await loadServers();const fresh=(state.servers||[]).find(s=>Number(s.id)===Number(state.activeServer));if(fresh){state.activeServerData=fresh;renderServerInfo(fresh);$("#ssServerName").textContent=fresh.name}
  }catch(error){st.textContent=messageFor(error);st.classList.add("dirty")}finally{button.disabled=false}
 });
}
function renderSSInvite(server){
 const panel=$('[data-ss-panel="invite"]');
 panel.innerHTML='<header class="ss-panel-head"><div><b>دعوت اعضا</b><small>این کد را با دوستانت به اشتراک بگذار.</small></div><span class="ss-pill">INVITE</span></header>'+
 '<div class="ss-invite-box"><code id="ssInviteCode">'+escapeHTML(server.invite_code)+'</code><button class="primary-button" id="ssCopyInvite" type="button">کپی کد</button></div>'+
 '<div class="ss-hint-list"><div><i>✦</i><span>هر کس با این کد به سرور می‌پیوندد؛ آن را فقط با آدم‌های مورد اعتمادت بفرست.</span></div><div><i>◉</i><span>تعداد اعضای فعلی: <b>'+(server.member_count||0)+'</b> نفر</span></div></div>';
 $("#ssCopyInvite").addEventListener("click",async()=>{
  try{await navigator.clipboard.writeText(server.invite_code);toast("کد دعوت کپی شد.","success")}
  catch(e){const input=document.createElement("input");input.value=server.invite_code;document.body.append(input);input.select();document.execCommand("copy");input.remove();toast("کد دعوت کپی شد.","success")}
 });
}
function renderSSRoles(server){
 const panel=$('[data-ss-panel="roles"]');
 const roles=server.roles||[];
 const canManage=server.is_owner;
 panel.innerHTML='<header class="ss-panel-head"><div><b>نقش‌ها</b><small>نقش بساز، رنگ بده و اختیار مدیر بده.</small></div><span class="ss-pill">'+roles.length+' نقش</span></header>'+
 '<div class="ss-role-list" id="ssRoleList">'+(roles.length?roles.map(r=>'<div class="ss-role-row" data-role-id="'+r.id+'"><i class="ss-role-dot" style="background:'+escapeHTML(r.color)+'"></i><div class="ss-role-info"><b style="color:'+escapeHTML(r.color)+'">'+escapeHTML(r.name)+'</b><small>'+(r.is_admin?"مدیر سرور · می‌تواند تاپیک بسازد و در خبر/استیج بنویسد":"نقش عادی · فقط نشان رنگی و برچسب")+'</small></div>'+(r.is_admin?'<em class="ss-role-admin">ADMIN</em>':"")+(canManage?'<button type="button" class="ss-role-delete" title="حذف نقش">✕</button>':"")+'</div>').join(""):'<p class="ss-empty">هنوز نقشی نساخته‌ای. اولین نقش را پایین بساز.</p>')+'</div>'+
 (canManage?'<div class="ss-role-create"><b>ساخت نقش تازه</b><div class="ss-role-form"><label class="field"><span>نام نقش</span><input id="ssRoleName" maxlength="40" placeholder="مثلاً معاون، رویدادگذار، مدارک"></label><div class="ss-color-row" id="ssColorRow">'+ROLE_COLORS.map(c=>'<button type="button" class="ss-color-swatch'+(c===state.ssRoleColor?" active":"")+"\" data-color=\""+c+'" style="background:'+c+'"></button>').join("")+'</div><label class="ss-switch-row"><input id="ssRoleAdmin" class="switch" type="checkbox"><span><b>اختیارات مدیر</b><small>می‌تواند تاپیک بسازد و در تاپیک‌های خبر و استیج بنویسد</small></span></label><button class="primary-button" id="ssRoleCreate" type="button">＋ ساخت نقش</button></div>':'<p class="ss-empty">فقط سازنده سرور می‌تواند نقش بسازد.</p>');
 if(canManage){
  panel.querySelectorAll(".ss-color-swatch").forEach(sw=>sw.addEventListener("click",()=>{state.ssRoleColor=sw.dataset.color;panel.querySelectorAll(".ss-color-swatch").forEach(s=>s.classList.toggle("active",s===sw))}));
  $("#ssRoleCreate").addEventListener("click",async()=>{
   const name=$("#ssRoleName").value.trim();
   if(name.length<2){toast("نام نقش باید حداقل ۲ نویسه باشد.","error");return}
   try{await api("/api/servers/"+state.activeServer+"/roles/",{method:"POST",body:JSON.stringify({name,color:state.ssRoleColor,is_admin:$("#ssRoleAdmin").checked})});
    toast("نقش «"+name+"» ساخته شد.","success");await loadServers();const fresh=(state.servers||[]).find(s=>Number(s.id)===Number(state.activeServer));if(fresh){state.activeServerData=fresh;renderSSRoles(fresh)}
   }catch(error){toast(messageFor(error),"error")}
  });
  panel.querySelectorAll(".ss-role-delete").forEach(btn=>btn.addEventListener("click",async()=>{
   const roleId=btn.closest(".ss-role-row").dataset.roleId;
   try{await api("/api/servers/"+state.activeServer+"/roles/"+roleId+"/",{method:"DELETE"});toast("نقش حذف شد.","success");await loadServers();const fresh=(state.servers||[]).find(s=>Number(s.id)===Number(state.activeServer));if(fresh){state.activeServerData=fresh;renderSSRoles(fresh);renderSSMembers(fresh)}}catch(error){toast(messageFor(error),"error")}
  }));
 }
}
function renderSSMembers(server){
 const panel=$('[data-ss-panel="members"]');
 const members=server.members||[],roles=server.roles||[];
 panel.innerHTML='<header class="ss-panel-head"><div><b>اعضا</b><small>'+(server.member_count||0)+' نفر در سرور؛ نقش هر عضو را از این‌جا تنظیم کن.</small></div><span class="ss-pill">'+(server.online_count||0)+' آنلاین</span></header>'+
 '<div class="ss-member-list">'+members.map(m=>{
  const avatar=m.avatar_data?'<img src="'+m.avatar_data+'" alt="">':escapeHTML((m.display_name||m.username||"?").slice(0,1).toUpperCase());
  const badge=m.role==="owner"?'<em class="ss-member-owner">سازنده</em>':"";
  const controls=server.is_owner&&m.role!=="owner"
   ?'<select class="ss-role-select" data-membership-id="'+m.membership_id+'"><option value="">بدون نقش</option>'+roles.map(r=>'<option value="'+r.id+'"'+(m.role_id===r.id?" selected":"")+'>'+escapeHTML(r.name)+'</option>').join("")+'</select>'
   :(m.role_name?'<em class="ss-role-tag" style="color:'+escapeHTML(m.role_color||"var(--muted)")+'">'+escapeHTML(m.role_name)+'</em>':'<em class="ss-role-tag muted">عضو</em>');
  return '<div class="ss-member-row'+(m.online?" online":"")+'"><i class="ss-member-avatar">'+avatar+'</i><div class="ss-member-info"><b>'+escapeHTML(m.display_name||m.username)+'</b><small>@'+escapeHTML(m.username)+'</small></div>'+badge+controls+'<span class="presence-dot'+(m.online?"":" off")+'"></span></div>';
 }).join("")+'</div>';
 if(server.is_owner){
  panel.querySelectorAll(".ss-role-select").forEach(select=>select.addEventListener("change",async()=>{
   try{await api("/api/servers/"+state.activeServer+"/members/"+select.dataset.membershipId+"/role/",{method:"PATCH",body:JSON.stringify({role_id:select.value?Number(select.value):null})});
    toast("نقش عضو به‌روزرسانی شد.","success");await loadServers();const fresh=(state.servers||[]).find(s=>Number(s.id)===Number(state.activeServer));if(fresh){state.activeServerData=fresh;renderSSMembers(fresh);renderSSRoles(fresh)}
   }catch(error){toast(messageFor(error),"error")}
  }));
 }
}
/* ---------- ابزار برش تصویر ---------- */
function openCropper(file,aspect,onDone){if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>5000000){toast("تصویر باید PNG، JPG یا WebP و حداکثر ۵ مگابایت باشد.","error");return}const reader=new FileReader();reader.onload=()=>{const image=new Image();image.onload=()=>{state.crop={image,aspect,onDone,src:reader.result,drag:null};$("#cropPreview").src=reader.result;$("#cropPreviewFrame").style.aspectRatio=String(aspect);$("#cropPreviewFrame").classList.toggle("wide",aspect>1);$("#cropZoom").value=1;$("#cropX").value=0;$("#cropY").value=0;updateCropPreview();$("#cropBackdrop").hidden=false};image.onerror=()=>toast("خواندن تصویر ناموفق بود.","error");image.src=reader.result};reader.readAsDataURL(file)}
function updateCropPreview(){if(!state.crop)return;const z=Number($("#cropZoom").value),x=Number($("#cropX").value),y=Number($("#cropY").value);$("#cropPreview").style.objectPosition=(50+x/2)+"% "+(50+y/2)+"%";$("#cropPreview").style.transform="scale("+z+")"}
["#cropZoom","#cropX","#cropY"].forEach(sel=>$(sel).addEventListener("input",updateCropPreview));
const cropFrame=$("#cropPreviewFrame");
cropFrame.addEventListener("pointerdown",event=>{if(!state.crop)return;event.preventDefault();cropFrame.setPointerCapture(event.pointerId);state.crop.drag={pointerId:event.pointerId,startX:event.clientX,startY:event.clientY,cropX:Number($("#cropX").value),cropY:Number($("#cropY").value)};cropFrame.classList.add("dragging")});
cropFrame.addEventListener("pointermove",event=>{const drag=state.crop?.drag;if(!drag||drag.pointerId!==event.pointerId)return;const rect=cropFrame.getBoundingClientRect(),dx=(event.clientX-drag.startX)/Math.max(rect.width,1)*200,dy=(event.clientY-drag.startY)/Math.max(rect.height,1)*200;$("#cropX").value=Math.max(-100,Math.min(100,Math.round(drag.cropX+dx)));$("#cropY").value=Math.max(-100,Math.min(100,Math.round(drag.cropY+dy)));updateCropPreview()});
function stopCropDrag(event){if(state.crop?.drag?.pointerId===event.pointerId)state.crop.drag=null;cropFrame.classList.remove("dragging")}
cropFrame.addEventListener("pointerup",stopCropDrag);cropFrame.addEventListener("pointercancel",stopCropDrag);cropFrame.addEventListener("lostpointercapture",stopCropDrag);
function closeCropper(){$("#cropBackdrop").hidden=true;state.crop=null;$("#cropPreview").removeAttribute("src")}
$("#cropClose").addEventListener("click",closeCropper);$("#cropCancel").addEventListener("click",closeCropper);
$("#cropReset").addEventListener("click",()=>{$("#cropZoom").value=1;$("#cropX").value=0;$("#cropY").value=0;updateCropPreview()});
$("#cropApply").addEventListener("click",()=>{const c=state.crop;if(!c)return;const image=c.image,aspect=c.aspect,zoom=Number($("#cropZoom").value),baseW=image.width/image.height>aspect?image.height*aspect:image.width,baseH=baseW/aspect,sw=baseW/zoom,sh=baseH/zoom,cx=image.width/2+Number($("#cropX").value/100)*(image.width-sw)/2,cy=image.height/2+Number($("#cropY").value/100)*(image.height-sh)/2,sx=Math.max(0,Math.min(image.width-sw,cx-sw/2)),sy=Math.max(0,Math.min(image.height-sh,cy-sh/2)),canvas=document.createElement("canvas");canvas.width=aspect===1?512:1200;canvas.height=Math.round(canvas.width/aspect);const ctx=canvas.getContext("2d");ctx.drawImage(image,sx,sy,sw,sh,0,0,canvas.width,canvas.height);const data=canvas.toDataURL("image/webp",.82);c.onDone(data);closeCropper()});
function addServerImagePicker(){const wrap=document.createElement("div");wrap.className="server-image-picker";wrap.innerHTML='<button type="button" class="server-image-preview server-image-drop" id="serverImageChoice"><span id="serverImagePreviewText">برای انتخاب تصویر سرور کلیک کن</span><img id="serverImagePreviewImage" alt="" hidden></button><input id="serverImageFile" type="file" accept="image/png,image/jpeg,image/webp" hidden><small>اختیاری · تصویر پس از انتخاب قابل برش است.</small>';$("#modalFields").append(wrap);$("#serverImageChoice").addEventListener("click",()=>$("#serverImageFile").click());$("#serverImageFile").addEventListener("change",e=>{const file=e.target.files?.[0];if(file)openCropper(file,1,data=>{state.serverImageData=data;$("#serverImagePreviewImage").src=data;$("#serverImagePreviewImage").hidden=false;$("#serverImagePreviewText").hidden=true});e.target.value=""})}
function createServer(){state.serverImageData="";state.modal={mode:"server"};showModal({title:"ساخت سرور جدید",description:"نام و معرفی سرورت را وارد کن و در صورت تمایل برایش تصویر انتخاب کن.",submit:"ساخت سرور",fields:[{name:"name",label:"نام سرور",placeholder:"مثلاً NIGHTSHIFT",required:true,max:80},{name:"description",label:"معرفی کامیونیتی",placeholder:"اینجا قراره چه اتفاقی بیفته؟",max:240,type:"textarea"}]});addServerImagePicker()}
function joinServer(){state.modal={mode:"join"};showModal({title:"پیوستن به سرور",description:"کد دعوتی را که از مدیر سرور دریافت کرده‌ای وارد کن.",submit:"پیوستن",fields:[{name:"invite_code",label:"کد دعوت",placeholder:"کد دعوت سرور",required:true,max:64}]})}
$("#joinServer").addEventListener("click",joinServer);$("#newChat").addEventListener("click",openNewConversation);

/* ---------- ارسال فرم مودال ---------- */
$("#modalForm").addEventListener("submit",async e=>{
 e.preventDefault();const button=$("#modalSubmit");button.disabled=true;button.textContent="در حال انجام…";
 try{
  const values=Object.fromEntries(new FormData(e.currentTarget).entries());
  const mode=state.modal?.mode;
  if(mode==="direct"||mode==="group"){
   const usernames=String(values.usernames||"").split(",").map(x=>x.trim()).filter(Boolean);
   if(mode==="group"&&!(values.title||"").trim())throw new Error("group_title_required");
   if(!usernames.length)throw new Error("user_not_found");
   if(mode==="direct"&&usernames.length!==1)throw new Error("direct_requires_one_user");
   const d=await api("/api/conversations/create/",{method:"POST",body:JSON.stringify({kind:mode,title:(values.title||"").trim(),usernames})});
   closeModal();await loadConversations();await openConversation(d.id,mode==="group"?((values.title||"").trim()||"گروه"):usernames[0],mode);
   toast(d.existing?"گفتگوی قبلی باز شد.":(mode==="group"?"گروه ساخته شد.":"گفتگو ساخته شد."),"success");
  }else if(mode==="server"){
   const payload={...values,image_data:state.serverImageData||""};
   const d=await api("/api/servers/create/",{method:"POST",body:JSON.stringify(payload)});
   closeModal();await loadServers();await selectServer(d.id);toast("سرور ساخته شد. کد دعوت: "+d.invite_code,"success");
  }else if(mode==="topic"){
   const kind=state.modal?.topicKind||"text";
   await api("/api/servers/"+state.activeServer+"/channels/create/",{method:"POST",body:JSON.stringify({name:values.name,topic:values.topic||"",kind})});
   closeModal();await selectServer(state.activeServer);toast("تاپیک ساخته شد.","success");
  }else if(mode==="edit-message"){
   const m=state.selectedMessage;const url=m.channel?"/api/channels/"+m.channel+"/messages/"+m.id+"/":"/api/conversations/"+m.conversation+"/messages/"+m.id+"/";
   await api(url,{method:"PATCH",body:JSON.stringify({content:values.content})});closeModal();m.channel?await loadChannelMessages():await loadMessages();toast("پیام ویرایش شد.","success");
  }else if(mode==="join"){
   const d=await api("/api/servers/join/",{method:"POST",body:JSON.stringify({invite_code:values.invite_code})});
   closeModal();await loadServers();await selectServer(d.id);toast("با موفقیت به سرور پیوستی.","success");
  }
 }catch(error){showFormError(messageFor(error))}finally{button.disabled=false;button.textContent=state.modal?.mode==="topic"?"ساخت تاپیک":(state.modal?.mode==="server"?"ساخت سرور":"ادامه")}
});
function showFormError(message){let el=$("#modalFormError");if(!el){el=document.createElement("p");el.id="modalFormError";el.className="modal-error";$("#modalForm").prepend(el)}el.textContent=message;clearTimeout(showFormError.timer);showFormError.timer=setTimeout(()=>{el.textContent=""},4200)}

/* ---------- پروفایل ---------- */
function applyAvatar(data){const img=$("#profileAvatarPreview"),fallback=$("#profileAvatarFallback"),railImg=$("#railAvatarImage"),railFallback=$("#railAvatarFallback");if(data){img.src=data;img.hidden=false;fallback.hidden=true;railImg.src=data;railImg.hidden=false;railFallback.hidden=true}else{img.removeAttribute("src");img.hidden=true;fallback.hidden=false;railImg.removeAttribute("src");railImg.hidden=true;railFallback.hidden=false}}
function applyBanner(data){const el=$("#profileBannerPreview");el.style.backgroundImage=data?'url("'+data+'")':"none";el.classList.toggle("has-image",!!data);const hint=el.querySelector("span");if(hint)hint.hidden=!!data;renderSelfPreview()}
function renderSelfPreview(){if(!$("#selfPreviewName"))return;const name=$("#displayName").value.trim()||$("#username").value.trim()||"کاربر FUSE",username=$("#username").value.trim()||"username",bio=$("#bio").value.trim(),status=$("#statusText").value.trim(),avatar=$("#profileAvatarPreview");$("#selfPreviewName").textContent=name;$("#selfPreviewUsername").textContent="@"+username;$("#selfPreviewBio").textContent=bio||"هنوز توضیحی برای این پروفایل ثبت نشده.";$("#selfPreviewStatus").textContent=status;$("#selfPreviewStatus").hidden=!status;$("#selfPreviewBanner").style.backgroundImage=$("#profileBannerPreview").style.backgroundImage||"none";$("#selfPreviewAvatar").innerHTML=avatar&&!avatar.hidden&&avatar.src?'<img src="'+avatar.src+'" alt="">':escapeHTML(name.slice(0,1).toUpperCase())}
async function openUserProfile(userId){try{const d=await api("/api/users/"+userId+"/profile/"),p=d.profile,root=$("#userProfileContent");root.innerHTML='<div class="user-profile-banner" style="'+(p.banner_data?'background-image:url(&quot;'+p.banner_data+'&quot;)':"")+'"></div><div class="user-profile-main"><div class="user-profile-avatar">'+(p.avatar_data?'<img src="'+p.avatar_data+'" alt="">':escapeHTML((p.display_name||p.username||"?").slice(0,1).toUpperCase()))+'</div><div class="user-profile-name"><h2>'+escapeHTML(p.display_name||p.username)+'</h2><span>@'+escapeHTML(p.username)+'</span></div><div class="user-profile-bio">'+escapeHTML(p.bio||"هنوز توضیحی برای این پروفایل ثبت نشده.")+'</div>'+(p.status_text?'<div class="user-profile-status">'+escapeHTML(p.status_text)+'</div>':"")+'</div>';$("#userProfileModal").hidden=false}catch(e){toast(messageFor(e),"error")}}
$("#closeUserProfile").addEventListener("click",()=>$("#userProfileModal").hidden=true);$("#userProfileModal").addEventListener("click",e=>{if(e.target===$("#userProfileModal"))$("#userProfileModal").hidden=true});
function setProfileDirty(){$("#profileState").textContent="تغییرات ذخیره‌نشده";$("#profileState").classList.add("dirty")}
["#username","#displayName","#bio","#statusText"].forEach(sel=>$(sel).addEventListener("input",()=>{setProfileDirty();if(sel==="#bio")$("#bioCount").textContent=($("#bio").value.length).toLocaleString("fa-IR")+" از ۱۸۰ نویسه"}));
let profileLoadPromise=null;
async function loadProfile(){
 if(profileLoadPromise)return profileLoadPromise;
 profileLoadPromise=(async()=>{
  try{
   const d=await api("/api/profile/");state.profile=d.profile;
   state.me={id:d.profile.id,username:d.profile.username};
   $("#username").value=d.profile.username||"";$("#profileSummaryName").textContent=d.profile.display_name||d.profile.username||"";$("#profileSummaryEmail").textContent=d.profile.email||"";
   $("#displayName").value=d.profile.display_name||"";$("#bio").value=d.profile.bio||"";$("#statusText").value=d.profile.status_text||"";
   $("#bioCount").textContent=($("#bio").value.length).toLocaleString("fa-IR")+" از ۱۸۰ نویسه";
   $("#allowDM").checked=!!d.profile.allow_direct_messages;$("#showOnline").checked=!!d.profile.show_online_status;
   $$("[data-color]").forEach(button=>button.classList.toggle("selected",button.dataset.color===d.profile.theme));
   document.documentElement.dataset.theme=d.profile.theme||"fuse";applyAvatar(d.profile.avatar_data||"");applyBanner(d.profile.banner_data||"");
   $("#profileState").textContent="همه تغییرات ذخیره شده‌اند";$("#profileState").classList.remove("dirty");renderSelfPreview();
   const activation=$("#googleActivation");if(activation)activation.hidden=d.profile.auth_provider!=="google"||!!d.profile.email_activated;
  }catch(error){console.error("FUSE profile settings load failed:",error);toast("تنظیمات بارگذاری نشد: "+messageFor(error),"error")}
 })();
 try{await profileLoadPromise}finally{profileLoadPromise=null}
}
$("#googleActivation").addEventListener("click",async()=>{const button=$("#googleActivation");button.disabled=true;try{await api("/api/auth/google/activation-email/",{method:"POST",body:"{}"});toast("پیوند فعال‌سازی به ایمیلت ارسال شد.","success")}catch(error){toast(messageFor(error),"error")}finally{button.disabled=false}});
$("#saveProfile").addEventListener("click",async()=>{const b=$("#saveProfile");b.disabled=true;b.textContent="در حال ذخیره…";try{await api("/api/profile/",{method:"PATCH",body:JSON.stringify({username:$("#username").value.trim(),display_name:$("#displayName").value.trim(),bio:$("#bio").value.trim(),status_text:$("#statusText").value.trim()})});$("#profileState").textContent="تغییرات با موفقیت ذخیره شد";$("#profileSummaryName").textContent=$("#displayName").value.trim()||$("#username").value.trim();$("#profileState").classList.remove("dirty");toast("پروفایل ذخیره شد.","success");await loadProfile()}catch(e){toast(messageFor(e),"error")}finally{b.disabled=false;b.textContent="ذخیره تغییرات"}});
async function savePrivacy(){try{await api("/api/profile/",{method:"PATCH",body:JSON.stringify({allow_direct_messages:$("#allowDM").checked,show_online_status:$("#showOnline").checked})});toast("تنظیم حریم خصوصی ذخیره شد.","success")}catch(e){toast(messageFor(e),"error");await loadProfile()}}
$("#allowDM").addEventListener("change",savePrivacy);$("#showOnline").addEventListener("change",savePrivacy);
/* تغییر رمز عبور */
$("#savePassword").addEventListener("click",async()=>{
 const current=$("#currentPassword").value,next=$("#newPassword").value,confirm=$("#confirmPassword").value,st=$("#passwordState"),b=$("#savePassword");
 st.classList.remove("dirty","ok");
 if(next.length<8){st.textContent="رمز جدید باید حداقل ۸ کاراکتر باشد.";st.classList.add("dirty");return}
 if(next!==confirm){st.textContent="تکرار رمز با رمز جدید یکسان نیست.";st.classList.add("dirty");return}
 b.disabled=true;b.textContent="در حال تغییر…";
 try{await api("/api/account/password/",{method:"POST",body:JSON.stringify({current_password:current,new_password:next})});
  st.textContent="رمز عبور با موفقیت تغییر کرد.";st.classList.add("ok");toast("رمز عبور تغییر کرد.","success");
  $("#currentPassword").value="";$("#newPassword").value="";$("#confirmPassword").value="";
 }catch(error){st.textContent=messageFor(error);st.classList.add("dirty")}finally{b.disabled=false;b.textContent="تغییر رمز عبور"}
});
$("#avatarPicker").addEventListener("click",()=>$("#avatarFile").click());
$("#avatarFile").addEventListener("change",e=>{const file=e.target.files?.[0];if(file)openCropper(file,1,async data=>{try{await api("/api/profile/",{method:"PATCH",body:JSON.stringify({avatar_data:data})});applyAvatar(data);renderSelfPreview();toast("تصویر پروفایل ذخیره شد.","success")}catch(err){toast(messageFor(err),"error")}});e.target.value=""});
$("#profileBannerPreview").addEventListener("click",()=>$("#bannerFile").click());
$("#bannerFile").addEventListener("change",e=>{const file=e.target.files?.[0];if(file)openCropper(file,3,async data=>{try{await api("/api/profile/",{method:"PATCH",body:JSON.stringify({banner_data:data})});applyBanner(data);renderSelfPreview();toast("بنر پروفایل ذخیره شد.","success")}catch(err){toast(messageFor(err),"error")}});e.target.value=""});
$("#clearBanner").addEventListener("click",async()=>{try{await api("/api/profile/",{method:"PATCH",body:JSON.stringify({banner_data:""})});applyBanner("");toast("بنر حذف شد.","success")}catch(e){toast(messageFor(e),"error")}});
/* اعمال فوری تم + ذخیره پس‌زمینه‌ای */
$$("[data-color]").forEach(b=>b.addEventListener("click",()=>{
 document.body.classList.add("theme-switching");document.documentElement.dataset.theme=b.dataset.color;
 clearTimeout(themeSwitchTimer);themeSwitchTimer=setTimeout(()=>document.body.classList.remove("theme-switching"),450);
 $$("[data-color]").forEach(x=>x.classList.toggle("selected",x===b));
 api("/api/profile/",{method:"PATCH",body:JSON.stringify({theme:b.dataset.color})}).then(()=>toast("تم جدید ذخیره شد.","success")).catch(e=>toast(messageFor(e),"error"));
}));
let themeSwitchTimer=null;
$$("[data-filter]").forEach(b=>b.addEventListener("click",()=>{$$("[data-filter]").forEach(x=>x.classList.toggle("active",x===b));state.filter=b.dataset.filter;loadConversations()}));
$("#search").addEventListener("input",e=>{const q=e.target.value.trim().toLocaleLowerCase();$$(".conversation").forEach(c=>c.classList.toggle("hidden",!((c.dataset.name||c.textContent||"").toLocaleLowerCase().includes(q))))});
$("#fuseHome").addEventListener("click",()=>{clearInlineEdit();$("#chat").classList.remove("server-selected");state.activeServer=null;state.channel=null;state.conversation=null;$("#newChat").hidden=false;$("#newChannel").hidden=true;$("#joinServer").hidden=false;renderEmpty();setView("home")});$("#railAddServer").addEventListener("click",createServer);$("#homeCreateServer").addEventListener("click",createServer);
$$("[data-settings-tab]").forEach(tab=>tab.addEventListener("click",()=>{$$("[data-settings-tab]").forEach(x=>x.classList.toggle("active",x===tab));$$("[data-settings-section]").forEach(section=>section.hidden=section.dataset.settingsSection!==tab.dataset.settingsTab)}));
["#username","#displayName","#bio","#statusText"].forEach(sel=>$(sel).addEventListener("input",renderSelfPreview));
$("#resetProfile").addEventListener("click",()=>{if(!state.profile)return;$("#username").value=state.profile.username||"";$("#displayName").value=state.profile.display_name||"";$("#bio").value=state.profile.bio||"";$("#statusText").value=state.profile.status_text||"";applyAvatar(state.profile.avatar_data||"");applyBanner(state.profile.banner_data||"");$("#bioCount").textContent=($("#bio").value.length).toLocaleString("fa-IR")+" از ۱۸۰ نویسه";renderSelfPreview();toast("تغییرات ذخیره‌نشده به آخرین نسخه ذخیره‌شده بازگشتند.")});
loadServers();startPresence();setView("home");loadProfile();
})();
