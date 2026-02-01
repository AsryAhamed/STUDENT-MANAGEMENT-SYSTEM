import React, { useState, useEffect } from 'react';
import { Upload, File, Trash2, Download } from 'lucide-react';
import { supabase } from '../../services/supabase';
import { storageService } from '../../services/storageService';
import { useAuth } from '../../hooks/useAuth';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatDate } from '../../utils/helpers';
import { DOCUMENT_TYPES } from '../../utils/constants';

const UploadDocuments = () => {
  const { user } = useAuth();
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState({
    document_type: 'ASSIGNMENT',
    file: null,
  });

  useEffect(() => {
    if (user?.id) {
      fetchClasses();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    if (selectedClass) {
      fetchDocuments();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedClass]);

  const fetchClasses = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('classes')
        .select('id, name, section')
        .eq('teacher_id', user.id)
        .order('name');

      if (error) throw error;
      
      if (data) {
        setClasses(data);
        if (data.length > 0 && !selectedClass) {
          setSelectedClass(data[0].id);
        }
      }
    } catch (error) {
      console.error('Error fetching classes:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDocuments = async () => {
    try {
      const { data, error } = await storageService.getDocumentsByClass(selectedClass);
      if (error) throw error;
      setDocuments(data || []);
    } catch (error) {
      console.error('Error fetching documents:', error);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData({ ...formData, file });
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    
    if (!formData.file) {
      alert('Please select a file to upload');
      return;
    }

    setUploading(true);

    try {
      // Create unique file path
      const fileExt = formData.file.name.split('.').pop();
      const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `documents/${selectedClass}/${fileName}`;

      // Upload file to Supabase Storage
      const { error: uploadError } = await storageService.uploadFile(
        'documents',
        filePath,
        formData.file
      );

      if (uploadError) throw uploadError;

      // Get public URL
      const fileUrl = storageService.getPublicUrl('documents', filePath);

      // Save document record in the database
      const { error: saveError } = await storageService.saveDocument({
        user_id: user.id,
        file_name: formData.file.name,
        file_url: fileUrl,
        file_type: formData.file.type,
        document_type: formData.document_type,
        file_size: formData.file.size,
        uploaded_by: user.id,
        class_id: selectedClass,
      });

      if (saveError) throw saveError;

      alert('Document uploaded successfully!');
      setFormData({ document_type: 'ASSIGNMENT', file: null });
      document.getElementById('file-input').value = '';
      fetchDocuments();
    } catch (error) {
      console.error('Error uploading document:', error);
      alert('Error uploading document: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (document) => {
    if (!confirm('Are you sure you want to delete this document?')) return;

    setLoading(true);
    try {
      // Extract the path from the URL to delete from storage
      // Note: In a production app, storing the path string directly in the DB is preferred
      const filePath = document.file_url.split('/documents/')[1];
      await storageService.deleteFile('documents', filePath);

      // Delete the database record
      await storageService.deleteDocument(document.id);

      alert('Document deleted successfully!');
      fetchDocuments();
    } catch (error) {
      console.error('Error deleting document:', error);
      alert('Error deleting document: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };

  if (loading && !documents.length) {
    return <LoadingSpinner fullScreen />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Upload Documents</h1>
        <p className="text-slate-600 mt-1">Share documents with your students</p>
      </div>

      {/* Upload Form */}
      <form onSubmit={handleUpload} className="p-6 bg-white rounded-xl shadow-sm border border-slate-200">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Upload New Document</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Select Class *
            </label>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500"
              disabled={uploading}
              required
            >
              <option value="" disabled>Select a class</option>
              {classes.map((classItem) => (
                <option key={classItem.id} value={classItem.id}>
                  {classItem.name} - {classItem.section}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Document Type *
            </label>
            <select
              value={formData.document_type}
              onChange={(e) => setFormData({ ...formData, document_type: e.target.value })}
              className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500"
              disabled={uploading}
              required
            >
              {Object.values(DOCUMENT_TYPES).map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Choose File *
          </label>
          <div className="flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-4">
            <input
              id="file-input"
              type="file"
              onChange={handleFileChange}
              className="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              disabled={uploading}
              required
            />
            {formData.file && (
              <span className="text-sm text-slate-600 truncate max-w-xs">
                {formatFileSize(formData.file.size)}
              </span>
            )}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={uploading || !selectedClass}
            className={`flex items-center space-x-2 px-4 py-2 rounded-md text-white transition-colors ${
              uploading ? 'bg-slate-400' : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            <Upload className="w-5 h-5" />
            <span>{uploading ? 'Uploading...' : 'Upload Document'}</span>
          </button>
        </div>
      </form>

      {/* Documents List */}
      <div className="p-6 bg-white rounded-xl shadow-sm border border-slate-200">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Uploaded Documents</h2>
        
        {documents.length > 0 ? (
          <div className="space-y-3">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between p-4 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <div className="flex items-center space-x-4">
                  <div className="p-2 bg-blue-50 rounded">
                    <File className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-medium text-slate-900">{doc.file_name}</p>
                    <div className="flex flex-wrap items-center gap-x-2 text-sm text-slate-600 mt-1">
                      <span className="bg-slate-200 px-2 py-0.5 rounded text-xs font-bold uppercase">{doc.document_type}</span>
                      <span>•</span>
                      <span>{formatFileSize(doc.file_size)}</span>
                      <span>•</span>
                      <span>{formatDate(doc.created_at)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex space-x-2">
                  <a
                    href={doc.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 hover:bg-blue-100 rounded text-blue-600"
                    title="Download"
                  >
                    <Download className="w-5 h-5" />
                  </a>
                  <button
                    onClick={() => handleDelete(doc)}
                    className="p-2 hover:bg-red-100 rounded text-red-600"
                    title="Delete"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-slate-500">No documents found for this class.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default UploadDocuments;