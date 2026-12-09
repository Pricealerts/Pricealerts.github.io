import {
	//signOut,
	auth,
	/* getAuth,*/
	updateProfile,
	onAuthStateChanged,
	signInWithCredential,
	GoogleAuthProvider,
	getAdditionalUserInfo,
	get,
	//signInWithEmailAndPassword, // rah f signin
	/* jiht db */
	db,
	ref,
	update,
	set,
	lngthUid,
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
			//console.log("تم تسجيل الدخول بنجاح:", user);
			// 1. استخراج المعلومات الإضافية لمعرفة هل هو مستخدم جديد أم قديم
			const additionalInfo = getAdditionalUserInfo(result);
			const isNewUser = additionalInfo.isNewUser;
			if (isNewUser) {
				console.log("مستخدم جديد يسجل لأول مرة:", user);
				// يمكنك تمرير true للدالة أو إنشاء حساب جديد في قاعدة البيانات
				await updateUserData(user, true);
			} else {
				console.log("مستخدم قديم :", user);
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

async function updateUserData(user, isNewUser) {
	try {
		const uid = user.uid; let idf = uid.slice(0, 10); // id finale
		let imgUrl;
		if (isNewUser) {
			const lUid = await lngthUid(uid); //length uid
			if (lUid) {
				const lngth = lUid || 10;
				idf = uid.slice(0, lngth) || idf;
			}
			const userRef = ref(db, "users/" + idf);
			imgUrl = await setData(userRef, user, idf);
		} else {
			const imgUrlEID = user.photoURL;
			let indId = imgUrlEID.lastIndexOf("usrId-");
			if (indId == -1) {
				indId = (await lngthUid(uid)) || 10;
				idf = uid.slice(0, indId);
			} else {
				const iUid = indId + 6;
				idf = imgUrlEID.substring(iUid, imgUrlEID.lngth) || idf;
			}
			const userRef = ref(db, "users/" + idf);
			const snp = await get(userRef); //snapshot
			let usrVl;
			if (snp.exists()) {
				usrVl = snp.val(); // استخراج البيانات الفعلية
			} else {
				console.log("المستخدم غير موجود");
				return;
			}
			for (const [key, value] of Object.entries(usrVl)) {
				const formattedValue =
					typeof value === "object" && value !== null
						? JSON.stringify(value)
						: value;
				localStorage.setItem(key, formattedValue);
			}
			if (indId > -1) imgUrl = imgUrlEID.substring(0, indId) || imgUrlEID;



			if (usrVl.cbn) {
				const bdy = { action: "ctCbn", smbl: { cbn: usrVl.cbn } };
				const cobnDt = await ftch(bdy);
				if (cobnDt.statusMsge) {
					localStorage.cmpt = cobnDt.valu.c;
					localStorage.bnfs = cobnDt.valu.b;
				}
			}
		}
		localStorage.userEmail = user.email;
		localStorage.userName = user.displayName;
		localStorage.uid = idf;
		// imege parti
		if (imgUrl == "https://pricealerts.web.app/imgs/web/icon-512-maskable.png")
			localStorage.setItem("base64Pctr", imgUrl);
		else {
			//let srcImg = localStorage.uP; //userPicture
			const indx = imgUrl.lastIndexOf("=") + 1;
			const i2 = imgUrl.indexOf("lh3.googleusercontent.com/");
			const newImgUrl =
				indx !== -1 && i2 !== -1
					? imgUrl.substring(0, indx) + "s300-c"
					: imgUrl;
			/* srcImg == "fs" && */
			if (indx == -1 || i2 == -1) {
				const imgBase64 = await storgImgBase64(idf);
				imgBase64 || (await gogleImg(t));
			} else {
				await gogleImg(newImgUrl);
			}
		}
		let drction = '../accont';
		if (localStorage.inPyd) {
			drction = "../Payment";
			localStorage.removeItem('inPyd')
		}
		window.location.href = drction;
	} catch (error) {
		console.log("error updateUsrData is : " + error);
	}
}

async function setData(userRef, user, uid) {
	try {
		const infoUser = {
			c1: "",
			c2: "",
			c3: "",
			//lastLogin: new Date().toISOString(),
			//status: "online",
		};
		console.log("userRef is :");
		console.log(userRef);

		await set(userRef, infoUser).then(() => {
			for (const key in infoUser) {
				localStorage[key] = infoUser[key];
			}
		});
		////////////////////
		const uPhoto = user.photoURL;
		const urlPlusId = uPhoto + "usrId-" + uid;
		// تحديث Firebase Auth
		await updateProfile(user, { photoURL: urlPlusId });
		return uPhoto;
	} catch (error) {
		console.log("err setData");
		console.log(error);
	}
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
	const fallback = "https://pricealerts.web.app/imgs/web/icon-512-maskable.png";
	async function loadImage(url) {
		return new Promise((resolve, reject) => {
			const img = new Image();
			img.crossOrigin = "anonymous";
			img.onload = () => {
				try {
					const canvas = document.createElement("canvas");
					canvas.width = img.naturalWidth;
					canvas.height = img.naturalHeight;
					const ctx = canvas.getContext("2d");
					if (!ctx) throw new Error("Canvas context unavailable");
					ctx.drawImage(img, 0, 0);
					resolve(canvas.toDataURL("image/png"));
				} catch (error) {
					reject(error);
				}
			};
			img.onerror = () => {
				reject(new Error("فشل تحميل الصورة"));
			};
			img.src = url;
		});
	}
	try {
		let base64;
		try {
			base64 = await loadImage(source);
		} catch {
			console.warn("الصورة الأصلية فشلت، جاري تحميل البديلة...");
			base64 = fallback;
		}
		localStorage.setItem("base64Pctr", base64);
		console.log("تم حفظ الصورة بنجاح ✔️");
		return base64;
	} catch (error) {
		console.error("حدث خطأ:", error);
		return null;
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

//export { auth };

//import { ref, query, orderByKey, startAt, endAt, get } from "firebase/database";
