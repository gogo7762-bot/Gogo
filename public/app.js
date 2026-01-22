const API_BASE = 'http://localhost:3000';
let currentRhythmInterval = null;
let audioContext = null;
let currentAudioBuffer = null;

document.addEventListener('DOMContentLoaded', function() {
    setupEventListeners();
    checkAPIStatus();
    loadSongsList();
});

function setupEventListeners() {
    const lyricsTextarea = document.getElementById('lyrics');
    lyricsTextarea.addEventListener('input', updateCharCount);
    
    document.getElementById('generateBtn').addEventListener('click', generateSong);
    document.getElementById('loadDemoBtn').addEventListener('click', loadDemo);
    document.getElementById('refreshListBtn').addEventListener('click', loadSongsList);
    
    document.getElementById('playRhythmBtn')?.addEventListener('click', playRhythm);
    document.getElementById('stopRhythmBtn')?.addEventListener('click', stopRhythm);
    
    updateCharCount();
}

function updateCharCount() {
    const textarea = document.getElementById('lyrics');
    const charCount = document.getElementById('charCount');
    const length = textarea.value.length;
    charCount.textContent = length;
    
    if (length > 500) {
        textarea.value = textarea.value.substring(0, 500);
    }
}

function loadDemo() {
    const demoLyrics = [
        "يا قلبي يا صابر على جفا حبيبك\nيا ساكناً في القلب والروح طريبك\nصبرك طويل وجرحك عميق يا أخي\nلكن الله مع الصابرين سياتي",
        
        "يا طير يا طاير فوق الجبال\nيا حامل خبرات ويا ناقل الأحوال\nأطلب منك لو تطير فوق دارهم\nوتحيي لي من أحب ومن نارهم",
        
        "من يمننا دار السلام مملكة\nترابه من ذهب وهم أعناقه\nأرض الحكمة والبن والعرفة\nيعيش فيها كريم من أصل أصيل"
    ];
    
    const randomDemo = demoLyrics[Math.floor(Math.random() * demoLyrics.length)];
    document.getElementById('lyrics').value = randomDemo;
    updateCharCount();
    showNotification('تم تحميل نموذج عشوائي من كلمات اليمنية', 'success');
}

async function checkAPIStatus() {
    const statusElement = document.getElementById('apiStatus');
    
    try {
        const response = await fetch(`${API_BASE}/`);
        if (response.ok) {
            const data = await response.json();
            statusElement.textContent = '✅ الخادم متصل وجاهز';
            statusElement.className = 'connected';
        } else {
            statusElement.textContent = '❌ الخادم غير متصل';
            statusElement.className = 'disconnected';
        }
    } catch (error) {
        statusElement.textContent = '❌ فشل الاتصال بالخادم';
        statusElement.className = 'disconnected';
    }
}

async function generateSong() {
    const lyrics = document.getElementById('lyrics').value.trim();
    
    if (!lyrics) {
        showNotification('الرجاء إدخال كلمات الأغنية', 'error');
        return;
    }
    
    if (lyrics.length < 10) {
        showNotification('الرجاء إدخال كلمات أطول (10 أحرف على الأقل)', 'error');
        return;
    }
    
    const generateBtn = document.getElementById('generateBtn');
    const btnText = generateBtn.querySelector('.btn-text');
    const btnLoading = generateBtn.querySelector('.btn-loading');
    
    generateBtn.disabled = true;
    btnText.style.display = 'none';
    btnLoading.style.display = 'inline-block';
    
    showLoadingOverlay('جاري توليد الأغنية اليمنية بالذكاء الاصطناعي...');
    
    try {
        const requestData = {
            lyrics,
            style: document.getElementById('style').value,
            tempo: document.getElementById('tempo').value,
            mood: document.getElementById('mood').value
        };
        
        const response = await fetch(`${API_BASE}/api/generate-song`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestData)
        });
        
        if (response.ok) {
            const result = await response.json();
            displayResult(result.song);
            showNotification('تم توليد الأغنية بنجاح!', 'success');
            loadSongsList();
        } else {
            const error = await response.json();
            throw new Error(error.error || 'فشل توليد الأغنية');
        }
        
    } catch (error) {
        console.error('Error:', error);
        showNotification('خطأ في توليد الأغنية: ' + error.message, 'error');
        displayError();
    } finally {
        generateBtn.disabled = false;
        btnText.style.display = 'inline-block';
        btnLoading.style.display = 'none';
        hideLoadingOverlay();
    }
}

function displayResult(song) {
    const resultSection = document.getElementById('resultSection');
    const resultContent = document.getElementById('resultContent');
    
    let processedLyricsHtml = '';
    if (song.processedLyrics && Object.keys(song.processedLyrics).length > 0) {
        processedLyricsHtml = '<div class="song-structure">';
        processedLyricsHtml += '<h3>📝 هيكل الكلمات:</h3>';
        
        Object.entries(song.processedLyrics).forEach(([section, lyrics]) => {
            processedLyricsHtml += `
                <div class="section-block">
                    <div class="section-title">${section.toUpperCase()}</div>
                    <div class="section-lyrics">${lyrics || 'استراحة موسيقية'}</div>
                </div>
            `;
        });
        processedLyricsHtml += '</div>';
    }
    
    const musicalStructure = song.musicalStructure || {};
    const rhythmPattern = song.rhythmPattern || {};
    
    resultContent.innerHTML = `
        <div class="metadata-grid">
            <div class="metadata-item">
                <div class="metadata-label">رقم الأغنية</div>
                <div class="metadata-value">${song.id.substring(0, 8)}...</div>
            </div>
            <div class="metadata-item">
                <div class="metadata-label">الأسلوب</div>
                <div class="metadata-value">${translateValue(song.style)}</div>
            </div>
            <div class="metadata-item">
                <div class="metadata-label">الإيقاع</div>
                <div class="metadata-value">${translateValue(song.tempo)}</div>
            </div>
            <div class="metadata-item">
                <div class="metadata-label">المزاج</div>
                <div class="metadata-value">${translateValue(song.mood)}</div>
            </div>
            <div class="metadata-item">
                <div class="metadata-label">الإيقاع الموسيقي</div>
                <div class="metadata-value">${musicalStructure.timeSignature || '4/4'}</div>
            </div>
            <div class="metadata-item">
                <div class="metadata-label">المفتاح الموسيقي</div>
                <div class="metadata-value">${musicalStructure.key || 'C Major'}</div>
            </div>
        </div>
        
        ${processedLyricsHtml}
        
        <div class="song-structure">
            <h3>🎼 معلومات إضافية:</h3>
            <p><strong>المدة المتوقعة:</strong> ${musicalStructure.duration || '3:30'}</p>
            <p><strong>الإيقاع:</strong> ${rhythmPattern.description || 'موسيقى يمنية تقليدية'}</p>
            <p><strong>توليد بواسطة:</strong> ${song.metadata?.generatedWith || 'AI'}</p>
            <p><strong>عدد المقاطع:</strong> ${song.metadata?.sections || 3}</p>
        </div>
    `;
    
    if (rhythmPattern.pattern) {
        displayRhythmDemo(rhythmPattern);
    }
    
    resultSection.style.display = 'block';
    resultSection.scrollIntoView({ behavior: 'smooth' });
}

function translateValue(value) {
    const translations = {
        'traditional': 'تقليدي',
        'modern': 'حديث',
        'folk': 'شعبي',
        'slow': 'بطيء',
        'medium': 'متوسط',
        'fast': 'سريع',
        'neutral': 'محايد',
        'happy': 'سعيد',
        'sad': 'حزين',
        'energetic': 'نشيط'
    };
    return translations[value] || value;
}

function displayRhythmDemo(rhythmPattern) {
    const rhythmSection = document.getElementById('rhythmDemoSection');
    const rhythmInfo = document.getElementById('rhythmInfo');
    const rhythmBars = document.getElementById('rhythmBars');
    
    rhythmInfo.innerHTML = `<p>${rhythmPattern.description}</p>`;
    
    const pattern = rhythmPattern.pattern || 'O---------';
    rhythmBars.innerHTML = '';
    
    for (let i = 0; i < pattern.length; i++) {
        const bar = document.createElement('div');
        bar.className = 'bar';
        bar.style.height = pattern[i] === 'O' ? '40px' : '20px';
        
        if (pattern[i] === 'O') {
            bar.classList.add('beat');
        }
        
        rhythmBars.appendChild(bar);
    }
    
    rhythmSection.style.display = 'block';
}

async function playRhythm() {
    const playBtn = document.getElementById('playRhythmBtn');
    const stopBtn = document.getElementById('stopRhythmBtn');
    
    playBtn.style.display = 'none';
    stopBtn.style.display = 'inline-block';
    
    const tempo = document.getElementById('tempo').value;
    const bpm = tempo === 'slow' ? 80 : tempo === 'fast' ? 140 : 110;
    const interval = 60000 / bpm;
    
    const bars = document.querySelectorAll('.bar');
    let currentIndex = 0;
    
    currentRhythmInterval = setInterval(() => {
        bars.forEach(bar => bar.classList.remove('active'));
        
        if (bars[currentIndex]) {
            bars[currentIndex].classList.add('active');
        }
        
        currentIndex = (currentIndex + 1) % bars.length;
    }, interval);
}

function stopRhythm() {
    if (currentRhythmInterval) {
        clearInterval(currentRhythmInterval);
        currentRhythmInterval = null;
    }
    
    const playBtn = document.getElementById('playRhythmBtn');
    const stopBtn = document.getElementById('stopRhythmBtn');
    
    playBtn.style.display = 'inline-block';
    stopBtn.style.display = 'none';
    
    document.querySelectorAll('.bar').forEach(bar => bar.classList.remove('active'));
}

async function loadSongsList() {
    const songsList = document.getElementById('songsList');
    
    try {
        const response = await fetch(`${API_BASE}/api/songs`);
        
        if (!response.ok) {
            throw new Error('Failed to load songs');
        }
        
        const data = await response.json();
        const songs = data.songs || [];
        
        if (songs.length === 0) {
            songsList.innerHTML = '<p>لا توجد أغاني بعد. ابدأ بتوليد أغنية!</p>';
            return;
        }
        
        const songsHtml = songs.slice(-10).reverse().map(song => createSongCard(song)).join('');
        songsList.innerHTML = songsHtml;
        
    } catch (error) {
        console.error('Error loading songs:', error);
        songsList.innerHTML = '<p style="color: red;">خطأ في تحميل قائمة الأغاني</p>';
    }
}

function createSongCard(song) {
    const date = new Date(song.timestamp).toLocaleDateString('ar-AR');
    
    return `
        <div class="song-item">
            <div class="song-header">
                <div class="song-title">أغنية #${song.id.substring(0, 8)}</div>
                <div class="song-date">${date}</div>
            </div>
            <div class="song-details">
                <span class="song-tag">${translateValue(song.style)}</span>
                <span class="song-tag">${translateValue(song.tempo)}</span>
                <span class="song-tag">${translateValue(song.mood)}</span>
                <span class="song-tag">${song.metadata?.duration || '3:30'}</span>
            </div>
            <div style="margin-top: 10px;">
                <small style="color: #999;">
                    الكلمات الأصلية: ${song.originalLyrics.substring(0, 100)}${song.originalLyrics.length > 100 ? '...' : ''}
                </small>
            </div>
        </div>
    `;
}

function displayError() {
    const resultSection = document.getElementById('resultSection');
    const resultContent = document.getElementById('resultContent');
    
    resultContent.innerHTML = `
        <div class="song-structure">
            <h3>❌ حدث خطأ</h3>
            <p>لم نتمكن من توليد الأغنية. تأكد من أن الخادم يعمل والاتصال مستقر.</p>
            <p>المحاولة مرة أخرى...</p>
        </div>
    `;
    
    resultSection.style.display = 'block';
}

function showLoadingOverlay(message = 'جاري التحميل...') {
    const overlay = document.getElementById('loadingOverlay');
    const spinner = overlay.querySelector('.spinner');
    spinner.textContent = message;
    overlay.style.display = 'flex';
}

function hideLoadingOverlay() {
    document.getElementById('loadingOverlay').style.display = 'none';
}

function showNotification(message, type = 'success') {
    const notification = document.getElementById('notification');
    notification.textContent = message;
    notification.className = `notification show ${type}`;
    
    setTimeout(() => {
        notification.classList.remove('show');
    }, 4000);
}

document.body.style.visibility = 'hidden';
document.addEventListener('DOMContentLoaded', () => {
    document.body.style.visibility = 'visible';
});