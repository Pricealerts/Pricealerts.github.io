import { getDb } from "./imprts.js";

let ADMIN_GROUP_ID;
let BT_TKN_GRP;
let alTpcs = {}; // كاش ثنائي الاتجاه

async function sendTelegram(method, payload) {
    BT_TKN_GRP = BT_TKN_GRP || process.env.BOT_TOKEN_GRP;
    const TELEGRAM_API = `https://api.telegram.org/bot${BT_TKN_GRP}/${method}`;
    const response = await fetch(TELEGRAM_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });
    return response.json();
}

async function tlgrmWbhk(req, res) {
    const message = req.body.message;
    if (!message) return res.sendStatus(200);

    const chatId = String(message.chat.id);
    ADMIN_GROUP_ID = ADMIN_GROUP_ID || String(process.env.ADMIN_GROUP_ID);

    // 1. ردك من داخل مجموعة الإدارة
    if (chatId === ADMIN_GROUP_ID) {
        if (!message.from?.is_bot && message.message_thread_id && message.text) {
            const threadId = message.message_thread_id;
            
            // محاولة جلب معرف الزبون من اسم الموضوع (إذا كان رداً مباشراً على رأس الموضوع) أو من الكاش
            const topicName = message.reply_to_message?.forum_topic_created?.name || "";
            const match = topicName.match(/TP-(.+)/);
            let customerId = (match && match[1]) ? match[1] : alTpcs['th_' + threadId];

            // إذا لم يوجد في الكاش (بسبب إعادة تشغيل الخادم)، نجلبه من قاعدة البيانات
            if (!customerId) {
                const database = getDb();
                const snap = await database.ref("telegram_topics")
                    .orderByValue().equalTo(threadId).limitToFirst(1).once("value");
                
                if (snap.exists()) {
                    customerId = Object.keys(snap.val())[0];
                    // تحديث الكاش للمرات القادمة
                    alTpcs['th_' + threadId] = customerId;
                    alTpcs['ch_' + customerId] = threadId;
                }
            }

            if (customerId) {
                // ⚠️ هنا: إذا كان الزبون في تطبيقك، احفظ الرد في Firebase بدلاً من sendTelegram
                await sendTelegram("sendMessage", {
                    chat_id: customerId,
                    text: message.text,
                });
            }
        }
        return res.sendStatus(200);
    }

    // 2. رسالة واردة من الزبون (في حال كان يتواصل عبر بوت تيليجرام)
    if (message.chat.type === "private" && message.text) {
        if (message.text === "/start") {
            await sendTelegram("sendMessage", {
                chat_id: chatId,
                text: "مرحباً بك! اكتب استفسارك هنا وسنرد عليك في أقرب وقت.",
            });
            return res.sendStatus(200);
        }

        let threadId = alTpcs['ch_' + chatId];

        if (!threadId) {
            const database = getDb();
            const customerRef = database.ref(`telegram_topics/${chatId}`);
            const customerDoc = await customerRef.get();

            if (!customerDoc.exists()) {
                const topicRes = await sendTelegram("createForumTopic", {
                    chat_id: ADMIN_GROUP_ID,
                    name: `TP-${chatId}`,
                });

                if (topicRes.ok) {
                    threadId = topicRes.result.message_thread_id;
                    await customerRef.set(threadId);
                }
            } else {
                threadId = customerDoc.val();
            }

            // حفظ في الكاش في الاتجاهين
            if (threadId) {
                alTpcs['ch_' + chatId] = threadId;
                alTpcs['th_' + threadId] = chatId;
            }
        }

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

    return res.sendStatus(200);
}

export { tlgrmWbhk };
