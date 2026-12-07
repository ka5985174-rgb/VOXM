
import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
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
    return <main dir="rtl" style={{ padding: 40 }}>جارٍ تحميل تفاصيل الكورس...</main>;
  }

  return (
    <main
      dir="rtl"
      style={{
        minHeight: '100vh',
        background: 'var(--background)',
        fontFamily: 'Cairo, Arial, sans-serif',
        color: 'var(--text)'
      }}
    >
      <header
        style={{
          background: 'var(--surface)',
          padding: '18px 6%',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid var(--border)'
        }}
      >
        <Link
          to="/"
          style={{
            fontWeight: 900,
            fontSize: 22,
            color: 'var(--primary)',
            textDecoration: 'none',
            direction: 'ltr'
          }}
        >
          M VOXM
        </Link>

        <Link
          to="/courses"
          style={{ color: 'var(--primary)', textDecoration: 'none' }}
        >
          العودة للكورسات
        </Link>
      </header>

      <section style={{ maxWidth: 950, margin: '35px auto', padding: 20 }}>
        {error && (
          <div style={{
            background: 'var(--danger-bg)',
            color: 'var(--danger)',
            padding: 15,
            borderRadius: 10,
            marginBottom: 15
          }}>
            {error}
          </div>
        )}

        {message && (
          <div style={{
            background: 'var(--soft)',
            color: 'var(--primary)',
            padding: 15,
            borderRadius: 10,
            marginBottom: 15
          }}>
            {message}
          </div>
        )}

        {course && (
          <div style={{
            background: 'var(--surface)',
            padding: 28,
            borderRadius: 18,
            border: '1px solid var(--border)'
          }}>
            <span style={{
              background: 'var(--soft)',
              color: 'var(--primary)',
              padding: '7px 12px',
              borderRadius: 20,
              fontSize: 12
            }}>
              {course.grade}
            </span>

            {course.image_url ? (
              <img
                src={course.image_url}
                alt={course.title}
                style={{
                  width: '100%',
                  maxHeight: 300,
                  objectFit: 'cover',
                  borderRadius: 15,
                  marginTop: 20
                }}
              />
            ) : (
              <div style={{
                textAlign: 'center',
                padding: 30,
                marginTop: 18,
                borderRadius: 15,
                background: 'var(--soft)',
                fontSize: 75
              }}>
                {course.icon || '📘'}
              </div>
            )}

            <h1>{course.title}</h1>

            <p style={{ color: 'var(--muted)', lineHeight: 2 }}>
              {course.description || 'تفاصيل الكورس ستضاف قريباً.'}
            </p>

            <p>المدرس: {course.teacher || 'غير محدد'}</p>
            <p>المادة: {course.subject || 'غير محددة'}</p>

            <h2 style={{ color: 'var(--primary)' }}>
              {course.price} جنيه
            </h2>

            {!user && (
              <Link
                to="/login"
                style={{
                  display: 'inline-block',
                  padding: '13px 22px',
                  borderRadius: 9,
                  background: 'var(--primary)',
                  color: 'var(--on-primary)',
                  textDecoration: 'none',
                  fontWeight: 800
                }}
              >
                تسجيل الدخول للاشتراك
              </Link>
            )}

            {user && profile?.role === 'student' && (
              <>
                <div style={{
                  padding: 16,
                  background: 'var(--soft)',
                  borderRadius: 12,
                  margin: '20px 0'
                }}>
                  <strong>رصيد محفظتك:</strong>{' '}
                  {wallet ? `${Number(wallet.balance).toFixed(2)} جنيه` : '0.00 جنيه'}
                </div>

                {owned ? (
                  <div style={{
                    padding: 15,
                    borderRadius: 10,
                    background: 'var(--soft)',
                    color: 'var(--primary)',
                    fontWeight: 800
                  }}>
                    أنت مشترك في هذا الكورس بالفعل.
                  </div>
                ) : (
                  <button
                    onClick={handlePurchase}
                    disabled={buying || profile?.grade !== course.grade}
                    style={{
                      padding: '14px 25px',
                      border: 0,
                      borderRadius: 10,
                      background: 'var(--secondary)',
                      color: '#fff',
                      fontWeight: 800,
                      cursor: buying ? 'wait' : 'pointer',
                      opacity: buying || profile?.grade !== course.grade ? 0.6 : 1
                    }}
                  >
                    {buying ? 'جارٍ تأكيد الاشتراك...' : 'اشترك الآن من المحفظة'}
                  </button>
                )}

                {profile?.grade !== course.grade && (
                  <p style={{ color: 'var(--danger)', marginTop: 12 }}>
                    هذا الكورس غير مخصص لصفك الدراسي.
                  </p>
                )}

                <button
                  onClick={() => setShowTopup(!showTopup)}
                  style={{
                    display: 'block',
                    marginTop: 15,
                    padding: '12px 20px',
                    border: '1px solid var(--primary)',
                    borderRadius: 10,
                    background: 'transparent',
                    color: 'var(--primary)',
                    fontWeight: 800,
                    cursor: 'pointer'
                  }}
                >
                  {showTopup ? 'إغلاق طلب الشحن' : 'طلب شحن المحفظة'}
                </button>

                {showTopup && (
                  <form
                    onSubmit={handleTopupRequest}
                    style={{
                      marginTop: 18,
                      padding: 18,
                      border: '1px solid var(--border)',
                      borderRadius: 12
                    }}
                  >
                    <h3>طلب شحن المحفظة</h3>

                    <p style={{ color: 'var(--muted)', lineHeight: 1.8 }}>
                      أدخل المبلغ والرقم المرجعي للتحويل. لن يُضاف الرصيد
                      إلا بعد مراجعة الإدارة وتأكيد استلام المبلغ.
                    </p>

                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      value={topupAmount}
                      onChange={(e) => setTopupAmount(e.target.value)}
                      placeholder="مبلغ الشحن بالجنيه"
                      required
                      style={{
                        width: '100%',
                        padding: 12,
                        marginBottom: 12,
                        borderRadius: 8,
                        border: '1px solid var(--border)',
                        background: 'var(--background)',
                        color: 'var(--text)'
                      }}
                    />

                    <input
                      type="text"
                      value={referenceCode}
                      onChange={(e) => setReferenceCode(e.target.value)}
                      placeholder="الرقم المرجعي للتحويل"
                      required
                      style={{
                        width: '100%',
                        padding: 12,
                        marginBottom: 12,
                        borderRadius: 8,
                        border: '1px solid var(--border)',
                        background: 'var(--background)',
                        color: 'var(--text)'
                      }}
                    />

                    <button
                      type="submit"
                      disabled={sendingTopup}
                      style={{
                        padding: '12px 20px',
                        border: 0,
                        borderRadius: 8,
                        background: 'var(--primary)',
                        color: '#fff',
                        fontWeight: 800,
                        cursor: 'pointer'
                      }}
                    >
                      {sendingTopup ? 'جارٍ إرسال الطلب...' : 'إرسال طلب الشحن'}
                    </button>
                  </form>
                )}
              </>
            )}

            {user && profile?.role !== 'student' && (
              <p style={{ color: 'var(--muted)' }}>
                الاشتراك في الكورسات متاح من حساب الطالب.
              </p>
            )}
          </div>
        )}

        {owned && (
          <section style={{
            marginTop: 25,
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 18,
            padding: 25
          }}>
            <h2 style={{ color: 'var(--primary)' }}>محتويات الكورس</h2>

            {sections.length === 0 ? (
              <p style={{ color: 'var(--muted)' }}>
                لم تتم إضافة دروس منشورة لهذا الكورس حتى الآن.
              </p>
            ) : (
              sections.map((section) => (
                <div
                  key={section.id}
                  style={{
                    padding: 18,
                    marginTop: 15,
                    border: '1px solid var(--border)',
                    borderRadius: 12
                  }}
                >
                  <h3>{section.title}</h3>

                  {section.description && (
                    <p style={{ color: 'var(--muted)' }}>
                      {section.description}
                    </p>
                  )}

                  {section.lessons.map((lesson) => (
                    <div
                      key={lesson.id}
                      style={{
                        padding: 12,
                        marginTop: 8,
                        background: 'var(--soft)',
                        borderRadius: 8
                      }}
                    >
                      <strong>{lesson.title}</strong>
                      {lesson.duration_seconds > 0 && (
                        <span style={{ color: 'var(--muted)', marginRight: 10 }}>
                          {Math.ceil(lesson.duration_seconds / 60)} دقيقة
                        </span>
                      )}
                      {lesson.description && (
                        <p style={{ color: 'var(--muted)', marginBottom: 0 }}>
                          {lesson.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ))
            )}
          </section>
        )}
      </section>
    </main>
  );
}
