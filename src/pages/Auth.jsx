import React, { useEffect, useState } from 'react';
import ThemeToggle from '../components/ThemeToggle';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import heroImage from '../assets/hero.png';
import {
  UserRound, Phone, Mail, LockKeyhole,
  GraduationCap, Users
} from 'lucide-react';

export default function Auth() {
  const path = useLocation().pathname;
  const navigate = useNavigate();

  const register = path === '/register';
  const forgot = path === '/forgot-password';
  const updatePassword = path === '/update-password';

  const [nameParts, setNameParts] = useState({
    first: '', second: '', third: '', last: ''
  });
  const [accountType, setAccountType] = useState('student');
  const [grade, setGrade] = useState('الصف الأول الثانوي');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [recoveryReady, setRecoveryReady] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fullName = Object.values(nameParts).join(' ').trim();

  function updateName(field, value) {
    setNameParts(previous => ({ ...previous, [field]: value }));
  }

  useEffect(() => {
    if (!updatePassword || !supabase) return;

    let active = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      setRecoveryReady(Boolean(data.session));
      if (error) setError(error.message);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (active && (event === 'PASSWORD_RECOVERY' || session)) {
          setRecoveryReady(true);
        }
      }
    );

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [updatePassword]);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!supabase) {
      setError('إعدادات الاتصال بقاعدة البيانات غير مكتملة.');
      return;
    }

    setBusy(true);

    try {
      if (forgot) {
        if (!email.trim()) throw new Error('اكتب بريدك الإلكتروني أولاً.');

        const { error } = await supabase.auth.resetPasswordForEmail(
          email.trim(),
          {
            redirectTo: `${window.location.origin}/update-password`
          }
        );

        if (error) throw error;

        setSuccess('تم إرسال رابط الاستعادة. افحص بريدك الإلكتروني ومجلد Spam.');
      } else if (updatePassword) {
        if (!recoveryReady) {
          throw new Error('افتح رابط استعادة كلمة المرور من البريد أولاً.');
        }

        if (password.length < 8) {
          throw new Error('كلمة المرور يجب ألا تقل عن 8 أحرف.');
        }

        if (password !== confirmPassword) {
          throw new Error('كلمتا المرور غير متطابقتين.');
        }

        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;

        await supabase.auth.signOut();
        setSuccess('تم تغيير كلمة المرور بنجاح. يمكنك تسجيل الدخول الآن.');
      } else if (register) {
        if (Object.values(nameParts).some(part => !part.trim())) {
          throw new Error('من فضلك اكتب الاسم الرباعي بالكامل.');
        }

        if (!phone.trim()) {
          throw new Error('من فضلك اكتب رقم الهاتف.');
        }

        if (accountType === 'student' && !grade) {
          throw new Error('من فضلك اختر الصف الدراسي.');
        }

        if (password.length < 8) {
          throw new Error('كلمة المرور يجب ألا تقل عن 8 أحرف.');
        }

        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName,
              phone: phone.trim(),
              account_type: accountType,
              grade: accountType === 'student' ? grade : null
            }
          }
        });

        if (error) throw error;

        setSuccess(
          data.session
            ? 'تم إنشاء الحساب بنجاح!'
            : 'تم إنشاء الحساب. افحص بريدك الإلكتروني لتأكيد الحساب.'
        );
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });

        if (error) throw error;

        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', data.user.id)
          .maybeSingle();

        if (profileError) throw profileError;

        const destinations = {
          admin: '/admin',
          student: '/student',
          parent: '/parent',
          teacher: '/teacher'
        };

        const destination = destinations[profile?.role];

        if (!destination) {
          await supabase.auth.signOut();
          throw new Error('حسابك لا يحتوي على صلاحية صالحة للدخول.');
        }

        navigate(destination, { replace: true });
      }
    } catch (err) {
      setError(err.message || 'حدث خطأ. حاول مرة أخرى.');
    } finally {
      setBusy(false);
    }
  }

  const title = forgot
    ? 'استعادة كلمة المرور'
    : updatePassword
      ? 'إنشاء كلمة مرور جديدة'
      : register
        ? 'سجل معانا !'
        : 'مرحباً بعودتك';

  return (
    <main className="mindora-auth" dir="rtl">
      <style>{`
        .mindora-auth, .mindora-auth * { box-sizing:border-box; }

        .mindora-auth {
          min-height:100vh;
          padding:18px 5%;
          background:var(--background);
          color:var(--text);
          font-family:Cairo,Arial,sans-serif;
        }

        .ma-navbar {
          height:76px;
          max-width:1400px;
          margin:0 auto 22px;
          display:grid;
          grid-template-columns:1fr 1fr 1fr;
          align-items:center;
          position:relative;
        }

        .ma-nav-actions {
          display:flex;
          align-items:center;
          gap:10px;
        }

        .ma-nav-btn {
          display:inline-flex;
          align-items:center;
          justify-content:center;
          padding:9px 20px;
          border-radius:12px;
          font-size:13px;
          font-weight:800;
          text-decoration:none;
          transition:.25s;
        }

        .ma-nav-login {
          border:1px solid var(--primary);
          color:var(--primary);
          background:transparent;
        }

        .ma-nav-register {
          background:var(--secondary);
          color:white;
          border:1px solid var(--secondary);
        }

        .ma-nav-btn:hover { transform:translateY(-2px); }

        .ma-nav-brand {
          position:absolute;
          left:50%;
          transform:translateX(-50%);
          display:flex;
          justify-content:center;
        }

        .ma-brand-image {
          width:145px;
          height:65px;
          object-fit:contain;
        }

        .ma-nav-theme {
          display:flex;
          justify-content:flex-start;
          align-items:center;
        }

        .ma-layout {
          width:100%;
          max-width:1400px;
          min-height:690px;
          margin:auto;
          display:grid;
          grid-template-columns:1fr 1fr;
          background:var(--surface);
          border:1px solid var(--border);
          border-radius:28px;
          overflow:hidden;
          box-shadow:var(--shadow);
        }

        .ma-visual {
          position:relative;
          min-height:690px;
          overflow:hidden;
          display:flex;
          align-items:flex-end;
          padding:45px;
          background:var(--primary-dark);
        }

        .ma-visual > img.ma-hero {
          position:absolute;
          inset:0;
          width:100%;
          height:100%;
          object-fit:cover;
        }

        .ma-visual:after {
          content:"";
          position:absolute;
          inset:0;
          background:linear-gradient(
            0deg,
            rgba(6,35,27,.88) 0%,
            rgba(6,35,27,.35) 48%,
            rgba(6,35,27,.08) 100%
          );
        }

        .ma-visual-content {
          position:relative;
          z-index:2;
          color:white;
          max-width:480px;
        }

        .ma-coach-badge {
          display:inline-flex;
          padding:9px 17px;
          border-radius:30px;
          background:var(--secondary);
          color:white;
          font-size:12px;
          font-weight:900;
          margin-bottom:17px;
        }

        .ma-visual-content h2 {
          font-size:clamp(25px,3vw,38px);
          line-height:1.6;
          margin:0 0 10px;
          font-weight:900;
        }

        .ma-visual-content p {
          color:#f3f5ed;
          font-size:14px;
          line-height:2;
          margin:0;
        }

        .ma-corner-logo {
          position:absolute;
          z-index:3;
          top:25px;
          left:25px;
          width:58px;
          height:58px;
          border-radius:50%;
          padding:7px;
          background:#fff;
          object-fit:contain;
          box-shadow:0 5px 20px #0003;
        }

        .ma-form-side {
          display:flex;
          align-items:center;
          justify-content:center;
          padding:35px 7%;
        }

        .ma-card {
          width:100%;
          max-width:500px;
        }

        .ma-head { margin-bottom:22px; }

        .ma-head h1 {
          color:var(--text);
          font-size:29px;
          font-weight:900;
          margin:0 0 7px;
        }

        .ma-head p {
          color:var(--muted);
          font-size:13px;
          line-height:1.9;
          margin:0;
        }

        .ma-tabs {
          display:grid;
          grid-template-columns:1fr 1fr;
          gap:7px;
          padding:6px;
          background:var(--background);
          border:1px solid var(--border);
          border-radius:14px;
          margin-bottom:22px;
        }

        .ma-tab {
          min-height:48px;
          border:0;
          border-radius:10px;
          background:transparent;
          color:var(--muted);
          font-family:inherit;
          font-size:13px;
          font-weight:800;
          cursor:pointer;
          display:flex;
          justify-content:center;
          align-items:center;
          gap:8px;
          transition:.2s;
        }

        .ma-tab.active {
          background:var(--surface);
          color:var(--primary);
          box-shadow:0 3px 12px #0000000c;
        }

        .ma-name-grid {
          display:grid;
          grid-template-columns:1fr 1fr;
          gap:13px;
        }

        .ma-label {
          display:block;
          margin:13px 0;
          font-size:12px;
          font-weight:800;
          color:var(--text);
        }

        .ma-input-wrap {
          position:relative;
          margin-top:7px;
        }

        .ma-input-icon {
          position:absolute;
          right:13px;
          top:50%;
          transform:translateY(-50%);
          color:var(--muted);
          pointer-events:none;
        }

        .ma-input {
          width:100%;
          height:49px;
          padding:0 42px 0 13px;
          border:1px solid var(--border);
          border-radius:11px;
          background:var(--background);
          color:var(--text);
          font-family:inherit;
          font-size:12px;
          outline:none;
          transition:.2s;
        }

        .ma-input:focus {
          border-color:var(--primary);
          box-shadow:0 0 0 3px var(--primary)18;
        }

        .ma-input.ma-select {
          appearance:auto;
          cursor:pointer;
        }

        .ma-button {
          width:100%;
          min-height:52px;
          margin-top:17px;
          border:0;
          border-radius:12px;
          background:var(--secondary);
          color:white;
          font-family:inherit;
          font-size:14px;
          font-weight:900;
          cursor:pointer;
          transition:.25s;
        }

        .ma-button:hover:not(:disabled) {
          transform:translateY(-2px);
          filter:brightness(.96);
        }

        .ma-button:disabled { opacity:.6;cursor:wait; }

        .ma-error,.ma-success {
          padding:11px 13px;
          border-radius:10px;
          font-size:12px;
          line-height:1.8;
          margin-top:13px;
        }

        .ma-error {
          background:var(--surface);
          color:var(--danger);
          border:1px solid var(--border);
        }

        .ma-success {
          background:var(--success-bg);
          color:var(--success);
        }

        .ma-links {
          margin-top:20px;
          text-align:center;
          font-size:12px;
          color:var(--muted);
        }

        .ma-links a,.ma-back {
          color:var(--primary);
          font-weight:900;
          text-decoration:none;
        }

        .ma-back {
          display:block;
          text-align:center;
          margin-top:16px;
          font-size:11px;
        }

        @media(max-width:850px) {
          .mindora-auth { padding:10px 14px 25px; }
          .ma-navbar { height:65px; margin-bottom:12px; }
          .ma-nav-btn { padding:8px 12px; font-size:11px; }
          .ma-brand-image { width:115px;height:55px; }
          .ma-layout {
            grid-template-columns:1fr;
            max-width:560px;
            min-height:0;
          }
          .ma-visual { display:none; }
          .ma-form-side { padding:35px 22px; }
          .ma-head h1 { font-size:25px; }
        }

        @media(max-width:430px) {
          .ma-navbar { grid-template-columns:1fr 1fr; }
          .ma-nav-brand { position:static;transform:none;grid-column:2;grid-row:1; }
          .ma-nav-actions { grid-column:1;grid-row:1; }
          .ma-nav-theme { display:none; }
          .ma-nav-btn { padding:8px 10px; }
          .ma-form-side { padding:28px 15px; }
          .ma-name-grid { gap:9px; }
          .ma-input { font-size:11px;padding-right:36px; }
        }
      `}</style>

      <header className="ma-navbar">
        <div className="ma-nav-actions">
          <Link to="/login" className="ma-nav-btn ma-nav-login">
            تسجيل الدخول
          </Link>
          <Link to="/register" className="ma-nav-btn ma-nav-register">
            حساب جديد
          </Link>
        </div>

        <Link to="/" className="ma-nav-brand">
          <img src="/voxm-horizontal.svg" alt="VOXM" className="ma-brand-image" />
        </Link>

        <div className="ma-nav-theme">
          <ThemeToggle inline />
        </div>
      </header>

      <div className="ma-layout">
        <section className="ma-visual">
          <img src={heroImage} alt="VOXM Learning" className="ma-hero" />
          <img src="/voxm-horizontal.svg" alt="VOXM" className="ma-corner-logo" />

          <div className="ma-visual-content">
            <span className="ma-coach-badge">معاك خطوة بخطوة نحو النجاح</span>
            <h2>ابدأ رحلتك التعليمية مع VOXM</h2>
            <p>
              تعلم، تطور، وحقق أهدافك التعليمية في مكان واحد.
              مستقبلك يبدأ بخطوة!
            </p>
          </div>
        </section>

        <section className="ma-form-side">
          <form className="ma-card" onSubmit={submit}>
            <div className="ma-head">
              <h1>{title}</h1>
              <p>
                {forgot
                  ? 'اكتب بريدك الإلكتروني لإرسال رابط استعادة كلمة المرور'
                  : updatePassword
                    ? 'اختر كلمة مرور جديدة لحسابك'
                    : register
                      ? 'ادخل بياناتك بشكل صحيح للحصول على أفضل تجربة'
                      : 'سجل الدخول لمتابعة رحلتك التعليمية'}
              </p>
            </div>

            {register && (
              <>
                <div className="ma-tabs">
                  <button
                    type="button"
                    className={`ma-tab ${accountType === 'student' ? 'active' : ''}`}
                    onClick={() => setAccountType('student')}
                  >
                    <GraduationCap size={18} />
                    حساب طالب
                  </button>

                  <button
                    type="button"
                    className={`ma-tab ${accountType === 'parent' ? 'active' : ''}`}
                    onClick={() => setAccountType('parent')}
                  >
                    <Users size={18} />
                    حساب ولي أمر
                  </button>
                </div>

                {accountType === 'student' && (
                  <label className="ma-label">
                    الصف الدراسي
                    <div className="ma-input-wrap">
                      <GraduationCap className="ma-input-icon" size={17} />
                      <select
                        className="ma-input ma-select"
                        value={grade}
                        onChange={e => setGrade(e.target.value)}
                        required
                      >
                        <option value="الصف الأول الثانوي">الصف الأول الثانوي</option>
                        <option value="الصف الثاني الثانوي">الصف الثاني الثانوي</option>
                        <option value="الصف الثالث الثانوي">الصف الثالث الثانوي</option>
                      </select>
                    </div>
                  </label>
                )}

                <div className="ma-name-grid">
                  <label className="ma-label">
                    الاسم الأول
                    <div className="ma-input-wrap">
                      <UserRound className="ma-input-icon" size={17} />
                      <input
                        className="ma-input"
                        value={nameParts.first}
                        onChange={e => updateName('first', e.target.value)}
                        placeholder="الاسم الأول"
                        autoComplete="given-name"
                        required
                      />
                    </div>
                  </label>

                  <label className="ma-label">
                    الاسم الثاني
                    <div className="ma-input-wrap">
                      <UserRound className="ma-input-icon" size={17} />
                      <input
                        className="ma-input"
                        value={nameParts.second}
                        onChange={e => updateName('second', e.target.value)}
                        placeholder="الاسم الثاني"
                        required
                      />
                    </div>
                  </label>

                  <label className="ma-label">
                    الاسم الثالث
                    <div className="ma-input-wrap">
                      <UserRound className="ma-input-icon" size={17} />
                      <input
                        className="ma-input"
                        value={nameParts.third}
                        onChange={e => updateName('third', e.target.value)}
                        placeholder="الاسم الثالث"
                        required
                      />
                    </div>
                  </label>

                  <label className="ma-label">
                    اسم العائلة
                    <div className="ma-input-wrap">
                      <UserRound className="ma-input-icon" size={17} />
                      <input
                        className="ma-input"
                        value={nameParts.last}
                        onChange={e => updateName('last', e.target.value)}
                        placeholder="اسم العائلة"
                        autoComplete="family-name"
                        required
                      />
                    </div>
                  </label>
                </div>

                <label className="ma-label">
                  رقم الهاتف
                  <div className="ma-input-wrap">
                    <Phone className="ma-input-icon" size={17} />
                    <input
                      className="ma-input"
                      type="tel"
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      placeholder="01xxxxxxxxx"
                      autoComplete="tel"
                      required
                    />
                  </div>
                </label>
              </>
            )}

            {!updatePassword && (
              <label className="ma-label">
                البريد الإلكتروني
                <div className="ma-input-wrap">
                  <Mail className="ma-input-icon" size={17} />
                  <input
                    className="ma-input"
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="example@email.com"
                    autoComplete="email"
                    required
                  />
                </div>
              </label>
            )}

            {!forgot && (
              <label className="ma-label">
                {updatePassword ? 'كلمة المرور الجديدة' : 'كلمة المرور'}
                <div className="ma-input-wrap">
                  <LockKeyhole className="ma-input-icon" size={17} />
                  <input
                    className="ma-input"
                    type="password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="8 أحرف على الأقل"
                    minLength={8}
                    autoComplete={updatePassword ? 'new-password' : 'current-password'}
                    required
                  />
                </div>
              </label>
            )}

            {updatePassword && (
              <label className="ma-label">
                تأكيد كلمة المرور الجديدة
                <div className="ma-input-wrap">
                  <LockKeyhole className="ma-input-icon" size={17} />
                  <input
                    className="ma-input"
                    type="password"
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="أعد كتابة كلمة المرور"
                    minLength={8}
                    required
                  />
                </div>
              </label>
            )}

            {updatePassword && !recoveryReady && (
              <div className="ma-error">
                افتح رابط الاستعادة الذي وصلك في البريد الإلكتروني أولاً.
              </div>
            )}

            {error && <div className="ma-error">{error}</div>}
            {success && <div className="ma-success">{success}</div>}

            <button
              className="ma-button"
              disabled={busy || (updatePassword && !recoveryReady)}
            >
              {busy
                ? 'جارٍ التنفيذ...'
                : forgot
                  ? 'إرسال رابط الاستعادة'
                  : updatePassword
                    ? 'حفظ كلمة المرور الجديدة'
                    : register
                      ? 'إنشاء الحساب'
                      : 'تسجيل الدخول'}
            </button>

            <div className="ma-links">
              {forgot || updatePassword ? (
                <Link to="/login">العودة لتسجيل الدخول</Link>
              ) : (
                <>
                  {!register && (
                    <div style={{ marginBottom: 12 }}>
                      <Link to="/forgot-password">نسيت كلمة المرور؟</Link>
                    </div>
                  )}
                  {register ? 'لديك حساب بالفعل؟ ' : 'ليس لديك حساب؟ '}
                  <Link to={register ? '/login' : '/register'}>
                    {register ? 'تسجيل الدخول' : 'إنشاء حساب'}
                  </Link>
                </>
              )}
            </div>

            <Link to="/" className="ma-back">العودة إلى الرئيسية</Link>
          </form>
        </section>
      </div>
    </main>
  );
}
