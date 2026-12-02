import { createClient } from "@supabase/supabase-js";

// Set these two values in your deployment environment/configuration.
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "";
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "";
const supabase = SUPABASE_URL && SUPABASE_ANON_KEY
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

const params = new URLSearchParams(location.search);
const eventSlug = params.get("event") || "demo";
const $ = (id) => document.getElementById(id);
const field = $("bubbleField");
const dialog = $("messageDialog");
let messages = [];
let paused = false;
let channel = null;

const demoEvents = {
  demo: { title: "Happy Birthday ♡", subtitle: "あなたに出会えてよかった。たくさんの愛を空いっぱいに。" }
};

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2600);
}

function openDialog() {
  $("formError").textContent = "";
  dialog.showModal();
}
$("openForm").addEventListener("click", openDialog);
$("emptyWrite").addEventListener("click", openDialog);
$("closeForm").addEventListener("click", () => dialog.close());
$("closeBubble").addEventListener("click", () => $("bubbleDialog").close());
$("bubbleDialog").addEventListener("click", (event) => {
  if (event.target === $("bubbleDialog")) $("bubbleDialog").close();
});
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

$("motionToggle").addEventListener("click", () => {
  paused = !paused;
  field.classList.toggle("paused", paused);
  $("motionToggle").textContent = paused ? "▶" : "Ⅱ";
  $("motionToggle").setAttribute("aria-label", paused ? "動きを再開" : "動きを一時停止");
});

function escapeText(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[c]);
}

function render() {
  $("messageCount").textContent = messages.length.toLocaleString("ja-JP");
  $("emptyState").hidden = messages.length > 0;
  field.querySelectorAll(".bubble").forEach((node) => node.remove());

  // Keep the display varied but readable; all messages remain in the database.
  const visible = messages.slice(-70);
  visible.forEach((item, index) => {
    const bubble = document.createElement("button");
    bubble.type = "button";
    bubble.className = "bubble";
    bubble.style.setProperty("--x", `${5 + ((index * 37 + 13) % 88)}%`);
    bubble.style.setProperty("--delay", `${-((index * 3.7) % 28)}s`);
    bubble.style.setProperty("--duration", `${24 + (index % 9) * 2}s`);
    bubble.style.setProperty("--size", `${112 + (index % 4) * 18}px`);
    bubble.innerHTML = `<span class="bubble-message">${escapeText(item.message)}</span><span class="bubble-name">${escapeText(item.nickname || "匿名")}</span>`;
    bubble.setAttribute("aria-label", `${item.nickname || "匿名"}：${item.message}`);
    bubble.addEventListener("click", () => {
      $("bubbleDialogMessage").textContent = item.message;
      $("bubbleDialogName").textContent = `— ${item.nickname || "匿名"} より`;
      $("bubbleDialog").showModal();
    });
    field.appendChild(bubble);
  });
}

async function loadEvent() {
  if (!supabase) {
    $("eventTitle").textContent = demoEvents.demo.title;
    $("eventSubtitle").textContent = "プレビュー表示中です。公開設定は README を確認してください。";
    messages = [
      { nickname: "ひな", message: "生まれてきてくれてありがとう♡" },
      { nickname: "匿名", message: "最高に幸せな一年になりますように！" },
      { nickname: "m", message: "いつもたくさんの幸せをありがとう🫧" },
      { nickname: "ゆ", message: "ずっとずっと大好きだよ♡" },
      { nickname: "♡", message: "あなたの笑顔が大好き！" },
      { nickname: "そら", message: "これからもずっと応援してるよ！" },
      { nickname: "匿名", message: "毎日たくさんの幸せをありがとう♡" },
      { nickname: "mii", message: "素敵な一年になりますように🫧" },
      { nickname: "ゆう", message: "世界でいちばん大好き！" },
      { nickname: "♡", message: "あなたに出会えて本当によかった" },
      { nickname: "りん", message: "ずっと笑顔でいてね！" },
      { nickname: "匿名", message: "生まれてきてくれてありがとう" },
      { nickname: "hana", message: "大好きの気持ちが届きますように♡" }
    ];
    render();
    return;
  }

  const { data: event, error: eventError } = await supabase
    .from("birthday_events").select("id,title,subtitle").eq("slug", eventSlug).single();
  if (eventError || !event) {
    $("eventTitle").textContent = "イベントが見つかりません";
    $("eventSubtitle").textContent = "URLをご確認ください。";
    return;
  }
  $("eventTitle").textContent = event.title;
  $("eventSubtitle").textContent = event.subtitle || "たくさんの愛を空いっぱいに。";

  const { data, error } = await supabase.from("birthday_messages")
    .select("id,nickname,message,created_at")
    .eq("event_id", event.id).order("created_at", { ascending: true });
  if (error) {
    showToast("メッセージを読み込めませんでした。");
    return;
  }
  messages = data || [];
  render();

  channel = supabase.channel(`birthday-${event.id}`)
    .on("postgres_changes", {
      event: "INSERT", schema: "public", table: "birthday_messages",
      filter: `event_id=eq.${event.id}`
    }, (payload) => {
      if (!messages.some((m) => m.id === payload.new.id)) {
        messages.push(payload.new);
        render();
      }
    }).subscribe();
}

$("messageForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const nickname = $("nickname").value.trim().slice(0, 20) || "匿名";
  const message = $("message").value.trim();
  const error = $("formError");
  const submit = $("submitButton");
  error.textContent = "";

  if (message.length < 1) {
    error.textContent = "メッセージを入力してください。";
    return;
  }
  if (message.length > 140) {
    error.textContent = "メッセージは140文字以内にしてください。";
    return;
  }
  if (!supabase) {
    error.textContent = "現在はプレビューです。公開設定後に投稿できます。";
    return;
  }

  submit.disabled = true;
  submit.textContent = "送信中…";
  try {
    const { data: eventData, error: eventError } = await supabase
      .from("birthday_events").select("id").eq("slug", eventSlug).single();
    if (eventError || !eventData) throw new Error("イベントが見つかりません。");
    const { error: insertError } = await supabase.from("birthday_messages").insert({
      event_id: eventData.id, nickname, message
    });
    if (insertError) throw insertError;
    $("message").value = "";
    $("nickname").value = "";
    dialog.close();
    showToast("あなたの想いが空に届きました 🫧");
  } catch (err) {
    error.textContent = "投稿できませんでした。少し時間をおいて再度お試しください。";
    console.error(err);
  } finally {
    submit.disabled = false;
    submit.textContent = "しゃぼん玉を飛ばす ♡";
  }
});

loadEvent();
window.addEventListener("beforeunload", () => {
  if (channel && supabase) supabase.removeChannel(channel);
});