import React, { useEffect, useState } from 'react';
import PaymentsTable from '../components/PaymentsTable';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import ThemeToggle from '../components/ThemeToggle';
import {
  House, Users, ChartNoAxesCombined, CreditCard,
  UserRound, Bell, LogOut, GraduationCap,
  BookOpen, ClipboardList, ChevronLeft,
  ShieldCheck, CircleHelp, Sparkles
} from 'lucide-react';

const tabs = [
  { id: 'home', label: 'الرئيسية', icon: House },
  { id: 'children', label: 'الأبناء', icon: Users },
  { id: 'reports', label: 'التقارير', icon: ChartNoAxesCombined },
  { id: 'payments', label: 'المدفوعات', icon: CreditCard },
  { id: 'profile', label: 'حسابي', icon: UserRound }
];

export default function ParentDashboard() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('home');
  const [parent, setParent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadParent() {
      try {
        const { data: authData, error: authError } =
          await supabase.auth.getUser();

        if (authError) throw authError;

        const user = authData.user;

        if (!user) {
          navigate('/login', { replace: true });
          return;
        }

        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('full_name, role, phone, created_at')
          .eq('id', user.id)
          .single();

        if (profileError) throw profileError;

        if (profile.role !== 'parent') {
          const destinations = {
            admin: '/admin',
            student: '/student',
            teacher: '/teacher'
          };

          navigate(destinations[profile.role] || '/login', {
            replace: true
          });
          return;
        }

        if (!active) return;

        setParent({
          id: user.id,
          email: user.email,
          name: profile.full_name || 'ولي أمر',
          phone: profile.phone || 'لم يتم إضافة رقم الهاتف',
          createdAt: profile.created_at
        });
      } catch (err) {
        if (active) setError(err.message || 'تعذر تحميل الحساب.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadParent();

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

  if (loading) {
    return (
      <div className="pd-loading" dir="rtl">
        <div className="pd-loader-icon"><GraduationCap size={28} /></div>
        <strong>جاري تجهيز لوحة ولي الأمر</strong>
        <span>MANDORA · LEARN · GROW · ACHIEVE</span>
      </div>
    );
  }

  if (!parent) {
    return (
      <div className="pd-loading" dir="rtl">
        <p>{error || 'تعذر الوصول إلى الحساب.'}</p>
        <Link to="/login">العودة لتسجيل الدخول</Link>
      </div>
    );
  }

  const firstName = parent.name.split(' ')[0];

  function renderContent() {
    if (activeTab === 'children') {
      return (
        <>
          <div className="pd-section-heading">
            <div>
              <h2>أبنائي</h2>
              <p>تابع حسابات أبنائك ومستواهم الدراسي</p>
            </div>
            <span className="pd-count">0 أبناء</span>
          </div>

          <div className="pd-empty-card">
            <div className="pd-empty-icon"><Users size={32} /></div>
            <h3>لم يتم ربط أي طالب حتى الآن</h3>
            <p>
              بعد ربط حساب الطالب بحسابك، ستظهر هنا بياناته
              وكورساتـه ونتائجه وتقاريره الدراسية.
            </p>
            <div className="pd-info-note">
              <ShieldCheck size={19} />
              <span>لا يمكن عرض بيانات أي طالب دون موافقته وإتمام الربط الآمن.</span>
            </div>
            <button className="pd-primary-btn" onClick={() => setActiveTab('home')}>
              العودة للرئيسية
            </button>
          </div>
        </>
      );
    }

    if (activeTab === 'reports') {
      return (
        <>
          <div className="pd-section-heading">
            <div>
              <h2>التقارير الدراسية</h2>
              <p>متابعة الأداء والنتائج والتقدم الدراسي</p>
            </div>
          </div>
          <div className="pd-empty-card">
            <div className="pd-empty-icon"><ChartNoAxesCombined size={32} /></div>
            <h3>التقارير ستظهر هنا</h3>
            <p>ستتمكن من متابعة نتائج الامتحانات والحضور والواجبات بعد ربط حساب ابنك.</p>
          </div>
        </>
      );
    }

    if (activeTab === 'payments') {
      return (
        <>
          <div className="pd-section-heading">
            <div>
              <h2>المدفوعات</h2>
              <p>مراجعة مشتريات الكورسات وسجل الدفع</p>
            </div>
          </div>
          <PaymentsTable
            payments={[]}
            variant="student"
            currencyLabel="جنيه"
            emptyMessage="ستظهر عمليات الدفع الخاصة بالأبناء المرتبطين بحسابك هنا بعد ربط حساباتهم."
          />
        </>
      );
    }

    if (activeTab === 'profile') {
      return (
        <>
          <div className="pd-section-heading">
            <div>
              <h2>حسابي الشخصي</h2>
              <p>بيانات حساب ولي الأمر</p>
            </div>
          </div>

          <div className="pd-profile-card">
            <div className="pd-avatar"><UserRound size={34} /></div>
            <h3>{parent.name}</h3>
            <span className="pd-role">ولي أمر · MANDORA</span>

            <div className="pd-profile-details">
              <div><span>البريد الإلكتروني</span><strong>{parent.email}</strong></div>
              <div><span>رقم الهاتف</span><strong>{parent.phone}</strong></div>
              <div>
                <span>تاريخ إنشاء الحساب</span>
                <strong>
                  {parent.createdAt
                    ? new Date(parent.createdAt).toLocaleDateString('ar-EG')
                    : 'غير متاح'}
                </strong>
              </div>
            </div>

            <button className="pd-logout-btn" onClick={logout}>
              <LogOut size={17} /> تسجيل الخروج
            </button>
          </div>
        </>
      );
    }

    return (
      <>
        <section className="pd-welcome">
          <div>
            <span className="pd-eyebrow"><Sparkles size={15} /> مساحة ولي الأمر</span>
            <h1>أهلاً بك، {firstName} 👋</h1>
            <p>تابع رحلة أبنائك التعليمية وكن جزءًا من نجاحهم.</p>
          </div>
          <div className="pd-welcome-icon"><GraduationCap size={43} /></div>
        </section>

        <section className="pd-stats">
          <article className="pd-stat-card">
            <div className="pd-stat-icon green"><Users size={21} /></div>
            <span>الأبناء المرتبطون</span>
            <strong>0</strong>
            <small>حسابات مرتبطة</small>
          </article>
          <article className="pd-stat-card">
            <div className="pd-stat-icon orange"><BookOpen size={21} /></div>
            <span>الكورسات</span>
            <strong>—</strong>
            <small>بعد ربط الأبناء</small>
          </article>
          <article className="pd-stat-card">
            <div className="pd-stat-icon green"><ClipboardList size={21} /></div>
            <span>الامتحانات</span>
            <strong>—</strong>
            <small>بعد ربط الأبناء</small>
          </article>
          <article className="pd-stat-card">
            <div className="pd-stat-icon orange"><ChartNoAxesCombined size={21} /></div>
            <span>التقدم الدراسي</span>
            <strong>—</strong>
            <small>بعد ربط الأبناء</small>
          </article>
        </section>

        <section className="pd-section-heading">
          <div>
            <h2>إدارة الأبناء</h2>
            <p>ابدأ بربط حساب الطالب لمتابعة رحلته التعليمية</p>
          </div>
          <button className="pd-text-btn" onClick={() => setActiveTab('children')}>
            عرض الكل <ChevronLeft size={16} />
          </button>
        </section>

        <section className="pd-feature-card">
          <div className="pd-feature-icon"><Users size={27} /></div>
          <div className="pd-feature-copy">
            <h3>اربط حساب ابنك</h3>
            <p>اربط حساب الطالب بحساب ولي الأمر لتتمكن من متابعة نتائجه وكورساتـه وتقاريره.</p>
            <button className="pd-primary-btn" onClick={() => setActiveTab('children')}>
              إدارة الأبناء <ChevronLeft size={16} />
            </button>
          </div>
          <div className="pd-feature-decoration"><GraduationCap size={72} /></div>
        </section>

        <section className="pd-section-heading">
          <div>
            <h2>خدمات MANDORA</h2>
            <p>كل ما تحتاجه لمتابعة تعليم أبنائك</p>
          </div>
        </section>

        <section className="pd-services">
          <button onClick={() => setActiveTab('reports')}>
            <span className="pd-service-icon green"><ChartNoAxesCombined /></span>
            <strong>التقارير والنتائج</strong>
            <small>تابع الأداء الدراسي</small>
            <ChevronLeft size={17} />
          </button>
          <button onClick={() => setActiveTab('payments')}>
            <span className="pd-service-icon orange"><CreditCard /></span>
            <strong>المدفوعات</strong>
            <small>راجع سجل العمليات</small>
            <ChevronLeft size={17} />
          </button>
          <button onClick={() => setActiveTab('profile')}>
            <span className="pd-service-icon green"><UserRound /></span>
            <strong>الملف الشخصي</strong>
            <small>إدارة بيانات حسابك</small>
            <ChevronLeft size={17} />
          </button>
        </section>

        <section className="pd-help-card">
          <div><CircleHelp size={22} /></div>
          <span><strong>تحتاج إلى مساعدة؟</strong><small>فريق MANDORA هنا لمساعدتك.</small></span>
          <ChevronLeft size={18} />
        </section>
      </>
    );
  }

  return (
    <div className="pd-app" dir="rtl">
      <style>{`
        .pd-app,.pd-app *{box-sizing:border-box}
        .pd-app{
          min-height:100vh;padding:25px 4% 110px;
          background:var(--background);color:var(--text);
          font-family:Cairo,Arial,sans-serif;
        }
        .pd-loading{
          min-height:100vh;display:flex;flex-direction:column;
          align-items:center;justify-content:center;gap:14px;
          background:var(--background);color:var(--text);
          font-family:Cairo,Arial,sans-serif;
        }
        .pd-loading span{font-size:10px;letter-spacing:2px;color:var(--muted)}
        .pd-loader-icon{
          width:65px;height:65px;border-radius:22px;
          display:grid;place-items:center;background:var(--soft);
          color:var(--primary);animation:pdFloat 1.8s ease-in-out infinite;
        }
        @keyframes pdFloat{50%{transform:translateY(-6px)}}
        .pd-header{
          max-width:1350px;margin:0 auto 28px;
          display:flex;align-items:center;justify-content:space-between;gap:20px;
        }
        .pd-brand{display:flex;align-items:center;gap:12px;text-decoration:none;color:var(--text)}
        .pd-brand img{width:125px;height:55px;object-fit:contain}
        .pd-header-actions{display:flex;align-items:center;gap:13px}
        .pd-icon-btn{
          width:43px;height:43px;border-radius:50%;
          display:grid;place-items:center;border:1px solid var(--border);
          background:var(--surface);color:var(--primary);cursor:pointer;
        }
        .pd-account-chip{
          display:flex;align-items:center;gap:10px;
          padding:7px 14px 7px 17px;border:1px solid var(--border);
          background:var(--surface);border-radius:30px;
        }
        .pd-mini-avatar{
          width:34px;height:34px;border-radius:50%;display:grid;
          place-items:center;background:var(--soft);color:var(--primary);
        }
        .pd-account-chip strong{font-size:12px}
        .pd-account-chip small{display:block;color:var(--muted);font-size:10px}
        .pd-container{max-width:1350px;margin:auto}
        .pd-welcome{
          position:relative;overflow:hidden;min-height:205px;
          padding:32px 38px;border-radius:25px;
          display:flex;align-items:center;justify-content:space-between;
          background:linear-gradient(115deg,var(--primary-dark),var(--primary));
          color:white;box-shadow:0 16px 35px #064e3b20;
        }
        .pd-welcome:after{
          content:"";position:absolute;width:250px;height:250px;
          border:1px solid #ffffff25;border-radius:50%;
          left:12%;top:-100px;box-shadow:0 0 0 35px #ffffff09,0 0 0 70px #ffffff06;
        }
        .pd-eyebrow{display:inline-flex;align-items:center;gap:7px;color:#d1fae5;font-size:12px;font-weight:800}
        .pd-welcome h1{font-size:clamp(24px,3vw,34px);margin:13px 0 6px;font-weight:900}
        .pd-welcome p{margin:0;color:#e3f5eb;font-size:13px}
        .pd-welcome-icon{
          width:100px;height:100px;border-radius:30px;
          display:grid;place-items:center;background:#ffffff18;
          border:1px solid #ffffff30;color:#fff;z-index:1;
        }
        .pd-stats{
          display:grid;grid-template-columns:repeat(4,minmax(0,1fr));
          gap:16px;margin:22px 0 35px;
        }
        .pd-stat-card{
          padding:21px;border:1px solid var(--border);
          border-radius:20px;background:var(--surface);
          display:flex;flex-direction:column;gap:8px;
          box-shadow:0 7px 22px #00000006;
        }
        .pd-stat-icon,.pd-service-icon{
          width:43px;height:43px;border-radius:14px;
          display:grid;place-items:center;
        }
        .pd-stat-icon.green,.pd-service-icon.green{background:var(--soft);color:var(--primary)}
        .pd-stat-icon.orange,.pd-service-icon.orange{background:color-mix(in srgb,var(--secondary) 14%,var(--surface));color:var(--secondary)}
        .pd-stat-card>span{font-size:12px;color:var(--muted);font-weight:700}
        .pd-stat-card strong{font-size:27px;color:var(--text)}
        .pd-stat-card small{font-size:10px;color:var(--muted)}
        .pd-section-heading{
          display:flex;align-items:center;justify-content:space-between;
          gap:15px;margin:32px 0 17px;
        }
        .pd-section-heading h2{font-size:19px;margin:0 0 5px;font-weight:900}
        .pd-section-heading p{font-size:11px;color:var(--muted);margin:0}
        .pd-count{font-size:11px;color:var(--primary);background:var(--soft);padding:8px 13px;border-radius:30px}
        .pd-text-btn{
          display:flex;align-items:center;gap:3px;border:0;background:none;
          color:var(--primary);font-family:inherit;font-size:12px;font-weight:900;cursor:pointer;
        }
        .pd-feature-card{
          position:relative;overflow:hidden;display:flex;align-items:center;gap:20px;
          padding:25px 28px;border:1px solid var(--border);
          border-radius:22px;background:var(--surface);
        }
        .pd-feature-icon{
          width:60px;height:60px;flex:0 0 60px;border-radius:19px;
          display:grid;place-items:center;background:var(--soft);color:var(--primary);
        }
        .pd-feature-copy{position:relative;z-index:1;max-width:600px}
        .pd-feature-copy h3{margin:0 0 7px;font-size:16px}
        .pd-feature-copy p{margin:0 0 15px;color:var(--muted);font-size:12px;line-height:1.9}
        .pd-primary-btn{
          display:inline-flex;align-items:center;justify-content:center;gap:8px;
          min-height:42px;padding:0 17px;border:0;border-radius:12px;
          background:var(--secondary);color:white;font-family:inherit;
          font-size:12px;font-weight:900;cursor:pointer;transition:.2s;
        }
        .pd-primary-btn:hover{transform:translateY(-2px)}
        .pd-feature-decoration{
          position:absolute;left:45px;bottom:-23px;color:var(--soft);opacity:.8;
        }
        .pd-services{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:15px}
        .pd-services button{
          position:relative;display:flex;flex-direction:column;align-items:flex-start;
          gap:10px;padding:20px;border:1px solid var(--border);
          border-radius:19px;background:var(--surface);color:var(--text);
          text-align:right;font-family:inherit;cursor:pointer;transition:.2s;
        }
        .pd-services button:hover{transform:translateY(-3px);box-shadow:0 12px 25px #0000000b}
        .pd-services button>strong{font-size:13px}
        .pd-services button>small{font-size:11px;color:var(--muted)}
        .pd-services button>svg{position:absolute;left:16px;top:50%;color:var(--muted)}
        .pd-help-card{
          display:flex;align-items:center;gap:13px;margin-top:20px;
          padding:17px 20px;border-radius:17px;
          background:color-mix(in srgb,var(--soft) 65%,var(--surface));
          color:var(--primary);
        }
        .pd-help-card span{flex:1}
        .pd-help-card strong,.pd-help-card small{display:block}
        .pd-help-card strong{font-size:12px}
        .pd-help-card small{font-size:10px;color:var(--muted);margin-top:4px}
        .pd-empty-card,.pd-profile-card{
          max-width:760px;margin:0 auto;padding:35px;
          border:1px solid var(--border);border-radius:24px;
          background:var(--surface);text-align:center;
          box-shadow:0 10px 30px #00000008;
        }
        .pd-empty-icon{
          width:75px;height:75px;border-radius:24px;margin:0 auto 17px;
          display:grid;place-items:center;background:var(--soft);color:var(--primary);
        }
        .pd-empty-card h3{font-size:18px;margin:0 0 9px}
        .pd-empty-card p{max-width:480px;margin:0 auto 18px;color:var(--muted);font-size:12px;line-height:2}
        .pd-info-note{
          display:flex;align-items:center;justify-content:center;gap:9px;
          max-width:510px;margin:0 auto 20px;padding:13px;
          border-radius:13px;background:var(--background);color:var(--primary);
          font-size:11px;line-height:1.8;
        }
        .pd-profile-card{max-width:600px}
        .pd-avatar{
          width:76px;height:76px;margin:0 auto 13px;border-radius:26px;
          display:grid;place-items:center;background:var(--soft);color:var(--primary);
        }
        .pd-profile-card h3{margin:0 0 5px;font-size:20px}
        .pd-role{font-size:11px;color:var(--primary);font-weight:800}
        .pd-profile-details{margin:25px 0;text-align:right}
        .pd-profile-details div{
          display:flex;justify-content:space-between;gap:15px;
          padding:14px 0;border-bottom:1px solid var(--border);
        }
        .pd-profile-details span{font-size:11px;color:var(--muted)}
        .pd-profile-details strong{font-size:11px;overflow-wrap:anywhere}
        .pd-logout-btn{
          display:inline-flex;align-items:center;justify-content:center;gap:9px;
          padding:12px 22px;border:1px solid var(--border);border-radius:13px;
          background:var(--background);color:var(--secondary);
          font-family:inherit;font-weight:900;cursor:pointer;
        }
        .pd-bottom-nav{display:none}
        @media(max-width:850px){
          .pd-app{padding:16px 16px 105px}
          .pd-stats{grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}
          .pd-stat-card{padding:16px}
          .pd-services{grid-template-columns:1fr}
          .pd-welcome{padding:25px;min-height:180px}
          .pd-welcome-icon{width:72px;height:72px;border-radius:23px}
        }
        @media(max-width:600px){
          .pd-app{padding:12px 12px 105px}
          .pd-header{margin-bottom:17px}
          .pd-brand img{width:105px;height:47px}
          .pd-account-chip{padding:5px 9px}
          .pd-account-chip strong{font-size:10px}
          .pd-account-chip small{font-size:9px}
          .pd-icon-btn{width:38px;height:38px}
          .pd-welcome{min-height:165px;padding:21px 18px;border-radius:21px}
          .pd-welcome h1{font-size:23px}
          .pd-welcome p{font-size:11px;max-width:230px;line-height:1.9}
          .pd-welcome-icon{width:58px;height:58px;border-radius:19px}
          .pd-welcome-icon svg{width:30px}
          .pd-stats{margin:15px 0 27px}
          .pd-stat-card{padding:14px;border-radius:17px}
          .pd-stat-card strong{font-size:23px}
          .pd-section-heading h2{font-size:16px}
          .pd-section-heading p{font-size:10px}
          .pd-feature-card{padding:18px 15px;gap:12px}
          .pd-feature-icon{width:45px;height:45px;flex-basis:45px}
          .pd-feature-copy h3{font-size:14px}
          .pd-feature-copy p{font-size:11px}
          .pd-feature-decoration{display:none}
          .pd-bottom-nav{
            position:fixed;z-index:50;bottom:12px;left:12px;right:12px;
            display:grid;grid-template-columns:repeat(5,1fr);gap:3px;
            padding:9px 5px calc(9px + env(safe-area-inset-bottom));
            border:1px solid color-mix(in srgb,var(--border) 75%,transparent);
            border-radius:23px;
            background:color-mix(in srgb,var(--surface) 88%,transparent);
            backdrop-filter:blur(22px);-webkit-backdrop-filter:blur(22px);
            box-shadow:0 10px 35px #00000016;
          }
          .pd-bottom-nav button{
            min-width:0;display:flex;flex-direction:column;align-items:center;
            justify-content:center;gap:5px;padding:7px 1px;border:0;
            border-radius:14px;background:transparent;color:var(--muted);
            font-family:inherit;font-size:9px;font-weight:800;cursor:pointer;
          }
          .pd-bottom-nav button.active{
            background:var(--soft);color:var(--primary);
          }
          .pd-bottom-nav button svg{width:19px;height:19px}
          .pd-empty-card,.pd-profile-card{padding:24px 16px}
          .pd-profile-details div{flex-direction:column;gap:5px}
        }
        @media(prefers-reduced-motion:reduce){
          .pd-app *{animation:none!important;transition:none!important}
        }
      `}</style>

      <header className="pd-header">
        <Link to="/" className="pd-brand">
          <img src="/voxm-horizontal.svg" alt="VOXM" />
        </Link>

        <div className="pd-header-actions">
          <button className="pd-icon-btn" title="الإشعارات" aria-label="الإشعارات">
            <Bell size={19} />
          </button>
          <ThemeToggle inline />
          <div className="pd-account-chip">
            <div className="pd-mini-avatar"><UserRound size={17} /></div>
            <div><strong>{firstName}</strong><small>ولي أمر</small></div>
          </div>
        </div>
      </header>

      <main className="pd-container">
        {error && <div className="pd-error">{error}</div>}
        {renderContent()}
      </main>

      <nav className="pd-bottom-nav" aria-label="التنقل الرئيسي">
        {tabs.map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              className={activeTab === tab.id ? 'active' : ''}
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
