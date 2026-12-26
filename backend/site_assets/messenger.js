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
 await loadConversations();restoreDraft();await loadMessages();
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
function openBadgesModal(){
 const catalog=(state.profile&&state.profile.badge_catalog)||[];
 const earnedIds=(state.badgeTarget&&state.badgeTarget.badges?state.badgeTarget.badges.map(b=>b.id):null)||(state.profile&&state.profile.badges?state.profile.badges.map(b=>b.id):[]);
 const list=$("#badgesList");
 list.innerHTML=catalog.map(b=>{
  const earned=earnedIds.includes(b.id);
  return '<button type="button" class="badge-card'+(earned?" earned":" locked")+'" style="--badge-from:'+b.from+';--badge-to:'+b.to+'"><i>'+(BADGE_ICONS[b.id]||"✦")+'</i><div><b>'+escapeHTML(b.label)+'</b><small>'+escapeHTML(b.desc)+'</small>'+(earned?'<em>داریش ✓</em>':'<em class="dim">قفل است</em>')+"</div></button>"}).join("");
 if(state.badgeTarget)$("#badgesModal h2").textContent="نشان‌های "+(state.badgeTarget.display_name||state.badgeTarget.username||"کاربر");
 else $("#badgesModal h2").textContent="نشان‌های تو";
 $("#badgesModal").hidden=false;
}
document.addEventListener("click",e=>{const t=e.target.closest("[data-badge-info]");if(t){openBadgesModal()}});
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
