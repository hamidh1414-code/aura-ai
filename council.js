(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const panel = document.createElement("section");
  panel.className = "panel";
  panel.id = "auraCouncilPanel";
  panel.hidden = true;
  panel.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
      <div><h2 style="margin-bottom:4px">اتاق شورای پنج‌بانوی AURA</h2><small>پنج دیدگاه مستقل؛ یک جمع‌بندی اجرایی</small></div>
      <button type="button" id="councilClose" class="secondary" style="width:auto">بستن</button>
    </div>
    <p class="privacy-notice">جلسه شورا ابتدا به‌صورت متنی انجام می‌شود. پخش صوتی فعلی پاسخ‌ها را نوبتی می‌خواند و هنوز گفت‌وگوی زنده و هم‌زمان پنج‌نفره نیست. متن پاسخ‌ها همیشه در دسترس می‌ماند.</p>
    <textarea id="councilQuestion" rows="4" maxlength="4000" placeholder="موضوع جلسه را بنویسید؛ مثلاً بهترین مسیر درآمدی برای شش ماه آینده چیست؟"></textarea>
    <div class="row"><button id="councilAsk" type="button">شروع جلسه شورا</button><button id="councilMic" type="button" class="secondary">🎙 گفتن سؤال</button></div>
    <p id="councilStatus" role="status" aria-live="polite"></p>
    <div id="councilResults"></div>
    <button id="councilSpeakAll" type="button" class="secondary" hidden>🔊 پخش نوبتی پاسخ‌ها با صدای دستگاه</button>
    <button id="councilSpeakCustom" type="button" hidden>🎧 پخش نوبتی با صدای اختصاصی مشاوران</button>
    <button id="councilCreateVoices" type="button" class="secondary" hidden>ساخت پنج صدای اختصاصی (مدیر)</button>
    <section class="data-info" id="councilVoiceSettings">
      <strong>تنظیم صدای مشاوران</strong>
      <p>صداها از امکانات خود گوشی یا مرورگر انتخاب می‌شوند. اگر صدای فارسی جداگانه‌ای موجود نباشد، تفاوت لحن و زیر و بمی اعمال می‌شود؛ این جایگزین صدای اختصاصی تولیدشده نیست.</p>
      <div id="councilVoiceSelectors"></div>
      <p id="councilVoiceNotice" aria-live="polite"></p>
    </section>
    <button id="councilLoadHistory" type="button" class="secondary">جلسات قبلی من</button>
    <div id="councilHistory" class="data-info" hidden></div>
    <button id="councilStopSpeech" type="button" class="secondary" hidden>توقف صدا</button>
  `;
  const chat = $("chatPanel");
  if (chat) {
    const logout = $("logout");
    logout?.insertAdjacentElement("afterend", panel);
    const open = document.createElement("button");
    open.id = "openCouncil";
    open.type = "button";
    open.className = "secondary";
    open.textContent = "👩‍💼 اتاق شورای پنج‌بانوی AURA";
    open.style.margin = "8px 0";
    logout?.insertAdjacentElement("afterend", open);
    open.addEventListener("click", () => { panel.hidden = !panel.hidden; });
  }
  $("councilClose")?.addEventListener("click", () => { panel.hidden = true; });
  let customVoiceReady = false;
  const getSession = async () => {
    const { data: { session }, error } = await db.auth.getSession();
    if (error) throw error;
    if (!session) throw new Error("ابتدا وارد حساب شوید.");
    return session;
  };

  const callCouncilAction = async (action, extra = {}) => {
    const session = await getSession();
    const response = await fetch(SUPABASE_URL + "/functions/v1/" + FUNCTION_NAME, {
      method:"POST",
      headers:{"Content-Type":"application/json","apikey":SUPABASE_KEY,"Authorization":"Bearer "+session.access_token},
      body:JSON.stringify({action,...extra})
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "درخواست انجام نشد.");
    return { data, session };
  };
  const refreshCouncilVoiceAccess = async () => {
    try {
      const { data } = await callCouncilAction("check_council_voice_admin");
      $("councilCreateVoices").hidden = !data.is_admin;
    } catch { $("councilCreateVoices").hidden = true; }
    try {
      const { data } = await callCouncilAction("list_council_voice_status");
      customVoiceReady = ["ava","nika","raha","mana","yalda"].every(id => (data.ready_advisors || []).includes(id));
      $("councilSpeakCustom").hidden = !customVoiceReady;
    } catch {
      customVoiceReady = false;
      $("councilSpeakCustom").hidden = true;
    }
  };
  refreshCouncilVoiceAccess();
  $("councilCreateVoices")?.addEventListener("click", async () => {
    const button = $("councilCreateVoices");
    if (!confirm("ساخت حداکثر پنج صدای اختصاصی با API انجام می‌شود و ممکن است هزینه داشته باشد. ادامه می‌دهید؟")) return;
    button.disabled = true;
    $("councilStatus").textContent = "در حال ساخت یا بررسی پنج صدای اختصاصی…";
    try {
      const session = await getSession();
      const response = await fetch(SUPABASE_URL + "/functions/v1/" + FUNCTION_NAME, {
        method:"POST",
        headers:{"Content-Type":"application/json","apikey":SUPABASE_KEY,"Authorization":"Bearer "+session.access_token},
        body:JSON.stringify({action:"create_council_voices"})
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "ساخت صداها ناموفق بود.");
      $("councilStatus").textContent = data.message + " " + (data.voices || []).map(v => v.advisor_id + ": " + v.status).join("، ");
      await refreshCouncilVoiceAccess();
    } catch (e) {
      $("councilStatus").textContent = e.message || "خطای ساخت صداها.";
    } finally { button.disabled = false; }
  });
  let activeCustomPeer = null;
  const speakCustomOne = async (advisorId, text, accessToken) => {
    const pc = new RTCPeerConnection();
    activeCustomPeer = pc;
    $("councilStopSpeech").hidden = false;
    const audio = document.createElement("audio");
    audio.autoplay = true;
    audio.playsInline = true;
    audio.style.display = "none";
    document.body.append(audio);
    pc.ontrack = (event) => {
      audio.srcObject = event.streams[0];
      audio.play().catch(() => {});
    };
    pc.addTransceiver("audio", { direction:"recvonly" });
    const channel = pc.createDataChannel("oai-events");
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await new Promise((resolve, reject) => {
      if (pc.iceGatheringState === "complete") return resolve();
      const timer = setTimeout(() => reject(new Error("مهلت آماده‌سازی اتصال صوتی تمام شد.")), 12000);
      pc.addEventListener("icegatheringstatechange", () => {
        if (pc.iceGatheringState === "complete") { clearTimeout(timer); resolve(); }
      });
    });
    const response = await fetch(SUPABASE_URL + "/functions/v1/" + FUNCTION_NAME, {
      method:"POST",
      headers:{"Content-Type":"application/json","apikey":SUPABASE_KEY,"Authorization":"Bearer "+accessToken},
      body:JSON.stringify({action:"create_council_live_session",advisor_id:advisorId,sdp:pc.localDescription.sdp,text})
    });
    const data = await response.json();
    if (!response.ok) { pc.close(); audio.remove(); throw new Error(data.error || "اتصال صوتی مشاور برقرار نشد."); }
    await pc.setRemoteDescription({type:"answer",sdp:data.sdp});
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("جلسه صوتی آماده نشد.")), 15000);
      let opened = false;
      let started = false;
      const finish = () => {
        if (opened && started) { clearTimeout(timer); resolve(); }
      };
      channel.onopen = () => { opened = true; finish(); };
      channel.onerror = () => { clearTimeout(timer); reject(new Error("خطای کانال صوتی.")); };
      channel.addEventListener("message", function onStarted(event) {
        try {
          const message = JSON.parse(event.data);
          if (message.type === "session.started") {
            started = true;
            channel.removeEventListener("message", onStarted);
            finish();
          } else if (message.type === "error") {
            clearTimeout(timer);
            channel.removeEventListener("message", onStarted);
            reject(new Error(message.error?.message || "آغاز جلسه صوتی ناموفق بود."));
          }
        } catch {}
      });
    });
    channel.send(JSON.stringify({
      type:"conversation.item.create",
      item:{type:"message",role:"user",content:[{type:"input_text",text:"متن زیر را دقیقاً به فارسی ایران بخوان و هیچ توضیحی اضافه نکن: " + text}]}
    }));
    channel.send(JSON.stringify({type:"response.create",response:{output_modalities:["audio"]}}));
    await new Promise((resolve, reject) => {
      let gotAudio = false;
      let silenceTimer = null;
      let frame = null;
      let context = null;
      let settled = false;
      const failTimer = setTimeout(() => settle(new Error("پخش گفتار بیش از حد طول کشید.")), 90000);
      const cleanup = () => {
        clearTimeout(failTimer);
        if (silenceTimer) clearTimeout(silenceTimer);
        if (frame) cancelAnimationFrame(frame);
        if (context) context.close().catch(() => {});
      };
      const settle = (error) => {
        if (settled) return;
        settled = true;
        cleanup();
        if (error) reject(error); else resolve();
      };
      const stream = audio.srcObject;
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      try {
        if (AudioContextClass && stream) {
          context = new AudioContextClass();
          const analyser = context.createAnalyser();
          analyser.fftSize = 512;
          context.createMediaStreamSource(stream).connect(analyser);
          const samples = new Uint8Array(analyser.fftSize);
          const monitor = () => {
            if (settled) return;
            analyser.getByteTimeDomainData(samples);
            let sum = 0;
            for (const sample of samples) { const v = (sample - 128) / 128; sum += v*v; }
            const rms = Math.sqrt(sum / samples.length);
            if (rms > 0.012) {
              gotAudio = true;
              if (silenceTimer) { clearTimeout(silenceTimer); silenceTimer = null; }
            } else if (gotAudio && !silenceTimer) {
              silenceTimer = setTimeout(() => settle(), 1400);
            }
            frame = requestAnimationFrame(monitor);
          };
          context.resume().then(monitor).catch(() => {});
        }
      } catch {}
      channel.addEventListener("message", (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === "response.done") {
            if (gotAudio) {
              if (!silenceTimer) silenceTimer = setTimeout(() => settle(), 1400);
            } else {
              setTimeout(() => settle(), 1800);
            }
          }
          if (msg.type === "error") settle(new Error(msg.error?.message || "خطای تولید صدا."));
        } catch {}
      });
      pc.addEventListener("connectionstatechange", () => {
        if (pc.connectionState === "failed" || pc.connectionState === "closed") {
          settle(new Error("اتصال صوتی قطع شد."));
        }
      });
    });
    pc.close();
    audio.remove();
    if (activeCustomPeer === pc) activeCustomPeer = null;
    $("councilStopSpeech").hidden = true;
  };
  $("councilSpeakCustom")?.addEventListener("click", async () => {
    if (!latest) { $("councilStatus").textContent = "ابتدا یک جلسه شورا تشکیل دهید."; return; }
    const button = $("councilSpeakCustom");
    button.disabled = true;
    try {
      const session = await getSession();
      const utterances = latest.advisors.map(a => ({
        id:a.id,
        text:(personas[a.id]?.[0] || a.name) + ". " + a.assessment + ". ریسک کلیدی: " + a.key_risk
      }));
      utterances.push({id:"moderator",text:"جمع‌بندی مدیر جلسه. " + latest.moderator_summary});
      for (let i=0;i<utterances.length;i++) {
        $("councilStatus").textContent = "صدای اختصاصی " + (personas[utterances[i].id]?.[0] || "مدیر جلسه") + " — " + (i+1) + " از " + utterances.length;
        await speakCustomOne(utterances[i].id === "moderator" ? "ava" : utterances[i].id, utterances[i].text, session.access_token);
      }
      $("councilStatus").textContent = "پخش صداهای اختصاصی پایان یافت.";
    } catch (e) {
      $("councilStatus").textContent = e.message || "پخش صدای اختصاصی ناموفق بود.";
    } finally { button.disabled = false; }
  });
  $("councilLoadHistory")?.addEventListener("click", async () => {
    const host = $("councilHistory");
    host.hidden = false;
    host.textContent = "در حال دریافت جلسات ذخیره‌شده…";
    try {
      const { data: { session }, error } = await db.auth.getSession();
      if (error) throw error;
      if (!session) throw new Error("ابتدا وارد حساب شوید.");
      const { data, error: listError } = await db
        .from("council_sessions")
        .select("id,title,created_at")
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false })
        .limit(20);
      if (listError) throw listError;
      host.replaceChildren();
      const heading = document.createElement("h3");
      heading.textContent = "آخرین ۲۰ جلسه";
      host.append(heading);
      if (!data?.length) {
        const empty = document.createElement("p");
        empty.textContent = "هنوز جلسه‌ای ذخیره نشده است.";
        host.append(empty);
        return;
      }
      data.forEach((item) => {
        const row = document.createElement("div");
        row.className = "chat-actions";
        const open = document.createElement("button");
        open.type = "button";
        open.className = "secondary";
        open.style.width = "auto";
        open.textContent = new Date(item.created_at).toLocaleString("fa-IR") + " — " + item.title;
        open.addEventListener("click", async () => {
          open.disabled = true;
          try {
            const { data: turns, error: turnsError } = await db
              .from("council_turns")
              .select("speaker_id,content,turn_index")
              .eq("session_id", item.id)
              .order("turn_index", { ascending: true });
            if (turnsError) throw turnsError;
            const { data: summary, error: summaryError } = await db
              .from("council_summaries")
              .select("decision_json")
              .eq("session_id", item.id)
              .maybeSingle();
            if (summaryError) throw summaryError;
            const labels = { user:"پرسش کاربر", ava:"آوا", nika:"نیکا", raha:"رها", mana:"مانا", yalda:"یلدا", moderator:"جمع‌بندی شورا" };
            const box = document.createElement("article");
            box.className = "panel";
            const h = document.createElement("h3");
            h.textContent = "گزارش جلسه: " + item.title;
            box.append(h);
            (turns || []).forEach((turn) => {
              const section = document.createElement("section");
              section.style.margin = "12px 0";
              const name = document.createElement("strong");
              name.textContent = labels[turn.speaker_id] || turn.speaker_id;
              const p = document.createElement("p");
              p.style.whiteSpace = "pre-wrap";
              p.style.lineHeight = "2";
              p.textContent = turn.content;
              section.append(name,p);
              box.append(section);
            });
            if (summary?.decision_json?.disagreements?.length) {
              const d = document.createElement("p");
              d.textContent = "نقاط اختلاف: " + summary.decision_json.disagreements.join("؛ ");
              box.append(d);
            }
            $("councilResults").replaceChildren(box);
            $("councilStatus").textContent = "گزارش جلسه قبلی بارگذاری شد.";
            panel.scrollIntoView({ behavior:"smooth", block:"start" });
          } catch (e) {
            $("councilStatus").textContent = e.message || "دریافت گزارش جلسه ناموفق بود.";
          } finally { open.disabled = false; }
        });
        row.append(open);
        host.append(row);
      });
    } catch (e) {
      host.textContent = e.message || "دریافت جلسات ناموفق بود. مهاجرت پایگاه داده را بررسی کنید.";
    }
  });
  let latest = null;
  let recognition = null;

  const personas = {
    ava: ["آوا","استراتژی و توسعه کسب‌وکار","🧭"],
    nika: ["نیکا","هوش مصنوعی و فناوری","⚙️"],
    raha: ["رها","اقتصاد و تحقیقات بازار","📊"],
    mana: ["مانا","بازاریابی و فروش","📣"],
    yalda: ["یلدا","مالی و مدیریت ریسک","💰"]
  };
  const escapeHtml = (s) => String(s ?? "").replace(/[&<>"']/g, ch => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[ch]));
  $("councilAsk")?.addEventListener("click", async () => {
    const question = $("councilQuestion").value.trim();
    if (!question) { $("councilStatus").textContent = "ابتدا موضوع جلسه را بنویسید."; return; }
    const button = $("councilAsk");
    button.disabled = true;
    $("councilStatus").textContent = "پنج مشاور در حال بررسی موضوع هستند…";
    $("councilResults").replaceChildren();
    try {
      const { data: { session }, error } = await db.auth.getSession();
      if (error) throw error;
      if (!session) throw new Error("برای استفاده از شورای AURA ابتدا وارد حساب شوید.");
      const response = await fetch(SUPABASE_URL + "/functions/v1/" + FUNCTION_NAME, {
        method: "POST",
        headers: { "Content-Type":"application/json", "apikey":SUPABASE_KEY, "Authorization":"Bearer " + session.access_token },
        body: JSON.stringify({ action:"council_turn", message:question, history:[] })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "ارتباط با شورای AURA ناموفق بود.");
      latest = data.council;
      // Persist the session under the authenticated user's own Supabase identity.
      const title = question.replace(/\s+/g, " ").slice(0, 170) || "جلسه شورای AURA";
      const { data: sessionRow, error: sessionSaveError } = await db
        .from("council_sessions")
        .insert({ user_id: session.user.id, title, language: "fa", status: "completed", ended_at: new Date().toISOString() })
        .select("id")
        .single();
      if (sessionSaveError) throw new Error("پاسخ شورا آماده شد، اما ذخیره جلسه ناموفق بود. مهاجرت پایگاه داده باید اعمال شود: " + sessionSaveError.message);
      const sessionId = sessionRow.id;
      const turnRows = [
        { session_id: sessionId, user_id: session.user.id, turn_index: 0, speaker_id: "user", content: question.slice(0, 6000) },
        ...latest.advisors.map((a, index) => ({
          session_id: sessionId, user_id: session.user.id, turn_index: index + 1,
          speaker_id: a.id, content: (a.assessment + "\nریسک کلیدی: " + a.key_risk).slice(0, 6000)
        })),
        { session_id: sessionId, user_id: session.user.id, turn_index: 6, speaker_id: "moderator", content: String(latest.moderator_summary).slice(0, 6000) }
      ];
      const { error: turnsSaveError } = await db.from("council_turns").insert(turnRows);
      const { error: summarySaveError } = await db.from("council_summaries").insert({
        session_id: sessionId, user_id: session.user.id,
        decision_json: { disagreements: latest.disagreements || [], moderator_summary: latest.moderator_summary }
      });
      if (turnsSaveError || summarySaveError) {
        $("councilStatus").textContent = "جلسه ساخته شد، اما بخشی از گزارش ذخیره نشد. مهاجرت پایگاه داده و دسترسی RLS را بررسی کنید.";
      } else {
        $("councilStatus").textContent = "جلسه و گزارش آن در حساب شما ذخیره شد.";
      }
      const cards = latest.advisors.map((a) => {
        const p = personas[a.id] || [a.name || "مشاور", a.role || "", "✦"];
        return `<article class="feature" style="margin:10px 0"><h3>${p[2]} ${escapeHtml(p[0])}</h3><small>${escapeHtml(p[1])}</small><p style="line-height:2">${escapeHtml(a.assessment)}</p><p style="line-height:1.9"><strong>ریسک کلیدی:</strong> ${escapeHtml(a.key_risk)}</p></article>`;
      }).join("");
      const disagreements = Array.isArray(latest.disagreements) && latest.disagreements.length
        ? latest.disagreements.map(x => "<li>" + escapeHtml(x) + "</li>").join("")
        : "<li>اختلاف مهمی گزارش نشد.</li>";
      $("councilResults").innerHTML = cards +
        `<article class="panel"><h3>جمع‌بندی مدیر جلسه AURA</h3><p style="line-height:2">${escapeHtml(latest.moderator_summary)}</p><h3>نقاط اختلاف</h3><ul>${disagreements}</ul></article>`;
      $("councilStatus").textContent = "جلسه متنی آماده شد.";
      $("councilSpeakAll").hidden = false;
    } catch (e) {
      $("councilStatus").textContent = e.message || "خطای نامشخص";
    } finally { button.disabled = false; }
  });

  $("councilMic")?.addEventListener("click", () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { $("councilStatus").textContent = "تشخیص گفتار در این مرورگر در دسترس نیست؛ سؤال را تایپ کنید."; return; }
    recognition?.stop();
    recognition = new SR();
    recognition.lang = "fa-IR";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = e => { $("councilQuestion").value = e.results[0][0].transcript; $("councilStatus").textContent = "گفتار به متن تبدیل شد؛ برای شروع جلسه دکمه را بزنید."; };
    recognition.onerror = () => { $("councilStatus").textContent = "دریافت صدا انجام نشد؛ مجوز میکروفون و اتصال مرورگر را بررسی کنید."; };
    recognition.start();
    $("councilStatus").textContent = "در حال شنیدن…";
  });

  const voiceIds = ["ava","nika","raha","mana","yalda"];
  const voicePitch = { ava:1.04, nika:1.12, raha:0.94, mana:1.18, yalda:0.88 };
  let deviceVoices = [];
  const voiceStorageKey = "aura_council_voice_map_v1";
  const getVoiceMap = () => {
    try { return JSON.parse(localStorage.getItem(voiceStorageKey) || "{}"); } catch { return {}; }
  };
  const saveVoiceMap = (map) => {
    try { localStorage.setItem(voiceStorageKey, JSON.stringify(map)); } catch {}
  };
  const refreshVoiceSelectors = () => {
    if (!("speechSynthesis" in window)) {
      $("councilVoiceNotice").textContent = "گفتار دستگاه در این مرورگر پشتیبانی نمی‌شود.";
      return;
    }
    deviceVoices = speechSynthesis.getVoices();
    const persian = deviceVoices.filter(v => /^fa([-_]|$)/i.test(v.lang));
    const available = persian.length ? persian : deviceVoices;
    const map = getVoiceMap();
    const host = $("councilVoiceSelectors");
    host.replaceChildren();
    voiceIds.forEach((id, index) => {
      const p = personas[id];
      const label = document.createElement("label");
      label.style.display = "block";
      label.style.margin = "8px 0";
      label.textContent = p[0] + " — " + p[1];
      const select = document.createElement("select");
      select.dataset.advisor = id;
      select.style.width = "100%";
      const auto = document.createElement("option");
      auto.value = "";
      auto.textContent = persian.length ? "انتخاب خودکار صدای فارسی" : "انتخاب خودکار صدای دستگاه";
      select.append(auto);
      available.forEach((v) => {
        const option = document.createElement("option");
        option.value = v.voiceURI;
        option.textContent = v.name + " (" + v.lang + ")";
        select.append(option);
      });
      if (map[id]) select.value = map[id];
      else if (available.length) select.selectedIndex = Math.min(index + 1, available.length);
      select.addEventListener("change", () => {
        const next = getVoiceMap();
        if (select.value) next[id] = select.value; else delete next[id];
        saveVoiceMap(next);
      });
      label.append(select);
      host.append(label);
    });
    const uniquePersian = new Set(persian.map(v => v.voiceURI)).size;
    $("councilVoiceNotice").textContent = persian.length
      ? (uniquePersian >= 5 ? "حداقل پنج صدای فارسی روی دستگاه شناسایی شد؛ می‌توانید برای هر مشاور صدای جدا انتخاب کنید." : "تعداد صداهای فارسی شناسایی‌شده: " + uniquePersian + ". ممکن است بعضی مشاوران از یک صدا استفاده کنند.")
      : "صدای فارسی دستگاه پیدا نشد. در صورت انتخاب صدای دیگر، تلفظ فارسی ممکن است نامناسب باشد.";
  };
  if ("speechSynthesis" in window) {
    refreshVoiceSelectors();
    speechSynthesis.onvoiceschanged = refreshVoiceSelectors;
  }
  $("councilSpeakAll")?.addEventListener("click", () => {
    if (!latest || !("speechSynthesis" in window)) { $("councilStatus").textContent = "قابلیت خواندن متن در این دستگاه در دسترس نیست."; return; }
    speechSynthesis.cancel();
    deviceVoices = speechSynthesis.getVoices();
    const map = getVoiceMap();
    const utterances = latest.advisors.map(a => ({
      id:a.id,
      text:(personas[a.id]?.[0] || a.name || "مشاور") + ". " + a.assessment + ". ریسک کلیدی: " + a.key_risk
    }));
    utterances.push({id:"moderator",text:"جمع‌بندی مدیر جلسه. " + latest.moderator_summary});
    let i = 0;
    const speakNext = () => {
      if (i >= utterances.length) { $("councilStatus").textContent = "پخش گفتار پایان یافت."; $("councilStopSpeech").hidden = true; return; }
      const item = utterances[i++];
      const u = new SpeechSynthesisUtterance(item.text);
      u.lang = "fa-IR";
      const selected = deviceVoices.find(v => v.voiceURI === map[item.id]);
      const fallback = deviceVoices.find(v => /^fa([-_]|$)/i.test(v.lang)) || null;
      const chosen = selected || fallback;
      if (chosen) { u.voice = chosen; u.lang = chosen.lang || "fa-IR"; }
      u.rate = item.id === "moderator" ? 0.96 : 0.93 + (voiceIds.indexOf(item.id) >= 0 ? voiceIds.indexOf(item.id) * 0.025 : 0);
      u.pitch = voicePitch[item.id] || 1;
      u.onend = speakNext;
      u.onerror = speakNext;
      speechSynthesis.speak(u);
      $("councilStatus").textContent = "در حال پخش صدای " + (personas[item.id]?.[0] || "مدیر جلسه") + " (" + i + " از " + utterances.length + ")";
    };
    speakNext();
    $("councilStopSpeech").hidden = false;
  });
  $("councilStopSpeech")?.addEventListener("click", () => {
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    if (activeCustomPeer) { activeCustomPeer.close(); activeCustomPeer = null; }
    $("councilStopSpeech").hidden = true;
    $("councilStatus").textContent = "پخش صدا متوقف شد.";
  });
})();