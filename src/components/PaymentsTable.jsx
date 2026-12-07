import React from 'react';
import './PaymentsTable.css';

const STATUS_LABELS = {
  paid: 'مدفوعة',
  pending: 'قيد الانتظار',
  failed: 'فشلت',
  refunded: 'مستردة',
  cancelled: 'ملغاة',
  canceled: 'ملغاة',
};

function getStatus(payment) {
  return payment?.status || payment?.payment_status || '';
}

function getAmount(payment, currencyLabel) {
  const amount = payment?.amount ?? payment?.price;
  if (amount === null || amount === undefined || amount === '') return '—';
  const currency = payment?.currency || currencyLabel;
  return currency ? `${amount} ${currency}` : String(amount);
}

function getDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('ar-EG');
}

export default function PaymentsTable({
  payments = [],
  variant = 'student',
  users = [],
  courses = [],
  currencyLabel = 'جنيه',
  emptyMessage = 'لا توجد سجلات مدفوعات لعرضها حاليًا.',
}) {
  const isAdmin = variant === 'admin';

  if (!Array.isArray(payments) || payments.length === 0) {
    return (
      <p className="payments-empty" dir="rtl" role="status">
        {emptyMessage}
      </p>
    );
  }

  return (
    <div className="payments-table-wrapper" dir="rtl">
      <table className="payments-table">
        <thead>
          <tr>
            {isAdmin ? (
              <>
                <th>الطالب</th>
                <th>الكورس</th>
              </>
            ) : (
              <th>رقم العملية</th>
            )}
            <th>المبلغ</th>
            <th>الحالة</th>
            <th>التاريخ</th>
          </tr>
        </thead>
        <tbody>
          {payments.map((payment, index) => {
            const status = getStatus(payment);
            const student = isAdmin
              ? users.find((user) => user.id === payment.student_id)
              : null;
            const course = isAdmin
              ? courses.find((item) => item.id === payment.course_id)
              : null;
            const transactionId = payment?.id
              ? String(payment.id).slice(0, 8)
              : '—';

            return (
              <tr key={payment?.id || `${payment?.created_at || 'payment'}-${index}`}>
                {isAdmin ? (
                  <>
                    <td>{student?.full_name || payment?.student_id || '—'}</td>
                    <td>{course?.title || payment?.course_id || '—'}</td>
                  </>
                ) : (
                  <td>{transactionId}</td>
                )}
                <td>{getAmount(payment, currencyLabel)}</td>
                <td>
                  <span className={`payment-status payment-${status || 'unknown'}`}>
                    {STATUS_LABELS[status] || status || 'غير محدد'}
                  </span>
                </td>
                <td>{getDate(payment?.created_at)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
