
import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';

const formatDate = (value) => {
  if (!value) return 'غير محدد';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'غير محدد';

  return new Intl.DateTimeFormat('ar-EG', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(date);
};

export default function Courses() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedGrade = searchParams.get('grade') || '';
  const validGrades = ['الصف الأول الثانوي', 'الصف الثاني الثانوي', 'الصف الثالث الثانوي'];
  const selectedGrade = validGrades.includes(requestedGrade) ? requestedGrade : '';

  const [courses, setCourses] = useState([]);
  const [grade, setGrade] = useState('');
  const [role, setRole] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const { data: userData, error: userError } =
          await supabase.auth.getSession();

        if (userError) throw userError;

        let currentRole = 'guest';
        let currentGrade = '';

        if (userData.session?.user) {
          const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .select('role, grade')
            .eq('id', userData.session?.user.id)
            .single();

          if (profileError) throw profileError;

          currentRole = profile.role || 'guest';
          currentGrade = profile.grade || '';

          if (currentRole === 'student' && !currentGrade) {
            throw new Error('Your school grade has not been set.');
          }
        }

        let query = supabase
          .from('courses')
          .select('*')
          .eq('is_published', true)
          .order('created_at', { ascending: false });

        const filterGrade = currentRole === 'student' ? currentGrade : selectedGrade;
        if (filterGrade) {
          query = query.eq('grade', filterGrade);
        }

        const { data, error: coursesError } = await query;

        if (coursesError) throw coursesError;
        if (!active) return;

        setRole(currentRole);
        setGrade(filterGrade);
        setCourses(data || []);

      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [navigate, selectedGrade]);

  const filtered = courses.filter(course =>
    (course.title || '').toLowerCase().includes(search.toLowerCase()) ||
    (course.subject || '').toLowerCase().includes(search.toLowerCase()) ||
    (course.teacher || '').toLowerCase().includes(search.toLowerCase())
  );

  const getCourseImage = (course) =>
    course.image_url ||
    course.thumbnail_url ||
    course.cover_image ||
    course.image ||
    '';

  const getOldPrice = (course) =>
    course.old_price ?? course.oldPrice ?? null;

  const getPublishedDate = (course) =>
    course.created_at || course.published_at;

  const getUpdatedDate = (course) =>
    course.updated_at || course.modified_at || course.created_at;

  return (
    <main dir="rtl" className="vox-courses-page">

      <style>{`
        .vox-courses-page {
          min-height: 100vh;
          background: var(--background);
          color: var(--text);
          font-family: Cairo, Arial, sans-serif;
        }

        .vox-courses-header {
          background: var(--surface);
          padding: 17px 6%;
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 1px solid var(--border);
        }

        .vox-course-card {
          min-width: 0;
          overflow: hidden;
          border-radius: 20px;
          background: var(--surface);
          border: 1px solid var(--border);
          box-shadow: 0 5px 20px rgba(0,0,0,.045);
          transition: transform .2s ease, box-shadow .2s ease;
        }

        .vox-course-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 13px 30px rgba(0,0,0,.09);
        }

        .vox-course-image {
          height: 190px;
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          background: var(--soft);
        }

        .vox-course-image img {
          width: 100%;
          height: 100%;
          object-fit: contain;
          display: block;
        }

        .vox-course-placeholder {
          font-size: 65px;
          color: var(--primary);
        }

        .vox-course-body {
          padding: 19px;
        }

        .vox-course-meta {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }

        .vox-course-price {
          display: flex;
          align-items: center;
          gap: 9px;
          margin: 15px 0;
          flex-wrap: wrap;
        }

        .vox-course-actions {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 9px;
          margin-top: 17px;
        }

        .vox-course-btn {
          min-height: 45px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 11px;
          text-decoration: none;
          font-family: inherit;
          font-size: 12px;
          font-weight: 900;
          transition: .2s ease;
        }

        .vox-course-enter {
          color: white;
          background: var(--primary);
        }

        .vox-course-enter:hover {
          filter: brightness(.9);
        }

        .vox-course-subscribe {
          color: white;
          background: var(--secondary);
        }

        .vox-course-subscribe:hover {
          filter: brightness(.93);
        }

        .vox-course-search {
          display: block;
          width: 100%;
          box-sizing: border-box;
          padding: 15px;
          border: 1px solid var(--border);
          border-radius: 13px;
          background: var(--surface);
          color: var(--text);
          font-family: inherit;
          outline: none;
        }

        .vox-course-search:focus {
          border-color: var(--primary);
          box-shadow: 0 0 0 3px rgba(5,150,105,.1);
        }

        @media(max-width: 480px) {
          .vox-course-image { height: 165px; }
          .vox-course-body { padding: 14px; }
          .vox-course-actions { grid-template-columns: 1fr; }
        }
      `}</style>

      <header className="vox-courses-header">
        <Link
          to="/"
          style={{
            fontSize: 23,
            fontWeight: 900,
            color: 'var(--primary)',
            textDecoration: 'none',
            direction: 'ltr'
          }}
        >
          VOXM
        </Link>

        <Link
          to={role === 'admin' ? '/admin' : role === 'guest' ? '/login' : '/student'}
          style={{
            color: 'var(--primary)',
            textDecoration: 'none',
            fontSize: 12,
            fontWeight: 800
          }}
        >
          العودة إلى لوحتي
        </Link>
      </header>

      <section style={{
        maxWidth: 1150,
        margin: 'auto',
        padding: '38px 18px'
      }}>

        <div style={{
          textAlign: 'center',
          marginBottom: 28
        }}>
          <small style={{
            color: 'var(--primary)',
            fontWeight: 900,
            letterSpacing: 2
          }}>
            VOXM ACADEMY
          </small>

          <h1 style={{
            fontSize: 30,
            margin: '9px 0',
            color: 'var(--text)'
          }}>
            {role === 'student'
              ? 'كورسات صفك الدراسي'
              : 'جميع الكورسات المنشورة'}
          </h1>

          <p style={{
            fontSize: 13,
            color: 'var(--muted)'
          }}>
            {role === 'student'
              ? `الصف الدراسي: ${grade}`
              : 'اكتشف جميع الكورسات المتاحة'}
          </p>
        </div>

        <input
          className="vox-course-search"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="ابحث باسم الكورس أو المادة أو المدرس..."
        />

        {loading && (
          <p style={{ textAlign: 'center', padding: 35 }}>
            جارٍ تحميل الكورسات...
          </p>
        )}

        {error && (
          <div style={{
            background: 'var(--danger-bg)',
            color: 'var(--danger)',
            padding: 15,
            borderRadius: 12,
            marginTop: 20
          }}>
            {error}
          </div>
        )}

        {!loading && !error && (
          <>
            <p style={{
              fontSize: 13,
              color: 'var(--muted)',
              margin: '20px 0'
            }}>
              عدد الكورسات: {filtered.length}
            </p>

            {filtered.length === 0 ? (
              <div style={{
                background: 'var(--surface)',
                padding: 35,
                borderRadius: 16,
                textAlign: 'center',
                color: 'var(--muted)'
              }}>
                لا توجد كورسات منشورة مطابقة لبحثك أو لصفك الدراسي.
              </div>
            ) : (
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))',
                gap: 20
              }}>
                {filtered.map(course => {
                  const image = getCourseImage(course);
                  const oldPrice = getOldPrice(course);

                  return (
                    <article
                      key={course.id}
                      className="vox-course-card"
                    >
                      <div className="vox-course-image">
                        {image ? (
                          <img
                            src={image}
                            alt={course.title || 'صورة الكورس'}
                            loading="lazy"
                            onError={e => {
                              e.currentTarget.style.display = 'none';
                              e.currentTarget.parentElement
                                .querySelector('.vox-course-placeholder')
                                .style.display = 'block';
                            }}
                          />
                        ) : null}

                        <span
                          className="vox-course-placeholder"
                          style={{ display: image ? 'none' : 'block' }}
                        >
                          {course.icon || '📚'}
                        </span>
                      </div>

                      <div className="vox-course-body">

                        <div className="vox-course-meta">
                          <small style={{
                            color: 'var(--primary)',
                            fontWeight: 800
                          }}>
                            {course.grade || 'جميع الصفوف'}
                          </small>

                          <small style={{
                            color: 'var(--muted)'
                          }}>
                            {course.subject || ''}
                          </small>
                        </div>

                        <h3 style={{
                          fontSize: 19,
                          margin: '13px 0 8px',
                          color: 'var(--text)'
                        }}>
                          {course.title}
                        </h3>

                        <p style={{
                          color: 'var(--muted)',
                          fontSize: 13,
                          margin: '6px 0'
                        }}>
                          المدرس: {course.teacher || 'غير محدد'}
                        </p>

                        <div className="vox-course-price">
                          <strong style={{
                            color: 'var(--primary)',
                            fontSize: 23
                          }}>
                            {course.price ?? 0} جنيه
                          </strong>

                          {oldPrice &&
                            Number(oldPrice) > Number(course.price) && (
                              <del style={{
                                color: 'var(--muted)',
                                fontSize: 13
                              }}>
                                {oldPrice} جنيه
                              </del>
                            )}
                        </div>

                        <div style={{
                          borderTop: '1px solid var(--border)',
                          paddingTop: 12,
                          fontSize: 11,
                          color: 'var(--muted)',
                          lineHeight: 2
                        }}>
                          <div>
                            النشر: {formatDate(getPublishedDate(course))}
                          </div>

                          <div>
                            التعديل: {formatDate(getUpdatedDate(course))}
                          </div>
                        </div>

                        <p style={{
                          fontSize: 12,
                          lineHeight: 1.8,
                          color: 'var(--muted)',
                          minHeight: 40,
                          margin: '12px 0'
                        }}>
                          {course.description ||
                            'لا يتوفر وصف إضافي لهذا الكورس.'}
                        </p>

                        <div className="vox-course-actions">
                          <Link
                            className="vox-course-btn vox-course-enter"
                            to={role === 'guest' ? '/login' : `/course/${course.id}`}
                          >
                            الدخول للكورس
                          </Link>

                          <Link
                            className="vox-course-btn vox-course-subscribe"
                            to={role === 'guest' ? '/login' : `/course/${course.id}?action=subscribe`}
                          >
                            اشترك في الكورس
                          </Link>
                        </div>

                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}
