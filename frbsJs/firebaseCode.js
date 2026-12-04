import { initializeApp } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-app.js";
//import { getMessaging, getToken } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-messaging.js";// nta3 tokn
import {
	getAuth,
	signInWithPopup,
	GoogleAuthProvider,
	signOut,
	onAuthStateChanged,
	signInWithCredential,
	signInWithEmailAndPassword,
	updateProfile,
	getAdditionalUserInfo,
} from "https://www.gstatic.com/firebasejs/12.10.0/firebase-auth.js";
import {
	getDatabase,
	ref,
	update,
	set,
	get,
} from "https://www.gstatic.com/firebasejs/12.10.0/firebase-database.js";

import {
	getStorage,
	uploadBytes,
	getDownloadURL,
	ref as storageRef,
} from "https://www.gstatic.com/firebasejs/12.10.0/firebase-storage.js";

// إعداد Firebase
// إعدادات Firebase الخاصة بك
// For Firebase JS SDK v7.20.0 and later, measurementId is optional

const firebaseConfig = {
	apiKey: "AIzaSyDIR4H7Jk3bJN_QZp-Cs4CbqpRmsKkUTxc",
	authDomain: "pricealert-31787.firebaseapp.com",
	databaseURL:
		"https://pricealert-31787-default-rtdb.europe-west1.firebasedatabase.app",
	projectId: "pricealert-31787",
	storageBucket: "pricealert-31787.firebasestorage.app",
	//"pricealert-31787.appspot.com",
	//"pricealert-31787.firebasestorage.app",
	messagingSenderId: "200237716010",
	appId: "1:200237716010:web:65a9e33254d2302339a953",
	measurementId: "G-L693265WLN",
};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const storage = getStorage(app);
const db = getDatabase(app);
/* //const provider = new GoogleAuthProvider();
const apdtOrSet = { set: set, updt: update };
function setUpdtData(storUp, rfrnce, user) {
	apdtOrSet[storUp](ref(database, rfrnce), {
		userEmail: user.email,
		lastLogin: new Date().toISOString(),
		userName: user.userName,
		userEmail: user.userEmail,
		userPicture: user.photoURL,
		chtId1: "",
		chtId2: "",
		chtId3: "",
		paid: false,
		status: "online",
	}).then(() => {
		document.getElementById("msg").style.color = "green";
		document.getElementById("msg").textContent =
			"تم التسجيل وتعديل البيانات ✔️";
	});
	console.log("الحساب غير موجود في قاعدة البيانات");
} */

// ---------------------------------------------------------
// 4. كود الإشعارات (Notification Logic) - الكود الذي سألت عنه
// ---------------------------------------------------------

// يُفضل طلب الإذن أولاً
/*   function requestNotificationPermission() {
            console.log('جاري طلب إذن الإشعارات...');
            Notification.requestPermission().then((permission) => {
                if (permission === 'granted') {
                    console.log('تم منح الإذن.');
                    
                    // 👇 هنا نضع الكود الخاص بك لجلب التوكن
                    getToken(messaging, { 
                        vapidKey: "BIpF2FFuUz-1e8gzQc3lmWR77f6BBXy1ssnPdo_2SXD_8vlWimM473gX5VSbeuv0hir8B10Xc--cQA0Y1Vkdyps" 
                    }).then((currentToken) => {
                        if (currentToken) {
                            console.log("Token:", currentToken);
                            document.getElementById('status-message').innerText += "\n تم جلب توكن الإشعارات بنجاح!";
                            // هنا يجب إرسال التوكن لقاعدة البيانات الخاصة بك لربطه بالمستخدم
                        } else {
                            console.log("No registration token available.");
                        }
                    }).catch((err) => {
                        console.log("An error occurred while retrieving token. ", err);
                    });

                } else {
                    console.log('تم رفض الإذن.');
                }
            });
        }

        // استدعاء دالة طلب الإذن (يمكنك وضعها داخل زر بدلاً من تشغيلها مباشرة)
        requestNotificationPermission();


 */
/* async function gtShrtUid(fullUid) {
	try {
		const { query, orderByKey, startAt, endAt } = await import(
			"https://www.gstatic.com/firebasejs/12.10.0/firebase-database.js"
		);
		// نأخذ أول حرفين لتضييق نطاق البحث في قاعدة البيانات وتوفير البيانات
		const prefix = fullUid.substring(0, 5);
		const usersQuery = query(
			ref(db, "users"),
			orderByKey(),
			startAt(prefix),
			endAt(prefix + "\uf8ff"),
		);
		const snapshot = await get(usersQuery);
		let bmk = null; //bestMatchKey
		let vlu = null; //bestMatchData
		if (snapshot.exists()) {
			snapshot.forEach(child => {
				const dbKey = child.key;
				// التأكد أن الـ uid الكامل يبدأ بالمفتاح المختصر، وأنه أطول من أي تطابق سابق
				if (fullUid.startsWith(dbKey)) {
					if (!bmk || dbKey.length > bmk.length) {
						bmk = dbKey;
						vlu = child.val(); // 👈 البيانات أصبحت جاهزة هنا فوراً!
					}
				}
			});
		}
		return bmk ? { user: ref(db, "users/" + bmk), vlu, sid: bmk } : false;
	} catch (error) {
		console.log("err : " + error);
		return false;
	}
} */

async function gtShrtUid(fullUid) {
	try {
		// ضع هنا الأطوال المحتملة للمعرف المختصر مرتبة من الأطول إلى الأقصر
		const lengths = [5, 7, 10];

		const promises = lengths.map(len => {
			const shortId = fullUid.substring(0, len);
			return get(ref(db, "users/" + shortId)).then(snap => ({
				sid: shortId,
				snap,
			}));
		});

		const results = await Promise.all(promises);
		let rsltFnl = false;
		for (const res of results) {
			if (res.snap.exists()) {
				rsltFnl = {
					user: ref(db, "users/" + res.sid),
					vlu: res.snap.val(),
					sid: res.sid,
				};
			}else{
				break
			}
		}
		return rsltFnl;
	} catch (error) {
		console.log("err : " + error);
		return false;
	}
}

export {
	getAuth,
	signInWithPopup,
	signOut,
	auth,
	getAdditionalUserInfo,
	/* 	setUpdtData, */
	onAuthStateChanged,
	signInWithEmailAndPassword,
	signInWithCredential,
	GoogleAuthProvider,
	/* jiht db */
	db,
	ref,
	update,
	set,
	get,
	updateProfile,
	storage,
	storageRef,
	uploadBytes,
	getDownloadURL,
	gtShrtUid,
};
