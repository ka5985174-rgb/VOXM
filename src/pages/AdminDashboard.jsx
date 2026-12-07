import React, { useCallback, useEffect, useState } from 'react';
import PaymentsTable from '../components/PaymentsTable';

import ThemeToggle from '../components/ThemeToggle';
import './AdminDashboard.css';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import {
  BookOpen, Globe, ClipboardList, UserRound,
  LayoutDashboard, Plus, Eye, Home, LogOut,
  RefreshCw, Users, GraduationCap,
  Search, CreditCard, Wallet, UserCog
} from 'lucide-react';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const page = location.pathname.split('/')[2] || 'overview';
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [courses, setCourses] = useState([]);
  const [users, setUsers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [exams, setExams] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [examForm, setExamForm] = useState({title:'',subject:'اللغة العربية',grade:'الصف الأول الثانوي',duration_minutes:30,total_marks:10});
  const [selectedExam, setSelectedExam] = useState('');
  const [questionForm, setQuestionForm] = useState({question_text:'',options:['','','',''],correct_answer:'',marks:1});
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState('all');
  const [studentForm, setStudentForm] = useState({
    full_name: '',
    email: '',
    grade: '\u0627\u0644\u0635\u0641 \u0627\u0644\u0623\u0648\u0644 \u0627\u0644\u062b\u0627\u0646\u0648\u064a'
  });
  const [studentBusy, setStudentBusy] = useState(false);
  const [studentError, setStudentError] = useState('');
  const [studentNotice, setStudentNotice] = useState('');
  const [adminSearch, setAdminSearch] = useState('');
  const adminSearchTerm = adminSearch.trim().toLocaleLowerCase();

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [form, setForm] = useState({
    title: '',
    teacher: '',
    grade: 'الصف الأول الثانوي',
    subject: 'اللغة العربية',
    price: '',
    description: ''
  });

  // إدارة وحدات ودروس الكورسات
  const [contentCourseId, setContentCourseId] = useState('');
  const [contentSections, setContentSections] = useState([]);
  const [contentLessons, setContentLessons] = useState([]);
  const [selectedContentSectionId, setSelectedContentSectionId] = useState('');
  const [contentBusy, setContentBusy] = useState(false);
  const [sectionForm, setSectionForm] = useState({ title: '', description: '' });
  const [lessonForm, setLessonForm] = useState({
    title: '',
    description: '',
    video_url: '',
    duration_minutes: ''
  });

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');

    const { data: sessionData, error: sessionError } =
      await supabase.auth.getSession();

    if (sessionError || !sessionData.session) {
      navigate('/login', { replace: true });
      return;
    }

    const user = sessionData.session.user;

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role, full_name')
      .eq('id', user.id)
      .single();

    if (profileError || profile?.role !== 'admin') {
      setAuthorized(false);
      setLoading(false);
      return;
    }

    setAuthorized(true);

    const { data, error: coursesError } = await supabase
      .from('courses')
      .select('*')
      .order('created_at', { ascending: false });

    if (coursesError) {
      setError(coursesError.message);
    } else {
      setCourses(data || []);
    }

    const { data: profileData, error: usersError } = await supabase
      .from('profiles')
      .select('id, full_name, role, grade')
      .order('full_name', { ascending: true });

    if (usersError) {
      setError('تعذر تحميل حسابات المستخدمين: ' + usersError.message);
    } else {
      setUsers(profileData || []);
    }

    const { data: paymentData, error: paymentsError } = await supabase
      .from('course_payments')
      .select('*');

    if (paymentsError) {
      setPayments([]);
    } else {
      setPayments(paymentData || []);
    }

    const [examResult, questionResult, attemptResult] = await Promise.all([
      supabase.from('exams').select('*').order('created_at', { ascending: false }),
      supabase.from('questions').select('id, question_text, question_type, options, marks, teacher_id').order('created_at', { ascending: false }),
      supabase.from('exam_attempts').select('id, exam_id, student_id, score, submitted_at')
    ]);

    setExams(examResult.data || []);
    setQuestions(questionResult.data || []);
    setAttempts(attemptResult.data || []);

    setLoading(false);
  }, [navigate, setError]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    setShowForm(page === 'add-course');
  }, [page]);

  function updateField(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function handleImageChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('اختر ملف صورة صالحًا.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('حجم الصورة يجب ألا يتجاوز 5 ميجابايت.');
      return;
    }
    setError('');
    setSelectedImage(file);
    setImagePreview(URL.createObjectURL(file));
  }

  async function addCourse(e) {
    e.preventDefault();
    setError('');
    setNotice('');

    const payload = {
      title: form.title.trim(),
      teacher: form.teacher.trim(),
      grade: form.grade,
      subject: form.subject,
      price: Number(form.price),
      description: form.description.trim(),
      icon: '📘',
      color: 'blue',
      is_published: false
    };

    if (!payload.title || !payload.teacher || payload.price <= 0) {
      setError('أدخل اسم الكورس والمدرس وسعرًا صحيحًا.');
      return;
    }

    if (selectedImage) {
      const extension = selectedImage.name.split('.').pop() || 'jpg';
      const filePath = `courses/${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;
      const { error: uploadError } = await supabase.storage
        .from('course-images')
        .upload(filePath, selectedImage, {
          cacheControl: '3600',
          upsert: false,
          contentType: selectedImage.type
        });
      if (uploadError) {
        setError('تعذر رفع الصورة: ' + uploadError.message);
        return;
      }
      const { data: imageData } = supabase.storage
        .from('course-images')
        .getPublicUrl(filePath);
      payload.image_url = imageData.publicUrl;
    }

    const { data, error } = await supabase
      .from('courses')
      .insert(payload)
      .select()
      .single();

    if (error) {
      alert('خطأ حفظ الكورس: ' + error.message);
      setError('تعذرت إضافة الكورس: ' + error.message);
      return;
    }

    alert('تم حفظ الكورس بنجاح في قاعدة البيانات');
    setCourses([data, ...courses]);
    setForm({
      title: '',
      teacher: '',
      grade: 'الصف الأول الثانوي',
      subject: 'اللغة العربية',
      price: '',
      description: ''
    });
    setSelectedImage(null);
    setImagePreview('');
    setShowForm(false);
    setNotice('تمت إضافة الكورس كمسودة. انشره ليظهر للطلاب.');
  }

  async function togglePublish(course) {
    setError('');
    const { data, error } = await supabase
      .from('courses')
      .update({ is_published: !course.is_published })
      .eq('id', course.id)
      .select()
      .single();

    if (error) {
      setError('تعذر تحديث حالة النشر: ' + error.message);
      return;
    }

    setCourses(current =>
      current.map(item => item.id === course.id ? data : item)
    );
    setNotice(data.is_published ? 'تم نشر الكورس للطلاب.' : 'تم إخفاء الكورس عن الطلاب.');
  }

  async function deleteCourse(id) {
    if (!window.confirm('هل تريد حذف هذا الكورس نهائيًا؟')) return;

    const { error } = await supabase
      .from('courses')
      .delete()
      .eq('id', id);

    if (error) {
      setError('تعذر حذف الكورس: ' + error.message);
      return;
    }

    setCourses(current => current.filter(item => item.id !== id));
    setNotice('تم حذف الكورس.');
  }

  async function loadCourseSections(courseId = contentCourseId) {
    if (!courseId) {
      setError('اختار كورسًا أولًا.');
      return;
    }

    setContentBusy(true);
    setError('');
    const { data, error } = await supabase
      .from('course_sections')
      .select('*')
      .eq('course_id', courseId)
      .order('position', { ascending: true });

    setContentBusy(false);

    if (error) {
      setError('تعذر تحميل الوحدات: ' + error.message);
      return;
    }

    setContentSections(data || []);
    setContentLessons([]);
    setSelectedContentSectionId('');
    setNotice('تم تحميل وحدات الكورس.');
  }

  async function addCourseSection(e) {
    e.preventDefault();
    const title = sectionForm.title.trim();

    if (!contentCourseId || !title) {
      setError('اختار الكورس واكتب اسم الوحدة.');
      return;
    }

    setContentBusy(true);
    setError('');
    const { data, error } = await supabase
      .from('course_sections')
      .insert({
        course_id: contentCourseId,
        title,
        description: sectionForm.description.trim(),
        position: contentSections.length,
        is_published: false
      })
      .select()
      .single();

    setContentBusy(false);

    if (error) {
      setError('تعذر حفظ الوحدة: ' + error.message);
      return;
    }

    setContentSections(current => [...current, data]);
    setSectionForm({ title: '', description: '' });
    setNotice('تمت إضافة الوحدة كمسودة. انشرها بعد تجهيز محتواها.');
  }

  async function openContentSection(sectionId) {
    setSelectedContentSectionId(sectionId);
    setContentLessons([]);
    setContentBusy(true);
    setError('');

    const { data, error } = await supabase
      .from('course_lessons')
      .select('*')
      .eq('section_id', sectionId)
      .order('position', { ascending: true });

    setContentBusy(false);

    if (error) {
      setError('تعذر تحميل الدروس: ' + error.message);
      return;
    }

    setContentLessons(data || []);
  }

  async function addCourseLesson(e) {
    e.preventDefault();
    const title = lessonForm.title.trim();

    if (!selectedContentSectionId || !title) {
      setError('اختار وحدة واكتب اسم الدرس.');
      return;
    }

    const durationMinutes = Number(lessonForm.duration_minutes || 0);
    if (!Number.isFinite(durationMinutes) || durationMinutes < 0) {
      setError('مدة الدرس غير صحيحة.');
      return;
    }

    setContentBusy(true);
    setError('');
    const { data, error } = await supabase
      .from('course_lessons')
      .insert({
        section_id: selectedContentSectionId,
        title,
        description: lessonForm.description.trim(),
        video_url: lessonForm.video_url.trim() || null,
        duration_seconds: Math.round(durationMinutes * 60),
        position: contentLessons.length,
        is_published: false
      })
      .select()
      .single();

    setContentBusy(false);

    if (error) {
      setError('تعذر حفظ الدرس: ' + error.message);
      return;
    }

    setContentLessons(current => [...current, data]);
    setLessonForm({
      title: '',
      description: '',
      video_url: '',
      duration_minutes: ''
    });
    setNotice('تمت إضافة الدرس كمسودة.');
  }

  async function toggleSectionPublish(section) {
    setError('');
    const { data, error } = await supabase
      .from('course_sections')
      .update({ is_published: !section.is_published })
      .eq('id', section.id)
      .select()
      .single();

    if (error) {
      setError('تعذر تحديث الوحدة: ' + error.message);
      return;
    }

    setContentSections(current =>
      current.map(item => item.id === section.id ? data : item)
    );
    setNotice(data.is_published ? 'تم نشر الوحدة.' : 'تم إخفاء الوحدة.');
  }

  async function deleteCourseSection(section) {
    if (!window.confirm(`حذف الوحدة "${section.title}" وجميع دروسها وملفاتها؟`)) return;

    setError('');
    const { error } = await supabase
      .from('course_sections')
      .delete()
      .eq('id', section.id);

    if (error) {
      setError('تعذر حذف الوحدة: ' + error.message);
      return;
    }

    setContentSections(current => current.filter(item => item.id !== section.id));
    if (selectedContentSectionId === section.id) {
      setSelectedContentSectionId('');
      setContentLessons([]);
    }
    setNotice('تم حذف الوحدة ومحتوياتها المرتبطة.');
  }

  async function toggleLessonPublish(lesson) {
    setError('');
    const { data, error } = await supabase
      .from('course_lessons')
      .update({ is_published: !lesson.is_published })
      .eq('id', lesson.id)
      .select()
      .single();

    if (error) {
      setError('تعذر تحديث الدرس: ' + error.message);
      return;
    }

    setContentLessons(current =>
      current.map(item => item.id === lesson.id ? data : item)
    );
    setNotice(data.is_published ? 'تم نشر الدرس.' : 'تم إخفاء الدرس.');
  }

  async function deleteCourseLesson(lesson) {
    if (!window.confirm(`هل تريد حذف الدرس "${lesson.title}"؟`)) return;

    setError('');
    const { error } = await supabase
      .from('course_lessons')
      .delete()
      .eq('id', lesson.id);

    if (error) {
      setError('تعذر حذف الدرس: ' + error.message);
      return;
    }

    setContentLessons(current => current.filter(item => item.id !== lesson.id));
    setNotice('تم حذف الدرس.');
  }

  async function createExam(e) {
    e.preventDefault();
    setError('');
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return setError('انتهت جلسة الدخول. سجل الدخول مرة أخرى.');
    const payload = {...examForm, duration_minutes:Number(examForm.duration_minutes), total_marks:Number(examForm.total_marks), teacher_id:auth.user.id, is_published:false};
    const {data,error} = await supabase.from('exams').insert(payload).select().single();
    if (error) return setError('تعذر إنشاء الامتحان: '+error.message);
    setExams(current => [data,...current]);
    setSelectedExam(data.id);
    setNotice('تم إنشاء الامتحان. يمكنك الآن إضافة الأسئلة.');
    setExamForm({...examForm,title:''});
  }

  async function publishExam(exam) {
    const {data,error} = await supabase.from('exams').update({is_published:!exam.is_published}).eq('id',exam.id).select().single();
    if (error) return setError('تعذر تغيير حالة الامتحان: '+error.message);
    setExams(current => current.map(x => x.id===exam.id ? data : x));
    setNotice(data.is_published ? 'تم نشر الامتحان للطلاب.' : 'تم إخفاء الامتحان.');
  }

  async function addExamQuestion(e) {
    e.preventDefault();
    setError('');
    const options = questionForm.options.map(x=>x.trim()).filter(Boolean);
    if (!selectedExam || options.length<2 || !options.includes(questionForm.correct_answer.trim()))
      return setError('اختر امتحانًا، واكتب اختيارين على الأقل، وحدد إجابة صحيحة مطابقة لأحد الاختيارات.');
    const {data:auth} = await supabase.auth.getUser();
    const {data:question,error} = await supabase.from('questions').insert({
      question_text:questionForm.question_text.trim(),
      question_type:'mcq', options, marks:Number(questionForm.marks), teacher_id:auth.user.id
    }).select().single();
    if (error) return setError('تعذر حفظ السؤال: '+error.message);
    const key = await supabase.from('question_answer_keys').insert({
      question_id:question.id, correct_answer:questionForm.correct_answer.trim()
    });
    if (key.error) {
      await supabase.from('questions').delete().eq('id',question.id);
      return setError('تعذر حفظ الإجابة الصحيحة: '+key.error.message);
    }
    const link = await supabase.from('exam_questions').insert({exam_id:selectedExam,question_id:question.id});
    if (link.error) {
      await supabase.from('questions').delete().eq('id',question.id);
      return setError('تعذر ربط السؤال بالامتحان: '+link.error.message);
    }
    setQuestions(current=>[question,...current]);
    setQuestionForm({question_text:'',options:['','','',''],correct_answer:'',marks:1});
    setNotice('تمت إضافة السؤال وربطه بالامتحان.');
  }

  async function invokeStudentAdmin(body) {
    const { data, error } = await supabase.functions.invoke(
      'manage-students',
      { body }
    );

    if (error) {
      let responseBody = null;

      try {
        if (error.context && typeof error.context.json === 'function') {
          responseBody = await error.context.json();
        }
      } catch {
        // Keep the original error.
      }

      throw new Error(
        responseBody?.error || error.message || 'Student operation failed.'
      );
    }

    if (data?.error) {
      throw new Error(data.error);
    }

    return data || {};
  }

  async function refreshStudentList() {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, role, grade')
      .order('full_name', { ascending: true });

    if (error) throw error;
    setUsers(data || []);
  }

  async function createStudent(e) {
    e.preventDefault();

    if (studentBusy) return;

    setStudentBusy(true);
    setStudentError('');
    setStudentNotice('');

    try {
      const result = await invokeStudentAdmin({
        action: 'create',
        full_name: studentForm.full_name.trim(),
        email: studentForm.email.trim(),
        grade: studentForm.grade
      });

      await refreshStudentList();

      setStudentForm({
        full_name: '',
        email: '',
        grade: '\u0627\u0644\u0635\u0641 \u0627\u0644\u0623\u0648\u0644 \u0627\u0644\u062b\u0627\u0646\u0648\u064a'
      });

      setStudentNotice(
        result.warning ||
        result.message ||
        'Student invitation sent successfully.'
      );
    } catch (err) {
      setStudentError(
        err instanceof Error ? err.message : 'Student creation failed.'
      );
    } finally {
      setStudentBusy(false);
    }
  }

  async function deleteStudent(user) {
    if (studentBusy || user.role !== 'student') return;

    const confirmed = window.confirm(
      '\u0647\u0644 \u0623\u0646\u062a \u0645\u062a\u0623\u0643\u062f \u0645\u0646 \u062d\u0630\u0641 \u062d\u0633\u0627\u0628 \u0627\u0644\u0637\u0627\u0644\u0628\u061f \u0633\u062a\u064f\u0631\u0641\u0636 \u0627\u0644\u0639\u0645\u0644\u064a\u0629 \u0625\u0630\u0627 \u0643\u0627\u0646\u062a \u0647\u0646\u0627\u0643 \u0633\u062c\u0644\u0627\u062a \u0645\u0631\u062a\u0628\u0637\u0629.'
    );

    if (!confirmed) return;

    setStudentBusy(true);
    setStudentError('');
    setStudentNotice('');

    try {
      const result = await invokeStudentAdmin({
        action: 'delete',
        student_id: user.id
      });

      await refreshStudentList();

      setStudentNotice(result.message || 'Student account deleted.');
    } catch (err) {
      setStudentError(
        err instanceof Error ? err.message : 'Student deletion failed.'
      );
    } finally {
      setStudentBusy(false);
    }
  }
  async function logout() {
    await supabase.auth.signOut();
    navigate('/login', { replace: true });
  }

  if (loading) {
    return <div style={{padding:50,textAlign:'center',fontFamily:'Arial'}}>جارٍ التحقق من الحساب وتحميل لوحة الإدارة...</div>;
  }

  if (!authorized) {
    return (
      <main dir="rtl" style={{fontFamily:'Arial',minHeight:'100vh',display:'grid',placeItems:'center',background:'#f3f6fb',padding:20}}>
        <section style={{background:'white',padding:35,borderRadius:16,maxWidth:450,textAlign:'center'}}>
          <h2 style={{color:'#12366c'}}>ليس لديك صلاحية دخول لوحة الإدارة</h2>
          <p style={{color:'#74839a',lineHeight:1.9}}>سجل الدخول بحساب المدير المعتمد. حسابات الطلاب لا يمكنها فتح هذه الصفحة.</p>
          <Link to="/login" style={{display:'inline-block',background:'#0753bd',color:'white',padding:'12px 20px',borderRadius:9,textDecoration:'none'}}>تسجيل الدخول</Link>
        </section>
      </main>
    );
  }

  return (
    <div className="md-admin" dir="rtl">
      <style>{`
        .md-admin{min-height:100vh;display:flex;background:var(--background);color:var(--text);font-family:Cairo,Arial,sans-serif}
        .md-sidebar{width:245px;flex-shrink:0;background:var(--primary-dark);color:white;padding:23px 16px;display:flex;flex-direction:column}
        .md-logo{direction:ltr;display:flex;align-items:center;gap:10px;color:white;font-size:19px;font-weight:900}
        .md-mark{width:43px;height:43px;border-radius:13px;display:grid;place-items:center;background:linear-gradient(145deg,#15998D,#075B50);color:#fff;font-family:Arial,sans-serif;font-size:28px;font-weight:900;box-shadow:0 6px 16px rgba(0,0,0,.16);border:1px solid rgba(255,255,255,.2)}
        .md-logo small{display:block;color:#D1FAE5;font-size:9px;letter-spacing:2px}
        .md-user{padding:23px 5px;margin:25px 0 15px;border-block:1px solid #ffffff25;font-size:12px}
        .md-user small{display:block;color:#D1FAE5;font-size:10px;margin-top:4px}
        .md-nav-group{margin-top:13px}.md-nav-label{color:#A7BDB2;font-size:10px;font-weight:800;padding:5px 12px}.md-nav{display:block;color:#ECFDF5;text-decoration:none;padding:12px;border-radius:9px;font-size:12px;margin:3px 0}
        .md-nav:hover,.md-nav.active{background:#ffffff20;color:white}.md-nav{display:flex;align-items:center;gap:10px}.md-nav svg{width:17px;height:17px;flex-shrink:0}
        .md-sidebar-foot{margin-top:auto;color:#A7BDB2;font-size:10px;padding:15px 5px}
        .md-main{flex:1;min-width:0;padding:26px 30px}
        .md-top{display:flex;align-items:center;justify-content:space-between;gap:15px;margin-bottom:22px}
        .md-top small{color:var(--muted);font-size:10px}.md-top h1{font-size:21px;margin:5px 0}
        .md-top button{background:var(--surface);border:1px solid var(--border);padding:10px 14px;border-radius:9px;color:var(--primary);cursor:pointer;display:flex;align-items:center;gap:8px}
        .md-banner{background:linear-gradient(110deg,var(--primary-dark),var(--primary));color:white;border-radius:16px;padding:25px 30px;display:flex;justify-content:space-between;align-items:center}
        .md-banner small{letter-spacing:2px;color:#D1FAE5;font-size:10px}.md-banner h2{margin:8px 0;font-size:22px}.md-banner p{font-size:12px;color:#ECFDF5;margin:0}
        .md-big{font-size:85px;font-weight:900;color:#ffffff30;direction:ltr}
        .md-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:13px;margin:20px 0}
        .md-stat{background:var(--surface);padding:17px;border:1px solid var(--border);border-radius:12px;display:flex;align-items:center;gap:12px}
        .md-stat i{font-style:normal;width:44px;height:44px;flex-shrink:0;border-radius:12px;background:var(--soft);color:var(--primary);display:grid;place-items:center}.md-stat i svg{width:22px;height:22px;stroke-width:1.8}.md-stat small,.md-stat b{display:block}.md-stat small{font-size:10px;color:#8293a9}.md-stat b{font-size:22px;color:var(--primary)}
        .md-panel{background:var(--surface);border:1px solid var(--border);border-radius:15px;padding:21px}
        .md-heading{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-bottom:17px}
        .md-heading h2{font-size:17px;margin:0}.md-heading p{font-size:10px;color:#8595aa;margin:4px 0}
        .md-btn{background:#F97316;color:white;border:0;border-radius:9px;padding:11px 15px;font-size:11px;font-weight:800;cursor:pointer}
        .md-form{background:var(--soft);border:1px solid var(--border);border-radius:12px;padding:18px;margin-bottom:18px}
        .md-fields{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
        .md-fields label{font-size:11px;font-weight:800}
        .md-fields input,.md-fields select,.md-fields textarea{display:block;width:100%;margin-top:6px;padding:11px;border:1px solid var(--border);border-radius:8px;background:var(--surface);font:inherit;font-size:11px}
        .md-fields textarea{min-height:65px;resize:vertical}
        .md-actions{display:flex;gap:8px;margin-top:14px}
        .md-cancel{border:0;border-radius:9px;padding:10px 15px;background:var(--soft);color:#425570;cursor:pointer}
        .md-alert{padding:11px 14px;border-radius:9px;font-size:11px;margin:12px 0;background:#eaf8ef;color:#176f39}
        .md-error{padding:11px 14px;border-radius:9px;font-size:11px;margin:12px 0;background:var(--danger-bg);color:#b42318}
        .md-tablewrap{overflow-x:auto}
        .md-table{width:100%;min-width:680px;border-collapse:collapse;text-align:right}
        .md-table th{background:var(--soft);color:var(--muted);font-size:10px;padding:13px}
        .md-table td{padding:13px;border-bottom:1px solid #E4EBF5;font-size:11px}
        .md-status{font-size:10px;font-weight:800;border-radius:15px;padding:5px 9px;background:var(--warning-bg);color:#9b6700}
        .md-status.live{background:var(--success-bg);color:#176F39}
        .md-small{border:0;border-radius:7px;padding:7px 10px;margin:2px;font-size:10px;cursor:pointer;background:var(--soft);color:var(--primary)}
        .md-small.danger{background:var(--danger-bg);color:#ba3030}
        .md-footer{text-align:center;color:var(--muted);font-size:10px;padding:20px}
        @media(max-width:900px){.md-sidebar{width:205px}.md-main{padding:18px}.md-stats{grid-template-columns:repeat(2,1fr)}}
        @media(max-width:650px){.md-admin{display:block}.md-sidebar{width:100%;padding:13px}.md-user,.md-sidebar-foot{display:none}.md-nav{display:inline-block;padding:8px;margin-top:9px}.md-main{padding:12px}.md-banner{padding:18px}.md-banner h2{font-size:17px}.md-big{font-size:55px}.md-heading{align-items:flex-start;flex-direction:column}.md-fields{grid-template-columns:1fr}.md-stats{gap:8px}.md-stat{padding:11px}}

        .md-admin{display:block;min-height:100vh;background:var(--background)}
        .md-shell-header{position:sticky;top:0;z-index:50;background:var(--primary-dark);color:#fff;padding:13px clamp(14px,3vw,42px) 0;box-shadow:0 5px 20px #123b2a18}
        .md-shell-top{max-width:1500px;margin:0 auto;min-height:61px;display:flex;align-items:center;justify-content:space-between;gap:18px;flex-wrap:wrap}
        .md-shell-header .md-logo{flex-shrink:0}
        .md-shell-account{display:flex;align-items:center;gap:9px;margin-inline-start:auto;font-size:11px}
        .md-account-icon{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:var(--soft);color:var(--primary-dark)}
        .md-shell-account b,.md-shell-account small{display:block}
        .md-shell-account small{font-size:9px;color:#D1FAE5;margin-top:3px}
        .md-shell-shortcuts{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
        .md-shortcut{display:inline-flex;align-items:center;gap:6px;padding:8px 10px;border:1px solid #ffffff30;border-radius:9px;color:#fff;text-decoration:none;background:transparent;font:inherit;font-size:10px;cursor:pointer}
        .md-shortcut:hover{background:#ffffff18}
        .md-shell-nav{max-width:1500px;margin:10px auto 0;display:flex;align-items:center;gap:5px;overflow-x:auto;scrollbar-width:thin;padding:0 0 10px}
        .md-shell-nav .md-nav{white-space:nowrap;flex:0 0 auto;margin:0;padding:10px 13px;border-radius:9px;font-size:11px}
        .md-shell-nav .md-nav.active,.md-shell-nav .md-nav:hover{background:#ffffff20;color:#fff}
        .md-main{max-width:1500px;margin:0 auto;padding:26px clamp(14px,3vw,42px)}
        .md-top,.md-panel{scroll-margin-top:150px}
        .md-panel{box-shadow:0 5px 22px #1d38200a}
        .md-banner{box-shadow:0 8px 24px #064e3b18}
        .md-stat{box-shadow:0 4px 16px #1d382008}
        @media(max-width:760px){
          .md-shell-header{padding:11px 12px 0}
          .md-shell-top{gap:10px}
          .md-shell-account{margin-inline-start:0}
          .md-shell-shortcuts{margin-inline-start:auto}
          .md-shell-nav{margin-top:9px}
          .md-shell-nav .md-nav{padding:9px 11px}
          .md-main{padding:16px 12px}
          .md-top,.md-panel{scroll-margin-top:165px}
        }
        @media(max-width:480px){
          .md-shell-top{align-items:flex-start}
          .md-logo{font-size:16px!important}
          .md-mark{width:37px;height:37px}
          .md-shell-account{order:3;width:100%;padding:5px 0 2px}
          .md-shell-shortcuts{margin-inline-start:auto}
          .md-shortcut{padding:7px;font-size:9px}
          .md-banner{padding:17px}
          .md-banner h2{font-size:17px}
          .md-big{font-size:52px}
          .md-stats{grid-template-columns:repeat(2,minmax(0,1fr))}
        }

        .md-main[data-page="overview"] > [data-admin-page]:not([data-admin-page="overview"]),
        .md-main[data-page="courses"] > [data-admin-page]:not([data-admin-page="courses"]),
        .md-main[data-page="add-course"] > [data-admin-page]:not([data-admin-page="courses"]),
        .md-main[data-page="exams"] > [data-admin-page]:not([data-admin-page="exams"]),
        .md-main[data-page="results"] > [data-admin-page]:not([data-admin-page="results"]),
        .md-main[data-page="students"] > [data-admin-page]:not([data-admin-page="students"]),
        .md-main[data-page="teachers"] > [data-admin-page]:not([data-admin-page="teachers"]),
        .md-main[data-page="analytics"] > [data-admin-page]:not([data-admin-page="analytics"]),\n        .md-main[data-page="notifications"] > [data-admin-page]:not([data-admin-page="notifications"]),\n        .md-main[data-page="content"] > [data-admin-page]:not([data-admin-page="content"]),\n        .md-main[data-page="security"] > [data-admin-page]:not([data-admin-page="security"]),\n        .md-main[data-page="support"] > [data-admin-page]:not([data-admin-page="support"]),\n        .md-main[data-page="gamification"] > [data-admin-page]:not([data-admin-page="gamification"]),\n        .md-main[data-page="ai-tools"] > [data-admin-page]:not([data-admin-page="ai-tools"]),\n        .md-main[data-page="system"] > [data-admin-page]:not([data-admin-page="system"]),\n        .md-main[data-page="payments"] > [data-admin-page]:not([data-admin-page="payments"]) {
          display: none !important;
        }
        .md-main[data-page="add-course"] #manage > .md-tablewrap {
          display: none;
        }

        /* VOXM Glass Capsule Header */
        .md-shell-header {
          background: rgba(15,23,42,.88);
          border-bottom: 1px solid rgba(248,250,252,.16);
          backdrop-filter: blur(18px) saturate(150%);
          -webkit-backdrop-filter: blur(18px) saturate(150%);
          box-shadow: 0 10px 35px rgba(2,6,23,.18);
          padding-top: 12px;
        }

        .md-shell-top {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px 14px;
        }

        .md-shell-header .md-logo {
          flex: 0 0 auto;
        }

        .md-shell-nav {
          flex: 1 1 560px;
          min-width: 0;
          max-width: none;
          margin: 0;
          padding: 7px;
          gap: 7px;
          border: 1px solid rgba(248,250,252,.18);
          border-radius: 22px;
          background: rgba(248,250,252,.075);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          scrollbar-width: thin;
          scrollbar-color: rgba(248,250,252,.35) transparent;
        }

        .md-shell-nav .md-nav {
          flex: 0 0 auto;
          white-space: nowrap;
          padding: 10px 14px;
          border: 1px solid rgba(248,250,252,.12);
          border-radius: 999px;
          background: rgba(248,250,252,.075);
          color: #F8FAFC;
          transition: .2s ease;
        }

        .md-shell-nav .md-nav:hover {
          background: rgba(248,250,252,.16);
          border-color: rgba(248,250,252,.3);
          transform: translateY(-1px);
        }

        .md-shell-nav .md-nav.active {
          background: #F97316;
          border-color: #FDBA74;
          color: #fff;
          box-shadow: 0 4px 14px rgba(249,115,22,.28);
        }

        .md-shell-account {
          flex: 0 0 auto;
          margin-inline-start: 0;
        }

        .md-shell-shortcuts {
          flex: 0 0 auto;
        }

        .md-shortcut {
          border-radius: 999px;
          border-color: rgba(248,250,252,.22);
          background: rgba(248,250,252,.075);
          backdrop-filter: blur(10px);
        }

        .md-shortcut:hover {
          background: rgba(248,250,252,.16);
        }

        @media(max-width:760px) {
          .md-shell-top { align-items: center; }
          .md-shell-nav {
            flex: 1 1 100%;
            order: 5;
          }
          .md-shell-account { order: 3; }
          .md-shell-shortcuts {
            order: 4;
            margin-inline-start: auto;
          }
        }

        @media(max-width:480px) {
          .md-shell-nav { width: 100%; }
          .md-shell-nav .md-nav {
            padding: 9px 12px;
            font-size: 10px;
          }
        }


        /* VOXM Orange & Green Identity */
        .md-shell-header {
          background: linear-gradient(110deg, var(--primary-dark), var(--primary));
          color: #fff;
          border-bottom: 1px solid rgba(255,255,255,.22);
          box-shadow: 0 8px 28px rgba(160,85,20,.20);
        }

        .md-shell-nav {
          background: rgba(255,255,255,.13);
          border-color: rgba(255,255,255,.25);
        }

        .md-shell-nav .md-nav {
          background: rgba(255,255,255,.10);
          border-color: rgba(255,255,255,.20);
          color: #fff;
        }

        .md-shell-nav .md-nav:hover {
          background: var(--secondary);
          border-color: var(--secondary);
          color: #fff;
        }

        .md-shell-nav .md-nav.active {
          background: var(--primary);
          border-color: var(--success);
          color: #fff;
          box-shadow: 0 4px 14px rgba(38,133,111,.28);
        }

        .md-shortcut {
          background: rgba(255,255,255,.12);
          border-color: rgba(255,255,255,.28);
          color: #fff;
        }

        .md-shortcut:hover {
          background: var(--secondary);
          color: #fff;
        }


        /* FINAL VOXM GREEN IDENTITY */
        .md-shell-header {
          background: linear-gradient(110deg, #26856F, #4CB6AC) !important;
          color: #fff;
          border-bottom: 1px solid rgba(255,255,255,.25);
          box-shadow: 0 8px 28px rgba(38,111,82,.20);
        }

        .md-shell-nav {
          background: rgba(255,255,255,.13);
          border-color: rgba(255,255,255,.25);
        }

        .md-shell-nav .md-nav {
          background: rgba(255,255,255,.10);
          border-color: rgba(255,255,255,.20);
          color: #fff;
        }

        .md-shell-nav .md-nav:hover {
          background: #26856F;
          border-color: #26856F;
          color: #fff;
        }

        .md-shell-nav .md-nav.active {
          background: #FC8D00;
          border-color: #FC8D00;
          color: #fff;
          box-shadow: 0 4px 14px rgba(252,141,0,.28);
        }

        .md-shortcut {
          background: rgba(255,255,255,.12);
          border-color: rgba(255,255,255,.28);
          color: #fff;
        }

        .md-shortcut:hover {
          background: #26856F;
          color: #fff;
        }

        .md-btn {
          background: #FC8D00;
          color: #fff;
        }


        /* VOXM - Improved Admin Overview */
        .md-main[data-page="overview"] {
          background: var(--background);
        }

        .md-main[data-page="overview"] .md-banner {
          background: linear-gradient(115deg, #26856F, #4CB6AC);
          border: 1px solid rgba(255,255,255,.3);
          border-radius: 22px;
          padding: 30px;
          min-height: 150px;
          box-shadow: 0 10px 28px rgba(38,111,82,.14);
        }

        .md-main[data-page="overview"] .md-banner h2 {
          color: #fff;
          font-size: 27px;
          font-weight: 900;
          line-height: 1.6;
        }

        .md-main[data-page="overview"] .md-banner p {
          color: #F0FFF7;
          font-size: 14px;
          line-height: 1.9;
        }

        .md-main[data-page="overview"] .md-stats {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px;
          margin: 22px 0;
        }

        .md-main[data-page="overview"] .md-stat {
          min-height: 118px;
          padding: 22px;
          gap: 17px;
          border: 1px solid var(--border);
          border-radius: 18px;
          background: var(--surface);
          box-shadow: 0 5px 18px rgba(38,111,82,.07);
          transition: transform .2s ease, box-shadow .2s ease;
        }

        .md-main[data-page="overview"] .md-stat:hover {
          transform: translateY(-3px);
          box-shadow: 0 10px 24px rgba(38,111,82,.12);
        }

        .md-main[data-page="overview"] .md-stat i {
          width: 54px;
          height: 54px;
          border-radius: 16px;
          background: var(--soft);
          color: var(--secondary);
        }

        .md-main[data-page="overview"] .md-stat i svg {
          width: 27px;
          height: 27px;
          stroke-width: 2;
        }

        .md-main[data-page="overview"] .md-stat small {
          font-size: 14px;
          line-height: 1.8;
          color: var(--muted);
          font-weight: 700;
        }

        .md-main[data-page="overview"] .md-stat b {
          display: block;
          margin-top: 5px;
          font-size: 30px;
          line-height: 1.3;
          font-weight: 900;
          color: var(--primary);
        }

        .md-main[data-page="overview"] .md-global-search {
          padding: 25px;
          border-radius: 20px;
        }

        .md-main[data-page="overview"] .md-global-search h2 {
          font-size: 22px;
          font-weight: 900;
          color: var(--text);
        }

        .md-main[data-page="overview"] .md-global-search input {
          min-height: 52px;
          padding: 12px 16px;
          border-radius: 13px;
          font-size: 15px;
        }

        .md-main[data-page="overview"] .md-quick-panel {
          padding: 24px;
          border-radius: 20px;
        }

        @media (max-width: 900px) {
          .md-main[data-page="overview"] .md-stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 14px;
          }
        }

        @media (max-width: 600px) {
          .md-main[data-page="overview"] .md-banner {
            padding: 20px;
            min-height: auto;
          }

          .md-main[data-page="overview"] .md-banner h2 {
            font-size: 21px;
          }

          .md-main[data-page="overview"] .md-banner p {
            font-size: 13px;
          }

          .md-main[data-page="overview"] .md-stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 10px;
          }

          .md-main[data-page="overview"] .md-stat {
            min-height: 100px;
            padding: 13px;
            gap: 10px;
          }

          .md-main[data-page="overview"] .md-stat i {
            width: 42px;
            height: 42px;
            border-radius: 12px;
          }

          .md-main[data-page="overview"] .md-stat i svg {
            width: 22px;
            height: 22px;
          }

          .md-main[data-page="overview"] .md-stat small {
            font-size: 12px;
          }

          .md-main[data-page="overview"] .md-stat b {
            font-size: 25px;
          }

          .md-main[data-page="overview"] .md-global-search {
            padding: 17px;
          }

          .md-main[data-page="overview"] .md-global-search h2 {
            font-size: 19px;
          }
        }

        @media (max-width: 380px) {
          .md-main[data-page="overview"] .md-stats {
            grid-template-columns: 1fr;
          }
        }

        :root[data-theme="dark"] .md-main[data-page="overview"] .md-stat {
          background: var(--surface);
          border-color: var(--border);
          box-shadow: 0 5px 18px rgba(0,0,0,.16);
        }

        :root[data-theme="dark"] .md-main[data-page="overview"] .md-stat small {
          color: var(--muted);
        }


        /* VOXM - Larger and cleaner dashboard cards */
        .md-stats {
          gap: 18px;
          margin: 24px 0;
        }

        .md-stat {
          min-height: 104px;
          padding: 21px;
          gap: 16px;
          border-radius: 18px;
          border: 1px solid var(--border);
          background: var(--surface);
          box-shadow: 0 7px 22px rgba(38,111,82,.08);
          transition: transform .2s ease, box-shadow .2s ease;
        }

        .md-stat:hover {
          transform: translateY(-3px);
          box-shadow: 0 12px 28px rgba(38,111,82,.13);
        }

        .md-stat i {
          width: 54px;
          height: 54px;
          border-radius: 16px;
          background: var(--soft);
          color: var(--secondary);
        }

        .md-stat i svg {
          width: 26px;
          height: 26px;
        }

        .md-stat small {
          font-size: 14px;
          line-height: 1.7;
          color: var(--muted);
          font-weight: 700;
        }

        .md-stat b {
          font-size: 27px;
          line-height: 1.5;
          color: var(--primary);
          font-weight: 900;
        }

        .md-panel {
          border-radius: 20px;
        }

        .md-panel h2,
        .md-heading h2 {
          font-size: 21px;
          line-height: 1.6;
        }

        .md-panel p,
        .md-heading p {
          font-size: 14px;
          line-height: 1.9;
        }

        @media(max-width:900px) {
          .md-stats { gap: 13px; }
          .md-stat { padding: 17px; }
          .md-stat small { font-size: 13px; }
          .md-stat b { font-size: 24px; }
        }

        @media(max-width:650px) {
          .md-stats { gap: 10px; }
          .md-stat {
            min-height: 90px;
            padding: 13px;
            gap: 10px;
            border-radius: 15px;
          }
          .md-stat i {
            width: 43px;
            height: 43px;
            border-radius: 13px;
          }
          .md-stat i svg {
            width: 21px;
            height: 21px;
          }
          .md-stat small { font-size: 12px; }
          .md-stat b { font-size: 21px; }
          .md-panel h2,
          .md-heading h2 { font-size: 18px; }
        }


        /* VOXM - Larger and cleaner dashboard cards */
        .md-stats {
          gap: 18px;
          margin: 24px 0;
        }

        .md-stat {
          min-height: 104px;
          padding: 21px;
          gap: 16px;
          border-radius: 18px;
          border: 1px solid var(--border);
          background: var(--surface);
          box-shadow: 0 7px 22px rgba(38,111,82,.08);
          transition: transform .2s ease, box-shadow .2s ease;
        }

        .md-stat:hover {
          transform: translateY(-3px);
          box-shadow: 0 12px 28px rgba(38,111,82,.13);
        }

        .md-stat i {
          width: 54px;
          height: 54px;
          border-radius: 16px;
          background: var(--soft);
          color: var(--secondary);
        }

        .md-stat i svg {
          width: 26px;
          height: 26px;
        }

        .md-stat small {
          font-size: 14px;
          line-height: 1.7;
          color: var(--muted);
          font-weight: 700;
        }

        .md-stat b {
          font-size: 27px;
          line-height: 1.5;
          color: var(--primary);
          font-weight: 900;
        }

        .md-panel {
          border-radius: 20px;
        }

        .md-panel h2,
        .md-heading h2 {
          font-size: 21px;
          line-height: 1.6;
        }

        .md-panel p,
        .md-heading p {
          font-size: 14px;
          line-height: 1.9;
        }

        @media(max-width:900px) {
          .md-stats { gap: 13px; }
          .md-stat { padding: 17px; }
          .md-stat small { font-size: 13px; }
          .md-stat b { font-size: 24px; }
        }

        @media(max-width:650px) {
          .md-stats { gap: 10px; }
          .md-stat {
            min-height: 90px;
            padding: 13px;
            gap: 10px;
            border-radius: 15px;
          }
          .md-stat i {
            width: 43px;
            height: 43px;
            border-radius: 13px;
          }
          .md-stat i svg {
            width: 21px;
            height: 21px;
          }
          .md-stat small { font-size: 12px; }
          .md-stat b { font-size: 21px; }
          .md-panel h2,
          .md-heading h2 { font-size: 18px; }
        }


        /* VOXM ADMIN PAGE TRANSITION */
        @keyframes mdAdminPageEnter {
          from { opacity: 0; transform: translateY(9px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .md-main {
          animation: mdAdminPageEnter .34s ease both;
        }
        @media (prefers-reduced-motion: reduce) {
          .md-main { animation: none !important; }
        }


        .md-logo-image {
          display:block;
          width:126px;
          height:53px;
          flex-shrink:0;
          object-fit:contain;
          border-radius:7px;
          background:#fffdf4;
        }
        @media(max-width:480px) {
          .md-logo-image {width:110px;height:46px}
        }

        /* VOXM - Premium exam question builder */
        .md-question-form {
          margin-top: 22px;
          padding: 26px;
          border: 1px solid var(--border);
          border-radius: 20px;
          background: var(--surface);
          box-shadow: 0 12px 35px rgba(6, 78, 59, .07);
        }

        .md-question-form-head {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 16px;
          padding-bottom: 20px;
          margin-bottom: 22px;
          border-bottom: 1px solid var(--border);
        }

        .md-question-eyebrow {
          display: inline-block;
          margin-bottom: 7px;
          color: var(--secondary);
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 1.5px;
        }

        .md-question-form-head h3 {
          margin: 0;
          color: var(--text);
          font-size: 21px;
          font-weight: 900;
        }

        .md-question-form-head p {
          margin: 7px 0 0;
          color: var(--muted);
          font-size: 12px;
          line-height: 1.8;
        }

        .md-question-type {
          flex-shrink: 0;
          padding: 9px 13px;
          border-radius: 30px;
          background: var(--soft);
          color: var(--primary);
          font-size: 11px;
          font-weight: 800;
        }

        .md-question-fields {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 19px;
        }

        .md-question-field {
          display: flex;
          flex-direction: column;
          gap: 9px;
          min-width: 0;
          color: var(--text);
          font-size: 12px;
          font-weight: 800;
        }

        .md-question-wide {
          grid-column: 1 / -1;
        }

        .md-question-field small {
          color: var(--muted);
          font-size: 10px;
          font-weight: 500;
        }

        .md-question-field input,
        .md-question-field textarea {
          display: block;
          width: 100%;
          box-sizing: border-box;
          padding: 13px 15px;
          border: 1px solid var(--border);
          border-radius: 12px;
          outline: none;
          background: var(--background);
          color: var(--text);
          font: inherit;
          font-size: 13px;
          line-height: 1.8;
          transition: border-color .2s, box-shadow .2s, background .2s;
        }

        .md-question-field textarea {
          min-height: 105px;
          resize: vertical;
        }

        .md-question-field input:focus,
        .md-question-field textarea:focus {
          border-color: var(--primary);
          background: var(--surface);
          box-shadow: 0 0 0 3px rgba(5, 150, 105, .11);
        }

        .md-question-field input::placeholder,
        .md-question-field textarea::placeholder {
          color: var(--muted);
          opacity: .75;
        }

        .md-question-actions {
          justify-content: flex-start;
          padding-top: 20px;
          margin-top: 22px;
          border-top: 1px solid var(--border);
        }

        .md-question-save {
          min-width: 170px;
          min-height: 46px;
          padding: 12px 22px;
          border-radius: 12px;
          background: var(--primary);
          color: white;
          font-size: 12px;
          font-weight: 900;
          transition: transform .2s, filter .2s;
        }

        .md-question-save:hover {
          filter: brightness(1.08);
          transform: translateY(-2px);
        }

        @media(max-width:600px) {
          .md-question-form {
            padding: 18px 14px;
          }
          .md-question-form-head {
            flex-direction: column;
          }
          .md-question-form-head h3 {
            font-size: 18px;
          }
          .md-question-fields {
            grid-template-columns: 1fr;
            gap: 15px;
          }
          .md-question-wide {
            grid-column: auto;
          }
          .md-question-save {
            width: 100%;
          }
        }
      `}</style>

      <header className="md-shell-header">
        <div className="md-shell-top">
          <div className="md-logo">
            <img src="/voxm-horizontal.svg" alt="VOXM" className="md-logo-image" />
          </div>
        <nav className="md-shell-nav" aria-label="قائمة إدارة المنصة">
          <Link className={`md-nav ${page === 'overview' ? 'active' : ''}`} to="/admin"><LayoutDashboard size={16} /> نظرة عامة</Link>
          <Link className={`md-nav ${page === 'courses' ? 'active' : ''}`} to="/admin/courses"><BookOpen size={16} /> الكورسات</Link>
          <Link className={`md-nav ${page === 'add-course' ? 'active' : ''}`} to="/admin/add-course"><Plus size={16} /> إضافة كورس</Link>
          <Link className={`md-nav ${page === 'exams' ? 'active' : ''}`} to="/admin/exams"><ClipboardList size={16} /> الامتحانات</Link>
          <Link className={`md-nav ${page === 'results' ? 'active' : ''}`} to="/admin/results"><GraduationCap size={16} /> النتائج</Link>
          <Link className={`md-nav ${page === 'students' ? 'active' : ''}`} to="/admin/students"><Users size={16} /> الطلاب</Link>
          <Link className={`md-nav ${page === 'teachers' ? 'active' : ''}`} to="/admin/teachers"><UserCog size={16} /> المدرسون</Link>
          <Link className={`md-nav ${page === 'payments' ? 'active' : ''}`} to="/admin/payments"><CreditCard size={16} /> المدفوعات</Link>
          <Link className={`md-nav ${page === 'analytics' ? 'active' : ''}`} to="/admin/analytics">📊 التحليلات والتقارير</Link>
          <Link className={`md-nav ${page === 'notifications' ? 'active' : ''}`} to="/admin/notifications">🔔 الإشعارات</Link>
          <Link className={`md-nav ${page === 'content' ? 'active' : ''}`} to="/admin/content">📝 إدارة المحتوى</Link>
          <Link className={`md-nav ${page === 'security' ? 'active' : ''}`} to="/admin/security">🔐 الصلاحيات والأمان</Link>
          <Link className={`md-nav ${page === 'support' ? 'active' : ''}`} to="/admin/support">💬 الدعم الفني</Link>
          <Link className={`md-nav ${page === 'gamification' ? 'active' : ''}`} to="/admin/gamification">🏆 التحفيز والمكافآت</Link>
          <Link className={`md-nav ${page === 'ai-tools' ? 'active' : ''}`} to="/admin/ai-tools">🤖 أدوات الذكاء الاصطناعي</Link>
          <Link className={`md-nav ${page === 'system' ? 'active' : ''}`} to="/admin/system">⚙️ إعدادات ومراقبة النظام</Link>
        </nav>
          <div className="md-shell-account">
            <span className="md-account-icon"><UserRound size={17} /></span>
            <span><b>مدير المنصة</b><small>حساب موثّق بصلاحية الإدارة</small></span>
          </div>
          <div className="md-shell-shortcuts">
            <Link to="/courses" className="md-shortcut"><Eye size={15} /> معاينة الكورسات</Link>
            <Link to="/" className="md-shortcut"><Home size={15} /> الرئيسية</Link>
            <button className="md-shortcut" onClick={logout}><LogOut size={15} /> خروج</button>
            <ThemeToggle inline />
          </div>
        </div>

      </header>

      <main className="md-main" data-page={page}>
        <header className="md-top" id="overview" data-admin-page="overview">
          <div><small>لوحة التحكم / الرئيسية</small><h1>إدارة منصة VOXM</h1></div>
          <button onClick={loadDashboard}><><RefreshCw size={15} /> تحديث البيانات</></button>
        </header>

        <section className="md-banner" data-admin-page="overview">
          <div><small>VOXM MANAGEMENT SYSTEM</small><h2>مرحباً بك في إدارة VOXM</h2><p>تحكم في الكورسات التعليمية وانشر المحتوى للطلاب.</p></div>
          <div className="md-big">M</div>
        </section>

        <section className="md-stats" data-admin-page="overview">
          <div className="md-stat"><i><BookOpen /></i><div><small>إجمالي الكورسات</small><b>{courses.length}</b></div></div>
          <div className="md-stat"><i><Globe /></i><div><small>الكورسات المنشورة</small><b>{courses.filter(c => c.is_published).length}</b></div></div>
          <div className="md-stat"><i><ClipboardList /></i><div><small>المسودات</small><b>{courses.filter(c => !c.is_published).length}</b></div></div>
          <div className="md-stat"><i><Users /></i><div><small>إجمالي الحسابات</small><b>{users.length}</b></div></div>
          <div className="md-stat"><i><GraduationCap /></i><div><small>الطلاب</small><b>{users.filter(u => u.role === 'student').length}</b></div></div>
          <div className="md-stat"><i><UserCog /></i><div><small>المدرسون</small><b>{users.filter(u => u.role === 'teacher').length}</b></div></div>
        </section>

        <section className="md-stats" data-admin-page="overview" style={{marginTop:12}}>
          <div className="md-stat">
            <i><ClipboardList /></i>
            <div><small>إجمالي الامتحانات</small><b>{exams.length}</b></div>
          </div>
          <div className="md-stat">
            <i><Globe /></i>
            <div><small>الامتحانات المنشورة</small><b>{exams.filter(e => e.is_published).length}</b></div>
          </div>
          <div className="md-stat">
            <i><Users /></i>
            <div><small>محاولات الطلاب</small><b>{attempts.length}</b></div>
          </div>
        </section>

        <section className="md-panel md-global-search" data-admin-page="overview" style={{marginTop:20}}>
          <div className="md-heading">
            <div>
              <h2><Search size={19} style={{verticalAlign:'middle',marginLeft:7}} /> البحث الشامل</h2>
              <p>ابحث عن طالب أو مدرس أو كورس أو امتحان من مكان واحد.</p>
            </div>
          </div>

          <input
            type="search"
            value={adminSearch}
            onChange={e => setAdminSearch(e.target.value)}
            placeholder="اكتب اسم الطالب أو الكورس أو الامتحان..."
            aria-label="البحث الشامل في لوحة الإدارة"
            style={{width:'100%',boxSizing:'border-box',padding:'13px 15px',border:'1px solid var(--border)',borderRadius:11,background:'var(--surface)',color:'var(--text)',font:'inherit',outlineColor:'var(--primary)'}}
          />

          {adminSearchTerm && (
            <div style={{marginTop:15,display:'grid',gap:12}}>
              {(() => {
                const matchedUsers = users.filter(u =>
                  `${u.full_name || ''} ${u.grade || ''}`.toLocaleLowerCase().includes(adminSearchTerm)
                ).slice(0,5);

                const matchedCourses = courses.filter(c =>
                  `${c.title || ''} ${c.subject || ''} ${c.grade || ''}`.toLocaleLowerCase().includes(adminSearchTerm)
                ).slice(0,5);

                const matchedExams = exams.filter(e =>
                  `${e.title || ''} ${e.subject || ''} ${e.grade || ''}`.toLocaleLowerCase().includes(adminSearchTerm)
                ).slice(0,5);

                const hasResults = matchedUsers.length || matchedCourses.length || matchedExams.length;

                return (
                  <>
                    {!hasResults && <p style={{color:'var(--muted)',fontSize:12}}>لا توجد نتائج مطابقة لبحثك.</p>}

                    {matchedUsers.length > 0 && (
                      <div>
                        <b style={{fontSize:12}}>المستخدمون ({matchedUsers.length})</b>
                        {matchedUsers.map(u => (
                          <Link key={u.id} to="/admin/students" style={{display:'flex',justifyContent:'space-between',gap:10,padding:'10px 12px',marginTop:7,border:'1px solid var(--border)',borderRadius:9,textDecoration:'none',color:'var(--text)'}}>
                            <span>{u.full_name || 'بدون اسم'}</span>
                            <small style={{color:'var(--muted)'}}>{u.role === 'teacher' ? 'مدرس' : u.role === 'student' ? 'طالب' : 'مدير'} · {u.grade || '—'}</small>
                          </Link>
                        ))}
                      </div>
                    )}

                    {matchedCourses.length > 0 && (
                      <div>
                        <b style={{fontSize:12}}>الكورسات ({matchedCourses.length})</b>
                        {matchedCourses.map(c => (
                          <Link key={c.id} to="/admin/courses" style={{display:'flex',justifyContent:'space-between',gap:10,padding:'10px 12px',marginTop:7,border:'1px solid var(--border)',borderRadius:9,textDecoration:'none',color:'var(--text)'}}>
                            <span>{c.title || 'كورس بدون عنوان'}</span>
                            <small style={{color:'var(--muted)'}}>{c.is_published ? 'منشور' : 'مسودة'}</small>
                          </Link>
                        ))}
                      </div>
                    )}

                    {matchedExams.length > 0 && (
                      <div>
                        <b style={{fontSize:12}}>الامتحانات ({matchedExams.length})</b>
                        {matchedExams.map(e => (
                          <Link key={e.id} to="/admin/exams" style={{display:'flex',justifyContent:'space-between',gap:10,padding:'10px 12px',marginTop:7,border:'1px solid var(--border)',borderRadius:9,textDecoration:'none',color:'var(--text)'}}>
                            <span>{e.title || 'امتحان بدون عنوان'}</span>
                            <small style={{color:'var(--muted)'}}>{e.is_published ? 'منشور' : 'مسودة'}</small>
                          </Link>
                        ))}
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          )}
        </section>

        <section className="md-panel md-quick-panel" data-admin-page="overview" style={{marginTop:20}}>
          <div className="md-heading">
            <div>
              <h2>مركز الإجراءات السريعة</h2>
              <p>اختصر وقتك وانتقل مباشرةً إلى المهام الأساسية.</p>
            </div>
          </div>

          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(165px,1fr))',gap:12}}>
            <Link to="/admin/add-course" style={{textDecoration:'none',background:'var(--soft)',border:'1px solid var(--border)',borderRadius:12,padding:16,color:'var(--text)',display:'flex',flexDirection:'column',gap:8}}>
              <Plus size={22} color="var(--primary)" />
              <b>إضافة كورس</b>
              <small style={{color:'var(--muted)'}}>أضف محتوى تعليميًا جديدًا</small>
            </Link>

            <Link to="/admin/exams" style={{textDecoration:'none',background:'var(--soft)',border:'1px solid var(--border)',borderRadius:12,padding:16,color:'var(--text)',display:'flex',flexDirection:'column',gap:8}}>
              <ClipboardList size={22} color="var(--primary)" />
              <b>إدارة الامتحانات</b>
              <small style={{color:'var(--muted)'}}>أنشئ امتحانًا وأضف أسئلته</small>
            </Link>

            <Link to="/admin/students" style={{textDecoration:'none',background:'var(--soft)',border:'1px solid var(--border)',borderRadius:12,padding:16,color:'var(--text)',display:'flex',flexDirection:'column',gap:8}}>
              <Users size={22} color="var(--primary)" />
              <b>إدارة الطلاب</b>
              <small style={{color:'var(--muted)'}}>راجع حسابات الطلاب</small>
            </Link>

            <Link to="/admin/results" style={{textDecoration:'none',background:'var(--soft)',border:'1px solid var(--border)',borderRadius:12,padding:16,color:'var(--text)',display:'flex',flexDirection:'column',gap:8}}>
              <GraduationCap size={22} color="var(--primary)" />
              <b>مراجعة النتائج</b>
              <small style={{color:'var(--muted)'}}>تابع محاولات ودرجات الطلاب</small>
            </Link>
          </div>

          <div style={{marginTop:18,padding:14,borderRadius:12,background:'var(--soft)',border:'1px solid var(--border)'}}>
            <b style={{display:'block',marginBottom:10}}>يحتاج إلى متابعة</b>
            <div style={{display:'flex',flexWrap:'wrap',gap:10}}>
              <span className="md-status">مسودات الكورسات: {courses.filter(c => !c.is_published).length}</span>
              <span className="md-status">امتحانات غير منشورة: {exams.filter(e => !e.is_published).length}</span>
            </div>
          </div>
        </section>

        <section className="md-panel" id="manage" data-admin-page="courses">
          <div className="md-heading">
            <div><h2>إدارة الكورسات</h2><p>هذه البيانات محفوظة في قاعدة بيانات Supabase.</p></div>
            <button className="md-btn" onClick={() => setShowForm(!showForm)}><Plus size={16} /> إضافة كورس جديد</button>
          </div>

          {error && <div className="md-error">{error}</div>}
          {notice && <div className="md-alert">{notice}</div>}

          {showForm && (
            <form className="md-form" id="add" onSubmit={addCourse}>
              <h3>بيانات الكورس الجديد</h3>
              <div className="md-fields">
                <label>اسم الكورس<input name="title" value={form.title} onChange={updateField} required /></label>
                <label>اسم المدرس<input name="teacher" value={form.teacher} onChange={updateField} required /></label>
                <label>الصف الدراسي<select name="grade" value={form.grade} onChange={updateField}><option>الصف الأول الثانوي</option><option>الصف الثاني الثانوي</option><option>الصف الثالث الثانوي</option></select></label>
                <label>المادة<select name="subject" value={form.subject} onChange={updateField}><option>اللغة العربية</option><option>اللغة الإنجليزية</option><option>الرياضيات</option><option>الفيزياء</option><option>الكيمياء</option><option>الأحياء</option><option>التاريخ</option></select></label>
                <label>السعر بالجنيه<input name="price" type="number" min="1" value={form.price} onChange={updateField} required /></label>
                <label>وصف الكورس<textarea name="description" value={form.description} onChange={updateField} /></label>
                <label>صورة الكورس (اختياري)
                  <input key={imagePreview || "empty-image"} type="file" accept="image/*" onChange={handleImageChange} />
                </label>
                {imagePreview && <div style={{gridColumn:"1 / -1"}}><p>معاينة الصورة:</p><img src={imagePreview} alt="معاينة صورة الكورس" style={{width:"220px",height:"130px",objectFit:"cover",borderRadius:"12px",border:"1px solid var(--border)"}} /></div>}
              </div>
              <div className="md-actions"><button className="md-btn" type="submit">حفظ الكورس</button><button className="md-cancel" type="button" onClick={() => setShowForm(false)}>إلغاء</button></div>
            </form>
          )}

          <div className="md-tablewrap">
            <table className="md-table">
              <thead><tr><th>الكورس</th><th>المدرس</th><th>الصف</th><th>السعر</th><th>الحالة</th><th>الإجراءات</th></tr></thead>
              <tbody>
                {courses.map(course => (
                  <tr key={course.id}>
                    <td><b>{course.title}</b><br/><small>{course.subject}</small></td>
                    <td>{course.teacher}</td>
                    <td>{course.grade}</td>
                    <td>{course.price} جنيه</td>
                    <td><span className={course.is_published ? 'md-status live' : 'md-status'}>{course.is_published ? 'منشور' : 'مسودة'}</span></td>
                    <td>
                      <button className="md-small" onClick={() => togglePublish(course)}>{course.is_published ? 'إخفاء' : 'نشر'}</button>
                      <button className="md-small danger" onClick={() => deleteCourse(course.id)}>حذف</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {courses.length === 0 && <p style={{textAlign:'center',padding:25,color:'#8797ac'}}>لا توجد كورسات محفوظة حتى الآن.</p>}
          </div>
        </section>

        <section className="md-panel" id="exams" data-admin-page="exams" style={{marginTop:20}}>
          <div className="md-heading">
            <div><h2>إدارة الامتحانات</h2><p>إنشاء الامتحانات وإضافة الأسئلة ونشرها للطلاب.</p></div>
          </div>
          <form className="md-form" onSubmit={createExam}>
            <h3>إنشاء امتحان جديد</h3>
            <div className="md-fields">
              <label>اسم الامتحان<input required value={examForm.title} onChange={e=>setExamForm({...examForm,title:e.target.value})}/></label>
              <label>المادة<select value={examForm.subject} onChange={e=>setExamForm({...examForm,subject:e.target.value})}>{['اللغة العربية','اللغة الإنجليزية','الرياضيات','الفيزياء','الكيمياء','الأحياء','التاريخ'].map(x=><option key={x}>{x}</option>)}</select></label>
              <label>الصف<select value={examForm.grade} onChange={e=>setExamForm({...examForm,grade:e.target.value})}>{['الصف الأول الثانوي','الصف الثاني الثانوي','الصف الثالث الثانوي'].map(x=><option key={x}>{x}</option>)}</select></label>
              <label>المدة بالدقائق<input type="number" min="1" required value={examForm.duration_minutes} onChange={e=>setExamForm({...examForm,duration_minutes:e.target.value})}/></label>
              <label>الدرجة النهائية<input type="number" min="1" required value={examForm.total_marks} onChange={e=>setExamForm({...examForm,total_marks:e.target.value})}/></label>
            </div>
            <div className="md-actions"><button className="md-btn" type="submit">إنشاء الامتحان</button></div>
          </form>
          {error && <div className="md-error">{error}</div>}
          {notice && <div className="md-alert">{notice}</div>}
          <div className="md-tablewrap">
            <table className="md-table">
              <thead><tr><th>الامتحان</th><th>الصف</th><th>المدة</th><th>الدرجة</th><th>الحالة</th><th>إجراء</th></tr></thead>
              <tbody>{exams.map(exam=><tr key={exam.id}>
                <td><b>{exam.title}</b><br/><small>{exam.subject}</small></td>
                <td>{exam.grade}</td><td>{exam.duration_minutes} دقيقة</td><td>{exam.total_marks}</td>
                <td><span className={exam.is_published?'md-status live':'md-status'}>{exam.is_published?'منشور':'مسودة'}</span></td>
                <td><button className="md-small" onClick={()=>setSelectedExam(exam.id)}>إضافة أسئلة</button> <button className="md-small" onClick={()=>publishExam(exam)}>{exam.is_published?'إخفاء':'نشر'}</button></td>
              </tr>)}</tbody>
            </table>
            {!exams.length && <p style={{textAlign:'center',padding:20}}>لا توجد امتحانات حتى الآن.</p>}
          </div>
          {selectedExam && (
  <form className="md-form md-question-form" onSubmit={addExamQuestion}>
    <div className="md-question-form-head">
      <div>
        <span className="md-question-eyebrow">QUESTION BUILDER</span>
        <h3>إضافة سؤال للامتحان المحدد</h3>
        <p>اكتب السؤال والاختيارات، ثم حدد الإجابة الصحيحة ودرجته.</p>
      </div>
      <span className="md-question-type">اختيار من متعدد</span>
    </div>

    <div className="md-question-fields">
      <label className="md-question-field md-question-wide">
        <span>نص السؤال</span>
        <textarea
          required
          rows={4}
          placeholder="اكتب نص السؤال هنا..."
          value={questionForm.question_text}
          onChange={e => setQuestionForm({...questionForm, question_text:e.target.value})}
        />
      </label>

      <div className="md-question-field md-question-wide">
  <span>{'\u0627\u0644\u0627\u062e\u062a\u064a\u0627\u0631\u0627\u062a'}</span>
  <small>{'\u0627\u0643\u062a\u0628 \u0643\u0644 \u0627\u062e\u062a\u064a\u0627\u0631 \u0641\u064a \u062e\u0627\u0646\u0629 \u0645\u0633\u062a\u0642\u0644\u0629.'}</small>
  <div className="md-question-options">
    {questionForm.options.map((option, index) => (
      <label className="md-question-field" key={index}>
        <span>{'\u0627\u0644\u062e\u064a\u0627\u0631'} {index + 1}</span>
        <input
          required={index < 2}
          placeholder={'\u0627\u0643\u062a\u0628 \u0627\u0644\u062e\u064a\u0627\u0631 \u0647\u0646\u0627'}
          value={option}
          onChange={e => setQuestionForm({
            ...questionForm,
            options: questionForm.options.map((item, i) => i === index ? e.target.value : item)
          })}
        />
      </label>
    ))}
  </div>
</div>

      <label className="md-question-field">
  <span>{'\u0627\u0644\u0625\u062c\u0627\u0628\u0629 \u0627\u0644\u0635\u062d\u064a\u062d\u0629'}</span>
  <select
    required
    value={questionForm.correct_answer}
    onChange={e => setQuestionForm({...questionForm, correct_answer:e.target.value})}
  >
    <option value="">{'\u0627\u062e\u062a\u0631 \u0627\u0644\u0625\u062c\u0627\u0628\u0629 \u0627\u0644\u0635\u062d\u064a\u062d\u0629'}</option>
    {questionForm.options.filter(option => option.trim()).map((option, index) => (
      <option key={index} value={option.trim()}>{option}</option>
    ))}
  </select>
</label>

      <label className="md-question-field">
        <span>درجة السؤال</span>
        <input
          type="number"
          min="1"
          required
          value={questionForm.marks}
          onChange={e => setQuestionForm({...questionForm, marks:e.target.value})}
        />
      </label>
    </div>

    <div className="md-actions md-question-actions">
      <button className="md-btn md-question-save" type="submit">
        حفظ السؤال
      </button>
    </div>
  </form>
)}
          <p>عدد الأسئلة المحفوظة: {questions.length} — عدد محاولات الطلاب: {attempts.length}</p>
        </section>

        <section className="md-panel" id="results" data-admin-page="results" style={{marginTop:20}}>
          <div className="md-heading">
            <div><h2>نتائج ودرجات الطلاب</h2><p>متابعة محاولات الامتحانات والدرجات المسجلة.</p></div>
          </div>
          <div className="md-stats">
            <div className="md-stat"><div><small>إجمالي المحاولات</small><b>{attempts.length}</b></div></div>
            <div className="md-stat"><div><small>متوسط الدرجات</small><b>{attempts.length ? (attempts.reduce((n,a)=>n+Number(a.score||0),0)/attempts.length).toFixed(1) : 0}</b></div></div>
          </div>
          <div className="md-tablewrap">
            <table className="md-table">
              <thead><tr><th>الطالب</th><th>الامتحان</th><th>الدرجة</th><th>النسبة</th><th>تاريخ التسليم</th></tr></thead>
              <tbody>
                {attempts.map(a=>{
                  const student=users.find(u=>u.id===a.student_id);
                  const exam=exams.find(x=>x.id===a.exam_id);
                  const total=Number(exam?.total_marks||0);
                  const score=Number(a.score||0);
                  return <tr key={a.id}>
                    <td>{student?.full_name||'طالب غير معروف'}</td>
                    <td>{exam?.title||'امتحان غير معروف'}</td>
                    <td>{score} / {total||'—'}</td>
                    <td>{total>0?((score/total)*100).toFixed(1)+'%':'—'}</td>
                    <td>{a.submitted_at?new Date(a.submitted_at).toLocaleString('ar-EG'):'—'}</td>
                  </tr>;
                })}
              </tbody>
            </table>
            {!attempts.length && <p style={{textAlign:'center',padding:20}}>لا توجد نتائج مسجلة حتى الآن.</p>}
          </div>
        </section>

        <section className="md-panel" id="students" data-admin-page="students" style={{marginTop:20}}>
          <div className="md-heading">
            <div>
              <h2><Users size={19} style={{verticalAlign:'middle',marginLeft:7}} /> إدارة المستخدمين</h2>
              <p>عرض حسابات الطلاب والمدرسين المسجلة في المنصة.</p>
            </div>
          </div>

          <div className="md-form" style={{marginBottom:16}}>
            <h3>{'\u0625\u0636\u0627\u0641\u0629 \u0637\u0627\u0644\u0628 \u062c\u062f\u064a\u062f'}</h3>

            {studentError && <div className="md-error">{studentError}</div>}
            {studentNotice && <div className="md-alert">{studentNotice}</div>}

            <form onSubmit={createStudent}>
              <div className="md-fields">
                <label>
                  {'\u0627\u0644\u0627\u0633\u0645 \u0627\u0644\u0643\u0627\u0645\u0644'}
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={studentForm.full_name}
                    onChange={e => setStudentForm({ ...studentForm, full_name: e.target.value })}
                  />
                </label>

                <label>
                  {'\u0628\u0631\u064a\u062f \u0627\u0644\u0637\u0627\u0644\u0628 \u0627\u0644\u0625\u0644\u0643\u062a\u0631\u0648\u0646\u064a'}
                  <input
                    type="email"
                    required
                    maxLength={254}
                    autoComplete="off"
                    value={studentForm.email}
                    onChange={e => setStudentForm({ ...studentForm, email: e.target.value })}
                  />
                </label>

                <label>
                  {'\u0627\u0644\u0635\u0641 \u0627\u0644\u062f\u0631\u0627\u0633\u064a'}
                  <select
                    required
                    value={studentForm.grade}
                    onChange={e => setStudentForm({ ...studentForm, grade: e.target.value })}
                  >
                    <option value={'\u0627\u0644\u0635\u0641 \u0627\u0644\u0623\u0648\u0644 \u0627\u0644\u062b\u0627\u0646\u0648\u064a'}>{'\u0627\u0644\u0635\u0641 \u0627\u0644\u0623\u0648\u0644 \u0627\u0644\u062b\u0627\u0646\u0648\u064a'}</option>
                    <option value={'\u0627\u0644\u0635\u0641 \u0627\u0644\u062b\u0627\u0646\u064a \u0627\u0644\u062b\u0627\u0646\u0648\u064a'}>{'\u0627\u0644\u0635\u0641 \u0627\u0644\u062b\u0627\u0646\u064a \u0627\u0644\u062b\u0627\u0646\u0648\u064a'}</option>
                    <option value={'\u0627\u0644\u0635\u0641 \u0627\u0644\u062b\u0627\u0644\u062b \u0627\u0644\u062b\u0627\u0646\u0648\u064a'}>{'\u0627\u0644\u0635\u0641 \u0627\u0644\u062b\u0627\u0644\u062b \u0627\u0644\u062b\u0627\u0646\u0648\u064a'}</option>
                  </select>
                </label>
              </div>

              <p className="md-muted">
                {'\u0633\u062a\u064f\u0631\u0633\u0644 \u062f\u0639\u0648\u0629 \u062a\u0641\u0639\u064a\u0644 \u0627\u0644\u062d\u0633\u0627\u0628 \u0625\u0644\u0649 \u0628\u0631\u064a\u062f \u0627\u0644\u0637\u0627\u0644\u0628 \u0646\u0641\u0633\u0647\u060c \u0648\u0644\u064a\u0633 \u0628\u0631\u064a\u062f \u0648\u0644\u064a \u0627\u0644\u0623\u0645\u0631.'}
              </p>

              <div className="md-actions" style={{marginTop:14}}>
                <button type="submit" className="md-btn" disabled={studentBusy}>
                  {studentBusy
                    ? '\u062c\u0627\u0631\u064d \u0627\u0644\u0625\u0631\u0633\u0627\u0644...'
                    : '\u0625\u0631\u0633\u0627\u0644 \u062f\u0639\u0648\u0629 \u0627\u0644\u0637\u0627\u0644\u0628'}
                </button>
              </div>
            </form>
          </div>
          <div style={{display:'flex',gap:10,flexWrap:'wrap',marginBottom:16}}>
            <div style={{position:'relative',flex:'1 1 220px'}}>
              <Search size={17} style={{position:'absolute',right:12,top:12,color:'#8798ae'}} />
              <input
                aria-label="البحث عن مستخدم"
                placeholder="ابحث بالاسم أو الصف..."
                value={userSearch}
                onChange={e => setUserSearch(e.target.value)}
                style={{width:'100%',padding:'11px 38px 11px 12px',border:'1px solid #dce6f2',borderRadius:9,fontFamily:'inherit'}}
              />
            </div>
            <select
              value={userFilter}
              onChange={e => setUserFilter(e.target.value)}
              style={{padding:'10px 14px',border:'1px solid #dce6f2',borderRadius:9,fontFamily:'inherit'}}
            >
              <option value="all">كل الحسابات</option>
              <option value="student">الطلاب</option>
              <option value="teacher">المدرسون</option>
              <option value="admin">المديرون</option>
            </select>
          </div>

          {(() => {
            const filteredUsers = users
              .filter(user => userFilter === 'all' || user.role === userFilter)
              .filter(user => `${user.full_name || ''} ${user.grade || ''}`.toLowerCase().includes(userSearch.toLowerCase()));

            return (
              <>
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,flexWrap:'wrap',marginBottom:12}}>
                  <small style={{color:'var(--muted)'}}>
                    عدد النتائج: <b style={{color:'var(--primary)'}}>{filteredUsers.length}</b> من إجمالي {users.length} حساب
                  </small>
                  <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
                    <button
                      type="button"
                      className="md-small"
                      disabled={filteredUsers.length === 0}
                      onClick={async () => {
                        const rows = filteredUsers.map(user => ({
                          'الاسم': user.full_name || 'بدون اسم',
                          'نوع الحساب': user.role === 'student' ? 'طالب' : user.role === 'teacher' ? 'مدرس' : user.role === 'admin' ? 'مدير' : user.role || 'غير محدد',
                          'الصف الدراسي': user.grade || '—',
                          'المعرّف': user.id || ''
                        }));
                        const XLSX = await import('xlsx');
                        const worksheet = XLSX.utils.json_to_sheet(rows);
                        const workbook = XLSX.utils.book_new();
                        XLSX.utils.book_append_sheet(workbook, worksheet, 'المستخدمون');
                        XLSX.writeFile(workbook, 'VOXM-users-' + new Date().toISOString().slice(0,10) + '.xlsx');
                      }}
                    >
                      تصدير Excel ({filteredUsers.length})
                    </button>
                    {(userSearch || userFilter !== 'all') && (
                      <button type="button" className="md-small" onClick={() => {setUserSearch('');setUserFilter('all');}}>
                        مسح البحث والفلترة
                      </button>
                    )}
                  </div>
                </div>

          <div className="md-tablewrap">
            <table className="md-table">
              <thead>
                <tr><th>الاسم</th><th>نوع الحساب</th><th>الصف الدراسي</th><th>المعرّف</th><th>{'\u0627\u0644\u0625\u062c\u0631\u0627\u0621'}</th></tr>
              </thead>
              <tbody>
                {filteredUsers.map(user => (
                    <tr key={user.id}>
                      <td><b>{user.full_name || 'بدون اسم'}</b></td>
                      <td>
                        <span className="md-status live">
                          {user.role === 'student' ? 'طالب' : user.role === 'teacher' ? 'مدرس' : user.role === 'admin' ? 'مدير' : user.role || 'غير محدد'}
                        </span>
                      </td>
                      <td>{user.grade || '—'}</td>
                      <td><small>{user.id}</small></td><td>
  {user.role === 'student' ? (
    <button
      type="button"
      className="md-small danger"
      disabled={studentBusy}
      onClick={() => deleteStudent(user)}
    >
      {'\u062D\u0630\u0641'}
    </button>
  ) : (
    <span className="md-muted">{'\u2014'}</span>
  )}
</td>
                    </tr>
                  ))}
              </tbody>
            </table>
            {users.length === 0
              ? <p style={{textAlign:'center',padding:20,color:'#8797ac'}}>لا توجد حسابات لعرضها أو تعذر تحميلها.</p>
              : filteredUsers.length === 0
                ? <p style={{textAlign:'center',padding:20,color:'var(--muted)'}}>لا توجد نتائج مطابقة للبحث أو الفلتر المحدد.</p>
                : null}
          </div>
              </>
            );
          })()}
        </section>

        <section className="md-panel" id="teachers" data-admin-page="teachers" style={{marginTop:20}}>
          <div className="md-heading">
            <div>
              <h2><GraduationCap size={19} style={{verticalAlign:'middle',marginLeft:7}} /> إدارة المدرسين</h2>
              <p>قائمة المدرسين المسجلين في المنصة.</p>
            </div>
            <span className="md-status live">{users.filter(u => u.role === 'teacher').length} مدرس</span>
          </div>
          <div className="md-tablewrap">
            <table className="md-table">
              <thead><tr><th>اسم المدرس</th><th>الصف</th><th>معرّف الحساب</th></tr></thead>
              <tbody>
                {users.filter(u => u.role === 'teacher').map(teacher => (
                  <tr key={teacher.id}>
                    <td><b>{teacher.full_name || 'بدون اسم'}</b></td>
                    <td>{teacher.grade || '—'}</td>
                    <td><small>{teacher.id}</small></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {users.filter(u => u.role === 'teacher').length === 0 &&
              <p style={{textAlign:'center',padding:20,color:'#8797ac'}}>لا يوجد مدرسون مسجلون حاليًا.</p>}
          </div>
        </section>

        <section className="md-panel" id="payments" data-admin-page="payments" style={{marginTop:20}}>
          <div className="md-heading">
            <div>
              <h2><Wallet size={19} style={{verticalAlign:'middle',marginLeft:7}} /> متابعة المدفوعات</h2>
              <p>سجلات عمليات الدفع الموجودة في قاعدة البيانات.</p>
            </div>
            <span className="md-status live">{payments.length} عملية</span>
          </div>
          <PaymentsTable
            payments={payments}
            users={users}
            courses={courses}
            variant="admin"
            currencyLabel="جنيه"
            emptyMessage="لا توجد سجلات مدفوعات لعرضها حاليًا."
          />
        </section>


        <section className="md-panel" data-admin-page="analytics" style={{marginTop:20}}>
          <div className="md-heading">
            <div><h2>📊 التحليلات والتقارير</h2><p>متابعة أداء المنصة والطلاب والامتحانات.</p></div>
            <span className="md-status live">بيانات متاحة حاليًا</span>
          </div>
          <div className="md-stats">
            <div className="md-stat"><i><Users /></i><div><small>إجمالي الطلاب</small><b>{users.filter(u => u.role === 'student').length}</b></div></div>
            <div className="md-stat"><i><BookOpen /></i><div><small>إجمالي الكورسات</small><b>{courses.length}</b></div></div>
            <div className="md-stat"><i><ClipboardList /></i><div><small>إجمالي الامتحانات</small><b>{exams.length}</b></div></div>
          </div>
          <div className="md-form">
            <h3>تقارير مقترحة</h3>
            <p>أداء الطلاب، نسب النجاح والرسوب، مقارنة الصفوف، الكورسات الأكثر مشاهدة، نشاط المدرسين، والطلاب غير النشطين.</p>
            <p className="md-muted">سيتم تفعيل التقارير التفصيلية بعد تحديد حقول النتائج وسجلات المشاهدة في قاعدة البيانات.</p>
          </div>
        </section>

        <section className="md-panel" data-admin-page="notifications" style={{marginTop:20}}>
          <div className="md-heading"><div><h2>🔔 مركز الإشعارات</h2><p>إدارة الرسائل والتنبيهات الموجهة للطلاب.</p></div></div>
          <div className="md-form">
            <h3>أنواع الإشعارات</h3>
            <p>إعلان لجميع الطلاب، إشعار لصف دراسي، رسالة لطالب محدد، تنبيه بامتحان جديد، إعلان نتيجة، أو نشر كورس جديد.</p>
          </div>
          <div className="md-form">
            <h3>سجل الإشعارات</h3>
            <p>سيظهر هنا نص الإشعار، المستلمون، تاريخ الإرسال، وحالة التسليم بعد ربط خدمة الإشعارات.</p>
          </div>
        </section>

        <section className="md-panel" data-admin-page="content" style={{marginTop:20}}>
          <div className="md-heading">
            <div>
              <h2>إدارة محتوى الكورسات</h2>
              <p>أنشئ وحدات الكورس ودروسه، وأضف رابط فيديو لكل درس.</p>
            </div>
          </div>

          {error && <div className="md-error">{error}</div>}
          {notice && <div className="md-alert">{notice}</div>}

          <div className="md-form">
            <h3>اختيار الكورس</h3>
            <div className="md-fields">
              <label>
                الكورس
                <select
                  value={contentCourseId}
                  onChange={e => {
                    setContentCourseId(e.target.value);
                    setContentSections([]);
                    setContentLessons([]);
                    setSelectedContentSectionId('');
                    setError('');
                    setNotice('');
                  }}
                >
                  <option value="">اختر كورسًا لإدارة محتواه</option>
                  {courses.map(course => (
                    <option key={course.id} value={course.id}>
                      {course.title} — {course.grade}
                    </option>
                  ))}
                </select>
              </label>
              <div className="md-actions" style={{alignItems:'end'}}>
                <button
                  type="button"
                  className="md-btn"
                  disabled={!contentCourseId || contentBusy}
                  onClick={() => loadCourseSections()}
                >
                  {contentBusy ? 'جارٍ التحميل...' : 'عرض الوحدات'}
                </button>
              </div>
            </div>
            {courses.length === 0 && <p>لا توجد كورسات. أضف كورسًا أولًا.</p>}
          </div>

          {contentCourseId && (
            <>
              <form className="md-form" onSubmit={addCourseSection}>
                <h3>إضافة وحدة جديدة</h3>
                <div className="md-fields">
                  <label>
                    اسم الوحدة
                    <input
                      required
                      maxLength={160}
                      value={sectionForm.title}
                      onChange={e => setSectionForm(current => ({
                        ...current, title: e.target.value
                      }))}
                      placeholder="مثال: الوحدة الأولى — الجبر"
                    />
                  </label>
                  <label>
                    وصف الوحدة
                    <textarea
                      value={sectionForm.description}
                      onChange={e => setSectionForm(current => ({
                        ...current, description: e.target.value
                      }))}
                      placeholder="نبذة مختصرة عن الوحدة"
                    />
                  </label>
                </div>
                <div className="md-actions">
                  <button className="md-btn" type="submit" disabled={contentBusy}>
                    حفظ الوحدة
                  </button>
                </div>
              </form>

              <div className="md-form">
                <div className="md-heading">
                  <div>
                    <h3>وحدات الكورس</h3>
                    <p>الوحدات غير المنشورة لا تظهر للطلاب.</p>
                  </div>
                  <span className="md-status">{contentSections.length} وحدة</span>
                </div>

                {contentSections.length === 0 ? (
                  <p style={{color:'var(--muted)',textAlign:'center',padding:16}}>
                    اضغط «عرض الوحدات» أو أضف أول وحدة لهذا الكورس.
                  </p>
                ) : contentSections.map((section, index) => (
                  <article
                    key={section.id}
                    style={{
                      border:'1px solid var(--border)',
                      borderRadius:12,
                      padding:14,
                      marginTop:12,
                      background:'var(--surface)'
                    }}
                  >
                    <div style={{
                      display:'flex',alignItems:'center',justifyContent:'space-between',
                      gap:10,flexWrap:'wrap'
                    }}>
                      <div>
                        <b>{index + 1}. {section.title}</b>
                        <p style={{margin:'5px 0',fontSize:12,color:'var(--muted)'}}>
                          {section.description || 'بدون وصف'}
                        </p>
                        <span className={section.is_published ? 'md-status live' : 'md-status'}>
                          {section.is_published ? 'منشورة' : 'مسودة'}
                        </span>
                      </div>
                      <div className="md-actions">
                        <button
                          type="button"
                          className="md-small"
                          disabled={contentBusy}
                          onClick={() => openContentSection(section.id)}
                        >
                          إدارة الدروس
                        </button>
                        <button
                          type="button"
                          className="md-small"
                          onClick={() => toggleSectionPublish(section)}
                        >
                          {section.is_published ? 'إخفاء الوحدة' : 'نشر الوحدة'}
                        </button>
                        <button
                          type="button"
                          className="md-small danger"
                          onClick={() => deleteCourseSection(section)}
                        >
                          حذف
                        </button>
                      </div>
                    </div>

                    {selectedContentSectionId === section.id && (
                      <div style={{
                        marginTop:16,paddingTop:14,borderTop:'1px solid var(--border)'
                      }}>
                        <h3>دروس: {section.title}</h3>

                        <form onSubmit={addCourseLesson}>
                          <div className="md-fields">
                            <label>
                              اسم الدرس
                              <input
                                required
                                maxLength={160}
                                value={lessonForm.title}
                                onChange={e => setLessonForm(current => ({
                                  ...current, title: e.target.value
                                }))}
                                placeholder="مثال: مقدمة في الجبر"
                              />
                            </label>
                            <label>
                              رابط الفيديو
                              <input
                                type="url"
                                value={lessonForm.video_url}
                                onChange={e => setLessonForm(current => ({
                                  ...current, video_url: e.target.value
                                }))}
                                placeholder="https://..."
                              />
                            </label>
                            <label>
                              مدة الفيديو بالدقائق
                              <input
                                type="number"
                                min="0"
                                step="1"
                                value={lessonForm.duration_minutes}
                                onChange={e => setLessonForm(current => ({
                                  ...current, duration_minutes: e.target.value
                                }))}
                                placeholder="مثال: 25"
                              />
                            </label>
                            <label>
                              وصف الدرس
                              <textarea
                                value={lessonForm.description}
                                onChange={e => setLessonForm(current => ({
                                  ...current, description: e.target.value
                                }))}
                                placeholder="ماذا سيتعلم الطالب في هذا الدرس؟"
                              />
                            </label>
                          </div>
                          <div className="md-actions">
                            <button className="md-btn" type="submit" disabled={contentBusy}>
                              إضافة الدرس
                            </button>
                          </div>
                        </form>

                        <div style={{marginTop:16}}>
                          <b>الدروس المسجلة ({contentLessons.length})</b>
                          {contentLessons.length === 0 ? (
                            <p style={{color:'var(--muted)'}}>لم تتم إضافة دروس لهذه الوحدة بعد.</p>
                          ) : contentLessons.map((lesson, lessonIndex) => (
                            <div
                              key={lesson.id}
                              style={{
                                display:'flex',justifyContent:'space-between',
                                alignItems:'center',gap:10,flexWrap:'wrap',
                                padding:'12px 0',borderBottom:'1px solid var(--border)'
                              }}
                            >
                              <div>
                                <b>{lessonIndex + 1}. {lesson.title}</b>
                                <small style={{display:'block',color:'var(--muted)',marginTop:4}}>
                                  {lesson.duration_seconds
                                    ? `${Math.ceil(lesson.duration_seconds / 60)} دقيقة`
                                    : 'المدة غير محددة'}
                                  {lesson.video_url ? ' • يوجد رابط فيديو' : ' • لم يضف فيديو'}
                                </small>
                                <span className={lesson.is_published ? 'md-status live' : 'md-status'}>
                                  {lesson.is_published ? 'منشور' : 'مسودة'}
                                </span>
                              </div>
                              <div className="md-actions">
                                <button
                                  type="button"
                                  className="md-small"
                                  onClick={() => toggleLessonPublish(lesson)}
                                >
                                  {lesson.is_published ? 'إخفاء' : 'نشر'}
                                </button>
                                <button
                                  type="button"
                                  className="md-small danger"
                                  onClick={() => deleteCourseLesson(lesson)}
                                >
                                  حذف
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </>
          )}
        </section>

        <section className="md-panel" data-admin-page="security" style={{marginTop:20}}>
          <div className="md-heading"><div><h2>🔐 الصلاحيات والأمان</h2><p>تنظيم حسابات الإدارة ومتابعة العمليات الحساسة.</p></div></div>
          <div className="md-form">
            <h3>إدارة الأدوار</h3>
            <p>مدير كامل الصلاحيات، مشرف، مسؤول محتوى، مسؤول امتحانات، ومستخدم بصلاحية المشاهدة فقط.</p>
          </div>
          <div className="md-form">
            <h3>سجل الأمان</h3>
            <p>تسجيل محاولات الدخول، وتغييرات البيانات، والحذف والتعديل، مع تحديد الحساب الذي نفّذ العملية.</p>
            <p>هذه السجلات تحتاج إلى إعداد جداول وسياسات أمان مخصصة قبل تفعيلها.</p>
          </div>
        </section>

        <section className="md-panel" data-admin-page="support" style={{marginTop:20}}>
          <div className="md-heading"><div><h2>💬 الدعم الفني وخدمة الطلاب</h2><p>استقبال استفسارات الطلاب ومتابعة حل المشكلات.</p></div></div>
          <div className="md-stats">
            <div className="md-stat"><i>📩</i><div><small>الرسائل الجديدة</small><b>—</b></div></div>
            <div className="md-stat"><i>🛠️</i><div><small>طلبات قيد المتابعة</small><b>—</b></div></div>
            <div className="md-stat"><i>✅</i><div><small>الطلبات المغلقة</small><b>—</b></div></div>
          </div>
          <div className="md-form">
            <h3>إدارة طلبات الدعم</h3>
            <p>رسائل الطلاب، الشكاوى، الاقتراحات، الردود، حالة كل طلب، وسجل المحادثة.</p>
            <p>العلامة (—) تعني أن البيانات لم تُربط بعد، وليست رقمًا فعليًا.</p>
          </div>
        </section>

        <section className="md-panel" data-admin-page="gamification" style={{marginTop:20}}>
          <div className="md-heading"><div><h2>🏆 التحفيز والمكافآت</h2><p>تشجيع الطلاب على التعلم والمشاركة.</p></div></div>
          <div className="md-form">
            <h3>نظام النقاط والمستويات</h3>
            <p>نقاط على الإنجاز، لوحة ترتيب الطلاب، شارات التميز، شهادات التقدير، ومكافآت للمتميزين.</p>
          </div>
          <div className="md-form">
            <h3>التحديات والمسابقات</h3>
            <p>تحديات أسبوعية، أفضل طالب في كل مادة، وسجل إنجازات الطالب.</p>
            <p>سيتم ربط النقاط والترتيب بسجلات الامتحانات والأنشطة بعد اعتماد قواعد احتساب النقاط.</p>
          </div>
        </section>

        <section className="md-panel" data-admin-page="ai-tools" style={{marginTop:20}}>
          <div className="md-heading"><div><h2>🤖 أدوات الذكاء الاصطناعي</h2><p>أدوات مساعدة لتحليل المحتوى والأداء التعليمي.</p></div></div>
          <div className="md-form">
            <h3>تحليل المستوى الدراسي</h3>
            <p>اكتشاف الموضوعات التي تحتاج إلى مراجعة، واقتراح تدريبات مناسبة بناءً على نتائج الطالب.</p>
          </div>
          <div className="md-form">
            <h3>تحليل الامتحانات</h3>
            <p>استخراج الأسئلة الأكثر صعوبة، ورصد الأخطاء المتكررة، وإعداد تقارير مساعدة للمدرس.</p>
            <p>لن يتم إصدار تقييمات آلية للطلاب قبل ربط البيانات ومراجعة دقة التحليل.</p>
          </div>
        </section>

        <section className="md-panel" data-admin-page="system" style={{marginTop:20}}>
          <div className="md-heading"><div><h2>⚙️ إعدادات ومراقبة النظام</h2><p>إعدادات المنصة ومتابعة حالتها التشغيلية.</p></div></div>
          <div className="md-stats">
            <div className="md-stat"><i>🗄️</i><div><small>حالة قاعدة البيانات</small><b>غير مفحوصة</b></div></div>
            <div className="md-stat"><i>💾</i><div><small>آخر نسخة احتياطية</small><b>—</b></div></div>
            <div className="md-stat"><i>⚡</i><div><small>سرعة الصفحات</small><b>—</b></div></div>
          </div>
          <div className="md-form">
            <h3>إعدادات المنصة</h3>
            <p>اسم المنصة وشعارها، الألوان، التسجيل، اللغة، الصفوف الدراسية، والمواد.</p>
          </div>
          <div className="md-form">
            <h3>مركز المراقبة</h3>
            <p>حالة قاعدة البيانات، مساحة التخزين، أخطاء التطبيق، سجل الأعطال، والنسخ الاحتياطية.</p>
            <p>لن نعرض حالة تشغيل أو نسخة احتياطية إلا بعد ربط مصدر حقيقي لهذه المعلومات.</p>
          </div>
        </section>

        <footer className="md-footer">VOXM © 2026 — لوحة الإدارة<div className="developer-credit">Developed by <strong>Keroles Ayman</strong></div></footer>
      </main>
    </div>
  );
}
