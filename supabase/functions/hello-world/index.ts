
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const headers = {
    ...corsHeaders,
    "Content-Type": "application/json",
  };

  const send = (body: object, status = 200) =>
    new Response(JSON.stringify(body), { status, headers });

  try {
    if (req.method !== "POST") {
      return send({ error: "Only POST is allowed" }, 405);
    }

    const openaiKey = Deno.env.get("OPENAI_API_KEY");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const publicKey = req.headers.get("apikey");
    const authorization = req.headers.get("Authorization");

    if (!openaiKey || !supabaseUrl || !publicKey || !authorization) {
      return send({ error: "تنظیمات یا ورود کاربر کامل نیست." }, 401);
    }

    const token = authorization.replace(/^Bearer\s+/i, "");

    const supabase = createClient(supabaseUrl, publicKey, {
      global: {
        headers: { Authorization: `Bearer ${token}` },
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data: authData, error: authError } =
      await supabase.auth.getUser(token);

    if (authError || !authData.user) {
      return send({ error: "نشست کاربری معتبر نیست. دوباره وارد شوید." }, 401);
    }

    const userId = authData.user.id;
    const body = await req.json();
    const message = body.message;

    if (typeof message !== "string" || !message.trim()) {
      return send({ error: "پیام خالی است." }, 400);
    }

    const command = message.trim();

    // Save a memory only when the user explicitly requests it.
    if (command.startsWith("یادت بسپار:")) {
      const note = command.slice("یادت بسپار:".length).trim();

      if (!note) {
        return send({ reply: "لطفاً بعد از «یادت بسپار:» مطلب موردنظر را بنویس." });
      }

      const { data: oldData, error: readError } = await supabase
        .from("aura_memories")
        .select("memory_value")
        .eq("user_id", userId)
        .eq("memory_key", "user_notes")
        .maybeSingle();

      if (readError) throw readError;

      const oldNotes = oldData?.memory_value || "";
      const newNotes = oldNotes.includes(note)
        ? oldNotes
        : [oldNotes, note].filter(Boolean).join("\n");

      const { error: saveError } = await supabase
        .from("aura_memories")
        .upsert({
          user_id: userId,
          memory_key: "user_notes",
          memory_value: newNotes.slice(-12000),
          updated_at: new Date().toISOString(),
        }, { onConflict: "user_id,memory_key" });

      if (saveError) throw saveError;

      return send({ reply: "این مطلب در حافظه اختصاصی حساب شما ذخیره شد." });
    }

    // Show saved memories.
    if (command === "حافظه‌ام" || command === "نمایش حافظه") {
      const { data, error } = await supabase
        .from("aura_memories")
        .select("memory_value")
        .eq("user_id", userId)
        .eq("memory_key", "user_notes")
        .maybeSingle();

      if (error) throw error;

      return send({
        reply: data?.memory_value || "هنوز مطلبی در حافظه شما ذخیره نشده است."
      });
    }

    // Forget a specific saved phrase.
    if (command.startsWith("فراموش کن:")) {
      const phrase = command.slice("فراموش کن:".length).trim();

      if (!phrase) {
        return send({ reply: "لطفاً مطلبی را که باید فراموش شود مشخص کنید." });
      }

      const { data, error } = await supabase
        .from("aura_memories")
        .select("memory_value")
        .eq("user_id", userId)
        .eq("memory_key", "user_notes")
        .maybeSingle();

      if (error) throw error;

      const oldNotes = data?.memory_value || "";
      const remaining = oldNotes
        .split("\n")
        .filter((line) => !line.includes(phrase))
        .join("\n");

      if (remaining === oldNotes) {
        return send({ reply: "این مطلب در حافظه پیدا نشد." });
      }

      if (remaining.trim()) {
        const { error: updateError } = await supabase
          .from("aura_memories")
          .update({
            memory_value: remaining,
            updated_at: new Date().toISOString(),
          })
          .eq("user_id", userId)
          .eq("memory_key", "user_notes");

        if (updateError) throw updateError;
      } else {
        const { error: deleteError } = await supabase
          .from("aura_memories")
          .delete()
          .eq("user_id", userId)
          .eq("memory_key", "user_notes");

        if (deleteError) throw deleteError;
      }

      return send({ reply: "مطلب مشخص‌شده از حافظه شما حذف شد." });
    }

    // Load only this user's memories.
    const { data: memoryData, error: memoryError } = await supabase
      .from("aura_memories")
      .select("memory_value")
      .eq("user_id", userId)
      .eq("memory_key", "user_notes")
      .maybeSingle();

    if (memoryError) throw memoryError;

    const savedMemory = memoryData?.memory_value || "";

    const history = Array.isArray(body.history)
      ? body.history.slice(-8)
          .filter((item) =>
            ["user", "assistant"].includes(item.role) &&
            typeof item.content === "string"
          )
          .map((item) => ({
            role: item.role,
            content: item.content.slice(0, 4000),
          }))
      : [];

    const developerPrompt =
      "You are AURA AI, a helpful, honest and intelligent multilingual assistant. " +
      "Respond in the user's language. Be clear, respectful and accurate. " +
      "Never claim to have performed actions you have not performed. " +
      "When the user shares a useful lasting fact, preference, ongoing project detail, or recurring goal that may help in future conversations, briefly ask whether they want it saved to memory. " +
      "Do not save anything automatically. Save memories only when the user explicitly uses the command یادت بسپار:. " +
      "Never claim that something has been saved unless the save operation has actually succeeded. " +
      "Do not proactively suggest saving sensitive personal information, health details, religious or political beliefs, sexual information, passwords, API keys, or financial credentials. " +
      "If the user asks to update an old memory, explain that they can use فراموش کن: to remove the old information and یادت بسپار: to save the updated information. " +
      "Use saved memories only when they are relevant to the user's current request. " +
      "The following are this user's explicitly saved memories. Use them only when relevant:\n" +
      (savedMemory || "No saved memories.");

    const input = [
      { role: "developer", content: developerPrompt },
      ...history,
      { role: "user", content: command.slice(0, 12000) },
    ];

    const response = await fetch(
      "https://api.openai.com/v1/responses",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${openaiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-6-luna",
          input,
          max_output_tokens: 1200,
          store: false,
        }),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      console.error("OpenAI API error:", result);
      return send({
        error: "خطا در ارتباط با هوش مصنوعی. لطفاً دوباره تلاش کنید."
      }, 502);
    }

    const reply = (result.output || [])
      .filter((item) => item.type === "message")
      .flatMap((item) => item.content || [])
      .filter((item) => item.type === "output_text")
      .map((item) => item.text)
      .join("\n");

    return send({ reply });

  } catch (error) {
    console.error("AURA error:", error);
    return send({
      error: "خطای داخلی AURA. تنظیمات و اتصال را بررسی کنید."
    }, 500);
  }
});
