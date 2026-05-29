// ====================================================
// DEFINITIONS & DOM ELEMENTS
// ====================================================
const eyeStateEl = document.getElementById('eyeState');
const gazeDirectionEl = document.getElementById('gazeDirection');
const blinkCountEl = document.getElementById('blinkCount');
const leftPupilEl = document.getElementById('leftPupil');
const rightPupilEl = document.getElementById('rightPupil');
const avgPupilEl = document.getElementById('avgPupil');
const brightnessEl = document.getElementById('brightness');
const blinkAlert = document.getElementById('blinkAlert');
const heartRateEl = document.getElementById('heartRateVal');
const spo2El = document.getElementById('spo2Val');
const bpEl = document.getElementById('bpVal');
const tempEl = document.getElementById('tempVal');
const iris = document.getElementById('iris');
const pupil = document.getElementById('pupil');
const eyeShell = document.getElementById('eyeShell');

const connectionStatus = document.getElementById('connectionStatus');

// المتغيرات الثابتة للتحكم في الرسوم البيانية
const MAX_POINTS = 30; // عدد النقاط المعروضة على الشاشة في نفس الوقت
let frameCounter = 0;  // عداد الإطارات للتحكم في سرعة الرسم البياني

// ================================
// LIVE CLOCK
// ================================
function updateClock() {
    const now = new Date();
    document.getElementById('liveClock').innerText = now.toLocaleTimeString();
    document.getElementById('liveDate').innerText = now.toDateString();
}
setInterval(updateClock, 1000);
updateClock();

// ================================
// CHART DATA ARRAYS
// ================================
const pupilLabels = [];
const leftPupilData = [];
const rightPupilData = [];
const blinkData = [];

// ================================
// PUPIL CHART CONFIGURATION
// ================================
const pupilChart = new Chart(document.getElementById('pupilChart'), {
    type: 'line',
    data: {
        labels: pupilLabels,
        datasets: [
            {
                label: 'Left Pupil (mm)',
                data: leftPupilData,
                borderColor: '#2196f3',
                backgroundColor: 'rgba(33,150,243,0.1)',
                tension: 0.4,
                fill: true
            },
            {
                label: 'Right Pupil (mm)',
                data: rightPupilData,
                borderColor: '#0ea5e9',
                backgroundColor: 'rgba(14,165,233,0.1)',
                tension: 0.4,
                fill: true
            }
        ]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: {
            legend: {
                labels: { color: '#0f172a' }
            }
        },
        scales: {
            x: { ticks: { color: '#64748b' } },
            y: { ticks: { color: '#64748b' } }
        }
    }
});

// ================================
// BLINK CHART CONFIGURATION
// ================================
const blinkChart = new Chart(document.getElementById('blinkChart'), {
    type: 'line',
    data: {
        labels: pupilLabels,
        datasets: [
            {
                label: 'Blink Accumulation',
                data: blinkData,
                borderColor: '#ef4444',
                backgroundColor: 'rgba(239,68,68,0.08)',
                tension: 0.35,
                fill: true
            }
        ]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: {
            legend: {
                labels: { color: '#0f172a' }
            }
        },
        scales: {
            x: { ticks: { color: '#64748b' } },
            y: { ticks: { color: '#64748b' } }
        }
    }
});

// ================================
// MAIN UPDATE DASHBOARD FUNCTION
// ================================
function updateDashboard(data) {
heartRateEl.innerText = data.heart_rate;
spo2El.innerText = data.spo2;
bpEl.innerText = data.blood_pressure;
tempEl.innerText = data.temperature.toFixed(1);
    // 1. تحديث النصوص الرقمية الأساسية فورا وبسرعة لحظية
    eyeStateEl.innerText = data.eye_state;
    gazeDirectionEl.innerText = data.gaze_direction;
    blinkCountEl.innerText = data.blink_count;

    leftPupilEl.innerText = data.left_pupil_mm.toFixed(2);
    rightPupilEl.innerText = data.right_pupil_mm.toFixed(2);
    avgPupilEl.innerText = data.avg_pupil_mm.toFixed(2);

    brightnessEl.innerText = data.brightness;

    // 2. حركة العين التناظرية (فتحة وإغلاق الجفن)
    if (data.eye_state.toLowerCase() === 'closed') {
        eyeShell.classList.add('closed');
    } else {
        eyeShell.classList.remove('closed');
    }

    // 3. اتجاه حركة العين (يمين / يسار / وسط)
    switch (data.gaze_direction.toLowerCase()) {
        case 'left':
            iris.style.transform = 'translateX(-20px)';
            break;
        case 'right':
            iris.style.transform = 'translateX(20px)';
            break;
        default:
            iris.style.transform = 'translateX(0px)';
    }

    // 4. تغيير حجم حدقة العين على الواجهة بناءً على القطر الحقيقي
    const pupilSize = Math.max(20, data.avg_pupil_mm * 12);
    pupil.style.width = `${pupilSize}px`;
    pupil.style.height = `${pupilSize}px`;

    // 5. نظام التنبيهات الذكي
    if (data.blink_count > 500) {
        blinkAlert.classList.remove('hidden');
    } else {
        blinkAlert.classList.add('hidden');
    }

    // ====================================================
    // 🔴 التحكم في سرعة الرسم البياني ومنع الـ Lag 🔴
    // ====================================================
    frameCounter++;

    // لا يتم إضافة نقطة وتحديث الرسم البياني إلا كل 15 إطاراً (حوالي نصف ثانية) لتبطئ حركته
    if (frameCounter % 15 === 0) {
        const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

        pupilLabels.push(timestamp);
        leftPupilData.push(data.left_pupil_mm);
        rightPupilData.push(data.right_pupil_mm);
        blinkData.push(data.blink_count);

        // الحفاظ على ثبات حجم خط البيانات (مسح العناصر القديمة)
        if (pupilLabels.length > MAX_POINTS) {
            pupilLabels.shift();
            leftPupilData.shift();
            rightPupilData.shift();
            blinkData.shift();
        }

        // تحديث الرسوم البيانية على الشاشة بشكل ناعم ومتزن
        pupilChart.update();
        blinkChart.update();
    }
}

// ================================
// SOCKET.IO REAL-TIME CONNECTION
// ================================
let socket;
function connectWebSocket() {
    // 1. طلب الرابط أو الـ IP من المستخدم
    let userInput = prompt("الرجاء إدخال رابط ngrok أو الـ IP الخاص بالحاسبة:", "https://");

    if (!userInput) {
        userInput = "http://127.0.0.1:8765"; 
    }

    // تنظيف الرابط: إذا كان المستخدم قد نسخ الرابط وبآخره علامة / نقوم بإزالته لكي لا يخرب الاتصال
    if (userInput.endsWith('/')) {
        userInput = userInput.slice(0, -1);
    }

    // 2. الفحص الذكي: هل هو رابط عالمي (ngrok) أم IP محلي؟
    // إذا كان الرابط يحتوي على ngrok، فلا نحتاج لإضافة المنفذ 8765 في آخره لأن ngrok يتكفل به
    let finalUrl = userInput.includes("ngrok") ? userInput : `${userInput}:8765`;
    
    // إذا نسى المستخدم كتابة http أو https في البداية وكان يكتب IP عادي
    if (!finalUrl.startsWith("http://") && !finalUrl.startsWith("https://")) {
        finalUrl = `http://${finalUrl}`;
    }

    console.log("جاري محاولة الاتصال بالرابط النهائي: " + finalUrl);

    // 3. إنشاء الاتصال المعزز مع تعطيل الحظر الأمني للمتصفحات
    window.socket = io(finalUrl, {
        transports: ['websocket', 'polling'],
        secure: finalUrl.startsWith("https"), // تفعيل التشفير تلقائياً إذا كان الرابط https
        rejectUnauthorized: false // يتخطى أي تحذير أمني يتعلق بشهادات الـ SSL مجاناً
    });

    // 4. بقية أحداث الاتصال (تظل كما هي بدون تغيير)
    window.socket.on('connect', () => {
        console.log('Socket.IO Connected Successfully!');
        const connectionStatus = document.getElementById('connectionStatus');
        if (connectionStatus) {
            connectionStatus.className = 'connection-status connected';
            connectionStatus.innerHTML = '<span></span> Connected';
        }
    });

    window.socket.on('eye_data_response', (data) => {
        updateDashboard(data);
    });

    window.socket.on('disconnect', () => {
        console.log('Disconnected from Server.');
        const connectionStatus = document.getElementById('connectionStatus');
        if (connectionStatus) {
            connectionStatus.className = 'connection-status disconnected';
            connectionStatus.innerHTML = '<span></span> Disconnected';
        }
    });
}
// ================================
// INITIALIZATION
// ================================
// تشغيل نظام الربط الفعلي وإيقاف الـ Mock Data تماماً
connectWebSocket();
