gebi("setAlertButton").addEventListener("click", async () => {
	if (py == false) return gebi("toPymnt").classList.remove("n");
	const isTelegramAlert = alertTypeTelegramCheckbox.checked;
	const isBrowserAlert = alertTypeBrowserCheckbox.checked;
	const prc = currentPriceDisplay.textContent.trim();
	if (!isTelegramAlert && !isBrowserAlert) {
		alertStatus.textContent =
			"الرجاء اختيار نوع واحد على الأقل من التنبيهات (تيليجرام أو التطبيق).";
		alertStatus.style.color = "red";
		return;
	}
	selectedSymbol = searchPrice.value;
	let smbl = selectedSymbol;
	const targetPrice = parseFloat(targetPriceInput.value);
	const alertCondition = document.querySelector(
		'input[name="alertCondition"]:checked',
	).value;
	telegramChatId = tlgChtIdInpt.value.trim();

	if (isNaN(targetPrice) || targetPrice <= 0) {
		alertStatus.textContent = "الرجاء إدخال سعر مستهدف صحيح.";
		alertStatus.style.color = "red";
		return;
	}
	if (!smbl || !currentExchangeId || prc == "NaN") {
		alertStatus.textContent = "الرجاء اختيار منصة أو عملة صالحة.";
		alertStatus.style.color = "red";
		return;
	}
	if (isTelegramAlert && !telegramChatId) {
		alertStatus.textContent =
			"الرجاء إدخال معرّف دردشة تيليجرام لتنبيه تيليجرام.";
		alertStatus.style.color = "red";
		return;
	}
	//localStorage.setItem("exchangeChoz", currentExchangeId);

	// إنشاء معرف فريد للتنبيه
	const newAlrt = {
		id: Date.now().toString(),
		e: currentExchangeId,
		s: smbl,
		t: targetPrice,
		c: alertCondition,
		f: factorPric,
		isAlrd: false,
		prc: null,
	};
	if (isBrowserAlert) newAlrt.alTp = "b"; //alertType
	if (othExch) newAlrt.e = othExch;
	if (newAlrt.e == "cryptocompare") smbl += "USDT";
	smbl = smbl.replace(/(_|-)/g, "");
	if (allSmblBnc.includes(smbl) && newAlrt.e !== "binance") {
		newAlrt.e2 = "binance";
		if (newAlrt.s !== smbl) newAlrt.s2 = smbl;
	}
	//userId
	if (localStorage.uid) newAlrt.uid = localStorage.uid;

	// التعامل مع تنبيه تيليجرام عبر firebase
	if (isTelegramAlert) {
		if (!localStorage.idChat || localStorage.idChat !== telegramChatId) {
			localStorage.setItem("idChat", telegramChatId);
			await loadUserAlertsDisplay();
			gebi("telegramChatIdNote").style.display = "none";
		}
		newAlrt.tId = telegramChatId;
		newAlrt.alTp = "t"; //alertType
		if (
			(alertCondition === "l" && prc <= targetPrice) ||
			(alertCondition === "g" && prc >= targetPrice)
		) {
			newAlrt.isAlrd = true;
			newAlrt.prc = prc;
		}
	}
	const success = await manageAlertOnFirebase("setAlert", newAlrt);
	/* if (success) {
		 alertStatus.textContent =
			` تم تعيين تنبيه لـ ${newAlrt.s} على ` +
			(isTelegramAlert ? " التيليجرام " : "") +
			(isBrowserAlert ? " التطبيق " : "") + ' بنجاح '; 
		 alertStatus.style.color = "green";
	} */
});

/* async function deleteAlert({
	alertId,
	telegramChatId,
	alrt = false,
	afch = true,
}) {
	await manageAlertOnFirebase("dltAlrt", {
		id: alertId,
		tId: telegramChatId,
		alrt,
		afch,
	});
} */

// دالة لتعيين/حذف التنبيهات على  farebase
async function manageAlertOnFirebase(action, alertData = null) {
	let data = {};
	const id = alertData.id;
	if (!alertData.nAfch) {
		alertStatus.textContent = `جاري ${action === "setAlert" ? "تعيين" : "حذف"
			} التنبيه...`;
		alertStatus.style.color = "#007bff";
	}
	if (alertData.alTp === "t" || (action === "dltAlrt" && !alertData.nAfch)) {
		try {
			await ftchFnctn(
				{
					action: action,
					...alertData,
				},
				FIREBASE_URL,
			).then(dt => {
				data = dt;
			});
		} catch (error) {
			alertStatus.textContent = `حدث خطأ في الاتصال بخدمة التنبيهات: ${error.message}`;
			alertStatus.style.color = "red";
			console.error("خطأ في إرسال طلب  firebase:", error);
			return false;
		}
	} else data.status = "success";
	if (data.status === "success") {
		alertStatus.style.color = "green";
		if (!alertData.nAfch) {
			alertStatus.textContent = `${action === "setAlert" ? "تم تعيين" : "تم حذف"
				} التنبيه بنجاح.`;
			setTimeout(() => {
				alertStatus.textContent = "";
			}, 4000);
		}
		if (action === "dltAlrt") return dltNtf(id);
		//else if (!alertData.nAfch) return false;
		else if (action === "setAlert" && !alertData.isAlrd) {
			const alrtAddAry = ["id" + id, alertData];
			alrtsStorg.push(alrtAddAry);
			// 1. الحصول على إحداثيات القسم بالنسبة للشاشة الحالية
			const rect = alertsList.getBoundingClientRect();
			// 2. حساب موضع أسفل القسم الفعلي في الصفحة
			const targetBottom = rect.bottom + window.scrollY;
			// 3. حساب نقطة التمرير: (أسفل القسم - ارتفاع الشاشة + مسافة 10px)
			const scrollPosition = targetBottom - window.innerHeight + 10;
			// 4. تنفيذ النزول السلس
			window.scrollTo({
				top: scrollPosition,
				behavior: 'smooth'
			});
		}
		localStorage.setItem("alrtsStorg", JSON.stringify(alrtsStorg));
		renderAlerts();
		if (!alertData.isAlrd && action === "setAlert") await checkForBrowserAlerts(); // فحص فوري
		return true;
	} else if (data.status == "notPaid") {
		geb("toPymnt").classList.remove("n");
		localStorage.py = false;
		return false;
	} else if (data.status == "notSuccess") {
		alertStatus.textContent =
			"فشل التأكد من معرّف دردشة ال تيليجرام (Chat ID) الخاص بك يرجى التأكد منه وإعادة المحاولة";
		alertStatus.style.color = "red";
		console.log(data);
		return false;
	} else {
		alertStatus.textContent = `فشل ${action === "setAlert" ? "تعيين" : "حذف"
			} التنبيه: ${data.message || "خطأ غير معروف."}`;
		alertStatus.style.color = "red";
		console.error("خطأ في استجابة  firebase:", data);
		return false;
	}
}
