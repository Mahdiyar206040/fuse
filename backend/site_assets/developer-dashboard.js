(()=> {
 const $=s=>document.querySelector(s);
 const dash=$("#dashboardView"),gate=$("#authView"),tokenModal=$("#tokenModal"),createModal=$("#createBotModal");
 const csrf=()=>{const m=document.cookie.match(/(?:^|; )csrftoken=([^;]*)/);return m?decodeURIComponent(m[1]):""};
 async function api(url,method="GET",body){
  const response=await fetch(url,{method,credentials:"same-origin",headers:{"Content-Type":"application/json","X-CSRFToken":csrf()},body:body===undefined?undefined:JSON.stringify(body)});
  let data={};try{data=await response.json()}catch{}
  if(!response.ok)throw new Error(data.error||"request_failed");
  return data;
 }
 let avatarData="",toastTimer=null;
 function notify(message){const el=$("#toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2800)}
 function showToken(token){$("#tokenValue").textContent=token;$("#copyState").textContent="";tokenModal.classList.remove("hidden")}
 function showGate(authenticated){
  gate.classList.remove("hidden");dash.classList.add("hidden");
  $("#gateTitle").textContent=authenticated?"یک مرحله تا شروع توسعه باقی مانده":"برای ورود به کنسول، ابتدا وارد FUSE شو";
  $("#gateDescription").textContent=authenticated?"فعال‌سازی Developer Account فقط از تنظیمات حساب FUSE انجام می‌شود. به تنظیمات برو، شرایط را بپذیر و سپس دوباره این صفحه را باز کن.":"برای استفاده از ابزارهای توسعه، ابتدا وارد حساب FUSE شو و حساب توسعه‌دهنده را از تنظیمات فعال کن.";
  $(".gate-link").textContent=authenticated?"رفتن به تنظیمات حساب FUSE ↗":"رفتن به FUSE ↗";
 }
 async function loadDashboard(){
  try{
   const me=await api("/api/developer/me/");
   if(!me.fuse_authenticated||!me.authenticated){showGate(!!me.fuse_authenticated);return}
   gate.classList.add("hidden");dash.classList.remove("hidden");
   $("#developerName").textContent="@"+(me.developer?.fuse_username||me.developer?.username||"");
   await loadBots();
  }catch(error){showGate(false)}
 }
 function createBotCard(bot){
  const card=document.createElement("article");card.className="bot-card";
  const top=document.createElement("div");top.className="bot-top";
  const avatar=document.createElement("div");avatar.className="bot-avatar";
  if(bot.avatar_data){const img=document.createElement("img");img.src=bot.avatar_data;img.alt="";avatar.append(img)}
  else avatar.textContent=(bot.name||"B").slice(0,1).toUpperCase();
  const title=document.createElement("div");title.className="bot-title";
  const h=document.createElement("h3");h.textContent=bot.name;
  const small=document.createElement("small");small.textContent="@"+bot.username;
  title.append(h,small);
  const state=document.createElement("span");state.className="state"+(bot.active?"":" off");state.textContent=bot.active?"فعال":"متوقف";
  top.append(avatar,title,state);
  const meta=document.createElement("div");meta.className="bot-meta";
  const servers=document.createElement("span");servers.textContent=bot.servers.length+" سرور متصل";
  const prefix=document.createElement("span");prefix.textContent="توکن · "+bot.token_prefix+"…";
  meta.append(servers,prefix);
  const footer=document.createElement("div");footer.className="bot-card-footer";
  const created=document.createElement("small");created.textContent="ساخته‌شده در "+new Date(bot.created_at).toLocaleDateString("fa-IR");
  const actions=document.createElement("div");actions.className="bot-actions";
  const regen=document.createElement("button");regen.type="button";regen.textContent="بازنشانی توکن";
  regen.addEventListener("click",async()=>{
   if(!confirm("توکن فعلی بلافاصله باطل می‌شود. ادامه می‌دهی؟"))return;
   regen.disabled=true;try{const result=await api("/api/developer/bots/"+bot.id+"/token/","POST",{});showToken(result.token);notify("توکن جدید ساخته شد.")}catch{notify("بازنشانی توکن انجام نشد.")}finally{regen.disabled=false}
  });
  const toggle=document.createElement("button");toggle.type="button";toggle.className=bot.active?"danger":"";toggle.textContent=bot.active?"توقف ربات":"فعال‌سازی";
  toggle.addEventListener("click",async()=>{
   toggle.disabled=true;try{await api("/api/developer/bots/"+bot.id+"/status/","POST",{active:!bot.active});await loadBots();notify("وضعیت ربات به‌روزرسانی شد.")}catch{notify("تغییر وضعیت انجام نشد.")}finally{toggle.disabled=false}
  });
  actions.append(regen,toggle);footer.append(created,actions);card.append(top,meta,footer);return card;
 }
 async function loadBots(){
  const data=await api("/api/developer/bots/"),grid=$("#botsGrid"),bots=data.bots||[];
  grid.replaceChildren();
  $("#totalBots").textContent=bots.length.toLocaleString("fa-IR");
  $("#activeBots").textContent=bots.filter(bot=>bot.active).length.toLocaleString("fa-IR");
  $("#totalServers").textContent=bots.reduce((sum,bot)=>sum+bot.servers.length,0).toLocaleString("fa-IR");
  if(!bots.length){const empty=document.createElement("div");empty.className="empty";empty.innerHTML="<b>هنوز رباتی نساخته‌ای</b><span>اولین رباتت را بساز و وارد دنیای توسعه FUSE شو.</span>";grid.append(empty);return}
  bots.forEach(bot=>grid.append(createBotCard(bot)));
 }
 function closeCreate(){createModal.classList.add("hidden")}
 $("#createBotBtn").addEventListener("click",()=>{avatarData="";$("#newBotAvatar").value="";$("#newBotAvatarPreview").textContent="B";$("#newBotAvatarPreview").style.backgroundImage="";$("#newBotName").value="";$("#newBotUsername").value="";$("#createBotError").textContent="";createModal.classList.remove("hidden");$("#newBotName").focus()});
 $("#closeCreateBot").addEventListener("click",closeCreate);$("#cancelCreateBot").addEventListener("click",closeCreate);
 $("#newBotName").addEventListener("input",()=>{if(!avatarData)$("#newBotAvatarPreview").textContent=($("#newBotName").value.trim()||"B").slice(0,1).toUpperCase()});
 $("#newBotAvatar").addEventListener("change",event=>{
  const file=event.target.files?.[0];if(!file)return;
  if(!["image/png","image/jpeg","image/webp"].includes(file.type)){notify("فرمت تصویر باید PNG، JPG یا WEBP باشد.");event.target.value="";return}
  if(file.size>4*1024*1024){notify("حجم تصویر باید کمتر از ۴ مگابایت باشد.");event.target.value="";return}
  const reader=new FileReader();reader.onload=()=>{
   const image=new Image();image.onload=()=>{
    const canvas=document.createElement("canvas"),scale=Math.min(1,256/Math.max(image.width,image.height));
    canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
    canvas.getContext("2d").drawImage(image,0,0,canvas.width,canvas.height);
    avatarData=canvas.toDataURL("image/jpeg",.82);
    $("#newBotAvatarPreview").textContent="";$("#newBotAvatarPreview").style.backgroundImage='url("'+avatarData+'")';
   };image.src=reader.result;
  };reader.readAsDataURL(file);
 });
 $("#createBotForm").addEventListener("submit",async event=>{
  event.preventDefault();const name=$("#newBotName").value.trim(),username=$("#newBotUsername").value.trim(),error=$("#createBotError"),button=$("#submitCreateBot");
  error.textContent="";
  if(!name||name.length>40){error.textContent="نام نمایشی باید بین ۱ تا ۴۰ نویسه باشد.";return}
  if(!/^[A-Za-z0-9_]{4,24}$/.test(username)){error.textContent="نام کاربری باید ۴ تا ۲۴ نویسه و فقط شامل حروف لاتین، عدد و زیرخط باشد.";return}
  button.disabled=true;button.textContent="در حال ساخت…";
  try{
   const result=await api("/api/developer/bots/create/","POST",{name,username,avatar_data:avatarData});
   closeCreate();showToken(result.token);await loadBots();notify("ربات با موفقیت ساخته شد.");
  }catch(err){
   const messages={invalid_bot_username:"نام کاربری ربات معتبر نیست.",bot_username_taken:"این نام کاربری قبلاً استفاده شده است.",invalid_bot_avatar:"تصویر انتخاب‌شده معتبر نیست."};
   error.textContent=messages[err.message]||"ساخت ربات انجام نشد؛ دوباره تلاش کن.";
  }finally{button.disabled=false;button.textContent="ساخت ربات و دریافت توکن"}
 });
 function closeToken(){tokenModal.classList.add("hidden")}
 $("#closeModal").addEventListener("click",closeToken);$("#doneToken").addEventListener("click",closeToken);
 $("#copyToken").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("#tokenValue").textContent);$("#copyState").textContent="توکن کپی شد."}catch{$("#copyState").textContent="امکان کپی خودکار نیست؛ توکن را دستی انتخاب کن."}});
 [tokenModal,createModal].forEach(el=>el.addEventListener("click",event=>{if(event.target===el)el.classList.add("hidden")}));
 loadDashboard();
})();