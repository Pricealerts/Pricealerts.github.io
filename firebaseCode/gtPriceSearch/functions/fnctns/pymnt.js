import axios from "axios";
import { getDatabase } from "firebase-admin/database";
import { HttpsError } from "firebase-functions/v2/https";
import { ethers } from "ethers";

let db;
async function gtpymntDadi(data) {
	const { sendTelegramMessage, dadiChatId } = await import("./fnctns.js");
	if (!db) db = getDatabase();
	const { cbn, adrs, eml } = data;
	try {
		const c = await db.ref(`cbns/${cbn}/c`).get();
		if (!c.exists()) return { statusMsge: false };
		const compte=c.val()
		const msag = ` مرحبا عبدالهادي:  <br />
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
		return { statusMsge: false };
	}
}
async function ispyde(data) {
	// رابط الاتصال بشبكة BNB Smart Chain (RPC مجاني وعام)
	const BSC_RPC_URL = "https://binance.org";
	// العقد الذكي الرسمي لعملة USDT على شبكة BEP-20
	const USDT_CONTRACT_ADDRESS = "0x55d398326f99059ff775485246999027b3197955";
	// واجهة البرمجة المصغرة لقراءة حدث التحويل (Transfer Event)
	const ERC20_ABI = [
		"event Transfer(address indexed from, address indexed to, uint256 value)",
	];
	// expectedReceiver هذا نتاع المحفظة
	// expectedAmount  قيمة المبلغ المطلوب أو المتوقع استلامه من المستخدم بعملة USDT
	const { txHash } = data;
	const expectedReceiver = "0xed54425611a1262d6d594cecdb6de883ef6f9952";
	// 1. التحقق من وجود المدخلات الأساسية
	if (!txHash) {
		throw new HttpsError(
			"invalid-argument",
			"يرجى إرسال txHash و expectedReceiver و expectedAmount.",
		);
	}
	// 1. التحقق من صحة المدخلات وطول الـ txHash
	if (!txHash || !/^0x[a-fA-F0-9]{64}$/.test(txHash) || !expectedAmount) {
		throw new HttpsError(
			"invalid-argument",
			"معرّف المعاملة أو المبلغ غير صحيح.",
		);
	}

	// 2. استخراج 16 حرفاً فقط لتقليل حجم التخزين في المسار (Path)
	const shortId = txHash.slice(2, 18).toLowerCase();

	const txRef = db.ref(`tx/${shortId}`);
	try {
		// 3. فحص سريع: هل المعاملة موجودة مسبقاً في Realtime Database؟
		const snapshot = await txRef.once("value");
		if (snapshot.exists()) {
			return {
				verified: false,
				status: "already_used",
			};
		}
		const provider = new ethers.JsonRpcProvider(BSC_RPC_URL);
		// 2. جلب إيصال المعاملة (Transaction Receipt) للتأكد من نجاحها
		const receipt = await provider.getTransactionReceipt(txHash);
		if (!receipt) {
			return {
				verified: false,
				status: "pending_or_not_found",
			};
		}
		// status === 1 تعني أن المعاملة نجحت على البلوك تشين
		if (receipt.status !== 1) {
			return {
				verified: false,
				status: "failed",
			};
		}
		// 1. جلب بيانات الكتلة (Block) باستخدام رقم الكتلة الموجود في الإيصال
		const block = await provider.getBlock(receipt.blockNumber);
		// البلوك تشين يخزن الوقت بالثواني،
		const txDate = new Date(block.timestamp * 1);
		const dyTrsnfr = Math.floor(txDate / 86400); // هذا بالثانية
		const thsDy = Math.floor(Date.now() / 86400000); //هذا بالميلي ثانية
		const dfrnsDy = thsDy - dyTrsnfr;
		if (dfrnsDy > 90) return { verified: false, status: "retard" };
		let discount = 1;
		let bnft = 0; //porsontage li ydih binifet
		let cmpt = 0; //compte
		let dbMolCbn = false;
		if (data?.cbn) {
			dbMolCbn = db.ref(`cbns/${data.cbn}`);
			const valu = await dbMolCbn.get();
			if (valu.exists()) {
				discount = 0.8;
				bnft = valu.val().b ?? bnft; // ida kant bnft=0 ystkhdmha 3adi
				cmpt = valu.val().c ?? cmpt;
			}
		}
		// 3. فك تشفير السجلات (Logs) للبحث عن تحويل USDT تحديداً
		const iface = new ethers.Interface(ERC20_ABI);
		let transferVerified = false;
		let actualAmount = 0;
		let tipAbonmt = 0;
		let brPrft; //Buyer profits أرباح المشترك
		for (const log of receipt.logs) {
			// التأكد من أن العقد المتفاعل هو عقد USDT الرسمي وليس عملة وهمية
			if (log.address.toLowerCase() === USDT_CONTRACT_ADDRESS) {
				try {
					const parsedLog = iface.parseLog(log);
					if (parsedLog && parsedLog.name === "Transfer") {
						const toAddress = parsedLog.args.to.toLowerCase();
						// عملة USDT على شبكة BEP-20 تحتوي على 18 خانة عشرية (Decimals)
						const amount = parseFloat(
							ethers.formatUnits(parsedLog.args.value, 18),
						);
						// التحقق من تطابق عنوان المستلم والمبلغ
						if (toAddress === expectedReceiver) {
							actualAmount = amount;
							console.log("amount is :");
							console.log(amount);
							if (amount >= 24.5 * discount) {
								transferVerified = true;
								tipAbonmt = 365;
								brPrft = 0.2;
							} else if (amount >= 2.45 * discount) {
								transferVerified = true;
								tipAbonmt = 31;
								brPrft = 0.1;
							}
							break;
						}
					}
				} catch (err) {
					// تجاهل السجلات التي لا تطابق حدث Transfer
				}
			}
		}
		// 5. الحفظ الذري (Atomic Transaction) لمنع التكرار حتى لو ضغط المستخدم مرتين في نفس اللحظة
		const txResult = await txRef.transaction(currentData => {
			// إذا وجدنا قيمة موجودة بالفعل، نلغي العملية فوراً
			if (currentData !== null) return; // إرجاع undefined يلغي التحديث
			return Math.floor(Date.now() / 86400000);
		});
		// إذا لم يتم الالتزام بالعملية (committed === false)، فهذا يعني أن طلباً آخر سبقها بلحظة
		if (!txResult.committed) {
			return {
				verified: false,
				status: "already_used",
			};
		}
		if (transferVerified) {
			pymntMsge(request.data);
			const FIREBASE_URL =
				"https://europe-west1-pricealert-31787.cloudfunctions.net/proxyRequestV2";
			const data2 = {
				// nta3 li rah ysjl
				action: "chngdyli",
				uid: data.uid,
				dyAdd: tipAbonmt,
				brPrft,
			};

			const response = await axios.post(FIREBASE_URL, data2);
			if (response.okRspns) {
				if (discount != 1) {
					cmpt += actualAmount * bnft; //bonifis, profits  ارباح صاب الكوبون
					cmpt = Math.ceil(cmpt * 100) / 100;
					await dbMolCbn.set({ b: bnft, c: cmpt }); //Object.assign(data2, data3);
				}
				const cobone = response.cobone;
				const rf = db.ref(`cbns/${cobone}`);
				const rslt = await rf.get();
				if (rslt.exists() && rslt.val().b != brPrft) {
					const c = rslt.val().c; //c : compte
					await rf.set({ b: brPrft, c });
				} else if (!rslt.exists()) {
					await rf.set({ b: brPrft, c: 0 });
				}
				return {
					verified: true,
					status: "success",
					amountReceived: actualAmount,
					cobone,
				};
			} else {
				return {
					verified: false,
					status: "rasend",
				};
			}
		} else {
			return {
				verified: false,
				status: "mismatch",
			};
		}
	} catch (error) {
		console.error("Blockchain Verification Error:", error);
		throw new HttpsError(
			"internal",
			"حدث خطأ أثناء الاتصال بشبكة البلوك تشين.",
		);
	}
}

async function vrfUsdtTr(data) {
	try {
		db ||= getDatabase();
		if (data.how === "norml") return await ispyde(data);
		const cobon = await db.ref(`cbns/${data.cbn}`).get();
		if (!cobon.exists()) return { verified: false, status: "mismatch" };
		const cmpt = cobon.val().c;
		const bnfs = 1 - cobon.val().b;
		const totlAbnm = data.option * bnfs * 0.8;
		if (cmpt < totlAbnm) return { verified: false, status: "insufficient" };
		const rst = cmpt - totlAbnm;
		await db.ref(`cbns/${data.cbn}/c`).set(rst);
		return { verified: true, status: "is" };
	} catch (error) {
		console.error("Blockchain Verification Error:", error);
		throw new HttpsError(
			"internal",
			"حدث خطأ أثناء الاتصال بشبكة البلوك تشين.",
		);
	}
}

async function cnfrmCbn(data) {
	try {
		if (!db) db = getDatabase();
		const cobon = await db.ref(`cbns/${data.cbnVal}`).get();
		let rspns;
		if (cobon.exists()) {
			rspns = { statusMsge: "ok" };
		} else {
			rspns = { statusMsge: "noRslt" };
		}
		return rspns;
	} catch (error) {
		return { statusMsge: "no" };
	}
}
async function ctCbn(data) {
	try {
		if (!db) db = getDatabase();
		const cobon = await db.ref(`cbns/${data.cbn}`).get();
		let rspns;
		if (cobon.exists()) {
			rspns = { statusMsge: true, valu: cobon.val() };
		} else {
			rspns = { statusMsge: false };
		}
		return rspns;
	} catch (error) {
		return { statusMsge: "no" };
	}
}
export { gtpymntDadi, vrfUsdtTr, cnfrmCbn, ctCbn };
