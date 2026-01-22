from fastapi import FastAPI, File, UploadFile, HTTPException, BackgroundTasks
from fastapi.responses import FileResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import os
import tempfile
import uuid
import shutil
from datetime import datetime, timedelta
import asyncio
from audio_processor import AdvancedAudioProcessor
import logging

# إعداد السجلات
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# إنشاء التطبيق
app = FastAPI(
    title="مولد الأغاني الذكي API",
    description="API لتوليد أغاني جديدة بنفس اللحن مع تغيير الكلمات",
    version="1.0.0"
)

# إعداد CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# تهيئة المعالج
processor = AdvancedAudioProcessor()

# نموذج البيانات
class SongGenerationRequest(BaseModel):
    text: str
    voice_gender: str = "female"

class SongGenerationResponse(BaseModel):
    job_id: str
    status: str
    message: str
    estimated_time: int

# تخزين المهام بشكل مؤقت (في التطبيق الحقيقي استخدم قاعدة بيانات)
jobs = {}

# دالة لتنظيف الملفات القديمة
def cleanup_old_files():
    """تنظيف الملفات المؤقتة القديمة"""
    try:
        temp_dir = tempfile.gettempdir()
        current_time = datetime.now()
        
        for filename in os.listdir(temp_dir):
            if filename.startswith("songgen_"):
                filepath = os.path.join(temp_dir, filename)
                file_time = datetime.fromtimestamp(os.path.getctime(filepath))
                
                # حذف الملفات الأقدم من ساعة
                if current_time - file_time > timedelta(hours=1):
                    try:
                        if os.path.isfile(filepath):
                            os.remove(filepath)
                        else:
                            shutil.rmtree(filepath)
                        logger.info(f"تم حذف الملف القديم: {filename}")
                    except Exception as e:
                        logger.error(f"خطأ في حذف الملف {filename}: {e}")
    except Exception as e:
        logger.error(f"خطأ في تنظيف الملفات: {e}")

# نقطة النهاية للتحقق من الصحة
@app.get("/")
async def root():
    return {
        "message": "مرحباً بك في مولد الأغاني الذكي API",
        "version": "1.0.0",
        "status": "يعمل",
        "endpoints": {
            "generate_song": "/generate-song",
            "check_status": "/status/{job_id}",
            "download_result": "/download/{job_id}"
        }
    }

# نقطة النهاية لتوليد الأغنية
@app.post("/generate-song", response_model=SongGenerationResponse)
async def generate_song(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    text: str = "",
    voice_gender: str = "female"
):
    try:
        # التحقق من المدخلات
        if not text:
            raise HTTPException(status_code=400, detail="النص مطلوب")
        
        if not file:
            raise HTTPException(status_code=400, detail="ملف الصوت مطلوب")
        
        # التحقق من نوع الملف
        allowed_types = ['audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/mp3', 'audio/m4a']
        if file.content_type not in allowed_types:
            raise HTTPException(status_code=400, detail="نوع ملف غير مدعوم")
        
        # إنشاء معرف فريد للمهمة
        job_id = str(uuid.uuid4())
        
        # إنشاء مجلد مؤقت للمهمة
        temp_dir = tempfile.mkdtemp(prefix=f"songgen_{job_id}_")
        
        # حفظ الملف المرفوع
        input_path = os.path.join(temp_dir, f"input_{file.filename}")
        with open(input_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
        
        # إنشاء مسار الإخراج
        output_path = os.path.join(temp_dir, f"generated_{job_id}.wav")
        
        # تخزين معلومات المهمة
        jobs[job_id] = {
            "status": "processing",
            "input_path": input_path,
            "output_path": output_path,
            "temp_dir": temp_dir,
            "created_at": datetime.now(),
            "text": text,
            "voice_gender": voice_gender
        }
        
        # إضافة مهمة الخلفية للمعالجة
        background_tasks.add_task(process_song_generation, job_id)
        
        # إضافة مهمة تنظيف الملفات
        background_tasks.add_task(cleanup_old_files)
        
        logger.info(f"تم إنشاء مهمة جديدة: {job_id}")
        
        return SongGenerationResponse(
            job_id=job_id,
            status="processing",
            message="تم قبول المهمة بنجاح، جاري معالجة الأغنية",
            estimated_time=60
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"خطأ في إنشاء المهمة: {e}")
        raise HTTPException(status_code=500, detail=f"خطأ داخلي: {str(e)}")

# دالة المعالجة في الخلفية
def process_song_generation(job_id: str):
    """معالجة توليد الأغنية في الخلفية"""
    try:
        if job_id not in jobs:
            logger.error(f"المهمة غير موجودة: {job_id}")
            return
        
        job = jobs[job_id]
        
        logger.info(f"بدء معالجة المهمة: {job_id}")
        
        # توليد الأغنية
        success, message = processor.generate_audio_with_same_melody(
            text=job["text"],
            reference_audio_path=job["input_path"],
            output_path=job["output_path"],
            voice_gender=job["voice_gender"]
        )
        
        if success:
            # إنشاء تصوير بصري
            viz_path = job["output_path"].replace('.wav', '.png')
            processor.create_melody_visualization(job["output_path"], viz_path)
            
            job["status"] = "completed"
            job["visualization_path"] = viz_path
            job["completed_at"] = datetime.now()
            
            logger.info(f"اكتملت المهمة: {job_id}")
        else:
            job["status"] = "failed"
            job["error"] = message
            
            logger.error(f"فشلت المهمة {job_id}: {message}")
            
    except Exception as e:
        logger.error(f"خطأ في معالجة المهمة {job_id}: {e}")
        if job_id in jobs:
            jobs[job_id]["status"] = "failed"
            jobs[job_id]["error"] = str(e)

# نقطة النهاية للتحقق من حالة المهمة
@app.get("/status/{job_id}")
async def get_job_status(job_id: str):
    try:
        if job_id not in jobs:
            raise HTTPException(status_code=404, detail="المهمة غير موجودة")
        
        job = jobs[job_id]
        
        response = {
            "job_id": job_id,
            "status": job["status"],
            "created_at": job["created_at"].isoformat(),
        }
        
        if job["status"] == "completed":
            response["completed_at"] = job["completed_at"].isoformat()
            response["download_url"] = f"/download/{job_id}"
            response["visualization_url"] = f"/visualization/{job_id}"
        elif job["status"] == "failed":
            response["error"] = job.get("error", "خطأ غير معروف")
        
        return JSONResponse(content=response)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"خطأ في الاستعلام عن حالة المهمة: {e}")
        raise HTTPException(status_code=500, detail=f"خطأ داخلي: {str(e)}")

# نقطة النهاية لتحميل النتيجة
@app.get("/download/{job_id}")
async def download_result(job_id: str):
    try:
        if job_id not in jobs:
            raise HTTPException(status_code=404, detail="المهمة غير موجودة")
        
        job = jobs[job_id]
        
        if job["status"] != "completed":
            raise HTTPException(status_code=400, detail="المهمة لم تكتمل بعد")
        
        if not os.path.exists(job["output_path"]):
            raise HTTPException(status_code=404, detail="الملف الناتج غير موجود")
        
        return FileResponse(
            job["output_path"],
            media_type="audio/wav",
            filename=f"generated_song_{job_id}.wav"
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"خطأ في تحميل النتيجة: {e}")
        raise HTTPException(status_code=500, detail=f"خطأ داخلي: {str(e)}")

# نقطة النهاية لتحميل التصوير البصري
@app.get("/visualization/{job_id}")
async def download_visualization(job_id: str):
    try:
        if job_id not in jobs:
            raise HTTPException(status_code=404, detail="المهمة غير موجودة")
        
        job = jobs[job_id]
        
        if job["status"] != "completed":
            raise HTTPException(status_code=400, detail="المهمة لم تكتمل بعد")
        
        viz_path = job.get("visualization_path")
        if not viz_path or not os.path.exists(viz_path):
            raise HTTPException(status_code=404, detail="الملف البصري غير موجود")
        
        return FileResponse(
            viz_path,
            media_type="image/png",
            filename=f"visualization_{job_id}.png"
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"خطأ في تحميل التصوير البصري: {e}")
        raise HTTPException(status_code=500, detail=f"خطأ داخلي: {str(e)}")

# نقطة النهاية للحصول على الإحصائيات
@app.get("/stats")
async def get_stats():
    try:
        total_jobs = len(jobs)
        completed_jobs = sum(1 for job in jobs.values() if job["status"] == "completed")
        failed_jobs = sum(1 for job in jobs.values() if job["status"] == "failed")
        processing_jobs = sum(1 for job in jobs.values() if job["status"] == "processing")
        
        # تنظيف المهام القديمة (أقدم من 24 ساعة)
        current_time = datetime.now()
        old_jobs = [
            job_id for job_id, job in jobs.items()
            if current_time - job["created_at"] > timedelta(hours=24)
        ]
        for job_id in old_jobs:
            if job_id in jobs:
                job = jobs[job_id]
                try:
                    if os.path.exists(job["temp_dir"]):
                        shutil.rmtree(job["temp_dir"])
                except:
                    pass
                del jobs[job_id]
        
        return {
            "statistics": {
                "total_jobs": total_jobs,
                "completed_jobs": completed_jobs,
                "failed_jobs": failed_jobs,
                "processing_jobs": processing_jobs,
                "active_jobs": total_jobs - len(old_jobs)
            },
            "system_status": "healthy",
            "timestamp": current_time.isoformat()
        }
        
    except Exception as e:
        logger.error(f"خطأ في الحصول على الإحصائيات: {e}")
        raise HTTPException(status_code=500, detail=f"خطأ داخلي: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)