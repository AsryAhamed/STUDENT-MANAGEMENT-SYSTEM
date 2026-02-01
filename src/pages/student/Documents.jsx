import React, { useState, useEffect } from 'react';
import { File, Download, Eye } from 'lucide-react';
import { supabase } from '../../services/supabase';
// eslint-disable-next-line no-unused-vars
import { storageService } from '../../services/storageService';
import { useAuth } from '../../hooks/useAuth';
import { studentService } from '../../services/studentService';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatDate } from '../../utils/helpers';

const Documents = () => {
  const { user } = useAuth();
  const [student, setStudent] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedType, setSelectedType] = useState('ALL');

  useEffect(() => {
    if (user) {
      fetchStudentData();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    // Only fetch documents once student data (and class_id) is available
    if (student) {
      fetchDocuments();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student, selectedType]);

  const fetchStudentData = async () => {
    const { data, error } = await studentService.getStudentByUserId(user.id);
    if (!error && data) {
      setStudent(data);
    } else {
      setLoading(false); // Stop loading if no student profile found
    }
  };

  const fetchDocuments = async () => {
    setLoading(true);
    
    try {
      // Get documents for student's class and personal documents
      let query = supabase
        .from('documents')
        .select('*, profiles:uploaded_by(full_name)')
        .or(`user_id.eq.${user.id},class_id.eq.${student?.class_id}`)
        .order('created_at', { ascending: false });

      if (selectedType !== 'ALL') {
        query = query.eq('document_type', selectedType);
      }

      const { data, error } = await query;

      if (!error && data) {
        setDocuments(data);
      }
    } catch (err) {
      console.error("Error fetching documents:", err);
    } finally {
      setLoading(false);
    }
  };

  const getFileIcon = (fileType) => {
    const type = fileType?.toLowerCase() || '';
    if (type.includes('pdf')) return '📄';
    if (type.includes('image')) return '🖼️';
    if (type.includes('word') || type.includes('document')) return '📝';
    if (type.includes('excel') || type.includes('spreadsheet')) return '📊';
    if (type.includes('powerpoint') || type.includes('presentation')) return '📽️';
    return '📎';
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return 'N/A';
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const documentTypes = ['ALL', 'ASSIGNMENT', 'REPORT_CARD', 'CERTIFICATE', 'ID_PROOF', 'PHOTO', 'OTHER'];

  if (loading && !documents.length) {
    return <LoadingSpinner fullScreen />;
  }

  // Group documents by type for the stats display
  const groupedDocuments = documents.reduce((acc, doc) => {
    if (!acc[doc.document_type]) {
      acc[doc.document_type] = [];
    }
    acc[doc.document_type].push(doc);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">My Documents</h1>
        <p className="text-slate-600 mt-1">Access your academic documents</p>
      </div>

      {/* Filter */}
      <div className="p-6 bg-white rounded-xl shadow-sm border border-slate-200">
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Filter by Document Type
        </label>
        <select
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
          className="w-full max-w-xs p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500"
        >
          {documentTypes.map((type) => (
            <option key={type} value={type}>
              {type === 'ALL' ? 'All Documents' : type}
            </option>
          ))}
        </select>
      </div>

      {/* Document Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Object.keys(groupedDocuments).map((type) => (
          <div key={type} className="p-4 bg-white rounded-xl shadow-sm border border-slate-200">
            <p className="text-sm text-slate-600 mb-1">{type}</p>
            <p className="text-2xl font-bold text-slate-900">
              {groupedDocuments[type].length}
            </p>
          </div>
        ))}
      </div>

      {/* Documents List */}
      <div className="p-6 bg-white rounded-xl shadow-sm border border-slate-200">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">
          All Documents ({documents.length})
        </h2>
        
        {documents.length > 0 ? (
          <div className="space-y-3">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between p-4 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <div className="flex items-center space-x-4 flex-1 min-w-0">
                  <div className="text-3xl flex-shrink-0">
                    {getFileIcon(doc.file_type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-900 truncate">
                      {doc.file_name}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 text-sm text-slate-600 mt-1">
                      <span className="px-2 py-0.5 bg-blue-50 text-blue-700 text-xs font-medium rounded">
                        {doc.document_type}
                      </span>
                      <span>{formatFileSize(doc.file_size)}</span>
                      <span>•</span>
                      <span>{formatDate(doc.created_at)}</span>
                      {doc.profiles && (
                        <>
                          <span>•</span>
                          <span className="truncate">By {doc.profiles.full_name}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex space-x-2 flex-shrink-0 ml-4">
                  {/* Corrected "View" Link */}
                  <a
                    href={doc.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 hover:bg-blue-50 rounded text-blue-600 transition-colors"
                    title="View"
                  >
                    <Eye className="w-5 h-5" />
                  </a>
                  
                  {/* Corrected "Download" Link */}
                  <a
                    href={doc.file_url}
                    download={doc.file_name}
                    className="p-2 hover:bg-green-50 rounded text-green-600 transition-colors"
                    title="Download"
                  >
                    <Download className="w-5 h-5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <File className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500 text-lg">No documents available</p>
            <p className="text-slate-400 text-sm mt-2">
              Documents shared by teachers will appear here
            </p>
          </div>
        )}
      </div>

      {/* Help Section */}
      <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl">
        <h3 className="font-semibold text-blue-900 mb-2">Need Help?</h3>
        <p className="text-sm text-blue-800">
          If you cannot find a document or need access to specific files, please contact your class teacher or the administration office.
        </p>
      </div>
    </div>
  );
};

export default Documents;