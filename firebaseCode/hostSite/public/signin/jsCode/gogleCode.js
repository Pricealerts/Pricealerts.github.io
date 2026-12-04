import {
	//signOut,
	auth,
	/* getAuth,
	updateProfile, */
	onAuthStateChanged,
	signInWithCredential,
	GoogleAuthProvider,
	getAdditionalUserInfo,
	//signInWithEmailAndPassword, // rah f signin
	/* jiht db */
	db,
	ref,
	update,
	set,
	gtShrtUid,
	/* jiht storag */
	getDownloadURL,
	storageRef,
	storage,
} from "https://pricealerts.github.io/frbsJs/firebaseCode.js";

// إعداد Firebase
// إعدادات Firebase الخاصة بك

// تسجيل الدخول عبر Google

// هذه الدالة ستعمل سواء ضغط المستخدم على الزر أو على النافذة المنبثقة
window.handleCredentialResponse = response => {
	console.log("تم استلام التوكن...");
	// تحويل التوكن لبيانات يفهمها Firebase
	const credential = GoogleAuthProvider.credential(response.credential);

	signInWithCredential(auth, credential)
		.then(async result => {
			// يمكنك هنا الحصول على بيانات المستخدم (مثل الاسم والبريد الإلكتروني)
			let user = result.user;
			console.log("تم تسجيل الدخول بنجاح:", user);
			// 1. استخراج المعلومات الإضافية لمعرفة هل هو مستخدم جديد أم قديم
			const additionalInfo = getAdditionalUserInfo(result);
			const isNewUser = additionalInfo.isNewUser;
			if (isNewUser) {
				console.log("مستخدم جديد يسجل لأول مرة:", user);
				// يمكنك تمرير true للدالة أو إنشاء حساب جديد في قاعدة البيانات
				await updateUserData(user, true);
			} else {
				// تحديث بيانات المستخدم في قاعدة البيانات
				await updateUserData(user, false);
			}
			// إخفاء الزر بعد النجاح (اختياري)
			document.getElementById("buttonSignUp").style.display = "none";
		})
		.catch(error => {
			console.error("Error:", error);
		});
};

window.onload = function () {
	// 1. التهيئة (مشتركة للزر والنافذة)
	google.accounts.id.initialize({
		client_id:
			"200237716010-fsre2cg3a1dgm666mb1qcq6gdhntl2sd.apps.googleusercontent.com", // لا تنس تغيير هذا
		callback: handleCredentialResponse,
		auto_select: false,
		cancel_on_tap_outside: false,
		// 👇 أضف هذا السطر لتمكين FedCM
		use_fedcm_for_logins: true,
	});
	// 2. رسم الزر داخل الـ div
	google.accounts.id.renderButton(document.getElementById("buttonSignUp"), {
		theme: "outline",
		size: "large",
		text: "signin_with",
		shape: "rectangular",
		width: "250",
	});
	google.accounts.id.renderButton(document.getElementById("buttonSignIn"), {
		theme: "outline", // الخيارات: "outline", "filled_blue", "filled_black"
		size: "large", // الخيارات: "large", "medium", "small"
		text: "signin_with", // النص: "signin_with", "signup_with", "continue_with"
		shape: "rectangular", // الشكل: "rectangular", "pill"
		width: "250", // عرض الزر بالبكسل
	});
	// 3. إظهار النافذة المنبثقة (One Tap) أيضاً
	google.accounts.id.prompt(notification => {
		if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
			console.log(
				"النافذة لم تظهر (ربما بسبب إغلاقها سابقاً أو إعدادات المتصفح)",
			);
		}
	});
};
//const uid = user.uid;
//const userRef2 = await getUserRefByShortUid( user.uid);
//const userRef = ref(db, "users/" + uid);
// تحديث بيانات المستخدم في Firebase DB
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

let iLoup = 0;
async function updateUserData(user, isNewUser) {
	iLoup++;
	try {
		const uid = user.uid;
		let idf = uid.slice(0, 5); // id finale
		console.log("isNewUser is :");
		console.log(isNewUser);
		const userRef = await gtShrtUid(uid);
		if (isNewUser) {
			if (userRef) {
				const lngth = userRef.sid.length + 1 || 5;
				idf = uid.slice(0, lngth) || idf;
			}
			const userRef2 = ref(db, "users/" + idf);
			await setData(userRef2.user, user);
		} else {
			if (userRef) idf = userRef.sid;
			const usrVl = userRef.vlu || null;
			for (const [key, value] of Object.entries(usrVl)) {
				const formattedValue =
					typeof value === "object" && value !== null
						? JSON.stringify(value)
						: value;
				localStorage.setItem(key, formattedValue);
			}
			if (usrVl.cbn) {
				const bdy = { action: "ctCbn", smbl: { cbn: usrVl.cbn } };
				const cobnDt = await ftch(bdy);
				if (cobnDt.statusMsge) {
					localStorage.cmpt = cobnDt.valu.c;
					localStorage.bnfs = cobnDt.valu.b;
				}
			}
		}
		localStorage.uesrEmail = user.email;
		localStorage.userName = user.displayName;
		localStorage.uid = idf;
		let imgUrl = user.photoURL;
		if (imgUrl == "https://pricealerts.web.app/imgs/web/icon-512-maskable.png")
			localStorage.setItem("base64Pctr", imgUrl);
		else {
			//console.log("img url is : " + imgUrl);
			let srcImg = localStorage.uP; //userPicture
			const indx = imgUrl.lastIndexOf("=") + 1;
			const ind2 = imgUrl.lastIndexOf("googl");
			const newImgUrl =
				indx !== -1 && ind2 !== -1
					? imgUrl.substring(0, indx) + "s300-c"
					: imgUrl;
			if (/* srcImg == "fs" */ indx == -1 && ind2 !== -1) {
				const imgBase64 = await storgImgBase64(idf);
				if (!imgBase64) {
					await gogleImg(newImgUrl);
				}
			} else {
				await gogleImg(newImgUrl);
			}
		}
		localStorage.nmberPrmpt = 0;
		//window.location.href = drction;
	} catch (error) {
		console.log("error updateUsrData is : " + error);
	}
}

async function setData(userRef, user) {
	const infoUser = {
		up: "nS", //userPicture
		c1: "",
		c2: "",
		c3: "",
		//lastLogin: new Date().toISOString(),
		//status: "online",
	};
	await set(userRef, infoUser).then(() => {
		for (const key in infoUser) {
			localStorage[key] = infoUser[key];
		}
	});
}

// مراقبة حالة تسجيل الدخول
let isPrmrEntr = true;
onAuthStateChanged(auth, async user => {
	if (user && isPrmrEntr) {
		console.log("User is signed in:", user);
	}
	isPrmrEntr = false;
});

async function gogleImg(source) {
	try {
		const img = new Image();
		img.crossOrigin = "anonymous"; // مهم لو الصورة من رابط خارجي
		// استخدم Promise لتحويل event onload إلى عملية غير متزامنة
		const base64 = await new Promise((resolve, reject) => {
			img.onload = function () {
				const canvas = document.createElement("canvas");
				const ctx = canvas.getContext("2d");
				canvas.width = img.naturalWidth;
				canvas.height = img.naturalHeight;
				ctx.drawImage(img, 0, 0);
				const base64Image = canvas.toDataURL("image/png");
				resolve(base64Image); // أعد النتيجة بعد الرسم
			};
			img.onerror = function () {
				// أعد خطأ إذا فشل التحميل
				reject("فشل تحميل الصورة");
				source = "https://pricealerts.web.app/imgs/web/icon-512-maskable.png";
			};

			img.src = source; // ابدأ تحميل الصورة
		});
		// بعد تحميل الصورة وتحويلها إلى Base64، يمكنك حفظها في localStorage
		localStorage.setItem("base64Pctr", base64);
		console.log("تم حفظ الصورة بنجاح  في locale storg ✔️");
	} catch (error) {
		console.error(error); // التعامل مع الأخطاء في حالة فشل تحميل الصورة
	}
}

async function storgImgBase64(userId) {
	try {
		// إنشاء المرجع للملف
		const avatarRef = storageRef(storage, `avatars/${userId}`);

		// جلب رابط التحميل
		const url = await getDownloadURL(avatarRef);

		// جلب الصورة كـ Blob
		const response = await fetch(url);
		const blob = await response.blob();

		// تحويل Blob إلى Base64
		const imgBase64 = await new Promise((resolve, reject) => {
			const reader = new FileReader();
			reader.onloadend = () => resolve(reader.result); // النتيجة ستكون: "data:image/png;base64,..."
			reader.onerror = reject;
			reader.readAsDataURL(blob);
		});
		localStorage.setItem("base64Pctr", imgBase64);
		return true;
	} catch (error) {
		// التحقق من أن الخطأ سببه عدم وجود الملف تحديداً
		if (error.code === "storage/object-not-found") {
			console.log("الملف غير موجود في التخزين.");
			return false;
		} else {
			// أخطاء أخرى مثل عدم وجود صلاحيات (storage/unauthorized) أو انقطاع الإنترنت
			console.error("حدث خطأ غير متوقع:", error);
			return false;
		}
	}
}

console.log("hadi jdida 39");

//export { auth };

//import { ref, query, orderByKey, startAt, endAt, get } from "firebase/database";
