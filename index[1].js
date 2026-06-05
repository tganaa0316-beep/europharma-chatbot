const express = require("express");
const axios = require("axios");
const app = express();

app.use(express.json());

// =============================================
// ТОХИРГОО — эндээс өөрчил
// =============================================
const CONFIG = {
  VERIFY_TOKEN: "europharm_secret_2024",   // Render дээр тохируулна
  PAGE_ACCESS_TOKEN: process.env.PAGE_ACCESS_TOKEN, // Meta-с авна
};

// =============================================
// САЛБАРЫН МЭДЭЭЛЭЛ — өөрчил
// =============================================
const BRANCHES = [
  {
    name: "Рапид салбар",
    address: "Хан-Уул дүүрэг, Рапид төв, 1 давхар",
    hours: "08:00 – 22:00 (долоо хоног бүр)",
    phone: "7700-XXXX",
  },
  {
    name: "Хархорин салбар",
    address: "Баянзүрх дүүрэг, Хархорин зах орчим",
    hours: "09:00 – 21:00 (долоо хоног бүр)",
    phone: "7700-XXXX",
  },
  {
    name: "100 айл салбар",
    address: "Сүхбаатар дүүрэг, 100 айл хороолол",
    hours: "09:00 – 21:00 (долоо хоног бүр)",
    phone: "7700-XXXX",
  },
  {
    name: "Жуков салбар",
    address: "Баянгол дүүрэг, Жуков гудамж",
    hours: "08:00 – 22:00 (долоо хоног бүр)",
    phone: "7700-XXXX",
  },
];

// =============================================
// АВТОМАТ ХАРИУ — түлхүүр үгс
// =============================================
function getAutoReply(text) {
  const msg = text.toLowerCase().trim();

  // Мэндчилгээ
  if (/сайн|сайну|байна уу|hello|hi|нийтлэг|эхлэх|start/.test(msg)) {
    return buildMenuMessage();
  }

  // Хаяг / салбар
  if (/хаяг|салбар|байршил|хаана|address|branch/.test(msg)) {
    return buildBranchMessage();
  }

  // Цаг
  if (/цаг|ажлын|нээлт|хаах|хэддэ|hour|time/.test(msg)) {
    return buildHoursMessage();
  }

  // Үнэ / бэлэн байдал
  if (/үнэ|хэдэн|байна уу|бэлэн|price|available/.test(msg)) {
    return {
      text: "💊 Эмийн үнэ болон бэлэн байдлын талаар мэдэхийн тулд ойрын салбартаа залгана уу:\n\n" +
        BRANCHES.map(b => `📍 ${b.name}: ${b.phone}`).join("\n") +
        "\n\nЭсвэл манай эмчилгээний зөвлөхтэй холбогдоно уу.",
    };
  }

  // Зөвлөгөө / лавлагаа
  if (/зөвлөгөө|лавлагаа|асуулт|туслах|help/.test(msg)) {
    return {
      text: "👨‍⚕️ Мэргэжлийн зөвлөгөө авахын тулд ойрын салбартаа биечлэн хандана уу. Манай эмийн зөвлөхүүд таньд туслахад бэлэн байна.\n\nСалбаруудын хаяг харахыг хүсвэл \"хаяг\" гэж бичнэ үү.",
    };
  }

  // Баярлалаа
  if (/баярлалаа|thanks|thank/.test(msg)) {
    return {
      text: "😊 Баяртай! Эврофарм-Фармаси ХХК-д тавтай морилно уу. Дахин асуух зүйл гарвал бичнэ үү.",
    };
  }

  // Таниагүй — үндсэн цэс рүү чиглүүл
  return {
    text: "🤔 Уучлаарай, таны асуултыг ойлгосонгүй.\n\nДараах сонголтуудаас нэгийг бичнэ үү:\n\n📍 хаяг — салбаруудын байршил\n⏰ цаг — ажлын цаг\n💊 үнэ — эмийн үнэ лавлах\n👨‍⚕️ зөвлөгөө — мэргэжлийн зөвлөгөө",
  };
}

// =============================================
// ХАРИУ БҮТЦҮҮД
// =============================================
function buildMenuMessage() {
  return {
    text: "👋 Сайн байна уу! Еврофарм-Фармаси ХХК-д тавтай морилно уу!\n\nТа доорх сонголтуудаас нэгийг бичнэ үү:\n\n📍 хаяг — салбаруудын байршил\n⏰ цаг — ажлын цаг\n💊 үнэ — эмийн үнэ лавлах\n👨‍⚕️ зөвлөгөө — мэргэжлийн зөвлөгөө",
  };
}

function buildBranchMessage() {
  const list = BRANCHES.map(
    (b) => `📍 ${b.name}\n   Хаяг: ${b.address}\n   Утас: ${b.phone}`
  ).join("\n\n");
  return {
    text: `🏪 Манай салбарууд:\n\n${list}\n\nАжлын цаг харахыг хүсвэл "цаг" гэж бичнэ үү.`,
  };
}

function buildHoursMessage() {
  const list = BRANCHES.map(
    (b) => `🕐 ${b.name}\n   ${b.hours}`
  ).join("\n\n");
  return {
    text: `⏰ Ажлын цагийн мэдээлэл:\n\n${list}`,
  };
}

// =============================================
// META WEBHOOK — шалгалт
// =============================================
app.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === CONFIG.VERIFY_TOKEN) {
    console.log("✅ Webhook баталгаажлаа");
    res.status(200).send(challenge);
  } else {
    res.sendStatus(403);
  }
});

// =============================================
// META WEBHOOK — мессеж хүлээн авах
// =============================================
app.post("/webhook", async (req, res) => {
  const body = req.body;

  if (body.object === "page") {
    for (const entry of body.entry) {
      for (const event of entry.messaging) {
        if (event.message && event.message.text) {
          const senderId = event.sender.id;
          const messageText = event.message.text;

          console.log(`📩 Ирсэн мессеж: "${messageText}" — ID: ${senderId}`);

          const reply = getAutoReply(messageText);
          await sendMessage(senderId, reply.text);
        }
      }
    }
    res.status(200).send("EVENT_RECEIVED");
  } else {
    res.sendStatus(404);
  }
});

// =============================================
// МЕССЕЖ ИЛГЭЭХ
// =============================================
async function sendMessage(recipientId, text) {
  try {
    await axios.post(
      `https://graph.facebook.com/v19.0/me/messages`,
      {
        recipient: { id: recipientId },
        message: { text },
      },
      {
        params: { access_token: CONFIG.PAGE_ACCESS_TOKEN },
      }
    );
    console.log(`✅ Хариу илгээлээ: "${text.substring(0, 50)}..."`);
  } catch (err) {
    console.error("❌ Мессеж илгээхэд алдаа:", err.response?.data || err.message);
  }
}

// =============================================
// СЕРВЕР ЭХЛҮҮЛЭХ
// =============================================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Chatbot сервер ажиллаж байна — порт: ${PORT}`);
});
