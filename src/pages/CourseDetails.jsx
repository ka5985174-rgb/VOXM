
import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import './CourseDetails.css';
import { supabase } from '../lib/supabaseClient';

export default function CourseDetails() {
  const { id } = useParams();

  const [course, setCourse] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [wallet, setWallet] = useState(null);
  const [sections, setSections] = useState([]);
  const [owned, setOwned] = useState(false);

  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [topupAmount, setTopupAmount] = useState('');
  const [referenceCode, setReferenceCode] = useState('');
  const [sendingTopup, setSendingTopup] = useState(false);
  const [showTopup, setShowTopup] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const { data: courseData, error: courseError } = await supabase
        .from('courses')
        .select('*')
        .eq('id', id)
        .eq('is_published', true)
        .single();

      if (courseError) throw new Error('الكورس غير موجود أو لم يتم نشره بعد.');

      setCourse(courseData);

      const { data: authData } = await supabase.auth.getUser();
      const currentUser = authData?.user || null;
      setUser(currentUser);

      if (!currentUser) {
        setProfile(null);
        setWallet(null);
        setOwned(false);
        setSections([]);
        return;
      }

      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('id, full_name, role, grade')
        .eq('id', currentUser.id)
        .maybeSingle();

      if (profileError) throw profileError;
      setProfile(profileData);

      if (profileData?.role !== 'student') {
        setWallet(null);
        setOwned(false);
        setSections([]);
        return;
      }

      const { data: walletData, error: walletError } = await supabase
        .from('student_wallets')
        .select('balance, currency')
        .eq('student_id', currentUser.id)
        .maybeSingle();

      if (walletError) throw walletError;
      setWallet(walletData);

      const { data: paymentData, error: paymentError } = await supabase
        .from('course_payments')
        .select('id')
        .eq('student_id', currentUser.id)
        .eq('course_id', id)
        .eq('status', 'paid')
        .limit(1);

      if (paymentError) throw paymentError;

      const hasAccess = (paymentData || []).length > 0;
      setOwned(hasAccess);

      if (hasAccess) {
        const { data: sectionData, error: sectionError } = await supabase
          .from('course_sections')
          .select('id, title, description, position')
          .eq('course_id', id)
          .eq('is_published', true)
          .order('position', { ascending: true });

        if (sectionError) throw sectionError;

        const sectionsWithLessons = await Promise.all(
          (sectionData || []).map(async (section) => {
            const { data: lessons, error: lessonsError } = await supabase
              .from('course_lessons')
              .select('id, title, description, duration_seconds, position')
              .eq('section_id', section.id)
              .eq('is_published', true)
              .order('position', { ascending: true });

            if (lessonsError) throw lessonsError;

            return { ...section, lessons: lessons || [] };
          })
        );

        setSections(sectionsWithLessons);
      } else {
        setSections([]);
      }
    } catch (err) {
      setError(err.message || 'حدث خطأ أثناء تحميل بيانات الكورس.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handlePurchase() {
    if (!user) {
      setError('سجّل الدخول بحساب الطالب أولاً لإتمام الاشتراك.');
      return;
    }

    if (profile?.role !== 'student') {
      setError('شراء الكورسات متاح من حساب الطالب فقط.');
      return;
    }

    if (profile?.grade !== course?.grade) {
      setError('هذا الكورس غير مخصص لصفك الدراسي.');
      return;
    }

    setBuying(true);
    setError('');
    setMessage('');

    try {
      const { data, error: purchaseError } = await supabase.rpc(
        'purchase_course_from_wallet',
        { p_course_id: id }
      );

      if (purchaseError) throw purchaseError;

      if (!data?.success) {
        throw new Error('لم يتم تأكيد عملية الشراء.');
      }

      setMessage(
        data.already_owned
          ? 'أنت مشترك بالفعل في هذا الكورس.'
          : 'تم الاشتراك بنجاح! أصبح الكورس متاحاً لك.'
      );

      await loadData();
    } catch (err) {
      setError(err.message || 'تعذر إتمام عملية الشراء.');
    } finally {
      setBuying(false);
    }
  }

  async function handleTopupRequest(e) {
    e.preventDefault();

    if (!user || profile?.role !== 'student') {
      setError('يجب تسجيل الدخول بحساب الطالب أولاً.');
      return;
    }

    const amount = Number(topupAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setError('أدخل مبلغ شحن صحيحاً.');
      return;
    }

    if (!referenceCode.trim()) {
      setError('أدخل الرقم المرجعي لعملية التحويل.');
      return;
    }

    setSendingTopup(true);
    setError('');
    setMessage('');

    try {
      const { error: requestError } = await supabase
        .from('wallet_topup_requests')
        .insert({
          student_id: user.id,
          amount,
          reference_code: referenceCode.trim()
        });

      if (requestError) throw requestError;

      setMessage('تم إرسال طلب الشحن، وسيُضاف الرصيد بعد مراجعته وتأكيده من الإدارة.');
      setTopupAmount('');
      setReferenceCode('');
      setShowTopup(false);
    } catch (err) {
      setError(err.message || 'تعذر إرسال طلب الشحن.');
    } finally {
      setSendingTopup(false);
    }
  }

  if (loading) {
    return <main className="cd-loading" dir="rtl">جارٍ تحميل تفاصيل الكورس...</main>;
  }

  return (
    <main className="cd-page" dir="rtl">
      <header className="cd-header">
        <Link to="/" className="cd-brand"><img src="/voxm-horizontal.svg" alt="VOXM" /></Link>
        <Link to="/courses" className="cd-back"><span aria-hidden="true">‹</span> العودة للكورسات</Link>
      </header>

      <div className="cd-shell">
        {error && <div className="cd-alert cd-error" role="alert">{error}</div>}
        {message && <div className="cd-alert cd-success" role="status">{message}</div>}

        {course && (
          <>
            <section className="cd-hero">
              <div className="cd-hero-copy">
                <span className="cd-grade">{course.grade}</span>
                <h1>{course.title}</h1>
                <p>{course.description || 'ابدأ رحلتك التعليمية وتابع كل الدروس والمحتويات من مكان واحد.'}</p>
                <div className="cd-meta">
                  <span><b>المدرس</b>{course.teacher || 'غير محدد'}</span>
                  <span><b>المادة</b>{course.subject || 'غير محددة'}</span>
                </div>
              </div>
              <div className="cd-hero-media">
                {course.image_url ? <img src={course.image_url} alt={course.title} /> : <div className="cd-image-fallback">{course.icon || '📘'}</div>}
              </div>
            </section>

            <section className="cd-purchase">
              <div className="cd-price-block">
                <span>سعر الكورس</span>
                <strong>{Number(course.price || 0).toLocaleString('ar-EG')} <small>جنيه</small></strong>
                {user && profile?.role === 'student' && <span className="cd-wallet-balance">رصيد محفظتك: {wallet ? Number(wallet.balance).toFixed(2) : '0.00'} جنيه</span>}
              </div>

              <div className="cd-purchase-actions">
                {!user && <Link to="/login" className="cd-primary-btn">سجّل الدخول للاشتراك</Link>}
                {user && profile?.role === 'student' && (
                  <>
                    {owned ? <div className="cd-owned">✓ أنت مشترك في هذا الكورس بالفعل</div> : <button className="cd-primary-btn" onClick={handlePurchase} disabled={buying || profile?.grade !== course.grade}>{buying ? 'جارٍ تأكيد الاشتراك...' : 'اشترك الآن من المحفظة'}</button>}
                    {profile?.grade !== course.grade && <p className="cd-inline-error">هذا الكورس غير مخصص لصفك الدراسي.</p>}
                    <button className="cd-secondary-btn" onClick={() => setShowTopup(!showTopup)}>{showTopup ? 'إغلاق طلب الشحن' : 'طلب شحن المحفظة'}</button>
                  </>
                )}
                {user && profile?.role !== 'student' && <p className="cd-muted">الاشتراك في الكورسات متاح من حساب الطالب.</p>}
              </div>

              {showTopup && user && profile?.role === 'student' && (
                <form className="cd-topup" onSubmit={handleTopupRequest}>
                  <h3>طلب شحن المحفظة</h3>
                  <p>أدخل المبلغ والرقم المرجعي للتحويل. سيُضاف الرصيد بعد مراجعة الإدارة وتأكيد استلام المبلغ.</p>
                  <div className="cd-topup-fields">
                    <input type="number" min="1" step="0.01" value={topupAmount} onChange={(e) => setTopupAmount(e.target.value)} placeholder="مبلغ الشحن بالجنيه" required />
                    <input type="text" value={referenceCode} onChange={(e) => setReferenceCode(e.target.value)} placeholder="الرقم المرجعي للتحويل" required />
                    <button type="submit" disabled={sendingTopup}>{sendingTopup ? 'جارٍ إرسال الطلب...' : 'إرسال طلب الشحن'}</button>
                  </div>
                </form>
              )}
            </section>
          </>
        )}

        {owned && (
          <section className="cd-lessons">
            <div className="cd-section-heading"><div><span>محتوى تعليمي</span><h2>الدروس</h2></div><span className="cd-lesson-count">{sections.reduce((sum, section) => sum + (section.lessons?.length || 0), 0)} درس</span></div>
            {sections.length === 0 ? <p className="cd-muted">لم تتم إضافة دروس منشورة لهذا الكورس حتى الآن.</p> : sections.map((section, index) => (
              <details className="cd-section" key={section.id} open={index === 0}>
                <summary><span className="cd-section-number">{String(index + 1).padStart(2, '0')}</span><span className="cd-section-title">{section.title}</span><span className="cd-section-total">{section.lessons.length} دروس</span><span className="cd-chevron">⌄</span></summary>
                {section.description && <p className="cd-section-description">{section.description}</p>}
                <div className="cd-lesson-list">
                  {section.lessons.map((lesson, lessonIndex) => (
                    <div className="cd-lesson" key={lesson.id}>
                      <span className="cd-lesson-icon">▶</span><div className="cd-lesson-info"><strong>{lesson.title}</strong>{lesson.description && <p>{lesson.description}</p>}</div>
                      {lesson.duration_seconds > 0 && <span className="cd-duration">{Math.ceil(lesson.duration_seconds / 60)} دقيقة</span>}
                      <span className="cd-lesson-index">{String(lessonIndex + 1).padStart(2, '0')}</span>
                    </div>
                  ))}
                </div>
              </details>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}
