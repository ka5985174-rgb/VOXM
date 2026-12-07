import React, { useEffect, useState } from 'react';
import PaymentsTable from '../components/PaymentsTable';
import ThemeToggle from '../components/ThemeToggle';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import CourseSearchModal from '../components/CourseSearchModal';
import {
  House, BookOpen, GraduationCap, CreditCard, UserRound,
  CircleHelp, LogOut, ArrowLeft, Headphones,
  Library, ClipboardList, Award, Search, AlertTriangle, ClipboardCheck, X, CheckCircle2
} from 'lucide-react';

const tabs = [
  { id: 'home', label: 'Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠØ©', icon: House },
  { id: 'courses', label: 'ÙƒÙˆØ±Ø³Ø§Øª Ø§Ù„ØµÙ', icon: BookOpen },
  { id: 'myCourses', label: 'ÙƒÙˆØ±Ø³Ø§ØªÙŠ', icon: GraduationCap },
  { id: 'exams', label: 'Ø§Ù„Ø§Ù…ØªØ­Ø§Ù†Ø§Øª', icon: ClipboardList },
  { id: 'results', label: 'Ù†ØªØ§Ø¦Ø¬ÙŠ', icon: Award },
  { id: 'analysis', label: 'تحليل مستواي', icon: Award },
  { id: 'payments', label: 'Ø§Ù„Ù…Ø¯ÙÙˆØ¹Ø§Øª', icon: CreditCard },
  { id: 'profile', label: 'Ø­Ø³Ø§Ø¨ÙŠ Ø§Ù„Ø´Ø®ØµÙŠ', icon: UserRound },
  { id: 'support', label: 'Ø§Ù„Ø¯Ø¹Ù… ÙˆØ§Ù„Ù…Ø³Ø§Ø¹Ø¯Ø©', icon: CircleHelp }
];

export default function StudentDashboard() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('home');
  const [student, setStudent] = useState(null);
  const [courses, setCourses] = useState([]);
  const [payments, setPayments] = useState([]);
  const [myCourses, setMyCourses] = useState([]);
  const [exams, setExams] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [examQuestions, setExamQuestions] = useState([]);
  const [selectedExam, setSelectedExam] = useState(null);
  const [answers, setAnswers] = useState({});
  const [examLoading, setExamLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [examDialog, setExamDialog] = useState(null);
  const [pendingExitAction, setPendingExitAction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [courseSearch, setCourseSearch] = useState('');

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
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
          .select('full_name, role, grade')
          .eq('id', user.id)
          .single();

        if (profileError) throw profileError;

        if (profile.role === 'admin') {
          navigate('/admin', { replace: true });
          return;
        }

        if (profile.role !== 'student') {
          throw new Error('Ù‡Ø°Ø§ Ø§Ù„Ø­Ø³Ø§Ø¨ Ù„ÙŠØ³ Ø­Ø³Ø§Ø¨ Ø·Ø§Ù„Ø¨.');
        }

        if (!profile.grade) {
          throw new Error('Ù„Ù… ÙŠØªÙ… ØªØ­Ø¯ÙŠØ¯ Ø§Ù„ØµÙ Ø§Ù„Ø¯Ø±Ø§Ø³ÙŠ.');
        }

        const { data: courseData, error: courseError } =
          await supabase
            .from('courses')
            .select('id, title, teacher, grade, subject, price, description, icon, image_url')
            .eq('is_published', true)
            .eq('grade', profile.grade)
            .order('created_at', { ascending: false });

        if (courseError) throw courseError;

        const { data: paymentData, error: paymentError } =
          await supabase
            .from('course_payments')
            .select('id, course_id, amount, status, created_at')
            .eq('student_id', user.id)
            .order('created_at', { ascending: false });

        if (paymentError) throw paymentError;

        const [examResponse, attemptResponse] = await Promise.all([
          supabase.from('exams')
            .select('id, title, subject, grade, duration_minutes, total_marks, created_at')
            .eq('is_published', true)
            .eq('grade', profile.grade)
            .order('created_at', { ascending: false }),
          supabase.from('exam_attempts')
            .select('id, exam_id, score, submitted_at')
            .eq('student_id', user.id)
            .order('submitted_at', { ascending: false })
        ]);

        if (examResponse.error) throw examResponse.error;
        if (attemptResponse.error) throw attemptResponse.error;

        if (!active) return;

        const publishedCourses = courseData || [];
        const paymentRows = paymentData || [];
        const paidIds = paymentRows
          .filter(p => p.status === 'paid')
          .map(p => p.course_id);

        setStudent({
          id: user.id,
          email: user.email,
          name: profile.full_name || user.user_metadata?.full_name || 'Ø·Ø§Ù„Ø¨ Ù…Ù†Ø¯ÙˆØ±Ø§',
          grade: profile.grade
        });

        setCourses(publishedCourses);
        setPayments(paymentRows);
        setExams(examResponse.data || []);
        setAttempts(attemptResponse.data || []);
        setMyCourses(
          publishedCourses.filter(c => paidIds.includes(c.id))
        );

      } catch (err) {
        if (active) setError(err.message || 'Ø­Ø¯Ø« Ø®Ø·Ø£ Ø£Ø«Ù†Ø§Ø¡ ØªØ­Ù…ÙŠÙ„ Ù„ÙˆØ­Ø© Ø§Ù„Ø·Ø§Ù„Ø¨.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, [navigate]);

  function requestExamExit(action = () => {}) {
    if (!selectedExam) {
      action();
      return;
    }

    if (submitting) return;

    setPendingExitAction(() => action);
    setExamDialog('exit');
  }

  function confirmExamExit() {
    const action = pendingExitAction;

    setExamDialog(null);
    setPendingExitAction(null);
    setSelectedExam(null);
    setExamQuestions([]);
    setAnswers({});
    setError('');

    if (action) action();
  }

  function cancelExamDialog() {
    setExamDialog(null);
    setPendingExitAction(null);
  }

  function changeTab(tabId) {
    requestExamExit(() => setActiveTab(tabId));
  }

  function requestSubmitExam(e) {
    e.preventDefault();

    if (!selectedExam || submitting) return;

    if (Object.keys(answers).length !== examQuestions.length) {
      setError('Ø£Ø¬Ø¨ Ø¹Ù† Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø£Ø³Ø¦Ù„Ø© Ù‚Ø¨Ù„ ØªØ³Ù„ÙŠÙ… Ø§Ù„Ø§Ù…ØªØ­Ø§Ù†.');
      return;
    }

    setError('');
    setExamDialog('submit');
  }

  async function logout() {
    requestExamExit(async () => {
      const { error } = await supabase.auth.signOut();

      if (error) {
        setError(error.message);
        return;
      }

      navigate('/login', { replace: true });
    });
  }
  async function startExam(exam) {
    if (attempts.some(a => a.exam_id === exam.id)) return;
    setExamLoading(true);
    setError('');
    const { data, error } = await supabase
      .from('exam_questions')
      .select('question_id, position, questions(id, question_text, question_type, options, marks)')
      .eq('exam_id', exam.id)
      .order('position', { ascending: true });

    setExamLoading(false);
    if (error) {
      setError('ØªØ¹Ø°Ø± ØªØ­Ù…ÙŠÙ„ Ø£Ø³Ø¦Ù„Ø© Ø§Ù„Ø§Ù…ØªØ­Ø§Ù†: ' + error.message);
      return;
    }

    const rows = (data || [])
      .filter(row => row.questions)
      .map(row => row.questions);

    if (!rows.length) {
      setError('Ù‡Ø°Ø§ Ø§Ù„Ø§Ù…ØªØ­Ø§Ù† Ù„Ø§ ÙŠØ­ØªÙˆÙŠ Ø¹Ù„Ù‰ Ø£Ø³Ø¦Ù„Ø© Ø­ØªÙ‰ Ø§Ù„Ø¢Ù†.');
      return;
    }

    setExamQuestions(rows);
    setAnswers({});
    setSelectedExam(exam);
  }

  async function submitExam() {
    if (!selectedExam || submitting) return;

    setSubmitting(true);
    setError('');

    const { data, error } = await supabase.rpc('submit_exam', {
      p_exam_id: selectedExam.id,
      p_answers: answers
    });

    setSubmitting(false);

    if (error) {
      setError('ØªØ¹Ø°Ø± ØªØ³Ù„ÙŠÙ… Ø§Ù„Ø§Ù…ØªØ­Ø§Ù†: ' + error.message);
      return;
    }

    setAttempts(current => [{
      id: data.attempt_id,
      exam_id: selectedExam.id,
      score: data.score,
      submitted_at: new Date().toISOString()
    }, ...current]);

    setExamDialog(null);
    setSelectedExam(null);
    setExamQuestions([]);
    setAnswers({});
    setActiveTab('results');
  }

  if (loading) {
    return (
      <div style={{ padding: 60, textAlign: 'center' }}>
        Ø¬Ø§Ø±Ù ØªØ­Ù…ÙŠÙ„ Ù…Ù†ØµØ© Ø§Ù„Ø·Ø§Ù„Ø¨...
      </div>
    );
  }

  if (error) {
    return (
      <div dir="rtl" style={{ padding: 35, textAlign: 'center' }}>
        <h2>ØªØ¹Ø°Ø± ØªØ­Ù…ÙŠÙ„ Ù„ÙˆØ­Ø© Ø§Ù„Ø·Ø§Ù„Ø¨</h2>
        <p style={{ color: 'var(--danger)' }}>{error}</p>
        <button onClick={() => window.location.reload()}>
          Ø¥Ø¹Ø§Ø¯Ø© Ø§Ù„Ù…Ø­Ø§ÙˆÙ„Ø©
        </button>
      </div>
    );
  }

  const normalizedCourseSearch = courseSearch.trim().toLocaleLowerCase('ar');

  function matchesCourse(course) {
    if (!normalizedCourseSearch) return true;

    return [course.title, course.subject, course.teacher, course.grade]
      .filter(Boolean)
      .join(' ')
      .toLocaleLowerCase('ar')
      .includes(normalizedCourseSearch);
  }

  const filteredCourses = courses.filter(matchesCourse);
  const filteredMyCourses = myCourses.filter(matchesCourse);
const analysisRows = attempts
  .map(attempt => {
    const exam = exams.find(e => e.id === attempt.exam_id);
    const total = Number(exam?.total_marks || 0);
    const score = Number(attempt.score || 0);
    if (!exam || !total) return null;

    return {
      id: attempt.id,
      subject: exam.subject || 'غير محدد',
      title: exam.title,
      score,
      total,
      percentage: Math.min(100, Math.max(0, score / total * 100))
    };
  })
  .filter(Boolean);

const totalScore = analysisRows.reduce((sum, row) => sum + row.score, 0);
const totalMarks = analysisRows.reduce((sum, row) => sum + row.total, 0);
const overallAverage = totalMarks ? totalScore / totalMarks * 100 : 0;

const subjectStats = Object.values(
  analysisRows.reduce((groups, row) => {
    if (!groups[row.subject]) {
      groups[row.subject] = { subject: row.subject, score: 0, total: 0, exams: 0 };
    }
    groups[row.subject].score += row.score;
    groups[row.subject].total += row.total;
    groups[row.subject].exams += 1;
    return groups;
  }, {})
).map(item => ({
  ...item,
  percentage: item.total ? item.score / item.total * 100 : 0
})).sort((a, b) => b.percentage - a.percentage);

const strongestSubject = subjectStats[0];
const weakestSubject = subjectStats[subjectStats.length - 1];

  function handleCourseSearch(query) {
    setCourseSearch(query);

    if (!['home', 'courses', 'myCourses'].includes(activeTab)) {
      setActiveTab('courses');
    }
  }

  function CourseCard({ course }) {
    return (
      <article className="sd-course">
        <div className="sd-course-cover">
          {course.image_url
            ? <img src={course.image_url} alt={`ØµÙˆØ±Ø© ÙƒÙˆØ±Ø³ ${course.title}`} />
            : <BookOpen size={48} strokeWidth={1.5} />}
        </div>
        <div className="sd-course-body">
          <small>{course.grade}</small>
          <h3>{course.title}</h3>
          <p>Ø§Ù„Ù…Ø¯Ø±Ø³: {course.teacher}</p>
          <p>Ø§Ù„Ù…Ø§Ø¯Ø©: {course.subject}</p>
          <strong>{course.price} Ø¬Ù†ÙŠÙ‡</strong>
          <Link to={`/course/${course.id}`} className="sd-course-link">
            Ø§Ø¯Ø®Ù„ Ø§Ù„ÙƒÙˆØ±Ø³ <ArrowLeft size={14} />
          </Link>
        </div>
      </article>
    );
  }

  function renderContent() {
    if (activeTab === 'home') {
      return (
        <>
          <section className="sd-welcome">
            <div>
              <small>MANDORA STUDENT EXPERIENCE</small>
              <h1>Ø£Ù‡Ù„Ø§Ù‹ Ø¨ÙƒØŒ {student.name}</h1>
              <p>Ø§Ø¨Ø¯Ø£ Ø±Ø­Ù„ØªÙƒ Ø§Ù„ØªØ¹Ù„ÙŠÙ…ÙŠØ© ÙˆØ§Ø³ØªÙƒØ´Ù Ø§Ù„ÙƒÙˆØ±Ø³Ø§Øª Ø§Ù„Ù…ØªØ§Ø­Ø© Ù„ØµÙÙƒ.</p>
              <button onClick={() => changeTab('courses')}>
                Ø§Ø³ØªÙƒØ´Ù Ø§Ù„ÙƒÙˆØ±Ø³Ø§Øª <ArrowLeft size={15} />
              </button>
            </div>
            <div className="sd-big-mark">M</div>
          </section>

          <div className="sd-stats">
            <div className="sd-stat">
              <span><Library /></span>
              <div><small>ÙƒÙˆØ±Ø³Ø§Øª ØµÙÙƒ Ø§Ù„Ù…Ù†Ø´ÙˆØ±Ø©</small><b>{courses.length}</b></div>
            </div>
            <div className="sd-stat">
              <span><GraduationCap /></span>
              <div><small>ÙƒÙˆØ±Ø³Ø§ØªÙƒ Ø§Ù„Ù…Ø¯ÙÙˆØ¹Ø©</small><b>{myCourses.length}</b></div>
            </div>
            <div className="sd-stat">
              <span><CreditCard /></span>
              <div><small>Ø¹Ù…Ù„ÙŠØ§Øª Ø§Ù„Ø¯ÙØ¹</small><b>{payments.length}</b></div>
            </div>
          </div>

          <SectionTitle
            title="Ø£Ø­Ø¯Ø« ÙƒÙˆØ±Ø³Ø§Øª ØµÙÙƒ"
            subtitle={`Ø§Ù„ÙƒÙˆØ±Ø³Ø§Øª Ø§Ù„Ù…Ø®ØµØµØ© Ù„Ù€ ${student.grade}`}
            action="Ø¹Ø±Ø¶ Ø§Ù„ÙƒÙ„"
            onAction={() => setActiveTab('courses')}
          />

          {filteredCourses.length === 0 ? (
            <EmptyState text={courseSearch ? 'Ù„Ø§ ØªÙˆØ¬Ø¯ ÙƒÙˆØ±Ø³Ø§Øª ØªØ·Ø§Ø¨Ù‚ Ø¨Ø­Ø«Ùƒ.' : `Ù„Ø§ ØªÙˆØ¬Ø¯ ÙƒÙˆØ±Ø³Ø§Øª Ù…Ù†Ø´ÙˆØ±Ø© Ù„Ù„ØµÙ ${student.grade} Ø­Ø§Ù„ÙŠÙ‹Ø§.`} />
          ) : (
            <div className="sd-grid">
              {filteredCourses.slice(0, 3).map(course =>
                <CourseCard key={course.id} course={course} />
              )}
            </div>
          )}
        </>
      );
    }

    if (activeTab === 'courses') {
      return (
        <>
          <SectionTitle
            title="ÙƒÙˆØ±Ø³Ø§Øª Ø§Ù„ØµÙ Ø§Ù„Ø¯Ø±Ø§Ø³ÙŠ"
            subtitle={`Ø¬Ù…ÙŠØ¹ Ø§Ù„ÙƒÙˆØ±Ø³Ø§Øª Ø§Ù„Ù…Ù†Ø´ÙˆØ±Ø© Ù„Ù„ØµÙ ${student.grade}`}
          />
          {filteredCourses.length === 0 ? (
            <EmptyState text={courseSearch ? 'Ù„Ø§ ØªÙˆØ¬Ø¯ ÙƒÙˆØ±Ø³Ø§Øª ØªØ·Ø§Ø¨Ù‚ Ø¨Ø­Ø«Ùƒ.' : 'Ù„Ø§ ØªÙˆØ¬Ø¯ ÙƒÙˆØ±Ø³Ø§Øª Ù…Ù†Ø´ÙˆØ±Ø© Ù…Ø·Ø§Ø¨Ù‚Ø© Ù„ØµÙÙƒ Ø§Ù„Ø¯Ø±Ø§Ø³ÙŠ Ø­Ø§Ù„ÙŠÙ‹Ø§.'} />
          ) : (
            <div className="sd-grid">
              {filteredCourses.map(course =>
                <CourseCard key={course.id} course={course} />
              )}
            </div>
          )}
        </>
      );
    }

    if (activeTab === 'myCourses') {
      return (
        <>
          <SectionTitle
            title="ÙƒÙˆØ±Ø³Ø§ØªÙŠ"
            subtitle="Ø§Ù„ÙƒÙˆØ±Ø³Ø§Øª Ø§Ù„ØªÙŠ ØªÙ… ØªØ£ÙƒÙŠØ¯ Ø¯ÙØ¹Ù‡Ø§ Ù„Ø­Ø³Ø§Ø¨Ùƒ"
          />
          {filteredMyCourses.length === 0 ? (
            <EmptyState text={courseSearch ? 'Ù„Ø§ ØªÙˆØ¬Ø¯ ÙƒÙˆØ±Ø³Ø§Øª Ù…Ø¯ÙÙˆØ¹Ø© ØªØ·Ø§Ø¨Ù‚ Ø¨Ø­Ø«Ùƒ.' : 'Ù„Ù… ÙŠØªÙ… ØªØ³Ø¬ÙŠÙ„ Ø£ÙŠ ÙƒÙˆØ±Ø³Ø§Øª Ù…Ø¯ÙÙˆØ¹Ø© ÙÙŠ Ø­Ø³Ø§Ø¨Ùƒ Ø­ØªÙ‰ Ø§Ù„Ø¢Ù†.'} />
          ) : (
            <div className="sd-grid">
              {filteredMyCourses.map(course =>
                <CourseCard key={course.id} course={course} />
              )}
            </div>
          )}
          <p className="sd-note">
            Ù„Ù† ÙŠØ¸Ù‡Ø± Ø§Ù„ÙƒÙˆØ±Ø³ Ù‡Ù†Ø§ Ø¥Ù„Ø§ Ø¨Ø¹Ø¯ ØªØ£ÙƒÙŠØ¯ Ø¹Ù…Ù„ÙŠØ© Ø§Ù„Ø¯ÙØ¹ Ø¨Ù†Ø¬Ø§Ø­.
          </p>
        </>
      );
    }


    if (activeTab === 'exams') {
      if (selectedExam) {
        return (
          <>
            <SectionTitle
              title={selectedExam.title}
              subtitle={`${selectedExam.subject || ''} â€” ${selectedExam.duration_minutes} Ø¯Ù‚ÙŠÙ‚Ø© â€” Ø§Ù„Ø¯Ø±Ø¬Ø© Ø§Ù„Ù†Ù‡Ø§Ø¦ÙŠØ© ${selectedExam.total_marks}`}
            />
            <form className="sd-panel" onSubmit={requestSubmitExam}>
              {examQuestions.map((q, index) => (
                <div key={q.id} style={{padding:'18px 0',borderBottom:'1px solid var(--border)'}}>
                  <h3 style={{color:'var(--text)',fontSize:15}}>
                    {index + 1}. {q.question_text}
                  </h3>
                  <small style={{color:'var(--muted)'}}>Ø¯Ø±Ø¬Ø© Ø§Ù„Ø³Ø¤Ø§Ù„: {q.marks}</small>
                  {(Array.isArray(q.options) ? q.options : []).map((option, i) => (
                    <label key={i} style={{
                      display:'flex',alignItems:'center',gap:10,
                      padding:12,marginTop:9,border:'1px solid var(--border)',
                      borderRadius:9,cursor:'pointer'
                    }}>
                      <input
                        type="radio"
                        name={q.id}
                        value={option}
                        checked={answers[q.id] === option}
                        onChange={() => setAnswers(current => ({...current,[q.id]:option}))}
                      />
                      {option}
                    </label>
                  ))}
                </div>
              ))}
              <button className="sd-course-link" type="submit" disabled={submitting}>
                {submitting ? 'Ø¬Ø§Ø±Ù ØªØ³Ù„ÙŠÙ… Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø§Øª...' : 'ØªØ³Ù„ÙŠÙ… Ø§Ù„Ø§Ù…ØªØ­Ø§Ù†'}
              </button>
              <button type="button" onClick={() => requestExamExit()}
                style={{marginTop:12,padding:10,border:0,background:'transparent',color:'var(--primary)',cursor:'pointer',fontFamily:'inherit'}}>
                Ø§Ù„Ø¹ÙˆØ¯Ø© Ù„Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ø§Ù…ØªØ­Ø§Ù†Ø§Øª
              </button>
            </form>
          </>
        );
      }

      return (
        <>
          <SectionTitle title="Ø§Ù…ØªØ­Ø§Ù†Ø§Øª ØµÙÙƒ" subtitle="Ø§Ù„Ø§Ù…ØªØ­Ø§Ù†Ø§Øª Ø§Ù„Ù…Ù†Ø´ÙˆØ±Ø© ÙˆØ§Ù„Ù…Ø®ØµØµØ© Ù„ØµÙÙƒ Ø§Ù„Ø¯Ø±Ø§Ø³ÙŠ" />
          {examLoading && <EmptyState text="Ø¬Ø§Ø±Ù ØªØ­Ù…ÙŠÙ„ Ø£Ø³Ø¦Ù„Ø© Ø§Ù„Ø§Ù…ØªØ­Ø§Ù†..." />}
          {!exams.length ? <EmptyState text="Ù„Ø§ ØªÙˆØ¬Ø¯ Ø§Ù…ØªØ­Ø§Ù†Ø§Øª Ù…Ù†Ø´ÙˆØ±Ø© Ù„ØµÙÙƒ Ø­Ø§Ù„ÙŠÙ‹Ø§." /> : (
            <div className="sd-grid">
              {exams.map(exam => {
                const done = attempts.some(a => a.exam_id === exam.id);
                return (
                  <article className="sd-panel" key={exam.id}>
                    <span style={{color:'var(--primary)'}}><ClipboardList size={30}/></span>
                    <h3>{exam.title}</h3>
                    <p>Ø§Ù„Ù…Ø§Ø¯Ø©: {exam.subject}</p>
                    <p>Ø§Ù„Ù…Ø¯Ø©: {exam.duration_minutes} Ø¯Ù‚ÙŠÙ‚Ø©</p>
                    <p>Ø§Ù„Ø¯Ø±Ø¬Ø© Ø§Ù„Ù†Ù‡Ø§Ø¦ÙŠØ©: {exam.total_marks}</p>
                    {done ? (
                      <strong style={{color:'var(--success)'}}>ØªÙ… Ø£Ø¯Ø§Ø¡ Ø§Ù„Ø§Ù…ØªØ­Ø§Ù†</strong>
                    ) : (
                      <button className="sd-course-link" onClick={() => startExam(exam)}>
                        Ø§Ø¨Ø¯Ø£ Ø§Ù„Ø§Ù…ØªØ­Ø§Ù†
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      );
    }

        if (activeTab === 'analysis') {
      return (
        <>
          <SectionTitle
            title="تحليل مستواي الدراسي"
            subtitle="تابع تقدمك واكتشف نقاط قوتك والمواد التي تحتاج إلى مراجعة"
          />

          {!analysisRows.length ? (
            <EmptyState text="سيظهر تحليل مستواك بعد أداء أول امتحان وظهور نتيجته." />
          ) : (
            <>
              <div className="sd-stats">
                <div className="sd-stat">
                  <span><Award /></span>
                  <div><small>متوسط درجاتك</small><b>{overallAverage.toFixed(1)}%</b></div>
                </div>
                <div className="sd-stat">
                  <span><ClipboardList /></span>
                  <div><small>الامتحانات المكتملة</small><b>{analysisRows.length}</b></div>
                </div>
                <div className="sd-stat">
                  <span><GraduationCap /></span>
                  <div><small>المواد التي تم تقييمها</small><b>{subjectStats.length}</b></div>
                </div>
              </div>

              <section className="sd-panel" style={{ marginBottom: 20 }}>
                <h3>مستواك في كل مادة</h3>
                {subjectStats.map(item => (
                  <div key={item.subject} style={{ marginTop: 22 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginBottom: 8 }}>
                      <strong>{item.subject}</strong>
                      <b style={{ color: 'var(--primary)' }}>{item.percentage.toFixed(1)}%</b>
                    </div>
                    <div style={{ height: 11, borderRadius: 20, background: 'var(--background)', overflow: 'hidden' }}>
                      <div style={{
                        height: '100%',
                        width: `${item.percentage}%`,
                        background: 'var(--primary)',
                        borderRadius: 20
                      }} />
                    </div>
                    <small style={{ color: 'var(--muted)' }}>عدد الامتحانات: {item.exams}</small>
                  </div>
                ))}
              </section>

              <section className="sd-panel" style={{ marginBottom: 20 }}>
                <h3>ملخص أدائك</h3>
                {strongestSubject && (
                  <p style={{ lineHeight: 2 }}>
                    <strong>أقوى مادة لديك:</strong> {strongestSubject.subject} ({strongestSubject.percentage.toFixed(1)}%)
                  </p>
                )}
                {weakestSubject && subjectStats.length > 1 && (
                  <p style={{ lineHeight: 2 }}>
                    <strong>المادة التي تحتاج إلى مراجعة:</strong> {weakestSubject.subject} ({weakestSubject.percentage.toFixed(1)}%)
                  </p>
                )}
                <p style={{ color: 'var(--muted)', fontSize: 12, lineHeight: 2 }}>
                  استمر في حل الامتحانات ومراجعة الموضوعات التي تحتاج إلى تحسين.
                </p>
              </section>

              <SectionTitle title="سجل أدائك في الامتحانات" subtitle="تفاصيل درجاتك المسجلة" />
              <div className="sd-panel">
                <div className="sd-table-wrap">
                  <table className="sd-table">
                    <thead>
                      <tr><th>الامتحان</th><th>المادة</th><th>النسبة</th></tr>
                    </thead>
                    <tbody>
                      {analysisRows.map(row => (
                        <tr key={row.id}>
                          <td>{row.title}</td>
                          <td>{row.subject}</td>
                          <td>{row.percentage.toFixed(1)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </>
      );
    }

    if (activeTab === 'results') {
      return (
        <>
          <SectionTitle title="Ù†ØªØ§Ø¦Ø¬ÙŠ" subtitle="Ø¯Ø±Ø¬Ø§Øª Ø§Ù„Ø§Ù…ØªØ­Ø§Ù†Ø§Øª Ø§Ù„ØªÙŠ Ù‚Ù…Øª Ø¨ØªØ³Ù„ÙŠÙ…Ù‡Ø§" />
          {!attempts.length ? <EmptyState text="Ù„Ù… ØªÙ‚Ù… Ø¨ØªØ³Ù„ÙŠÙ… Ø£ÙŠ Ø§Ù…ØªØ­Ø§Ù† Ø­ØªÙ‰ Ø§Ù„Ø¢Ù†." /> : (
            <div className="sd-panel">
              <div className="sd-table-wrap">
                <table className="sd-table">
                  <thead><tr><th>Ø§Ù„Ø§Ù…ØªØ­Ø§Ù†</th><th>Ø§Ù„Ø¯Ø±Ø¬Ø©</th><th>Ø§Ù„Ù†Ø³Ø¨Ø©</th><th>ØªØ§Ø±ÙŠØ® Ø§Ù„ØªØ³Ù„ÙŠÙ…</th></tr></thead>
                  <tbody>
                    {attempts.map(a => {
                      const exam = exams.find(x => x.id === a.exam_id);
                      const total = Number(exam?.total_marks || 0);
                      const score = Number(a.score || 0);
                      return (
                        <tr key={a.id}>
                          <td>{exam?.title || 'Ø§Ù…ØªØ­Ø§Ù† Ø³Ø§Ø¨Ù‚'}</td>
                          <td>{score} / {total || 'â€”'}</td>
                          <td>{total ? `${(score / total * 100).toFixed(1)}%` : 'â€”'}</td>
                          <td>{a.submitted_at ? new Date(a.submitted_at).toLocaleDateString('ar-EG') : 'â€”'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      );
    }

    if (activeTab === 'payments') {
      return (
        <>
          <SectionTitle
            title="Ø§Ù„Ù…Ø¯ÙÙˆØ¹Ø§Øª ÙˆØ§Ù„Ø§Ø´ØªØ±Ø§ÙƒØ§Øª"
            subtitle="Ø³Ø¬Ù„ Ø¹Ù…Ù„ÙŠØ§Øª Ø§Ù„Ø¯ÙØ¹ Ø§Ù„Ù…Ø±ØªØ¨Ø·Ø© Ø¨Ø­Ø³Ø§Ø¨Ùƒ"
          />
          <PaymentsTable
            payments={payments}
            variant="student"
            currencyLabel="Ø¬Ù†ÙŠÙ‡"
            emptyMessage="Ù„Ø§ ØªÙˆØ¬Ø¯ Ø¹Ù…Ù„ÙŠØ§Øª Ø¯ÙØ¹ Ù…Ø³Ø¬Ù„Ø© Ø­ØªÙ‰ Ø§Ù„Ø¢Ù†."
          />
        </>
      );
    }

    if (activeTab === 'profile') {
      return (
        <>
          <SectionTitle
            title="Ø­Ø³Ø§Ø¨ÙŠ Ø§Ù„Ø´Ø®ØµÙŠ"
            subtitle="Ø¨ÙŠØ§Ù†Ø§Øª Ø­Ø³Ø§Ø¨Ùƒ ÙÙŠ Ù…Ù†ØµØ© Ù…Ù†Ø¯ÙˆØ±Ø§"
          />
          <div className="sd-panel sd-profile">
            <div className="sd-avatar"><UserRound size={42} /></div>
            <h2>{student.name}</h2>
            <p>Ø§Ù„Ø¨Ø±ÙŠØ¯ Ø§Ù„Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠ: {student.email}</p>
            <p>Ø§Ù„ØµÙ Ø§Ù„Ø¯Ø±Ø§Ø³ÙŠ: {student.grade}</p>
            <p>Ù†ÙˆØ¹ Ø§Ù„Ø­Ø³Ø§Ø¨: Ø·Ø§Ù„Ø¨</p>
          </div>
        </>
      );
    }

    return (
      <>
        <SectionTitle
          title="Ø§Ù„Ø¯Ø¹Ù… ÙˆØ§Ù„Ù…Ø³Ø§Ø¹Ø¯Ø©"
          subtitle="Ù†Ø­Ù† Ù†Ø¹Ù…Ù„ Ø¹Ù„Ù‰ ØªÙˆÙÙŠØ± ØªØ¬Ø±Ø¨Ø© ØªØ¹Ù„ÙŠÙ…ÙŠØ© Ø£ÙØ¶Ù„"
        />
        <div className="sd-panel sd-support">
          <span><Headphones size={42} /></span>
          <h2>Ù…Ø±ÙƒØ² Ù…Ø³Ø§Ø¹Ø¯Ø© Ù…Ù†Ø¯ÙˆØ±Ø§</h2>
          <p>Ø³ÙŠØªÙ… Ø¥Ø¶Ø§ÙØ© ÙˆØ³Ø§Ø¦Ù„ Ø§Ù„ØªÙˆØ§ØµÙ„ ÙˆØ§Ù„Ø¯Ø¹Ù… Ø§Ù„ÙÙ†ÙŠ Ù‡Ù†Ø§.</p>
        </div>
      </>
    );
  }

  return (
    <div className="sd-app" dir="rtl">
      <style>{`
        .sd-app {
          min-height:100vh;
          background:var(--background);
          color:var(--text);
          font-family:"Almarai",sans-serif;
        }
        .sd-header {
          position:fixed;
          top:0;
          left:0;
          right:0;
          width:100%;
          z-index:1000;
          background:color-mix(in srgb,var(--surface) 88%,transparent);
          backdrop-filter:blur(18px) saturate(160%);
          -webkit-backdrop-filter:blur(18px) saturate(160%);
          border-bottom:1px solid var(--border);
          box-shadow:var(--shadow);
          transition:background .25s ease, box-shadow .25s ease;
        }
        .sd-header-top {
          max-width:1250px;
          margin:auto;
          padding:13px 24px;
          min-height:70px;
          display:flex;
          align-items:center;
          justify-content:space-between;
          gap:18px;
        }
        .sd-logo {
          display:flex;
          align-items:center;
          gap:10px;
          font-size:21px;
          font-weight:900;
          color:var(--text);
          text-decoration:none;
          direction:ltr;
          flex-shrink:0;
        }
        .sd-logo-mark {
          width:43px;
          height:43px;
          display:grid;
          place-items:center;
          color:#fff;
          border-radius:13px;
          background:linear-gradient(145deg,#15998D,#075B50);
          font-family:"Almarai",sans-serif;
          font-size:28px;
          font-weight:900;
          box-shadow:0 6px 16px rgba(7,91,80,.20);
          border:1px solid rgba(255,255,255,.2);
        }
        .sd-user {
          display:flex;
          align-items:center;
          gap:12px;
          min-width:0;
        }
        .sd-user-info {
          text-align:right;
          min-width:0;
        }
        .sd-user-info b {
          display:block;
          font-size:12px;
          overflow:hidden;
          text-overflow:ellipsis;
          white-space:nowrap;
        }
        .sd-user-info small {
          display:block;
          color:var(--muted);
          font-size:10px;
          margin-top:3px;
        }
        .sd-logout {
          display:flex;
          align-items:center;
          justify-content:center;
          gap:7px;
          border:1px solid var(--secondary);
          background:var(--secondary);
          color:white;
          border-color:var(--secondary);
          border-radius:9px;
          padding:9px 13px;
          font:inherit;
          font-size:11px;
          font-weight:800;
          cursor:pointer;
          flex-shrink:0;
        }
        .sd-nav-wrap {
          border-top:1px solid var(--border);
          max-width:1250px;
          margin:auto;
          padding:0 24px;
        }
        .sd-nav {
          display:flex;
          align-items:center;
          gap:7px;
          overflow-x:auto;
          scrollbar-width:thin;
          padding:8px 0;
        }
        .sd-nav button {
          flex:0 0 auto;
          border:0;
          background:transparent;
          padding:11px 17px;
          border-radius:9px;
          color:var(--muted);
          font:inherit;
          font-size:12px;
          font-weight:800;
          cursor:pointer;
          transition:.2s;
        }
        .sd-nav button:hover {
          background:var(--soft);
          color:var(--primary);
        }
        .sd-nav button {
          display:flex;
          align-items:center;
          gap:8px;
        }
        .sd-nav-icon {
          display:inline-flex;
          align-items:center;
          justify-content:center;
        }
        .sd-nav button.sd-courses-tab.active {
          background:var(--secondary);
          color:white;
          box-shadow:0 5px 13px var(--secondary)25;
        }
        .sd-nav button.active {
          background:var(--primary);
          color:white;
          box-shadow:0 5px 13px var(--primary)25;
        }
        .sd-main {
          max-width:1200px;
          margin:auto;
          padding:122px 24px 55px;
        }
        .sd-welcome {
          min-height:190px;
          background:linear-gradient(110deg,var(--primary-dark),var(--primary));
          border-radius:18px;
          color:white;
          padding:28px 33px;
          display:flex;
          justify-content:space-between;
          align-items:center;
          gap:20px;
          overflow:hidden;
        }
        .sd-welcome small {
          color:var(--on-primary-soft);
          font-size:10px;
          letter-spacing:1.5px;
        }
        .sd-welcome h1 {
          font-size:25px;
          margin:10px 0;
        }
        .sd-welcome p {
          color:var(--on-primary-soft);
          font-size:12px;
        }
        .sd-welcome button {
          display:inline-flex;
          align-items:center;
          gap:8px;
          border:0;
          padding:11px 17px;
          margin-top:10px;
          border-radius:9px;
          background:white;
          color:var(--primary);
          font-family:inherit;
          font-weight:900;
          cursor:pointer;
        }
        .sd-big-mark {
          color:var(--primary-overlay);
          font-weight:900;
          font-size:105px;
          direction:ltr;
        }
        .sd-stats {
          display:grid;
          grid-template-columns:repeat(3,minmax(0,1fr));
          gap:14px;
          margin:20px 0 32px;
        }
        .sd-stat {
          display:flex;
          align-items:center;
          gap:13px;
          background:white;
          border:1px solid var(--border);
          border-radius:13px;
          padding:17px;
        }
        .sd-stat>span {width:46px;height:46px;display:grid;place-items:center;flex-shrink:0;border-radius:13px;background:var(--soft);color:var(--primary)}.sd-stat>span svg{width:23px;height:23px;stroke-width:1.8}
        .sd-stat small {
          display:block;
          color:var(--muted);
          font-size:10px;
        }
        .sd-stat b {
          display:block;
          color:var(--primary);
          font-size:21px;
          margin-top:3px;
        }
        .sd-section-heading {
          margin:5px 0 19px;
          display:flex;
          justify-content:space-between;
          align-items:center;
          gap:14px;
        }
        .sd-section-heading h2 {
          margin:0;
          color:var(--text);
          font-size:21px;
        }
        .sd-section-heading p {
          margin:5px 0 0;
          color:var(--muted);
          font-size:11px;
        }
        .sd-grid {
          display:grid;
          grid-template-columns:repeat(auto-fit,minmax(235px,1fr));
          gap:17px;
        }
        .sd-course {
          overflow:hidden;
          background:white;
          border:1px solid var(--border);
          border-radius:14px;
          transition:.2s;
        }
        .sd-course:hover {
          transform:translateY(-3px);
          box-shadow:var(--shadow);
        }
        .sd-course-cover {
          height:160px;
          min-height:160px;
          display:grid;
          place-items:center;
          overflow:hidden;
          background:linear-gradient(135deg,var(--soft),var(--primary));
          font-size:58px;
          color:var(--primary);
          border-bottom:3px solid var(--border);
        }
        .sd-course-cover svg{width:52px;height:52px}
        .sd-course-cover img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }

        .sd-course-body {padding:17px}
        .sd-course-body small {
          color:var(--muted);
          font-size:10px;
        }
        .sd-course-body h3 {
          color:var(--text);
          font-size:16px;
          margin:7px 0;
        }
        .sd-course-body p {
          color:var(--muted);
          font-size:11px;
          margin:5px 0;
        }
        .sd-course-body strong {
          display:block;
          color:var(--primary);
          font-size:16px;
          margin-top:12px;
        }
        .sd-course-link {
          display:flex;
          align-items:center;
          justify-content:center;
          gap:7px;
          text-align:center;
          padding:10px;
          margin-top:13px;
          background:var(--primary);
          color:white;
          border-radius:8px;
          text-decoration:none;
          font-size:11px;
          font-weight:900;
        }
        .sd-panel {
          background:var(--surface);
          padding:23px;
          border:1px solid var(--border);
          border-radius:14px;
        }
        .sd-empty {
          padding:35px 20px;
          text-align:center;
          border:1px dashed var(--border);
          border-radius:13px;
          color:var(--muted);
          background:white;
          font-size:13px;
        }
        .sd-note {
          font-size:11px;
          color:var(--muted);
          margin-top:15px;
        }
        .sd-table-wrap {overflow-x:auto}
        .sd-table {width:100%;border-collapse:collapse;text-align:right;min-width:550px}
        .sd-table th,.sd-table td {
          padding:13px;
          border-bottom:1px solid var(--border);
          font-size:11px;
        }
        .sd-table th {background:var(--background);color:var(--muted)}
        .sd-profile {text-align:center;line-height:2}
        .sd-avatar {width:76px;height:76px;margin:0 auto 12px;display:grid;place-items:center;border-radius:22px;background:var(--soft);color:var(--primary)}
        .sd-profile h2 {color:var(--text)}
        .sd-profile p {color:var(--muted);font-size:13px}
        .sd-support {text-align:center;padding:40px}
        .sd-support span {width:76px;height:76px;margin:0 auto 12px;display:grid;place-items:center;border-radius:22px;background:var(--soft);color:var(--primary)}
        .sd-support h2 {color:var(--text)}
        .sd-support p {color:var(--muted);font-size:12px}
        @media(max-width:700px) {
          .sd-header-top {padding:12px 13px;gap:8px}
          .sd-logo {font-size:17px;gap:7px}
          .sd-logo-mark {width:37px;height:37px}
          .sd-user-info {display:none}
          .sd-nav-wrap {padding:0 10px}
          .sd-nav {gap:4px}
          .sd-nav button {padding:10px 13px;font-size:11px}
          .sd-main {padding:145px 13px 40px}
          .sd-welcome {padding:22px;min-height:165px}
          .sd-welcome h1 {font-size:20px}
          .sd-big-mark {font-size:65px}
          .sd-stats {grid-template-columns:1fr;gap:9px}
          .sd-section-heading {align-items:flex-start;flex-direction:column}
        }

        /* MANDORA iOS-inspired student experience */
        .sd-header {
          background:color-mix(in srgb,var(--surface) 86%,transparent);
          border-bottom:1px solid var(--border);
          backdrop-filter:blur(24px) saturate(180%);
          -webkit-backdrop-filter:blur(24px) saturate(180%);
        }
        .sd-nav-wrap {
          border-top:1px solid var(--border);
        }
        .sd-nav {
          gap:9px;
          padding:10px 0;
        }
        .sd-nav button {
          border-radius:30px;
          padding:10px 17px;
          transition:transform .2s ease,background .2s ease;
        }
        .sd-nav button:active {
          transform:scale(.96);
        }
        .sd-welcome {
          border-radius:26px;
          box-shadow:var(--shadow);
          position:relative;
        }
        .sd-course,
        .sd-panel {
          background:var(--surface);
          color:var(--text);
          border:1px solid var(--border);
          border-radius:22px;
          box-shadow:var(--shadow);
          overflow:hidden;
          transition:transform .22s ease,box-shadow .22s ease;
        }
        .sd-course:hover,
        .sd-panel:hover {
          transform:translateY(-3px);
          box-shadow:0 16px 35px var(--shadow-color);
        }
        .sd-course-link {
          border-radius:14px;
          min-height:43px;
          transition:transform .2s ease,filter .2s ease;
        }
        .sd-course-link:hover {
          filter:brightness(1.06);
          transform:translateY(-1px);
        }
        .sd-logout {
          border-radius:30px;
          transition:transform .2s ease;
        }
        .sd-logout:active {
          transform:scale(.96);
        }
        .sd-app button:focus-visible,
        .sd-app a:focus-visible {
          outline:3px solid var(--secondary);
          outline-offset:3px;
        }
        @media(prefers-reduced-motion:reduce) {
          .sd-app *,
          .sd-app *::before,
          .sd-app *::after {
            transition:none !important;
            animation:none !important;
          }
        }


        /* MANDORA STUDENT TAB TRANSITION */
        @keyframes mdStudentTabEnter {
          from { opacity: 0; transform: translateY(9px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .sd-main {
          animation: mdStudentTabEnter .34s ease both;
        }


        .sd-logo-image {
          display:block;
          width:120px;
          height:50px;
          object-fit:contain;
          border-radius:7px;
          background:#fffdf4;
        }
        @media(max-width:700px) {
          .sd-logo-image {width:104px;height:44px}
        }


        .sd-nav-wrap {
          display:flex;
          align-items:center;
          gap:9px;
        }
        .sd-nav {
          flex:1 1 auto;
          min-width:0;
        }
        .sd-search-trigger {
          width:43px;
          height:43px;
          flex:0 0 43px;
          display:grid;
          place-items:center;
          border:1px solid color-mix(in srgb,var(--secondary) 35%,var(--border));
          border-radius:50%;
          background:color-mix(in srgb,var(--secondary) 12%,var(--surface));
          color:var(--primary-dark);
          cursor:pointer;
          transition:transform .2s ease,background .2s ease;
        }
        .sd-search-trigger:hover {
          background:color-mix(in srgb,var(--secondary) 22%,var(--surface));
          transform:translateY(-1px);
        }
        .sd-search-trigger:active {transform:scale(.95)}
        @media(max-width:700px) {
          .sd-nav-wrap {padding:0 10px;gap:6px}
          .sd-search-trigger {width:39px;height:39px;flex-basis:39px}
        }


      .sd-dialog-overlay {
        position: fixed;
        inset: 0;
        z-index: 99999;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 18px;
        background: rgba(10, 25, 19, .64);
        backdrop-filter: blur(7px);
      }

      .sd-dialog {
        position: relative;
        width: 100%;
        max-width: 440px;
        padding: 32px 25px 25px;
        border: 1px solid var(--border);
        border-radius: 22px;
        background: var(--surface);
        color: var(--text);
        text-align: center;
        box-shadow: 0 24px 80px rgba(0, 0, 0, .22);
        animation: sdDialogEnter .22s ease-out;
      }

      @keyframes sdDialogEnter {
        from { opacity: 0; transform: translateY(12px) scale(.98); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }

      .sd-dialog-close {
        position: absolute;
        top: 13px;
        left: 13px;
        width: 35px;
        height: 35px;
        display: grid;
        place-items: center;
        border: 1px solid var(--border);
        border-radius: 10px;
        background: var(--background);
        color: var(--muted);
        cursor: pointer;
      }

      .sd-dialog-icon {
        width: 68px;
        height: 68px;
        margin: 5px auto 17px;
        display: grid;
        place-items: center;
        border-radius: 21px;
      }

      .sd-dialog-icon.warning {
        color: var(--secondary);
        background: rgba(249, 115, 22, .12);
      }

      .sd-dialog-icon.success {
        color: var(--primary);
        background: var(--soft);
      }

      .sd-dialog h2 {
        margin: 0 0 12px;
        color: var(--text);
        font-size: 21px;
        font-weight: 900;
      }

      .sd-dialog p {
        margin: 0;
        color: var(--muted);
        font-size: 13px;
        line-height: 1.9;
      }

      .sd-dialog-note {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        margin-top: 20px;
        padding: 12px;
        border-radius: 12px;
        font-size: 11px;
        line-height: 1.7;
      }

      .warning-note {
        color: var(--secondary);
        background: rgba(249, 115, 22, .10);
      }

      .success-note {
        color: var(--primary);
        background: var(--soft);
      }

      .sd-dialog-actions {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
        margin-top: 23px;
      }

      .sd-dialog-actions button {
        min-height: 46px;
        padding: 10px;
        border: 0;
        border-radius: 12px;
        font: inherit;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
        transition: .2s ease;
      }

      .sd-dialog-primary {
        color: var(--primary);
        background: var(--soft);
      }

      .sd-dialog-danger {
        color: #fff;
        background: var(--secondary);
      }

      .sd-dialog-success {
        color: #fff;
        background: var(--primary);
      }

      .sd-dialog-actions button:hover {
        filter: brightness(1.07);
        transform: translateY(-2px);
      }

      .sd-dialog-actions button:disabled {
        opacity: .6;
        cursor: not-allowed;
        transform: none;
      }

      @media (max-width: 480px) {
        .sd-dialog {
          padding: 30px 17px 19px;
        }

        .sd-dialog h2 {
          font-size: 18px;
        }

        .sd-dialog-actions {
          grid-template-columns: 1fr;
        }
      }
`}</style>

      <header className="sd-header">
        <div className="sd-header-top">
          <Link to="/" className="sd-logo" aria-label="MANDORA Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠØ©">
            <img src="/voxm-horizontal.svg" alt="VOXM" className="sd-logo-image" />
          </Link>

          <div className="sd-user">
            <div className="sd-user-info">
              <b>{student.name}</b>
              <small>{student.grade}</small>
            </div>
            <button className="sd-logout" onClick={logout}>
              <LogOut size={15} /> ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø®Ø±ÙˆØ¬
            </button>
          </div>
          <ThemeToggle inline />
        </div>

        <div className="sd-nav-wrap">
          <nav className="sd-nav">
            {tabs.map(tab => {
              const TabIcon = tab.icon;
              return (
              <button
                key={tab.id}
                className={`${activeTab === tab.id ? 'active' : ''} ${tab.id === 'courses' ? 'sd-courses-tab' : ''}`}
                onClick={() => changeTab(tab.id)}
              >
                <span className="sd-nav-icon"><TabIcon size={17} /></span>
                {tab.label}
              </button>
              );
            })}
          </nav>
          <button
            type="button"
            className="sd-search-trigger"
            aria-label="Ø§Ø¨Ø­Ø« ÙÙŠ Ø§Ù„ÙƒÙˆØ±Ø³Ø§Øª"
            title="Ø§Ø¨Ø­Ø« ÙÙŠ Ø§Ù„ÙƒÙˆØ±Ø³Ø§Øª"
            onClick={() => setSearchOpen(true)}
          >
            <Search size={19} />
          </button>
        </div>
      </header>

      <main className="sd-main">
        {renderContent()}
      </main>

      {examDialog && (
        <div className="sd-dialog-overlay" dir="rtl">
          <div
            className="sd-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sd-dialog-title"
          >
            <button
              type="button"
              className="sd-dialog-close"
              onClick={cancelExamDialog}
              aria-label="Ø¥ØºÙ„Ø§Ù‚"
            >
              <X size={19} />
            </button>

            {examDialog === 'exit' ? (
              <>
                <div className="sd-dialog-icon warning">
                  <AlertTriangle size={30} />
                </div>

                <h2 id="sd-dialog-title">ØªÙ†Ø¨ÙŠÙ‡: Ù…ØºØ§Ø¯Ø±Ø© Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±</h2>

                <p>
                  Ø£Ù†Øª Ø¹Ù„Ù‰ ÙˆØ´Ùƒ Ù…ØºØ§Ø¯Ø±Ø© Ø§Ù„Ø§Ù…ØªØ­Ø§Ù†. Ù„Ùˆ Ø®Ø±Ø¬Øª Ø§Ù„Ø¢Ù†ØŒ Ø³ÙŠØªÙ… Ø¥Ù„ØºØ§Ø¡
                  Ø¥Ø¬Ø§Ø¨Ø§ØªÙƒ Ø§Ù„Ø­Ø§Ù„ÙŠØ©ØŒ ÙˆØ¹Ù†Ø¯ Ø§Ù„Ø¹ÙˆØ¯Ø© Ø³ØªØ¨Ø¯Ø£ Ø§Ù„Ø§Ù…ØªØ­Ø§Ù† Ù…Ù† Ø§Ù„Ø³Ø¤Ø§Ù„ Ø§Ù„Ø£ÙˆÙ„.
                </p>

                <div className="sd-dialog-note warning-note">
                  <AlertTriangle size={17} />
                  Ù„Ù† ÙŠØªÙ… Ø§Ù„Ø§Ø­ØªÙØ§Ø¸ Ø¨Ø¥Ø¬Ø§Ø¨Ø§ØªÙƒ ØºÙŠØ± Ø§Ù„Ù…ÙØ³Ù„Ù‘Ù…Ø©.
                </div>

                <div className="sd-dialog-actions">
                  <button
                    type="button"
                    className="sd-dialog-primary"
                    onClick={cancelExamDialog}
                  >
                    Ø§Ø³ØªÙƒÙ…Ø§Ù„ Ø§Ù„Ø§Ù…ØªØ­Ø§Ù†
                  </button>

                  <button
                    type="button"
                    className="sd-dialog-danger"
                    onClick={confirmExamExit}
                  >
                    Ù…ØºØ§Ø¯Ø±Ø© Ø§Ù„Ø§Ù…ØªØ­Ø§Ù†
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="sd-dialog-icon success">
                  <ClipboardCheck size={30} />
                </div>

                <h2 id="sd-dialog-title">Ù„Ø­Ø¸Ø© Ù‚Ø¨Ù„ Ø§Ù„ØªØ³Ù„ÙŠÙ…!</h2>

                <p>
                  Ø±Ø§Ø¬Ø¹ Ø¥Ø¬Ø§Ø¨Ø§ØªÙƒ Ø¹Ù„Ù‰ Ø§Ù„Ø³Ø±ÙŠØ¹ Ù‚Ø¨Ù„ Ø¥Ù†Ù‡Ø§Ø¡ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±.
                  ØªØ£ÙƒØ¯ Ù…Ù† Ø§Ø®ØªÙŠØ§Ø±Ø§ØªÙƒ ÙˆØ£Ù†Ùƒ Ø£Ø¬Ø¨Øª Ø¹Ù† Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø£Ø³Ø¦Ù„Ø©.
                </p>

                <div className="sd-dialog-note success-note">
                  <CheckCircle2 size={18} />
                  Ø¨Ø¹Ø¯ Ø§Ù„ØªØ³Ù„ÙŠÙ… Ø§Ù„Ù†Ù‡Ø§Ø¦ÙŠ Ù„Ù† ØªØªÙ…ÙƒÙ† Ù…Ù† ØªØ¹Ø¯ÙŠÙ„ Ø¥Ø¬Ø§Ø¨Ø§ØªÙƒ Ø£Ùˆ Ø¥Ø¹Ø§Ø¯Ø© Ø§Ù„Ø§Ù…ØªØ­Ø§Ù†.
                </div>

                <div className="sd-dialog-actions">
                  <button
                    type="button"
                    className="sd-dialog-primary"
                    onClick={cancelExamDialog}
                  >
                    Ù…Ø±Ø§Ø¬Ø¹Ø© Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø§Øª
                  </button>

                  <button
                    type="button"
                    className="sd-dialog-success"
                    onClick={submitExam}
                    disabled={submitting}
                  >
                    {submitting ? 'Ø¬Ø§Ø±Ù Ø§Ù„ØªØ³Ù„ÙŠÙ…...' : 'ØªØ³Ù„ÙŠÙ… Ù†Ù‡Ø§Ø¦ÙŠ'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
      <CourseSearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSearch={handleCourseSearch}
      />
    </div>
  );
}

function SectionTitle({ title, subtitle, action, onAction }) {
  return (
    <div className="sd-section-heading">
      <div>
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
      {action && (
        <button
          onClick={onAction}
          style={{
            border:0,background:'transparent',
            color:'var(--primary)',fontWeight:900,
            cursor:'pointer',fontFamily:'inherit'
          }}
        >
          {action} â†
        </button>
      )}
    </div>
  );
}

function EmptyState({ text }) {
  return <div className="sd-empty">{text}</div>;
}
