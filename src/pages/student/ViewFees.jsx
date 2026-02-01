import React, { useState, useEffect } from 'react';
import { DollarSign, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { supabase } from '../../services/supabase';
import { useAuth } from '../../hooks/useAuth';
import { studentService } from '../../services/studentService';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatDate, formatCurrency, getStatusColor } from '../../utils/helpers';

const ViewFees = () => {
  const { user } = useAuth();
  const [student, setStudent] = useState(null);
  const [fees, setFees] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchStudentData();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    if (student) {
      fetchFees();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student]);

  const fetchStudentData = async () => {
    const { data, error } = await studentService.getStudentByUserId(user.id);
    if (!error && data) {
      setStudent(data);
    }
  };

  const fetchFees = async () => {
    setLoading(true);
    
    const { data, error } = await supabase
      .from('fees')
      .select('*')
      .eq('student_id', student.id)
      .order('due_date', { ascending: false });

    if (!error && data) {
      setFees(data);
      
      // Calculate stats
      const totalAmount = data.reduce((sum, fee) => sum + Number(fee.amount), 0);
      const paidAmount = data.reduce((sum, fee) => sum + Number(fee.paid_amount || 0), 0);
      const pendingAmount = totalAmount - paidAmount;
      
      const paidFees = data.filter(f => f.status === 'PAID').length;
      const pendingFees = data.filter(f => f.status === 'PENDING' || f.status === 'OVERDUE').length;
      
      setStats({
        totalAmount,
        paidAmount,
        pendingAmount,
        paidFees,
        pendingFees,
        totalFees: data.length,
      });
    }
    
    setLoading(false);
  };

  if (loading) {
    return <LoadingSpinner fullScreen />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Fee Status</h1>
        <p className="text-slate-600 mt-1">View your fee payment history</p>
      </div>

      {/* Fee Summary */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 mb-1">Total Amount</p>
                <p className="text-2xl font-bold text-slate-900">
                  {formatCurrency(stats.totalAmount)}
                </p>
              </div>
              <DollarSign className="w-10 h-10 text-blue-600" />
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 mb-1">Paid Amount</p>
                <p className="text-2xl font-bold text-green-600">
                  {formatCurrency(stats.paidAmount)}
                </p>
              </div>
              <CheckCircle className="w-10 h-10 text-green-600" />
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 mb-1">Pending Amount</p>
                <p className="text-2xl font-bold text-red-600">
                  {formatCurrency(stats.pendingAmount)}
                </p>
              </div>
              <Clock className="w-10 h-10 text-red-600" />
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 mb-1">Pending Invoices</p>
                <p className="text-2xl font-bold text-orange-600">{stats.pendingFees}</p>
                <p className="text-xs text-slate-500 mt-1">of {stats.totalFees} total</p>
              </div>
              <AlertCircle className="w-10 h-10 text-orange-600" />
            </div>
          </div>
        </div>
      )}

      {/* Fee Details */}
      <div className="card">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Fee Details</h2>
        
        {fees.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="table-auto">
              <thead className="bg-slate-50">
                <tr>
                  <th className="table-header">Fee Type</th>
                  <th className="table-header">Amount</th>
                  <th className="table-header">Paid</th>
                  <th className="table-header">Balance</th>
                  <th className="table-header">Due Date</th>
                  <th className="table-header">Paid Date</th>
                  <th className="table-header">Status</th>
                  <th className="table-header">Payment Method</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-200">
                {fees.map((fee) => {
                  const balance = Number(fee.amount) - Number(fee.paid_amount || 0);
                  const isPastDue = new Date(fee.due_date) < new Date() && fee.status !== 'PAID';
                  
                  return (
                    <tr key={fee.id} className="hover:bg-slate-50">
                      <td className="table-cell">
                        <span className="px-2 py-1 text-xs font-medium bg-blue-50 text-blue-700 rounded">
                          {fee.fee_type}
                        </span>
                      </td>
                      <td className="table-cell font-semibold">
                        {formatCurrency(fee.amount)}
                      </td>
                      <td className="table-cell text-green-600 font-medium">
                        {formatCurrency(fee.paid_amount || 0)}
                      </td>
                      <td className="table-cell">
                        <span className={balance > 0 ? 'text-red-600 font-medium' : 'text-green-600 font-medium'}>
                          {formatCurrency(balance)}
                        </span>
                      </td>
                      <td className="table-cell">
                        <span className={isPastDue ? 'text-red-600 font-medium' : ''}>
                          {formatDate(fee.due_date)}
                        </span>
                      </td>
                      <td className="table-cell">
                        {fee.paid_date ? formatDate(fee.paid_date) : '-'}
                      </td>
                      <td className="table-cell">
                        <span className={`px-3 py-1 text-xs font-medium rounded-full ${getStatusColor(fee.status)}`}>
                          {fee.status}
                        </span>
                      </td>
                      <td className="table-cell">
                        {fee.payment_method || '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-center text-slate-500 py-8">No fee records available</p>
        )}
      </div>

      {/* Payment Instructions */}
      {stats && stats.pendingAmount > 0 && (
        <div className="card bg-yellow-50 border-yellow-200">
          <div className="flex items-start space-x-3">
            <AlertCircle className="w-6 h-6 text-yellow-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-yellow-900 mb-2">Payment Required</h3>
              <p className="text-sm text-yellow-800 mb-3">
                You have pending fees of {formatCurrency(stats.pendingAmount)}. Please contact the administration office for payment options.
              </p>
              <div className="text-sm text-yellow-700">
                <p className="font-medium mb-1">Payment Methods:</p>
                <ul className="list-disc list-inside space-y-1 ml-2">
                  <li>Cash payment at school office</li>
                  <li>Bank transfer</li>
                  <li>Online payment portal</li>
                  <li>Cheque payment</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ViewFees;