const inptCobon = gebi("inptCobon");
let how = "norml";
function gebi(pr) {
	return document.getElementById(pr);
}
//const gtCbn = () => localStorage.cbn && (gebi("gtOfCmpt").style.display = "block");
let onCmpt = false;
const gtCbn = () => {
	if (!localStorage.uid) {
		let n = 6;
		const r = setInterval(() => {
			n--
			gebi("pirantCntynr").innerHTML = `<p style="font-size: 30px;text-align: center;"> 
				لم تقم بتسجيل الدخول سيتم توجيهك إليه بعد 
				<span style="color: #109a6c;font-weight: bold;">${n}</span>
				 ثانية	</p>`;
			if (n == 0) {
				clearInterval(r);
				localStorage.inPyd = true
				window.location.href = "https://pricealerts.web.app/signin";
			}
		}, 1000);
	}
	if (!localStorage.cbn) return false;
	const cmp = localStorage.cmpt;
	if (cmp && cmp > 2.5) gebi("gtOfCmpt").style.display = "block";


	gebi("gtOfCmpt").addEventListener("click", () => {
		console.log('cll');

		how = "onBns";
		onCmpt = true;
		const bnfs = localStorage.bnfs * 0.8 || 1;
		gebi('scrolr').style.display = 'none'
		gebi('dotsContainer').style.display = 'none'
		gebi("prDv").innerHTML = `	إختر نوع الإشتراك : <br />
		<div id="choseAbonm" class="radio-group">
			<label class="radio-card">
				<input type="radio" name="option" value="2.5" checked />
				<span class="box-content">
					الإشتراك الشهري $ <span id="cM">${2.5 * bnfs}</span>
					<p>اشترك واحصل على كوبون تربح من خلاله %10 من كل اشتراك</p>
				</span>
			</label>
			<label class="radio-card">
				<input type="radio" name="option" value="25" />
				<span class="box-content">
					الإشتراك السنوي $ <span id="cY">${25 * bnfs}</span>
					<p>اشترك واحصل على كوبون تربح من خلاله %20 من كل اشتراك</p>
				</span>
			</label>
		</div><br/>
		<button id="sndMsg" class="sendBtn">إرسال</button>
		<p id="respns" style="text-align: center; color: #f30909"></p>`;
	});
};
gtCbn();
const userId = localStorage.uid;
let emailUser;
gebi("sndMsg").addEventListener("click", async () => {
	let responsP = gebi("respns");
	const option = document.querySelector('input[name="option"]:checked').value;
	const idTransaction = gebi("idTrnsctn").value;
	if (idTransaction.length == 0 && !onCmpt) {
		responsP.innerHTML = "خانة (TXID / TxHash)  فارغة يرجى ملأها";
		return false;
	}
	responsP.style.color = '#555'
	responsP.innerHTML = 'جاري الإرسال ...'
	setTimeout(() => { responsP.innerHTML = "" }, 5000);
	const cbn = inptCobon?.value.trim().toUpperCase() || false;
	const data = {
		uid: userId,
		option,
		txHash: idTransaction,
		cbn,
		how,
	};
	try {
		const bdy = { action: "vrfUsdtTr", smbl: data };
		const rslt = await ftch(bdy);
		responsP.color = 'red'
		if (rslt.verified) {
			console.log("rak ghaya");
			localStorage.py = true;
			gebi("isPyd").style.display = "flex";
			gebi("cbnAfch").innerHTML = rslt.cobone;
		} else if (rslt.status == "pending_or_not_found") {
			responsP.innerHTML = "المعاملة قيد الانتظار أو غير موجودة.";
		} else if (rslt.status == "already_used") {
			responsP.innerHTML = "عذراً، هذه المعاملة تم استخدامها وتأكيدها مسبقاً.";
		} else if (rslt.status == "failed") {
			responsP.innerHTML = "المعاملة فشلت على الشبكة.";
		} else if (rslt.status == "mismatch") {
			responsP.innerHTML =
				"المعاملة ناجحة ولكنها لا تطابق عملة USDT أو عنوان المستلم أو المبلغ المطلوب.";
		} else if (rslt.status == "already_used") {
			responsP.innerHTML = "هذه المعاملة قيد المعالجة أو تم استخدامها بالفعل.";
		} else if (rslt.status == "retard") {
			responsP.innerHTML = "عذراً، انتهت صلاحية هذا التحويل";
		} else if (rslt.status == "insufficient") {
			responsP.innerHTML = " رصيدك غير كافي يرجى إعادة الشحن";
		} else if (rslt.status == "rasend") {
			responsP.innerHTML = "عذراً، حدث خطأ أعد المحاولة";
		}
	} catch (error) {
		console.error("حدث خطأ " + error);
		responsP.innerHTML = "لم يتم ارسال الرسالة يرجى إعادة المحاولة";
	}
})

async function cnfrmCode() {
	const cbnRspns = gebi("cbnRspns");
	const bdy = { action: "cnfrmCbn", smbl: { cbnVal: gebi('inptCod').value } };
	const rslt = await ftch(bdy);
	try {
		if (rslt.statusMsge == "ok") {
			cbnRspns.innerHTML = "تم التأكد من الكوبون";
			cbnRspns.style.color = "#008221";
			gebi("cM").innerHTML = "2";
			gebi("cY").innerHTML = "20";
		} else {
			cbnRspns.innerHTML = "هذا الكوبون غير موجود يرجى التأكد   ";
			cbnRspns.style.color = "#f30909";
		}
	} catch (error) {
		console.error("حدث خطأ " + error);
		cbnRspns.innerHTML = "حدث خطأ أعد المحاولة";
		cbnRspns.style.color = "#f30909";
	}
	setTimeout(() => {
		cbnRspns.innerHTML = "";
	}, 5000);
}

async function ftch(bdy) {//https://rqststocks-yg7soqqfkq-ew.a.run.app
	const url = "https://rqststocks-yg7soqqfkq-ew.a.run.app";
	const response = await fetch(url, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(bdy),
	});
	const rslt = await response.json();
	return rslt;
}

function copyAddress(lien, rslt) {
	const address = document.getElementById(lien).innerText;
	navigator.clipboard.writeText(address).then(() => {
		gebi(rslt).classList.add("opoacity");
		setTimeout(() => {
			gebi(rslt).classList.remove("opoacity");
		}, 3000);
	});
}





let currentIndex = 0;
const divs = document.querySelectorAll('.step-div');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const dotsContainer = document.getElementById('dotsContainer');

// إنشاء النقاط تلقائياً بناءً على عدد الـ divs
divs.forEach((_, index) => {
	const dot = document.createElement('span');
	dot.classList.add('dot');
	if (index === 0) dot.classList.add('active');
	dot.onclick = () => goToStep(index); // الانتقال عند النقر على النقطة
	dotsContainer.appendChild(dot);
});

const dots = document.querySelectorAll('.dot');
// دالة موحدة للانتقال إلى أي خطوة
function goToStep(index) {
	divs[currentIndex].classList.remove('active');
	dots[currentIndex].classList.remove('active');

	currentIndex = index;

	divs[currentIndex].classList.add('active');
	dots[currentIndex].classList.add('active');

	prevBtn.disabled = (currentIndex === 0);
	nextBtn.disabled = (currentIndex === divs.length - 1);
}

function changeStep(direction) {
	goToStep(currentIndex + direction);
}