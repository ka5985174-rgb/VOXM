import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  House, BookOpen, Users, ClipboardList, ChartNoAxesCombined,
  UserRound, Mail, GraduationCap, LogOut
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

const tabs = [
  { id: 'home', label: 'الرئيسية', icon: House },
  { id: 'courses', label: 'كورساتي', icon: BookOpen },
  { id: 'students', label: 'الطلاب', icon: Users },
  { id: 'exams', label: 'الامتحانات', icon: ClipboardList },
  { id: 'reports', label: 'التقارير', icon: ChartNoAxesCombined },
  { id: 'profile', label: 'حسابي', icon: UserRound }
];

const fieldStyle = {display:'block',width:'100%',boxSizing:'border-box',padding:12,margin:'12px 0',border:'1px solid var(--border)',borderRadius:9,fontFamily:'inherit'};
const actionStyle = {padding:'11px 18px',border:0,borderRadius:9,background:'var(--primary)',color:'var(--on-primary)',cursor:'pointer',fontFamily:'inherit'};

export default function TeacherDashboard() {
  const navigate = useNavigate();
  const [teacher, setTeacher] = useState(null);
  const [activeTab, setActiveTab] = useState('home');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exams, setExams] = useState([]);
  const [selectedExam, setSelectedExam] = useState('');
  const [examTitle, setExamTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [duration, setDuration] = useState(30);
  const [questionText, setQuestionText] = useState('');
  const [optionsText, setOptionsText] = useState('');
  const [correctAnswer, setCorrectAnswer] = useState('');
  const [questionMarks, setQuestionMarks] = useState(1);
  const [examMessage, setExamMessage] = useState('');
  const [examBusy, setExamBusy] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadTeacher() {
      try {
        const { data: userData, error: userError } =
          await supabase.auth.getUser();

        if (userError) throw userError;

        const user = userData.user;

        if (!user) {
          navigate('/login', { replace: true });
          return;
        }

        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('id, full_name, role, grade')
          .eq('id', user.id)
          .single();

        if (profileError) throw profileError;

        if (profile.role === 'admin') {
          navigate('/admin', { replace: true });
          return;
        }

        if (profile.role === 'student') {
          navigate('/student', { replace: true });
          return;
        }

        if (profile.role !== 'teacher') {
          throw new Error('هذا الحساب لا يمتلك صلاحية المدرس.');
        }

        if (!active) return;

        setTeacher({
          id: profile.id,
          name: profile.full_name || 'مدرس مندورا',
          email: user.email,
          grade: profile.grade || 'غير محدد'
        });
      } catch (err) {
        if (active) setError(err.message || 'تعذر تحميل حساب المدرس.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadTeacher();

    return () => {
      active = false;
    };
  }, [navigate]);

  async function logout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setError(error.message);
      return;
    }

    navigate('/login', { replace: true });
  }


  const loadExams = useCallback(async () => {
    if (!teacher?.id) return;

    const { data, error } = await supabase
      .from('exams').select('*').eq('teacher_id', teacher.id)
      .order('created_at', { ascending: false });

    if (error) setExamMessage(error.message);
    else setExams(data || []);
  }, [teacher]);

  async function createExam(e) {
    e.preventDefault();
    setExamBusy(true);
    setExamMessage('');
    const { data, error } = await supabase.from('exams').insert({
      title: examTitle, subject, grade: teacher.grade,
      duration_minutes: Number(duration), teacher_id: teacher.id
    }).select().single();
    if (error) setExamMessage(error.message);
    else {
      setExamTitle('');
      setSubject('');
      setSelectedExam(data.id);
      setExamMessage('تم إنشاء الامتحان بنجاح. يمكنك الآن إضافة الأسئلة.');
      await loadExams();
    }
    setExamBusy(false);
  }

  async function addQuestion(e) {
    e.preventDefault();
    if (!selectedExam) return setExamMessage('اختر امتحانًا أولاً.');
    const options = optionsText.split('\n').map(x => x.trim()).filter(Boolean);
    if (options.length < 2 || !options.includes(correctAnswer.trim()))
      return setExamMessage('اكتب اختيارين على الأقل، وحدد إجابة صحيحة موجودة ضمن الاختيارات.');
    setExamBusy(true);
    setExamMessage('');
    const { data: question, error } = await supabase.from('questions').insert({
      teacher_id: teacher.id, question_text: questionText,
      question_type: 'mcq', options, marks: Number(questionMarks)
    }).select().single();
    if (error) {
      setExamMessage(error.message);
    } else {
      const keyResult = await supabase.from('question_answer_keys').insert({
        question_id: question.id, correct_answer: correctAnswer.trim()
      });
      if (keyResult.error) {
        setExamMessage(keyResult.error.message);
      } else {
        const linkResult = await supabase.from('exam_questions').insert({
          exam_id: selectedExam, question_id: question.id
        });
        if (linkResult.error) setExamMessage(linkResult.error.message);
        else {
          setQuestionText('');
          setOptionsText('');
          setCorrectAnswer('');
          setQuestionMarks(1);
          setExamMessage('تم حفظ السؤال وربطه بالامتحان بنجاح.');
        }
      }
    }
    setExamBusy(false);
  }

  async function publishExam(exam) {
    const { error } = await supabase.from('exams')
      .update({ is_published: !exam.is_published }).eq('id', exam.id);
    if (error) setExamMessage(error.message);
    else {
      setExamMessage('تم تحديث حالة الامتحان.');
      await loadExams();
    }
  }

  useEffect(() => {
    if (teacher && activeTab === 'exams') {
      loadExams();
    }
  }, [teacher, activeTab, loadExams]);

  if (loading) {
    return <div style={{ padding: 60, textAlign: 'center' }}>جارٍ تحميل لوحة المدرس...</div>;
  }

  if (error) {
    return (
      <main dir="rtl" style={{ padding: 35, textAlign: 'center' }}>
        <h2>تعذر فتح لوحة المدرس</h2>
        <p style={{ color: 'var(--danger)' }}>{error}</p>
        <button onClick={() => navigate('/login')}>تسجيل الدخول</button>
      </main>
    );
  }

  const sections = {
    home: {
      title: `أهلاً بك، ${teacher.name}`,
      subtitle: 'مرحباً بك في مساحة عمل المدرسين بمنصة مندورا.',
      cards: [
        [<BookOpen key="BookOpen-0" />, 'إدارة الكورسات', 'إضافة وتنظيم المحتوى التعليمي'],
        [<Users key="Users-0" />, 'متابعة الطلاب', 'متابعة الطلاب المسجلين في كورساتك'],
        [<ClipboardList key="ClipboardList-0" />, 'الامتحانات', 'إعداد الاختبارات ومتابعة النتائج'],
        [<ChartNoAxesCombined key="ChartNoAxesCombined-0" />, 'التقارير', 'متابعة الأداء والتقدم التعليمي']
      ]
    },
    courses: {
      title: 'كورساتي',
      subtitle: 'مساحة إدارة الكورسات والمحاضرات الخاصة بك.',
      cards: [[<BookOpen key="BookOpen-1" />, 'إدارة الكورسات', 'سيتم ربط الكورسات بقاعدة البيانات وصلاحيات المدرسين في المرحلة التالية.']]
    },
    students: {
      title: 'الطلاب',
      subtitle: 'مساحة متابعة الطلاب المرتبطين بكورساتك.',
      cards: [[<Users key="Users-1" />, 'متابعة الطلاب', 'سيتم عرض الطلاب بعد إعداد علاقات الكورسات والاشتراكات.']]
    },
    exams: {
      title: 'الامتحانات والواجبات',
      subtitle: 'مساحة إعداد وتقييم الاختبارات.',
      cards: [[<ClipboardList key="ClipboardList-1" />, 'إدارة الامتحانات', 'سيتم بناء نظام الأسئلة والتصحيح وحفظ الدرجات.']]
    },
    reports: {
      title: 'التقارير والإحصائيات',
      subtitle: 'متابعة نتائج الطلاب وأداء الكورسات.',
      cards: [[<ChartNoAxesCombined key="ChartNoAxesCombined-1" />, 'التقارير', 'سيتم ربط التقارير ببيانات الحضور والنتائج والاشتراكات.']]
    },
    profile: {
      title: 'حسابي الشخصي',
      subtitle: 'بيانات حسابك في منصة MANDORA.',
      cards: [[<Mail key="Mail-0" />, teacher.email, 'البريد الإلكتروني'], [<GraduationCap key="GraduationCap-0" />, teacher.grade, 'الصف المرتبط بالحساب']]
    }
  };

  const section = sections[activeTab];

  return (
    <main className="teacher-app" dir="rtl">
      <style>{`
        .teacher-app {
          min-height:100vh;
          background:var(--background);
          color:var(--text);
          font-family:Cairo,Arial,sans-serif;
        }
        .teacher-header {
          position:fixed;
          inset:0 0 auto;
          width:100%;
          z-index:1000;
          background:rgba(255,255,255,.76);
          backdrop-filter:blur(18px) saturate(160%);
          -webkit-backdrop-filter:blur(18px) saturate(160%);
          border-bottom:1px solid rgba(220,230,245,.7);
          box-shadow:0 5px 25px rgba(15,45,90,.06);
        }
        .teacher-header-inner {
          max-width:1250px;
          min-height:78px;
          margin:auto;
          padding:12px 22px;
          display:flex;
          align-items:center;
          justify-content:space-between;
          gap:18px;
        }
        .teacher-logo {
          display:flex;
          align-items:center;
          gap:9px;
          color:var(--text);
          text-decoration:none;
          font-size:20px;
          font-weight:900;
          direction:ltr;
          flex-shrink:0;
        }
        .teacher-logo-mark {
          width:42px;
          height:42px;
          display:grid;
          place-items:center;
          background:linear-gradient(145deg,#15998D,#075B50);
          color:#fff;
          border-radius:13px;
          font-family:Arial,sans-serif;
          font-size:28px;
          font-weight:900;
          box-shadow:0 6px 16px rgba(7,91,80,.20);
          border:1px solid rgba(255,255,255,.2);
        }
        .teacher-nav {
          display:flex;
          align-items:center;
          justify-content:center;
          gap:4px;
          flex:1;
          min-width:0;
          overflow-x:auto;
        }
        .teacher-nav button {
          flex-shrink:0;
          border:0;
          background:transparent;
          color:var(--muted);
          padding:10px 12px;
          border-radius:9px;
          font-family:inherit;
          font-size:11px;
          font-weight:800;
          cursor:pointer;
          display:flex;
          align-items:center;
          gap:7px;
        }
        .teacher-nav button svg{width:16px;height:16px;flex-shrink:0}
        .teacher-nav button.active {
          color:white;
          background:var(--primary);
          box-shadow:0 5px 13px var(--primary)25;
        }
        .teacher-user {
          display:flex;
          align-items:center;
          gap:10px;
          flex-shrink:0;
        }
        .teacher-user-name {
          font-size:11px;
          font-weight:800;
          max-width:110px;
          overflow:hidden;
          text-overflow:ellipsis;
          white-space:nowrap;
        }
        .teacher-logout {
          border:1px solid var(--border);
          background:rgba(255,255,255,.7);
          color:var(--primary);
          padding:9px 12px;
          border-radius:9px;
          font-family:inherit;
          font-size:10px;
          font-weight:800;
          cursor:pointer;
        }
        .teacher-main {
          max-width:1200px;
          margin:auto;
          padding:125px 22px 55px;
        }
        .teacher-hero {
          padding:32px;
          border-radius:19px;
          background:linear-gradient(110deg,var(--primary-dark),var(--primary));
          color:white;
          min-height:180px;
          display:flex;
          align-items:center;
          justify-content:space-between;
          gap:20px;
        }
        .teacher-hero small {color:var(--on-primary-soft);font-size:10px;letter-spacing:1px}
        .teacher-hero h1 {font-size:25px;margin:11px 0}
        .teacher-hero p {font-size:12px;color:var(--on-primary-soft);line-height:2}
        .teacher-hero-mark {font-size:90px;font-weight:900;color:var(--primary-overlay)}
        .teacher-heading {margin:28px 0 17px}
        .teacher-heading h2 {font-size:21px;margin:0;color:var(--text)}
        .teacher-heading p {font-size:11px;color:var(--muted);margin-top:6px}
        .teacher-grid {
          display:grid;
          grid-template-columns:repeat(auto-fit,minmax(220px,1fr));
          gap:16px;
        }
        .teacher-card {
          background:white;
          padding:22px;
          border:1px solid var(--border);
          border-radius:14px;
          min-height:130px;
        }
        .teacher-card-icon {width:48px;height:48px;display:grid;place-items:center;border-radius:14px;background:var(--soft);color:var(--primary)}.teacher-card-icon svg{width:25px;height:25px;stroke-width:1.8}
        .teacher-card h3 {font-size:15px;margin:11px 0 6px;color:var(--text)}
        .teacher-card p {font-size:11px;color:var(--muted);line-height:1.9}
        .teacher-profile {
          background:white;
          border:1px solid var(--border);
          border-radius:14px;
          padding:24px;
          line-height:2.2;
          font-size:13px;
        }
        .teacher-footer {text-align:center;color:var(--muted);font-size:10px;padding:25px}
        @media(max-width:850px) {
          .teacher-header-inner {flex-wrap:wrap;gap:9px;padding:10px 13px}
          .teacher-logo {font-size:17px}
          .teacher-user-name {display:none}
          .teacher-nav {order:3;flex-basis:100%;justify-content:flex-start;border-top:1px solid var(--border);padding-top:7px}
          .teacher-main {padding:145px 13px 40px}
          .teacher-hero {padding:23px;min-height:150px}
          .teacher-hero h1 {font-size:20px}
          .teacher-hero-mark {font-size:60px}
        }

        .teacher-logo-image {
          display:block;
          width:120px;
          height:50px;
          flex-shrink:0;
          object-fit:contain;
          border-radius:7px;
          background:#fffdf4;
        }
        @media(max-width:850px) {
          .teacher-logo-image {width:108px;height:45px}
        }

      `}</style>

      <header className="teacher-header">
        <div className="teacher-header-inner">
          <div className="teacher-logo">
            <img src="/voxm-horizontal.svg" alt="VOXM" className="teacher-logo-image" />
          </div>

          <nav className="teacher-nav">
            {tabs.map(tab => (
              <button
                key={tab.id}
                className={activeTab === tab.id ? 'active' : ''}
                onClick={() => setActiveTab(tab.id)}
              >
                {<tab.icon size={16} />} {tab.label}
              </button>
            ))}
          </nav>

          <div className="teacher-user">
            <span className="teacher-user-name">{teacher.name}</span>
            <button className="teacher-logout" onClick={logout}><LogOut size={15} /> خروج</button>
          </div>
        </div>
      </header>

      <section className="teacher-main">
        {activeTab === 'home' && (
          <div className="teacher-hero">
            <div>
              <small>MANDORA TEACHER SPACE</small>
              <h1>{section.title}</h1>
              <p>{section.subtitle}</p>
            </div>
            <div className="teacher-hero-mark">M</div>
          </div>
        )}

        {activeTab !== 'home' && (
          <div className="teacher-heading">
            <h2>{section.title}</h2>
            <p>{section.subtitle}</p>
          </div>
        )}

        {activeTab === 'exams' ? (
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(280px,1fr))',gap:20}}>
            <form onSubmit={createExam} className="teacher-card" style={{padding:22}}>
              <h3>إنشاء امتحان جديد</h3>
              <input required placeholder="اسم الامتحان" value={examTitle} onChange={e=>setExamTitle(e.target.value)} style={fieldStyle}/>
              <input placeholder="المادة" value={subject} onChange={e=>setSubject(e.target.value)} style={fieldStyle}/>
              <label>مدة الامتحان بالدقائق</label>
              <input type="number" min="1" value={duration} onChange={e=>setDuration(e.target.value)} style={fieldStyle}/>
              <p>الصف المرتبط: {teacher.grade}</p>
              <button disabled={examBusy} style={actionStyle}>إنشاء الامتحان</button>
            </form>

            <form onSubmit={addQuestion} className="teacher-card" style={{padding:22}}>
              <h3>إضافة سؤال اختيار من متعدد</h3>
              <select required value={selectedExam} onChange={e=>setSelectedExam(e.target.value)} style={fieldStyle}>
                <option value="">اختر الامتحان</option>
                {exams.map(ex=><option key={ex.id} value={ex.id}>{ex.title}</option>)}
              </select>
              <textarea required placeholder="اكتب نص السؤال" value={questionText} onChange={e=>setQuestionText(e.target.value)} style={{...fieldStyle,minHeight:75}}/>
              <textarea required placeholder={"اكتب كل اختيار في سطر منفصل"} value={optionsText} onChange={e=>setOptionsText(e.target.value)} style={{...fieldStyle,minHeight:100}}/>
              <input required placeholder="الإجابة الصحيحة (بنفس نص الاختيار)" value={correctAnswer} onChange={e=>setCorrectAnswer(e.target.value)} style={fieldStyle}/>
              <label>درجة السؤال</label>
              <input type="number" min="1" value={questionMarks} onChange={e=>setQuestionMarks(e.target.value)} style={fieldStyle}/>
              <button disabled={examBusy} style={actionStyle}>حفظ السؤال</button>
            </form>

            <div className="teacher-card" style={{padding:22,gridColumn:'1 / -1'}}>
              <h3>امتحاناتي</h3>
              {exams.length === 0 && <p>لا توجد امتحانات حتى الآن.</p>}
              {exams.map(ex=><div key={ex.id} style={{padding:14,borderBottom:'1px solid var(--border)',display:'flex',justifyContent:'space-between',gap:12,flexWrap:'wrap'}}>
                <div><strong>{ex.title}</strong><p>{ex.subject || 'بدون مادة'} — {ex.grade || 'بدون صف'} — {ex.duration_minutes} دقيقة</p></div>
                <button type="button" onClick={()=>publishExam(ex)} style={actionStyle}>{ex.is_published ? 'إيقاف النشر' : 'نشر الامتحان'}</button>
              </div>)}
            </div>
            {examMessage && <p style={{gridColumn:'1 / -1',padding:12,color:'var(--primary)'}}>{examMessage}</p>}
          </div>
        ) : activeTab === 'profile' ? (
          <div className="teacher-profile">
            <p><strong>الاسم:</strong> {teacher.name}</p>
            <p><strong>البريد الإلكتروني:</strong> {teacher.email}</p>
            <p><strong>الصف المرتبط:</strong> {teacher.grade}</p>
            <p><strong>نوع الحساب:</strong> مدرس</p>
          </div>
        ) : (
          <div className="teacher-grid" style={{marginTop:activeTab === 'home' ? 24 : 0}}>
            {section.cards.map((card, index) => (
              <article className="teacher-card" key={index}>
                <div className="teacher-card-icon">{card[0]}</div>
                <h3>{card[1]}</h3>
                <p>{card[2]}</p>
              </article>
            ))}
          </div>
        )}

        <footer className="teacher-footer">MANDORA © 2026 — جميع الحقوق محفوظة<div className="developer-credit">Developed by <strong>Keroles Ayman</strong></div></footer>
      </section>
    </main>
  );
}
