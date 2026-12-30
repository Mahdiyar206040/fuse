(()=>{
"use strict";
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const state={view:"home",conversation:null,conversationKind:"direct",channel:null,activeChannel:null,filter:"all",profile:null,me:null,modal:null,returnFocus:null,activeServer:null,activeServerData:null,selectedMessage:null,longPressTimer:null,editingMessage:null,serverImageData:"",crop:null,navigationToken:0,ssImage:"",ssRoleColor:"#7c5cff",currentMessages:[],replyTo:null,pendingAttachment:null,pendingExtra:null,recorder:null,reactionTarget:null,contextTopic:null,contextGroup:null,contextMember:null,editingRoleId:null,collapsedSections:{},voiceDraft:null,voiceAudio:null,stageRec:null,stageStream:{queue:[],playing:false,lastSeq:0,timer:null,recTimer:null,camTimer:null,micStream:null,camStream:null,analyser:null,micMuted:false,camOn:false},music:{audio:null,queue:[],index:-1}};
const TOPIC_TYPES=[
 {id:"text",icon:"#",title:"متنی",desc:"گفتگوی آزاد همه اعضا"},
 {id:"news",icon:"speaker",title:"خبر",desc:"اعلان رسمی؛ فقط مدیرها می‌نویسند"},
 {id:"stage",icon:"mic",title:"استیج",desc:"گفتگو و تماس زنده؛ مدیرها روی صحنه‌اند"}];
const ROLE_COLORS=["#7c5cff","#38bdf8","#4adebb","#fb7185","#fbbf24","#a78bfa","#f0abfc","#34d399"];
const QUICK_REACTIONS=["👍","❤️","😂","😮","😢","🔥","🎉","👏"];
const EMOJI_CATEGORIES={
 "خندانک‌ها":["😀","😃","😄","😁","😆","😅","🤣","😂","🙂","🙃","😉","😊","😇","🥰","😍","🤩","😘","😗","😚","😙","🥲","😋","😛","😜","🤪","😝","🤑","🤗","🤭","🤫","🤔","🤐","🤨","😐","😑","😶","😏","😒","🙄","😬","😮‍💨","🤥","😌","😔","😪","🤤","😴","😷","🤒","🤕","🤢","🤮","🤧","🥵","🥶","🥴","😵","🤯","🤠","🥳","🥸","😎","🤓","🧐"],
 "اشارات":["👍","👎","👊","✊","🤛","🤜","👏","🙌","👐","🤲","🤝","🙏","✍️","💅","🤳","💪","🦾","🫵","🫱","🫲","☝️","👆","👇","👈","👉","🖐️","✌️","🤞","🫰","🤟","🤘","👌","🤌","🤏","✋","🖐️","🫶","🤙","💪","🦵","🦶","👂","👃","🧠","🫀","🦷","👀","👁","👅","👄"],
 "قلب‌ها":["❤️","🧡","💛","💚","💙","💜","🖤","🤍","🤎","💔","❣️","💕","💞","💓","💗","💖","💘","💝","💟","♥️","💌","😻","😽","🫰🏻","💐","🌹","🌸","🌺","🌻","🌼","🌷","🪷","❤️‍🔥","❤️‍🩹","✨","⭐","🌟","💫","⚡","🔥","💥","❄️","🌈","☀️"],
 "حیوانات":["🐶","🐱","🐭","🐹","🐰","🦊","🐻","🐼","🐨","🐯","🦁","🐮","🐷","🐸","🐵","🙈","🙉","🙊","🐔","🐧","🐦","🐤","🦆","🦅","🦉","🦇","🐺","🐗","🐴","🦄","🐝","🪲","🦋","🐌","🐞","🐢","🐍","🦎","🐙","🦑","🦐","🦀","🐡","🐠","🐟","🐬","🐳","🐋","🦈"],
 "غذا":["🍏","🍎","🍐","🍊","🍋","🍌","🍉","🍇","🍓","🫐","🍒","🍑","🥭","🍍","🥥","🥝","🍅","🥑","🥦","🥬","🥒","🌽","🥕","🧄","🧅","🥔","🍠","🥐","🥯","🍞","🥖","🧇","🧀","🍗","🍖","🌭","🍔","🍟","🍕","🌮","🌯","🥗","🍝","🍜","🍲","🍣","🍱","🍙","🍚","🍰","🎂","🍫","🍬","🍩","🍪","☕","🍵","🧃","🥤","🍺","🍻"],
 "فعالیت":["⚽","🏀","🏈","⚾","🥎","🎾","🏐","🏉","🥏","🎱","🏓","🏸","🥊","🥋","⛸","🎿","🏂","🏋️","🤸","🤼","🤽","🤾","🏌️","🏇","🧘","🏄","🏊","🤿","🥌","🎯","🎮","🕹","🎲","🧩","🎰","🏎","🏍","🛹","🏆","🥇","🥈","🥉","🎤","🎧","🎸","🎹","🥁","🎺","🎻","🎬","🎨"],
 "سفر":["🚗","🚕","🚙","🚌","🚎","🏎","🚓","🚑","🚒","🚐","🛻","🚚","🚛","🚜","🛵","🏍","🚲","🛴","✈️","🛩","🚀","🛰","🚁","⛵","🚤","🛳","⛴","🚢","⚓","🚉","🚂","🚆","🗺","🧭","🏝","🏔","🗻","🌋","🏕","⛺","🏠","🏢","🏰","🌆","🌃","🎡","🎢","🗼","🗽"],
 "اشیاء":["⌚","📱","💻","⌨️","🖥","🖨","🖱","💾","💿","📀","📷","📸","📹","🎥","📞","☎️","📠","📺","📻","🎙","⏰","⏳","⌛","🔋","🔌","💡","🔦","🕯","🧯","🛒","🎁","🎈","🎉","🎊","🪄","📦","📮","✉️","📜","📃","📄","📑","📊","📈","📉","📅","📆","🗓","📇","🗂","📁","📂","🗞","📰","📓","🔖","🏷","💰","💴","💵","🥇","💎","⚖️","🔧","🔨","⚙️","🧲","🔫","💊","🩹","🩺","🚪","🪑","🛏","🚿","🧸","🪵","🪙"],
 "نمادها":["❤️","🧡","💛","💚","💙","💜","🖤","🔢","💯","💢","💤","💥","💨","🌀","🕳","💬","💭","🗯","♠️","♣️","♥️","♦️","🔴","🟠","🟡","🟢","🔵","🟣","⚫","⚪","🟥","🟧","🟨","🟩","🟦","🟪","⬛","⬜","🔶","🔷","🔸","🔹","🔺","🔻","💠","🔘","🔳","🔲","✅","❌","❗","❓","⭕","✖️","➕","➖","➗","♾","§","©️","®️","™️","🔴"]};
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
 if(name!=="server"&&name!=="messages")stopStageStream();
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
function messageFor(error){const map={email_delivery_unavailable:"ارسال ایمیل در دسترس نیست؛ تنظیمات ایمیل سرور را بررسی کن.",user_not_found:"یک یا چند نام کاربری پیدا نشد.",direct_messages_disabled:"این کاربر دریافت پیام خصوصی را غیرفعال کرده است.",invalid_conversation:"اطلاعات گفتگو معتبر نیست.",direct_requires_one_user:"برای گفتگوی خصوصی فقط یک مخاطب انتخاب کن.",group_title_required:"نام گروه را وارد کن.",invalid_server_name:"نام سرور باید بین ۲ تا ۸۰ نویسه باشد.",invite_not_found:"کد دعوت معتبر نیست.",session_expired:"نشست شما پایان یافته است.",permission_denied:"اجازه انجام این کار را نداری.",invalid_topic_kind:"نوع تاپیک معتبر نیست.",topic_post_restricted:"در تاپیک‌های خبر و استیج فقط مدیرها می‌توانند پیام بفرستند.",stage_speakers_admin_only:"روی استیج فقط مدیرها می‌توانند قرار بگیرند.",invalid_stage_action:"درخواست استیج معتبر نیست.",invalid_channel_name:"نام تاپیک را وارد کن (فارسی هم مجاز است).",channel_name_taken:"تاپیکی با این نام از قبل در سرور هست.",invalid_group_name:"نام بخش را وارد کن.",group_name_taken:"بخشی با این نام از قبل وجود دارد.",group_not_found:"این بخش دیگر وجود ندارد.",invalid_attachment:"فایل پیوست معتبر نیست یا حجمش بیش از حد مجاز است.",attachment_too_large:"حجم فایل بیشتر از حد مجاز است.",reply_not_found:"پیامی که پاسخ داده بودی دیگر وجود ندارد.",invalid_emoji:"این اموجی معتبر نیست.",invalid_role_name:"نام نقش باید بین ۲ تا ۴۰ نویسه باشد.",invalid_role_color:"رنگ نقش معتبر نیست.",role_name_taken:"نقشی با این نام از قبل وجود دارد.",role_not_found:"این نقش دیگر وجود ندارد.",member_not_found:"این عضو دیگر در سرور نیست.",owner_role_locked:"نقش سازندهٔ سرور قابل تغییر نیست.",wrong_current_password:"رمز عبور فعلی درست نیست.",weak_password:"رمز جدید باید حداقل ۸ کاراکتر و امن باشد.",invalid_server_image:"تصویر سرور معتبر نیست.",topic_no_access:"اجازهٔ دیدن این تاپیک را نداری.",reaction_not_allowed:"این ری‌اکشن توسط مدیر سرور محدود شده است.",banned_from_server:"تو از این سرور بن شده‌ای.",invalid_extra:"محتوای ارسالی معتبر نیست.",raffle_already_drawn:"قرعه‌کشی قبلاً انجام شده است.",raffle_no_entries:"هنوز کسی در قرعه‌کشی شرکت نکرده است.",ban_not_found:"این بن دیگر وجود ندارد."};return map[error.message]||"عملیات انجام نشد. ورودی‌ها را بررسی و دوباره تلاش کن."}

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
function renderConversations(items){state.conversations=items||[];const root=$("#conversations");root.innerHTML="";if(!items||!items.length){root.innerHTML='<div class="list-empty conversation-none"><span class="none-icon">◌</span><b>هنوز گفتگویی نداری</b><small>از دکمهٔ «گفتگوی جدید» اولین ارتباطت را بساز.</small></div>';return}
 items.forEach(c=>{const b=document.createElement("button");b.type="button";b.className="conversation"+(c.id===state.conversation?" active":"");
 const isGroup=c.kind==="group",peer=(c.members||[])[0];
 const label=isGroup?(c.title||"گروه"):(peer?.display_name||peer?.username||c.title||"گفتگو");
 const avatar=(!isGroup&&peer?.avatar_data)?'<img src="'+peer.avatar_data+'" alt="">':escapeHTML((isGroup?(c.title||"G"):(peer?.display_name||peer?.username||c.title||"?")).slice(0,1).toUpperCase());
 b.dataset.name=label+" "+(c.members||[]).map(m=>m.display_name||m.username).join(" ");
 b.innerHTML='<i class="person '+(isGroup?"group-avatar":"direct-avatar")+'">'+avatar+'</i><span><b>'+escapeHTML(label)+(isGroup?' <em>گروه</em>':"")+'</b><small>'+escapeHTML(c.last_message?.content||"هنوز پیامی ارسال نشده")+'</small></span><time>'+time(c.last_message?.created_at)+'</time>';
 b.addEventListener("click",()=>openConversation(c.id,label,c.kind));root.append(b)})}
async function loadConversations(){try{const d=await api("/api/conversations/");renderConversations(d.conversations||[]);if(state.conversation&&!(d.conversations||[]).some(c=>c.id===state.conversation)){state.conversation=null;state.channel=null;renderEmpty()}}catch(e){$("#conversations").innerHTML='<div class="list-empty">بارگذاری گفتگوها انجام نشد.</div>';toast(messageFor(e),"error")}}
function renderEmpty(){$("#directChatHeader").hidden=true;stopPresence();$("#chat").classList.remove("stage-layout");clearInlineEdit();resetReply();resetAttachment();$("#newChannel").hidden=true;$("#newChat").hidden=false;$("#joinServer").hidden=false;$("#chat").classList.remove("server-selected");$(".app-shell").classList.remove("server-mode");$("#serverSidebar").hidden=true;$("#serverWelcome").hidden=true;$("#stageRoom").hidden=true;$$("#serverRail .server-rail-item").forEach(button=>button.classList.remove("active"));$("#emptyChat").hidden=false;$("#feed").innerHTML="";$("#composerWrap").hidden=true;$("#context").textContent="گفتگوهای خصوصی";$("#contextType").textContent="/ پیام‌های شخصی و گروه‌ها";
 $("#conversationHeadingTitle").textContent="گفتگوهای خصوصی";$("#conversationHeadingSubtitle").textContent="گفتگوهای شخصی و گروهی تو، همین‌جا.";state.editingMessage=null}

function updateDirectChatHeader(){
 const header=$("#directChatHeader");
 if(!state.conversation){header.hidden=true;return}
 const item=(state.conversations||[]).find(c=>String(c.id)===String(state.conversation));
 const isGroup=state.conversationKind==="group"||item?.kind==="group";
 const peer=isGroup?null:(item?.members||[])[0]||null;
 const title=isGroup?(item?.title||$("#conversationHeadingTitle").textContent):(peer?.display_name||peer?.username||item?.title||$("#conversationHeadingTitle").textContent);
 const avatar=$("#directHeaderAvatar");
 avatar.innerHTML=peer?.avatar_data?'<img src="'+peer.avatar_data+'" alt="">':escapeHTML((title||"?").trim().slice(0,1).toUpperCase());
 avatar.classList.toggle("is-group",isGroup);
 $("#directHeaderName").textContent=title;
 $("#directHeaderSubtitle").textContent=isGroup?((item?.members?.length||0).toLocaleString("fa-IR")+" عضو · گفتگوی گروهی"):(peer?.is_bot?"ربات FUSE · گفتگوی خصوصی":"گفتگوی خصوصی");
 $("#directHeaderPresence").textContent=isGroup?"گروه":(peer?.online?"آنلاین":"گفتگوی خصوصی");
 $("#directHeaderPresence").classList.toggle("is-online",!!peer?.online&&!isGroup);
 $("#directHeaderProfile").disabled=!peer;
 $("#directHeaderProfileAction").hidden=isGroup||!peer;
 $("#directHeaderProfile").onclick=()=>{if(peer)openUserProfile(peer.id)};
 $("#directHeaderProfileAction").onclick=()=>{if(peer)openUserProfile(peer.id)};
 header.hidden=false;header.setAttribute("aria-label",isGroup?"اطلاعات گروه":"اطلاعات مخاطب");
}

async function openConversation(id,title,kind){
 $("#chat").classList.remove("stage-layout");
 kind=kind||state.conversationKind||"direct";state.conversation=id;state.conversationKind=kind;
 stopPresence();clearInlineEdit();resetReply();resetAttachment();$("#chat").classList.remove("server-selected");$(".app-shell").classList.remove("server-mode");$("#serverSidebar").hidden=true;$("#serverWelcome").hidden=true;$("#stageRoom").hidden=true;$$("#serverRail .server-rail-item").forEach(button=>button.classList.remove("active"));
 $("#newChat").hidden=false;$("#newChannel").hidden=true;$("#joinServer").hidden=false;setView("messages");$("#emptyChat").hidden=true;$("#composerWrap").hidden=false;
 $("#conversationHeadingTitle").textContent=title;
 $("#conversationHeadingSubtitle").textContent=kind==="group"?"گروه تو؛ همه اعضا همین‌جا هستند.":"گفتگوی خصوصی با "+title;
 $("#context").textContent=title;$("#contextType").textContent=kind==="group"?"/ گروه":"/ پیام خصوصی";
 $("#message").disabled=false;const submit=$("#form button[type=submit]");if(submit)submit.disabled=false;
 $("#message").placeholder=kind==="group"?"پیام به گروه…":"پیام به "+title+"…";
 $("#composeHint").textContent="Enter برای ارسال · Shift + Enter برای خط جدید";
 await loadConversations();updateDirectChatHeader();restoreDraft();await loadMessages();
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
function resetAttachment(){state.pendingAttachment=null;state.pendingExtra=null;updateComposerExtras()}
$("#cancelReply").addEventListener("click",resetReply);
$("#cancelAttachment").addEventListener("click",resetAttachment);
/* ---------- پیش‌نویس متن هر گفتگو/تاپیک ---------- */
function draftKey(){return state.channel?"fuse-draft-ch-"+state.channel:(state.conversation?"fuse-draft-cv-"+state.conversation:null)}
function saveDraft(){const key=draftKey();if(!key)return;const value=$("#message").value;try{if(value)localStorage.setItem(key,value);else localStorage.removeItem(key)}catch(e){}}
function restoreDraft(){const key=draftKey();if(!key){$("#message").value="";return}let value="";try{value=localStorage.getItem(key)||""}catch(e){}$("#message").value=value;syncComposerMode()}
function syncComposerMode(){const empty=!$("#message").value;$("#composerWrap").classList.toggle("typing-mode",!empty)}
function replyToMessage(m){state.replyTo={id:m.id,author:m.is_mine?"تو":(m.sender.display_name||m.sender.username),content:m.content};clearInlineEdit();updateComposerExtras();$("#message").focus()}
function badgeStrip(badges){if(!badges||!badges.length)return"";return '<div class="badge-strip">'+badges.map(b=>'<button type="button" class="fuse-badge mini" data-badge-info="'+escapeHTML(b.id)+'" title="'+escapeHTML(b.label)+'" style="--badge-from:'+(b.from||"#7c5cff")+';--badge-to:'+(b.to||"#38bdf8")+'"><i>'+(BADGE_ICONS[b.id]||"✦")+"</i></button>").join("")+'</div>'}
function openBadgesModal(badgeId){
 const catalog=(state.profile&&state.profile.badge_catalog)||[];
 const earnedIds=(state.badgeTarget&&state.badgeTarget.badges?state.badgeTarget.badges.map(b=>b.id):null)||(state.profile&&state.profile.badges?state.profile.badges.map(b=>b.id):[]);
 const badge=catalog.find(item=>item.id===badgeId)||catalog.find(item=>earnedIds.includes(item.id));
 const list=$("#badgesList");
 if(!badge){list.innerHTML='<div class="ss-empty">اطلاعات این نشان در دسترس نیست.</div>'}
 else {const earned=earnedIds.includes(badge.id);list.innerHTML='<article class="badge-card badge-detail'+(earned?" earned":" locked")+'" style="--badge-from:'+badge.from+';--badge-to:'+badge.to+'"><i>'+(BADGE_ICONS[badge.id]||"✦")+'</i><div><b>'+escapeHTML(badge.label)+'</b><small>'+escapeHTML(badge.desc)+'</small>'+(earned?'<em>دریافت‌شده</em>':'<em class="dim">هنوز دریافت نشده</em>')+"</div></article>"}
 if(state.badgeTarget)$("#badgesModal h2").textContent="نشان "+(state.badgeTarget.display_name||state.badgeTarget.username||"کاربر");
 else $("#badgesModal h2").textContent="نشان تو";
 $("#badgesModalDesc").textContent="توضیح و وضعیت دریافت این نشان.";
 $("#badgesModal").hidden=false;
}
document.addEventListener("click",e=>{const t=e.target.closest("[data-badge-info]");if(t){e.preventDefault();if(!t.closest("#userProfileContent"))state.badgeTarget=null;openBadgesModal(t.dataset.badgeInfo)}});
$("#badgesClose").addEventListener("click",()=>$("#badgesModal").hidden=true);
$("#badgesModal").addEventListener("click",e=>{if(e.target===$("#badgesModal"))$("#badgesModal").hidden=true});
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
function allowedReactions(){const server=state.activeServerData;if(!server)return QUICK_REACTIONS;const allowed=server.allowed_reactions||[];return allowed.length?allowed:QUICK_REACTIONS}
function extraHTML(m){
 const x=m.extra;if(!x)return"";
 if(x.type==="poll"){
  const total=Math.max(1,x.total||0);
  const rows=(x.options||[]).map((opt,i)=>{const c=(x.counts||[])[i]||0,pct=Math.round(c/total*100);
   return '<button type="button" class="poll-row'+(x.my_vote===i?" mine":"")+'" data-poll-vote="'+i+'"><span class="poll-fill" style="width:'+pct+'%"></span><span class="poll-label">'+escapeHTML(opt)+'</span><b>'+faNum(c)+"</b></button>"}).join("");
  return '<div class="msg-extra poll-card"><b>📊 '+escapeHTML(x.question)+'</b>'+rows+'<small>'+faNum(x.total||0)+" رأی · برای رأی یا پس گرفتن رأی کلیک کن</small></div>";
 }
 if(x.type==="raffle"){
  const winners=(x.winners||[]).map(w=>'<span class="raffle-winner">'+(w.avatar_data?'<img src="'+w.avatar_data+'" alt="">':"")+escapeHTML(w.display_name||w.username)+"</span>").join("");
  if(x.winners)return '<div class="msg-extra raffle-card done"><b>🎁 '+escapeHTML(x.prize)+'</b><div class="raffle-winners">'+(winners||'<small>قرعه به نام کسی درنیامد</small>')+'</div><small>قرعه‌کشی انجام شد 🎉</small></div>';
  return '<div class="msg-extra raffle-card"><b>🎁 '+escapeHTML(x.prize)+'</b><div class="raffle-actions"><button type="button" class="secondary-button" data-raffle-join>'+(x.i_joined?"انصراف از شرکت":'🎟 شرکت در قرعه‌کشی')+"</button><span>"+faNum(x.joined||0)+" شرکت‌کننده</span>"+(m.is_mine?'<button type="button" class="primary-button" data-raffle-draw>🎲 قرعه‌کشی کن</button>':"")+"</div></div>";
 }
 if(x.type==="location"){
  const mapUrl="https://www.openstreetmap.org/?mlat="+x.lat+"&mlon="+x.lng+"#map=15/"+x.lat+"/"+x.lng;
  return '<div class="msg-extra location-card"><div class="location-pin">📍</div><div><b>'+escapeHTML(x.label||"موقعیت مکانی")+'</b><small>'+x.lat+" ، "+x.lng+'</small><a href="'+mapUrl+'" target="_blank" rel="noopener">مشاهده روی نقشه ↗</a></div></div>';
 }
 if(x.type==="music"){
  return '<div class="msg-extra music-card" data-music-id="'+m.id+'"><span class="music-cover" aria-hidden="true"></span><div class="music-info"><b>'+escapeHTML(x.title)+'</b><small>'+escapeHTML(x.artist||"هنرمند ناشناس")+'</small></div><button type="button" class="voice-play music-play" data-music-play="'+m.id+'" aria-label="پخش موزیک">▶</button></div>';
 }
 return"";
}
async function extraAction(action,el,m){
 try{
  if(action==="vote"){const d=await api(messageApiBase()+"/messages/"+m.id+"/vote/",{method:"POST",body:JSON.stringify({choice:Number(el.dataset.pollVote)})});m.extra=d.extra;refreshMessageRow(m)}
  else if(action==="join"){const d=await api(messageApiBase()+"/messages/"+m.id+"/vote/",{method:"POST",body:"{}"});m.extra=d.extra;refreshMessageRow(m)}
  else if(action==="draw"){toast("در حال قرعه‌کشی…","info");const d=await api(messageApiBase()+"/messages/"+m.id+"/draw/",{method:"POST",body:"{}"});m.extra=d.extra;refreshMessageRow(m);toast("قرعه‌کشی انجام شد.","success")}
  else if(action==="music"){playMusicTrack(m)}
 }catch(error){toast(messageFor(error),"error")}
}
function refreshMessageRow(m){
 const feed=$("#feed");const row=feed.querySelector('[data-message-id="'+m.id+'"]');if(!row)return;
 const holder=row.querySelector(".extra-holder");if(holder)holder.innerHTML=extraHTML(m);
 const rw=row.querySelector(".message-reactions");if(rw)rw.outerHTML=reactionRow(m);
}
document.addEventListener("click",e=>{
 const vote=e.target.closest("[data-poll-vote]");
 if(vote){const id=Number(vote.closest("[data-message-id]").dataset.messageId);const m=state.currentMessages.find(x=>x.id===id);if(m)extraAction("vote",vote,m);return}
 const join=e.target.closest("[data-raffle-join]");
 if(join){const id=Number(join.closest("[data-message-id]").dataset.messageId);const m=state.currentMessages.find(x=>x.id===id);if(m)extraAction("join",join,m);return}
 const draw=e.target.closest("[data-raffle-draw]");
 if(draw){const id=Number(draw.closest("[data-message-id]").dataset.messageId);const m=state.currentMessages.find(x=>x.id===id);if(m)extraAction("draw",draw,m);return}
 const music=e.target.closest("[data-music-play]");
 if(music){const id=Number(music.dataset.musicPlay);const m=state.currentMessages.find(x=>x.id===id);if(m)extraAction("music",music,m)}
});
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
  name.innerHTML=escapeHTML(m.is_mine?"تو":(m.sender.display_name||m.sender.username))+(m.sender.is_bot?' <span class="bot-tag">BOT</span>':"");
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
  const extraWrap=document.createElement("div");extraWrap.className="extra-holder";extraWrap.innerHTML=extraHTML(m);if(extraWrap.firstElementChild)bubble.append(extraWrap);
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
 picker.innerHTML=allowedReactions().map(e=>'<button type="button" data-pick-emoji="'+e+'">'+e+"</button>").join("");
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
 try{const d=await api("/api/channels/"+state.channel+"/messages/?stream_after="+state.stageStream.lastSeq);drawMessages(d.messages);if(d.stage){renderStageChatMessages(d.messages||[]);updateStageRoom(d.stage);showStageFrame(d.stage.frame);if((d.stage.stream||[]).length&&!state.stageStream.lastSeq){const meId=state.me?.id;let last=0;(d.stage.stream||[]).forEach(c=>{if(c.seq>last)last=c.seq;if(c.user_id!==meId)state.stageStream.queue.push(c.data)});state.stageStream.lastSeq=last;playStageQueue()}}}catch(e){if(e.message==="topic_no_access"){toast(messageFor(e),"error");const fresh=state.activeServerData;const next=(fresh?.channels||[]).find(c=>c.id!==state.channel);if(next)openChannel(next,fresh);else{state.channel=null;$("#composerWrap").hidden=true}}else toast(messageFor(e),"error")}
}
function showStageFrame(frame){
 const img=$("#stageCameraFrame");if(!img)return;
 if(frame&&frame.data){img.dataset.live="1";if(img.src!==frame.data)img.src=frame.data}
 else{img.removeAttribute("src");delete img.dataset.live}
}
/* ---------- اموجی‌پیکر دسته‌بندی‌شده ---------- */
function buildEmojiPicker(){
 const picker=$("#emojiPicker");
 const cats=Object.keys(EMOJI_CATEGORIES);
 picker.innerHTML='<div class="emoji-head"><div class="emoji-tabs">'+cats.map((c,i)=>'<button type="button" class="emoji-tab'+(i===0?" active":"")+'" data-cat="'+escapeHTML(c)+'" title="'+escapeHTML(c)+'">'+EMOJI_CATEGORIES[c][0]+"</button>").join("")+'</div><input id="emojiSearch" type="search" placeholder="جست‌وجوی ایموجی…"></div><div class="emoji-grid" id="emojiGrid"></div>';
 const renderGrid=cat=>{$("#emojiGrid").innerHTML=EMOJI_CATEGORIES[cat].map(e=>'<button type="button" class="emoji-cell" data-emoji="'+e+'">'+e+"</button>").join("")};
 renderGrid(cats[0]);
 picker.querySelectorAll(".emoji-tab").forEach(tab=>tab.addEventListener("click",()=>{picker.querySelectorAll(".emoji-tab").forEach(t=>t.classList.toggle("active",t===tab));renderGrid(tab.dataset.cat)}));
 picker.querySelector("#emojiSearch").addEventListener("input",e=>{const q=e.target.value.trim();if(!q){renderGrid(picker.querySelector(".emoji-tab.active").dataset.cat);return}
 const all=[...new Set(Object.values(EMOJI_CATEGORIES).flat())];
 $("#emojiGrid").innerHTML=all.map(e=>'<button type="button" class="emoji-cell" data-emoji="'+e+'">'+e+"</button>").join("")});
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
/* ---------- منوی سنجاق (فایل / نظرسنجی / قرعه‌کشی / مکان / موزیک) ---------- */
$("#attachButton").addEventListener("click",e=>{e.stopPropagation();const menu=$("#attachMenu");menu.hidden=!menu.hidden;if(!menu.hidden){const r=e.currentTarget.getBoundingClientRect(),w=menu.offsetWidth||220,h=menu.offsetHeight||260;menu.style.left=Math.max(8,Math.min(r.left,innerWidth-w-8))+"px";menu.style.top=Math.max(8,r.top-h-8)+"px";menu.style.bottom="auto";menu.style.right="auto"}});
document.addEventListener("click",e=>{if(!e.target.closest("#attachMenu")&&!e.target.closest("#attachButton"))$("#attachMenu").hidden=true});
$("#attachMenu").addEventListener("click",e=>{
 const kind=e.target.closest("[data-attach-kind]")?.dataset.attachKind;if(!kind)return;
 $("#attachMenu").hidden=true;
 if(kind==="file"){$("#attachFile").accept="";$("#attachFile").click();}
 else if(kind==="poll")openPollModal();
 else if(kind==="raffle")openRaffleModal();
 else if(kind==="location")openLocationModal();
 else if(kind==="music")openMusicModal();
});
function openPollModal(){state.modal={mode:"extra-poll"};showModal({title:"نظرسنجی جدید",description:"یک سوال و چند گزینه بنویس؛ هر گزینه در یک خط.",submit:"ارسال نظرسنجی",fields:[{name:"question",label:"سوال",required:true,max:180,placeholder:"مثلاً کدام بازی را بخواهیم؟"},{name:"options",label:"گزینه‌ها (هر خط یک گزینه، حداکثر ۱۰)",type:"textarea",required:true,placeholder:"بازی الف\nبازی ب\nبازی ج"}]})}
function openRaffleModal(){state.modal={mode:"extra-raffle"};showModal({title:"قرعه‌کشی جدید",description:"جایزه را بنویس؛ اعضا با دکمهٔ شرکت وارد قرعه‌کشی می‌شوند و تو قرعه را می‌کشی.",submit:"ایجاد قرعه‌کشی",fields:[{name:"prize",label:"جایزه",required:true,max:140,placeholder:"مثلاً یک سی دی بازی"},{name:"winners_count",label:"تعداد برنده",type:"number",value:"1",max:2}]})}
function openLocationModal(){state.modal={mode:"extra-location"};showModal({title:"اشتراک مکان",description:"موقعیت فعلی‌ات را بفرست یا مختصات را دستی وارد کن.",submit:"ارسال مکان",fields:[{name:"label",label:"برچسب مکان",max:120,placeholder:"مثلاً کافه محل قرار"},{name:"latlng",label:"عرض/طول جغرافیایی (اختیاری؛ خالی بگذار تا GPS)",max:50,placeholder:"35.6892, 51.3890"}],extraHTML:"<p class=\"field-hint\">با دکمهٔ ارسال، اگر مختصات خالی باشد از GPS استفاده می‌شود.</p>"})}
function openMusicModal(){state.modal={mode:"extra-music"};showModal({title:"ارسال موزیک",description:"عنوان و نام هنرمند از تگ‌های فایل MP3 خوانده می‌شود؛ در صورت نبود تگ می‌توانی دستی وارد کنی.",submit:"انتخاب فایل صوتی",fields:[{name:"title",label:"نام آهنگ (اختیاری)",required:false,max:120,placeholder:"تشخیص خودکار از فایل"},{name:"artist",label:"هنرمند (اختیاری)",max:120,placeholder:"تشخیص خودکار از فایل"}]});state.modal.stage2="file"}
$("#attachFile").addEventListener("change",e=>{
 const file=e.target.files?.[0];if(!file)return;e.target.value="";e.target.accept="";
 if(state.modal?.mode==="extra-music"&&state.modal.stage2==="file"){sendMusicMessage(file);return}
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
async function readAudioTags(file){
 const result={title:"",artist:""};
 if(!file||!(/\.mp3$/i.test(file.name)||file.type==="audio/mpeg"))return result;
 const decode=(data,encoding)=>{try{return new TextDecoder(encoding===1?"utf-16":encoding===2?"utf-16be":encoding===3?"utf-8":"windows-1252").decode(data).replace(/\0/g,"").trim()}catch(e){return ""}};
 try{
  const bytes=new Uint8Array(await file.slice(0,512000).arrayBuffer());
  if(bytes.length>=10&&String.fromCharCode(...bytes.slice(0,3))==="ID3"){
   const version=bytes[3],tagSize=((bytes[6]&127)<<21)|((bytes[7]&127)<<14)|((bytes[8]&127)<<7)|(bytes[9]&127);
   let p=10,end=Math.min(bytes.length,10+tagSize);
   while(p<end){
    if(version===2){
     if(p+6>end)break;
     const id=String.fromCharCode(...bytes.slice(p,p+3)),n=(bytes[p+3]<<16)|(bytes[p+4]<<8)|bytes[p+5];
     if(!id.trim()||n<=0||p+6+n>end)break;
     if(id==="TT2"||id==="TP1"){const value=decode(bytes.slice(p+7,p+6+n),bytes[p+6]);if(id==="TT2")result.title=value;else result.artist=value}
     p+=6+n;
    }else{
     if(p+10>end)break;
     const id=String.fromCharCode(...bytes.slice(p,p+4));
     if(!id.trim())break;
     const n=version===4?(((bytes[p+4]&127)<<21)|((bytes[p+5]&127)<<14)|((bytes[p+6]&127)<<7)|(bytes[p+7]&127)):((bytes[p+4]<<24)|(bytes[p+5]<<16)|(bytes[p+6]<<8)|bytes[p+7]);
     if(n<=0||p+10+n>end)break;
     if(id==="TIT2"||id==="TPE1"){const value=decode(bytes.slice(p+11,p+10+n),bytes[p+10]);if(id==="TIT2")result.title=value;else result.artist=value}
     p+=10+n;
    }
   }
  }
 }catch(e){}
 if(!result.title||!result.artist){
  try{
   const tail=new Uint8Array(await file.slice(Math.max(0,file.size-128)).arrayBuffer());
   if(tail.length===128&&String.fromCharCode(...tail.slice(0,3))==="TAG"){
    if(!result.title)result.title=decode(tail.slice(3,33),0);
    if(!result.artist)result.artist=decode(tail.slice(33,63),0);
   }
  }catch(e){}
 }
 return result;
}
async function sendMusicMessage(file){
 if(!file.type.startsWith("audio/")){toast("فقط فایل صوتی قابل ارسال به‌عنوان موزیک است.","error");return}
 if(file.size>1000000){toast("حجم موزیک باید کمتر از ۱ مگابایت باشد.","error");return}
 const typedTitle=String(new FormData($("#modalForm")).get("title")||"").trim();
 const typedArtist=String(new FormData($("#modalForm")).get("artist")||"").trim();
 const tags=await readAudioTags(file);
 const title=typedTitle||tags.title||file.name.replace(/\.[^.]+$/,"");
 const artist=typedArtist||tags.artist||"";
 closeModal();
 const reader=new FileReader();
 reader.onload=async()=>{
  state.pendingExtra={type:"music",title:title||file.name.replace(/\.[^.]+$/,""),artist};
  state.pendingAttachment={kind:"audio",data:reader.result,name:file.name};
  try{await submitComposerSend();const sent=[...(state.currentMessages||[])].reverse().find(m=>m.extra?.type==="music");if(sent)playMusicTrack(sent)}catch(error){toast(messageFor(error),"error")}
 };
 reader.readAsDataURL(file);
}
$("#modalForm").addEventListener("submit",e=>{
 const mode=state.modal?.mode;
 if(mode==="extra-music"){
  e.preventDefault();e.stopImmediatePropagation();
  $("#attachFile").accept="audio/mpeg,audio/mp3,audio/*";
  $("#attachFile").click();
 }else if(mode==="extra-location"){
  e.preventDefault();e.stopPropagation();
  const values=Object.fromEntries(new FormData(e.currentTarget).entries());
  const label=String(values.label||"").trim();
  const finish=(lat,lng)=>{closeModal();state.pendingExtra={type:"location",lat,lng,label};submitComposerSend().catch(error=>toast(messageFor(error),"error"))};
  const manual=String(values.latlng||"").trim();
  if(manual){const m=manual.match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);if(!m){toast("مختصات معتبر نیست؛ مثل ۳۵٫۶۸ ، ۵۱٫۳۸ بنویس.","error");return}finish(parseFloat(m[1]),parseFloat(m[2]));return}
  if(!navigator.geolocation){toast("موقعیت‌یاب در این مرورگر در دسترس نیست.","error");return}
  toast("در حال دریافت موقعیت…","info");
  navigator.geolocation.getCurrentPosition(pos=>finish(pos.coords.latitude,pos.coords.longitude),()=>toast("دسترسی موقعیت داده نشد.","error"),{timeout:10000});
 }
},true);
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
/* پیش‌نویس ویس: شنیدن + برش + ارسال */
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
  openVoicePreview(reader.result,seconds,ext);
 };
 reader.readAsDataURL(blob);
}
function openVoicePreview(dataUrl,seconds,ext){
 state.voiceDraft={dataUrl,seconds,ext,start:0,end:1};
 $("#vpStart").value=0;$("#vpEnd").value=100;$("#vpProgress").style.width="0%";
 $("#vpTime").textContent=fmtDuration(seconds);
 if(state.voiceAudio){state.voiceAudio.pause();state.voiceAudio=null}
 $("#voicePreviewBar").hidden=false;
 toast("ویس ضبط شد؛ بشنو، در صورت نیاز برش بزن و بعد ارسال کن.","info");
}
function vpBounds(){
 const draft=state.voiceDraft;if(!draft)return[0,0];
 const a=Math.min(Number($("#vpStart").value),Number($("#vpEnd").value))/100;
 const b=Math.max(Number($("#vpStart").value),Number($("#vpEnd").value))/100;
 draft.start=a;draft.end=b;return[a,b];
}
$("#vpStart").addEventListener("input",vpBounds);$("#vpEnd").addEventListener("input",vpBounds);
$("#vpPlay").addEventListener("click",()=>{
 const draft=state.voiceDraft;if(!draft)return;
 if(!state.voiceAudio)state.voiceAudio=new Audio(draft.dataUrl);
 const audio=state.voiceDraft&&state.voiceAudio;const btn=$("#vpPlay");
 if(!audio.duration&&!audio._metaLoaded){audio.addEventListener("loadedmetadata",()=>{$("#vpTime").textContent=fmtDuration(Math.round(audio.duration||draft.seconds))},{once:true});audio._metaLoaded=true}
 if(audio.paused){
  const[a,b]=vpBounds();
  const dur=isFinite(audio.duration)&&audio.duration>0?audio.duration:draft.seconds;
  audio.currentTime=a*dur;
  audio.play();btn.textContent="❚❚";
  audio.ontimeupdate=()=>{
   const d=isFinite(audio.duration)&&audio.duration>0?audio.duration:draft.seconds;
   const t=audio.currentTime/d;
   $("#vpProgress").style.width=(t*100)+"%";
   if(t>=b){audio.pause();btn.textContent="▶"}
  };
  audio.onended=()=>{btn.textContent="▶";$("#vpProgress").style.width="0%"};
 }else{audio.pause();btn.textContent="▶"}
});
$("#vpRedo").addEventListener("click",()=>{
 if(state.voiceAudio){state.voiceAudio.pause();state.voiceAudio=null}
 state.voiceDraft=null;$("#voicePreviewBar").hidden=true;
 $("#micButton").click();
});
$("#vpSend").addEventListener("click",async()=>{
 const draft=state.voiceDraft;if(!draft)return;
 const btn=$("#vpSend");btn.disabled=true;btn.textContent="در حال آماده‌سازی…";
 try{
  let dataUrl=draft.dataUrl;
  const[a,b]=vpBounds();
  const trimmed=(a>0.02||b<0.98);
  if(trimmed&&typeof AudioContext!=="undefined"){const out=await trimAudioDataUrl(draft.dataUrl,a,b);if(out)dataUrl=out}
  if(dataUrl.length>1000000){toast("ویس بعد از برش هم بزرگ است؛ کوتاه‌ترش کن.","error");return}
  state.pendingAttachment={kind:"audio",data:dataUrl,name:"voice-message."+draft.ext};
  state.voiceDraft=null;$("#voicePreviewBar").hidden=true;
  updateComposerExtras();
  toast("ویس آمادهٔ ارسال است.","success");
  await submitComposerSend();
 }catch(error){toast(messageFor(error),"error")}
 finally{btn.disabled=false;btn.textContent="ارسال ویس"}
});
async function trimAudioDataUrl(dataUrl,fromRatio,toRatio){
 try{
  const blob=await (await fetch(dataUrl)).blob();
  const ctx=new AudioContext();
  const buffer=await ctx.decodeAudioData(await blob.arrayBuffer());
  const sr=buffer.sampleRate;
  const start=Math.floor(buffer.duration*fromRatio)*sr;
  const end=Math.max(start+sr*0.3,Math.floor(buffer.duration*toRatio)*sr);
  const sliced=ctx.createBuffer(buffer.numberOfChannels,Math.min(end,buffer.length)-start,sr);
  for(let ch=0;ch<buffer.numberOfChannels;ch++)sliced.getChannelData(ch).set(buffer.getChannelData(ch).subarray(start,Math.min(end,buffer.length)));
  const dest=ctx.createMediaStreamDestination();
  const src=ctx.createBufferSource();src.buffer=sliced;src.connect(dest);
  const mime=MediaRecorder.isTypeSupported("audio/webm")?"audio/webm":"";
  const chunks=[];const rec=new MediaRecorder(dest.stream,mime?{mimeType:mime}:{});
  rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  const done=new Promise(res=>rec.onstop=res);
  rec.start();src.start();
  await new Promise(res=>setTimeout(res,(sliced.duration+0.3)*1000));
  rec.stop();await done;src.stop();ctx.close();
  const out=new Blob(chunks,{type:chunks[0]?.type||"audio/webm"});
  if(out.size<500)return null;
  return await new Promise(res=>{const r=new FileReader();r.onload=()=>res(r.result);r.readAsDataURL(out)});
 }catch(e){return null}
}
/* ---------- ارسال پیام ---------- */
$("#message").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();$("#form").requestSubmit()}});
$("#message").addEventListener("input",()=>{saveDraft();syncComposerMode()});
async function submitComposerSend(){
 const input=$("#message"),content=input.value.trim();
 if(!state.conversation&&!state.channel)return false;
 if(!content&&!state.pendingAttachment&&!state.pendingExtra)return false;
 const submit=$("#form button[type=submit]");submit.disabled=true;
 try{
  if(state.editingMessage){const m=state.editingMessage,url=m.channel?"/api/channels/"+m.channel+"/messages/"+m.id+"/":"/api/conversations/"+m.conversation+"/messages/"+m.id+"/";
   await api(url,{method:"PATCH",body:JSON.stringify({content})});clearInlineEdit();toast("پیام ویرایش شد.","success")}
  else{
   const payload={content};
   if(state.replyTo)payload.reply_to=state.replyTo.id;
   if(state.pendingAttachment)payload.attachment=state.pendingAttachment;
   if(state.pendingExtra)payload.extra=state.pendingExtra;
   if(state.channel)await api("/api/channels/"+state.channel+"/send/",{method:"POST",body:JSON.stringify(payload)});
   else await api("/api/conversations/"+state.conversation+"/send/",{method:"POST",body:JSON.stringify(payload)});
   resetReply();resetAttachment();
  }
  input.value="";saveDraft();syncComposerMode();
  if(state.channel)await loadChannelMessages();else await loadMessages();
  if(!state.channel)await loadConversations();
  return true;
 }finally{submit.disabled=false}
}
$("#form").addEventListener("submit",async e=>{
 e.preventDefault();
 try{await submitComposerSend()}catch(error){toast(messageFor(error),"error")}finally{$("#message").focus()}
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
function myPerm(perm){
 const server=state.activeServerData;if(!server)return false;
 if(server.is_owner)return true;
 const my=server.my_perms||{};
 if(my[perm])return true;
 const me=state.me;
 return (server.members||[]).some(mm=>mm.id===me?.id&&mm.is_admin);
}
function myRoleIds(server){
 const me=state.me;if(!me||!server)return [];
 const member=(server.members||[]).find(mm=>mm.id===me.id);
 return member?(member.role_ids||((member.role_id!=null)?[member.role_id]:[])).map(Number):[];
}
function canSendTopic(channel,server){
 if(!channel)return false;
 if(myPerm("manage_channels"))return true;
 if((channel.kind||"text")==="news")return myPerm("post_news");
 const roleKeys=myRoleIds(server).map(String);
 const denied=roleKeys.some(key=>channel.perm_overrides?.[key]?.send===false);
 if(denied)return false;
 return (channel.kind||"text")==="text";
}
function applyComposerForChannel(channel){
 const server=state.activeServerData;
 const kind=(channel.kind||"text");
 const canPost=kind==="stage"?false:canSendTopic(channel,server);
 $("#message").disabled=!canPost;const submit=$("#form button[type=submit]");if(submit)submit.disabled=!canPost;
 $$(".composer-tool").forEach(btn=>btn.disabled=!canPost);
 $("#message").placeholder=kind==="news"?"یک خبر بنویس…":(kind==="stage"?"چت صحنه…":"پیامت رو بنویس…");
 $("#composeHint").textContent=!canPost?(kind==="news"?"در تاپیک خبر فقط مدیرها می‌توانند بنویسند.":"روی استیج فقط صحبت‌کننده‌ها می‌توانند بنویسند؛ تو تماشاچی هستی و می‌توانی دست بلند کنی."):"Enter برای ارسال · Shift + Enter برای خط جدید";
 $("#composerWrap").classList.toggle("restricted",!canPost);
}
function openChannel(channel,server){
 stopStageStream();state.navigationToken++;clearInlineEdit();resetReply();resetAttachment();
 state.channel=channel.id;state.activeChannel=channel;state.conversation=null;state.currentMessages=[];
 $(".app-shell").classList.add("server-mode");$("#serverSidebar").hidden=false;$("#chat").classList.add("server-selected");
 $("#serverWelcome").hidden=true;$("#emptyChat").hidden=true;$("#composerWrap").hidden=channel.kind==="stage";$("#chat").classList.toggle("stage-layout",channel.kind==="stage");
 $$("#channelList .channel-link").forEach(button=>button.classList.toggle("active",Number(button.dataset.channelId)===Number(channel.id)));
 const title=server.name+" / "+channel.name;
 $("#sideTitle").textContent=server.name;$("#context").textContent=title;$("#contextType").textContent=channel.kind==="news"?"/ تاپیک خبر":(channel.kind==="stage"?"/ تاپیک استیج — صحنهٔ زنده":"/ تاپیک متنی");
 applyComposerForChannel(channel);
 const feedEl=$("#feed");feedEl.classList.toggle("news-feed",channel.kind==="news");feedEl.classList.toggle("stage-feed",channel.kind==="stage");
 $("#stageRoom").hidden=channel.kind!=="stage";
 if(channel.kind==="stage")renderStageSkeleton();
 setView("server");restoreDraft();loadChannelMessages();
}
/* ---------- اتاق استیج v2 (صحنهٔ واقعی: ویس زنده، دوربین، چت، کنترل مدیر) ---------- */
function renderStageSkeleton(){
 const room=$("#stageRoom");
 room.innerHTML='<div class="stage-main"><header class="stage-head"><span class="stage-live"><i></i> LIVE</span><div><b>Stage</b><small>فضای حضور و گفتگوی زنده اعضا</small></div><span class="stage-member-count" id="stageMemberCount">0 عضو حاضر</span></header>'
  +'<section class="stage-podium"><div class="stage-section-label">روی صحنه</div><div class="stage-speakers" id="stageSpeakers"><div class="stage-placeholder">صحنه خالی است؛ منتظر مدیرها…</div></div></section>'
  +'<div class="stage-camera" id="stageCamera" hidden><img id="stageCameraFrame" alt="تصویر زنده صحنه"><span class="stage-camera-tag">LIVE CAMERA</span></div>'
  +'<section class="stage-audience-panel"><div class="stage-section-label">اعضای آنلاین</div><div class="stage-audience" id="stageAudience"></div></section>'
  +'<div class="stage-hands" id="stageHands"></div><div class="stage-controls" id="stageControls"></div></div>'
  +'<aside class="stage-chat"><header><b>گفتگوی استیج</b><small>پیام‌های کوتاه اعضا</small></header><div class="stage-chat-note" id="stageChatNote" hidden></div><div class="stage-chat-row"><input id="stageChatInput" maxlength="4000" placeholder="پیام بنویس…"><button type="button" class="primary-button" id="stageChatSend" aria-label="ارسال پیام">ارسال</button></div></aside>';
 $("#stageChatSend").addEventListener("click",sendStageChat);
 $("#stageChatInput").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();sendStageChat()}});
}
function renderStageChatMessages(messages){
 const log=$("#stageChatLog");if(!log)return;const rows=(messages||[]).slice(-30);log.innerHTML=rows.map(m=>'<div class="stage-chat-message"><b>'+escapeHTML(m.sender?.display_name||m.sender?.username||"عضو")+"</b><p>"+escapeHTML(m.content||"")+"</p></div>").join("");log.scrollTop=log.scrollHeight;
}
async function sendStageChat(){
 const input=$("#stageChatInput");const content=input.value.trim();if(!content)return;
 try{await api("/api/channels/"+state.channel+"/send/",{method:"POST",body:JSON.stringify({content})});input.value="";await loadChannelMessages()}
 catch(error){toast(messageFor(error),"error")}
}
function applyStageComposer(stage){
 const can=stage.can_speak_text;
 $("#stageChatInput").disabled=!can;$("#stageChatSend").disabled=!can;
 const note=$("#stageChatNote");
 if(note){note.hidden=!!can;note.textContent="چت صحنه توسط مدیر بسته شده است."}
}
function updateStageRoom(stage){
 const room=$("#stageRoom");if(!room)return;
 if(!stage){room.hidden=true;stopStageStream();return}
 room.hidden=false;
 const manage=stage.can_manage,meId=state.me?.id;
 const speakers=stage.speakers||[],hands=stage.hands||[];
 const speakersEl=$("#stageSpeakers");
 speakersEl.innerHTML=speakers.length?"":"<div class='stage-placeholder'>هنوز کسی روی صحنه نیست.</div>";
 const members=stage.audience||[];
 $("#stageMemberCount").textContent=faNum(members.length+speakers.length)+" نفر در استیج";
 $("#stageAudience").innerHTML=members.map(m=>'<div class="stage-audience-member">'+(m.avatar_data?'<img src="'+m.avatar_data+'" alt="">':'<span>'+escapeHTML((m.display_name||m.username||"?").slice(0,1).toUpperCase())+'</span>')+'<b>'+escapeHTML(m.display_name||m.username)+'</b>'+(m.online?'<i class="presence-dot"></i>':'<i class="presence-dot off"></i>')+'</div>').join("")||'<div class="stage-placeholder">هنوز عضوی در فهرست نیست.</div>';
 speakers.forEach((sp,i)=>{
  const lead=i===0;
  const card=document.createElement("div");card.className="stage-speaker"+(lead?" lead":"")+(sp.id===meId?" me":"")+(sp.muted?" muted":"");card.style.animationDelay=(i*60)+"ms";
  const tools=[];
  if(manage&&sp.id!==meId){
   tools.push('<button type="button" class="stage-ctl'+(sp.muted?" on":"")+'" data-stage-mute="'+sp.id+'" title="'+(sp.muted?"وصل کردن میکروفون":"قطع کردن ویس")+'">'+(sp.muted?"میکروفون قطع":"میکروفون فعال")+"</button>");
   tools.push('<button type="button" class="stage-kick" data-stage-remove="'+sp.id+'" title="پایین آوردن از صحنه">✕</button>');
  }
  card.innerHTML='<span class="speaker-orb">'+(sp.avatar_data?'<img src="'+sp.avatar_data+'" alt="">':escapeHTML((sp.display_name||sp.username||"?").slice(0,1).toUpperCase()))+'</span><span class="speaker-live-bars"><i></i><i></i><i></i><i></i><i></i></span><b>'+escapeHTML(sp.display_name||sp.username)+"</b><small>"+(lead?"مدیر صحنه":"روی صحنه")+(sp.muted?" · بی‌صدا":"")+"</small>"+tools.join("");
  speakersEl.append(card);
 });
 const cameraBox=$("#stageCamera");
 if(stage.camera_user){cameraBox.hidden=false;cameraBox.dataset.camUser=stage.camera_user.id;
  if(!$("#stageCameraFrame").dataset.live)$("#stageCameraFrame").alt="دوربین "+(stage.camera_user.display_name||stage.camera_user.username);
 }else{cameraBox.hidden=true;delete cameraBox.dataset.camUser;$("#stageCameraFrame").removeAttribute("src")}
 const handsEl=$("#stageHands");
 handsEl.innerHTML=hands.length?'<div class="hands-title">درخواست‌های حضور روی صحنه</div>':"";
 hands.forEach(hp=>{
  const chip=document.createElement("span");chip.className="hand-chip";
  chip.innerHTML=(hp.avatar_data?'<img src="'+hp.avatar_data+'" alt="">':"")+'<b>'+escapeHTML(hp.display_name||hp.username)+"</b>"+(manage?'<button type="button" class="hand-invite" data-stage-invite="'+hp.id+'">دعوت به صحنه ←</button>':"");
  handsEl.append(chip);
 });
 const controls=$("#stageControls");controls.innerHTML="";
 if(stage.am_on_stage){
  const micBtn=document.createElement("button");micBtn.type="button";micBtn.className="secondary-button stage-cta"+(state.stageStream.micMuted?" danger":"");
  micBtn.textContent=state.stageStream.micMuted?"وصل کردن میکروفون":"قطع کردن میکروفون";
  micBtn.addEventListener("click",()=>toggleStageMic());
  controls.append(micBtn);
  const camBtn=document.createElement("button");camBtn.type="button";camBtn.className="secondary-button stage-cta";
  const camActive=stage.camera_user&&stage.camera_user.id===meId;
  camBtn.textContent=camActive?"خاموش کردن دوربین":"روشن کردن دوربین";
  camBtn.addEventListener("click",()=>stageAction(camActive?"camera_off":"camera_on"));
  controls.append(camBtn);
  const leave=document.createElement("button");leave.type="button";leave.className="primary-button stage-cta leave";leave.textContent="ترک صحنه";
  leave.addEventListener("click",()=>stageAction("leave"));controls.append(leave);
 }else if(stage.can_join){
  const join=document.createElement("button");join.type="button";join.className="primary-button stage-cta";join.textContent="رفتن روی صحنه";
  join.addEventListener("click",()=>stageAction("join"));controls.append(join);
 }else{
  const hand=document.createElement("button");hand.type="button";hand.className="secondary-button stage-cta";
  hand.textContent=stage.my_hand?"پایین آوردن دست":"بلند کردن دست";
  hand.addEventListener("click",()=>stageAction(stage.my_hand?"hand_down":"hand_up"));controls.append(hand);
 }
 if(manage){
  const lock=document.createElement("button");lock.type="button";lock.className="secondary-button stage-cta"+(stage.chat_locked?" danger":"");
  lock.textContent=stage.chat_locked?"باز کردن چت صحنه":"بستن چت صحنه";
  lock.addEventListener("click",()=>stageAction(stage.chat_locked?"unlock_chat":"lock_chat"));
  controls.append(lock);
 }
 applyStageComposer(stage);
 ensureStageStream(stage);
}
async function stageAction(action,userId){
 try{
  await api("/api/channels/"+state.channel+"/stage/",{method:"POST",body:JSON.stringify(userId?{action,user_id:userId}:{action})});
  if(action==="camera_on")startStageCamera();else if(action==="camera_off")stopStageCamera();
  await loadChannelMessages();
 }catch(error){toast(messageFor(error),"error")}
}
document.addEventListener("click",e=>{
 const invite=e.target.closest("[data-stage-invite]");
 if(invite){stageAction("invite_speaker",Number(invite.dataset.stageInvite));return}
 const kick=e.target.closest("[data-stage-remove]");
 if(kick){stageAction("remove_speaker",Number(kick.dataset.stageRemove));return}
 const mute=e.target.closest("[data-stage-mute]");
 if(mute){const sp=(state.stageSpeakers||[]).find(s=>s.id===Number(mute.dataset.stageMute));stageAction(sp&&sp.muted?"unmute":"mute",Number(mute.dataset.stageMute))}
});
/* استریم زندهٔ صدا: چانک‌های ۲ثانیه‌ای + پخش صف‌شده */
function stopStageStream(){
 const s=state.stageStream;
 if(s.timer){clearInterval(s.timer);s.timer=null}
 if(s.recTimer){clearInterval(s.recTimer);s.recTimer=null}
 if(s.recorder&&s.recorder.state!=="inactive"){try{s.recorder.stop()}catch(e){}}
 s.recorder=null;
 stopStageCamera();
 if(s.micStream){try{s.micStream.getTracks().forEach(t=>t.stop())}catch(e){}}
 s.micStream=null;s.queue=[];s.playing=false;s.lastSeq=0;s.pendingChunks=[];state.stageSpeakers=state.stageSpeakers||[];
}
function stopStageCamera(){
 const s=state.stageStream;
 if(s.camTimer){clearInterval(s.camTimer);s.camTimer=null}
 if(s.camStream){try{s.camStream.getTracks().forEach(t=>t.stop())}catch(e){}}
 s.camStream=null;
}
async function ensureStageStream(stage){
 const s=state.stageStream;
 if(!state.channel)return;
 const meId=state.me?.id;
 const amSpeaker=stage.am_on_stage&&stage.can_manage!==undefined;
 const shouldRecord=stage.am_on_stage&&!stage.am_muted;
 if(shouldRecord&&!s.recorder)startStageRecording();
 if((!shouldRecord||(stage.am_on_stage&&stage.am_muted))&&s.recorder)stopStageRecording();
 const shouldPoll=!s.timer;
 if(shouldPoll){s.timer=setInterval(()=>{if(state.channel&&state.activeChannel&&(state.activeChannel.kind||"text")==="stage")pollStageStream();else stopStageStream()},1000);pollStageStream()}
 const cam=stage.camera_user;
 const myCam=cam&&cam.id===meId;
 if(myCam&&!s.camTimer)startStageCamera();
 if(!myCam&&s.camTimer)stopStageCamera();
 state.stageSpeakers=stage.speakers||[];
}
async function pollStageStream(){
 if(!state.channel)return;
 try{
  const d=await api("/api/channels/"+state.channel+"/messages/?stream_after="+state.stageStream.lastSeq);
  if(d.stage){updateStageRoom(d.stage);showStageFrame(d.stage.frame);if(state.activeChannel&&(state.activeChannel.kind||"text")!=="stage")return}
  const rows=state.currentMessages;
  if(d.messages&&d.messages.length&&rows.length&&d.messages[d.messages.length-1].id!==rows[rows.length-1].id){
   const known=new Set(rows.map(m=>m.id));
   const fresh=d.messages.filter(m=>!known.has(m.id));
   if(fresh.length){drawMessages(d.messages);if(d.stage)renderStageChatMessages(d.messages)}
  }
  const chunks=(d.stage&&d.stage.stream)||[];
  const meId=state.me?.id;
  chunks.forEach(c=>{if(c.seq>state.stageStream.lastSeq){state.stageStream.lastSeq=c.seq;if(c.user_id!==meId)state.stageStream.queue.push(c.data)}});
  playStageQueue();
 }catch(e){}
}
function playStageQueue(){
 const s=state.stageStream;
 if(s.playing||!s.queue.length)return;
 s.playing=true;
 const data=s.queue.shift();
 const audio=new Audio(data);
 audio.volume=0.95;
 audio.addEventListener("ended",()=>{s.playing=false;playStageQueue()});
 audio.addEventListener("error",()=>{s.playing=false;playStageQueue()});
 audio.play().catch(()=>{s.playing=false});
}
function startStageRecording(){
 const s=state.stageStream;
 if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==="undefined")return;
 navigator.mediaDevices.getUserMedia({audio:true}).then(stream=>{
  s.micStream=stream;
  const mime=MediaRecorder.isTypeSupported("audio/webm")?"audio/webm":"";
  const recorder=new MediaRecorder(stream,mime?{mimeType:mime}:{});
  s.recorder=recorder;
  recorder.ondataavailable=async e=>{
   if(!e.data||!e.data.size)return;
   if(state.stageStream.micMuted)return;
   const reader=new FileReader();
   reader.onload=async()=>{
    if(reader.result.length>200000)return;
    try{await api("/api/channels/"+state.channel+"/stage/stream/",{method:"POST",body:JSON.stringify({kind:"audio",data:reader.result})})}catch(err){}
   };
   reader.readAsDataURL(e.data);
  };
  recorder.start(2000);
  toast("صدای زندهٔ تو روی صحنه پخش می‌شود.","success");
 }).catch(()=>toast("دسترسی به میکروفون داده نشد.","error"));
}
function stopStageRecording(){
 const s=state.stageStream;
 if(s.recorder&&s.recorder.state!=="inactive"){try{s.recorder.stop()}catch(e){}}
 s.recorder=null;
 if(s.micStream){try{s.micStream.getTracks().forEach(t=>t.stop())}catch(e){}}
 s.micStream=null;
}
function toggleStageMic(){
 state.stageStream.micMuted=!state.stageStream.micMuted;
 if(state.stageStream.micMuted){stopStageRecording();toast("ویس تو روی صحنه قطع شد.","info")}
 else{startStageRecording();toast("ویس تو وصل شد.","success")}
 loadChannelMessages();
}
function startStageCamera(){
 const s=state.stageStream;
 if(s.camTimer||!navigator.mediaDevices?.getUserMedia)return;
 navigator.mediaDevices.getUserMedia({video:true}).then(stream=>{
  s.camStream=stream;
  const video=document.createElement("video");video.srcObject=stream;video.muted=true;video.play();
  s.camVideo=video;
  s.camTimer=setInterval(()=>{
   if(!state.channel||!s.camVideo)return;
   const canvas=document.createElement("canvas");canvas.width=480;canvas.height=270;
   const ctx=canvas.getContext("2d");
   try{ctx.drawImage(s.camVideo,0,0,canvas.width,canvas.height)}catch(e){return}
   const data=canvas.toDataURL("image/jpeg",0.55);
   if(data.length>150000)return;
   api("/api/channels/"+state.channel+"/stage/stream/",{method:"POST",body:JSON.stringify({kind:"frame",data})}).catch(()=>{});
  },650);
 }).catch(()=>toast("دسترسی به دوربین داده نشد.","error"));
}
function renderServerInfo(server){
 const image=$("#serverProfileImage"),fallback=$("#serverProfileFallback");
 if(server.image_data){image.src=server.image_data;image.hidden=false;fallback.hidden=true}else{image.hidden=true;fallback.hidden=false;fallback.textContent=(server.name||"S").slice(0,1).toUpperCase()}
 $("#serverProfileName").textContent=server.name||"سرور";$("#serverProfileDescription").textContent=server.description||"این سرور هنوز توضیحی ندارد.";
 $("#serverProfileCount").textContent=faNum(server.member_count)+" عضو";$("#serverOnlineCount").textContent=faNum(server.online_count)+" آنلاین";
 const canOpen=server.is_owner||myPerm("manage_roles")||myPerm("manage_members")||myPerm("manage_reactions")||myPerm("manage_channels");
 $("#serverOwnerSettings").hidden=!canOpen;
 $("#serverOwnerSettings").onclick=()=>openServerSettings();
 renderSidebarMembers(server);
}
function renderSidebarMembers(server){
 const wrap=$("#sidebarMembers");if(!wrap)return;
 const canManage=myPerm("manage_members");
 wrap.hidden=false;
 $("#sidebarMembersCount").textContent=faNum(server.online_count)+" / "+faNum(server.member_count)+" آنلاین";
 const list=$("#sidebarMemberList");list.innerHTML="";
 (server.members||[]).forEach(m=>{
  const row=document.createElement("button");row.type="button";row.className="sidebar-member"+(m.online?" online":"");
  row.innerHTML='<i class="sm-avatar">'+(m.avatar_data?'<img src="'+m.avatar_data+'" alt="">':escapeHTML((m.display_name||m.username||"?").slice(0,1).toUpperCase()))+"</i><span><b>"+escapeHTML(m.display_name||m.username)+"</b>"+((m.role_names||[]).length?'<small style="color:'+escapeHTML(m.role_color||"var(--muted)")+'">'+escapeHTML(m.role_names.join(" · "))+"</small>":(m.role_name?'<small style="color:'+escapeHTML(m.role_color||"var(--muted)")+'">'+escapeHTML(m.role_name)+"</small>":""))+"</span>"+(m.role==="owner"?'<em class="sm-owner">👑</em>':"")+(m.online?'<i class="presence-dot"></i>':'<i class="presence-dot off"></i>');
  row.addEventListener("click",()=>openUserProfile(m.id));
  row.addEventListener("contextmenu",e=>{
   e.preventDefault();
   if(!canManage){openUserProfile(m.id);return}
   state.contextMember=m;showContextMenu($("#memberMenu"),e.clientX,e.clientY);
  });
  row.addEventListener("touchstart",e=>{const t=e.touches[0];if(!canManage)return;state.longPressTimer=setTimeout(()=>{state.contextMember=m;showContextMenu($("#memberMenu"),t.clientX,t.clientY)},550)},{passive:true});
  ["touchend","touchcancel","touchmove"].forEach(type=>row.addEventListener(type,()=>clearTimeout(state.longPressTimer),{passive:true}));
  list.append(row);
 });
}
/* ---------- پلیر موزیک ---------- */
function ensureMusicAudio(){
 if(!state.music.audio){
  const audio=new Audio();audio.addEventListener("ended",()=>playNextMusic());
  audio.addEventListener("timeupdate",()=>{
   if(audio.duration){$("#mpProgress").style.width=(audio.currentTime/audio.duration*100)+"%";$("#mpTime").textContent=fmtDuration(Math.round(audio.currentTime))}
  });
  state.music.audio=audio;
 }
 return state.music.audio;
}
function musicQueue(){return state.currentMessages.filter(m=>m.extra&&m.extra.type==="music")}
function playMusicTrack(m){
 if(!m.attachment||!m.attachment.data)return;
 const queue=musicQueue();const idx=queue.findIndex(x=>x.id===m.id);
 state.music.queue=queue;state.music.index=idx;
 const audio=ensureMusicAudio();
 audio.src=m.attachment.data;audio.play().catch(()=>toast("پخش این موزیک ممکن نشد.","error"));
 $("#mpTitle").textContent=m.extra.title||"بدون عنوان";$("#mpArtist").textContent=m.extra.artist||"";
 $("#mpPlay").textContent="❚❚";$("#musicPlayer").hidden=false;
}
function playNextMusic(){
 const queue=state.music.queue;if(!queue.length)return;
 const next=state.music.index+1>=queue.length?0:state.music.index+1;
 state.music.index=next;playMusicTrack(queue[next]);
}
$("#mpPlay").addEventListener("click",()=>{const audio=state.music.audio;if(!audio)return;if(audio.paused){audio.play();$("#mpPlay").textContent="❚❚"}else{audio.pause();$("#mpPlay").textContent="▶"}});
$("#mpClose").addEventListener("click",()=>{const audio=state.music.audio;if(audio){audio.pause();audio.removeAttribute("src")}$("#musicPlayer").hidden=true});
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
function openTopicPermsModal(channel,server){
 const overrides=channel.perm_overrides||{};
 const roles=server.roles||[];
 const rows=roles.map(r=>{
  const o=overrides[String(r.id)]||{};
  const viewVal=o.view===false?"deny":"allow",sendVal=o.send===false?"deny":"allow";
  return '<div class="perm-role-row" data-role-id="'+r.id+'"><i class="ss-role-dot" style="background:'+escapeHTML(r.color)+'"></i><b style="color:'+escapeHTML(r.color)+'">'+escapeHTML(r.name)+'</b>'+
   '<label><span>دیدن</span><select class="perm-view"><option value="allow"'+(viewVal==="allow"?" selected":"")+'>مجاز</option><option value="deny"'+(viewVal==="deny"?" selected":"")+'>غیرمجاز</option></select></label>'+
   '<label><span>پیام دادن</span><select class="perm-send"><option value="allow"'+(sendVal==="allow"?" selected":"")+'>مجاز</option><option value="deny"'+(sendVal==="deny"?" selected":"")+'>غیرمجاز</option></select></label></div>';
 }).join("");
 showModal({title:"دسترسی‌های تاپیک «"+channel.name+"»",description:"برای هر نقش مشخص کن بتواند تاپیک را ببیند یا در آن پیام بدهد (مانند تنظیمات Discord).",submit:"ذخیره دسترسی‌ها",fields:[]});
 $("#modalFields").innerHTML=rows||'<div class="ss-empty">اول یک نقش بساز تا بتوانی دسترسی تعیین کنی.</div>';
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
 else if(action==="perms"){state.modal={mode:"topic-perms"};openTopicPermsModal(channel,server)}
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
/* ---------- منوی راست‌کلیک اعضا (نقش / کیک / بن) ---------- */
document.addEventListener("click",e=>{if(!e.target.closest("#memberMenu"))$("#memberMenu").hidden=true});
$("#memberMenu").addEventListener("click",async e=>{
 const action=e.target.closest("[data-member-action]")?.dataset.memberAction;
 const member=state.contextMember;if(!action||!member)return;
 $("#memberMenu").hidden=true;
 const server=state.activeServerData;
 if(action==="profile"){openUserProfile(member.id);return}
 if(!myPerm("manage_members")){toast("اجازهٔ مدیریت اعضا را نداری.","error");return}
 if(action==="role"){
  state.modal={mode:"member-role",membershipId:member.membership_id,memberName:member.display_name||member.username};
  const assigned=(member.role_ids||((member.role_id!=null)?[member.role_id]:[])).map(Number);
  showModal({title:"نقش‌های "+(member.display_name||member.username),description:"می‌توانی چند نقش را هم‌زمان برای این عضو فعال کنی.",submit:"ذخیره نقش‌ها",fields:[]});
  $("#modalFields").innerHTML='<div class="ss-role-multi-options ss-role-modal-options">'+(server.roles||[]).map(r=>'<label><input type="checkbox" data-modal-role="'+r.id+'" '+(assigned.includes(Number(r.id))?"checked":"")+'><span style="color:'+escapeHTML(r.color)+'">'+escapeHTML(r.name)+'</span></label>').join("")+'</div>';
 }
 else if(action==="kick"){
  state.modal={mode:"member-kick",membershipId:member.membership_id};
  showModal({title:"کیک از سرور",description:"«"+(member.display_name||member.username)+"» از سرور حذف می‌شود؛ بعداً می‌تواند دوباره با لینک دعوت بیاید.",submit:"کیک کن",fields:[]});
 }
 else if(action==="ban"){
  state.modal={mode:"member-ban",membershipId:member.membership_id};
  showModal({title:"بن از سرور",description:"«"+(member.display_name||member.username)+"» برای همیشه از سرور بن می‌شود و با لینک دعوت هم نمی‌تواند بیاید.",submit:"بن کن",fields:[{name:"reason",label:"دلیل بن (اختیاری)",max:180,placeholder:"مثلاً تخلف از قوانین"}]});
 }
});
/* ---------- پنجره تنظیمات سرور ---------- */
function switchSSTab(tab){$$("[data-ss-tab]").forEach(b=>b.classList.toggle("active",b.dataset.ssTab===tab));$$("[data-ss-panel]").forEach(p=>p.hidden=p.dataset.ssPanel!==tab)}
$$("[data-ss-tab]").forEach(b=>b.addEventListener("click",()=>switchSSTab(b.dataset.ssTab)));
function closeServerSettings(){if(!$("#serverSettingsBackdrop")||$("#serverSettingsBackdrop").hidden)return;$("#serverSettingsBackdrop").hidden=true;state.ssImage=""}
$("#serverSettingsClose").addEventListener("click",closeServerSettings);
$("#serverSettingsBackdrop").addEventListener("click",e=>{if(e.target===$("#serverSettingsBackdrop"))closeServerSettings()});
function openServerSettings(){
 const server=state.activeServerData;if(!server)return;
 if(!(server.is_owner||myPerm("manage_roles")||myPerm("manage_members")||myPerm("manage_reactions")||myPerm("manage_channels"))){toast("به تنظیمات سرور دسترسی نداری.","error");return}
 state.ssImage=server.image_data||"";
 $("#ssServerName").textContent=server.name;
 renderSSGeneral(server);renderSSInvite(server);renderSSRoles(server);renderSSMembers(server);renderSSReactions(server);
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
 const canManage=myPerm("manage_roles");
 const PERM_LABELS={manage_channels:"مدیریت تاپیک‌ها",manage_roles:"مدیریت نقش‌ها",manage_members:"مدیریت اعضا",manage_stage:"مدیریت استیج",post_news:"نوشتن در تاپیک خبر",manage_reactions:"محدودسازی ری‌اکشن‌ها"};
 const permsGrid=r=>'<div class="ss-perms-grid">'+Object.keys(PERM_LABELS).map(k=>'<label class="ss-perm-cell"><input type="checkbox" data-perm-key="'+k+'"'+((r.perms||{})[k]?" checked":"")+'><span>'+PERM_LABELS[k]+"</span></label>").join("")+"</div>";
 if(state.editingRoleId!=null&&!roles.some(r=>r.id===state.editingRoleId))state.editingRoleId=null;
 panel.innerHTML='<header class="ss-panel-head"><div><b>نقش‌ها و شخصی‌سازی</b><small>نقش بساز، رنگ و نامش را عوض کن، جابجا کن و اختیار مدیر بده.</small></div><span class="ss-pill">'+roles.length+" نقش</span></header>"+
 '<div class="ss-role-list" id="ssRoleList">'+(roles.length?roles.map(r=>{
   if(canManage&&state.editingRoleId===r.id){
    return '<div class="ss-role-row editing" data-role-id="'+r.id+'"><form class="ss-role-editor" data-role-edit="'+r.id+'">'+
    '<label class="field"><span>نام نقش</span><input name="name" maxlength="40" value="'+escapeHTML(r.name)+'"></label>'+
    '<div class="ss-color-row">'+ROLE_COLORS.map(c=>'<button type="button" class="ss-color-swatch'+(c===r.color?" active":"")+'" data-color-value="'+c+'" style="background:'+c+'"></button>').join("")+'</div>'+
    '<label class="ss-switch-row"><input type="checkbox" name="is_admin"'+(r.is_admin?" checked":"")+'><span><b>اختیارات کامل مدیر</b><small>همهٔ دسترسی‌ها را یکجا فعال می‌کند</small></span></label>'+
    permsGrid(r)+
    '<div class="ss-role-editor-actions"><button type="button" class="text-button" data-role-cancel>انصراف</button><button type="submit" class="primary-button">ذخیره نقش</button></div></form></div>';
   }
   return '<div class="ss-role-row" data-role-id="'+r.id+'"><i class="ss-role-dot" style="color:'+escapeHTML(r.color)+';background:'+escapeHTML(r.color)+'"></i><div class="ss-role-info"><b style="color:'+escapeHTML(r.color)+'">'+escapeHTML(r.name)+'</b><small>'+(r.is_admin?"اختیارات کامل مدیر":((r.perms&&Object.keys(r.perms).filter(k=>r.perms[k]).length)?Object.keys(r.perms).filter(k=>r.perms[k]).map(k=>PERM_LABELS[k]).join(" · "):"نقش معمولی"))+'</small></div>'+
   (canManage?'<div class="ss-role-tools"><button type="button" class="ss-role-move" data-role-up="'+r.id+'" title="بالا">▲</button><button type="button" class="ss-role-move" data-role-down="'+r.id+'" title="پایین">▼</button><button type="button" class="ss-role-edit" data-role-edit-btn="'+r.id+'">ویرایش</button><button type="button" class="ss-role-delete" data-role-del="'+r.id+'" title="حذف نقش">✕</button></div>':"")+"</div>";
  }).join(""):'<div class="ss-empty">هنوز نقشی ساخته نشده؛ اولین نقش را بساز.</div>')+"</div>"+
 (canManage?'<div class="ss-role-create"><b>ساخت نقش تازه</b><div class="ss-role-form"><label class="field"><span>نام نقش</span><input id="ssRoleName" maxlength="40" placeholder="مثلاً بازی‌راهبر"></label><div class="ss-color-row" id="ssRoleColors">'+ROLE_COLORS.map(c=>'<button type="button" class="ss-color-swatch'+(c===state.ssRoleColor?" active":"")+'" data-color-value="'+c+'" style="background:'+c+'"></button>').join("")+'</div><label class="ss-switch-row"><input id="ssRoleAdmin" type="checkbox"><span><b>اختیارات کامل مدیر</b><small>دسترسی به همهٔ بخش‌های مدیریتی</small></span></label><div class="ss-perms-grid" id="ssRolePerms">'+Object.keys(PERM_LABELS).map(k=>'<label class="ss-perm-cell"><input type="checkbox" data-perm-key="'+k+'"><span>'+PERM_LABELS[k]+"</span></label>").join("")+'</div><button class="primary-button" id="ssRoleCreate" type="button">＋ ساخت نقش</button></div></div>':"");
 if(canManage){
  const selectedColor=state.ssRoleColor;
  panel.querySelectorAll(".ss-color-swatch").forEach(sw=>sw.addEventListener("click",()=>{state.ssRoleColor=sw.dataset.colorValue;sw.closest(".ss-color-row").querySelectorAll(".ss-color-swatch").forEach(s=>s.classList.toggle("active",s===sw))}));
  $("#ssRoleCreate").addEventListener("click",async()=>{
   const name=$("#ssRoleName").value.trim();
   if(name.length<2){toast("نام نقش باید حداقل ۲ نویسه باشد.","error");return}
   try{await api("/api/servers/"+state.activeServer+"/roles/",{method:"POST",body:JSON.stringify({name,color:state.ssRoleColor,is_admin:$("#ssRoleAdmin").checked,perms:collectPerms($("#ssRolePerms"))})});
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
    await api("/api/servers/"+state.activeServer+"/roles/"+roleId+"/",{method:"PATCH",body:JSON.stringify({name,color,is_admin:form.querySelector("[name=is_admin]").checked,perms:collectPerms(form)})});
    toast("نقش ذخیره شد.","success");state.editingRoleId=null;await refreshServerCache();renderSSRoles(state.activeServerData);
   }catch(error){toast(messageFor(error),"error")}
  }));
  panel.querySelectorAll("form[data-role-edit] .ss-color-swatch").forEach(sw=>sw.addEventListener("click",()=>{sw.closest(".ss-color-row").querySelectorAll(".ss-color-swatch").forEach(s=>s.classList.toggle("active",s===sw))}));
 }
}
function collectPerms(root){
 const out={};
 if(!root)return out;
 root.querySelectorAll('[data-perm-key]').forEach(cb=>{out[cb.dataset.permKey]=cb.checked});
 return out;
}
function renderSSMembers(server){
 const panel=$('[data-ss-panel="members"]');
 const members=server.members||[],roles=server.roles||[];
 const canManage=myPerm("manage_members");
 panel.innerHTML='<header class="ss-panel-head"><div><b>اعضا</b><small>'+faNum(server.member_count)+" نفر در سرور؛ هر عضو می‌تواند چند نقش هم‌زمان داشته باشد.</small></div><span class=\"ss-pill\">MEMBERS</span></header>"+
 '<div class="ss-member-list">'+members.map(m=>{
  const avatar=m.avatar_data?'<img src="'+m.avatar_data+'" alt="">':escapeHTML((m.display_name||m.username||"?").slice(0,1).toUpperCase());
  const assigned=(m.role_ids||((m.role_id!=null)?[m.role_id]:[])).map(Number);
  const badge=m.role==="owner"?'<em class="ss-member-owner">سازنده</em>':"";
  const controls=canManage&&m.role!=="owner"
   ?'<details class="ss-role-multi"><summary>'+ (assigned.length?faNum(assigned.length)+" نقش انتخاب‌شده":"انتخاب نقش‌ها")+'</summary><div class="ss-role-multi-options">'+roles.map(r=>'<label><input type="checkbox" data-member-role="'+r.id+'" '+(assigned.includes(Number(r.id))?"checked":"")+'><span style="color:'+escapeHTML(r.color)+'">'+escapeHTML(r.name)+'</span></label>').join("")+'</div><button type="button" class="text-button ss-role-apply" data-apply-roles="'+m.membership_id+'">ذخیره نقش‌ها</button></details>'
   :(m.role_names?.length?'<div class="ss-role-tags">'+m.role_names.map((name,i)=>'<em class="ss-role-tag" style="color:'+escapeHTML(m.role_colors?.[i]||"var(--muted)")+'">'+escapeHTML(name)+'</em>').join("")+'</div>':'<em class="ss-role-tag muted">عضو</em>');
  return '<div class="ss-member-row'+(m.online?" online":"")+'"><i class="ss-member-avatar">'+avatar+'</i><div class="ss-member-info"><b>'+escapeHTML(m.display_name||m.username)+'</b><small>@'+escapeHTML(m.username)+"</small></div>"+badge+controls+"</div>";
 }).join("")+"</div>"+
 (canManage&&(server.bans||[]).length?'<div class="ss-bans"><b>کاربران بن‌شده</b>'+(server.bans||[]).map(b=>'<div class="ss-ban-row"><span>@'+escapeHTML(b.username)+(b.reason?'<small> — '+escapeHTML(b.reason)+"</small>":"")+'</span><button type="button" class="text-button" data-unban-id="'+b.id+'">رفع بن</button></div>').join("")+"</div>":"");
 if(canManage){
  panel.querySelectorAll("[data-apply-roles]").forEach(button=>button.addEventListener("click",async()=>{
   const details=button.closest(".ss-role-multi");
   const role_ids=[...details.querySelectorAll('input[data-member-role]:checked')].map(input=>Number(input.dataset.memberRole));
   button.disabled=true;
   try{await api("/api/servers/"+state.activeServer+"/members/"+button.dataset.applyRoles+"/role/",{method:"PATCH",body:JSON.stringify({role_ids})});
    toast("نقش‌های عضو به‌روزرسانی شد.","success");await refreshServerCache();renderSSMembers(state.activeServerData);
   }catch(error){toast(messageFor(error),"error")}finally{button.disabled=false}
  }));
  panel.querySelectorAll("[data-unban-id]").forEach(btn=>btn.addEventListener("click",async()=>{
   try{await api("/api/servers/"+state.activeServer+"/bans/"+btn.dataset.unbanId+"/unban/",{method:"POST",body:"{}"});toast("بن برداشته شد.","success");await refreshServerCache();renderSSMembers(state.activeServerData)}catch(error){toast(messageFor(error),"error")}
  }));
 }
}
const REACTION_CHOICES=["👍","❤️","😂","😮","😢","🔥","🎉","👏","🤝","💯","⭐","🥳","😎","🙏","💪","🎮"];
function renderSSReactions(server){
 const panel=$('[data-ss-panel="reactions"]');
 const canManage=myPerm("manage_reactions");
 const allowed=server.allowed_reactions||[];
 panel.innerHTML='<header class="ss-panel-head"><div><b>محدودسازی ری‌اکشن‌ها</b><small>اگر همه انتخاب باشند هیچ محدودیتی نیست؛ با کنار گذاشتن هر ایموجی، فقط باقی مجاز می‌مانند.</small></div><span class="ss-pill">REACTIONS</span></header>'+
  '<div class="ss-reaction-grid">'+REACTION_CHOICES.map(e=>'<button type="button" class="ss-reaction-cell" data-reaction-emoji="'+e+'">'+e+"</button>").join("")+"</div>"+
  '<div class="ss-panel-actions"><small class="ss-reaction-state" id="ssReactionState">'+(allowed.length?faNum(allowed.length)+" ری‌اکشن مجاز است":"همهٔ ایموجی‌ها آزاد هستند")+"</small>"+(canManage?'<button class="primary-button" id="ssSaveReactions" type="button">ذخیره محدودیت‌ها</button>':"")+"</div>";
 const limited=allowed.length>0;
 const selected=new Set(limited?allowed:REACTION_CHOICES);
 panel.querySelectorAll("[data-reaction-emoji]").forEach(cell=>{
  const emoji=cell.dataset.reactionEmoji;
  cell.classList.toggle("selected",selected.has(emoji));
  cell.addEventListener("click",()=>{if(!canManage)return;if(selected.has(emoji)){selected.delete(emoji);cell.classList.remove("selected")}else{selected.add(emoji);cell.classList.add("selected")}});
 });
 if(canManage)$("#ssSaveReactions").addEventListener("click",async()=>{
  try{
   const list=[...selected];
   const all=REACTION_CHOICES.every(e=>selected.has(e));
   const d=await api("/api/servers/"+state.activeServer+"/reactions/",{method:"PATCH",body:JSON.stringify({allowed:all?[]:list})});
   state.activeServerData.allowed_reactions=d.allowed_reactions;
   const st=$("#ssReactionState");st.textContent=d.allowed_reactions.length?faNum(d.allowed_reactions.length)+" ری‌اکشن مجاز است":"همهٔ ایموجی‌ها آزاد هستند";
   toast("تنظیمات ری‌اکشن ذخیره شد.","success");
  }catch(error){toast(messageFor(error),"error")}
 });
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
  }else if(mode==="extra-poll"){
   const options=String(values.options||"").split("\n").map(x=>x.trim()).filter(Boolean).slice(0,10);
   if(!(values.question||"").trim()||options.length<2){showFormError("سوال و حداقل دو گزینه بنویس.");return}
   closeModal();state.pendingExtra={type:"poll",question:values.question.trim(),options};
   submitComposerSend().catch(error=>toast(messageFor(error),"error"));
  }else if(mode==="extra-raffle"){
   if(!(values.prize||"").trim()){showFormError("جایزهٔ قرعه‌کشی را بنویس.");return}
   const winnersCount=Math.max(1,Math.min(10,parseInt(values.winners_count||"1",10)||1));
   closeModal();state.pendingExtra={type:"raffle",prize:values.prize.trim(),winners_count:winnersCount};
   submitComposerSend().catch(error=>toast(messageFor(error),"error"));
  }else if(mode==="topic-perms"){
   const channel=state.contextTopic;
   const overrides={};
   $$('#modalFields .perm-role-row').forEach(row=>{
    const view=row.querySelector('.perm-view').value==='deny'?false:true;
    const send=row.querySelector('.perm-send').value==='deny'?false:true;
    if(!view||!send)overrides[row.dataset.roleId]={view,send};
   });
   await api("/api/servers/"+state.activeServer+"/channels/"+channel.id+"/",{method:"PATCH",body:JSON.stringify({perm_overrides:overrides})});
   closeModal();await refreshServerCache();
   const fresh=(state.servers||[]).find(s=>Number(s.id)===Number(state.activeServer));
   const updated=fresh?.channels.find(c=>c.id===channel.id);
   if(updated&&state.channel===channel.id){state.activeChannel=updated;applyComposerForChannel(updated)}
   toast("دسترسی‌های تاپیک ذخیره شد.","success");
  }else if(mode==="member-role"){
   const role_ids=[...$("#modalFields").querySelectorAll("[data-modal-role]:checked")].map(input=>Number(input.dataset.modalRole));
   await api("/api/servers/"+state.activeServer+"/members/"+state.modal.membershipId+"/role/",{method:"PATCH",body:JSON.stringify({role_ids})});
   closeModal();await refreshServerCache();toast("نقش‌های عضو ثبت شد.","success");
  }else if(mode==="member-kick"){
   await api("/api/servers/"+state.activeServer+"/members/"+state.modal.membershipId+"/kick/",{method:"POST",body:"{}"});
   closeModal();await refreshServerCache();toast("عضو از سرور کیک شد.","success");
  }else if(mode==="member-ban"){
   await api("/api/servers/"+state.activeServer+"/members/"+state.modal.membershipId+"/ban/",{method:"POST",body:JSON.stringify({reason:values.reason||""})});
   closeModal();await refreshServerCache();toast("عضو از سرور بن شد.","success");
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
 const badgeHTML=badgeStrip(state.profile?.badges||[]);
 const holder=$("#selfPreviewBadges"),settingsHolder=$("#profileBadgesSettings");
 if(holder)holder.innerHTML=badgeHTML;
 if(settingsHolder)settingsHolder.innerHTML=badgeHTML||'<small class="muted">هنوز نشانی دریافت نکرده‌ای.</small>';
}
async function openUserProfile(userId){
 try{
  const d=await api("/api/users/"+userId+"/profile/"),p=d.profile,root=$("#userProfileContent");
  state.badgeTarget=p;
  root.innerHTML='<div class="user-profile-banner" style="'+(p.banner_data?'background-image:url(&quot;'+p.banner_data+'&quot;)':"")+'"></div><div class="user-profile-main"><div class="user-profile-avatar'+(p.online?" online":"")+'">'+(p.avatar_data?'<img src="'+p.avatar_data+'" alt="">':escapeHTML((p.display_name||p.username||"?").slice(0,1).toUpperCase()))+'<i class="presence-dot'+(p.online?"":" off")+'"></i></div><div class="user-profile-name"><h2>'+escapeHTML(p.display_name||p.username)+(p.is_bot?'<span class="bot-tag profile-bot-tag">BOT</span>':"")+'</h2><span>@'+escapeHTML(p.username)+"</span></div>"+badgeStrip(p.badges)+'<div class="user-profile-bio">'+escapeHTML(p.bio||"هنوز توضیحی برای این پروفایل ثبت نشده.")+"</div>"+(p.status_text?'<div class="user-profile-status">'+escapeHTML(p.status_text)+"</div>":"")+"</div>";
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
async function loadDeveloperAccountState(){
 const badge=$("#developerAccountBadge"),activation=$("#developerActivationPanel"),active=$("#developerActivePanel");
 if(!badge||!activation||!active)return;
 badge.textContent="در حال بررسی…";badge.className="developer-status-badge";
 try{
  const data=await api("/api/developer/me/");
  const enabled=!!data.authenticated;
  badge.textContent=enabled?"فعال":"غیرفعال";badge.classList.toggle("is-active",enabled);
  activation.hidden=enabled;active.hidden=!enabled;
  if(data.developer?.username)$("#developerFuseUsername").textContent="@"+data.developer.username;
 }catch(error){badge.textContent="خطا در دریافت وضعیت";toast(messageFor(error),"error")}
}
$("#activateDeveloperAccount")?.addEventListener("click",async()=>{
 const button=$("#activateDeveloperAccount"),message=$("#developerActivationMessage");
 message.textContent="";
 if(!$("#developerTermsAccept").checked){message.textContent="برای فعال‌سازی باید شرایط و ضوابط را بپذیری.";return}
 button.disabled=true;button.textContent="در حال فعال‌سازی…";
 try{
  await api("/api/developer/register/",{method:"POST",body:JSON.stringify({terms_accepted:true,terms_version:"1.0"})});
  toast("حساب توسعه‌دهنده فعال شد.","success");await loadDeveloperAccountState();
 }catch(error){
  const messages={developer_terms_outdated:"شرایط به‌روزرسانی شده است؛ صفحه را تازه‌سازی کن.",developer_identity_conflict:"تطبیق شناسه حساب با یک پروفایل قدیمی ممکن نشد؛ با پشتیبانی تماس بگیر.",developer_account_disabled:"این حساب توسعه‌دهنده غیرفعال شده است."};
  message.textContent=messages[error.message]||messageFor(error);
 }finally{button.disabled=false;button.textContent="پذیرش شرایط و فعال‌سازی حساب توسعه‌دهنده"}
});
document.querySelectorAll("[data-settings-tab]").forEach(tab=>tab.addEventListener("click",()=>{const target=tab.dataset.settingsTab;document.querySelectorAll("[data-settings-tab]").forEach(x=>x.classList.toggle("active",x===tab));document.querySelectorAll("[data-settings-section]").forEach(section=>{section.hidden=section.dataset.settingsSection!==target});if(target==="wallet")loadWallet();if(target==="developer")loadDeveloperAccountState()}));
/* ---------- کیف پول تومانی ---------- */
async function loadWallet(){
 try{
  const d=await api("/api/wallet/");
  $("#walletBalance").textContent=faNum(d.balance);
  const presets=[[50000,"۵۰ هزار"],[100000,"۱۰۰ هزار"],[250000,"۲۵۰ هزار"],[500000,"۵۰۰ هزار"],[1000000,"۱ میلیون"]];
  $("#walletTopups").innerHTML=presets.map(([v,l])=>'<button type="button" class="wallet-topup-btn" data-topup="'+v+'"><b>+'+l+'</b><small>تومان</small></button>').join("");
  $("#walletTopups").querySelectorAll("[data-topup]").forEach(btn=>btn.addEventListener("click",async()=>{
   const b=btn;b.disabled=true;
   try{const r=await api("/api/wallet/topup/",{method:"POST",body:JSON.stringify({amount:Number(btn.dataset.topup)})});$("#walletBalance").textContent=faNum(r.balance);toast("کیف پول شارژ شد.","success");loadWallet()}
   catch(error){toast(messageFor(error),"error")}finally{b.disabled=false}
  }));
  const rows=(d.transactions||[]).map(t=>'<div class="wallet-tx"><span class="tx-glyph">＋</span><div><b>'+(t.note||"شارژ کیف پول")+'</b><small>'+new Date(t.created_at).toLocaleDateString("fa-IR")+" · "+time(t.created_at)+"</small></div><b class=\"tx-amount\">+"+faNum(t.amount)+" تومان</b></div>").join("");
  $("#walletTxList").innerHTML=rows||'<div class="ss-empty">هنوز تراکنشی ثبت نشده است.</div>';
 }catch(error){toast(messageFor(error),"error")}
}
["#username","#displayName","#bio","#statusText"].forEach(sel=>$(sel).addEventListener("input",renderSelfPreview));
$("#resetProfile").addEventListener("click",()=>{if(!state.profile)return;$("#username").value=state.profile.username||"";$("#displayName").value=state.profile.display_name||"";$("#bio").value=state.profile.bio||"";$("#statusText").value=state.profile.status_text||"";$("#bioCount").textContent=($("#bio").value.length).toLocaleString("fa-IR")+" از ۱۸۰ نویسه";applyAvatar(state.profile.avatar_data||"");applyBanner(state.profile.banner_data||"");$("#profileState").textContent="بازنشانی شد (ذخیره نشده)";$("#profileState").classList.add("dirty");renderSelfPreview()});
/* ---------- شروع ---------- */
try{state.collapsedSections=JSON.parse(localStorage.getItem("fuseSections")||"{}")||{}}catch(e){state.collapsedSections={}}
buildEmojiPicker();
loadServers();startPresence();setView("home");loadProfile();
const developerSettingsParams=new URLSearchParams(location.search);
if(developerSettingsParams.get("settings")==="developer"){
 setView("settings");
 const developerSettingsTab=$('[data-settings-tab="developer"]');
 if(developerSettingsTab)developerSettingsTab.click();
 history.replaceState(null,"",location.pathname);
}
(function(){
 const params=new URLSearchParams(location.search);
 const invite=params.get("invite");
 if(invite){joinServer(invite);history.replaceState(null,"",location.pathname)}
})();
})();
