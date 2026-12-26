(()=>{
"use strict";
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const state={view:"home",conversation:null,conversationKind:"direct",channel:null,activeChannel:null,filter:"all",profile:null,me:null,modal:null,returnFocus:null,activeServer:null,activeServerData:null,selectedMessage:null,longPressTimer:null,editingMessage:null,serverImageData:"",crop:null,navigationToken:0,ssImage:"",ssRoleColor:"#7c5cff",currentMessages:[],replyTo:null,pendingAttachment:null,recorder:null,reactionTarget:null,contextTopic:null,contextGroup:null,editingRoleId:null,collapsedSections:{}};
const TOPIC_TYPES=[
 {id:"text",icon:"#",title:"متنی",desc:"گفتگوی آزاد همه اعضا"},
 {id:"news",icon:"speaker",title:"خبر",desc:"اعلان رسمی؛ فقط مدیرها می‌نویسند"},
 {id:"stage",icon:"mic",title:"استیج",desc:"گفتگو و تماس زنده؛ مدیرها روی صحنه‌اند"}];
const ROLE_COLORS=["#7c5cff","#38bdf8","#4adebb","#fb7185","#fbbf24","#a78bfa","#f0abfc","#34d399"];
const QUICK_REACTIONS=["👍","❤️","😂","😮","😢","🔥","🎉","👏"];
const EMOJIS=["😀","😁","😂","🤣","😊","😍","😘","😎","🤩","🥳","😇","🙃","😅","🤔","😐","😴","😭","🥲","😡","🤯","🤝","👍","👎","👏","🙏","💪","🫡","🤌","🔥","✨","⭐","🌈","⚡","❤️","🧡","💛","💚","💙","💜","🖤","💯","🎮","🕹","🎧","🎤","🏆","💎","🚀","🍕","☕","💀","🤖","👾","📷","📎","🎁","🌙"];
const BADGE_ICONS={
 founder:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 16.5l2-9 4.5 4L12 5l2.5 6.5 4.5-4 2 9H3z" fill="currentColor"/><rect x="4" y="18" width="16" height="2.4" rx="1.2" fill="currentColor"/></svg>',
 verified:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5.2c0 4.3-2.9 7.7-7 9.8-4.1-2.1-7-5.5-7-9.8V6l7-3z" fill="currentColor"/><path d="M9.2 12.1l2 2 3.8-4" stroke="#0b0d16" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 pioneer:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.7 5.6 6.3.9-4.5 4.4 1 6.1-5.5-3-5.5 3 1-6.1L3 9.5l6.3-.9L12 3z" fill="currentColor"/></svg>',
 architect:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="13" width="7.5" height="7.5" rx="1.5" fill="currentColor"/><rect x="13" y="13" width="7.5" height="7.5" rx="1.5" fill="currentColor"/><rect x="8.2" y="3.5" width="7.5" height="7.5" rx="1.5" fill="currentColor"/></svg>',
 moderator:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5.2c0 4.3-2.9 7.7-7 9.8-4.1-2.1-7-5.5-7-9.8V6l7-3z" fill="currentColor"/></svg>',
 gamer:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="8" width="19" height="9" rx="4.5" fill="currentColor"/><path d="M8 11v3M6.5 12.5h3" stroke="#0b0d16" stroke-width="1.8" stroke-linecap="round"/><circle cx="15.6" cy="11.6" r="1.15" fill="#0b0d16"/><circle cx="18.2" cy="13.2" r="1.15" fill="#0b0d16"/></svg>'};
const TOPIC_ICONS={
 text:'<span class="topic-glyph">#</span>',
 news:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4a1 1 0 0 0 1 1h2.2l1.3 4.5h2.4l-1.2-4.5H11l7 3.5V5.5l-7 3.5H5a1 1 0 0 0-1 1z" fill="currentColor"/><path d="M19.5 9.5a3.5 3.5 0 0 1 0 5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
 stage:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3.5" width="6" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'};
const toast=(message,type="info")=>{const el=$("#toast");el.textContent=message;el.dataset.type=type;el.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove("show"),2800)};
const csrf=()=>{const m=document.cookie.match(/(?:^|; )csrftoken=([^;]+)/);return m?decodeURIComponent(m[1]):""};
async function api(url,options={}){const headers={"Accept":"application/json",...(options.body?{"Content-Type":"application/json"}:{}),...(options.method&&options.method!=="GET"?{"X-CSRFToken":csrf()}:{}),...(options.headers||{})};const response=await fetch(url,{credentials:"same-origin",...options,headers});if(response.status===401||response.redirected){location.assign("/");throw new Error("session_expired")}const data=await response.json().catch(()=>({}));if(!response.ok){const error=new Error(data.error||"request_failed");error.status=response.status;throw error}return data}
const escapeHTML=s=>String(s??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const time=s=>s?new Date(s).toLocaleTimeString("fa-IR",{hour:"2-digit",minute:"2-digit"}):"";
const dayLabel=s=>new Date(s).toLocaleDateString("fa-IR",{weekday:"long",day:"numeric",month:"long"});
const faNum=n=>Number(n||0).toLocaleString("fa-IR");
const fmtDuration=s=>Math.floor(s/60)+":"+String(s%60).padStart(2,"0");
function sectionKey(groupId){return "fuse-sec-"+state.activeServer+"-"+groupId}
function setView(name){
 state.navigationToken++;
 if(name==="messages"){
  state.activeServer=null;state.channel=null;state.activeChannel=null;state.activeServerData=null;state.currentMessages=[];
  $("#serverSidebar").hidden=true;$("#serverWelcome").hidden=true;$("#stageRoom").hidden=true;
  $("#chat").classList.remove("server-selected");$(".app-shell").classList.remove("server-mode");
  $$("#serverRail .server-rail-item").forEach(button=>button.classList.remove("active"));
  $("#newChannel").hidden=true;$("#newChat").hidden=false;$("#joinServer").hidden=false;
 }
 if(name!=="messages"&&name!=="server"){
  state.activeServer=null;state.channel=null;state.activeChannel=null;state.conversation=null;state.activeServerData=null;state.currentMessages=[];
  $("#serverSidebar").hidden=true;$("#serverWelcome").hidden=true;$("#stageRoom").hidden=true;
  $("#chat").classList.remove("server-selected");$(".app-shell").classList.remove("server-mode");
  $$("#serverRail .server-rail-item").forEach(button=>button.classList.remove("active"));
  $("#newChannel").hidden=true;$("#newChat").hidden=false;$("#joinServer").hidden=false;
 }
 state.view=name;$("#home").classList.toggle("hidden",name!=="home");$("#chat").classList.toggle("hidden",name!=="messages"&&name!=="server");$("#settings").classList.toggle("hidden",name!=="settings");
 $$("[data-view]").forEach(button=>button.classList.toggle("active",button.dataset.view===name&&!(name==="messages"&&state.activeServer)));
 if(name==="settings"){$("#sideTitle").textContent="تنظیمات";$("#context").textContent="تنظیمات";$("#contextType").textContent="/ حساب و شخصی‌سازی";loadProfile()}
 else if(name==="home"){$("#sideTitle").textContent="اخبار FUSE";$("#context").textContent="FUSE — خانه";$("#contextType").textContent="/ اخبار و شروع"}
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
$$("[data-view]").forEach(b=>b.addEventListener("click",()=>{if(b.dataset.view==="messages"){clearInlineEdit();resetReply();resetAttachment();state.activeServer=null;state.channel=null;state.activeChannel=null;state.conversation=null;renderEmpty()}setView(b.dataset.view)}));
function showModal({title,description,submit="ادامه",fields}){state.returnFocus=document.activeElement;$("#modalTitle").textContent=title;$("#modalDescription").textContent=description||"";$("#modalSubmit").textContent=submit;$("#modalFields").innerHTML=(fields||[]).map(f=>{const id="modal-"+f.name;const label=escapeHTML(f.label);if(f.type==="textarea")return '<label class="field modal-field" for="'+id+'"><span>'+label+'</span><textarea id="'+id+'" name="'+f.name+'" rows="3" maxlength="'+(f.max||240)+'" placeholder="'+escapeHTML(f.placeholder||"")+'" '+(f.required?"required":"")+'></textarea></label>';if(f.type==="select")return '<label class="field modal-field" for="'+id+'"><span>'+label+'</span><select id="'+id+'" name="'+f.name+'">'+(f.options||[]).map(o=>'<option value="'+escapeHTML(String(o.value))+'"'+(String(o.value)===String(f.value)?" selected":"")+'>'+escapeHTML(o.label)+'</option>').join("")+'</select></label>';return '<label class="field modal-field" for="'+id+'"><span>'+label+'</span><input id="'+id+'" name="'+f.name+'" type="'+(f.type||"text")+'" maxlength="'+(f.max||120)+'" placeholder="'+escapeHTML(f.placeholder||"")+'" value="'+escapeHTML(f.value||"")+'" '+(f.required?"required":"")+' autocomplete="off"></label>'}).join("");const extra=$("#modalFields [data-extra]");if(extra)extra.outerHTML=state.modal?.extraHTML||"";if(state.modal?.extraHTML&&state.modal.attachExtra)state.modal.attachExtra();$("#modalBackdrop").hidden=false;document.body.classList.add("modal-open");const first=$("#modalFields input,#modalFields textarea,#modalFields select");if(first)first.focus()}
function closeModal(){if($("#modalBackdrop").hidden)return;$("#modalBackdrop").hidden=true;document.body.classList.remove("modal-open");if(state.returnFocus?.focus)state.returnFocus.focus();state.modal=null;$("#modalFormError")?.remove()}
$("#modalClose").addEventListener("click",closeModal);$("#modalCancel").addEventListener("click",closeModal);$("#modalBackdrop").addEventListener("click",e=>{if(e.target===$("#modalBackdrop"))closeModal()});
function messageFor(error){const map={email_delivery_unavailable:"ارسال ایمیل در دسترس نیست؛ تنظیمات ایمیل سرور را بررسی کن.",user_not_found:"یک یا چند نام کاربری پیدا نشد.",direct_messages_disabled:"این کاربر دریافت پیام خصوصی را غیرفعال کرده است.",invalid_conversation:"اطلاعات گفتگو معتبر نیست.",direct_requires_one_user:"برای گفتگوی خصوصی فقط یک مخاطب انتخاب کن.",group_title_required:"نام گروه را وارد کن.",invalid_server_name:"نام سرور باید بین ۲ تا ۸۰ نویسه باشد.",invite_not_found:"کد دعوت معتبر نیست.",session_expired:"نشست شما پایان یافته است.",permission_denied:"اجازه انجام این کار را نداری.",invalid_topic_kind:"نوع تاپیک معتبر نیست.",topic_post_restricted:"در تاپیک‌های خبر و استیج فقط مدیرها می‌توانند پیام بفرستند.",stage_speakers_admin_only:"روی استیج فقط مدیرها می‌توانند قرار بگیرند.",invalid_stage_action:"درخواست استیج معتبر نیست.",invalid_channel_name:"نام تاپیک را وارد کن (فارسی هم مجاز است).",channel_name_taken:"تاپیکی با این نام از قبل در سرور هست.",invalid_group_name:"نام بخش را وارد کن.",group_name_taken:"بخشی با این نام از قبل وجود دارد.",group_not_found:"این بخش دیگر وجود ندارد.",invalid_attachment:"فایل پیوست معتبر نیست یا حجمش بیش از حد مجاز است.",attachment_too_large:"حجم فایل بیشتر از حد مجاز است.",reply_not_found:"پیامی که پاسخ داده بودی دیگر وجود ندارد.",invalid_emoji:"این اموجی معتبر نیست.",invalid_role_name:"نام نقش باید بین ۲ تا ۴۰ نویسه باشد.",invalid_role_color:"رنگ نقش معتبر نیست.",role_name_taken:"نقشی با این نام از قبل وجود دارد.",role_not_found:"این نقش دیگر وجود ندارد.",member_not_found:"این عضو دیگر در سرور نیست.",owner_role_locked:"نقش سازندهٔ سرور قابل تغییر نیست.",wrong_current_password:"رمز عبور فعلی درست نیست.",weak_password:"رمز جدید باید حداقل ۸ کاراکتر و امن باشد.",invalid_server_image:"تصویر سرور معتبر نیست."};return map[error.message]||"عملیات انجام نشد. ورودی‌ها را بررسی و دوباره تلاش کن."}

/* ---------- گفتگوی جدید (خصوصی / گروه) ---------- */
function newConversation(){
 state.modal={mode:"direct"};
 showModal({title:"شروع یک ارتباط تازه",description:"نوع گفتگو را انتخاب کن؛ پیام خصوصی یا یک گروه تازه.",submit:"ساخت گفتگو",fields:[
  {name:"usernames",label:"نام کاربری مخاطب",placeholder:"مثلاً player_one",required:true,max:400},
  {name:"title",label:"نام گروه (فقط برای گروه)",placeholder:"مثلاً تیم شب‌بازی",max:80}]});
 const fields=$("#modalFields");
 fields.innerHTML='<div class="mode-cards"><button type="button" class="mode-card active" data-mode="direct"><i>◉</i><b>پیام خصوصی</b><small>گفتگوی یک‌به‌یک</small></button><button type="button" class="mode-card" data-mode="group"><i>◎</i><b>گروه</b><small>چند نفر با هم</small></button></div><div id="groupTitleField" class="field modal-field" hidden><span>نام گروه</span><input name="title" maxlength="80" placeholder="مثلاً تیم شب‌بازی"></div><label class="field modal-field"><span id="usernamesLabel">نام کاربری مخاطب</span><input name="usernames" placeholder="مثلاً player_one" required></label>';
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
function renderConversations(items){const root=$("#conversations");root.innerHTML="";if(!items||!items.length){root.innerHTML='<div class="list-empty conversation-none"><span class="none-icon">◌</span><b>هنوز گفتگویی نداری</b><small>از دکمهٔ «گفتگوی جدید» اولین ارتباطت را بساز.</small></div>';return}
 items.forEach(c=>{const b=document.createElement("button");b.type="button";b.className="conversation"+(c.id===state.conversation?" active":"");
 const isGroup=c.kind==="group",peer=(c.members||[])[0];
 const label=isGroup?(c.title||"گروه"):(peer?.display_name||peer?.username||c.title||"گفتگو");
 const avatar=(!isGroup&&peer?.avatar_data)?'<img src="'+peer.avatar_data+'" alt="">':escapeHTML((isGroup?(c.title||"G"):(peer?.display_name||peer?.username||c.title||"?")).slice(0,1).toUpperCase());
 b.dataset.name=label+" "+(c.members||[]).map(m=>m.display_name||m.username).join(" ");
 b.innerHTML='<i class="person '+(isGroup?"group-avatar":"direct-avatar")+'">'+avatar+'</i><span><b>'+escapeHTML(label)+(isGroup?' <em>گروه</em>':"")+'</b><small>'+escapeHTML(c.last_message?.content||"هنوز پیامی ارسال نشده")+'</small></span><time>'+time(c.last_message?.created_at)+'</time>';
 b.addEventListener("click",()=>openConversation(c.id,label,c.kind));root.append(b)})}
async function loadConversations(){try{const d=await api("/api/conversations/");renderConversations(d.conversations||[]);if(state.conversation&&!(d.conversations||[]).some(c=>c.id===state.conversation)){state.conversation=null;state.channel=null;renderEmpty()}}catch(e){$("#conversations").innerHTML='<div class="list-empty">بارگذاری گفتگوها انجام نشد.</div>';toast(messageFor(e),"error")}}
function renderEmpty(){stopPresence();clearInlineEdit();resetReply();resetAttachment();$("#newChannel").hidden=true;$("#newChat").hidden=false;$("#joinServer").hidden=false;$("#chat").classList.remove("server-selected");$(".app-shell").classList.remove("server-mode");$("#serverSidebar").hidden=true;$("#serverWelcome").hidden=true;$("#stageRoom").hidden=true;$$("#serverRail .server-rail-item").forEach(button=>button.classList.remove("active"));$("#emptyChat").hidden=false;$("#feed").innerHTML="";$("#composerWrap").hidden=true;$("#context").textContent="گفتگوهای خصوصی";$("#contextType").textContent="/ پیام‌های شخصی و گروه‌ها";
 $("#conversationHeadingTitle").textContent="گفتگوهای خصوصی";$("#conversationHeadingSubtitle").textContent="گفتگوهای شخصی و گروهی تو، همین‌جا.";state.editingMessage=null}
async function openConversation(id,title,kind){
 kind=kind||state.conversationKind||"direct";state.conversationKind=kind;
 stopPresence();clearInlineEdit();resetReply();resetAttachment();$("#chat").classList.remove("server-selected");$(".app-shell").classList.remove("server-mode");$("#serverSidebar").hidden=true;$("#serverWelcome").hidden=true;$("#stageRoom").hidden=true;$$("#serverRail .server-rail-item").forEach(button=>button.classList.remove("active"));
 $("#newChat").hidden=false;$("#newChannel").hidden=true;$("#joinServer").hidden=false;setView("messages");$("#emptyChat").hidden=true;$("#composerWrap").hidden=false;
 $("#conversationHeadingTitle").textContent=title;
 $("#conversationHeadingSubtitle").textContent=kind==="group"?"گروه تو؛ همه اعضا همین‌جا هستند.":"گفتگوی خصوصی با "+title;
 $("#context").textContent=title;$("#contextType").textContent=kind==="group"?"/ گروه":"/ پیام خصوصی";
 $("#message").disabled=false;const submit=$("#form button[type=submit]");if(submit)submit.disabled=false;
 $("#message").placeholder=kind==="group"?"پیام به گروه…":"پیام به "+title+"…";
 $("#composeHint").textContent="Enter برای ارسال · Shift + Enter برای خط جدید";
 await loadConversations();await loadMessages();
}
/* ---------- رندر پیام‌ها (چیدمان راست/چپ + پاسخ + ری‌اکشن + پیوست + ویس) ---------- */
function authorMeta(m){
 const member=state.activeServerData?(state.activeServerData.members||[]).find(mm=>mm.id===m.sender.id):null;
 return member||null;
}
function startInlineEdit(m){
 state.editingMessage={...m,channel:state.channel,conversation:state.conversation};
 resetReply();
 $("#message").value=m.content;$("#composeHint").textContent="در حال ویرایش پیام · Enter برای ذخیره";
 $("#cancelEdit").hidden=false;$("#form button[type=submit]").textContent="✓";$("#message").focus();
}
function clearInlineEdit(){state.editingMessage=null;$("#message").value="";$("#composeHint").textContent="Enter برای ارسال · Shift + Enter برای خط جدید";$("#cancelEdit").hidden=true;const submit=$("#form button[type=submit]");if(submit)submit.textContent="➤"}
$("#cancelEdit").addEventListener("click",clearInlineEdit);
async function deleteMessage(m){
 try{const url=messageApiBase()+"/messages/"+m.id+"/";
  await api(url,{method:"DELETE"});state.currentMessages=state.currentMessages.filter(x=>x.id!==m.id);drawMessages(state.currentMessages,{preserveScroll:true});toast("پیام حذف شد.","success")}catch(error){toast(messageFor(error),"error")}
}
function updateComposerExtras(){
 $("#replyBar").hidden=!state.replyTo;
 if(state.replyTo){$("#replyBarAuthor").textContent="در پاسخ به "+state.replyTo.author;$("#replyBarSnippet").textContent=state.replyTo.content||"پیوست"}
 $("#attachmentBar").hidden=!state.pendingAttachment;
 if(state.pendingAttachment){$("#attachmentBarName").textContent=state.pendingAttachment.name;$("#attachmentBarIcon").textContent=state.pendingAttachment.kind==="audio"?"🎤":(state.pendingAttachment.kind==="image"?"🖼":"📎")}
}
function resetReply(){state.replyTo=null;updateComposerExtras()}
function resetAttachment(){state.pendingAttachment=null;updateComposerExtras()}
$("#cancelReply").addEventListener("click",resetReply);
$("#cancelAttachment").addEventListener("click",resetAttachment);
function replyToMessage(m){state.replyTo={id:m.id,author:m.is_mine?"تو":(m.sender.display_name||m.sender.username),content:m.content};clearInlineEdit();updateComposerExtras();$("#message").focus()}
function badgeStrip(badges){if(!badges||!badges.length)return"";return '<div class="badge-strip">'+badges.map(b=>'<span class="fuse-badge" data-badge="'+escapeHTML(b.id)+'" title="'+escapeHTML(b.label+" — "+b.desc)+'"><i>'+ (BADGE_ICONS[b.id]||"✦") +"</i><small>"+escapeHTML(b.label)+"</small></span>").join("")+'</div>'}
function attachmentHTML(m){
 if(!m.attachment)return"";
 const a=m.attachment;
 if(a.kind==="image")return '<div class="msg-attachment image" tabindex="0"><img src="'+a.data+'" alt="'+escapeHTML(a.name||"تصویر")+'"></div>';
 if(a.kind==="audio")return '<div class="msg-attachment voice-msg" data-src="'+a.data+'"><button type="button" class="voice-play" aria-label="پخش ویس">▶</button><div class="voice-track"><span class="voice-bars">'+'<i></i>'.repeat(16)+'</span><span class="voice-progress"></span></div><span class="voice-time">۰:۰۰</span></div>';
 const ext=(a.name||"file").split(".").pop().slice(0,5);
 return '<a class="msg-attachment file-card" href="'+a.data+'" download="'+escapeHTML(a.name||"file")+'"><i class="file-glyph">'+escapeHTML(ext.toUpperCase())+'</i><span><b>'+escapeHTML(a.name||"فایل")+'</b><small>برای ذخیره کلیک کن</small></span><em>↓</em></a>';
}
function wireAttachmentNodes(root){
 root.querySelectorAll(".msg-attachment.image img").forEach(img=>img.addEventListener("click",()=>{$("#lightboxImage").src=img.src;$("#lightbox").hidden=false}));
 root.querySelectorAll(".msg-attachment.voice-msg").forEach(node=>{
  const playBtn=node.querySelector(".voice-play"),audio=new Audio(node.dataset.src),progress=node.querySelector(".voice-progress"),label=node.querySelector(".voice-time");
  audio.preload="metadata";
  audio.addEventListener("loadedmetadata",()=>{if(isFinite(audio.duration))label.textContent=fmtDuration(Math.round(audio.duration))});
  audio.addEventListener("timeupdate",()=>{if(audio.duration)progress.style.width=Math.min(100,audio.currentTime/audio.duration*100)+"%"});
  audio.addEventListener("ended",()=>{node.classList.remove("playing");playBtn.textContent="▶";progress.style.width="0%"});
  playBtn.addEventListener("click",()=>{
   $$(".voice-msg.playing").forEach(other=>{if(other!==node){other.classList.remove("playing");const a=other.querySelector(".voice-play");if(a)a.textContent="▶"}});
   if(audio.paused){audio.play();node.classList.add("playing");playBtn.textContent="❚❚"}else{audio.pause();node.classList.remove("playing");playBtn.textContent="▶"}
  });
 });
}
function reactionRow(m){
 const chips=(m.reactions||[]).map(r=>'<button type="button" class="reaction-chip'+(r.mine?" mine":"")+'" data-react-emoji="'+escapeHTML(r.emoji)+'">'+escapeHTML(r.emoji)+'<b>'+faNum(r.count)+"</b></button>").join("");
 return '<div class="message-reactions" data-message-id="'+m.id+'">'+chips+'<button type="button" class="reaction-add" data-add-reaction="'+m.id+'" aria-label="افزودن ری‌اکشن">☺＋</button></div>';
}
function drawMessages(items,opts={}){
 state.currentMessages=items||[];
 const feed=$("#feed");const preserve=opts.preserveScroll?$("#chat").scrollTop:null;
 feed.innerHTML="";
 if(!items.length){feed.innerHTML='<div class="message-empty">اولین پیام این گفتگو را تو شروع کن.</div>';return}
 let lastDay=null,prev=null;
 items.forEach((m,index)=>{
  const day=new Date(m.created_at).toDateString();
  if(day!==lastDay){lastDay=day;const sep=document.createElement("div");sep.className="date-sep";sep.innerHTML="<span>"+dayLabel(m.created_at)+"</span>";feed.append(sep)}
  const grouped=prev&&prev.sender.id===m.sender.id&&m.is_mine===prev.is_mine&&!m.reply_to&&(new Date(m.created_at)-new Date(prev.created_at))<300000;
  const row=document.createElement("article");row.className="message"+(m.is_mine?" own":"")+(grouped?" grouped":"");row.dataset.messageId=m.id;row.style.animationDelay=Math.min(index*18,280)+"ms";
  const gutter=document.createElement("div");gutter.className="message-gutter";
  const avatar=document.createElement("button");avatar.type="button";avatar.className="message-avatar profile-trigger";avatar.title="مشاهده پروفایل";
  avatar.innerHTML=m.sender.avatar_data?'<img src="'+m.sender.avatar_data+'" alt="">':escapeHTML((m.sender.display_name||m.sender.username||"?").slice(0,1).toUpperCase());
  avatar.addEventListener("click",()=>openUserProfile(m.sender.id));
  gutter.append(avatar);
  const contentCol=document.createElement("div");contentCol.className="message-content";
  if(m.reply_to){
   const quote=document.createElement("button");quote.type="button";quote.className="message-reply-quote";
   quote.innerHTML='<span class="reply-arrow">↩</span><span class="reply-body"><b>'+escapeHTML(m.reply_to.author)+'</b><small>'+escapeHTML(m.reply_to.content||"پیوست")+'</small></span>';
   quote.addEventListener("click",()=>{const target=state.currentMessages.find(x=>x.id===m.reply_to.id);if(target){const el=feed.querySelector('[data-message-id="'+target.id+'"]');if(el){el.scrollIntoView({behavior:"smooth",block:"center"});el.classList.add("flash");setTimeout(()=>el.classList.remove("flash"),1200)}}});
   contentCol.append(quote);
  }
  const bubble=document.createElement("div");bubble.className="message-bubble";
  const meta=document.createElement("div");meta.className="message-meta";
  const name=document.createElement("button");name.className="message-author profile-trigger";name.type="button";
  name.textContent=m.is_mine?"تو":(m.sender.display_name||m.sender.username);
  name.addEventListener("click",()=>openUserProfile(m.sender.id));
  const member=authorMeta(m);
  if(member&&member.role_color&&!m.is_mine){name.style.color=member.role_color}
  const stamp=document.createElement("time");stamp.textContent=time(m.created_at);
  meta.append(name,stamp);
  if(m.edited_at){const edited=document.createElement("span");edited.className="message-edited";edited.textContent="ویرایش شده";edited.title="این پیام ویرایش شده است";meta.append(edited)}
  if(member&&member.role_name&&!m.is_mine){const chip=document.createElement("i");chip.className="message-role-chip";chip.textContent=member.role_name;chip.style.color=member.role_color;meta.append(chip)}
  bubble.append(meta);
  if(m.content){const text=document.createElement("p");text.textContent=m.content;bubble.append(text)}
  bubble.insertAdjacentHTML("beforeend",attachmentHTML(m));
  const actions=document.createElement("div");actions.className="message-hover-actions";
  const reactBtn=document.createElement("button");reactBtn.type="button";reactBtn.textContent="☺＋";reactBtn.title="افزودن ری‌اکشن";reactBtn.addEventListener("click",e=>{e.stopPropagation();openReactionPicker(m,e.currentTarget)});
  const replyBtn=document.createElement("button");replyBtn.type="button";replyBtn.textContent="↩";replyBtn.title="پاسخ به پیام";replyBtn.addEventListener("click",()=>replyToMessage(m));
  actions.append(reactBtn,replyBtn);
  if(m.is_mine){
   const editBtn=document.createElement("button");editBtn.type="button";editBtn.textContent="✎";editBtn.title="ویرایش پیام";editBtn.addEventListener("click",()=>startInlineEdit(m));
   const delBtn=document.createElement("button");delBtn.type="button";delBtn.textContent="✕";delBtn.title="حذف پیام";delBtn.addEventListener("click",()=>deleteMessage(m));
   actions.append(editBtn,delBtn);
  }
  bubble.append(actions);
  contentCol.append(bubble);
  const reactionsWrap=document.createElement("div");reactionsWrap.innerHTML=reactionRow(m);
  contentCol.append(reactionsWrap.firstElementChild);
  row.append(gutter,contentCol);
  row.addEventListener("contextmenu",e=>{e.preventDefault();showMessageMenu(m,e.clientX,e.clientY)});
  row.addEventListener("touchstart",e=>{const t=e.touches[0];state.longPressTimer=setTimeout(()=>showMessageMenu(m,t.clientX,t.clientY),550)},{passive:true});
  ["touchend","touchcancel","touchmove"].forEach(type=>row.addEventListener(type,()=>clearTimeout(state.longPressTimer),{passive:true}));
  feed.append(row);prev=m;
 });
 wireAttachmentNodes(feed);
 $("#chat").scrollTop=preserve??$("#chat").scrollHeight;
}
function showMessageMenu(message,x,y){state.selectedMessage={...message,channel:state.channel,conversation:state.conversation};const menu=$("#messageMenu");menu.querySelectorAll('[data-message-action="edit"],[data-message-action="delete"]').forEach(btn=>btn.hidden=!message.is_mine);menu.hidden=false;menu.style.left=Math.max(8,Math.min(x,innerWidth-190))+"px";menu.style.top=Math.max(8,Math.min(y,innerHeight-200))+"px"}
document.addEventListener("click",e=>{if(!e.target.closest("#messageMenu"))$("#messageMenu").hidden=true});
$("#messageMenu").addEventListener("click",async e=>{
 const action=e.target.closest("[data-message-action]")?.dataset.messageAction;const m=state.selectedMessage;if(!action||!m)return;$("#messageMenu").hidden=true;
 if(action==="reply"){state.selectedMessage=null;replyToMessage(m)}
 else if(action==="react"){openReactionPicker(m,{getBoundingClientRect:()=>({left:innerWidth/2-140,top:140,bottom:180,width:280})})}
 else if(action==="edit"){startInlineEdit(m)}
 else if(action==="copy"){try{await navigator.clipboard.writeText(m.content);toast("متن پیام کپی شد.","success")}catch(err){toast("کپی انجام نشد.","error")}}
 else if(action==="delete"){deleteMessage(m)}
});
/* ری‌اکشن‌ها */
function messageApiBase(){return state.channel?"/api/channels/"+state.channel:"/api/conversations/"+state.conversation}
async function toggleReaction(m,emoji){
 try{
  const d=await api(messageApiBase()+"/messages/"+m.id+"/react/",{method:"POST",body:JSON.stringify({emoji})});
  const item=state.currentMessages.find(x=>x.id===m.id);
  if(item){item.reactions=d.reactions;const feed=$("#feed");const row=feed.querySelector('[data-message-id="'+item.id+'"] .message-reactions');if(row){row.outerHTML=reactionRow(item);wireNothing()}}
  if(!$("#reactionPicker").hidden)$("#reactionPicker").hidden=true;
 }catch(error){toast(messageFor(error),"error")}
}
function wireNothing(){}
function openReactionPicker(m,anchor){
 const picker=$("#reactionPicker");state.reactionTarget=m;
 picker.innerHTML=QUICK_REACTIONS.map(e=>'<button type="button" data-pick-emoji="'+e+'">'+e+"</button>").join("");
 picker.hidden=false;
 const rect=anchor.getBoundingClientRect?anchor.getBoundingClientRect():{left:innerWidth/2,top:200};
 picker.style.left=Math.max(8,Math.min(rect.left,innerWidth-300))+"px";
 picker.style.top=Math.max(8,Math.min(rect.top-130,innerHeight-190))+"px";
}
$("#reactionPicker").addEventListener("click",e=>{
 const btn=e.target.closest("[data-pick-emoji]");if(!btn||!state.reactionTarget)return;
 toggleReaction(state.reactionTarget,btn.dataset.pickEmoji);
});
document.addEventListener("click",e=>{if(!e.target.closest("#reactionPicker")&&!e.target.closest("[data-add-reaction]")&&!e.target.closest(".message-hover-actions"))$("#reactionPicker").hidden=true});
document.addEventListener("click",e=>{
 const add=e.target.closest("[data-add-reaction]");
 if(add){const id=Number(add.dataset.addReaction);const m=state.currentMessages.find(x=>x.id===id);if(m)openReactionPicker(m,add);return}
 const chip=e.target.closest("[data-react-emoji]");
 if(chip){const id=Number(chip.closest(".message-reactions").dataset.messageId);const m=state.currentMessages.find(x=>x.id===id);if(m)toggleReaction(m,chip.dataset.reactEmoji)}
});
$("#lightbox").addEventListener("click",e=>{if(e.target===$("#lightbox")||e.target.id==="lightboxClose"){$("#lightbox").hidden=true;$("#lightboxImage").removeAttribute("src")}});
async function loadMessages(){if(!state.conversation)return;try{const d=await api("/api/conversations/"+state.conversation+"/messages/");drawMessages(d.messages)}catch(e){toast(messageFor(e),"error")}}
async function loadChannelMessages(){
 if(!state.channel)return;
 try{const d=await api("/api/channels/"+state.channel+"/messages/");drawMessages(d.messages);if(d.stage)updateStageRoom(d.stage)}catch(e){toast(messageFor(e),"error")}
}
/* ---------- اموجی‌پیکر کامپوزر ---------- */
function buildEmojiPicker(){
 const picker=$("#emojiPicker");
 picker.innerHTML=EMOJIS.map(e=>'<button type="button" class="emoji-cell" data-emoji="'+e+'">'+e+"</button>").join("");
}
$("#emojiButton").addEventListener("click",e=>{
 e.stopPropagation();
 const picker=$("#emojiPicker");
 picker.hidden=!picker.hidden;
 if(!picker.hidden){const rect=e.currentTarget.getBoundingClientRect();picker.style.left=Math.max(8,rect.left-220)+"px";picker.style.top=(rect.top-330)+"px"}
});
$("#emojiPicker").addEventListener("click",e=>{
 const cell=e.target.closest("[data-emoji]");if(!cell)return;
 const input=$("#message");const start=input.selectionStart??input.value.length;
 input.value=input.value.slice(0,start)+cell.dataset.emoji+input.value.slice(input.selectionEnd??start);
 input.focus();input.selectionStart=input.selectionEnd=start+cell.dataset.emoji.length;
});
document.addEventListener("click",e=>{if(!e.target.closest("#emojiPicker")&&!e.target.closest("#emojiButton"))$("#emojiPicker").hidden=true});
/* ---------- پیوست فایل / تصویر ---------- */
$("#attachButton").addEventListener("click",()=>$("#attachFile").click());
$("#attachFile").addEventListener("change",e=>{
 const file=e.target.files?.[0];if(!file)return;e.target.value="";
 const isImage=file.type.startsWith("image/"),isAudio=file.type.startsWith("audio/");
 const limit=isAudio?1000000:650000;
 if(file.size>limit){toast("حجم فایل باید کمتر از "+(isAudio?"۱":"۰٫۷")+" مگابایت باشد.","error");return}
 const reader=new FileReader();
 reader.onload=()=>{
  state.pendingAttachment={kind:isImage?"image":(isAudio?"audio":"file"),data:reader.result,name:file.name};
  updateComposerExtras();$("#message").focus();
  toast("پیوست آماده است؛ با Enter یا دکمهٔ ارسال بفرست.","success");
 };
 reader.readAsDataURL(file);
});
/* ---------- ضبط و ارسال ویس ---------- */
function stopRecorderTracks(){try{state.recorder?.stream?.getTracks?.().forEach(t=>t.stop())}catch(e){}}
$("#micButton").addEventListener("click",async()=>{
 if(state.recorder){stopRecording("send");return}
 if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==="undefined"){toast("ضبط صدا در این مرورگر پشتیبانی نمی‌شود.","error");return}
 try{
  const stream=await navigator.mediaDevices.getUserMedia({audio:true});
  const mime=MediaRecorder.isTypeSupported("audio/webm")?"audio/webm":(MediaRecorder.isTypeSupported("audio/ogg")?"audio/ogg":"");
  const recorder=new MediaRecorder(stream,mime?{mimeType:mime}:{});
  state.recorder={recorder,stream,chunks:[],seconds:0,mode:null};
  recorder.ondataavailable=e=>{if(e.data.size)state.recorder.chunks.push(e.data)};
  recorder.onstop=finishRecording;
  recorder.start();
  $("#recordingBar").hidden=false;$("#recTimer").textContent="۰:۰۰";
  state.recorder.timer=setInterval(()=>{state.recorder.seconds++;$("#recTimer").textContent=fmtDuration(state.recorder.seconds);if(state.recorder.seconds>=120)stopRecording("send")},1000);
  toast("ضبط شروع شد؛ تا ۲ دقیقه فرصت داری.","info");
 }catch(e){toast("دسترسی به میکروفون داده نشد.","error")}
});
function stopRecording(mode){if(!state.recorder)return;state.recorder.mode=mode;clearInterval(state.recorder.timer);try{state.recorder.recorder.stop()}catch(e){finishRecording()}}
$("#recCancel").addEventListener("click",()=>stopRecording("cancel"));
$("#recSend").addEventListener("click",()=>stopRecording("send"));
function finishRecording(){
 const rec=state.recorder;if(!rec)return;
 clearInterval(rec.timer);stopRecorderTracks();
 $("#recordingBar").hidden=true;
 const mode=rec.mode,chunks=rec.chunks,seconds=rec.seconds;
 state.recorder=null;
 if(mode==="cancel")return;
 if(!chunks.length||seconds<1){toast("ویس خیلی کوتاه بود؛ دوباره ضبط کن.","error");return}
 const blob=new Blob(chunks,{type:chunks[0].type||"audio/webm"});
 const reader=new FileReader();
 reader.onload=()=>{
  if(reader.result.length>1000000){toast("ویس خیلی بلند بود؛ کوتاه‌تر ضبط کن.","error");return}
  const ext=(blob.type.includes("ogg"))?"ogg":"webm";
  state.pendingAttachment={kind:"audio",data:reader.result,name:"voice-message."+ext};
  updateComposerExtras();
  toast("ویس آماده است؛ دکمهٔ ارسال را بزن.","success");
 };
 reader.readAsDataURL(blob);
}
/* ---------- ارسال پیام ---------- */
$("#message").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();$("#form").requestSubmit()}});
$("#form").addEventListener("submit",async e=>{
 e.preventDefault();const input=$("#message"),content=input.value.trim();
 if(!state.conversation&&!state.channel)return;
 if(!content&&!state.pendingAttachment)return;
 const submit=$("#form button[type=submit]");submit.disabled=true;
 try{
  if(state.editingMessage){const m=state.editingMessage,url=m.channel?"/api/channels/"+m.channel+"/messages/"+m.id+"/":"/api/conversations/"+m.conversation+"/messages/"+m.id+"/";
   await api(url,{method:"PATCH",body:JSON.stringify({content})});clearInlineEdit();toast("پیام ویرایش شد.","success")}
  else{
   const payload={content};
   if(state.replyTo)payload.reply_to=state.replyTo.id;
   if(state.pendingAttachment)payload.attachment=state.pendingAttachment;
   if(state.channel)await api("/api/channels/"+state.channel+"/send/",{method:"POST",body:JSON.stringify(payload)});
   else await api("/api/conversations/"+state.conversation+"/send/",{method:"POST",body:JSON.stringify(payload)});
   resetReply();resetAttachment();
  }
  input.value="";
  if(state.channel)await loadChannelMessages();else await loadMessages();
  if(!state.channel)await loadConversations();
 }catch(error){toast(messageFor(error),"error")}finally{submit.disabled=false;input.focus()}
});
/* ---------- سرورها ---------- */
async function loadServers(){try{const d=await api("/api/servers/");state.servers=d.servers||[];renderServerRail(state.servers)}catch(e){toast("دریافت سرورها انجام نشد.","error")}}
let presenceTimer=null;
async function sendPresenceHeartbeat(){try{await api("/api/presence/",{method:"POST",body:"{}"});if(state.activeServer){const data=await api("/api/servers/");const current=(data.servers||[]).find(s=>Number(s.id)===Number(state.activeServer));if(current){state.activeServerData=current;renderServerRail(data.servers)}}}catch(e){}}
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
function topicIcon(kind){return TOPIC_ICONS[kind]||TOPIC_ICONS.text}
function iAmServerAdmin(server){
 if(!server)return false;if(server.is_owner)return true;
 const me=state.me;if(!me)return false;
 return (server.members||[]).some(mm=>mm.id===me.id&&mm.is_admin);
}
function channelButton(channel,server){
 const button=document.createElement("button");button.type="button";button.className="channel-link kind-"+(channel.kind||"text");button.dataset.channelId=channel.id;
 const hash=document.createElement("span");hash.className="topic-icon";hash.innerHTML=topicIcon(channel.kind);
 const label=document.createElement("b");label.textContent=channel.name;button.append(hash,label);
 if(channel.topic){const topic=document.createElement("small");topic.textContent=channel.topic;button.append(topic)}
 button.addEventListener("click",()=>openChannel(channel,server));
 const openMenu=e=>{e.preventDefault();state.contextTopic=channel;showContextMenu($("#topicMenu"),e.clientX,e.clientY)};
 button.addEventListener("contextmenu",openMenu);
 button.addEventListener("touchstart",e=>{const t=e.touches[0];state.longPressTimer=setTimeout(()=>{state.contextTopic=channel;showContextMenu($("#topicMenu"),t.clientX,t.clientY)},550)},{passive:true});
 ["touchend","touchcancel","touchmove"].forEach(type=>button.addEventListener(type,()=>clearTimeout(state.longPressTimer),{passive:true}));
 return button;
}
function showContextMenu(menu,x,y){menu.hidden=false;menu.style.left=Math.max(8,Math.min(x,innerWidth-230))+"px";menu.style.top=Math.max(8,Math.min(y,innerHeight-190))+"px"}
function renderChannelList(server){
 const list=$("#channelList");list.innerHTML="";
 const groups=(server.groups||[]).slice().sort((a,b)=>a.position-b.position||a.id-b.id);
 const ungrouped=(server.channels||[]).filter(c=>!c.group_id).sort((a,b)=>a.position-b.position||a.id-b.id);
 ungrouped.forEach(channel=>list.append(channelButton(channel,server)));
 groups.forEach(group=>{
  const inGroup=(server.channels||[]).filter(c=>Number(c.group_id)===Number(group.id)).sort((a,b)=>a.position-b.position||a.id-b.id);
  const section=document.createElement("section");section.className="channel-section";
  const collapsed=state.collapsedSections[sectionKey(group.id)];
  if(collapsed)section.classList.add("collapsed");
  const head=document.createElement("button");head.type="button";head.className="channel-section-head";
  head.innerHTML='<span class="chev">▾</span><b>'+escapeHTML(group.name)+'</b>'+(iAmServerAdmin(server)?'<em class="section-add" title="ساخت تاپیک در این بخش">＋</em>':"");
  head.addEventListener("click",e=>{
   if(e.target.closest(".section-add")){e.stopPropagation();state.modal={mode:"topic",topicKind:"text",topicGroup:group.id};openTopicModal();return}
   section.classList.toggle("collapsed");state.collapsedSections[sectionKey(group.id)]=section.classList.contains("collapsed");localStorage.setItem("fuseSections",JSON.stringify(state.collapsedSections));
  });
  const openGroupMenu=e=>{e.preventDefault();state.contextGroup=group;showContextMenu($("#groupMenu"),e.clientX,e.clientY)};
  head.addEventListener("contextmenu",openGroupMenu);
  head.addEventListener("touchstart",e=>{const t=e.touches[0];state.longPressTimer=setTimeout(()=>{state.contextGroup=group;showContextMenu($("#groupMenu"),t.clientX,t.clientY)},550)},{passive:true});
  ["touchend","touchcancel","touchmove"].forEach(type=>head.addEventListener(type,()=>clearTimeout(state.longPressTimer),{passive:true}));
  const body=document.createElement("div");body.className="channel-section-body";
  inGroup.forEach(channel=>body.append(channelButton(channel,server)));
  if(!inGroup.length){const empty=document.createElement("p");empty.className="channel-empty";empty.textContent="این بخش هنوز تاپیکی ندارد.";body.append(empty)}
  section.append(head,body);list.append(section);
 });
 try{const saved=JSON.parse(localStorage.getItem("fuseSections")||"{}");state.collapsedSections=saved||{};$$(".channel-section").forEach(sec=>{const b=sec.querySelector(".channel-section-head b");const g=(server.groups||[]).find(x=>x.name===b?.textContent);if(g&&state.collapsedSections[sectionKey(g.id)])sec.classList.add("collapsed")})}catch(e){}
}
async function selectServer(id){
 const navigation=++state.navigationToken;
 try{
  const data=await api("/api/servers/");
  if(navigation!==state.navigationToken)return;
  const server=data.servers.find(item=>Number(item.id)===Number(id));
  if(!server){toast("این سرور دیگر در دسترس نیست.","error");await loadServers();return}
  state.activeServer=server.id;state.activeServerData=server;state.conversation=null;state.channel=null;state.activeChannel=null;clearInlineEdit();resetReply();resetAttachment();startPresence();renderServerInfo(server);
  renderServerRail(data.servers);$(".app-shell").classList.add("server-mode");$("#serverSidebar").hidden=false;$("#chat").classList.add("server-selected");
  $("#serverSidebarTitle").textContent=server.name;$("#serverWelcomeTitle").textContent="به "+server.name+" خوش آمدی";$("#serverWelcome").hidden=false;
  renderChannelList(server);
  $("#emptyChat").hidden=true;$("#feed").innerHTML="";$("#composerWrap").hidden=true;$("#stageRoom").hidden=true;
  $("#newChat").hidden=true;$("#newChannel").hidden=false;$("#joinServer").hidden=true;
  $("#conversationHeadingTitle").textContent=server.name;$("#conversationHeadingSubtitle").textContent="تاپیک‌ها در ستون کناری قرار دارند.";
  $("#context").textContent=server.name;$("#contextType").textContent="/ تاپیک‌های سرور";setView("server");
  const general=server.channels.find(channel=>channel.kind==="text")||server.channels[0];
  if(general)openChannel(general,server);
 }catch(error){if(navigation===state.navigationToken)toast(messageFor(error),"error")}
}
function refreshServerCache(){return loadServers().then(()=>{const fresh=(state.servers||[]).find(s=>Number(s.id)===Number(state.activeServer));if(fresh){state.activeServerData=fresh;renderServerInfo(fresh);renderChannelList(fresh);$("#ssServerName").textContent=fresh.name;return fresh}return null})}
function openChannel(channel,server){
 state.navigationToken++;clearInlineEdit();resetReply();resetAttachment();
 state.channel=channel.id;state.activeChannel=channel;state.conversation=null;state.currentMessages=[];
 $(".app-shell").classList.add("server-mode");$("#serverSidebar").hidden=false;$("#chat").classList.add("server-selected");
 $("#serverWelcome").hidden=true;$("#emptyChat").hidden=true;$("#composerWrap").hidden=false;
 $$("#channelList .channel-link").forEach(button=>button.classList.toggle("active",Number(button.dataset.channelId)===Number(channel.id)));
 const title=server.name+" / "+channel.name;
 $("#sideTitle").textContent=server.name;$("#context").textContent=title;$("#contextType").textContent=channel.kind==="news"?"/ تاپیک خبر":(channel.kind==="stage"?"/ تاپیک استیج — گفتگو و تماس زنده":"/ تاپیک متنی");
 const canPost=(channel.kind||"text")==="text"||iAmServerAdmin(server);
 $("#message").disabled=!canPost;const submit=$("#form button[type=submit]");if(submit)submit.disabled=!canPost;
 $$(".composer-tool").forEach(btn=>btn.disabled=!canPost);
 $("#message").placeholder=channel.kind==="news"?"یک خبر بنویس…":(channel.kind==="stage"?"پیامت را روی صحنه بنویس…":"پیامت رو بنویس…");
 $("#composeHint").textContent=!canPost?(channel.kind==="news"?"در تاپیک خبر فقط مدیرها می‌توانند بنویسند.":"روی استیج فقط مدیرها صحبت می‌کنند؛ تو تماشاچی هستی و می‌توانی دست بلند کنی."):"Enter برای ارسال · Shift + Enter برای خط جدید";
 $("#composerWrap").classList.toggle("restricted",!canPost);
 const feedEl=$("#feed");feedEl.classList.toggle("news-feed",channel.kind==="news");feedEl.classList.toggle("stage-feed",channel.kind==="stage");
 $("#stageRoom").hidden=channel.kind!=="stage";
 if(channel.kind==="stage")renderStageSkeleton();
 setView("server");loadChannelMessages();
}
/* ---------- اتاق استیج (گفتگو و تماس زنده) ---------- */
function renderStageSkeleton(){
 const room=$("#stageRoom");
 room.innerHTML='<div class="stage-head"><span class="stage-live"><i></i> LIVE</span><div><b>استیج زنده</b><small>مدیرها روی صحنه صحبت می‌کنند؛ تماشاچی‌ها می‌توانند دست بلند کنند تا به صحنه دعوت شوند.</small></div></div><div class="stage-speakers" id="stageSpeakers"><div class="stage-placeholder">صحنه خالی است؛ منتظر مدیرها…</div></div><div class="stage-hands" id="stageHands"></div><div class="stage-controls" id="stageControls"></div>';
}
function updateStageRoom(stage){
 const room=$("#stageRoom");if(!room)return;
 if(!stage){room.hidden=true;return}
 room.hidden=false;
 const speakers=stage.speakers||[],hands=stage.hands||[];
 const speakersEl=$("#stageSpeakers");
 speakersEl.innerHTML=speakers.length?"":"<div class='stage-placeholder'>صحنه خالی است؛ منتظر مدیرها…</div>";
 speakers.forEach((sp,i)=>{
  const card=document.createElement("div");card.className="stage-speaker"+(sp.id===state.me?.id?" me":"");card.style.animationDelay=(i*60)+"ms";
  card.innerHTML='<span class="speaker-orb">'+(sp.avatar_data?'<img src="'+sp.avatar_data+'" alt="">':escapeHTML((sp.display_name||sp.username||"?").slice(0,1).toUpperCase()))+'</span><span class="speaker-live-bars"><i></i><i></i><i></i><i></i><i></i></span><b>'+escapeHTML(sp.display_name||sp.username)+'</b><small>روی صحنه</small>'+(sp.id!==state.me?.id&&iAmServerAdmin(state.activeServerData)?'<button type="button" class="stage-kick" data-stage-remove="'+sp.id+'" title="پایین آوردن از صحنه">✕</button>':"");
  speakersEl.append(card);
 });
 const handsEl=$("#stageHands");
 handsEl.innerHTML=hands.length?'<div class="hands-title">✋ دست‌های بلندشده</div>':"";
 hands.forEach(hp=>{
  const chip=document.createElement("span");chip.className="hand-chip";
  chip.innerHTML=(hp.avatar_data?'<img src="'+hp.avatar_data+'" alt="">':"")+'<b>'+escapeHTML(hp.display_name||hp.username)+'</b>'+(iAmServerAdmin(state.activeServerData)?'<button type="button" class="hand-invite" data-stage-invite="'+hp.id+'">دعوت به صحنه ←</button>':"");
  handsEl.append(chip);
 });
 const controls=$("#stageControls");controls.innerHTML="";
 const joinLeave=document.createElement("button");joinLeave.type="button";joinLeave.className="primary-button stage-cta";
 if(stage.am_on_stage){joinLeave.textContent="ترک صحنه";joinLeave.classList.add("leave");joinLeave.addEventListener("click",()=>stageAction("leave"))}
 else if(stage.can_join){joinLeave.textContent="رفتن روی صحنه 🎙";joinLeave.addEventListener("click",()=>stageAction("join"))}
 else{
  joinLeave.textContent=stage.my_hand?"پایین آوردن دست ✋":"بلند کردن دست ✋";joinLeave.classList.remove("primary-button");joinLeave.classList.add("secondary-button");
  joinLeave.addEventListener("click",()=>stageAction(stage.my_hand?"hand_down":"hand_up"));
 }
 controls.append(joinLeave);
}
async function stageAction(action,userId){
 try{
  await api("/api/channels/"+state.channel+"/stage/",{method:"POST",body:JSON.stringify(userId?{action,user_id:userId}:{action})});
  await loadChannelMessages();
 }catch(error){toast(messageFor(error),"error")}
}
document.addEventListener("click",e=>{
 const invite=e.target.closest("[data-stage-invite]");
 if(invite){stageAction("invite_speaker",Number(invite.dataset.stageInvite));return}
 const kick=e.target.closest("[data-stage-remove]");
 if(kick){stageAction("remove_speaker",Number(kick.dataset.stageRemove))}
});
function renderServerInfo(server){
 const image=$("#serverProfileImage"),fallback=$("#serverProfileFallback");
 if(server.image_data){image.src=server.image_data;image.hidden=false;fallback.hidden=true}else{image.hidden=true;fallback.hidden=false;fallback.textContent=(server.name||"S").slice(0,1).toUpperCase()}
 $("#serverProfileName").textContent=server.name||"سرور";$("#serverProfileDescription").textContent=server.description||"این سرور هنوز توضیحی ندارد.";
 $("#serverProfileCount").textContent=faNum(server.member_count)+" عضو";$("#serverOnlineCount").textContent=faNum(server.online_count)+" آنلاین";
 $("#serverOwnerSettings").hidden=!server.is_owner;
 $("#serverOwnerSettings").onclick=()=>openServerSettings();
}
/* ---------- ساخت / ویرایش تاپیک ---------- */
function openTopicModal(){
 const server=state.activeServerData;if(!server)return;
 const isEdit=state.modal?.mode==="topic-edit";
 const channel=state.contextTopic;
 const kind=isEdit?(channel.kind||"text"):(state.modal?.topicKind||"text");
 const groupOptions=[{value:"",label:"بدون بخش"}].concat((server.groups||[]).map(g=>({value:g.id,label:g.name})));
 showModal({
  title:isEdit?"ویرایش تاپیک":"ساخت تاپیک جدید",
  description:isEdit?"نام، توضیح، نوع و بخش این تاپیک را تغییر بده.":"نوع تاپیک را انتخاب کن؛ هر تاپیک حال‌وهوای خودش را دارد. نام فارسی هم مجاز است.",
  submit:isEdit?"ذخیره تغییرات":"ساخت تاپیک",
  fields:[
   {name:"name",label:"نام تاپیک",required:true,max:80,value:isEdit?channel.name:"",placeholder:"مثلاً گپ عمومی یا اخبار بازی"},
   {name:"topic",label:"توضیح کوتاه",max:180,value:isEdit?(channel.topic||""):"",placeholder:"این تاپیک دربارهٔ چیه؟"},
   {name:"kind",label:"نوع تاپیک",type:"select",value:kind,options:[{value:"text",label:"متنی — گفتگوی آزاد"},{value:"news",label:"خبر — اعلان رسمی (فقط مدیر)"},{value:"stage",label:"استیج — گفتگو و تماس زنده (مدیر روی صحنه)"}]},
   {name:"group_id",label:"بخش",type:"select",value:isEdit?String(channel.group_id||""):String(state.modal?.topicGroup||""),options:groupOptions}]});
 const fields=$("#modalFields");
 fields.insertAdjacentHTML("afterbegin",'<div class="topic-type-cards">'+TOPIC_TYPES.map(t=>'<button type="button" class="topic-type-card'+(t.id===kind?" active":"")+'" data-kind="'+t.id+'"><i>'+topicIcon(t.id)+'</i><b>'+t.title+'</b><small>'+t.desc+'</small></button>').join("")+'</div>');
 fields.querySelectorAll(".topic-type-card").forEach(card=>card.addEventListener("click",()=>{
  fields.querySelectorAll(".topic-type-card").forEach(c=>c.classList.toggle("active",c===card));
  fields.querySelector('[name=kind]').value=card.dataset.kind;
 }));
}
function createTopic(){
 if(!state.activeServer){toast("ابتدا یک سرور انتخاب کن.","error");return}
 state.modal={mode:"topic",topicKind:"text"};
 openTopicModal();
}
function createGroupModal(afterName){
 state.modal={mode:"group-create",afterCreate:afterName||null};
 showModal({title:"ساخت بخش جدید",description:"چند تاپیک مرتبط را زیر یک بخش جمع کن (مثل Discord). نام فارسی مجاز است.",submit:"ساخت بخش",fields:[{name:"name",label:"نام بخش",required:true,max:60,placeholder:"مثلاً فضای عمومی"}]});
}
$("#newChannel").addEventListener("click",createTopic);$("#serverSidebarCreateChannel").addEventListener("click",createTopic);
/* ---------- منوی راست‌کلیک تاپیک ---------- */
document.addEventListener("click",e=>{if(!e.target.closest("#topicMenu")&&!e.target.closest("#groupMenu")){$("#topicMenu").hidden=true;$("#groupMenu").hidden=true}});
$("#topicMenu").addEventListener("click",async e=>{
 const action=e.target.closest("[data-topic-action]")?.dataset.topicAction;
 const channel=state.contextTopic;const server=state.activeServerData;
 if(!action||!channel||!server)return;
 $("#topicMenu").hidden=true;
 if(!iAmServerAdmin(server)){toast("تنظیمات تاپیک فقط برای مدیرها فعال است.","error");return}
 if(action==="edit"){state.modal={mode:"topic-edit"};openTopicModal()}
 else if(action==="section"){
  state.modal={mode:"topic-section",topicId:channel.id};
  const options=[{value:"",label:"بدون بخش"}].concat((server.groups||[]).map(g=>({value:g.id,label:g.name})));
  showModal({title:"جابجایی تاپیک به بخش",description:"این تاپیک کدام بخش قرار بگیرد؟",submit:"جابجا کن",fields:[{name:"group_id",label:"بخش",type:"select",value:String(channel.group_id||""),options}]});
 }
 else if(action==="new-section"){
  state.modal={mode:"group-create",afterCreate:{assignTopic:channel.id}};
  showModal({title:"ساخت بخش جدید برای این تاپیک",description:"نام بخش را بنویس؛ تاپیک به‌طور خودکار داخلش قرار می‌گیرد.",submit:"بساز و جابجا کن",fields:[{name:"name",label:"نام بخش",required:true,max:60,placeholder:"مثلاً اخبار رسمی"}]});
 }
 else if(action==="delete"){
  state.modal={mode:"topic-delete",topicId:channel.id,topicName:channel.name};
  showModal({title:"حذف تاپیک",description:"تاپیک «"+channel.name+"» و همهٔ پیام‌هایش برای همیشه حذف می‌شود. مطمئنی؟",submit:"حذف کن",fields:[]});
 }
});
$("#groupMenu").addEventListener("click",async e=>{
 const action=e.target.closest("[data-group-action]")?.dataset.groupAction;
 const group=state.contextGroup;if(!action||!group)return;
 $("#groupMenu").hidden=true;
 if(action==="rename"){state.modal={mode:"group-rename",groupId:group.id};showModal({title:"تغییر نام بخش",description:"نام تازهٔ بخش را بنویس.",submit:"ذخیره",fields:[{name:"name",label:"نام بخش",required:true,max:60,value:group.name}]})}
 else if(action==="add"){state.modal={mode:"topic",topicGroup:group.id};openTopicModal()}
 else if(action==="delete"){state.modal={mode:"group-delete",groupId:group.id,groupName:group.name};showModal({title:"حذف بخش",description:"بخش «"+group.name+"» حذف می‌شود؛ تاپیک‌هایش بدون بخش می‌مانند و حذف نمی‌شوند.",submit:"حذف بخش",fields:[]})}
});
/* ---------- پنجره تنظیمات سرور ---------- */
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
 '<div class="ss-general-grid"><button type="button" class="ss-icon-picker" id="ssIconPicker" aria-label="تصویر سرور">'+(state.ssImage?'<img src="'+state.ssImage+'" alt="">':'<span>'+escapeHTML((server.name||"S").slice(0,1).toUpperCase())+'</span><small>تصویر</small>')+'</button><input id="ssIconFile" type="file" accept="image/png,image/jpeg,image/webp" hidden>'+
 '<div class="ss-fields"><label class="field"><span>نام سرور</span><input id="ssName" maxlength="80" value="'+escapeHTML(server.name)+'"></label><label class="field"><span>معرفی سرور</span><textarea id="ssDescription" rows="3" maxlength="240" placeholder="سرورت را در یک جمله معرفی کن">'+escapeHTML(server.description||"")+'</textarea></label></div></div>'+
 '<div class="ss-panel-actions"><span id="ssGeneralState" class="save-state"></span><button class="primary-button" id="ssSaveGeneral" type="button">ذخیره تغییرات</button></div>';
 $("#ssIconPicker").addEventListener("click",()=>$("#ssIconFile").click());
 $("#ssIconFile").addEventListener("change",e=>{const file=e.target.files?.[0];if(file)openCropper(file,1,data=>{state.ssImage=data;const picker=$("#ssIconPicker");picker.querySelector("img")?.remove();picker.querySelector("small")?.remove();picker.insertAdjacentHTML("afterbegin",'<img src="'+data+'" alt="">')});e.target.value=""});
 $("#ssSaveGeneral").addEventListener("click",async()=>{
  const button=$("#ssSaveGeneral"),st=$("#ssGeneralState");button.disabled=true;st.textContent="در حال ذخیره…";
  try{const name=$("#ssName").value.trim(),description=$("#ssDescription").value.trim();
   if(name.length<2){st.textContent="نام سرور باید حداقل ۲ نویسه باشد.";st.classList.add("dirty");return}
   await api("/api/servers/"+state.activeServer+"/",{method:"PATCH",body:JSON.stringify({name,description,image_data:state.ssImage||""})});
   st.textContent="با موفقیت ذخیره شد";st.classList.remove("dirty");toast("تنظیمات سرور ذخیره شد.","success");
   const fresh=await refreshServerCache();if(fresh)$("#ssServerName").textContent=fresh.name;
  }catch(error){st.textContent=messageFor(error);st.classList.add("dirty")}finally{button.disabled=false}
 });
}
function renderSSInvite(server){
 const panel=$('[data-ss-panel="invite"]');
 const link=location.origin+"/app/?invite="+server.invite_code;
 panel.innerHTML='<header class="ss-panel-head"><div><b>لینک دعوت اختصاصی سرور</b><small>هر سرور لینک دعوت مخصوص خودش را دارد؛ با آن اعضای تازه را دعوت کن.</small></div><span class="ss-pill">INVITE</span></header>'+
 '<div class="ss-invite-box"><code id="ssInviteLink" title="'+escapeHTML(link)+'">'+escapeHTML(link)+'</code><button class="primary-button" id="ssCopyInvite" type="button">کپی لینک</button></div>'+
 '<div class="ss-invite-raw"><small>کد کوتاه:</small><code id="ssInviteCode">'+escapeHTML(server.invite_code)+'</code></div>'+
 '<div class="ss-invite-actions"><button class="secondary-button" id="ssRegenInvite" type="button">↻ ساخت لینک جدید</button><span class="save-state" id="ssInviteState"></span></div>'+
 '<div class="ss-hint-list"><div><i>✦</i><span>با ساخت لینک جدید، لینک قبلی از کار می‌افتد و کسی که آن را داشته باشد نمی‌تواند بپیوندد.</span></div><div><i>◈</i><span>هر کس با این لینک وارد شود مستقیم عضو سرور می‌شود.</span></div></div>';
 $("#ssCopyInvite").addEventListener("click",async()=>{
  try{await navigator.clipboard.writeText(link);toast("لینک دعوت کپی شد.","success")}
  catch(e){const input=document.createElement("input");input.value=link;document.body.append(input);input.select();document.execCommand("copy");input.remove();toast("لینک دعوت کپی شد.","success")}
 });
 $("#ssRegenInvite").addEventListener("click",async()=>{
  const st=$("#ssInviteState");st.textContent="در حال ساخت…";
  try{const d=await api("/api/servers/"+state.activeServer+"/invite/regenerate/",{method:"POST",body:"{}"});
   toast("لینک دعوت تازه ساخته شد.","success");renderSSInvite({...server,invite_code:d.invite_code});
   const fresh=await refreshServerCache();if(fresh)renderSSInvite(fresh);
  }catch(error){st.textContent=messageFor(error)}
 });
}
function renderSSRoles(server){
 const panel=$('[data-ss-panel="roles"]');
 const roles=server.roles||[];
 const canManage=server.is_owner;
 if(state.editingRoleId!=null&&!roles.some(r=>r.id===state.editingRoleId))state.editingRoleId=null;
 panel.innerHTML='<header class="ss-panel-head"><div><b>نقش‌ها و شخصی‌سازی</b><small>نقش بساز، رنگ و نامش را عوض کن، جابجا کن و اختیار مدیر بده.</small></div><span class="ss-pill">'+roles.length+" نقش</span></header>"+
 '<div class="ss-role-list" id="ssRoleList">'+(roles.length?roles.map(r=>{
   if(canManage&&state.editingRoleId===r.id){
    return '<div class="ss-role-row editing" data-role-id="'+r.id+'"><form class="ss-role-editor" data-role-edit="'+r.id+'">'+
    '<label class="field"><span>نام نقش</span><input name="name" maxlength="40" value="'+escapeHTML(r.name)+'"></label>'+
    '<div class="ss-color-row">'+ROLE_COLORS.map(c=>'<button type="button" class="ss-color-swatch'+(c===r.color?" active":"")+'" data-color-value="'+c+'" style="background:'+c+'"></button>').join("")+'</div>'+
    '<label class="ss-switch-row"><input type="checkbox" name="is_admin"'+(r.is_admin?" checked":"")+'><span><b>اختیارات مدیر</b><small>ساخت تاپیک، نوشتن در خبر و استیج</small></span></label>'+
    '<div class="ss-role-editor-actions"><button type="button" class="text-button" data-role-cancel>انصراف</button><button type="submit" class="primary-button">ذخیره نقش</button></div></form></div>';
   }
   return '<div class="ss-role-row" data-role-id="'+r.id+'"><i class="ss-role-dot" style="color:'+escapeHTML(r.color)+';background:'+escapeHTML(r.color)+'"></i><div class="ss-role-info"><b style="color:'+escapeHTML(r.color)+'">'+escapeHTML(r.name)+'</b><small>'+(r.is_admin?"اختیارات مدیر":"نقش معمولی")+'</small></div>'+
   (canManage?'<div class="ss-role-tools"><button type="button" class="ss-role-move" data-role-up="'+r.id+'" title="بالا">▲</button><button type="button" class="ss-role-move" data-role-down="'+r.id+'" title="پایین">▼</button><button type="button" class="ss-role-edit" data-role-edit-btn="'+r.id+'">ویرایش</button><button type="button" class="ss-role-delete" data-role-del="'+r.id+'" title="حذف نقش">✕</button></div>':"")+"</div>";
  }).join(""):'<div class="ss-empty">هنوز نقشی ساخته نشده؛ اولین نقش را بساز.</div>')+"</div>"+
 (canManage?'<div class="ss-role-create"><b>ساخت نقش تازه</b><div class="ss-role-form"><label class="field"><span>نام نقش</span><input id="ssRoleName" maxlength="40" placeholder="مثلاً بازی‌راهبر"></label><div class="ss-color-row" id="ssRoleColors">'+ROLE_COLORS.map(c=>'<button type="button" class="ss-color-swatch'+(c===state.ssRoleColor?" active":"")+'" data-color-value="'+c+'" style="background:'+c+'"></button>').join("")+'</div><label class="ss-switch-row"><input id="ssRoleAdmin" type="checkbox"><span><b>اختیارات مدیر</b><small>این نقش بتواند تاپیک بسازد و در خبر/استیج بنویسد</small></span></label><button class="primary-button" id="ssRoleCreate" type="button">＋ ساخت نقش</button></div></div>':"");
 if(canManage){
  const selectedColor=state.ssRoleColor;
  panel.querySelectorAll(".ss-color-swatch").forEach(sw=>sw.addEventListener("click",()=>{state.ssRoleColor=sw.dataset.colorValue;sw.closest(".ss-color-row").querySelectorAll(".ss-color-swatch").forEach(s=>s.classList.toggle("active",s===sw))}));
  $("#ssRoleCreate").addEventListener("click",async()=>{
   const name=$("#ssRoleName").value.trim();
   if(name.length<2){toast("نام نقش باید حداقل ۲ نویسه باشد.","error");return}
   try{await api("/api/servers/"+state.activeServer+"/roles/",{method:"POST",body:JSON.stringify({name,color:state.ssRoleColor,is_admin:$("#ssRoleAdmin").checked})});
    toast("نقش «"+name+"» ساخته شد.","success");await refreshServerCache();renderSSRoles(state.activeServerData);
   }catch(error){toast(messageFor(error),"error")}
  });
  panel.querySelectorAll("[data-role-edit-btn]").forEach(btn=>btn.addEventListener("click",()=>{state.editingRoleId=Number(btn.dataset.roleEditBtn);renderSSRoles(server)}));
  panel.querySelectorAll("[data-role-cancel]").forEach(btn=>btn.addEventListener("click",()=>{state.editingRoleId=null;renderSSRoles(server)}));
  panel.querySelectorAll("[data-role-del]").forEach(btn=>btn.addEventListener("click",async()=>{
   try{await api("/api/servers/"+state.activeServer+"/roles/"+btn.dataset.roleDel+"/",{method:"DELETE"});toast("نقش حذف شد.","success");state.editingRoleId=null;await refreshServerCache();renderSSRoles(state.activeServerData)}catch(error){toast(messageFor(error),"error")}
  }));
  panel.querySelectorAll("[data-role-up],[data-role-down]").forEach(btn=>btn.addEventListener("click",async()=>{
   const up=btn.dataset.roleUp!==undefined;
   const roleId=Number(up?btn.dataset.roleUp:btn.dataset.roleDown);
   const list=roles.slice().sort((a,b)=>b.position-a.position||b.id-a.id);
   const idx=list.findIndex(r=>r.id===roleId);
   const swapIdx=up?idx+1:idx-1;
   if(idx<0||swapIdx<0||swapIdx>=list.length)return;
   try{
    await api("/api/servers/"+state.activeServer+"/roles/"+roleId+"/",{method:"PATCH",body:JSON.stringify({position:list[swapIdx].position})});
    await api("/api/servers/"+state.activeServer+"/roles/"+list[swapIdx].id+"/",{method:"PATCH",body:JSON.stringify({position:list[idx].position})});
    await refreshServerCache();renderSSRoles(state.activeServerData);
   }catch(error){toast(messageFor(error),"error")}
  }));
  panel.querySelectorAll("form[data-role-edit]").forEach(form=>form.addEventListener("submit",async e=>{
   e.preventDefault();
   const roleId=form.dataset.roleEdit;
   const color=form.querySelector(".ss-color-swatch.active")?.dataset.colorValue||state.ssRoleColor;
   const name=form.querySelector("[name=name]").value.trim();
   if(name.length<2){toast("نام نقش باید حداقل ۲ نویسه باشد.","error");return}
   try{
    await api("/api/servers/"+state.activeServer+"/roles/"+roleId+"/",{method:"PATCH",body:JSON.stringify({name,color,is_admin:form.querySelector("[name=is_admin]").checked})});
    toast("نقش ذخیره شد.","success");state.editingRoleId=null;await refreshServerCache();renderSSRoles(state.activeServerData);
   }catch(error){toast(messageFor(error),"error")}
  }));
  panel.querySelectorAll("form[data-role-edit] .ss-color-swatch").forEach(sw=>sw.addEventListener("click",()=>{sw.closest(".ss-color-row").querySelectorAll(".ss-color-swatch").forEach(s=>s.classList.toggle("active",s===sw))}));
 }
}
function renderSSMembers(server){
 const panel=$('[data-ss-panel="members"]');
 const members=server.members||[],roles=server.roles||[];
 panel.innerHTML='<header class="ss-panel-head"><div><b>اعضا</b><small>'+faNum(server.member_count)+" نفر در سرور؛ نقش هر عضو را از این‌جا تنظیم کن.</small></div><span class=\"ss-pill\">MEMBERS</span></header>"+
 '<div class="ss-member-list">'+members.map(m=>{
  const avatar=m.avatar_data?'<img src="'+m.avatar_data+'" alt="">':escapeHTML((m.display_name||m.username||"?").slice(0,1).toUpperCase());
  const badge=m.role==="owner"?'<em class="ss-member-owner">سازنده</em>':"";
  const controls=server.is_owner&&m.role!=="owner"
   ?'<select class="ss-role-select" data-membership-id="'+m.membership_id+'"><option value="">بدون نقش</option>'+roles.map(r=>'<option value="'+r.id+'"'+(m.role_id===r.id?" selected":"")+'>'+escapeHTML(r.name)+'</option>').join("")+"</select>"
   :(m.role_name?'<em class="ss-role-tag" style="color:'+escapeHTML(m.role_color||"var(--muted)")+'">'+escapeHTML(m.role_name)+"</em>":'<em class="ss-role-tag muted">عضو</em>');
  return '<div class="ss-member-row'+(m.online?" online":"")+'"><i class="ss-member-avatar">'+avatar+'</i><div class="ss-member-info"><b>'+escapeHTML(m.display_name||m.username)+'</b><small>@'+escapeHTML(m.username)+"</small></div>"+badge+controls+"</div>";
 }).join("")+"</div>";
 if(server.is_owner){
  panel.querySelectorAll(".ss-role-select").forEach(select=>select.addEventListener("change",async()=>{
   try{await api("/api/servers/"+state.activeServer+"/members/"+select.dataset.membershipId+"/role/",{method:"PATCH",body:JSON.stringify({role_id:select.value?Number(select.value):null})});
    toast("نقش عضو به‌روزرسانی شد.","success");await refreshServerCache();renderSSMembers(state.activeServerData);
   }catch(error){toast(messageFor(error),"error")}
  }));
 }
}
/* ---------- ابزار برش تصویر ---------- */
function openCropper(file,aspect,onDone){if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>5000000){toast("تصویر باید PNG، JPG یا WebP و حداکثر ۵ مگابایت باشد.","error");return}const reader=new FileReader();reader.onload=()=>{const image=new Image();image.onload=()=>{state.crop={image,aspect,onDone,src:reader.result,drag:null};$("#cropPreview").src=reader.result;$("#cropPreviewFrame").style.aspectRatio=String(aspect);$("#cropPreviewFrame").classList.toggle("wide",aspect>1);$("#cropZoom").value=1;$("#cropX").value=0;$("#cropY").value=0;updateCropPreview();$("#cropBackdrop").hidden=false};image.onerror=()=>toast("خواندن تصویر ناموفق بود.","error");image.src=reader.result};reader.readAsDataURL(file)}
function updateCropPreview(){if(!state.crop)return;const z=Number($("#cropZoom").value),x=Number($("#cropX").value),y=Number($("#cropY").value);$("#cropPreview").style.objectPosition=(50+x/2)+"% "+(50-y/2)+"%";$("#cropPreview").style.transform="scale("+z+")"}
["#cropZoom","#cropX","#cropY"].forEach(sel=>$(sel).addEventListener("input",updateCropPreview));
const cropFrame=$("#cropPreviewFrame");
cropFrame.addEventListener("pointerdown",event=>{if(!state.crop)return;event.preventDefault();cropFrame.setPointerCapture(event.pointerId);state.crop.drag={pointerId:event.pointerId,startX:event.clientX,startY:event.clientY,baseX:Number($("#cropX").value),baseY:Number($("#cropY").value)};cropFrame.classList.add("dragging")});
cropFrame.addEventListener("pointermove",event=>{const drag=state.crop?.drag;if(!drag||drag.pointerId!==event.pointerId)return;const rect=cropFrame.getBoundingClientRect(),dx=(event.clientX-drag.startX)/rect.width*160,dy=(event.clientY-drag.startY)/rect.height*160;$("#cropX").value=Math.max(-100,Math.min(100,drag.baseX-dx));$("#cropY").value=Math.max(-100,Math.min(100,drag.baseY-dy));updateCropPreview()});
function stopCropDrag(event){if(state.crop?.drag?.pointerId===event.pointerId)state.crop.drag=null;cropFrame.classList.remove("dragging")}
cropFrame.addEventListener("pointerup",stopCropDrag);cropFrame.addEventListener("pointercancel",stopCropDrag);cropFrame.addEventListener("lostpointercapture",stopCropDrag);
function closeCropper(){$("#cropBackdrop").hidden=true;state.crop=null;$("#cropPreview").removeAttribute("src")}
$("#cropClose").addEventListener("click",closeCropper);$("#cropCancel").addEventListener("click",closeCropper);
$("#cropReset").addEventListener("click",()=>{$("#cropZoom").value=1;$("#cropX").value=0;$("#cropY").value=0;updateCropPreview()});
$("#cropApply").addEventListener("click",()=>{const c=state.crop;if(!c)return;const image=c.image,aspect=c.aspect,zoom=Number($("#cropZoom").value),baseW=image.width/image.height>aspect?image.height*aspect:image.width,baseH=baseW/aspect,sw=baseW/zoom,sh=baseH/zoom,cx=image.width/2+Number($("#cropX").value/100)*(image.width-sw)/2,cy=image.height/2+Number($("#cropY").value/100)*(image.height-sh)/2,sx=Math.max(0,Math.min(image.width-sw,cx-sw/2)),sy=Math.max(0,Math.min(image.height-sh,cy-sh/2)),canvas=document.createElement("canvas");canvas.width=aspect===1?512:1200;canvas.height=Math.round(canvas.width/aspect);const ctx=canvas.getContext("2d");ctx.drawImage(image,sx,sy,sw,sh,0,0,canvas.width,canvas.height);const data=canvas.toDataURL("image/webp",.82);c.onDone(data);closeCropper()});
function addServerImagePicker(){const wrap=document.createElement("div");wrap.className="server-image-picker";wrap.innerHTML='<button type="button" class="server-image-preview server-image-drop" id="serverImageChoice"><span id="serverImagePreviewText">برای انتخاب تصویر سرور کلیک کن</span><img id="serverImagePreviewImage" alt="" hidden></button><input id="serverImageFile" type="file" accept="image/png,image/jpeg,image/webp" hidden><small>اختیاری · تصویر پس از انتخاب قابل برش است.</small>';$("#modalFields").append(wrap);$("#serverImageChoice").addEventListener("click",()=>$("#serverImageFile").click());$("#serverImageFile").addEventListener("change",e=>{const file=e.target.files?.[0];if(file)openCropper(file,1,data=>{state.serverImageData=data;$("#serverImagePreviewImage").src=data;$("#serverImagePreviewImage").hidden=false;$("#serverImagePreviewText").hidden=true});e.target.value=""})}
function createServer(){state.serverImageData="";state.modal={mode:"server"};showModal({title:"ساخت سرور جدید",description:"نام و معرفی سرورت را وارد کن و در صورت تمایل تصویرش را انتخاب کن.",submit:"ساخت سرور",fields:[{name:"name",label:"نام سرور",required:true,max:80,placeholder:"مثلاً کاذب‌های شب‌بازار"},{name:"description",label:"معرفی کوتاه",max:240,placeholder:"این سرور دربارهٔ چیه؟"}]});addServerImagePicker()}
function joinServer(prefill){state.modal={mode:"join"};showModal({title:"پیوستن به سرور",description:"کد یا لینک دعوتی را که از مدیر سرور دریافت کرده‌ای وارد کن.",submit:"پیوستن",fields:[{name:"invite_code",label:"کد یا لینک دعوت",required:true,max:200,placeholder:"کد دعوت یا لینک کامل",value:prefill||""}]})}
$("#joinServer").addEventListener("click",()=>joinServer());$("#newChat").addEventListener("click",openNewConversation);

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
   closeModal();await loadServers();await selectServer(d.id);toast("سرور ساخته شد. لینک دعوت در تنظیمات سرور آماده است.","success");
  }else if(mode==="topic"){
   const kind=values.kind||"text";
   await api("/api/servers/"+state.activeServer+"/channels/create/",{method:"POST",body:JSON.stringify({name:values.name,topic:values.topic||"",kind,group_id:values.group_id?Number(values.group_id):null})});
   closeModal();await selectServer(state.activeServer);toast("تاپیک «"+values.name+"» ساخته شد.","success");
  }else if(mode==="topic-edit"){
   const channel=state.contextTopic;
   await api("/api/servers/"+state.activeServer+"/channels/"+channel.id+"/",{method:"PATCH",body:JSON.stringify({name:values.name,topic:values.topic||"",kind:values.kind,group_id:values.group_id?Number(values.group_id):null})});
   closeModal();await refreshServerCache();
   const fresh=(state.servers||[]).find(s=>Number(s.id)===Number(state.activeServer));
   const updated=fresh?.channels.find(c=>c.id===channel.id);
   if(updated)openChannel(updated,fresh);else if(fresh)openChannel(fresh.channels[0],fresh);
   toast("تاپیک به‌روزرسانی شد.","success");
  }else if(mode==="topic-section"){
   await api("/api/servers/"+state.activeServer+"/channels/"+state.modal.topicId+"/",{method:"PATCH",body:JSON.stringify({group_id:values.group_id?Number(values.group_id):null})});
   closeModal();await refreshServerCache();toast("تاپیک جابجا شد.","success");
  }else if(mode==="group-create"){
   const d=await api("/api/servers/"+state.activeServer+"/groups/",{method:"POST",body:JSON.stringify({name:values.name})});
   const after=state.modal?.afterCreate;
   closeModal();await refreshServerCache();
   if(after?.assignTopic){await api("/api/servers/"+state.activeServer+"/channels/"+after.assignTopic+"/",{method:"PATCH",body:JSON.stringify({group_id:d.group.id})});await refreshServerCache();toast("بخش ساخته شد و تاپیک جابجا شد.","success")}
   else toast("بخش «"+values.name+"» ساخته شد.","success");
  }else if(mode==="group-rename"){
   await api("/api/servers/"+state.activeServer+"/groups/"+state.modal.groupId+"/",{method:"PATCH",body:JSON.stringify({name:values.name})});
   closeModal();await refreshServerCache();toast("نام بخش به‌روزرسانی شد.","success");
  }else if(mode==="group-delete"){
   await api("/api/servers/"+state.activeServer+"/groups/"+state.modal.groupId+"/",{method:"DELETE"});
   closeModal();await refreshServerCache();toast("بخش حذف شد؛ تاپیک‌ها می‌مانند.","success");
  }else if(mode==="topic-delete"){
   await api("/api/servers/"+state.activeServer+"/channels/"+state.modal.topicId+"/",{method:"DELETE"});
   closeModal();state.channel=null;state.currentMessages=[];
   await refreshServerCache();
   const fresh=(state.servers||[]).find(s=>Number(s.id)===Number(state.activeServer));
   $("#feed").innerHTML="";$("#composerWrap").hidden=true;$("#stageRoom").hidden=true;
   const next=fresh?.channels[0];if(next)openChannel(next,fresh);
   toast("تاپیک حذف شد.","success");
  }else if(mode==="edit-message"){
   const m=state.selectedMessage;const url=m.channel?"/api/channels/"+m.channel+"/messages/"+m.id+"/":"/api/conversations/"+m.conversation+"/messages/"+m.id+"/";
   await api(url,{method:"PATCH",body:JSON.stringify({content:values.content})});closeModal();m.channel?await loadChannelMessages():await loadMessages();toast("پیام ویرایش شد.","success");
  }else if(mode==="join"){
   let code=String(values.invite_code||"").trim();
   const match=code.match(/invite=([A-Za-z0-9_-]+)/);if(match)code=match[1];
   const d=await api("/api/servers/join/",{method:"POST",body:JSON.stringify({invite_code:code})});
   closeModal();await loadServers();await selectServer(d.id);toast("با موفقیت به سرور پیوستی.","success");
  }
 }catch(error){showFormError(messageFor(error))}finally{button.disabled=false;button.textContent=state.modal?.mode==="topic"||state.modal?.mode==="topic-edit"?"ساخت تاپیک":(state.modal?.mode==="server"?"ساخت سرور":"ادامه")}
});
function showFormError(message){let el=$("#modalFormError");if(!el){el=document.createElement("p");el.id="modalFormError";el.className="modal-error";$("#modalForm").prepend(el)}el.textContent=message}

/* ---------- پروفایل ---------- */
function applyAvatar(data){const img=$("#profileAvatarPreview"),fallback=$("#profileAvatarFallback"),railImg=$("#railAvatarImage"),railFallback=$("#railAvatarFallback");if(data){img.src=data;img.hidden=false;fallback.hidden=true;railImg.src=data;railImg.hidden=false;railFallback.hidden=true}else{img.removeAttribute("src");img.hidden=true;fallback.hidden=false;railImg.removeAttribute("src");railImg.hidden=true;railFallback.hidden=false}renderSelfPreview()}
function applyBanner(data){const el=$("#profileBannerPreview");el.style.backgroundImage=data?'url("'+data+'")':"none";el.classList.toggle("has-image",!!data);const hint=el.querySelector("span");if(hint)hint.hidden=!!data;renderSelfPreview()}
function renderSelfPreview(){
 if(!$("#selfPreviewName"))return;
 const name=$("#displayName").value.trim()||$("#username").value.trim()||"کاربر FUSE",username=$("#username").value.trim()||"username",bio=$("#bio").value.trim(),status=$("#statusText").value.trim(),avatar=$("#profileAvatarPreview");
 $("#selfPreviewName").textContent=name;$("#selfPreviewUsername").textContent="@"+username;
 $("#selfPreviewBio").textContent=bio||"هنوز توضیحی برای این پروفایل ثبت نشده.";
 $("#selfPreviewStatus").textContent=status;$("#selfPreviewStatus").hidden=!status;
 $("#selfPreviewBanner").style.backgroundImage=$("#profileBannerPreview").style.backgroundImage||"none";
 $("#selfPreviewAvatar").innerHTML=avatar&&!avatar.hidden&&avatar.src?'<img src="'+avatar.src+'" alt="">':escapeHTML(name.slice(0,1).toUpperCase());
 const holder=$("#selfPreviewBadges");
 if(holder)holder.innerHTML=badgeStrip(state.profile?.badges||[]);
}
async function openUserProfile(userId){
 try{
  const d=await api("/api/users/"+userId+"/profile/"),p=d.profile,root=$("#userProfileContent");
  root.innerHTML='<div class="user-profile-banner" style="'+(p.banner_data?'background-image:url(&quot;'+p.banner_data+'&quot;)':"")+'"></div><div class="user-profile-main"><div class="user-profile-avatar'+(p.online?" online":"")+'">'+(p.avatar_data?'<img src="'+p.avatar_data+'" alt="">':escapeHTML((p.display_name||p.username||"?").slice(0,1).toUpperCase()))+'<i class="presence-dot'+(p.online?"":" off")+'"></i></div><div class="user-profile-name"><h2>'+escapeHTML(p.display_name||p.username)+'</h2><span>@'+escapeHTML(p.username)+"</span></div>"+badgeStrip(p.badges)+'<div class="user-profile-bio">'+escapeHTML(p.bio||"هنوز توضیحی برای این پروفایل ثبت نشده.")+"</div>"+(p.status_text?'<div class="user-profile-status">'+escapeHTML(p.status_text)+"</div>":"")+"</div>";
  $("#userProfileModal").hidden=false;
 }catch(e){toast(messageFor(e),"error")}
}
$("#closeUserProfile").addEventListener("click",()=>$("#userProfileModal").hidden=true);$("#userProfileModal").addEventListener("click",e=>{if(e.target===$("#userProfileModal"))$("#userProfileModal").hidden=true});
function setProfileDirty(){$("#profileState").textContent="تغییرات ذخیره‌نشده";$("#profileState").classList.add("dirty")}
["#username","#displayName","#bio","#statusText"].forEach(sel=>$(sel).addEventListener("input",()=>{setProfileDirty();if(sel==="#bio")$("#bioCount").textContent=($("#bio").value.length).toLocaleString("fa-IR")+" از ۱۸۰ نویسه";renderSelfPreview()}));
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
async function savePrivacy(){try{await api("/api/profile/",{method:"PATCH",body:JSON.stringify({allow_direct_messages:$("#allowDM").checked,show_online_status:$("#showOnline").checked})});toast("حریم خصوصی ذخیره شد.","success")}catch(e){toast(messageFor(e),"error")}}
$("#allowDM").addEventListener("change",savePrivacy);$("#showOnline").addEventListener("change",savePrivacy);
/* ---------- تغییر رمز عبور (بهینه‌شده) ---------- */
const STRENGTH_LEVELS=[["خیلی ضعیف","#fb7185"],["ضعیف","#fb7185"],["متوسط","#fbbf24"],["خوب","#38bdf8"],["عالی","#4adebb"]];
function passwordScore(pass){
 let score=0;
 if(pass.length>=8)score++;
 if(pass.length>=12)score++;
 if(/[a-z]/.test(pass)&&/[A-Z]/.test(pass))score++;
 if(/\d/.test(pass))score++;
 if(/[^A-Za-z0-9]/.test(pass))score++;
 return Math.min(score,5);
}
$("#newPassword").addEventListener("input",()=>{
 const meter=$("#strengthMeter"),value=$("#newPassword").value;
 if(!value){meter.hidden=true;return}
 meter.hidden=false;
 const score=passwordScore(value),level=STRENGTH_LEVELS[Math.max(0,score-1)];
 meter.querySelectorAll("i").forEach((bar,i)=>{bar.dataset.filled=i<score?"1":"0";bar.style.background=i<score?level[1]:"var(--line)"});
 $("#strengthLabel").textContent=level[0];$("#strengthLabel").style.color=level[1];
});
$$(".peek-password").forEach(btn=>btn.addEventListener("click",()=>{
 const input=$("#"+btn.dataset.peek);
 const show=input.type==="password";
 input.type=show?"text":"password";
 btn.classList.toggle("revealed",show);
}));
function validatePasswordForm(silent){
 const current=$("#currentPassword").value,next=$("#newPassword").value,confirm=$("#confirmPassword").value,st=$("#passwordState");
 st.classList.remove("dirty","ok");
 if(!current){if(!silent){st.textContent="رمز عبور فعلی را وارد کن.";st.classList.add("dirty")}return false}
 if(next.length<8){if(!silent){st.textContent="رمز جدید باید حداقل ۸ کاراکتر باشد.";st.classList.add("dirty")}return false}
 if(next!==confirm){if(!silent){st.textContent="تکرار رمز با رمز جدید یکسان نیست.";st.classList.add("dirty")}return false}
 if(current===next){if(!silent){st.textContent="رمز جدید نباید با رمز فعلی یکسان باشد.";st.classList.add("dirty")}return false}
 return true;
}
$("#savePassword").addEventListener("click",async()=>{
 const st=$("#passwordState"),b=$("#savePassword");
 if(!validatePasswordForm(false))return;
 b.disabled=true;b.textContent="در حال تغییر…";
 try{await api("/api/account/password/",{method:"POST",body:JSON.stringify({current_password:$("#currentPassword").value,new_password:$("#newPassword").value})});
  st.textContent="رمز عبور با موفقیت تغییر کرد.";st.classList.add("ok");toast("رمز عبور تغییر کرد.","success");
  $("#currentPassword").value="";$("#newPassword").value="";$("#confirmPassword").value="";$("#strengthMeter").hidden=true;
 }catch(error){st.textContent=messageFor(error);st.classList.add("dirty")}finally{b.disabled=false;b.textContent="تغییر رمز عبور"}
});
$("#avatarPicker").addEventListener("click",()=>$("#avatarFile").click());
$("#avatarFile").addEventListener("change",e=>{const file=e.target.files?.[0];if(file)openCropper(file,1,async data=>{try{await api("/api/profile/",{method:"PATCH",body:JSON.stringify({avatar_data:data})});applyAvatar(data);toast("آواتار به‌روزرسانی شد.","success")}catch(error){toast(messageFor(error),"error")}});e.target.value=""});
$("#profileBannerPreview").addEventListener("click",()=>$("#bannerFile").click());
$("#bannerFile").addEventListener("change",e=>{const file=e.target.files?.[0];if(file)openCropper(file,3,async data=>{try{await api("/api/profile/",{method:"PATCH",body:JSON.stringify({banner_data:data})});applyBanner(data);toast("بنر به‌روزرسانی شد.","success")}catch(error){toast(messageFor(error),"error")}});e.target.value=""});
$("#clearBanner").addEventListener("click",async()=>{try{await api("/api/profile/",{method:"PATCH",body:JSON.stringify({banner_data:""})});applyBanner("");toast("بنر حذف شد.","success")}catch(error){toast(messageFor(error),"error")}});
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
$("#fuseHome").addEventListener("click",()=>{clearInlineEdit();$("#chat").classList.remove("server-selected");state.activeServer=null;state.channel=null;state.conversation=null;$("#newChat").hidden=false;$("#newChannel").hidden=true;$("#joinServer").hidden=false;renderEmpty();setView("home")});
$("#railAddServer").addEventListener("click",createServer);$("#homeCreateServer").addEventListener("click",createServer);
$$("[data-settings-tab]").forEach(tab=>tab.addEventListener("click",()=>{$$("[data-settings-tab]").forEach(x=>x.classList.toggle("active",x===tab));$$("[data-settings-section]").forEach(section=>section.hidden=section.dataset.settingsSection!==tab.dataset.settingsTab)}));
["#username","#displayName","#bio","#statusText"].forEach(sel=>$(sel).addEventListener("input",renderSelfPreview));
$("#resetProfile").addEventListener("click",()=>{if(!state.profile)return;$("#username").value=state.profile.username||"";$("#displayName").value=state.profile.display_name||"";$("#bio").value=state.profile.bio||"";$("#statusText").value=state.profile.status_text||"";$("#bioCount").textContent=($("#bio").value.length).toLocaleString("fa-IR")+" از ۱۸۰ نویسه";applyAvatar(state.profile.avatar_data||"");applyBanner(state.profile.banner_data||"");$("#profileState").textContent="بازنشانی شد (ذخیره نشده)";$("#profileState").classList.add("dirty");renderSelfPreview()});
/* ---------- شروع ---------- */
try{state.collapsedSections=JSON.parse(localStorage.getItem("fuseSections")||"{}")||{}}catch(e){state.collapsedSections={}}
buildEmojiPicker();
loadServers();startPresence();setView("home");loadProfile();
(function(){
 const params=new URLSearchParams(location.search);
 const invite=params.get("invite");
 if(invite){joinServer(invite);history.replaceState(null,"",location.pathname)}
})();
})();
