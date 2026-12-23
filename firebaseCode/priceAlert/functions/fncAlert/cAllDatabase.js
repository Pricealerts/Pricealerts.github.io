// استيراد مكتبة Firebase Admin SDK
import { getDatabase } from "firebase-admin/database";
import { EXCHANGES_CONFIG, rndmKey } from "./cnstnts.js";
import { sendTelegramMessage } from "./srchSmbls.js";
import { sndEmail } from "./sndEmail.js";
//import { price, srchSmbls } from "./yhoCode.js";

//import { sndEmail } from "./sndEmail.js";

let postsRef;
let db;
/**
 * دالة لإضافة تنبيه جديد إلى Realtime Database
 * @param alert - البيانات التي سيتم إضافتها
 */
async function cAllDatabase(data) {
	// ✅ تهيئة القاعدة مرة واحدة فقط عند أول استدعاء (Lazy Init)
	if (!db) db = getDatabase();
	if (!postsRef) postsRef = db.ref("alerts");
	//data.uid = btoa(data.userEmail);

	if (!data.p) data.p = false; // paid
	try {
		const action = data.action;
		let rspns;
		if (action == "gtAlerts") rspns = await gtAlerts(data);
		else if (action == "setAlert") rspns = await setAlerte(data);
		else if (action === "dltAlrt") rspns = await dltAlrt(data);
		else if (action === "paydClion") rspns = await paydClion(data);
		else if ([
			"sndMsgCnferIn",
			"sndMsgCnfer",
			"addAccont",
			"updtPsw",
			"cnfrmCode",
			"verifyIdToken",
		].includes(action)) rspns = await sndEmail(data, db);
		else if (action === "appscrpt") {
			const promises = data.promises.map(prm => cAllDatabase(prm));
			await Promise.all(promises);
			rspns = false;
		} else if (action === "gtApiKy") rspns = rndmKey();
		else if (action === "chngdyli") rspns = await chngdyli(data);//nta3 paymnt
		else rspns = { stat: false, message: "Action not recognized" };
		return rspns;
	} catch (error) {
		console.log("error action = " + data.action);
		console.error("❌ Error in cAllDatabase:", error);
	}
}

///////////// function gat alert
async function gtAlerts(data) {
	let dtRspns;
	try {
		if (data.chid == "all") dtRspns = await postsRef.get();
		else dtRspns = await postsRef.child(`cht${data.chid}`).get();
		if (!dtRspns.exists()) return { stat: false };
		return { stat: true, alerts: dtRspns.val() };
	} catch (error) {
		// Provide an Error object
		throw new Error(
			"حدث خطأ: " + (error && error.message ? error.message : String(error)),
		);
	}
}

///// the functions
/* const alrtAdd = {
		e: data.e, // e بدلاً من exchangeId
		s: data.s, // s بدلاً من symbol
		t: data.t, // t بدلاً من targetPrice
		c: data.c, // c بدلاً من alertCondition
		f: data.f, //f: factorPric,
		//  r: new Date().toLocaleString(), // requestTime
	}; */
async function setAlerte(data) {
	const rspns = {};
	if (!data.id || !data.e || !data.s || !data.t || !data.tId || !data.c)
		console.log("الرجاء توفير جميع البيانات المطلوبة لتعيين تنبيه تيليجرام.");
	const { e, s, t, c, f, prc } = data;
	const alrtAdd = { e, s, t, c, f, prc };
	if (data.mt) alrtAdd.mt = data.mt;
	if (data.e2) alrtAdd.e2 = data.e2;
	try {
		if (data.isAlrd) {
			const rspns = await msgPrc(data.tId, alrtAdd);
			if (!rspns.success) return { status: "notSuccess" };
			rspns.status = "success";
			return rspns;
		}
		const okUser = await cntctUser(data);
		if (!okUser.okRspns) return okUser;
		await postsRef.child(`cht${data.tId}/id${data.id}`).set(alrtAdd);
		rspns.status = "success";
		return rspns;
	} catch (error) {
		rspns.status = "notSuccess";
		rspns.message = error;
		console.error(`فشل تخزين لـ ${data.s} : `, error);
		return rspns;
	}
}

async function msgPrc(tId, data) {
	const message = `🔔 تنبيه سعر ${data.s} في منصة <b> ${EXCHANGES_CONFIG[data.e].name} </b>
	 بلغت <b> ${data.prc} </b> (الشرط: السعر ${data.c === "l" ? "أقل من أو يساوي" : "أعلى من أو يساوي"}
	${data.t})`;
	const rspns = await sendTelegramMessage(tId, message);
	return rspns;
}

async function cntctUser(data) {
	const idChat = data.tId;
	let rspns = {};
	try {
		const callDb = db.ref(`alCId/c${idChat}`);
		const getChId = await callDb.get();
		let counter = 1; //counter
		console.log('data is ');
		console.log(JSON.stringify(data));
		
		if (!getChId.exists()) {
			let message = `لقد قمت بتعين تنبيه على  ${EXCHANGES_CONFIG[data.e].name}! 
				ل<b> ${data.s} </b>  
				(الشرط: السعر   ${data.c === "l" ? "أقل من أو يساوي" : "أعلى من أو يساوي"} ${data.t
				} )
				سيتم تبليغك فور تحقيق الشرط
				شكرا`;
			const sendMsg = await sendTelegramMessage(idChat, message);
			if (sendMsg.success) {
				await callDb.set(counter);
				rspns.okRspns = true;
			} else {
				rspns.status = "notSuccess";
				rspns.okRspns = false;
				rspns.msg = sendMsg;
			}
			return rspns;
		}
		counter = getChId.val();
		if (counter <= 5) rspns.okRspns = true;
		else if (counter > 5 && data.uid) {
			const calDbEml = db.ref(`users/${data.uid}/df`);
			const gtDf = await calDbEml.get();
			if (!gtDf.exists()) {
				rspns.status = "notPayd";
				rspns.okRspns = false;
			} else {
				const df = gtDf.val();
				const toDy = Math.floor(Date.now() / 86400000); //n7sbo lyam
				const tdy2 = Number(toDy.toString().slice(1));  // ngl3o r9m lawal
				if (tdy2 > df) {
					rspns.status = "notPaid";
					rspns.okRspns = false;
				} else rspns.okRspns = true;
			}
		} else if (!data.uid) {
			rspns.status = "notPaid";
			rspns.okRspns = false;
		} else rspns = { okRspns: false, status: "errorNotfond" };
		return rspns;
	} catch (error) {
		rspns.status = "notSuccess";
		rspns.okRspns = false;
		rspns.error = error;
		return rspns;
	}
}
///////// delet alert
async function dltAlrt(data) {
	const chatId = data.tId;
	const chSnd = chatId.slice(3);
	const alrtId = data.id;
	if (alrtId.length == 0) return { status: "error", message: 'no' };
	try {
		const ref = postsRef.child(`${chatId}/${alrtId}`);
		let getChId = await ref.get();
		if (data.alrt) await msgPrc(chSnd, data);
		if (data.alrtOk || data.alrt) await addOfCnt(chSnd);
		if (getChId.exists()) await ref.remove();
		return { status: "success" };
	} catch (error) {
		console.error("❌ خطأ أثناء الحذف:", error);
		throw error;
	}
}
async function addOfCnt(chSnd) {
	const callDb = db.ref(`alCId/c${chSnd}`);
	const getChId = await callDb.get();
	if (!getChId.exists()) return false;
	let gtChId = getChId.val();
	if (gtChId > 7) return false;
	gtChId++;
	await callDb.set(gtChId);
	return true;
}

async function chngdyli(data) {
	console.log('rah chngdyli');
	const callDb = db.ref(`users/${data.uid}`);
	const user = await callDb.get();
	if (!user.exists()) return { okRspns: false };
	let userVal = user.val();
	const mScnds = Date.now();
	const toDy = Math.floor(mScnds / 86400000);
	const tdy2 = Number(toDy.toString().slice(1));  // ngl3o r9m lawal
	userVal.df = tdy2 + data.dyAdd;
	const cobone = userVal?.cbn || mScnds.toString(16).toUpperCase().slice(1);
	userVal.cbn = cobone; //cobone
	await callDb.set(userVal);
	return { okRspns: true, cobone };
}

export { cAllDatabase };
