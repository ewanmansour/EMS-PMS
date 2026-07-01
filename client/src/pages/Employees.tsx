import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createEmployeeSchema } from '../validations/employee';
import { z } from 'zod';
import {
  Search,
  Filter,
  Plus,
  Edit2,
  Trash2,
  Camera,
  Upload,
  User,
  Building,
  DollarSign,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Loader2,
  X,
  FileText
} from 'lucide-react';
import toast from 'react-hot-toast';

type CreateEmployeeValues = z.infer<typeof createEmployeeSchema>;

export const Employees: React.FC = () => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<any | null>(null);
  const [uploadingDocType, setUploadingDocType] = useState('CV');
  
  // Queries
  const { data: deptData } = useQuery({
    queryKey: ['departments'],
    queryFn: async () => {
      const res = await api.get('/departments');
      return res.data.data.departments;
    }
  });

  const { data: employeesData, isLoading: loadingEmployees } = useQuery({
    queryKey: ['employees', page, search, deptFilter],
    queryFn: async () => {
      const res = await api.get('/employees', {
        params: {
          page,
          limit: 8,
          search: search || undefined,
          departmentId: deptFilter || undefined,
        }
      });
      return res.data.data;
    }
  });

  const { data: managersData } = useQuery({
    queryKey: ['managers'],
    queryFn: async () => {
      const res = await api.get('/employees', { params: { limit: 100 } });
      return res.data.data.employees;
    }
  });

  const employees = employeesData?.employees || [];
  const totalPages = employeesData?.totalPages || 1;

  // React Hook Form for Addition
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateEmployeeValues>({
    resolver: zodResolver(createEmployeeSchema),
    defaultValues: {
      gender: 'Male',
      maritalStatus: 'Single',
      employmentType: 'Full-time',
      workLocation: 'On-site',
      shift: 'Morning',
      role: 'Employee'
    }
  });

  // Create Employee Mutation
  const createMutation = useMutation({
    mutationFn: async (values: CreateEmployeeValues) => {
      await api.post('/employees', values);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      toast.success('Employee registered successfully!');
      setShowAddModal(false);
      reset();
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Registration failed.');
    }
  });

  // Delete Employee Mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/employees/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      toast.success('Profile deleted.');
      if (selectedEmployee?.id === selectedEmployee?.id) {
        setSelectedEmployee(null);
      }
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Delete failed.');
    }
  });

  // Image Upload Mutation
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>, empId: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('photo', file);

    const toastId = toast.loading('Uploading profile image...');
    try {
      const res = await api.post(`/employees/${empId}/photo`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      if (selectedEmployee && selectedEmployee.id === empId) {
        setSelectedEmployee((prev: any) => ({ ...prev, photo: res.data.data.photoUrl }));
      }
      toast.success('Photo updated successfully!', { id: toastId });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Upload failed.', { id: toastId });
    }
  };

  // Doc Upload Mutation
  const handleDocUpload = async (e: React.ChangeEvent<HTMLInputElement>, empId: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('document', file);
    formData.append('fileType', uploadingDocType);

    const toastId = toast.loading('Uploading contract/document...');
    try {
      await api.post(`/documents/upload/${empId}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      // Refetch documents in profile view
      const docsRes = await api.get(`/documents/employee/${empId}`);
      if (selectedEmployee && selectedEmployee.id === empId) {
        setSelectedEmployee((prev: any) => ({ ...prev, documents: docsRes.data.data.documents }));
      }
      toast.success('Document uploaded!', { id: toastId });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Upload failed.', { id: toastId });
    }
  };

  const handleDocDelete = async (docId: string, empId: string) => {
    try {
      await api.delete(`/documents/${docId}`);
      const docsRes = await api.get(`/documents/employee/${empId}`);
      if (selectedEmployee && selectedEmployee.id === empId) {
        setSelectedEmployee((prev: any) => ({ ...prev, documents: docsRes.data.data.documents }));
      }
      toast.success('Document deleted.');
    } catch (err: any) {
      toast.error('Failed to delete document.');
    }
  };

  const handleSelectEmployee = async (emp: any) => {
    // Fetch complete details including files
    try {
      const res = await api.get(`/employees/${emp.id}`);
      setSelectedEmployee(res.data.data.employee);
    } catch {
      setSelectedEmployee(emp);
    }
  };

  return (
    <div className="relative flex flex-col lg:flex-row gap-6 min-h-screen pb-12">
      
      {/* Directory Section */}
      <div className="flex-1 space-y-6">
        
        {/* Header Action Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-800 dark:text-dark-50">Employees Directory</h1>
            <p className="text-xs text-slate-400 dark:text-dark-400 mt-0.5">Manage records, onboarding details, and files</p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center space-x-2 rounded-xl bg-brand-500 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-brand-500/25 hover:bg-brand-600 dark:shadow-brand-500/10 self-start sm:self-auto"
          >
            <Plus size={16} />
            <span>Add Employee</span>
          </button>
        </div>

        {/* Filters Box */}
        <div className="flex flex-col md:flex-row gap-4 rounded-xl border border-slate-200/80 bg-white p-4 shadow-premium dark:border-dark-800/80 dark:bg-dark-800">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by ID, name, email or position..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full rounded-lg border border-slate-200 bg-slate-50/50 py-2 pl-10 pr-4 text-xs outline-none transition-all focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900/50 dark:text-dark-50"
            />
          </div>
          
          <div className="flex gap-4">
            <select
              value={deptFilter}
              onChange={(e) => { setDeptFilter(e.target.value); setPage(1); }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-300"
            >
              <option value="">All Departments</option>
              {(deptData || []).map((d: any) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Directory Table */}
        <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-premium dark:border-dark-800/80 dark:bg-dark-800">
          {loadingEmployees ? (
            <div className="flex justify-center items-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs text-slate-500 dark:text-dark-300">
                <thead className="bg-slate-50 text-[10px] uppercase font-semibold text-slate-700 dark:bg-dark-900 dark:text-dark-400">
                  <tr>
                    <th className="px-6 py-4">Employee</th>
                    <th className="px-6 py-4">Department</th>
                    <th className="px-6 py-4">Designation</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Hire Date</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-dark-700/50">
                  {employees.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-12 text-slate-400">
                        No employees registered matching criteria.
                      </td>
                    </tr>
                  ) : (
                    employees.map((emp: any) => (
                      <tr
                        key={emp.id}
                        onClick={() => handleSelectEmployee(emp)}
                        className={`hover:bg-slate-50/50 dark:hover:bg-dark-900/30 cursor-pointer transition-colors ${
                          selectedEmployee?.id === emp.id ? 'bg-brand-50/30 dark:bg-brand-950/5' : ''
                        }`}
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-3">
                            {emp.photo ? (
                              <img src={emp.photo} alt={emp.firstName} className="h-8 w-8 rounded-full object-cover" />
                            ) : (
                              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-500/10 text-[10px] font-bold text-brand-500">
                                {emp.firstName.charAt(0)}
                              </div>
                            )}
                            <div>
                              <p className="font-semibold text-slate-800 dark:text-dark-50">{emp.firstName} {emp.lastName}</p>
                              <p className="text-[10px] text-slate-400 dark:text-dark-400">{emp.employeeId}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">{emp.department?.name || 'Unassigned'}</td>
                        <td className="px-6 py-4 font-medium">{emp.position}</td>
                        <td className="px-6 py-4">
                          <span className={`inline-block px-2 py-0.5 rounded-md text-[9px] font-bold ${
                            emp.status === 'Active' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400' :
                            emp.status === 'On Leave' ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/20 dark:text-amber-400' :
                            'bg-red-50 text-red-600 dark:bg-red-950/20 dark:text-red-400'
                          }`}>
                            {emp.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-slate-400">
                          {new Date(emp.hireDate).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => deleteMutation.mutate(emp.id)}
                            className="p-1 rounded-lg text-slate-400 hover:text-red-500 hover:bg-slate-50 dark:hover:bg-dark-700/50"
                            title="Delete Profile"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Paginator */}
          <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4 dark:border-dark-700/50">
            <span className="text-[10px] text-slate-400">Page {page} of {totalPages}</span>
            <div className="flex space-x-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage(prev => Math.max(prev - 1, 1))}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-500 disabled:opacity-50 hover:bg-slate-50 dark:border-dark-700 dark:hover:bg-dark-900"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage(prev => Math.min(prev + 1, totalPages))}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-500 disabled:opacity-50 hover:bg-slate-50 dark:border-dark-700 dark:hover:bg-dark-900"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>

        </div>

      </div>

      {/* Profile Detail Drawer (Right side) */}
      <div className={`w-full lg:w-96 rounded-xl border border-slate-200/80 bg-white p-6 shadow-premium dark:border-dark-800/80 dark:bg-dark-800 ${
        !selectedEmployee ? 'hidden lg:block lg:opacity-30 pointer-events-none' : ''
      }`}>
        {selectedEmployee ? (
          <div className="space-y-6">
            
            {/* Drawer Header info */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400">Employee Details</span>
              <button
                onClick={() => setSelectedEmployee(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-50 dark:hover:bg-dark-700/50"
              >
                <X size={14} />
              </button>
            </div>

            {/* Main Profile Summary */}
            <div className="flex flex-col items-center text-center border-b border-slate-100 dark:border-dark-700/50 pb-6">
              
              {/* Photo Frame */}
              <div className="relative group">
                {selectedEmployee.photo ? (
                  <img
                    src={selectedEmployee.photo}
                    alt="Profile"
                    className="h-20 w-20 rounded-full object-cover ring-2 ring-brand-500"
                  />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-full bg-brand-500 text-2xl font-bold text-white shadow-md">
                    {selectedEmployee.firstName.charAt(0)}
                  </div>
                )}
                
                {/* Photo Upload Trigger overlay */}
                <label className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                  <Camera size={18} className="text-white" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handlePhotoUpload(e, selectedEmployee.id)}
                    className="hidden"
                  />
                </label>
              </div>

              <h2 className="text-base font-bold text-slate-800 dark:text-dark-50 mt-3">
                {selectedEmployee.firstName} {selectedEmployee.lastName}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">{selectedEmployee.position}</p>
            </div>

            {/* Employment and Personal details lists */}
            <div className="space-y-4 text-xs">
              <div className="flex items-center space-x-2.5 text-slate-600 dark:text-dark-300">
                <Briefcase size={14} className="text-slate-400" />
                <span>Shift: <span className="font-semibold">{selectedEmployee.shift}</span></span>
              </div>
              <div className="flex items-center space-x-2.5 text-slate-600 dark:text-dark-300">
                <Building size={14} className="text-slate-400" />
                <span>Location: <span className="font-semibold">{selectedEmployee.workLocation}</span></span>
              </div>
              <div className="flex items-center space-x-2.5 text-slate-600 dark:text-dark-300">
                <DollarSign size={14} className="text-slate-400" />
                <span>Base Salary: <span className="font-semibold">${selectedEmployee.salary}</span></span>
              </div>
              <div className="flex items-center space-x-2.5 text-slate-600 dark:text-dark-300">
                <User size={14} className="text-slate-400" />
                <span>Status: <span className="font-semibold text-brand-500">{selectedEmployee.status}</span></span>
              </div>
            </div>

            {/* Document Uploads section */}
            <div className="border-t border-slate-100 dark:border-dark-700/50 pt-6">
              <h3 className="text-xs font-semibold text-slate-700 dark:text-dark-300 mb-3">Employment Documents</h3>
              
              <div className="flex gap-2 mb-3">
                <select
                  value={uploadingDocType}
                  onChange={(e) => setUploadingDocType(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white p-1 text-[10px] outline-none dark:border-dark-700 dark:bg-dark-900 dark:text-dark-300"
                >
                  <option value="CV">CV</option>
                  <option value="National_ID">National ID</option>
                  <option value="Passport">Passport</option>
                  <option value="Certificate">Certificate</option>
                  <option value="Contract">Contract</option>
                </select>

                <label className="flex flex-1 items-center justify-center space-x-1.5 rounded-lg border border-dashed border-slate-200 p-1 text-[10px] font-semibold text-brand-500 hover:bg-slate-50 cursor-pointer dark:border-dark-700 dark:hover:bg-dark-900">
                  <Upload size={10} />
                  <span>Upload File</span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,image/*"
                    onChange={(e) => handleDocUpload(e, selectedEmployee.id)}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Uploaded Documents List */}
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {(selectedEmployee.documents || []).map((doc: any) => (
                  <div key={doc.id} className="flex items-center justify-between rounded-lg bg-slate-50 p-2 dark:bg-dark-900/60">
                    <div className="flex items-center space-x-2">
                      <FileText size={14} className="text-brand-500" />
                      <div className="max-w-[140px] truncate">
                        <p className="text-[10px] font-semibold text-slate-700 dark:text-dark-300 truncate" title={doc.fileName}>
                          {doc.fileName}
                        </p>
                        <p className="text-[8px] text-slate-400">{doc.fileType}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <a
                        href={doc.fileUrl}
                        download
                        className="text-[9px] text-brand-500 hover:underline"
                        target="_blank"
                        rel="noreferrer"
                      >
                        Download
                      </a>
                      <button
                        onClick={() => handleDocDelete(doc.id, selectedEmployee.id)}
                        className="text-slate-400 hover:text-red-500"
                      >
                        <X size={10} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

            </div>

          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <User size={36} className="text-slate-300 dark:text-dark-600 mb-2" />
            <p className="text-xs text-slate-400 dark:text-dark-500">Select an employee from directory to view their complete dossier and files.</p>
          </div>
        )}
      </div>

      {/* Add Employee Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs font-sans">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-200/80 bg-white p-6 shadow-premium dark:border-dark-800/80 dark:bg-dark-800 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-dark-700/50">
              <h3 className="text-sm font-bold text-slate-800 dark:text-dark-50">Register New Onboarding Employee</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:bg-slate-50 p-1.5 rounded-lg">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmit((val) => createMutation.mutate(val))} className="mt-6 space-y-4 text-xs">
              
              {/* Form Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Employee ID */}
                <div>
                  <label className="font-semibold text-slate-600 dark:text-dark-300">Employee ID</label>
                  <input
                    type="text"
                    {...register('employeeId')}
                    placeholder="EMP-0020"
                    className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-50"
                  />
                  {errors.employeeId && <p className="text-[10px] text-red-500 mt-1">{errors.employeeId.message}</p>}
                </div>

                {/* Email */}
                <div>
                  <label className="font-semibold text-slate-600 dark:text-dark-300">Email Address</label>
                  <input
                    type="email"
                    {...register('email')}
                    placeholder="name@company.com"
                    className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-50"
                  />
                  {errors.email && <p className="text-[10px] text-red-500 mt-1">{errors.email.message}</p>}
                </div>

                {/* First Name */}
                <div>
                  <label className="font-semibold text-slate-600 dark:text-dark-300">First Name</label>
                  <input
                    type="text"
                    {...register('firstName')}
                    placeholder="John"
                    className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-50"
                  />
                  {errors.firstName && <p className="text-[10px] text-red-500 mt-1">{errors.firstName.message}</p>}
                </div>

                {/* Last Name */}
                <div>
                  <label className="font-semibold text-slate-600 dark:text-dark-300">Last Name</label>
                  <input
                    type="text"
                    {...register('lastName')}
                    placeholder="Doe"
                    className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-50"
                  />
                  {errors.lastName && <p className="text-[10px] text-red-500 mt-1">{errors.lastName.message}</p>}
                </div>

                {/* National ID */}
                <div>
                  <label className="font-semibold text-slate-600 dark:text-dark-300">National ID / SSN</label>
                  <input
                    type="text"
                    {...register('nationalId')}
                    placeholder="NAT-92010"
                    className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-50"
                  />
                  {errors.nationalId && <p className="text-[10px] text-red-500 mt-1">{errors.nationalId.message}</p>}
                </div>

                {/* Phone */}
                <div>
                  <label className="font-semibold text-slate-600 dark:text-dark-300">Phone</label>
                  <input
                    type="text"
                    {...register('phone')}
                    placeholder="+1 555-0199"
                    className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-50"
                  />
                  {errors.phone && <p className="text-[10px] text-red-500 mt-1">{errors.phone.message}</p>}
                </div>

                {/* Date of birth */}
                <div>
                  <label className="font-semibold text-slate-600 dark:text-dark-300">Date of Birth</label>
                  <input
                    type="date"
                    {...register('dateOfBirth')}
                    className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-50"
                  />
                  {errors.dateOfBirth && <p className="text-[10px] text-red-500 mt-1">{errors.dateOfBirth.message}</p>}
                </div>

                {/* Hire Date */}
                <div>
                  <label className="font-semibold text-slate-600 dark:text-dark-300">Hire Date</label>
                  <input
                    type="date"
                    {...register('hireDate')}
                    className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-50"
                  />
                  {errors.hireDate && <p className="text-[10px] text-red-500 mt-1">{errors.hireDate.message}</p>}
                </div>

                {/* Gender */}
                <div>
                  <label className="font-semibold text-slate-600 dark:text-dark-300">Gender</label>
                  <select
                    {...register('gender')}
                    className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-300"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                {/* Marital Status */}
                <div>
                  <label className="font-semibold text-slate-600 dark:text-dark-300">Marital Status</label>
                  <select
                    {...register('maritalStatus')}
                    className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-300"
                  >
                    <option value="Single">Single</option>
                    <option value="Married">Married</option>
                    <option value="Divorced">Divorced</option>
                    <option value="Widowed">Widowed</option>
                  </select>
                </div>

                {/* Department */}
                <div>
                  <label className="font-semibold text-slate-600 dark:text-dark-300">Department</label>
                  <select
                    {...register('departmentId')}
                    className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-300"
                  >
                    <option value="">Select Department</option>
                    {(deptData || []).map((d: any) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>

                {/* Designation Position */}
                <div>
                  <label className="font-semibold text-slate-600 dark:text-dark-300">Position / Designation</label>
                  <input
                    type="text"
                    {...register('position')}
                    placeholder="Software Engineer"
                    className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-50"
                  />
                  {errors.position && <p className="text-[10px] text-red-500 mt-1">{errors.position.message}</p>}
                </div>

                {/* Manager */}
                <div>
                  <label className="font-semibold text-slate-600 dark:text-dark-300">Manager</label>
                  <select
                    {...register('managerId')}
                    className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-300"
                  >
                    <option value="">Select Manager</option>
                    {(managersData || []).map((m: any) => (
                      <option key={m.id} value={m.id}>{m.firstName} {m.lastName}</option>
                    ))}
                  </select>
                </div>

                {/* Salary */}
                <div>
                  <label className="font-semibold text-slate-600 dark:text-dark-300">Base Monthly Salary ($)</label>
                  <input
                    type="number"
                    {...register('salary')}
                    placeholder="4500"
                    className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-50"
                  />
                  {errors.salary && <p className="text-[10px] text-red-500 mt-1">{errors.salary.message}</p>}
                </div>

                {/* Work Location */}
                <div>
                  <label className="font-semibold text-slate-600 dark:text-dark-300">Work Location</label>
                  <select
                    {...register('workLocation')}
                    className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-300"
                  >
                    <option value="On-site">On-site</option>
                    <option value="Remote">Remote</option>
                    <option value="Hybrid">Hybrid</option>
                  </select>
                </div>

                {/* Employment Type */}
                <div>
                  <label className="font-semibold text-slate-600 dark:text-dark-300">Employment Type</label>
                  <select
                    {...register('employmentType')}
                    className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-300"
                  >
                    <option value="Full-time">Full-time</option>
                    <option value="Part-time">Part-time</option>
                    <option value="Contract">Contract</option>
                    <option value="Intern">Intern</option>
                  </select>
                </div>

                {/* Shift */}
                <div>
                  <label className="font-semibold text-slate-600 dark:text-dark-300">Work Shift</label>
                  <select
                    {...register('shift')}
                    className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-300"
                  >
                    <option value="Morning">Morning</option>
                    <option value="Evening">Evening</option>
                    <option value="Night">Night</option>
                  </select>
                </div>

                {/* Portal Permission Role */}
                <div>
                  <label className="font-semibold text-slate-600 dark:text-dark-300">System Role Group</label>
                  <select
                    {...register('role')}
                    className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-300"
                  >
                    <option value="Employee">Employee (Basic Portal)</option>
                    <option value="Manager">Manager (Approver Panel)</option>
                    <option value="HR">HR Manager (HR Panel)</option>
                  </select>
                </div>

              </div>

              {/* Address */}
              <div>
                <label className="font-semibold text-slate-600 dark:text-dark-300">Physical Address</label>
                <textarea
                  {...register('address')}
                  rows={2}
                  placeholder="Street details, building, city, postal..."
                  className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-50"
                ></textarea>
                {errors.address && <p className="text-[10px] text-red-500 mt-1">{errors.address.message}</p>}
              </div>

              <div className="flex justify-end space-x-3 border-t border-slate-100 pt-4 dark:border-dark-700/50">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-lg bg-slate-100 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-200 dark:bg-dark-700 dark:text-dark-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="flex items-center space-x-1.5 rounded-lg bg-brand-500 px-4 py-2 font-semibold text-white hover:bg-brand-600"
                >
                  {createMutation.isPending && <Loader2 size={12} className="animate-spin" />}
                  <span>Register Employee</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};
export default Employees;
