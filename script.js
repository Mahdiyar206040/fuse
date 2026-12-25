(() => {
  const translations = {
    fa: {
      navAbout:"درباره فیوز",navFeatures:"امکانات",navCommunity:"جامعه گیمرها",getStarted:"شروع کنید",
      eyebrow:"فضای بعدی دنیای گیمینگ تو",heroTitle:'فقط چت نیست؛<br><span class="gradient-text">اینجا خانه</span> <span class="outline-text">تیم توست.</span>',
      heroLead:"جایی برای دور هم جمع شدن، ساختن تیم، گپ زدن و شروع ماجراجویی بعدی؛ همه در یک فضای اختصاصی برای گیمرها.",joinFuse:"ورود به دنیای FUSE",explore:"کشف امکانات",proof:"برای آدم‌هایی ساخته شده که بازی را با هم تجربه می‌کنند.",
      squadUp:"تیمت رو جمع کن",squadSub:"همه آدم‌هات، یک‌جا",inSync:"همگام و آماده",inSyncSub:"همیشه در جریان",yourSpaces:"فضاهای تو",channels:"کانال‌ها",readyToPlay:"آماده بازی",goodGames:"بازی خوب با ارتباط خوب شروع می‌شه.",squadHere:"تیمت اینجاست",msgOne:"کی پایه یه دست دیگه‌ست؟ ⚡",msgTwo:"من هستم؛ دعوت‌نامه رو می‌فرستم 🎮",session:"جلسه بازی گروهی",players:"۳ بازیکن · آماده شروع",msgThree:"امشب قراره عالی بشه.",messagePlaceholder:"پیام به #general",scroll:"برای کشف بیشتر اسکرول کن",
      ticker1:"با هم بازی کنید",ticker2:"آدم‌های خودت رو پیدا کن",ticker3:"همیشه متصل بمون",ticker4:"هر لحظه، یک خاطره",idea:"ایده FUSE",
      introTitle:'بازی‌ها شما رو کنار هم میارن؛<br><span class="gradient-text">FUSE کنار هم نگه‌تون می‌داره.</span>',introText:"یک پیام‌رسان با محوریت گیمینگ، برای شیوه‌ای که گیمرها واقعاً با هم ارتباط می‌گیرند. فضای خودت، آدم‌های خودت و انرژی تیمی که همیشه همراهته.",
      builtForCrew:"برای تیم تو ساخته شده",featuresTitle:'قدرت واقعی،<br><span class="gradient-text">در ارتباطه.</span>',featuresLead:"همه‌چیز از آدم‌ها شروع می‌شه. FUSE قراره دنیای ارتباطی گیمرها رو در یک فضای منسجم کنار هم بیاره.",
      crewSpace:"تیم تو، فضای تو",featureOneTitle:"تیمت رو نزدیک‌تر کن.",featureOneText:"برای آدم‌های خودت، گفت‌وگوها و لحظه‌های بین مسابقه‌ها یک خانه بساز.",featureTwoTitle:"ارتباط رو زنده نگه دار.",featureTwoText:"در جریان گفت‌وگو بمون و تیمت رو هماهنگ نگه دار.",featureThreeTitle:"با فرهنگ گیمینگ هماهنگ.",featureThreeText:"یک فضای اجتماعی تازه با هویت، سبک و انرژی دنیای بازی.",
      yourSpace:"این‌جا فضای توئه",manifestoTitle:'فقط آنلاین نباش؛<br><span class="gradient-text">با هم زندگی‌ش کن.</span>',manifestoText:'لحظه‌های حساس، شب‌های طولانی، و هر بار که می‌گی «فقط یه دست دیگه». همه رو با FUSE کنار هم بیار.',discoverNext:"قدم بعدی رو شروع کن",nextMatch:"مسابقه بعدی از اینجا شروع می‌شه",ready:'آماده‌ای <span class="gradient-text">FUSE</span> بشی؟',joinText:"ما داریم خانه تازه‌ای برای ارتباط گیمرها می‌سازیم. شروع ماجرا همین‌جاست.",createAccount:"ساخت حساب کاربری",footerLine:"بازی کن. با هم بمون.",backTop:"بازگشت به بالا ↑",
      authKicker:"به جمع خودت خوش اومدی",authTitle:"حساب FUSE تو",authSubtitle:"برای شروع، روش ورودت رو انتخاب کن.",tabSignup:"ساخت حساب",tabLogin:"ورود",googleContinue:"ادامه با Google",orEmail:"یا با ایمیل ادامه بده",emailLabel:"آدرس ایمیل",usernameLabel:"نام کاربری",passwordLabel:"رمز عبور",passwordHint:"حداقل ۸ کاراکتر؛ رمزت رو با کسی به اشتراک نذار.",otpLabel:"کد تأیید ایمیل",otpHint:"کدی که به ایمیلت ارسال شده وارد کن.",sendOtp:"ارسال کد یک‌بارمصرف",verifyOtp:"تأیید کد و ادامه",loginOtp:"ارسال کد ورود",legal:"با ادامه دادن، با شرایط استفاده و حریم خصوصی FUSE موافقت می‌کنی.",authFoot:"ساخته‌شده برای گیمرها، با فکر امنیت.",
      needBackend:"رابط آماده است؛ برای فعال شدن ورود واقعی باید سرویس احراز هویت و ایمیل متصل شود.",needGoogle:"ورود گوگل هنوز به OAuth Client ID و آدرس بازگشت امن متصل نشده است.",invalidEmail:"لطفاً یک ایمیل معتبر وارد کن.",invalidSignup:"نام کاربری باید حداقل ۳ کاراکتر و رمز عبور حداقل ۸ کاراکتر باشد.",otpSentDemo:"این فرم هنوز به سرور متصل نیست؛ هیچ کدی ارسال نشده است.",otpVerifyDemo:"تأیید کد تا زمان اتصال سرور فعال نیست.",tabLoginTitle:"ورود به FUSE"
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
  const logoPath="assets/fuse-logo.webp.b64";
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
  $("#googleAuth").addEventListener("click",()=>{$("#authFeedback").textContent=translations[currentLang].needGoogle});
  $("#emailForm").addEventListener("submit",e=>{e.preventDefault();const dict=translations[currentLang],email=$("#email").value.trim(),valid=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);if(!valid){$("#authFeedback").textContent=dict.invalidEmail;return}if(authMode==="signup"&&($("#username").value.trim().length<3||$("#password").value.length<8)){ $("#authFeedback").textContent=dict.invalidSignup;return }if(!otpStep){$("#authFeedback").textContent=dict.otpSentDemo;return}$("#authFeedback").textContent=dict.otpVerifyDemo});
  detectLanguage();
})();