(() => {
  const translations = {
    fa: {
      navAbout:"درباره فیوز",navFeatures:"امکانات",navCommunity:"جامعه گیمرها",getStarted:"شروع کنید",
      eyebrow:"جایی برای هم‌تیمی‌ها، گفت‌وگوها و بازی‌های بعدی",heroTitle:'بازی فقط شروع ماجراست؛<br><span class="gradient-text">تیمت را</span> <span class="outline-text">اینجا پیدا کن.</span>',
      heroLead:"FUSE فضایی برای ساختن جمع خودت است؛ با دوستانت حرف بزن، برای بازی هماهنگ شو و ارتباطت را بیرون از مسابقه هم نگه دار.",joinFuse:"ورود به دنیای FUSE",explore:"کشف امکانات",proof:"برای وقت‌هایی که بازی با دوستان، بهتر می‌شود.",
      squadUp:"تیمت رو جمع کن",squadSub:"همه آدم‌هات، یک‌جا",inSync:"همگام و آماده",inSyncSub:"همیشه در جریان",yourSpaces:"فضاهای تو",channels:"کانال‌ها",readyToPlay:"آماده بازی",goodGames:"بازی خوب با ارتباط خوب شروع می‌شه.",squadHere:"تیمت اینجاست",msgOne:"کی پایه یه دست دیگه‌ست؟ ⚡",msgTwo:"من هستم؛ دعوت‌نامه رو می‌فرستم 🎮",session:"جلسه بازی گروهی",players:"۳ بازیکن · آماده شروع",msgThree:"امشب قراره عالی بشه.",messagePlaceholder:"پیام به #general",scroll:"برای کشف بیشتر اسکرول کن",
      ticker1:"با هم بازی کنید",ticker2:"آدم‌های خودت رو پیدا کن",ticker3:"همیشه متصل بمون",ticker4:"هر لحظه، یک خاطره",idea:"ایده FUSE",
      introTitle:'بازی شما را آشنا می‌کند؛<br><span class="gradient-text">ارتباط، تیمتان را کنار هم نگه می‌دارد.</span>',introText:"FUSE برای ارتباط روزمره‌ی گیمرها طراحی می‌شود؛ جایی برای گفت‌وگو، هماهنگی با هم‌تیمی‌ها و ساختن جمعی که بعد از پایان بازی هم ادامه دارد.",
      builtForCrew:"برای تیم تو ساخته شده",featuresTitle:'قدرت واقعی،<br><span class="gradient-text">در ارتباطه.</span>',featuresLead:"قرار است ابزارهای ارتباطی موردنیاز یک گروه بازی در یک فضای ساده و منظم کنار هم قرار بگیرند.",
      crewSpace:"تیم تو، فضای تو",featureOneTitle:"گروه خودت را بساز.",featureOneText:"دوستانت را در یک جمع کنار هم داشته باش و گفت‌وگوهایتان را مرتب نگه دار.",featureTwoTitle:"در ارتباط بمان.",featureTwoText:"برای بازی بعدی هماهنگ شوید و گفت‌وگو را ادامه دهید.",featureThreeTitle:"ساخته‌شده برای جمع‌های بازی.",featureThreeText:"فضایی با ابزارها و حال‌وهوایی که گروه‌های بازی به آن نیاز دارند.",
      yourSpace:"این‌جا فضای توئه",manifestoTitle:'بازی تمام می‌شود؛<br><span class="gradient-text">رفاقت ادامه دارد.</span>',manifestoText:'از هماهنگی برای یک مسابقه تا گپ‌های بعد از بازی؛ ارتباط گروهت را در FUSE ادامه بده.',discoverNext:"قدم بعدی رو شروع کن",nextMatch:"مسابقه بعدی از اینجا شروع می‌شه",ready:'می‌خواهی <span class="gradient-text">FUSE</span> را امتحان کنی؟',joinText:"FUSE در حال ساخته‌شدن است؛ اگر به یک فضای ارتباطی مخصوص گروه بازی‌ات نیاز داری، اینجا را دنبال کن.",createAccount:"ساخت حساب",footerLine:"بازی کن. با هم بمون.",backTop:"بازگشت به بالا ↑",
      authKicker:"به FUSE خوش آمدی",authTitle:"حساب FUSE تو",authSubtitle:"برای ورود، یکی از روش‌های زیر را انتخاب کن.",tabSignup:"ساخت حساب",tabLogin:"ورود",googleContinue:"ادامه با Google",orEmail:"یا با ایمیل ادامه بده (به‌زودی)",emailLabel:"آدرس ایمیل",usernameLabel:"نام کاربری",passwordLabel:"رمز عبور",passwordHint:"حداقل ۸ کاراکتر؛ رمزت رو با کسی به اشتراک نذار.",otpLabel:"کد تأیید ایمیل",otpHint:"کدی که به ایمیلت ارسال شده وارد کن.",sendOtp:"ورود با ایمیل به‌زودی فعال می‌شود",verifyOtp:"تأیید کد و ادامه",loginOtp:"ارسال کد ورود",legal:"با ادامه دادن، با شرایط استفاده و حریم خصوصی FUSE موافقت می‌کنی.",authFoot:"ساخته‌شده برای گیمرها، با فکر امنیت.",
      needBackend:"رابط آماده است؛ برای فعال شدن ورود واقعی باید سرویس احراز هویت و ایمیل متصل شود.",needGoogle:"در حال حاضر امکان اتصال به سرویس ورود وجود ندارد. کمی بعد دوباره تلاش کن.",invalidEmail:"لطفاً یک ایمیل معتبر وارد کن.",invalidSignup:"نام کاربری باید حداقل ۳ کاراکتر و رمز عبور حداقل ۸ کاراکتر باشد.",otpSentDemo:"این فرم هنوز به سرور متصل نیست؛ هیچ کدی ارسال نشده است.",otpVerifyDemo:"تأیید کد تا زمان اتصال سرور فعال نیست.",tabLoginTitle:"ورود به FUSE"
    },
    en: {
      navAbout:"Discover",navFeatures:"Features",navCommunity:"Community",getStarted:"Get started",
      eyebrow:"YOUR NEXT GAMING SPACE",heroTitle:'More than chat.<br><span class="gradient-text">It’s your</span> <span class="outline-text">squad.</span>',
      heroLead:"The place where your people meet, your team comes together, and every next adventure starts — in a space built for gamers.",joinFuse:"Enter the FUSE universe",explore:"Explore FUSE",proof:"Built for the people behind the play.",
      squadUp:"Squad up",squadSub:"Your people, one place",inSync:"In the zone",inSyncSub:"Stay in sync",yourSpaces:"YOUR SPACES",channels:"CHANNELS",readyToPlay:"Ready to play",goodGames:"Good games start with good connections.",squadHere:"THE SQUAD IS HERE",msgOne:"Anyone down for one more? ⚡",msgTwo:"Always. Sending the invite 🎮",session:"Squad session",players:"3 players · Ready when you are",msgThree:"This is gonna be a good night.",messagePlaceholder:"Message #general",scroll:"SCROLL TO EXPLORE",
      ticker1:"PLAY TOGETHER",ticker2:"FIND YOUR PEOPLE",ticker3:"STAY CONNECTED",ticker4:"MAKE EVERY MOMENT COUNT",idea:"THE FUSE IDEA",
      introTitle:'Your games bring you together.<br><span class="gradient-text">FUSE keeps you there.</span>',introText:"A gaming-first messenger designed around the way players actually connect. Your space, your people, and team energy that stays with you.",
      builtForCrew:"MADE FOR YOUR CREW",featuresTitle:'Connection is the<br><span class="gradient-text">real power-up.</span>',featuresLead:"Everything starts with people. FUSE is being shaped to bring your gaming world into one connected space.",
      crewSpace:"YOUR CREW, YOUR SPACE",featureOneTitle:"Bring your squad closer.",featureOneText:"Make room for your people, your conversations, and the moments between matches.",featureTwoTitle:"Keep the comms alive.",featureTwoText:"Stay close to the conversation and keep your team in sync.",featureThreeTitle:"Made for gaming culture.",featureThreeText:"A fresh social space with the energy, style, and identity of gaming.",
      yourSpace:"THIS IS YOUR SPACE",manifestoTitle:'Not just online.<br><span class="gradient-text">In it together.</span>',manifestoText:'Every clutch moment. Every late-night session. Every “one last game”. Bring it all together with FUSE.',discoverNext:"Discover what’s next",nextMatch:"THE NEXT MATCH STARTS HERE",ready:'Ready to <span class="gradient-text">FUSE?</span>',joinText:"We’re building a new home for gaming connections. The journey starts now.",createAccount:"Create your account",footerLine:"PLAY TOGETHER. STAY CONNECTED.",backTop:"BACK TO TOP ↑",
      authKicker:"YOUR PEOPLE. YOUR SPACE.",authTitle:"Your FUSE account",authSubtitle:"Choose how you’d like to get started.",tabSignup:"Create account",tabLogin:"Log in",googleContinue:"Continue with Google",orEmail:"OR CONTINUE WITH EMAIL",emailLabel:"Email address",usernameLabel:"Username",passwordLabel:"Password",passwordHint:"At least 8 characters. Never share your password.",otpLabel:"Email verification code",otpHint:"Enter the code sent to your inbox.",sendOtp:"Send one-time code",verifyOtp:"Verify code & continue",loginOtp:"Send login code",legal:"By continuing, you agree to FUSE’s Terms of Service and Privacy Policy.",authFoot:"Built for gamers. Designed with security in mind.",
      needBackend:"The interface is ready. Real sign-in requires a connected authentication and email service.",needGoogle:"Google sign-in is not connected to an OAuth Client ID and secure callback yet.",invalidEmail:"Please enter a valid email address.",invalidSignup:"Username must be at least 3 characters and password at least 8 characters.",otpSentDemo:"This form is not connected to a server yet. No code has been sent.",otpVerifyDemo:"Code verification will be enabled once the backend is connected.",tabLoginTitle:"Log in to FUSE"
    }
  };
  const $=(s)=>document.querySelector(s), $$=(s)=>document.querySelectorAll(s);
  const logoPath="/static/site/assets/fuse-logo.webp.b64";
  fetch(logoPath).then(r=>{if(!r.ok)throw Error("logo");return r.text()}).then(data=>$$("[data-fuse-logo]").forEach(img=>img.src="data:image/webp;base64,"+data.trim())).catch(()=>$$("[data-fuse-logo]").forEach(img=>img.alt="FUSE"));
  const supportedFaCountries=new Set(["IR","AF","TJ"]);
  const saved=localStorage.getItem("fuse-language");
  let currentLang=saved==="fa"||saved==="en"?saved:"fa";
  let authMode="signup",otpStep=false;
  function applyLanguage(lang){
    currentLang=lang;const dict=translations[lang];document.documentElement.lang=lang;document.documentElement.dir=lang==="fa"?"rtl":"ltr";document.body.dir=lang==="fa"?"rtl":"ltr";
    $$("[data-i18n]").forEach(el=>{const key=el.dataset.i18n;if(dict[key])el.textContent=dict[key]});
    $$("[data-i18n-html]").forEach(el=>{const key=el.dataset.i18nHtml;if(dict[key])el.innerHTML=dict[key]});
    $("#langLabel").textContent=lang==="fa"?"فارسی":"English";$("#langSwitch").setAttribute("aria-label",lang==="fa"?"Switch to English":"تغییر زبان به فارسی");
    document.title=lang==="fa"?"FUSE — بازی کن. وصل بمان.":"FUSE — Play together. Stay connected.";
    localStorage.setItem("fuse-language",lang);
    setAuthMode(authMode);
  }
  async function detectLanguage(){
    if(saved==="fa"||saved==="en")return;
    const browserLang=(navigator.language||"").toLowerCase();
    if(browserLang.startsWith("fa")){applyLanguage("fa");return}
    try{const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),2200);const res=await fetch("https://ipapi.co/json/",{signal:controller.signal,cache:"no-store"});clearTimeout(timeout);if(res.ok){const data=await res.json();applyLanguage(supportedFaCountries.has(data.country_code)?"fa":"en");return}}catch(_){}
    applyLanguage("en");
  }
  $("#langSwitch").addEventListener("click",()=>applyLanguage(currentLang==="fa"?"en":"fa"));
  const nav=$(".nav-links"),toggle=$(".menu-toggle");toggle.addEventListener("click",()=>{const open=nav.classList.toggle("open");toggle.setAttribute("aria-expanded",String(open))});nav.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>{nav.classList.remove("open");toggle.setAttribute("aria-expanded","false")}));
  const observerItems=$$(".reveal");if("IntersectionObserver"in window){const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add("visible");observer.unobserve(e.target)}}),{threshold:.12});observerItems.forEach(el=>observer.observe(el))}else observerItems.forEach(el=>el.classList.add("visible"));
  function openAuth(mode="signup"){setAuthMode(mode);$("#authOverlay").classList.add("open");$("#authOverlay").setAttribute("aria-hidden","false");document.body.style.overflow="hidden";setTimeout(()=>$("#email").focus(),80)}
  function closeAuth(){$("#authOverlay").classList.remove("open");$("#authOverlay").setAttribute("aria-hidden","true");document.body.style.overflow="";$("#authFeedback").textContent="";otpStep=false;$("#otpFields").hidden=true;$("#email").value="";$("#otp").value=""}
  $$("[data-open-auth]").forEach(b=>b.addEventListener("click",()=>openAuth(b.dataset.openAuth)));
  $("#authClose").addEventListener("click",closeAuth);$("#authOverlay").addEventListener("click",e=>{if(e.target===$("#authOverlay"))closeAuth()});document.addEventListener("keydown",e=>{if(e.key==="Escape")closeAuth()});
  function setAuthMode(mode){authMode=mode;otpStep=false;$("#otpFields").hidden=true;$("#signupFields").hidden=mode==="login";$("#otp").value="";$$("[data-auth-tab]").forEach(b=>b.classList.toggle("active",b.dataset.authTab===mode));$("#authTitle").textContent=translations[currentLang][mode==="login"?"tabLoginTitle":"authTitle"];$("#emailSubmit span").textContent=translations[currentLang][mode==="login"?"loginOtp":"sendOtp"];$("#authFeedback").textContent=""}
  $$("[data-auth-tab]").forEach(b=>b.addEventListener("click",()=>setAuthMode(b.dataset.authTab)));
  $("#togglePassword").addEventListener("click",()=>{const input=$("#password");input.type=input.type==="password"?"text":"password"});
  $("#googleAuth").addEventListener("click",()=>{ $("#googleAuth").disabled=true; $("#authFeedback").textContent=currentLang==="fa"?"در حال انتقال به ورود امن گوگل…":"Redirecting to secure Google sign-in…"; window.location.assign("/auth/google/"); });
  const authResult=new URLSearchParams(window.location.search).get("auth");
  if(authResult){
    const messages={fa:{success:"ورود با گوگل با موفقیت انجام شد.",google_error:"ورود گوگل کامل نشد. دوباره تلاش کن.",account_link_required:"برای این ایمیل حسابی وجود دارد؛ اتصال حساب باید جداگانه انجام شود."},en:{success:"You are signed in with Google.",google_error:"Google sign-in could not be completed. Please try again.",account_link_required:"An account already exists for this email. Account linking needs a separate step."}};
    openAuth("login");
    $("#authFeedback").textContent=(messages[currentLang]||messages.en)[authResult]||messages[currentLang].google_error;
    window.history.replaceState({},document.title,window.location.pathname+window.location.hash);
  }
  fetch("/api/auth/me/",{credentials:"same-origin",headers:{"Accept":"application/json"}}).then(r=>r.ok?r.json():null).then(data=>{if(data&&data.authenticated){document.documentElement.dataset.authenticated="true";}}).catch(()=>{});
  $("#emailForm").addEventListener("submit",e=>{e.preventDefault();const dict=translations[currentLang],email=$("#email").value.trim(),valid=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);if(!valid){$("#authFeedback").textContent=dict.invalidEmail;return}if(authMode==="signup"&&($("#username").value.trim().length<3||$("#password").value.length<8)){ $("#authFeedback").textContent=dict.invalidSignup;return }if(!otpStep){$("#authFeedback").textContent=dict.otpSentDemo;return}$("#authFeedback").textContent=dict.otpVerifyDemo});
  detectLanguage();
})();