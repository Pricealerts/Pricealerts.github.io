import axios from "axios";
import { getDb } from "./imprts.js";

const BOT_TOKENEV = process.env.BOT_TOKEN;
const chatIdAbdelhadi = process.env.DADI_CHAT_ID;


const agents = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36 Edg/144.0.0.0",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:146.0) Gecko/20100101 Firefox/146.0",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36 OPR/130.0.0.0",
];

function getRandomAgent() {
  return {
    headers: { "User-Agent": agents[Math.floor(Math.random() * agents.length)] },
  };
}

// ------------------------
// الموجه الرئيسي للطلبات (Router)
// ------------------------
async function rtrnFn(data) {
  const { action, smbl } = data;
  const actionMap = {
    srchSmbls: srchSmbls,
    sendMessage: sendMesageFn,
    gtPr: price,
    stocksExchange: stocksExchange,
  };

  const executeAction = actionMap[action];
  if (executeAction) return await executeAction(smbl);
  else {
    console.log("kayn error: Unknown action", action);
    return { error: "Unknown action: " + action };
  }
}

// ------------------------
// جلب وتحديث رموز البورصات في Firebase
// ------------------------
async function getExchangeSymbols() {
  const database = getDb();
  const exchngsStk = ["HKEX", "LSE", "NSE", "SIX", "XSWX", "XPAR", "XSHG", "XSHE", "XSES"];
  try {
    const promises = exchngsStk.map((e) => exchangeSymbols(e));
    promises.push(
      gtStocks("https://datahub.io/core/nasdaq-listings/r/nasdaq-listed.csv"),
      gtStocks("https://datahub.io/core/nyse-other-listings/r/nyse-listed.csv"),
      gateIoSmblsFn()
    );
    exchngsStk.push("nasdaq", "nyse", "gateIoSmbls");
    const rsltsPr = await Promise.all(promises);
    const apndStocks = {};
    const errPr = [];
    for (let i = 0; i < exchngsStk.length; i++) {
      const currentExchange = exchngsStk[i];
      if (rsltsPr[i] && rsltsPr[i].length > 5) apndStocks[currentExchange] = rsltsPr[i];
      else errPr.push(handleExchangeFallback(currentExchange));
    }

    if (errPr.length) await Promise.all(errPr);
    await database.ref("stockSymbols").set(apndStocks);

    // دالة مساعدة لإرسال تنبيه والاحتفاظ بالبيانات القديمة عند فشل الجلب
    async function handleExchangeFallback(exchangeName) {
      const messageText = `slam 3likm Abdelhadi ${exchangeName} rah khawi 3awd chofah`;
      await sendTelegramMessage(chatIdAbdelhadi, messageText);
      const oldSnap = await database.ref("stockSymbols").child(exchangeName).get();
      apndStocks[exchangeName] = oldSnap.exists() ? oldSnap.val() : [];
    }
  } catch (error) {
    console.error("kayn error f getExchangeSymbols:", error);
  }
}

async function exchangeSymbols(exchange) {
  try {
    const url = `https://api.twelvedata.com/stocks?exchange=${exchange}`;
    const res = await axios.get(url);
    return res.data?.data?.map((i) => i.symbol) || [];
  } catch (error) {
    console.error(`error in exchangeSymbols (${exchange}):`, error.message);
    return [];
  }
}

async function gateIoSmblsFn() {
  try {
    const url = "https://api.gateio.ws/api/v4/spot/tickers";
    const res = await axios.get(url);
    const tickers = res.data;
    if (!Array.isArray(tickers)) {
      console.error("البيانات المستلمة من Gate.io ليست مصفوفة");
      return [];
    }
    return tickers.map((item) => item.currency_pair) || [];
  } catch (error) {
    console.error("فشل جلب البيانات من Gate.io:", error.message);
    return [];
  }
}

async function gtStocks(url) {
  try {
    const ftch = await axios.get(url);
    const csv = ftch.data;
    const rows = csv.split("\n").map((r) => r.split(","));
    return rows
      .slice(1)
      .map((r) => r[0]?.trim())
      .filter(Boolean);
  } catch (error) {
    console.error(`فشل جلب CSV من (${url}):`, error.message);
    return [];
  }
}

// ------------------------
// قراءة رموز بورصة محددة من Firebase
// ------------------------
async function stocksExchange(exchange) {
  const database = getDb();
  try {
    const snap = await database.ref("stockSymbols").child(exchange).get();
    if (!snap.exists()) {
      console.log(`لا توجد بيانات للبورصة: ${exchange}`);
      return [];
    }
    return snap.val();
  } catch (error) {
    return { error: "حدث خطأ أثناء جلب البيانات", details: error.message };
  }
}

// ------------------------
// البحث عن الرموز في Yahoo Finance
// ------------------------
async function srchSmbls(smbl) {
  const apiUrl = `https://query1.finance.yahoo.com/v1/finance/search?q=${smbl}`;
  const responseFnl = [];
  try {
    const rslt = (await axios.get(apiUrl, getRandomAgent())).data?.quotes || [];
    for (const quote of rslt) {
      responseFnl.push({
        symbol: quote.symbol,
        exchDisp: quote.exchDisp,
        shortname: quote.shortname,
        quoteType: quote.quoteType,
      });
    }
    return responseFnl;
  } catch (error) {
    return { error: "Failed to fetch search data", details: error.message };
  }
}

// ------------------------
// جلب السعر (يدعم رمزاً واحداً أو مصفوفة رموز مع إعادة المحاولة)
// ------------------------
async function price(smbl, retries = 0) {
  if (Array.isArray(smbl)) {
    return Promise.all(smbl.map((s) => price(s, 0)));
  }

  const urlPrice = (s) =>
    `https://query1.finance.yahoo.com/v8/finance/chart/${s}?interval=1h&range=1d`;
  const searchUrl = (s) =>
    `https://query2.finance.yahoo.com/v1/finance/search?q=${s}`;
  const config = getRandomAgent();

  try {
    let result = null;
    try {
      const response = await axios.get(urlPrice(smbl), config);
      result = response.data?.chart?.result?.[0];
    } catch (e) {
      result = null;
    }

    if (!result) {
      const searchRes = await axios.get(searchUrl(smbl), config);
      const bestMatch = searchRes.data?.quotes?.[0]?.symbol;
      if (bestMatch) {
        const response = await axios.get(urlPrice(bestMatch), config);
        result = response.data?.chart?.result?.[0];
      }
    }

    if (!result) return { error: "Symbol not found", smbl };

    const q = result.indicators?.quote?.[0];
    const meta = result.meta;

    let lastClose = null;
    if (q?.close) {
      for (let i = q.close.length - 1; i >= 0; i--) {
        if (q.close[i] !== null && q.close[i] !== undefined) {
          lastClose = q.close[i];
          break;
        }
      }
    }

    let fnlPrc = lastClose || meta.regularMarketPrice;
    // إذا كان الرقم صغيراً جداً (أصغر من 0.01) وأكبر من الصفر، اتركه كما هو
    if (Math.abs(fnlPrc) >= 0.01) fnlPrc = Number(fnlPrc.toFixed(4));

    return {
      symbol: meta.symbol,
      price: fnlPrc,
      close: fnlPrc, // أُبقيت للتوافق مع الكود القديم
      currency: meta.currency,
      name: meta.longName || meta.shortName,
      exchangeName: meta.exchangeName,
    };
  } catch (error) {
    if (retries < 2) return await price(smbl, retries + 1);
    return {
      error: "Failed to fetch data",
      smbl,
      details: error.response?.data?.chart?.error?.description || error.message,
    };
  }
}

// ------------------------
// إرسال رسائل تيليجرام
// ------------------------
async function sendMesageFn(messageText) {
  try {
    const msag = `عبدالهادي جائتك رسالة من ${messageText.nameUser}
ايميله : ${messageText.emailUser}
الرسالة : ${messageText.msageUser}`;
    const res = await sendTelegramMessage(chatIdAbdelhadi, msag);
    return { statusMsge: res.success ? "ok" : "no" };
  } catch (error) {
    return { statusMsge: "no" };
  }
}

async function sendTelegramMessage(chatId, messageText) {
  if (!BOT_TOKENEV || BOT_TOKENEV === "YOUR_BOT_TOKENEV") {
    return { success: false, error: "توكن بوت تيليجرام غير موجود." };
  }
  const TELEGRAM_API_URL = `https://api.telegram.org/bot${BOT_TOKENEV}/sendMessage`;
  const payload = {
    chat_id: chatId,
    text: messageText,
    parse_mode: "HTML",
  };

  try {
    const response = await axios.post(TELEGRAM_API_URL, payload);
    return { success: true, response: response.data };
  } catch (error) {
    console.error(
      "خطأ في إرسال رسالة تيليجرام:",
      error.response ? error.response.data : error.message
    );
    return {
      success: false,
      error: error.response ? error.response.data : error.message,
    };
  }
}

export { rtrnFn, getExchangeSymbols, srchSmbls, price, stocksExchange, sendMesageFn };
