import {
	auth,
	onAuthStateChanged,
	db,
	ref,
	update,
	signOut,
	updateProfile,
	storage,
	storageRef,
	uploadBytes,
	getDownloadURL,
} from "https://pricealerts.github.io/frbsJs/firebaseCode.js";
// const WEB_APP_URL = "https://script.google.com/macros/s/AKfycbzAoBdBnx3by3AwPW2H1zZQtGEVNiYux1DlVAj47Zz6hrTqORan378zeyDycwLXXZLJTA/exec"; // رابط apps script
let userBr;
const shrtUid = localStorage.uid;
const oldUsrNm = localStorage.userName;

onAuthStateChanged(auth, async user => {
	if (user) {
		userBr = user;

	} else {
		window.location.href = "/signin";
	}
});
gebi("sgnOutInLink").addEventListener("click", async () => {
	await onAuthStateChanged(auth, async user => {
		if (user) await signOut(auth);
		localStorage.clear();
		window.location.href = "/signin";
	});
});
let isChnge = false;
function vrfInpts(el) {
	el.addEventListener("input", () => {
		const newInpts = valInpts();
		if (newInpts != prmyrInpts || file) {
			gebi("saveBtn").style.backgroundColor = "#007bff";
			gebi("saveBtn").style.cursor = "pointer";
			isChnge = true;
		} else {
			gebi("saveBtn").style.backgroundColor = "#444";
			gebi("saveBtn").style.cursor = "not-allowed";
			isChnge = false;
		}
	});
}

slctAll(".inptSave").forEach(el => vrfInpts(el));

async function updateUserData(bodySet) {
	const userRef = ref(db, "users/" + shrtUid);
	try {
		await update(userRef, bodySet);
		console.log("تم التسجيل وتعديل البيانات ✔️");
		return true;
	} catch (error) {
		console.error("حدث خطأ في التحديث:", error);
		gebi("rspns").innerText = "حدث خطأ أعد المحاولة";
		gebi("rspns").style.color = "red";
		return false;
	}
}

gebi("formSave").addEventListener("submit", async e => {
	e.preventDefault();
	if (!isChnge) return false;
	isChnge = false;
	const newName = gebi("userName").innerText.trim();
	gebi("rspns").innerText = "جاري الحفظ ...";
	gebi("rspns").style.color = "black";
	if (newName.length < 2 || !newName) {
		gebi("rspns").innerText = "الرجاء إدخال اسم صحيح.";
		gebi("rspns").style.color = "red";
		setTimeout(() => {
			gebi("rspns").innerText = "";
		}, 15000);
		return false;
	}
	if (oldUsrNm !== newName) {
		localStorage.userName = newName;
		const userNm = auth.currentUser;
		try {
			await updateProfile(userNm, { displayName: newName });
		} catch (error) {
			console.error("حدث خطأ أثناء التحديث:", error);
		}
	}
	if (
		gebi("chtId1").value.length +
		gebi("chtId2").value.length +
		gebi("chtId3").value.length ==
		0
	) {
		gebi("rspns").innerText = "  لم تسجل أي chat Id ";
		gebi("rspns").style.color = "red";
		setTimeout(() => {
			gebi("rspns").innerText = "";
		}, 5000);
		return false;
	}
	const bodySet = {
		//userName: gebi("userName").innerText || "",
		c1: gebi("chtId1").value || "",
		c2: gebi("chtId2").value || "",
		c3: gebi("chtId3").value || "",
	};
	/////////////////////////// jiht limage
	if (file) {
		// ===== تغيير الصورة من Base64 =====
		if (!userBr) return alert("يجب تسجيل الدخول");
		const blob = base64ToBlob(file);
		const fileRef = storageRef(storage, `avatars/${shrtUid}`);
		// رفع الصورة
		await uploadBytes(fileRef, blob);
		// جلب الرابط
		const photoURL = await getDownloadURL(fileRef);
		console.log('photoURL is :');
		console.log(photoURL);

		const urlPlusId = photoURL + "usrId-" + shrtUid;
		// تحديث Firebase Auth
		await updateProfile(userBr, { photoURL: urlPlusId });
		console.log("تم تغيير الصورة بنجاح ✅");
		//bodySet.uP = "fs";
		localStorage.base64Pctr = file; //  base64
	}
	for (const key in bodySet) {
		if (localStorage[key] != bodySet[key]) {
			localStorage[key] = bodySet[key];
		}
	}

	try {
		//bodySet.uP = "";
		const resUpdate = await updateUserData(bodySet);
		if (resUpdate) {
			gebi("rspns").innerText = "تم الحفظ بنجاح ✅";
			gebi("rspns").style.color = "green";
			setTimeout(() => {
				gebi("rspns").innerText = "";

				window.location.href = "https://pricealerts.web.app";
			}, 3000);
		}
	} catch (error) {
		console.error("حدث خطأ في الرفع:", error);
		gebi("rspns").innerText = "حدث خطأ أعد المحاولة";
		gebi("rspns").style.color = "red";
	}
	file = null;
});

// ===== تحويل Base64 إلى Blob =====
function base64ToBlob(base64) {
	const parts = base64.split(",");
	const mime = parts[0].match(/:(.*?);/)[1];
	const binary = atob(parts[1]);
	const array = [];

	for (let i = 0; i < binary.length; i++) {
		array.push(binary.charCodeAt(i));
	}

	return new Blob([new Uint8Array(array)], { type: mime });
}
// const { c: cmpt = "", b: bnfs = "" } = cobnDt?.valu || {};
// const cobn = localStorage.getItem("cbn");
// localStorage.setItem("cmpt", cmpt);
// localStorage.setItem("bnfs", bnfs);
//Object.assign() y3tik wach kayn wtdkhl fih fi nfs lw9t  ktr mn 1 var
gtCbn();
async function gtCbn() {
	let cmpt = '0', bnfs = '0', cobn = '( ليس لديك كوبون )',
		btn = "";
	if (localStorage.cbn) {
		const bdy = { action: "ctCbn", smbl: { cbn: localStorage.cbn } };
		const cobnDt = await ftch(bdy);
		if (cobnDt.statusMsge) {
			({ c: cmpt, b: bnfs } = cobnDt.valu);
			({ cbn: cobn } = Object.assign(localStorage, { cmpt, bnfs }));
			btn = `<button id="dmndSld" 
				onclick="gebi('isPyd').style.display = 'flex';">
				استلام الأرباح</button>`;
		}
	}
	gebi("cbn").innerHTML = `	الكوبون الخاص بك هو :  <span>${cobn}</span> <br>
				نسبة أرباحك من كل إشتراك هو : <span>% ${bnfs * 100}</span> <br>
				حسابك هو :  <span>$ ${cmpt}</span> <br>
				${btn}`;
}

async function ftch(bdy) {
	const url = "https://rqststocks-wgqzo7cltq-ew.a.run.app";
	const response = await fetch(url, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(bdy),
	});
	const rslt = await response.json();
	return rslt;
}
gebi("gtPymnt").addEventListener("click", async () => {
	const adrs = gebi("adrs").value;
	const smbl = { cbn: localStorage.cbn, adrs, eml: localStorage.userEmail };
	const bdy = { action: "gtpymntDadi", smbl };
	gebi("updtng").innerText = "جاري الإرسال ...";
	gebi("updtng").style.color = "black";
	const rspns = await ftch(bdy);
	gebi("updtng").innerText = "";
	const cardAdrs = gebi("cardAdrs");
	if (rspns.statusMsge) {
		cardAdrs.innerHTML = `
				<div class="icon-circle">
					<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"
						xmlns="http://w3.org" >
						<path stroke-linecap="round" stroke-linejoin="round"
							d="M5 13l4 4L19 7"></path>
					</svg>
				</div>
				<p>تم إستلام الرسالة بنجاح. سيتم الرد عليك عبر الإيميل في أقرب وقت.</p>
				<button class="btn" onclick="window.location.href='./'">
					العودة للرئيسية
				</button>`;
	} else {
		gebi("updtng").innerText = "حدث خطأ أعد المحاولة";
		gebi("updtng").style.color = "red";
	}
});
function gebi(el) {
	return document.getElementById(el);
}
let prmyrInpts;
strtFunctn();
function strtFunctn() {
	gebi("base64Pctr").src = localStorage.base64Pctr || "/imgs/web/apple-touch-icon.png";
	gebi("userName").innerText = localStorage.userName || "إسمك";
	gebi("userEmail").innerHTML = localStorage.userEmail || "إيميلك";
	gebi("chtId1").value = localStorage.c1 || "";
	gebi("chtId2").value = localStorage.c2 || "";
	gebi("chtId3").value = localStorage.c3 || "";
	prmyrInpts = valInpts();
}
function valInpts() {
	return (
		gebi("userName").innerText +
		gebi("chtId1").value +
		gebi("chtId2").value +
		gebi("chtId3").value
	);
}
let dd1 = "abdou1";
let dd2 = "abdou2";

const dd3 = {
	dd1: "oussama1",
	dd2: "oussama2"
};

if (true) {
	// الأقواس الدائرية الخارجية ضرورية هنا لتجنب خطأ الـ Syntax
	({ dd1, dd2 } = dd3);
}

console.log(dd1); // المخرج: oussama1
console.log(dd2); // المخرج: oussama2
/* 

https://firebasestorage.googleapis.com/v0/b/pricealert-31787.firebasestorage.app/o/avatars%2FbDvK5?alt=media&token=0940ebf7-392d-49b9-b469-5812c2fefd95
https://firebasestorage.googleapis.com/v0/b/pricealert-31787.firebasestorage.app/o/avatars%2FbDvK5?alt=media&token=0940ebf7-392d-49b9-b469-5812c2fefd95usrId-bDvK5 
*/