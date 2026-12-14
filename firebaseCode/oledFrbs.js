
import axios from "axios";
import { getDatabase } from "firebase-admin/database";
import { HttpsError } from "firebase-functions/v2/https";
import { ethers } from "ethers";

let db;

const BSC_RPC_URL = "https://bsc-dataseed.bnbchain.org";

const USDT_CONTRACT_ADDRESS =
	"0x55d398326f99059ff775485246999027b3197955";

const EXPECTED_RECEIVER =
	"0xed54425611a1262d6d594cecdb6de883ef6f9952";

const USDT_DECIMALS = 18;
const UNIT = 10n ** 18n;

const ERC20_ABI = [
	"event Transfer(address indexed from, address indexed to, uint256 value)"
];

const iface = new ethers.Interface(ERC20_ABI);
const TRANSFER_TOPIC = ethers.id(
	"Transfer(address,address,uint256)"
);

function getDb() {
	if (!db) db = getDatabase();
	return db;
}

function roundMoney(value) {
	return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function formatUsdt(value) {
	return Number(
		ethers.formatUnits(value, USDT_DECIMALS)
	);
}

// --------------------------------------------------
// Telegram notification
// --------------------------------------------------

async function gtpymntDadi(data) {
	try {
		const { sendTelegramMessage, dadiChatId } =
			await import("./fnctns.js");

		const database = getDb();

		const { cbn, adrs, eml } = data;

		if (!cbn) {
			return { statusMsge: false };
		}

		const c = await database.ref(`cbns/${cbn}/c`).get();

		if (!c.exists()) {
			return { statusMsge: false };
		}

		const compte = c.val();

		const msag = `
مرحبا عبدالهادي:
صاحب هذا العنوان:
${adrs || ""}
Email:
${eml || ""}
يطلب ماله وهو:
${compte}$
`;

		await sendTelegramMessage(dadiChatId(), msag);

		return { statusMsge: true };

	} catch (error) {
		console.error("gtpymntDadi Error:", error);
		return { statusMsge: false };
	}
}

// --------------------------------------------------
// BNB Smart Chain USDT verification
// --------------------------------------------------

async function ispyde(data) {
	const database = getDb();

	console.log("ispyde started");

	const { txHash } = data;

	if (
		typeof txHash !== "string" ||
		!/^0x[a-fA-F0-9]{64}$/.test(txHash)
	) {
		throw new HttpsError(
			"invalid-argument",
			"معرّف المعاملة غير صحيح."
		);
	}

	if (!ethers.isAddress(EXPECTED_RECEIVER)) {
		throw new HttpsError(
			"internal",
			"عنوان المحفظة غير صحيح."
		);
	}

	const normalizedHash = txHash.toLowerCase();

	// استخدام Hash كامل لمنع التصادم
	const txRef = database.ref(`tx/${normalizedHash}`);

	try {
		const provider = new ethers.JsonRpcProvider(BSC_RPC_URL);

		// التأكد من الشبكة
		const network = await provider.getNetwork();

		if (network.chainId !== 56n) {
			throw new Error("Invalid blockchain network");
		}

		// جلب إيصال المعاملة
		const receipt = await provider.getTransactionReceipt(
			normalizedHash
		);

		if (!receipt) {
			return {
				verified: false,
				status: "pending_or_not_found"
			};
		}

		if (receipt.status !== 1) {
			return {
				verified: false,
				status: "failed"
			};
		}

		// جلب الكتلة
		const block = await provider.getBlock(
			receipt.blockNumber
		);

		if (!block) {
			return {
				verified: false,
				status: "pending_or_not_found"
			};
		}

		// التحقق من عمر المعاملة
		const txTime = block.timestamp * 1000;

		const currentDay = Math.floor(
			Date.now() / 86400000
		);

		const transactionDay = Math.floor(
			txTime / 86400000
		);

		const differenceDays = currentDay - transactionDay;

		if (differenceDays > 90 || differenceDays < 0) {
			return {
				verified: false,
				status: "retard"
			};
		}

		// قراءة بيانات الكوبون
		let discountNumerator = 1n;
		let discountDenominator = 1n;

		let bnft = 0;
		let cmpt = 0;

		let dbMolCbn = null;

		if (data.cbn) {
			dbMolCbn = database.ref(`cbns/${data.cbn}`);

			const couponSnapshot = await dbMolCbn.get();

			if (couponSnapshot.exists()) {
				const coupon = couponSnapshot.val();

				discountNumerator = 4n;
				discountDenominator = 5n;

				bnft = Number(coupon.b ?? 0);
				cmpt = Number(coupon.c ?? 0);

				if (
					!Number.isFinite(bnft) ||
					!Number.isFinite(cmpt) ||
					bnft < 0
				) {
					throw new Error("Invalid coupon data");
				}
			} else {
				dbMolCbn = null;
			}
		}

		// البحث عن تحويلات USDT الصحيحة
		let actualAmountBig = 0n;

		const expectedReceiver = EXPECTED_RECEIVER.toLowerCase();

		for (const log of receipt.logs) {

			if (
				log.address.toLowerCase() !==
				USDT_CONTRACT_ADDRESS.toLowerCase()
			) {
				continue;
			}

			if (
				!log.topics ||
				log.topics[0] !== TRANSFER_TOPIC
			) {
				continue;
			}

			const parsedLog = iface.parseLog({
				topics: log.topics,
				data: log.data
			});

			if (!parsedLog || parsedLog.name !== "Transfer") {
				continue;
			}

			const toAddress = parsedLog.args.to.toLowerCase();

			if (toAddress !== expectedReceiver) {
				continue;
			}

			actualAmountBig += parsedLog.args.value;
		}

		// لا نقبل معاملة بدون تحويل إلى المحفظة المطلوبة
		if (actualAmountBig <= 0n) {
			return {
				verified: false,
				status: "mismatch"
			};
		}

		const actualAmount = formatUsdt(actualAmountBig);

		console.log("USDT received:", actualAmount);

		// حساب المبالغ باستخدام BigInt
		const thresholdHigh =
			(245n * 10n ** 17n * discountNumerator) /
			discountDenominator;

		const thresholdLow =
			(245n * 10n ** 16n * discountNumerator) /
			discountDenominator;

		const costHigh =
			(25n * UNIT * discountNumerator) /
			discountDenominator;

		const costLow =
			(25n * 10n ** 17n * discountNumerator) /
			discountDenominator;

		let transferVerified = false;
		let tipAbonmt = 0;
		let brPrft = 0.1;
		let restBig = 0n;

		if (actualAmountBig >= thresholdHigh) {
			transferVerified = true;

			tipAbonmt = 365;
			brPrft = 0.2;

			restBig = actualAmountBig - costHigh;

		} else if (actualAmountBig >= thresholdLow) {
			transferVerified = true;

			tipAbonmt = 31;
			brPrft = 0.1;

			restBig = actualAmountBig - costLow;
		}

		if (!transferVerified) {
			return {
				verified: false,
				status: "mismatch"
			};
		}

		if (restBig < 0n) {
			restBig = 0n;
		}

		const rest = formatUsdt(restBig);

		// منع إعادة استخدام المعاملة
		// لا نسجل المعاملة قبل اكتمال التحقق من التحويل
		const txResult = await txRef.transaction(
			currentData => {
				if (currentData !== null) {
					return;
				}

				return {
					status: "processing",
					createdAt: Date.now(),
					uid: data.uid || null
				};
			}
		);

		if (!txResult.committed) {
			return {
				verified: false,
				status: "already_used"
			};
		}

		// إضافة أيام الاشتراك
		const FIREBASE_URL =
			"https://proxyrequestv2-zzdsz5x2ea-ew.a.run.app";

		let response;

		try {
			const rslt = await axios.post(
				FIREBASE_URL,
				{
					action: "chngdyli",
					uid: data.uid,
					dyAdd: tipAbonmt,
					orgn: "appsScriptDadi"
				},
				{
					timeout: 20000
				}
			);

			response = rslt.data;

		} catch (error) {
			console.error("Subscription API Error:", error);

			// تبقى المعاملة processing لمنع تكرار إضافة الاشتراك
			return {
				verified: false,
				status: "rasend"
			};
		}

		console.log(
			"Subscription response:",
			JSON.stringify(response)
		);

		if (!response || !response.okRspns) {
			return {
				verified: false,
				status: "rasend"
			};
		}

		// تحديث أرباح صاحب الكوبون
		if (dbMolCbn) {

			const couponUpdate = await dbMolCbn.transaction(
				current => {
					if (current === null) {
						return;
					}

					const currentBalance = Number(current.c ?? 0);

					if (!Number.isFinite(currentBalance)) {
						return;
					}

					return {
						...current,
						b: current.b ?? bnft,
						c: roundMoney(
							currentBalance + actualAmount * bnft
						)
					};
				}
			);

			if (!couponUpdate.committed) {
				console.error("Coupon balance update failed");

				return {
					verified: false,
					status: "rasend"
				};
			}
		}

		// إضافة رصيد صاحب الكوبون الناتج عن العملية
		const cobone = response.cobone;

		if (
			typeof cobone !== "string" ||
			!cobone.trim()
		) {
			throw new Error("Invalid response cobone");
		}

		const rf = database.ref(`cbns/${cobone}`);

		const couponResult = await rf.transaction(
			current => {
				if (current === null) {
					return {
						b: brPrft,
						c: rest
					};
				}

				const currentBalance = Number(current.c ?? 0);

				if (!Number.isFinite(currentBalance)) {
					return;
				}

				return {
					...current,
					b: current.b ?? brPrft,
					c: roundMoney(currentBalance + rest)
				};
			}
		);

		if (!couponResult.committed) {
			console.error("Beneficiary balance update failed");

			return {
				verified: false,
				status: "rasend"
			};
		}

		// تسجيل نجاح العملية
		await txRef.update({
			status: "completed",
			completedAt: Date.now()
		});

		return {
			verified: true,
			status: "success",
			amountReceived: actualAmount,
			cobone
		};

	} catch (error) {

		console.error(
			"Blockchain Verification Error:",
			error
		);

		if (error instanceof HttpsError) {
			throw error;
		}

		throw new HttpsError(
			"internal",
			"حدث خطأ في ispyde."
		);
	}
}

// --------------------------------------------------
// Coupon payment
// --------------------------------------------------

async function vrfUsdtTr(data) {
	try {
		console.log("rah vrfUsdtTr");

		const database = getDb();

		if (data.how === "norml") {
			return await ispyde(data);
		}

		if (
			!data.cbn ||
			!Number.isFinite(Number(data.option)) ||
			Number(data.option) <= 0
		) {
			return {
				verified: false,
				status: "mismatch"
			};
		}

		const couponRef = database.ref(
			`cbns/${data.cbn}`
		);

		const cobon = await couponRef.get();

		if (!cobon.exists()) {
			return {
				verified: false,
				status: "mismatch"
			};
		}

		const coupon = cobon.val();

		const bnfs = 1 - Number(coupon.b);

		if (
			!Number.isFinite(bnfs) ||
			bnfs < 0 ||
			bnfs > 1
		) {
			return {
				verified: false,
				status: "mismatch"
			};
		}

		const totlAbnm = roundMoney(
			Number(data.option) * bnfs * 0.8
		);

		// خصم الرصيد بطريقة ذرية لمنع الخصم المزدوج
		const transactionResult = await couponRef
			.child("c")
			.transaction(current => {

				if (current === null) {
					return;
				}

				const balance = Number(current);

				if (
					!Number.isFinite(balance) ||
					balance < totlAbnm
				) {
					return;
				}

				return roundMoney(balance - totlAbnm);
			});

		if (!transactionResult.committed) {
			return {
				verified: false,
				status: "insufficient"
			};
		}

		return {
			verified: true,
			status: "is"
		};

	} catch (error) {

		console.error(
			"vrfUsdtTr Error:",
			error
		);

		throw new HttpsError(
			"internal",
			"حدث خطأ vrfUsdtTr."
		);
	}
}

// --------------------------------------------------
// Confirm coupon
// --------------------------------------------------

async function cnfrmCbn(data) {
	try {
		const database = getDb();

		const cobon = await database
			.ref(`cbns/${data.cbnVal}`)
			.get();

		return {
			statusMsge: cobon.exists() ? "ok" : "noRslt"
		};

	} catch (error) {
		console.error("cnfrmCbn Error:", error);

		return {
			statusMsge: "no"
		};
	}
}

// --------------------------------------------------
// Get coupon
// --------------------------------------------------

async function ctCbn(data) {
	try {
		const database = getDb();

		const cobon = await database
			.ref(`cbns/${data.cbn}`)
			.get();

		if (!cobon.exists()) {
			return {
				statusMsge: false
			};
		}

		return {
			statusMsge: true,
			valu: cobon.val()
		};

	} catch (error) {
		console.error("ctCbn Error:", error);

		return {
			statusMsge: "no"
		};
	}
}

// --------------------------------------------------
// Exports
// --------------------------------------------------

export {
	gtpymntDadi,
	vrfUsdtTr,
	cnfrmCbn,
	ctCbn
};
