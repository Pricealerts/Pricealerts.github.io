let UserImage = localStorage.base64Pctr || "/imgs/web/apple-touch-icon.png";
let accont = "";
const sit = "https://pricealerts.web.app"
const sit2 = 'https://pricealerts.github.io';
let enteEsc = `<a id="signOutLink" style="cursor:pointer" href="${sit}/signin" >
        			تسجيل الدخول
 					<img src="${sit2}/imgs/web/signin-svgrepo-com.svg" alt="">
				</a> `;

if (localStorage.base64Pctr) {
	enteEsc = ``;
	accont = `<a id="accountLink" class="accountBtn" href="${sit}/accont">
				${localStorage.userName || "حسابي"}
				<img src="${UserImage}" alt="img" style="width: auto">
			  </a>`;
}

/* 
	<a id="signOutLink" style="cursor:pointer" href="${sit}/signin">
		تسجبل الخروج
		<img src="/imgs/web/signout-svgrepo-com.svg" alt="">
	</a>
*/

///////////////////////////////////////////////////////////////

///////////////////////////////////////////////////////////////

///////////////////////////////////////////////////////////////

//nta3 navbar saide bar
const toDy = Math.floor(Date.now() / 86400000); //n7sbo lyam
const tdy2 = Number(toDy.toString().slice(1));  // ngl3o r9m lawal
let brdrImg = ""; let addPyd = ""; let py = localStorage.df;
if (py && py > tdy2) {
	brdrImg = "gradient-border-box";
	py = true;
} else {
	addPyd = `<a href="${sit}/Payment"> النسخة المدفوعة Pro
					<img src="${sit2}/imgs/pyd.svg" alt="inf">
				</a>`;
	py = false
}
const sidebar = document.createElement("div");
//sidebar.id = 'sidebar'; #aec1ff
sidebar.className = "sidebar";

sidebar.innerHTML = `<!-- Sidebar (LEFT) -->
			<h3>القائمة</h3>
			<a href="${sit}/">
				الرئيسية
				<img src="${sit2}/imgs/web/home-alt-1-svgrepo-com.svg" 
					alt="home"></a>
			<a href="${sit}/otherPage/about.html">	من نحن
            	<img src="${sit2}/imgs/web/info-circle-svgrepo-com.svg" alt="inf"></a>
			<!-- <a href="#">المنتجات</a>
				<a href="#">الخدمات</a> -->
			<a href="${sit}/otherPage/privacy.html">
           		سياسة الخصوصية
				<img src="${sit2}/imgs/web/privacy-svgrepo-com.svg" alt=""></a>
			<a href="${sit}/otherPage/contact.html">
            اتصل بنا
				<img src="${sit2}/imgs/web/mail-svgrepo-com.svg" alt="home"></a>
				 <a href="${sit}app/ai">
			التحليل باستخدام AI
			<img src="${sit2}/imgs/web/ai-svgrepo-com.svg" alt=""></a>
				${addPyd}
        		${enteEsc}${accont}`;

document.body.prepend(sidebar);



const navbar = document.createElement("nav");
navbar.innerHTML = `
<!-- Overlay -->
		<div id="overlay" class="overlay"></div>
		<!-- Navbar -->
		<div class="navbar">
		<!-- صندوق بإطار ثابت -->
  			<div class="${brdrImg}">
				<a href="${sit}" style= "height: 100%; display: flex; align-items: center;">
					<img id="imgNavbar" class="imgNavbar" src="${UserImage}" alt="">
				</a>
			 </div>
			<div>
			<h1 class="hTitel">
				منبه الأسعار 
			</h1 >
				<div class="sTitel" style="font-size: 12px;color: #666;">
				راقب الأسعار بذكاء، ولا تفوت أي فرصة تداول
				</div>
			</div>
			<div class="nav-title">
                <button class="menu-btn" id="openSidebar">☰</button>
			</div>
		</div>`;
//document.body.prepend(navbar)
document.querySelector(".pirantCntynr").prepend(navbar);
/* nta3 navbar */
//const sidebar = document.getElementById("sidebar");
const overlay = document.getElementById("overlay");
const openBtn = document.getElementById("openSidebar");
openBtn.onclick = () => {
	sidebar.classList.add("open");
	overlay.classList.add("show");
};
overlay.onclick = () => {
	sidebar.classList.remove("open");
	overlay.classList.remove("show");
};