
let orgnUrls = [
  "https://script.google.com/macros/s/AKfycbzfgbjh4pMa6vtgtvkGulxe3mMJfxRuS1lk-OtL8Cza7LcSYYshxSpPTx7nXbKO4G3aSQ/exec",
  "https://script.google.com/macros/s/AKfycbyIGH7SLi-lqK_ZdwNDgebCgzeV1pjqSaM8sgtgqBOvzFyHHMGAqm71l0MslLzwXwyG/exec",
  "https://script.google.com/macros/s/AKfycbxOuh1YRl6ObJOKWXz1kMMeohQDeaVNXxnIuUfKUgkJvwmpVUU6IeWKIGwVekXRhXq8Jw/exec",
  "https://script.google.com/macros/s/AKfycbzZvsX-TrjPLhjxn_unHOqNY83lzp-nkYqdEwSIqBymgUp9Gy8kxLm17j9c3uTJLAR4/exec",
  "https://script.google.com/macros/s/AKfycbz9Tg0CDt8veAVGAEE8sJiKU0Y9t15KFurlvuEi0sVR2EseFH4iWBJIRpyVsvVU8HEh/exec",
  "https://script.google.com/macros/s/AKfycbxBEhgPiJCXqp-Y8oRA70o80jpMPnoa1fYmYX-EiubqL1ek_gl4gvx13UdOWvr0XCry/exec",
  "https://script.google.com/macros/s/AKfycbxzZmeqF3beh2csmPaNwMKbBjPt-x50Rek3yk6_X4-FDfxbz9YIcwMjicPTuZI9x7j2/exec",
];

let frbsUrls = [
  "https://rqststocks-wgqzo7cltq-ew.a.run.app",
];

let frbIndex = 0;
let apScIndex = 0;

orgnUrls = gtRndmUrl(orgnUrls);

let frbUrl = frbsUrls[frbIndex];
let apScUrl = orgnUrls[apScIndex];

console.log(frbUrl);

// ترتيب عشوائي دون تعديل المصفوفة الأصلية
function gtRndmUrl(urls) {
  const rndmUrls = [...urls];

  for (let i = rndmUrls.length - 1; i > 0; i--) {
    const rndm = Math.floor(Math.random() * (i + 1));

    [rndmUrls[i], rndmUrls[rndm]] =
      [rndmUrls[rndm], rndmUrls[i]];
  }

  return rndmUrls;
}

// الانتقال إلى الرابط التالي
function gtNxtUrl(urls, index) {
  if (!urls.length) {
    throw new Error("No URLs available");
  }

  return (index + 1) % urls.length;
}

const EXCHANGES = {
  binance: {
    name: "Binance",
    exchangeInfoUrl: "https://api.binance.com/api/v3/exchangeInfo",
    tickerPriceUrl: "https://api.binance.com/api/v3/ticker/price",
    intervalData: 10000,
  },

  mexc: {
    name: "MEXC",
    exchangeInfoUrl: "https://api.mexc.com/api/v3/exchangeInfo",
    tickerPriceUrl: "https://api.mexc.com/api/v3/ticker/price",
    intervalData: 10000,
  },

  kucoin: {
    name: "KuCoin",
    exchangeInfoUrl: "https://api.kucoin.com/api/v2/symbols",
    tickerPriceUrl: "https://api.kucoin.com/api/v1/market/allTickers",
    intervalData: 10000,
  },

  coingecko: {
    name: "CoinGecko",
    exchangeInfoUrl: "https://api.coingecko.com/api/v3/coins/list",
    tickerPriceUrl: "https://api.coingecko.com/api/v3/simple/price",
    intervalData: 10000,
  },

  okx: {
    name: "OKX",
    exchangeInfoUrl: "https://www.okx.com/api/v5/public/instruments?instType=SPOT",
    tickerPriceUrl: "https://www.okx.com/api/v5/market/tickers?instType=SPOT",
    intervalData: 10000,
  },

  bybit: {
    name: "Bybit",
    exchangeInfoUrl: "https://api.bybit.com/v5/market/instruments-info?category=spot",
    tickerPriceUrl: "https://api.bybit.com/v5/market/tickers?category=spot",
    intervalData: 10000,
  },

  bitget: {
    name: "Bitget",
    exchangeInfoUrl: "https://api.bitget.com/api/v2/spot/public/symbols",
    tickerPriceUrl: "https://api.bitget.com/api/v2/spot/market/tickers",
    intervalData: 10000,
  },

  lbank: {
    name: "LBank",
    exchangeInfoUrl: "https://api.lbkex.com/v2/ticker.do?symbol=all",
    tickerPriceUrl: "https://api.lbkex.com/v2/ticker.do?symbol=",
    intervalData: 10000,
  },

  coincap: {
    name: "CoinCap",
    exchangeInfoUrl: "https://api.coincap.io/v2/assets",
    tickerPriceUrl: "https://api.coincap.io/v2/assets",
    intervalData: 10000,
  },

  kraken: {
    name: "Kraken",
    exchangeInfoUrl: "https://api.kraken.com/0/public/AssetPairs",
    tickerPriceUrl: "https://api.kraken.com/0/public/Ticker",
    intervalData: 10000,
  },

  coinbase: {
    name: "Coinbase",
    exchangeInfoUrl: "https://api.exchange.coinbase.com/products",
    tickerPriceUrl: "https://api.exchange.coinbase.com/products",
    intervalData: 10000,
  },

  cryptocompare: {
    name: "Cryptocompare",
    exchangeInfoUrl: "https://min-api.cryptocompare.com/data/all/coinlist",
    tickerPriceUrl: "https://min-api.cryptocompare.com/data/price",
    intervalData: 10000,

    gturl: async (smbl) => {
      const ky = await gtApiKey();

      return `https://min-api.cryptocompare.com/data/price?fsym=${encodeURIComponent(smbl)}&tsyms=USDT&api_key=${encodeURIComponent(ky)}`;
    },
  },

  nasdaq: {
    name: "NASDAQ",
    exchangeInfoUrl: apScUrl,
    tickerPriceUrl: apScUrl,
    intervalData: 3600000,
  },
};

const exchs = [
  "HKEX",
  "LSE",
  "NSE",
  "SIX",
  "XSWX",
  "XPAR",
  "XSHG",
  "XSHE",
  "XSES",
  "nyse",
  "nasdaq",
  "gateIoSmbls",
  "other",
];

exchs.forEach((ex) => {
  EXCHANGES[ex] = {
    ...EXCHANGES.nasdaq,
    name: ex,
  };
});

////////////////////////////////////////////////////////

const otherPrpos = [
  "BMW.DE",
  "XAUT-USD",
  "XAGX-USD",
  "CL=F",
  "SI=F",
  "HG=F",
  "PL=F",
  "PA=F",
];

////////////////////////////////////////////////////////

// طلب البيانات من الخادم
async function ftchFnctn(body, url = null) {
  if (!url) {
    frbIndex = gtNxtUrl(frbsUrls, frbIndex);
    frbUrl = frbsUrls[frbIndex];
    url = frbUrl;
  }

  const options =
    body === null
      ? undefined
      : {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(body),
        };

  try {
    const response = await fetch(url, options);

    if (!response.ok) {
      throw new Error(
        `HTTP Error ${response.status}: ${response.statusText}`
      );
    }

    return await response.json();

  } catch (error) {
    console.error("Fetch error:", error);
    throw error;
  }
}

// طلب البيانات من Google Apps Script
async function ftchFnctnAPPs(body) {
  apScIndex = gtNxtUrl(orgnUrls, apScIndex);
  apScUrl = orgnUrls[apScIndex];

  try {
    const response = await fetch(apScUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      throw new Error(
        `HTTP Error ${response.status}: ${response.statusText}`
      );
    }

    return await response.json();

  } catch (error) {
    console.error("Fetch error:", error);
    throw error;
  }
}
