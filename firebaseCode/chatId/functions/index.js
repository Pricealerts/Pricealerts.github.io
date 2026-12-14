import { initializeApp, getApps } from "firebase-admin/app";
import { onRequest } from "firebase-functions/v2/https";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { rtrnFn, getExchangeSymbols } from "./fnctns/fnctns.js";
import { getFirestore } from "firebase-admin/firestore";

// تهيئة التطبيق بأمان لتجنب التكرار
if (!getApps().length) {
	initializeApp();
}



// دالة مساعدة لإرسال طلبات تيليجرام
async function sendTelegram(telegramApiUrl, payload) {
	const res = await fetch(telegramApiUrl, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(payload),
	});
	return res.json();
}

// ==========================================
// 1. دالة الطلبات الرئيسية (مع تحسينات الأداء و CORS)
// ==========================================
export const rqstStocks = onRequest(
	{
		region: "europe-west1",
		memory: "256MiB",      // لضمان عدم حدوث خطأ نفاد الذاكرة
		maxInstances: 1,
		minInstances: 0,       // لضمان عدم الصرف وقت الخمول
		concurrency: 1,
		timeoutSeconds: 30,    // وقت كافٍ لجلب البيانات من Yahoo Finance
	},
	async (req, res) => {
		// --- معالجة CORS بالروابط الكاملة ---
		const origin = req.headers.origin;
		const allowedOrigins = [
			"https://pricealerts.github.io",
			"https://hostsite-80e14.web.app",
			"https://pricealerts.web.app",
			"http://127.0.0.1:4808",
		];

		if (allowedOrigins.includes(origin)) {
			res.set("Access-Control-Allow-Origin", origin);
		} else if (origin === undefined && req.body?.orgn === "appsScriptDadi") {
			res.set("Access-Control-Allow-Origin", "*");
		} else if (origin) {
			return res.status(403).send("Forbidden Origin: " + origin);
		}

		res.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
		res.set("Access-Control-Allow-Headers", "Content-Type");

		// معالجة طلبات Preflight
		if (req.method === "OPTIONS") {
			return res.status(204).send("");
		}

		// --- استخراج البيانات وتمريرها لـ rtrnFn ---
		const data = req.method === "POST" ? req.body : req.query;

		try {
			const response = await rtrnFn(data);
			return res.status(200).json(response);
		} catch (err) {
			console.error("Internal Error in rqstStocks:", err);
			return res.status(500).json({ error: "Server error", details: err.message });
		}
	}
);

// ==========================================
// 2. التحديث الشهري للرموز (مع الذاكرة المحسنة)
// ==========================================
export const updtSmblsMnthly = onSchedule(
	{
		schedule: "0 0 1 * *",
		region: "europe-west1",
		memory: "256MiB",
		maxInstances: 1,
		timeoutSeconds: 300,
	},
	async () => {
		try {
			await getExchangeSymbols();
			console.log("✅ تم التحديث الشهري بنجاح");
		} catch (error) {
			console.error("❌ فشل التحديث الشهري:", error);
		}
	}
);

// ==========================================
// 3. بوت استخراج معرف الدردشة (Chat ID)
// ==========================================
let BOT_TOKENEV;
export const telegramWebhook = onRequest(
	{ region: "europe-west1" },
	async (req, res) => {
		if (req.method !== "POST") {
			return res.status(405).send("Method Not Allowed");
		}

		const message = req.body.message;
		if (!message) {
			return res.status(200).send("No message");
		}

		BOT_TOKENEV = BOT_TOKENEV || process.env.BOT_TOKEN;
		const TELEGRAM_API = `https://api.telegram.org/bot${BOT_TOKENEV}/sendMessage`;

		const chatId = message.chat.id;
		const username = message.from.username || "مستخدم بدون اسم";

		const reply = `أهلاً بك ${username} معرف دردشتك (Chat ID) الخاص بك هو : <code>${chatId}</code> إضغط عليه لنسخه وضعه في حقل "معرف دردشة التيليجرام" لتطبيق منبه الأسعار.`;

		try {
			await sendTelegram(TELEGRAM_API, {
				chat_id: chatId,
				text: reply,
				parse_mode: "HTML",
			});
			return res.status(200).send("Message sent");
		} catch (err) {
			console.error("Failed to send message:", err);
			return res.status(500).send("Failed to send message");
		}
	}
);

// ==========================================
// 4. بوت الدعم الفني والردود
// ==========================================
let  dbFrstr;
let ADMIN_GROUP_ID;
let BOT_TOKEN_GRP;//bot nta3 rad
export const telegramWebhook3 = onRequest(// nta3 khdmt 3omalaa
	{ region: "europe-west1" },
	async (req, res) => {
	const message = req.body.message;
	if (!message) return res.sendStatus(200);

	const chatId = String(message.chat.id);
	BOT_TOKEN_GRP = BOT_TOKEN_GRP || process.env.BOT_TOKEN_GRP;
	ADMIN_GROUP_ID = ADMIN_GROUP_ID || String(process.env.ADMIN_GROUP_ID);
	const TELEGRAM_API = `https://api.telegram.org/bot${BOT_TOKEN_GRP}`;
	// 1. أنت ترد من داخل موضوع الزبون (بدون الحاجة لجدول topics)
	if (chatId === ADMIN_GROUP_ID) {
		if (!message.from?.is_bot && message.message_thread_id && message.text) {
			// يقرأ تيليجرام اسم الموضوع تلقائياً من بيانات الرسالة
			const topicName = message.reply_to_message?.forum_topic_created?.name || "";
			const match = topicName.match(/TP-(\d+)/);

			if (match && match[1]) {
				const customerChatId = match[1];
				await sendTelegram("sendMessage", {
					chat_id: customerChatId,
					text: message.text,
				});
			}
		}
		return res.sendStatus(200);
	}

	// 2. الزبون يرسل رسالة للبوت في الخاص
	if (message.chat.type === "private" && message.text) {
		let threadId;
		if (message.text === "/start") {
			await sendTelegram("sendMessage", {
				chat_id: chatId,
				text: "مرحباً بك! اكتب استفسارك هنا وسنرد عليك في أقرب وقت.",
			});
			return res.sendStatus(200);
		}
		dbFrstr = getFirestore();
		const customerRef = dbFrstr.collection("customers").doc(chatId);
		const customerDoc = await customerRef.get();
		

		// إنشاء موضوع جديد بصيغة TP-chatId للزبون الجديد فقط
		if (!customerDoc.exists) {
			const topicRes = await sendTelegram("createForumTopic", {
				chat_id: ADMIN_GROUP_ID,
				name: `TP-${chatId}`,
			});

			if (topicRes.ok) {
				threadId = topicRes.result.message_thread_id;
				// نحفظ رقم الموضوع في جدول customers فقط لمنع تكرار الموضوع
				await customerRef.set({ threadId });
			}
		} else {
			threadId = customerDoc.data().threadId;
		}

		// إرسال رسالة الزبون (مع الرسالة التي رد عليها إن وجدت) داخل موضوعه الخاص
		if (threadId) {
			const repliedText = message.reply_to_message?.text
				? `↪️ رداً على:\n"${message.reply_to_message.text}"\n\n`
				: "";

			await sendTelegram("sendMessage", {
				chat_id: ADMIN_GROUP_ID,
				message_thread_id: threadId,
				text: `${repliedText}${message.text}`,
			});
		}
	}
	async function sendTelegram(method, payload) {
		const response = await fetch(`${TELEGRAM_API}/${method}`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(payload),
		});
		return response.json();
	}
	res.sendStatus(200);
});
