import torch
import torchaudio
import librosa
import numpy as np
import soundfile as sf
from pydub import AudioSegment
import matplotlib.pyplot as plt
import seaborn as sns
from scipy import signal
from scipy.io import wavfile
import os
import cv2
import io
from PIL import Image
import numpy as np
import tempfile

class AdvancedAudioProcessor:
    def __init__(self):
        self.sample_rate = 44100
        self.hop_length = 512
        self.n_fft = 2048
        self.n_mels = 128
        self.fmin = 80
        self.fmax = 8000
        self.device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
        
    def load_audio(self, audio_path):
        """تحميل ملف صوتي وتجهيزه"""
        try:
            audio, sr = librosa.load(audio_path, sr=self.sample_rate)
            return audio, sr
        except Exception as e:
            raise Exception(f"خطأ في تحميل الملف الصوتي: {str(e)}")
            
    def analyze_melody(self, audio_path):
        """تحليل اللحن والخصائص الموسيقية"""
        audio, sr = self.load_audio(audio_path)
        
        # استخراج الطول الزمني
        duration = len(audio) / sr
        
        # استخراج الإيقاع والإيقاع (Tempo)
        tempo, beat_frames = librosa.beat.beat_track(y=audio, sr=sr)
        
        # استخراج الطبقة الموسيقية (Pitch)
        pitches, magnitudes = librosa.piptrack(y=audio, sr=sr)
        pitch_mean = np.mean(pitches[pitches > 0]) if np.any(pitches > 0) else 0
        
        # استخراج الطاقة الصوتية
        rms = librosa.feature.rms(y=audio)
        energy_mean = np.mean(rms)
        
        # استخراج طيف ميل (Mel Spectrogram)
        mel_spec = librosa.feature.melspectrogram(
            y=audio, sr=sr, n_mels=self.n_mels,
            fmin=self.fmin, fmax=self.fmax
        )
        mel_db = librosa.power_to_db(mel_spec, ref=np.max)
        
        return {
            'audio': audio,
            'sample_rate': sr,
            'duration': duration,
            'tempo': float(tempo),
            'pitch_mean': float(pitch_mean),
            'energy_mean': float(energy_mean),
            'mel_spectrogram': mel_db,
            'beat_frames': beat_frames
        }
        
    def extract_vocal_characteristics(self, audio_path):
        """استخراج خصائص الصوت (صوت الإنسان)"""
        audio, sr = self.load_audio(audio_path)
        
        # استخراج طيف الصوت باستخدام MFCC
        mfccs = librosa.feature.mfcc(y=audio, sr=sr, n_mfcc=13)
        
        # استخراج الترددات الأساسية
        f0, voiced_flag, voiced_probs = librosa.pyin(
            audio, fmin=librosa.note_to_hz('C2'), fmax=librosa.note_to_hz('C7')
        )
        
        # استخراج الصيغة الصوتية (Formants)
        spectral_centroid = librosa.feature.spectral_centroid(y=audio, sr=sr)
        spectral_rolloff = librosa.feature.spectral_rolloff(y=audio, sr=sr)
        
        return {
            'mfccs': mfccs,
            'f0_mean': float(np.nanmean(f0)) if np.any(~np.isnan(f0)) else 0,
            'formant_centroid': float(np.mean(spectral_centroid)),
            'spectral_rolloff': float(np.mean(spectral_rolloff))
        }
        
    def generate_audio_with_same_melody(self, text, reference_audio_path, output_path, voice_gender='female'):
        """توليد صوت جديد بنفس اللحن"""
        try:
            # تحليل اللحن الأصلي
            ref_analysis = self.analyze_melody(reference_audio_path)
            vocal_chars = self.extract_vocal_characteristics(reference_audio_path)
            
            # إعدادات الصوت
            duration = ref_analysis['duration']
            tempo = ref_analysis['tempo']
            
            # تحويل النص إلى كلمات وحساب عدد الكلمات
            words = text.split()
            num_words = len(words)
            
            # استخدام Edge TTS لتوليد الصوت
            import asyncio
            from edge_tts import Communicate
            
            # اختيار الصوت بناءً على الجنس
            voices = {
                'female': 'ar-SA-ZariyahNeural',
                'male': 'ar-SA-HamedNeural'
            }
            voice = voices.get(voice_gender, 'ar-SA-ZariyahNeural')
            
            # توليد الصوت باستخدام TTS
            temp_audio_path = f"{output_path}_temp.wav"
            
            async def generate_speech():
                communicate = Communicate(text, voice)
                await communicate.save(temp_audio_path)
            
            asyncio.run(generate_speech())
            
            # تحميل الصوت المولد
            generated_audio, gen_sr = self.load_audio(temp_audio_path)
            
            # تعديل السرعة لتوافق مع اللحن الأصلي
            speed_factor = len(generated_audio) / (duration * gen_sr)
            if speed_factor != 1.0:
                generated_audio = librosa.effects.time_stretch(generated_audio, rate=speed_factor)
            
            # تعديل الطبقة الموسيقية للحفاظ على لحن مشابه
            f0_generated, _ = librosa.piptrack(y=generated_audio, sr=gen_sr)
            f0_ref_mean = vocal_chars['f0_mean']
            
            # استخدام التحويل الموسيقي لتعديل الطبقة
            if f0_ref_mean > 0 and np.any(f0_generated > 0):
                f0_gen_mean = np.mean(f0_generated[f0_generated > 0])
                pitch_shift = librosa.hz_to_midi(f0_ref_mean) - librosa.hz_to_midi(f0_gen_mean)
                generated_audio = librosa.effects.pitch_shift(
                    generated_audio, sr=gen_sr, n_steps=pitch_shift
                )
            
            # تطبيق خصائص الطاقة والصوت
            rms_gen = librosa.feature.rms(y=generated_audio)
            rms_ref = ref_analysis['energy_mean']
            
            # توازن الطاقة
            energy_ratio = rms_ref / np.mean(rms_gen)
            generated_audio = generated_audio * energy_ratio
            
            # ضبط المستوى الصوتي لتجنب التشويه
            generated_audio = np.clip(generated_audio, -1.0, 1.0)
            
            # حفظ الصوت النهائي
            sf.write(output_path, generated_audio, gen_sr)
            
            # تنظيف الملف المؤقت
            if os.path.exists(temp_audio_path):
                os.remove(temp_audio_path)
            
            return True, "تم إنشاء الصوت بنجاح"
            
        except Exception as e:
            return False, f"خطأ في توليد الصوت: {str(e)}"
            
    def create_melody_visualization(self, audio_path, output_image_path):
        """إنشاء تصوير بصري للحن الموسيقي"""
        try:
            audio, sr = self.load_audio(audio_path)
            
            # إنشاء المخططات
            fig, axes = plt.subplots(3, 1, figsize=(15, 10))
            
            # 1. شكل الموجة الصوتية
            times = np.arange(len(audio)) / sr
            axes[0].plot(times, audio, color='blue', alpha=0.7)
            axes[0].set_title('شكل الموجة الصوتية')
            axes[0].set_xlabel('الوقت (ثانية)')
            axes[0].set_ylabel('السعة')
            axes[0].grid(True, alpha=0.3)
            
            # 2. طيف ميل
            mel_spec = librosa.feature.melspectrogram(y=audio, sr=sr)
            mel_db = librosa.power_to_db(mel_spec, ref=np.max)
            img = librosa.display.specshow(mel_db, sr=sr, x_axis='time', y_axis='mel', ax=axes[1])
            axes[1].set_title('طيف ميل (Mel Spectrogram)')
            axes[1].set_xlabel('الوقت')
            axes[1].set_ylabel('التردد')
            plt.colorbar(img, ax=axes[1], format='%+2.0f dB')
            
            # 3. الطبقة الموسيقية (Pitch)
            f0, voiced_flag, voiced_probs = librosa.pyin(
                audio, fmin=librosa.note_to_hz('C2'), fmax=librosa.note_to_hz('C7')
            )
            times_f0 = librosa.times_like(f0, sr=sr)
            axes[2].plot(times_f0, f0, color='red', label='التردد الأساسي')
            axes[2].set_title('الطبقة الموسيقية (Pitch)')
            axes[2].set_xlabel('الوقت (ثانية)')
            axes[2].set_ylabel('التردد (Hz)')
            axes[2].grid(True, alpha=0.3)
            axes[2].legend()
            
            plt.tight_layout()
            plt.savefig(output_image_path, dpi=300, bbox_inches='tight')
            plt.close()
            
            return True
            
        except Exception as e:
            print(f"خطأ في إنشاء التصوير البصري: {str(e)}")
            return False