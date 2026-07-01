import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { Building2, Plus, Edit3, Trash2, User, Loader2, X, AlertCircle } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';

const departmentSchema = z.object({
  name: z.string().min(2, 'Department name must be at least 2 characters'),
  description: z.string().optional(),
  managerId: z.string().optional().nullable(),
});

type DepartmentValues = z.infer<typeof departmentSchema>;

export const Departments: React.FC = () => {
  const queryClient = useQueryClient();
  const [showAddModal, setShowAddModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  // Queries
  const { data: departments, isLoading } = useQuery({
    queryKey: ['departments'],
    queryFn: async () => {
      const res = await api.get('/departments');
      return res.data.data.departments;
    }
  });

  const { data: managers } = useQuery({
    queryKey: ['managers-list'],
    queryFn: async () => {
      const res = await api.get('/employees', { params: { limit: 100 } });
      return res.data.data.employees;
    }
  });

  // Forms
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<DepartmentValues>({
    resolver: zodResolver(departmentSchema),
  });

  // Create Mutation
  const createMutation = useMutation({
    mutationFn: async (values: DepartmentValues) => {
      await api.post('/departments', values);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['departments'] });
      toast.success('Department created!');
      setShowAddModal(false);
      reset();
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to create department.');
    }
  });

  // Update Mutation
  const updateMutation = useMutation({
    mutationFn: async (values: DepartmentValues) => {
      await api.put(`/departments/${editId}`, values);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['departments'] });
      toast.success('Department updated!');
      setEditId(null);
      reset();
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to update department.');
    }
  });

  // Delete Mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/departments/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['departments'] });
      toast.success('Department deleted.');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to delete. Ensure department has no active employees.');
    }
  });

  const handleEdit = (dept: any) => {
    setEditId(dept.id);
    setValue('name', dept.name);
    setValue('description', dept.description || '');
    setValue('managerId', dept.managerId || '');
  };

  const handleCancelEdit = () => {
    setEditId(null);
    reset();
  };

  const onSubmit = (values: DepartmentValues) => {
    const payload = {
      ...values,
      managerId: values.managerId || null,
    };
    if (editId) {
      updateMutation.mutate(payload);
    } else {
      createMutation.mutate(payload);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800 dark:text-dark-50">Department Directory</h1>
          <p className="text-xs text-slate-400 dark:text-dark-400 mt-0.5">Manage operational teams, headcount budgets, and leads</p>
        </div>
        <button
          onClick={() => { handleCancelEdit(); setShowAddModal(true); }}
          className="flex items-center space-x-2 rounded-xl bg-brand-500 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-brand-500/25 hover:bg-brand-600 dark:shadow-brand-500/10"
        >
          <Plus size={16} />
          <span>New Department</span>
        </button>
      </div>

      {/* Grid of Department Cards */}
      {isLoading ? (
        <div className="flex justify-center items-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(departments || []).map((dept: any) => (
            <div
              key={dept.id}
              className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-premium dark:border-dark-800/80 dark:bg-dark-800 flex flex-col justify-between"
            >
              <div>
                {/* Top Title/Actions */}
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500/10 text-brand-500">
                    <Building2 size={20} />
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleEdit(dept)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-brand-500 hover:bg-slate-50 dark:hover:bg-dark-750"
                      title="Edit Department"
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      onClick={() => deleteMutation.mutate(dept.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-slate-50 dark:hover:bg-dark-750"
                      title="Delete Department"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Info */}
                <div className="mt-4">
                  <h3 className="text-base font-bold text-slate-800 dark:text-dark-50">{dept.name}</h3>
                  <p className="text-[11px] text-slate-400 dark:text-dark-400 mt-1 leading-relaxed line-clamp-2">
                    {dept.description || 'No description provided.'}
                  </p>
                </div>
              </div>

              {/* Footer details */}
              <div className="mt-6 border-t border-slate-100 pt-4 dark:border-dark-700/50 flex items-center justify-between text-xs text-slate-500 dark:text-dark-400">
                <div className="flex items-center space-x-1.5">
                  <User size={12} className="text-slate-400" />
                  <span>
                    Lead: <span className="font-semibold text-slate-700 dark:text-dark-300">
                      {dept.manager ? `${dept.manager.firstName} ${dept.manager.lastName}` : 'Unassigned'}
                    </span>
                  </span>
                </div>
                <span className="bg-brand-500/10 text-brand-600 dark:text-brand-400 px-2 py-0.5 rounded-md font-bold text-[10px]">
                  {dept._count?.employees || 0} Staff
                </span>
              </div>

            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      {(showAddModal || editId) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs font-sans">
          <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-6 shadow-premium dark:border-dark-800/80 dark:bg-dark-800">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-dark-700/50">
              <h3 className="text-sm font-bold text-slate-800 dark:text-dark-50">
                {editId ? 'Modify Department Details' : 'Establish New Department'}
              </h3>
              <button
                onClick={() => { setShowAddModal(false); handleCancelEdit(); }}
                className="text-slate-400 hover:bg-slate-50 p-1.5 rounded-lg"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4 text-xs">
              
              {/* Name */}
              <div>
                <label className="font-semibold text-slate-600 dark:text-dark-300">Department Name</label>
                <input
                  type="text"
                  {...register('name')}
                  placeholder="e.g. Sales, Quality Assurance"
                  className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-50"
                />
                {errors.name && <p className="text-[10px] text-red-500 mt-1">{errors.name.message}</p>}
              </div>

              {/* Description */}
              <div>
                <label className="font-semibold text-slate-600 dark:text-dark-300">Description</label>
                <textarea
                  {...register('description')}
                  rows={3}
                  placeholder="Describe the department responsibilities, objectives..."
                  className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-50"
                ></textarea>
              </div>

              {/* Manager */}
              <div>
                <label className="font-semibold text-slate-600 dark:text-dark-300">Assign Team Lead / Manager</label>
                <select
                  {...register('managerId')}
                  className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-300"
                >
                  <option value="">Leave Unassigned</option>
                  {(managers || []).map((m: any) => (
                    <option key={m.id} value={m.id}>{m.firstName} {m.lastName}</option>
                  ))}
                </select>
              </div>

              {/* Form Action Buttons */}
              <div className="flex justify-end space-x-3 border-t border-slate-100 pt-4 dark:border-dark-700/50">
                <button
                  type="button"
                  onClick={() => { setShowAddModal(false); handleCancelEdit(); }}
                  className="rounded-lg bg-slate-100 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-200 dark:bg-dark-700 dark:text-dark-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="flex items-center space-x-1.5 rounded-lg bg-brand-500 px-4 py-2 font-semibold text-white hover:bg-brand-600"
                >
                  {(createMutation.isPending || updateMutation.isPending) && <Loader2 size={12} className="animate-spin" />}
                  <span>{editId ? 'Update Settings' : 'Create Department'}</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};
export default Departments;
