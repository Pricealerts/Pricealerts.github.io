import axios from "axios";
import { getDatabase } from "firebase-admin/database";
import { HttpsError } from "firebase-functions/v2/https";
import { ethers } from "ethers";

let db;
const FIREBASE_URL = "https://proxyrequestv2-zzdsz5x2ea-ew.a.run.app";

// دالة مساعدة لتفعيل الاشتراك عبر الخادم الخارجي
async function activateSubscription(uid, dyAdd) {
  const payload = {
    action: "chngdyli",
    uid: uid,
    dyAdd: dyAdd,
    orgn: "appsScriptDadi",
  };
  const rslt = await axios.post(FIREBASE_URL, payload);
  return rslt.data;
}

async function gtpymntDadi(data) {
  const { sendTelegramMessage, dadiChatId } = await import("./fnctns.js");
  db ||= getDatabase();
  const { cbn, adrs, eml } = data;

  try {
    const c = await db.ref(`cbns/${cbn}/c`).get();
    if (!c.exists()) return { statusMsge: false };

    const compte = c.val();
    const msag = `
      مرحبا عبدالهادي: <br />
      صاحب هذا العنوان : <br />
      ${adrs}<br />
      email : <br />
      ${eml}<br />
      : يطلب ماله وهو <br />
      ${compte}$
    `;
    const chatIdAbdelhadi = dadiChatId();
    await sendTelegramMessage(chatIdAbdelhadi, msag);
    return { statusMsge: true };
  } catch (error) {
    console.error("gtpymntDadi Error:", error);
    return { statusMsge: false };
  }
}
const BSC_RPC_URL = "https://bsc-dataseed.bnbchain.org";
const USDT_CONTRACT_ADDRESS = "0x55d398326f99059ff775485246999027b3197955";
const ERC20_ABI = ["event Transfer(address indexed from, address indexed to, uint256 value)"];
const expectedReceiver = "0xed54425611a1262d6d594cecdb6de883ef6f9952";

async function ispyde(data) {
  db ||= getDatabase();
  const { txHash } = data;
  // 1. التحقق الصارم من صيغة txHash
  if (!txHash || !/^0x([A-Fa-f0-9]{64})$/.test(txHash)) {
    throw new HttpsError("invalid-argument", "معرّف المعاملة (txHash) غير صحيح.");
  }

  const shortId = txHash.slice(2, 18).toLowerCase();
  const txRef = db.ref(`tx/${shortId}`);

  try {
    // 2. فحص سريع لتجنب استهلاك موارد البلوك تشين إذا كانت المعاملة مسجلة
    const snapshot = await txRef.get();
    if (snapshot.exists()) return { verified: false, status: "already_used" };
    const provider = new ethers.JsonRpcProvider(BSC_RPC_URL);
    const receipt = await provider.getTransactionReceipt(txHash);

    if (!receipt) return { verified: false, status: "pending_or_not_found" };
    if (receipt.status !== 1) return { verified: false, status: "failed" };

    // 3. تصحيح حساب الأيام (block.timestamp يكون بالثواني)
    const block = await provider.getBlock(receipt.blockNumber);
    const dyTrsnfr = Math.floor(block.timestamp / 86400);
    const thsDy = Math.floor(Date.now() / 86400000);
    if (thsDy - dyTrsnfr > 90) return { verified: false, status: "retard" };

    // 4. جلب بيانات الكوبون إن وجد
    let discount = 1;
    let bnft = 0;
    let cmpt = 0;
    let dbMolCbn = null;

    if (data?.cbn) {
      dbMolCbn = db.ref(`cbns/${data.cbn}`);
      const valu = await dbMolCbn.get();
      if (valu.exists()) {
        discount = 0.8;
        bnft = valu.val()?.b ?? 0;
        cmpt = valu.val().c ?? 0;
      }
    }

    // 5. فحص سجلات التحويل
    const iface = new ethers.Interface(ERC20_ABI);
    let transferVerified = false;
    let actualAmount = 0;
    let tipAbonmt = 0;
    let rest = 0;
    let brPrft = 0.1;

    for (const log of receipt.logs) {
      if (log.address.toLowerCase() === USDT_CONTRACT_ADDRESS) {
        try {
          const parsedLog = iface.parseLog(log);
          if (parsedLog && parsedLog.name === "Transfer") {
            const toAddress = parsedLog.args.to.toLowerCase();
            const amount = parseFloat(ethers.formatUnits(parsedLog.args.value, 18));
            if (toAddress === expectedReceiver) {
              actualAmount = amount;
              if (amount >= 24.5 * discount) {
                transferVerified = true;
                tipAbonmt = 365; brPrft = 0.2;
                rest = amount - (25 * discount);
              } else if (amount >= 2.45 * discount) {
                transferVerified = true;
                tipAbonmt = 31; brPrft = 0.1;
                rest = amount - (2.5 * discount);
              }
              break;
            }
          }
        } catch (e) {
          // تجاهل السجلات التي لا تطابق حدث Transfer
          continue;
        }
      }
    }

    // إيقاف العملية قبل حجز المعاملة إذا كان المبلغ غير مطابق
    if (!transferVerified) return { verified: false, status: "mismatch" };

    // 6. الحفظ الذري الآن بعد التأكد من صحة المبلغ
    const txResult = await txRef.transaction((currentData) => {
      if (currentData !== null) return; // إلغاء التحديث إذا سبقه طلب آخر
      return Number(thsDy.toString().slice(1));
    });
    if (!txResult.committed) return { verified: false, status: "already_used" };
    // 7. تفعيل الاشتراك وتحديث الأرباح
    const response = await activateSubscription(data.uid, tipAbonmt);
    if (response.okRspns) {
      const rs = rest > 0 ? Math.floor(rest * 100) / 100 : 0;
      // إضافة أرباح صاحب الكوبون
      if (discount !== 1) {
        cmpt += actualAmount * bnft;
        cmpt = Math.ceil(cmpt * 100) / 100;
        await dbMolCbn.update({ b: bnft, c: cmpt });
      }

      // تحديث أو إنشاء كوبون المشتري الجديد وإضافة الباقي (rest) لرصيده
      const cobone = response.cobone;
      const rf = db.ref(`cbns/${cobone}`);
      const rslt = await rf.get();

      if (rslt.exists()) {
        await rf.update({ b: brPrft, c: (rslt.val().c ?? 0) + rs });
      } else {
        await rf.set({ b: brPrft, c: rs });
      }

      return {
        verified: true,
        status: "success",
        amountReceived: actualAmount,
        cobone,
      };
    } else {
      // في حال فشل السيرفر الخارجي، نحذف قفل المعاملة ليتمكن المستخدم من المحاولة لاحقاً
      await txRef.remove();
      return { verified: false, status: "rasend" };
    }
  } catch (error) {
    console.error("Blockchain Verification Error:", error);
    throw new HttpsError("internal", "حدث خطأ أثناء التحقق من المعاملة.");
  }
}

async function vrfUsdtTr(data) {
  try {
    db ||= getDatabase();
    if (data.how === "norml") return await ispyde(data);

    const cobonRef = db.ref(`cbns/${data.cbn}`);
    const cobon = await cobonRef.get();
    if (!cobon.exists()) return { verified: false, status: "mismatch" };

    const cmpt = cobon.val().c ?? 0;
    const bnfs = 1 - (cobon.val().b ?? 0);
    const totlAbnm = data.option * bnfs * 0.8;

    if (cmpt < totlAbnm) return { verified: false, status: "insufficient" };

    // تحديد مدة الاشتراك بناءً على السعر (option)
    const dyAdd = data.option >= 25 ? 365 : 31;

    // تفعيل الاشتراك أولاً قبل خصم الرصيد
    const response = await activateSubscription(data.uid, dyAdd);
    if (!response.okRspns) {
      return { verified: false, status: "rasend" };
    }

    const rst = Math.max(0, Math.round((cmpt - totlAbnm) * 100) / 100);
    await cobonRef.update({ c: rst });

    return { verified: true, status: "is" };
  } catch (error) {
    console.error("vrfUsdtTr Error:", error);
    throw new HttpsError("internal", "حدث خطأ أثناء الدفع بالرصيد.");
  }
}

async function cnfrmCbn(data) {
  try {
    db ||= getDatabase();
    const cobon = await db.ref(`cbns/${data.cbnVal}`).get();
    return { statusMsge: cobon.exists() ? "ok" : "noRslt" };
  } catch (error) {
    return { statusMsge: "no" };
  }
}

async function ctCbn(data) {
  try {
    db ||= getDatabase();
    const cobon = await db.ref(`cbns/${data.cbn}`).get();
    if (cobon.exists()) return { statusMsge: true, valu: cobon.val() };
    return { statusMsge: false };
  } catch (error) {
    return { statusMsge: "no" };
  }
}

export { gtpymntDadi, vrfUsdtTr, cnfrmCbn, ctCbn };
