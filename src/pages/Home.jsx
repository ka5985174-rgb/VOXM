import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Target, PlayCircle, TrendingUp, GraduationCap } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import '../App.css';
import './Home.css';
import ThemeToggle from '../components/ThemeToggle';

const CURRENT_YEAR = new Date().getFullYear();

const grades = [
  { id: 'first', name: 'الصف الأول الثانوي', desc: 'ابنِ أساسًا قويًا وانطلق بثقة', image: '/grade-1.webp', tone: 'sky' },
  { id: 'second', name: 'الصف الثاني الثانوي', desc: 'طوّر مهاراتك ووسّع آفاقك', image: '/grade-2.webp', tone: 'violet' },
  { id: 'third', name: 'الصف الثالث الثانوي', desc: 'استعد للتفوق والمرحلة القادمة', image: '/grade-3.webp', tone: 'gold' }
];

const features = [
  { icon: Target, title: 'تعلم وفق صفك', text: 'محتوى تعليمي منظم يساعدك على التركيز في مرحلتك الدراسية.' },
  { icon: PlayCircle, title: 'تعلم في أي وقت', text: 'تابع دروسك ومحتواك التعليمي من المكان والوقت المناسبين.' },
  { icon: TrendingUp, title: 'تابع تقدمك', text: 'ارجع إلى حسابك لمتابعة رحلتك التعليمية ونتائجك.' },
  { icon: GraduationCap, title: 'محتوى المدرسين', text: 'اكتشف الكورسات المنشورة والمتاحة للصف الدراسي الخاص بك.' }
];

const faqs = [
  ['كيف أبدأ استخدام منصة VOXM؟', 'أنشئ حسابًا جديدًا، ثم سجّل الدخول لاستكشاف الكورسات المتاحة لصفك الدراسي.'],
  ['هل أستطيع مشاهدة كل الكورسات؟', 'تظهر للطالب الكورسات المنشورة والمتوافقة مع صفه الدراسي.'],
  ['كيف أتابع الكورس بعد الاشتراك؟', 'سجّل الدخول إلى حسابك، ثم افتح الكورس الذي اشتركت فيه.'],
  ['هل يمكنني استعادة كلمة المرور؟', 'نعم، استخدم خيار استعادة كلمة المرور من صفحة تسجيل الدخول.']
];

function formatCourseDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleDateString('ar-EG', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}
export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [faqOpen, setFaqOpen] = useState(0);
  const [courses, setCourses] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [activeCourseIndex, setActiveCourseIndex] = useState(0);

  useEffect(() => {
    let active = true;
    async function loadCourses() {
      try {
        const { data, error } = await supabase
          .from('courses')
          .select('id,title,grade,subject,teacher,price,icon,image_url,created_at,published_at')
          .eq('is_published', true)
          .order('published_at', { ascending: false });
        if (error) throw error;
        if (active) setCourses(data || []);
      } catch (error) {
        // الصفحة الرئيسية تظل متاحة حتى لو تعذر جلب الكورسات أو كانت صلاحية القراءة تتطلب تسجيل الدخول.
        console.info('Home courses are currently unavailable:', error.message);
      } finally {
        if (active) setCoursesLoading(false);
      }
    }
    loadCourses();
    return () => { active = false; };
  }, []);

  const courseCount = useMemo(() => courses.length, [courses]);

  const visibleCourses = useMemo(() => courses.slice(0, 3), [courses]);



  useEffect(() => {
    if (visibleCourses.length < 2) return;

    const timer = setInterval(() => {
      setActiveCourseIndex(index => (index + 1) % visibleCourses.length);
    }, 5000);

    return () => clearInterval(timer);
  }, [visibleCourses.length]);

  const currentCourseIndex = visibleCourses.length
    ? activeCourseIndex % visibleCourses.length
    : 0;
  const currentCourse = visibleCourses[currentCourseIndex];
  return (
    <div className="site mandora-home" dir="rtl">
      <header className="navbar">
        <Link to="/" className="brand" aria-label="VOXM الرئيسية">
          <img src="/voxm-horizontal.svg" alt="VOXM" className="brand-image" />
        </Link>

        <button className="menu-toggle" aria-label="فتح القائمة" aria-expanded={menuOpen}
          onClick={() => setMenuOpen(v => !v)}>☰</button>


        <div className="nav-actions">
          <ThemeToggle inline />
          <Link to="/login" className="login-btn">تسجيل الدخول</Link>
          <Link to="/register" className="register-btn">إنشاء حساب <span>＋</span></Link>
        </div>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-decoration decoration-one" />
          <div className="hero-decoration decoration-two" />
          <div className="hero-content">

            <h1>طريقك إلى التفوق<br /><span>يبدأ من هنا.</span></h1>
            <p>في VOXM هتلاقي تجربة تعلم منظمة، وكورسات مناسبة لصفك، ومساحة تتابع فيها رحلتك خطوة بخطوة.</p>
            <div className="hero-buttons">
              <Link to="/register" className="primary-btn">{'\u0627\u0646\u0636\u0645 \u0644\u0639\u0627\u0626\u0644\u062a\u0646\u0627'} <span>←</span></Link>
            </div>
          </div>

          <div className="hero-art voxm-teacher-art">
            <div className="voxm-teacher-frame">
              <img
                src="/voxm-home-teacher.jpg"
                alt="مدرس من فريق VOXM يستخدم جهازًا لوحيًا"
                className="voxm-teacher-photo"
                fetchPriority="high"
              />
              <span className="voxm-photo-accent" aria-hidden="true" />
            </div>
          </div>
        </section>

        <section className="grades-section section" id="grades">
          <div className="section-heading">
            <span className="eyebrow">اختر مرحلتك الدراسية</span>
            <h2>ابدأ من <em>صفك الدراسي</em></h2>
            <p>محتوى منظم يساعدك تركز على المواد والكورسات المناسبة لمرحلتك.</p>
          </div>
          <div className="grades-grid">
            {grades.map(grade => (
              <Link to={`/courses?grade=${encodeURIComponent(grade.name)}`} className={`grade-card grade-${grade.tone}`} key={grade.id}>        <div className="grade-image">
          <img src={grade.image} alt={grade.name} />
        </div>
        <div className="grade-copy"><h3>{grade.name}</h3><p>{grade.desc}</p></div>
        <span className="grade-arrow">عرض الكورسات ←</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="courses-section section" id="courses">
          <div className="section-heading">
            <span className="eyebrow">تعلم مع VOXM</span>
            <h2>الكورسات <em>المقترحة</em></h2>
            <p>الكورسات المنشورة على المنصة، وتفاصيلها متاحة بعد تسجيل الدخول.</p>
          </div>
          {coursesLoading ? <div className="courses-empty">جارٍ تحميل الكورسات المتاحة...</div> :
            visibleCourses.length ? (
              <div className="course-carousel">
                {currentCourse && (
                  <>
                    <div className="course-carousel-frame">
                      <article className="course-card" key={currentCourse.id}>
                        <div className="course-image">
                          {currentCourse.image_url ? (
                            <img src={currentCourse.image_url} alt={currentCourse.title} loading="lazy" />
                          ) : (
                            <div className="course-image-placeholder">
                              <GraduationCap size={48} />
                            </div>
                          )}
                          <small>كورس منشور</small>
                        </div>
                        <div className="course-info">
                          <span className="course-grade">{currentCourse.grade || 'مسار تعليمي'}</span>
                          <h3>{currentCourse.title}</h3>
                          <p className="course-teacher">
                            {currentCourse.subject || 'مادة تعليمية'}
                            {currentCourse.teacher ? ` · ${currentCourse.teacher}` : ''}
                          </p>
                          {currentCourse.published_at && (
                            <small className="course-date" style={{display:'block',marginTop:8,color:'var(--muted)'}}>
                              تاريخ النشر: {formatCourseDate(currentCourse.published_at)}
                            </small>
                          )}
                          <div className="course-bottom">
                            <b>{currentCourse.price != null ? `${currentCourse.price} جنيه` : 'التفاصيل بعد الدخول'}</b>
                            <Link to={`/course/${currentCourse.id}`} className="course-btn">اعرف المزيد ←</Link>
                          </div>
                        </div>
                      </article>
                    </div>

                    {visibleCourses.length > 1 && (
                      <div className="course-carousel-controls">
                        <button
                          type="button"
                          className="course-carousel-arrow"
                          aria-label="الكورس السابق"
                          onClick={() => setActiveCourseIndex(index => (index - 1 + visibleCourses.length) % visibleCourses.length)}
                        >›</button>

                        <div className="course-carousel-dots">
                          {visibleCourses.map((course, index) => (
                            <button
                              type="button"
                              key={course.id}
                              className={`course-carousel-dot ${index === currentCourseIndex ? 'active' : ''}`}
                              aria-label={`عرض الكورس ${index + 1}`}
                              aria-current={index === currentCourseIndex ? 'true' : undefined}
                              onClick={() => setActiveCourseIndex(index)}
                            />
                          ))}
                        </div>

                        <button
                          type="button"
                          className="course-carousel-arrow"
                          aria-label="الكورس التالي"
                          onClick={() => setActiveCourseIndex(index => (index + 1) % visibleCourses.length)}
                        >‹</button>
                      </div>
                    )}
                    <p className="course-carousel-counter">
                      {currentCourseIndex + 1} / {visibleCourses.length}
                    </p>
                  </>
                )}
              </div>
            ) : (
              <div className="courses-empty">
                <span>📚</span>
                <h3>{'الكورسات في انتظارك'}</h3>
                <p>
                  سجّل الدخول لمشاهدة الكورسات المنشورة والمتاحة لصفك الدراسي.
                </p>
                <Link to="/login" className="primary-btn">تسجيل الدخول</Link>
              </div>
            )}
          <div className="center"><Link to="/login" className="text-link">استكشف الكورسات من حسابك <span>←</span></Link></div>
          <span className="sr-only">{courseCount} كورسات منشورة ظاهرة حاليًا</span>
        </section>

        <section className="features-section section" id="features">
          <div className="section-heading">

            <h2>كل ما تحتاجه <em>في مكان واحد</em></h2>
            <p>أدوات واضحة وتجربة بسيطة تساعدك تركز على الأهم: التعلم والتقدم.</p>
          </div>
          <div className="features-grid">
            {features.map((item, index) => (
              <article className="feature-card" key={item.title}>
                <span className="feature-number">0{index + 1}</span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </section>


        <section className="cta-section">
          <div><span className="eyebrow">خطوتك الأولى تبدأ الآن</span><h2>جاهز تبدأ رحلة تفوقك؟</h2><p>أنشئ حسابك وادخل إلى عالم VOXM التعليمي.</p></div>
          <Link to="/register" className="cta-button">أنشئ حسابك مجانًا <span>←</span></Link>
        </section>

        <section className="faq-section section" id="faq">
          <div className="section-heading">
            <span className="eyebrow">إجابات تساعدك</span>
            <h2>الأسئلة <em>الشائعة</em></h2>
          </div>
          <div className="faq-list">
            {faqs.map(([q, a], i) => <div className={`faq-item ${faqOpen === i ? 'active' : ''}`} key={q}>
              <button onClick={() => setFaqOpen(faqOpen === i ? -1 : i)} aria-expanded={faqOpen === i}>
                <span>{q}</span><b>{faqOpen === i ? '−' : '+'}</b>
              </button>
              {faqOpen === i && <p>{a}</p>}
            </div>)}
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="footer-grid">
          <div className="footer-brand">
            <Link to="/" className="brand"><img src="/voxm-horizontal.svg" alt="VOXM" className="brand-image" /></Link>
            <p>منصتك التعليمية العصرية. تعلم بتركيز، تابع تقدمك، واقترب من أهدافك خطوة بخطوة.</p>
          </div>
          <div><h3>روابط سريعة</h3><a href="#home">الرئيسية</a><a href="#grades">الصفوف الدراسية</a><a href="#courses">الكورسات</a><a href="#faq">الأسئلة الشائعة</a></div>
          <div><h3>حسابك</h3><Link to="/login">تسجيل الدخول</Link><Link to="/register">إنشاء حساب</Link><a href="#features">مميزات المنصة</a></div>
        </div>
        <div className="copyright">جميع الحقوق محفوظة © VOXM {CURRENT_YEAR}<div className="developer-credit">Developed by <strong>Keroles Ayman</strong></div></div>
      </footer>

    </div>
  );
}
