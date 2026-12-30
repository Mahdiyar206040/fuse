(() => {
  const requestedNext = new URLSearchParams(window.location.search).get("next");
  const authNext = requestedNext && requestedNext.startsWith("/") && !requestedNext.startsWith("//") && !requestedNext.includes("\\\\") ? requestedNext : "/app/";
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
      authKicker:"به FUSE خوش آمدی",authTitle:"حساب FUSE تو",authSubtitle:"برای ورود، یکی از روش‌های زیر را انتخاب کن.",tabSignup:"ساخت حساب",tabLogin:"ورود",googleContinue:"ادامه با Google",orEmail:"یا با ایمیل و رمز عبور",emailLabel:"آدرس ایمیل",usernameLabel:"نام کاربری",identifierLabel:"ایمیل یا نام کاربری",passwordLabel:"رمز عبور",passwordHint:"حداقل ۸ کاراکتر؛ رمزت رو با کسی به اشتراک نذار.",forgotPassword:"رمز عبور را فراموش کرده‌ام",sendOtp:"ساخت حساب و ورود",verifyOtp:"",loginOtp:"ورود",legal:"با ادامه دادن، با شرایط استفاده و حریم خصوصی FUSE موافقت می‌کنی.",authFoot:"ساخته‌شده برای گیمرها، با فکر امنیت.",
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
      authKicker:"YOUR PEOPLE. YOUR SPACE.",authTitle:"Your FUSE account",authSubtitle:"Choose how you’d like to get started.",tabSignup:"Create account",tabLogin:"Log in",googleContinue:"Continue with Google",orEmail:"OR CONTINUE WITH EMAIL & PASSWORD",emailLabel:"Email address",usernameLabel:"Username",identifierLabel:"Email or username",passwordLabel:"Password",passwordHint:"At least 8 characters. Never share your password.",forgotPassword:"Forgot password?",sendOtp:"Create account & sign in",verifyOtp:"",loginOtp:"Log in",legal:"By continuing, you agree to FUSE’s Terms of Service and Privacy Policy.",authFoot:"Built for gamers. Designed with security in mind.",
      needBackend:"The interface is ready. Real sign-in requires a connected authentication and email service.",needGoogle:"Google sign-in is not connected to an OAuth Client ID and secure callback yet.",invalidEmail:"Please enter a valid email address.",invalidSignup:"Username must be at least 3 characters and password at least 8 characters.",otpSentDemo:"This form is not connected to a server yet. No code has been sent.",otpVerifyDemo:"Code verification will be enabled once the backend is connected.",tabLoginTitle:"Log in to FUSE"
    }
  };
  const $=(s)=>document.querySelector(s), $$=(s)=>document.querySelectorAll(s);
  const logoPath="/static/site/assets/fuse-logo.webp.b64";
  fetch(logoPath).then(r=>{if(!r.ok)throw Error("logo");return r.text()}).then(data=>$$("[data-fuse-logo]").forEach(img=>img.src="data:image/webp;base64,"+data.trim())).catch(()=>$$("[data-fuse-logo]").forEach(img=>img.alt="FUSE"));
  const supportedFaCountries=new Set(["IR","AF","TJ"]);
  const saved=localStorage.getItem("fuse-language");
  let currentLang=saved==="fa"||saved==="en"?saved:"fa";
  let authStep="email",authEmail="";
  function applyLanguage(lang){
    currentLang=lang;const dict=translations[lang];document.documentElement.lang=lang;document.documentElement.dir=lang==="fa"?"rtl":"ltr";document.body.dir=lang==="fa"?"rtl":"ltr";
    $$("[data-i18n]").forEach(el=>{const key=el.dataset.i18n;if(dict[key])el.textContent=dict[key]});
    $$("[data-i18n-html]").forEach(el=>{const key=el.dataset.i18nHtml;if(dict[key])el.innerHTML=dict[key]});
    $("#langLabel").textContent=lang==="fa"?"فارسی":"English";$("#langSwitch").setAttribute("aria-label",lang==="fa"?"Switch to English":"تغییر زبان به فارسی");
    document.title=lang==="fa"?"FUSE — بازی کن. وصل بمان.":"FUSE — Play together. Stay connected.";
    localStorage.setItem("fuse-language",lang);
    renderAuthStep();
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
  function renderAuthStep(){
    const visible=(id,show)=>{const el=$("#"+id);if(el)el.hidden=!show};
    visible("authMethods",authStep!=="google_username");visible("emailField",authStep!=="google_username");visible("verificationField",authStep==="verify_email");visible("usernameField",authStep==="new_credentials"||authStep==="google_username");visible("passwordField",authStep==="password"||authStep==="new_credentials"||authStep==="google_username");visible("forgotPassword",authStep==="password");
    $("#email").readOnly=authStep!=="email";$("#password").autocomplete=authStep==="password"?"current-password":"new-password";
    const labels={email:"ادامه",password:"ورود",verify_email:"تأیید ایمیل",new_credentials:"ساخت حساب",google_username:"ادامه به FUSE"},english={email:"Continue",password:"Log in",verify_email:"Verify email",new_credentials:"Create account",google_username:"Continue to FUSE"};
    $("#emailSubmitLabel").textContent=currentLang==="fa"?labels[authStep]:english[authStep];
    let subtitle=currentLang==="fa"?"ایمیلت را وارد کن؛ FUSE مرحله بعد را تشخیص می‌دهد.":"Enter your email and FUSE will guide you.";
    if(authStep==="password")subtitle=currentLang==="fa"?"برای این ایمیل حساب وجود دارد؛ رمز عبورت را وارد کن.":"An account exists. Enter your password.";
    else if(authStep==="verify_email")subtitle=currentLang==="fa"?"کد ارسال‌شده به ایمیلت را وارد کن.":"Enter the code sent to your email.";
    else if(authStep==="new_credentials")subtitle=currentLang==="fa"?"ایمیل تأیید شد؛ نام کاربری و رمز عبورت را انتخاب کن.":"Email verified. Choose a username and password.";
    else if(authStep==="google_username")subtitle=currentLang==="fa"?"نام کاربری یکتا و رمز عبور قوی انتخاب کن؛ ایمیل فعال‌سازی فقط با درخواست خودت ارسال می‌شود.":"Choose a unique username and strong password. Activation email is sent only on request."
    $("#authSubtitle").textContent=subtitle;
  }
  function openAuth(){if(window.location.pathname!=="/auth/")window.history.pushState({fuseAuth:true},"","/auth/");authStep="email";authEmail="";$("#email").value="";$("#email").readOnly=false;$("#username").value="";$("#password").value="";$("#emailCode").value="";$("#authFeedback").textContent="";$("#passwordStrength").dataset.level="0";renderAuthStep();$("#authOverlay").classList.add("open");$("#authOverlay").setAttribute("aria-hidden","false");document.body.style.overflow="hidden";setTimeout(()=>$("#email").focus(),80)}
  
  $$("[data-open-auth]").forEach(b=>b.addEventListener("click",openAuth));
  window.addEventListener("popstate",()=>{if(window.location.pathname!=="/auth/"){$("#authOverlay").classList.remove("open");$("#authOverlay").setAttribute("aria-hidden","true");document.body.style.overflow=""}});
  
  $("#togglePassword").addEventListener("click",()=>{const input=$("#password");input.type=input.type==="password"?"text":"password"});
  $("#googleAuth").addEventListener("click",()=>{$("#googleAuth").disabled=true;$("#authFeedback").textContent=currentLang==="fa"?"در حال انتقال به ورود امن گوگل…":"Redirecting to secure Google sign-in…";window.location.assign("/auth/google/?next="+encodeURIComponent(authNext))});
  if(window.location.pathname==="/auth/"){authStep="email";renderAuthStep();$("#authOverlay").classList.add("open");$("#authOverlay").setAttribute("aria-hidden","false");document.body.style.overflow="hidden"}
  const authResult=new URLSearchParams(window.location.search).get("auth");
  if(authResult){
    if(authResult==="google_profile"){openAuth();authStep="google_username";renderAuthStep();$("#authMethods").hidden=true}
    else if(authResult==="google_activated"||authResult==="activation_error"){openAuth();$("#authFeedback").textContent=authResult==="google_activated"?"ایمیل حساب گوگل با موفقیت فعال شد.":"پیوند فعال‌سازی معتبر نیست یا منقضی شده است."}
    else {openAuth();$("#authFeedback").textContent=authResult==="google_error"?"ورود گوگل کامل نشد. دوباره تلاش کن.":authResult==="account_link_required"?"برای این ایمیل حسابی وجود دارد؛ اتصال حساب باید جداگانه انجام شود.":"ورود کامل نشد."}
    window.history.replaceState({},document.title,window.location.pathname+window.location.hash);
  }
  fetch("/api/auth/me/",{credentials:"same-origin",headers:{"Accept":"application/json"}}).then(r=>r.ok?r.json():null).then(data=>{if(data&&data.authenticated)document.documentElement.dataset.authenticated="true"}).catch(()=>{});
  function csrfToken(){const match=document.cookie.match(/(?:^|; )csrftoken=([^;]+)/);return match?decodeURIComponent(match[1]):""}
  async function sendAuth(url,payload){const response=await fetch(url,{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json","X-CSRFToken":csrfToken(),"Accept":"application/json"},body:JSON.stringify(payload)});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||"request_failed");return data}
  function authMessage(error){
    const fa={invalid_email:"یک ایمیل معتبر وارد کن.",invalid_username:"نام کاربری باید ۴ تا ۲۴ نویسه و فقط شامل حروف انگلیسی، عدد و زیرخط باشد.",weak_password:"رمز باید ۱۰ تا ۱۲۸ نویسه و شامل حروف بزرگ و کوچک، عدد و نماد باشد.",username_taken:"این نام کاربری قبلاً انتخاب شده است.",email_taken:"برای این ایمیل قبلاً حساب ساخته شده است.",invalid_credentials:"رمز عبور اشتباه است.",email_rate_limited:"برای ارسال دوباره کد کمی صبر کن.",email_delivery_unavailable:"ارسال ایمیل در حال حاضر در دسترس نیست؛ تنظیمات سرویس ایمیل را بررسی کنید.",invalid_verification_code:"کد تأیید اشتباه است.",verification_expired:"کد تأیید منقضی شده است؛ دوباره درخواست بده.",verification_locked:"تعداد تلاش‌ها بیش از حد مجاز است."};
    const en={invalid_email:"Enter a valid email address.",invalid_username:"Username must be 4–24 characters using letters, numbers and underscores.",weak_password:"Use 10–128 characters with upper/lowercase letters, a number and a symbol.",username_taken:"That username is already taken.",email_taken:"An account already uses this email.",invalid_credentials:"Incorrect password.",email_rate_limited:"Please wait before requesting another code.",email_delivery_unavailable:"Email delivery is currently unavailable.",invalid_verification_code:"The verification code is incorrect.",verification_expired:"The verification code has expired.",verification_locked:"Too many attempts."};
    return (currentLang==="fa"?fa:en)[error]||(currentLang==="fa"?"انجام عملیات ممکن نشد. دوباره تلاش کن.":"Something went wrong. Please try again.");
  }
  $("#emailForm").addEventListener("submit",async e=>{
    e.preventDefault();const button=$("#emailSubmit");button.disabled=true;$("#authFeedback").textContent=currentLang==="fa"?"در حال بررسی…":"Please wait…";
    try{
      if(authStep==="email"){authEmail=$("#email").value.trim().toLowerCase();const data=await sendAuth("/api/auth/email-step/",{email:authEmail});authStep=data.step;$("#email").value=authEmail;renderAuthStep();$("#authFeedback").textContent=authStep==="password"?(currentLang==="fa"?"حساب پیدا شد؛ رمز عبور را وارد کن.":"Account found. Enter your password."):(currentLang==="fa"?"کد تأیید به ایمیلت ارسال شد.":"A verification code was sent to your email.")}
      else if(authStep==="password"){await sendAuth("/api/auth/login/",{email:authEmail,password:$("#password").value});$("#authFeedback").textContent=currentLang==="fa"?"ورود موفق بود.":"Signed in.";document.documentElement.dataset.authenticated="true";setTimeout(()=>location.assign(authNext),350)}
      else if(authStep==="verify_email"){await sendAuth("/api/auth/verify-email/",{email:authEmail,code:$("#emailCode").value.trim()});authStep="new_credentials";renderAuthStep();$("#authFeedback").textContent=currentLang==="fa"?"ایمیل تأیید شد؛ حالا مشخصات حسابت را بساز.":"Email verified. Create your account details."}
      else if(authStep==="new_credentials"){const data=await sendAuth("/api/auth/register/",{email:authEmail,username:$("#username").value.trim(),password:$("#password").value});if(data.authenticated){$("#authFeedback").textContent=currentLang==="fa"?"حساب ساخته شد.":"Account created.";document.documentElement.dataset.authenticated="true";setTimeout(()=>location.assign(authNext),350)}}
      else if(authStep==="google_username"){await sendAuth("/api/auth/google/profile/",{username:$("#username").value.trim(),password:$("#password").value});$("#authFeedback").textContent=currentLang==="fa"?"پروفایل تکمیل شد.":"Profile completed.";setTimeout(()=>location.assign(authNext),350)}
    }catch(error){$("#authFeedback").textContent=authMessage(error.message)}
    finally{button.disabled=false}
  });
  $("#password").addEventListener("input",()=>{
    const value=$("#password").value;let score=0;if(value.length>=10)score++;if(/[a-z]/.test(value)&&/[A-Z]/.test(value))score++;if(/\d/.test(value))score++;if(/[^A-Za-z0-9]/.test(value))score++;
    $("#passwordStrength").dataset.level=String(score);const labels=currentLang==="fa"?["وارد کردن رمز","ضعیف","متوسط","خوب","قوی"]:["Enter a password","Weak","Fair","Good","Strong"];$("#passwordStrengthText").textContent=labels[score];
  });
  $("#forgotPasswordButton").addEventListener("click",async()=>{if(!authEmail)return;try{await sendAuth("/api/auth/password-reset/",{email:authEmail});$("#authFeedback").textContent=currentLang==="fa"?"اگر حسابی با این ایمیل وجود داشته باشد، پیوند بازیابی ارسال می‌شود.":"If an account exists, a reset link will be sent."}catch(error){$("#authFeedback").textContent=authMessage(error.message)}});
  detectLanguage();
})();