// shared-storage.js - نظام التخزين الموحد لـ ExamPro

const STORAGE_KEYS = {
    EXAMS: 'exampro_exams',
    RESULTS: 'exampro_results',
    ATTEMPTS: 'exampro_attempts',
    DEVICE_ID: 'exampro_device_id'
};

// نظام إدارة الاختبارات
const ExamStorage = {
    // الحصول على جميع الاختبارات
    getAllExams() {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.EXAMS)) || {};
    },

    // حفظ اختبار
    saveExam(examData) {
        const exams = this.getAllExams();
        exams[examData.id] = examData;
        localStorage.setItem(STORAGE_KEYS.EXAMS, JSON.stringify(exams));
        return examData.id;
    },

    // الحصول على اختبار محدد
    getExam(examId) {
        const exams = this.getAllExams();
        return exams[examId] || null;
    },

    // حذف اختبار
    deleteExam(examId) {
        const exams = this.getAllExams();
        delete exams[examId];
        localStorage.setItem(STORAGE_KEYS.EXAMS, JSON.stringify(exams));
        
        // حذف النتائج المرتبطة أيضاً
        const results = this.getAllResults();
        delete results[examId];
        localStorage.setItem(STORAGE_KEYS.RESULTS, JSON.stringify(results));
    },

    // تحديث اختبار
    updateExam(examId, examData) {
        const exams = this.getAllExams();
        exams[examId] = { ...exams[examId], ...examData };
        localStorage.setItem(STORAGE_KEYS.EXAMS, JSON.stringify(exams));
    }
};

// نظام إدارة النتائج
const ResultStorage = {
    // الحصول على جميع النتائج
    getAllResults() {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.RESULTS)) || {};
    },

    // حفظ نتيجة اختبار
    saveResult(examId, resultData) {
        const results = this.getAllResults();
        if (!results[examId]) {
            results[examId] = [];
        }
        
        results[examId].push({
            ...resultData,
            id: 'result_' + Math.random().toString(36).substr(2, 9),
            timestamp: new Date().toISOString()
        });
        
        localStorage.setItem(STORAGE_KEYS.RESULTS, JSON.stringify(results));
        return results[examId].length - 1;
    },

    // الحصول على نتائج اختبار محدد
    getExamResults(examId) {
        const results = this.getAllResults();
        return results[examId] || [];
    },

    // الحصول على إحصائيات الاختبار
    getExamStats(examId) {
        const results = this.getExamResults(examId);
        if (results.length === 0) return null;

        const totalStudents = results.length;
        const totalScore = results.reduce((sum, result) => sum + result.score, 0);
        const avgScore = Math.round(totalScore / totalStudents);
        
        return {
            totalStudents,
            avgScore,
            highestScore: Math.max(...results.map(r => r.score)),
            lowestScore: Math.min(...results.map(r => r.score))
        };
    },

    // الحصول على إحصائيات عامة
    getOverallStats() {
        const results = this.getAllResults();
        let totalStudents = 0;
        let totalScore = 0;
        let totalResults = 0;

        Object.values(results).forEach(examResults => {
            examResults.forEach(result => {
                totalScore += result.score;
                totalResults++;
            });
            totalStudents += examResults.length;
        });

        return {
            totalTests: Object.keys(results).length,
            totalStudents,
            avgScore: totalResults > 0 ? Math.round(totalScore / totalResults) : 0
        };
    }
};

// نظام منع الغش والمحاولات المتعددة
const SecurityStorage = {
    // الحصول على معرف الجهاز الفريد
    getDeviceId() {
        let deviceId = localStorage.getItem(STORAGE_KEYS.DEVICE_ID);
        if (!deviceId) {
            deviceId = 'device_' + Math.random().toString(36).substr(2, 16);
            localStorage.setItem(STORAGE_KEYS.DEVICE_ID, deviceId);
        }
        return deviceId;
    },

    // التحقق من وجود محاولة سابقة
    hasPreviousAttempt() {
        const attempts = this.getAllAttempts();
        const deviceId = this.getDeviceId();
        return attempts[deviceId] || false;
    },

    // تسجيل محاولة جديدة
    recordAttempt() {
        const attempts = this.getAllAttempts();
        const deviceId = this.getDeviceId();
        attempts[deviceId] = {
            timestamp: new Date().toISOString(),
            deviceInfo: this.getDeviceInfo()
        };
        localStorage.setItem(STORAGE_KEYS.ATTEMPTS, JSON.stringify(attempts));
    },

    // الحصول على جميع المحاولات
    getAllAttempts() {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.ATTEMPTS)) || {};
    },

    // الحصول على معلومات الجهاز
    getDeviceInfo() {
        return {
            userAgent: navigator.userAgent,
            platform: navigator.platform,
            language: navigator.language,
            screen: {
                width: screen.width,
                height: screen.height
            },
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
        };
    },

    // مسح جميع المحاولات (للاستخدام في التطوير فقط)
    clearAllAttempts() {
        localStorage.removeItem(STORAGE_KEYS.ATTEMPTS);
    }
};

// أدوات مساعدة
const StorageUtils = {
    // نسخ النص إلى الحافظة
    copyToClipboard(text) {
        return new Promise((resolve, reject) => {
            if (navigator.clipboard && window.isSecureContext) {
                navigator.clipboard.writeText(text).then(resolve).catch(reject);
            } else {
                // طريقة بديلة للمتصفحات القديمة
                const textArea = document.createElement("textarea");
                textArea.value = text;
                textArea.style.position = "fixed";
                textArea.style.opacity = "0";
                document.body.appendChild(textArea);
                textArea.select();
                
                try {
                    document.execCommand('copy');
                    resolve();
                } catch (err) {
                    reject(err);
                }
                
                document.body.removeChild(textArea);
            }
        });
    },

    // إنشاء كود اختبار فريد
    generateExamCode() {
        return 'TEST_' + Math.random().toString(36).substr(2, 9).toUpperCase();
    },

    // تنسيق الوقت
    formatTime(seconds) {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        return minutes + ":" + (remainingSeconds < 10 ? '0' : '') + remainingSeconds;
    },

    // تنسيق التاريخ
    formatDate(date = new Date()) {
        return date.toLocaleDateString('ar-EG', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    },

    // التحقق من صحة البيانات
    validateExamData(examData) {
        const errors = [];
        
        if (!examData.title || examData.title.trim().length < 3) {
            errors.push('العنوان يجب أن يكون至少 3 أحرف');
        }
        
        if (!examData.time || examData.time < 5) {
            errors.push('مدة الاختبار يجب أن تكون至少 5 دقائق');
        }
        
        if (!examData.questions || examData.questions.length === 0) {
            errors.push('يجب إضافة سؤال واحد على الأقل');
        }
        
        examData.questions.forEach((question, index) => {
            if (!question.text || question.text.trim().length === 0) {
                errors.push("السؤال " + (index + 1) + " لا يحتوي على نص");
            }
            
            if (question.type === 'multiple-choice') {
                if (!question.options || question.options.length < 2) {
                    errors.push("السؤال " + (index + 1) + " يجب أن يحتوي على خيارين على الأقل");
                }
                
                if (question.correctAnswer === undefined || question.correctAnswer === null) {
                    errors.push("السؤال " + (index + 1) + " يجب أن يحتوي على إجابة صحيحة");
                }
            }
        });
        
        return errors;
    }
};

// تصدير الكائنات للاستخدام في الملفات الأخرى
if (typeof module !== 'undefined' && module.exports) {
    // Node.js environment
    module.exports = {
        ExamStorage,
        ResultStorage,
        SecurityStorage,
        StorageUtils,
        STORAGE_KEYS
    };
} else {
    // Browser environment
    window.ExamProStorage = {
        ExamStorage,
        ResultStorage,
        SecurityStorage,
        StorageUtils,
        STORAGE_KEYS
    };
}