// npm install node-fetch dotenv (ወይም Node 18+ fetch)
const BOT_TOKEN = process.env.BOT_TOKEN || "YOUR_BOT_TOKEN";
const PLAYER_WEBAPP_URL = process.env.PLAYER_WEBAPP_URL || "https://YOUR_GITHUB_USERNAME.github.io/pro-bingo/player.html";
const API = `https://api.telegram.org/bot${BOT_TOKEN}`;

let offset = 0;

async function tg(method, body) {
  const res = await fetch(`${API}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  return res.json();
}

function roomKeyboard(room = "ROOM1") {
  const url = `${PLAYER_WEBAPP_URL}?room=${encodeURIComponent(room)}`;
  return {
    inline_keyboard: [
      [{ text: `🎱 ቢንጎ ክፈት (${room})`, web_app: { url } }],
      [
        { text: "ክፍል 10 ብር", callback_data: "room_ROOM10" },
        { text: "ክፍል 20 ብር", callback_data: "room_ROOM20" },
        { text: "ክፍል 50 ብር", callback_data: "room_ROOM50" }
      ]
    ]
  };
}

async function poll() {
  while (true) {
    try {
      const data = await tg("getUpdates", { offset, timeout: 25 });
      if (data.ok && Array.isArray(data.result)) {
        for (const upd of data.result) {
          offset = upd.update_id + 1;

          if (upd.message && upd.message.text) {
            const chatId = upd.message.chat.id;
            const firstName = upd.message.from?.first_name || "ተጫዋች";
            const text = upd.message.text.trim();

            if (text.startsWith("/start")) {
              const parts = text.split(/\s+/);
              const room = (parts[1] || "ROOM1").toUpperCase();
              await tg("sendMessage", {
                chat_id: chatId,
                text: `ሰላም ${firstName}! 🎱 ወደ ፕሮ ቢንጎ እንኳን ደህና መጡ።\nምንም PIN አያስፈልግም — ከታች ያለውን ቁልፍ ተጭነው ይጫወቱ።`,
                reply_markup: roomKeyboard(room)
              });
            }
          }

          if (upd.callback_query) {
            const cq = upd.callback_query;
            const chatId = cq.message.chat.id;
            const dataStr = cq.data || "";
            if (dataStr.startsWith("room_")) {
              const room = dataStr.replace("room_", "").toUpperCase();
              await tg("answerCallbackQuery", { callback_query_id: cq.id });
              await tg("editMessageReplyMarkup", {
                chat_id: chatId,
                message_id: cq.message.message_id,
                reply_markup: roomKeyboard(room)
              });
            }
          }
        }
      }
    } catch (e) {
      await new Promise(r => setTimeout(r, 3000));
    }
  }
}

poll();