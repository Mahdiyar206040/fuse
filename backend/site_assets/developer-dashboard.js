(()=> {
 const $=s=>document.querySelector(s);
 const dash=$("#dashboardView"),gate=$("#authView"),tokenModal=$("#tokenModal"),createModal=$("#createBotModal"),detailModal=$("#botDetailModal");
 let selectedBot=null,detailAvatarData="";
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
  const prefix=document.createElement("span");prefix.textContent="شناسه · @"+bot.username;
  meta.append(servers,prefix);
  const footer=document.createElement("div");footer.className="bot-card-footer";
  const created=document.createElement("small");created.textContent="ساخته‌شده در "+new Date(bot.created_at).toLocaleDateString("fa-IR");
  const actions=document.createElement("div");actions.className="bot-actions";
  const manage=document.createElement("button");manage.type="button";manage.textContent="مدیریت ربات";manage.addEventListener("click",()=>openBotDetail(bot.id));
  const regen=document.createElement("button");regen.type="button";regen.textContent="بازنشانی توکن";
  regen.addEventListener("click",async()=>{
   if(!confirm("توکن فعلی بلافاصله باطل می‌شود. ادامه می‌دهی؟"))return;
   regen.disabled=true;try{const result=await api("/api/developer/bots/"+bot.id+"/token/","POST",{});showToken(result.token);notify("توکن جدید ساخته شد.")}catch{notify("بازنشانی توکن انجام نشد.")}finally{regen.disabled=false}
  });
  const toggle=document.createElement("button");toggle.type="button";toggle.className=bot.active?"danger":"";toggle.textContent=bot.active?"توقف ربات":"فعال‌سازی";
  toggle.addEventListener("click",async()=>{
   toggle.disabled=true;try{await api("/api/developer/bots/"+bot.id+"/status/","POST",{active:!bot.active});await loadBots();notify("وضعیت ربات به‌روزرسانی شد.")}catch{notify("تغییر وضعیت انجام نشد.")}finally{toggle.disabled=false}
  });
  actions.append(manage,regen,toggle);footer.append(created,actions);card.append(top,meta,footer);card.classList.add("bot-card-interactive");card.addEventListener("click",event=>{if(!event.target.closest("button"))openBotDetail(bot.id)});return card;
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
  if(!/^[A-Za-z0-9_]{1,21}bot$/i.test(username)){error.textContent="نام کاربری باید ۴ تا ۲۴ نویسه باشد و حتماً به bot ختم شود؛ فقط حروف لاتین، عدد و زیرخط مجاز است.";return}
  button.disabled=true;button.textContent="در حال ساخت…";
  try{
   const result=await api("/api/developer/bots/create/","POST",{name,username,avatar_data:avatarData});
   closeCreate();showToken(result.token);await loadBots();notify("ربات با موفقیت ساخته شد.");
  }catch(err){
   const messages={invalid_bot_username:"نام کاربری باید ۴ تا ۲۴ نویسه باشد و به bot ختم شود.",bot_username_taken:"این نام کاربری قبلاً استفاده شده است.",invalid_bot_avatar:"تصویر انتخاب‌شده معتبر نیست."};
   error.textContent=messages[err.message]||"ساخت ربات انجام نشد؛ دوباره تلاش کن.";
  }finally{button.disabled=false;button.textContent="ساخت ربات و دریافت توکن"}
 });

 function setDetailAvatar(data,name){
  detailAvatarData=data||"";
  const preview=$("#detailBotAvatarPreview");
  preview.textContent=data?"":(name||"B").slice(0,1).toUpperCase();
  preview.style.backgroundImage=data?'url("'+data+'")':"";
 }
 async function openBotDetail(botId){
  try{
   const data=await api("/api/developer/bots/"+botId+"/"),bot=data.bot;
   selectedBot=bot;detailAvatarData=bot.avatar_data||"";
   $("#botDetailTitle").textContent=bot.name;
   $("#detailBotName").value=bot.name||"";
   $("#detailBotUsername").value=bot.username||"";
   $("#detailBotBio").value=bot.bio||"";
   $("#detailBioCount").textContent=(bot.bio||"").length.toLocaleString("fa-IR")+" از ۱۸۰ نویسه";
   setDetailAvatar(bot.avatar_data,bot.name);
   $("#detailBotAvatar").value="";
   $("#detailBotToken").value="";
   $("#detailBotToken").type="password";
   $("#revealBotToken").textContent="نمایش";
   $("#detailTokenState").textContent=bot.token_available?"برای دریافت توکن فعلی روی نمایش بزن.":"توکن قدیمی قابل بازیابی نیست؛ با بازنشانی، توکن تازه بساز.";
   $("#botDetailError").textContent="";
   detailModal.classList.remove("hidden");
  }catch(error){notify(error.message==="bot_not_found"?"ربات پیدا نشد.":"بارگذاری تنظیمات ربات انجام نشد.")}
 }
 async function fetchCurrentBotToken(){
  if(!selectedBot)return false;
  try{
   const result=await api("/api/developer/bots/"+selectedBot.id+"/token/current/","POST",{});
   $("#detailBotToken").value=result.token;
   $("#detailTokenState").textContent="توکن فعلی بارگذاری شد و همچنان مخفی است؛ می‌توانی آن را کپی کنی.";
   return true;
  }catch(error){
   $("#detailTokenState").textContent=error.message==="token_unavailable_rotate_required"?"این توکن مربوط به نسخه قدیمی است و قابل بازیابی نیست؛ آن را بازنشانی کن.":"دریافت توکن ممکن نشد.";
   return false;
  }
 }
 $("#closeBotDetail").addEventListener("click",()=>detailModal.classList.add("hidden"));
 $("#cancelBotDetail").addEventListener("click",()=>detailModal.classList.add("hidden"));
 detailModal.addEventListener("click",event=>{if(event.target===detailModal)detailModal.classList.add("hidden")});
 $("#detailBotBio").addEventListener("input",()=>$("#detailBioCount").textContent=$("#detailBotBio").value.length.toLocaleString("fa-IR")+" از ۱۸۰ نویسه");
 $("#detailBotName").addEventListener("input",()=>{if(!detailAvatarData)setDetailAvatar("",$("#detailBotName").value)});
 $("#detailBotAvatar").addEventListener("change",event=>{
  const file=event.target.files?.[0];if(!file)return;
  if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>4*1024*1024){$("#botDetailError").textContent="تصویر باید PNG، JPG یا WEBP و حداکثر ۴ مگابایت باشد.";event.target.value="";return}
  const reader=new FileReader();reader.onload=()=>{const image=new Image();image.onload=()=>{const canvas=document.createElement("canvas"),scale=Math.min(1,256/Math.max(image.width,image.height));canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));canvas.getContext("2d").drawImage(image,0,0,canvas.width,canvas.height);setDetailAvatar(canvas.toDataURL("image/jpeg",.82),$("#detailBotName").value)};image.src=reader.result};reader.readAsDataURL(file);
 });
 $("#revealBotToken").addEventListener("click",async()=>{
  const input=$("#detailBotToken");
  if(!input.value&&!await fetchCurrentBotToken())return;
  const show=input.type==="password";input.type=show?"text":"password";$("#revealBotToken").textContent=show?"مخفی‌کردن":"نمایش";
 });
 $("#copyBotToken").addEventListener("click",async()=>{
  const input=$("#detailBotToken");if(!input.value&&!await fetchCurrentBotToken())return;
  try{await navigator.clipboard.writeText(input.value);$("#detailTokenState").textContent="توکن کپی شد."}
  catch{$("#detailTokenState").textContent="مرورگر اجازه کپی نداد؛ متن را انتخاب و دستی کپی کن."}
 });
 $("#rotateBotToken").addEventListener("click",async()=>{
  if(!selectedBot||!confirm("توکن قبلی بلافاصله باطل می‌شود. مطمئنی؟"))return;
  const button=$("#rotateBotToken");button.disabled=true;
  try{
   const result=await api("/api/developer/bots/"+selectedBot.id+"/token/","POST",{});
   $("#detailBotToken").value=result.token;$("#detailBotToken").type="password";$("#revealBotToken").textContent="نمایش";
   $("#detailTokenState").textContent="توکن جدید ساخته شد؛ توکن قبلی دیگر معتبر نیست. توکن جدید مخفی است و قابل کپی است.";
   notify("توکن ربات بازنشانی شد.");
  }catch(error){$("#detailBotToken").value="";$("#detailTokenState").textContent="بازنشانی توکن انجام نشد."}
  finally{button.disabled=false}
 });
 $("#botDetailForm").addEventListener("submit",async event=>{
  event.preventDefault();if(!selectedBot)return;
  const button=$("#saveBotDetail");button.disabled=true;button.textContent="در حال ذخیره…";
  try{
   await api("/api/developer/bots/"+selectedBot.id+"/","PATCH",{name:$("#detailBotName").value.trim(),bio:$("#detailBotBio").value.trim(),avatar_data:detailAvatarData});
   detailModal.classList.add("hidden");await loadBots();notify("تنظیمات ربات ذخیره شد.");
  }catch(error){$("#botDetailError").textContent=error.message==="invalid_bot_avatar"?"تصویر انتخاب‌شده معتبر نیست.":"ذخیره تنظیمات انجام نشد."}
  finally{button.disabled=false;button.textContent="ذخیره تغییرات"}
 });

 function closeToken(){tokenModal.classList.add("hidden")}
 $("#closeModal").addEventListener("click",closeToken);$("#doneToken").addEventListener("click",closeToken);
 $("#copyToken").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("#tokenValue").textContent);$("#copyState").textContent="توکن کپی شد."}catch{$("#copyState").textContent="امکان کپی خودکار نیست؛ توکن را دستی انتخاب کن."}});
 [tokenModal,createModal].forEach(el=>el.addEventListener("click",event=>{if(event.target===el)el.classList.add("hidden")}));
 loadDashboard();
})();