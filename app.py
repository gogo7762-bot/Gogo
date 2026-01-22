import streamlit as st
import os
import tempfile
import numpy as np
from PIL import Image
import matplotlib.pyplot as plt
import seaborn as sns
import librosa
import soundfile as sf
from audio_processor import AdvancedAudioProcessor
import base64
import time

# إعدادات الصفحة
st.set_page_config(
    page_title="مولد الأغاني الذكي",
    page_icon="🎵",
    layout="wide",
    initial_sidebar_state="expanded"
)

# CSS للتنسيق الجميل
st.markdown("""
    <style>
    .stApp {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    }
    .main-title {
        color: white;
        text-align: center;
        font-size: 3rem;
        font-weight: bold;
        text-shadow: 2px 2px 4px rgba(0,0,0,0.5);
        margin-bottom: 1rem;
    }
    .subtitle {
        color: white;
        text-align: center;
        font-size: 1.2rem;
        margin-bottom: 2rem;
        text-shadow: 1px 1px 2px rgba(0,0,0,0.5);
    }
    .upload-section {
        background: rgba(255, 255, 255, 0.1);
        border-radius: 15px;
        padding: 2rem;
        margin: 1rem 0;
        backdrop-filter: blur(10px);
        border: 1px solid rgba(255, 255, 255, 0.2);
    }
    .output-section {
        background: rgba(255, 255, 255, 0.95);
        border-radius: 15px;
        padding: 2rem;
        margin: 1rem 0;
        box-shadow: 0 8px 32px rgba(0,0,0,0.1);
    }
    .info-box {
        background: rgba(255, 255, 255, 0.2);
        border-radius: 10px;
        padding: 1rem;
        margin: 0.5rem 0;
        color: white;
        border-left: 4px solid #FFD700;
    }
    .stButton>button {
        background: linear-gradient(45deg, #FF6B6B, #4ECDC4);
        color: white;
        font-weight: bold;
        border-radius: 25px;
        padding: 0.75rem 2rem;
        border: none;
        box-shadow: 0 4px 15px rgba(0,0,0,0.2);
        transition: all 0.3s ease;
    }
    .stButton>button:hover {
        transform: translateY(-2px);
        box-shadow: 0 6px 20px rgba(0,0,0,0.3);
    }
    .success-message {
        background: linear-gradient(45deg, #4CAF50, #45a049);
        color: white;
        padding: 1rem;
        border-radius: 10px;
        text-align: center;
        font-weight: bold;
        margin: 1rem 0;
    }
    </style>
""", unsafe_allow_html=True)

# عنوان التطبيق
st.markdown('<h1 class="main-title">🎵 مولد الأغاني الذكي</h1>', unsafe_allow_html=True)
st.markdown('<p class="subtitle">قم برفع أغنيتك المفضلة وادخل النص الجديد لإنشاء أغنية بنفس اللحن!</p>', unsafe_allow_html=True)

# تهيئة المعالج
@st.cache_resource
def get_processor():
    return AdvancedAudioProcessor()

processor = get_processor()

# الشريط الجانبي
with st.sidebar:
    st.markdown("### ⚙️ الإعدادات")
    voice_gender = st.selectbox(
        "اختر نوع الصوت",
        ["female", "male"],
        format_func=lambda x: "أنثى 👩" if x == "female" else "ذكر 👨"
    )
    
    st.markdown("### 📊 معلومات التحليل")
    if 'analysis_data' in st.session_state:
        analysis = st.session_state.analysis_data
        st.markdown(f"**المدة:** {analysis['duration']:.2f} ثانية")
        st.markdown(f"**الإيقاع:** {analysis['tempo']:.1f} BPM")
        st.markdown(f**"متوسط الطبقة:** {analysis['pitch_mean']:.1f} Hz")
        st.markdown(f"**متوسط الطاقة:** {analysis[energy_mean']:.4f}")
    
    st.markdown("### 💡 تعليمات الاستخدام")
    st.info("""
    1. قم برفع ملف صوتي (MP3, WAV, M4A)
    2. أدخل النص الذي تريد غنائه
    3. اختر نوع الصوت (ذكر/أنثى)
    4. انقر على 'إنشاء الأغنية'
    5. انتظر حتى يتم توليد الأغنية الجديدة!
    """)

# قسم رفع الملفات
st.markdown('<div class="upload-section">', unsafe_allow_html=True)
col1, col2 = st.columns([2, 1])

with col1:
    st.markdown("### 📤 رفع ملف الصوت")
    uploaded_file = st.file_uploader(
        "اختر ملف الصوت الخاص بك (MP3, WAV, M4A)",
        type=['mp3', 'wav', 'm4a'],
        help="قم برفع الأغنية التي تريد الحفاظ على لحنها"
    )

with col2:
    if uploaded_file:
        st.success("✅ تم رفع الملف بنجاح!")
        st.audio(uploaded_file, format=f'audio/{uploaded_file.type.split("/")[-1]}')
st.markdown('</div>', unsafe_allow_html=True)

# قسم إدخال النص
st.markdown('<div class="upload-section">', unsafe_allow_html=True)
st.markdown("### 📝 إدخال النص الجديد")
text_input = st.text_area(
    "أدخل النص الذي تريد غنائه باللحن الأصلي:",
    height=150,
    placeholder="أدخل نص الأغنية هنا...",
    help="اكتب الكلمات التي تريد أن تغنى بنفس اللحن والإيقاع"
)
st.markdown('</div>', unsafe_allow_html=True)

# متغيرات الحالة
if 'processing' not in st.session_state:
    st.session_state.processing = False
if 'result_generated' not in st.session_state:
    st.session_state.result_generated = False
if 'analysis_data' not in st.session_state:
    st.session_state.analysis_data = None
if 'output_path' not in st.session_state:
    st.session_state.output_path = None

# زر الإنشاء
col1, col2, col3 = st.columns([1, 2, 1])
with col2:
    generate_button = st.button("🎵 إنشاء الأغنية الجديدة", use_container_width=True)

# منطق المعالجة
if generate_button and uploaded_file and text_input:
    if not st.session_state.processing:
        st.session_state.processing = True
        
        # إنشاء مجلد مؤقت
        with tempfile.TemporaryDirectory() as temp_dir:
            try:
                # حفظ الملف المرفوع
                input_path = os.path.join(temp_dir, f"input_{uploaded_file.name}")
                with open(input_path, "wb") as f:
                    f.write(uploaded_file.getbuffer())
                
                # تحليل الصوت
                with st.spinner("🎼 جاري تحليل اللحن والخصائص الموسيقية..."):
                    analysis = processor.analyze_melody(input_path)
                    st.session_state.analysis_data = analysis
                
                # إنشاء مسار الإخراج
                output_filename = f"generated_{int(time.time())}.wav"
                output_path = os.path.join(temp_dir, output_filename)
                st.session_state.output_path = output_path
                
                # توليد الصوت
                with st.spinner("🎤 جاري توليد الصوت بنفس اللحن..."):
                    success, message = processor.generate_audio_with_same_melody(
                        text_input, input_path, output_path, voice_gender
                    )
                
                if success:
                    # إنشاء تصوير بصري
                    with st.spinner("📊 جاري إنشاء التصوير البصري..."):
                        viz_path = os.path.join(temp_dir, f"visualization_{int(time.time())}.png")
                        processor.create_melody_visualization(output_path, viz_path)
                    
                    st.session_state.result_generated = True
                    st.success("🎉 تم إنشاء الأغنية بنجاح!")
                    
                else:
                    st.error(f"❌ حدث خطأ: {message}")
                
            except Exception as e:
                st.error(f"❌ حدث خطأ غير متوقع: {str(e)}")
            finally:
                st.session_state.processing = False

# عرض النتائج
if st.session_state.result_generated and st.session_state.output_path:
    st.markdown('<div class="output-section">', unsafe_allow_html=True)
    
    st.markdown("### 🎵 الأغنية المولدة")
    
    try:
        # عرض الصوت المولد
        with open(st.session_state.output_path, 'rb') as audio_file:
            audio_bytes = audio_file.read()
            st.audio(audio_bytes, format='audio/wav')
        
        # أزرار التحميل
        col1, col2 = st.columns(2)
        
        with col1:
            # زر تحميل الصوت
            st.download_button(
                label="📥 تحميل الصوت",
                data=audio_bytes,
                file_name=f"generated_song_{int(time.time())}.wav",
                mime="audio/wav",
                use_container_width=True
            )
        
        with col2:
            # عرض التصوير البصري
            viz_path = st.session_state.output_path.replace('.wav', '.png')
            if os.path.exists(viz_path):
                with open(viz_path, 'rb') as img_file:
                    st.download_button(
                        label="📊 تحميل التصوير البصري",
                        data=img_file,
                        file_name=f"melody_visualization_{int(time.time())}.png",
                        mime="image/png",
                        use_container_width=True
                    )
        
        # عرض التصوير البصري
        if os.path.exists(viz_path):
            st.markdown("### 📈 تحليل اللحن")
            image = Image.open(viz_path)
            st.image(image, use_column_width=True, caption="تصوير بصري للحن الموسيقي")
        
        # معلومات إضافية
        if st.session_state.analysis_data:
            st.markdown("### ℹ️ معلومات إضافية")
            analysis = st.session_state.analysis_data
            col1, col2, col3, col4 = st.columns(4)
            
            with col1:
                st.metric("المدة", f"{analysis['duration']:.2f}ث")
            with col2:
                st.metric("الإيقاع", f"{analysis['tempo']:.1f} BPM")
            with col3:
                st.metric("متوسط الطبقة", f"{analysis['pitch_mean']:.1f} Hz")
            with col4:
                st.metric("متوسط الطاقة", f"{analysis['energy_mean']:.4f}")
        
    except Exception as e:
        st.error(f"خطأ في عرض النتائج: {str(e)}")
    
    st.markdown('</div>', unsafe_allow_html=True)

# تعليمات في حال لم يتم رفع ملف
elif generate_button and (not uploaded_file or not text_input):
    if not uploaded_file:
        st.warning("⚠️ يرجى رفع ملف صوتي أولاً!")
    if not text_input:
        st.warning("⚠️ يرجى إدخال النص الذي تريد غنائه!")

# معلومات التطبيق
st.markdown("---")
st.markdown("""
<div style="text-align: center; color: white;">
    <h4>🌟 مميزات التطبيق</h4>
    <p>✅ يحلل اللحن والإيقاع تلقائياً | ✅ يحافظ على الخصائص الموسيقية | ✅ دعم اللغة العربية</p>
    <p>✅ عدة أصوات (ذكر/أنثى) | ✅ تصوير بصري للحن | ✅ جودة صوت عالية</p>
</div>
""", unsafe_allow_html=True)