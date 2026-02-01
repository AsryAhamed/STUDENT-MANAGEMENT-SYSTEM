import React, { useState, useEffect } from 'react';
import { Plus, DollarSign, CheckCircle, XCircle, Clock } from 'lucide-react';
import DataTable from '../../components/DataTable';
import { supabase } from '../../services/supabase';
import { formatCurrency, formatDate, getStatusColor } from '../../utils/helpers';
import { FEE_TYPES, FEE_STATUS, PAYMENT_METHODS, CURRENT_ACADEMIC_YEAR } from '../../utils/constants';

const FeeManagement = () => {
  const [fees, setFees] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedFee, setSelectedFee] = useState(null);
  const [formData, setFormData] = useState({
    student_id: '',
    fee_type: 'TUITION',
    amount: '',
    due_date: '',
    academic_year: CURRENT_ACADEMIC_YEAR,
    remarks: '',
  });
  const [paymentData, setPaymentData] = useState({
    paid_amount: '',
    payment_method: 'CASH',
    transaction_id: '',
  });

  useEffect(() => {
    fetchFees();
    fetchStudents();
  }, []);

  const fetchFees = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('fees')
      .select(`
        *,
        students(
          admission_no,
          profiles:user_id(full_name)
        )
      `)
      .order('due_date', { ascending: false });

    if (!error && data) {
      setFees(data);
    }
    setLoading(false);
  };

  const fetchStudents = async () => {
    const { data, error } = await supabase
      .from('students')
      .select('id, admission_no, profiles:user_id(full_name)')
      .eq('status', 'ACTIVE')
      .order('admission_no');

    if (!error && data) {
      setStudents(data);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase
        .from('fees')
        .insert([{
          student_id: formData.student_id,
          fee_type: formData.fee_type,
          amount: parseFloat(formData.amount),
          due_date: formData.due_date,
          academic_year: formData.academic_year,
          remarks: formData.remarks || null,
          status: 'PENDING',
        }]);

      if (error) throw error;

      setShowModal(false);
      resetForm();
      fetchFees();
    } catch (error) {
      console.error('Error adding fee:', error);
      alert('Error adding fee: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const paidAmount = parseFloat(paymentData.paid_amount);
      const totalPaid = parseFloat(selectedFee.paid_amount || 0) + paidAmount;
      const totalAmount = parseFloat(selectedFee.amount);

      let newStatus = 'PENDING';
      if (totalPaid >= totalAmount) {
        newStatus = 'PAID';
      } else if (totalPaid > 0) {
        newStatus = 'PARTIAL';
      }

      const { error } = await supabase
        .from('fees')
        .update({
          paid_amount: totalPaid,
          paid_date: new Date().toISOString().split('T')[0],
          status: newStatus,
          payment_method: paymentData.payment_method,
          transaction_id: paymentData.transaction_id || null,
        })
        .eq('id', selectedFee.id);

      if (error) throw error;

      setShowPaymentModal(false);
      setSelectedFee(null);
      setPaymentData({
        paid_amount: '',
        payment_method: 'CASH',
        transaction_id: '',
      });
      fetchFees();
    } catch (error) {
      console.error('Error recording payment:', error);
      alert('Error recording payment: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      student_id: '',
      fee_type: 'TUITION',
      amount: '',
      due_date: '',
      academic_year: CURRENT_ACADEMIC_YEAR,
      remarks: '',
    });
  };

  const columns = [
    {
      header: 'Student',
      accessor: 'student',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">
            {row.students?.profiles?.full_name}
          </p>
          <p className="text-xs text-slate-500">{row.students?.admission_no}</p>
        </div>
      ),
    },
    {
      header: 'Fee Type',
      accessor: 'fee_type',
      render: (row) => (
        <span className="px-2 py-1 text-xs font-medium bg-blue-50 text-blue-700 rounded">
          {row.fee_type}
        </span>
      ),
    },
    {
      header: 'Amount',
      accessor: 'amount',
      render: (row) => formatCurrency(row.amount),
    },
    {
      header: 'Paid',
      accessor: 'paid_amount',
      render: (row) => formatCurrency(row.paid_amount || 0),
    },
    {
      header: 'Balance',
      accessor: 'balance',
      render: (row) => {
        const balance = parseFloat(row.amount) - parseFloat(row.paid_amount || 0);
        return (
          <span className={balance > 0 ? 'text-red-600 font-medium' : 'text-green-600 font-medium'}>
            {formatCurrency(balance)}
          </span>
        );
      },
    },
    {
      header: 'Due Date',
      accessor: 'due_date',
      render: (row) => formatDate(row.due_date),
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (row) => (
        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(row.status)}`}>
          {row.status}
        </span>
      ),
    },
    {
      header: 'Actions',
      accessor: 'actions',
      render: (row) => (
        <div className="flex space-x-2">
          {row.status !== 'PAID' && (
            <button
              onClick={() => {
                setSelectedFee(row);
                setShowPaymentModal(true);
              }}
              className="px-3 py-1 text-xs bg-green-50 text-green-700 hover:bg-green-100 rounded font-medium"
            >
              Record Payment
            </button>
          )}
        </div>
      ),
    },
  ];

  const totalAmount = fees.reduce((sum, fee) => sum + parseFloat(fee.amount), 0);
  const totalPaid = fees.reduce((sum, fee) => sum + parseFloat(fee.paid_amount || 0), 0);
  const totalPending = totalAmount - totalPaid;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Fee Management</h1>
          <p className="text-slate-600 mt-1">Track and manage student fees</p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="btn-primary flex items-center space-x-2"
        >
          <Plus className="w-5 h-5" />
          <span>Add Fee</span>
        </button>
      </div>

      {/* Fee Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600 mb-1">Total Amount</p>
              <p className="text-2xl font-bold text-slate-900">{formatCurrency(totalAmount)}</p>
            </div>
            <div className="p-3 bg-blue-50 rounded-lg">
              <DollarSign className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600 mb-1">Collected</p>
              <p className="text-2xl font-bold text-green-600">{formatCurrency(totalPaid)}</p>
            </div>
            <div className="p-3 bg-green-50 rounded-lg">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600 mb-1">Pending</p>
              <p className="text-2xl font-bold text-red-600">{formatCurrency(totalPending)}</p>
            </div>
            <div className="p-3 bg-red-50 rounded-lg">
              <Clock className="w-6 h-6 text-red-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Fees Table */}
      <DataTable
        columns={columns}
        data={fees}
        loading={loading}
        emptyMessage="No fees found"
      />

      {/* Add Fee Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-lg w-full">
            <div className="p-6 border-b border-slate-200">
              <h2 className="text-2xl font-bold text-slate-900">Add New Fee</h2>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Student *
                </label>
                <select
                  value={formData.student_id}
                  onChange={(e) => setFormData({ ...formData, student_id: e.target.value })}
                  className="input-field"
                  required
                >
                  <option value="">Select Student</option>
                  {students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.admission_no} - {student.profiles?.full_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Fee Type *
                </label>
                <select
                  value={formData.fee_type}
                  onChange={(e) => setFormData({ ...formData, fee_type: e.target.value })}
                  className="input-field"
                  required
                >
                  {Object.values(FEE_TYPES).map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Amount *
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  className="input-field"
                  required
                  min="0"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Due Date *
                </label>
                <input
                  type="date"
                  value={formData.due_date}
                  onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                  className="input-field"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Academic Year *
                </label>
                <input
                  type="text"
                  value={formData.academic_year}
                  onChange={(e) => setFormData({ ...formData, academic_year: e.target.value })}
                  className="input-field"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Remarks
                </label>
                <textarea
                  value={formData.remarks}
                  onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                  className="input-field"
                  rows="3"
                  placeholder="Additional notes..."
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? 'Adding...' : 'Add Fee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {showPaymentModal && selectedFee && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-lg w-full">
            <div className="p-6 border-b border-slate-200">
              <h2 className="text-2xl font-bold text-slate-900">Record Payment</h2>
              <p className="text-sm text-slate-600 mt-1">
                {selectedFee.students?.profiles?.full_name} - {selectedFee.fee_type}
              </p>
            </div>

            <form onSubmit={handlePayment} className="p-6 space-y-4">
              <div className="bg-slate-50 p-4 rounded-lg space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-600">Total Amount:</span>
                  <span className="font-semibold">{formatCurrency(selectedFee.amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Already Paid:</span>
                  <span className="font-semibold">{formatCurrency(selectedFee.paid_amount || 0)}</span>
                </div>
                <div className="flex justify-between border-t pt-2">
                  <span className="text-slate-600">Remaining:</span>
                  <span className="font-bold text-red-600">
                    {formatCurrency(parseFloat(selectedFee.amount) - parseFloat(selectedFee.paid_amount || 0))}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Payment Amount *
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={paymentData.paid_amount}
                  onChange={(e) => setPaymentData({ ...paymentData, paid_amount: e.target.value })}
                  className="input-field"
                  required
                  min="0"
                  max={parseFloat(selectedFee.amount) - parseFloat(selectedFee.paid_amount || 0)}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Payment Method *
                </label>
                <select
                  value={paymentData.payment_method}
                  onChange={(e) => setPaymentData({ ...paymentData, payment_method: e.target.value })}
                  className="input-field"
                  required
                >
                  {Object.values(PAYMENT_METHODS).map((method) => (
                    <option key={method} value={method}>
                      {method}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Transaction ID
                </label>
                <input
                  type="text"
                  value={paymentData.transaction_id}
                  onChange={(e) => setPaymentData({ ...paymentData, transaction_id: e.target.value })}
                  className="input-field"
                  placeholder="Optional"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowPaymentModal(false);
                    setSelectedFee(null);
                  }}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? 'Processing...' : 'Record Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default FeeManagement;