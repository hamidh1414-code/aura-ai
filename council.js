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
    <p class="privacy-notice">جلسه آزمایشی متنی است. برای شنیدن پاسخ‌ها می‌توانید از قابلیت گفتار دستگاه استفاده کنید؛ اگر صدای فارسی روی دستگاه موجود نباشد، متن همچنان نمایش داده می‌شود.</p>
    <textarea id="councilQuestion" rows="4" maxlength="4000" placeholder="موضوع جلسه را بنویسید؛ مثلاً بهترین مسیر درآمدی برای شش ماه آینده چیست؟"></textarea>
    <div class="row"><button id="councilAsk" type="button">شروع جلسه شورا</button><button id="councilMic" type="button" class="secondary">🎙 گفتن سؤال</button></div>
    <p id="councilStatus" role="status" aria-live="polite"></p>
    <div id="councilResults"></div>
    <button id="councilSpeakAll" type="button" class="secondary" hidden>🔊 خواندن پاسخ‌ها با صدای دستگاه</button>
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

  $("councilSpeakAll")?.addEventListener("click", () => {
    if (!latest || !("speechSynthesis" in window)) { $("councilStatus").textContent = "قابلیت خواندن متن در این دستگاه در دسترس نیست."; return; }
    speechSynthesis.cancel();
    const voices = speechSynthesis.getVoices();
    const faVoice = voices.find(v => /^fa([-_]|$)/i.test(v.lang)) || null;
    const utterances = [];
    latest.advisors.forEach(a => {
      const p = personas[a.id] || [a.name || "مشاور", "", ""];
      utterances.push(p[0] + ". " + a.assessment + ". ریسک کلیدی: " + a.key_risk);
    });
    utterances.push("جمع‌بندی مدیر جلسه. " + latest.moderator_summary);
    let i = 0;
    const speakNext = () => {
      if (i >= utterances.length) { $("councilStatus").textContent = "پخش گفتار پایان یافت."; return; }
      const u = new SpeechSynthesisUtterance(utterances[i++]);
      u.lang = "fa-IR";
      if (faVoice) u.voice = faVoice;
      u.rate = 0.94;
      u.onend = speakNext;
      u.onerror = speakNext;
      speechSynthesis.speak(u);
      $("councilStatus").textContent = "در حال خواندن پاسخ " + i + " از " + utterances.length;
    };
    speakNext();
    $("councilStopSpeech").hidden = false;
  });
  $("councilStopSpeech")?.addEventListener("click", () => { speechSynthesis.cancel(); $("councilStatus").textContent = "پخش صدا متوقف شد."; });
})();