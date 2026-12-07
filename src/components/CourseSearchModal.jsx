import React, { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import './CourseSearchModal.css';

export default function CourseSearchModal({ isOpen, onClose, onSearch }) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setQuery('');
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  function closeModal() {
    setQuery('');
    onClose();
  }

  function submitSearch(event) {
    event.preventDefault();
    const value = query.trim();
    if (!value) return;

    onSearch?.(value);
    closeModal();
  }

  return (
    <div
      className="md-course-search-overlay"
      dir="rtl"
      onMouseDown={event => {
        if (event.target === event.currentTarget) closeModal();
      }}
    >
      <section
        className="md-course-search-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="md-course-search-title"
      >
        <button
          type="button"
          className="md-course-search-close"
          aria-label="إغلاق نافذة البحث"
          onClick={closeModal}
        >
          <X size={21} />
        </button>

        <h2 id="md-course-search-title">ابحث في الكورسات</h2>

        <form onSubmit={submitSearch}>
          <div className="md-course-search-input-wrap">
            <Search size={21} aria-hidden="true" />
            <input
              autoFocus
              type="search"
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder="ابحث هنا..."
              aria-label="اكتب اسم الكورس أو المادة أو المدرس"
            />
          </div>

          <button
            type="submit"
            className="md-course-search-submit"
            disabled={!query.trim()}
          >
            ابحث
          </button>
        </form>
      </section>
    </div>
  );
}
