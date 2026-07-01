import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { projectService, Project, Task, TimeLog } from '../services/projectService';
import api from '../services/api';
import {
  FolderKanban,
  Plus,
  Users,
  Trash2,
  Clock,
  Calendar,
  DollarSign,
  Building,
  CheckCircle2,
  AlertCircle,
  X,
  UserPlus,
  User,
  ListTodo,
  TrendingUp,
  FileSpreadsheet,
  Loader2
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';

// Zod schemas
const projectSchema = z.object({
  name: z.string().min(2, 'Project name must be at least 2 characters'),
  description: z.string().optional(),
  status: z.enum(['Planning', 'Active', 'Completed', 'On_Hold']),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().optional().nullable(),
  budget: z.coerce.number().optional().nullable(),
  managerId: z.string().optional().nullable(),
  departmentId: z.string().optional().nullable(),
});

const taskSchema = z.object({
  title: z.string().min(2, 'Task title must be at least 2 characters'),
  description: z.string().optional(),
  priority: z.enum(['Low', 'Medium', 'High', 'Urgent']),
  dueDate: z.string().optional().nullable(),
  assignedToId: z.string().optional().nullable(),
});

const timeLogSchema = z.object({
  hoursLogged: z.coerce.number().positive('Hours logged must be positive'),
  date: z.string().min(1, 'Date is required'),
  description: z.string().optional(),
});

const addMemberSchema = z.object({
  employeeId: z.string().min(1, 'Please select an employee'),
  role: z.string().optional(),
});

type ProjectValues = z.infer<typeof projectSchema>;
type TaskValues = z.infer<typeof taskSchema>;
type TimeLogValues = z.infer<typeof timeLogSchema>;
type AddMemberValues = z.infer<typeof addMemberSchema>;

export const Projects: React.FC = () => {
  const { user } = useAuth();
  const userRole = user?.role || 'Employee';
  const employeeId = user?.employeeDetails?.id;
  const isManager = ['Super Admin', 'HR', 'Manager'].includes(userRole);

  const queryClient = useQueryClient();
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'board' | 'logs'>('board');

  // Modals state
  const [showAddProjectModal, setShowAddProjectModal] = useState(false);
  const [showAddTaskModal, setShowAddTaskModal] = useState(false);
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [showLogTimeModal, setShowLogTimeModal] = useState<string | null>(null); // taskId

  // Queries
  const { data: projects, isLoading: isProjectsLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: () => projectService.getProjects(),
  });

  const { data: selectedProject, isLoading: isProjectDetailLoading } = useQuery({
    queryKey: ['project', selectedProjectId],
    queryFn: () => selectedProjectId ? projectService.getProject(selectedProjectId) : null,
    enabled: !!selectedProjectId,
  });

  const { data: departments } = useQuery({
    queryKey: ['departments-list'],
    queryFn: async () => {
      const res = await api.get('/departments');
      return res.data.data.departments;
    },
    enabled: isManager,
  });

  const { data: employees } = useQuery({
    queryKey: ['employees-list'],
    queryFn: async () => {
      const res = await api.get('/employees', { params: { limit: 100 } });
      return res.data.data.employees;
    },
    enabled: isManager,
  });

  // Forms
  const projectForm = useForm<ProjectValues>({ resolver: zodResolver(projectSchema), defaultValues: { status: 'Planning' } });
  const taskForm = useForm<TaskValues>({ resolver: zodResolver(taskSchema), defaultValues: { priority: 'Medium' } });
  const timeLogForm = useForm<TimeLogValues>({ resolver: zodResolver(timeLogSchema), defaultValues: { date: new Date().toISOString().split('T')[0] } });
  const memberForm = useForm<AddMemberValues>({ resolver: zodResolver(addMemberSchema) });

  // Mutations
  const createProjectMutation = useMutation({
    mutationFn: (values: ProjectValues) => projectService.createProject(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast.success('Project created successfully!');
      setShowAddProjectModal(false);
      projectForm.reset();
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to create project.');
    }
  });

  const updateProjectStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: any }) => projectService.updateProject(id, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['project', selectedProjectId] });
      toast.success('Project status updated!');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to update project status.');
    }
  });

  const deleteProjectMutation = useMutation({
    mutationFn: (id: string) => projectService.deleteProject(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      setSelectedProjectId(null);
      toast.success('Project deleted successfully.');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to delete project.');
    }
  });

  const addMemberMutation = useMutation({
    mutationFn: (values: AddMemberValues) => {
      if (!selectedProjectId) throw new Error('No project selected');
      return projectService.addProjectMember(selectedProjectId, values);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', selectedProjectId] });
      toast.success('Team member added!');
      setShowAddMemberModal(false);
      memberForm.reset();
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to add member.');
    }
  });

  const removeMemberMutation = useMutation({
    mutationFn: (empId: string) => {
      if (!selectedProjectId) throw new Error('No project selected');
      return projectService.removeProjectMember(selectedProjectId, empId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', selectedProjectId] });
      toast.success('Member removed from project.');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to remove member.');
    }
  });

  const createTaskMutation = useMutation({
    mutationFn: (values: TaskValues) => {
      if (!selectedProjectId) throw new Error('No project selected');
      return projectService.createTask({ ...values, projectId: selectedProjectId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', selectedProjectId] });
      toast.success('Task created successfully!');
      setShowAddTaskModal(false);
      taskForm.reset();
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to create task.');
    }
  });

  const updateTaskStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: any }) => projectService.updateTask(id, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', selectedProjectId] });
      toast.success('Task status updated!');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to update task.');
    }
  });

  const deleteTaskMutation = useMutation({
    mutationFn: (id: string) => projectService.deleteTask(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', selectedProjectId] });
      toast.success('Task deleted.');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to delete task.');
    }
  });

  const createTimeLogMutation = useMutation({
    mutationFn: ({ taskId, values }: { taskId: string; values: TimeLogValues }) =>
      projectService.createTimeLog(taskId, values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', selectedProjectId] });
      toast.success('Time logged successfully!');
      setShowLogTimeModal(null);
      timeLogForm.reset({ date: new Date().toISOString().split('T')[0] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to log time.');
    }
  });

  // Calculate project progress
  const getProjectProgress = (project: any) => {
    if (!project.tasks || project.tasks.length === 0) return 0;
    const completed = project.tasks.filter((t: any) => t.status === 'Completed').length;
    return Math.round((completed / project.tasks.length) * 100);
  };

  // Helper colors
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Planning': return 'bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-400';
      case 'Active': return 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400';
      case 'Completed': return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400';
      case 'On_Hold': return 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400';
      default: return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'Low': return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400';
      case 'Medium': return 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400';
      case 'High': return 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400';
      case 'Urgent': return 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-dark-50">Project Workspace</h1>
          <p className="text-sm text-slate-500 dark:text-dark-400">
            Manage projects, organize tasks on a Kanban board, and track project time logs.
          </p>
        </div>
        {isManager && (
          <button
            onClick={() => setShowAddProjectModal(true)}
            className="flex items-center justify-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand-500/25 transition-all hover:bg-brand-600 focus:outline-none dark:shadow-brand-500/10"
          >
            <Plus size={16} />
            <span>New Project</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Side: Projects List */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-dark-800/80 dark:bg-dark-950">
            <h2 className="text-lg font-bold text-slate-900 dark:text-dark-50 flex items-center gap-2">
              <FolderKanban size={18} className="text-brand-500" />
              <span>Projects</span>
              {projects && (
                <span className="ml-auto rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:bg-dark-800 dark:text-dark-300">
                  {projects.length}
                </span>
              )}
            </h2>
            <div className="mt-4 divide-y divide-slate-100 dark:divide-dark-800/60 max-h-[60vh] overflow-y-auto pr-1">
              {isProjectsLoading ? (
                <div className="py-8 text-center text-slate-400 dark:text-dark-500">
                  <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent"></div>
                  <p className="mt-2 text-xs">Loading projects...</p>
                </div>
              ) : !projects || projects.length === 0 ? (
                <div className="py-8 text-center text-slate-400 dark:text-dark-500">
                  <AlertCircle className="mx-auto h-8 w-8" />
                  <p className="mt-2 text-sm">No projects assigned.</p>
                </div>
              ) : (
                projects.map((proj) => {
                  const progress = getProjectProgress(proj);
                  const isSelected = proj.id === selectedProjectId;
                  return (
                    <button
                      key={proj.id}
                      onClick={() => {
                        setSelectedProjectId(proj.id);
                        setActiveTab('board');
                      }}
                      className={`w-full text-left py-4 px-3 rounded-xl transition-all duration-150 flex flex-col gap-2 ${
                        isSelected
                          ? 'bg-brand-50/50 dark:bg-brand-950/10 border border-brand-200 dark:border-brand-900/50'
                          : 'hover:bg-slate-50 dark:hover:bg-dark-900/40 border border-transparent'
                      }`}
                    >
                      <div className="flex items-start justify-between w-full">
                        <span className="font-bold text-sm text-slate-800 dark:text-dark-200 group-hover:text-brand-600 dark:group-hover:text-brand-400 line-clamp-1">
                          {proj.name}
                        </span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${getStatusColor(proj.status)}`}>
                          {proj.status.replace('_', ' ')}
                        </span>
                      </div>
                      
                      {proj.description && (
                        <p className="text-xs text-slate-400 dark:text-dark-400 line-clamp-1">{proj.description}</p>
                      )}

                      {/* Progress bar */}
                      <div className="w-full mt-1">
                        <div className="flex justify-between items-center text-[10px] text-slate-400 dark:text-dark-500 mb-1">
                          <span>Progress</span>
                          <span className="font-semibold text-slate-700 dark:text-dark-300">{progress}%</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-dark-800">
                          <div
                            className="h-full rounded-full bg-brand-500 transition-all duration-350"
                            style={{ width: `${progress}%` }}
                          ></div>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Selected Project Workspace */}
        <div className="lg:col-span-8 space-y-6">
          {!selectedProjectId ? (
            <div className="flex h-[60vh] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300/80 bg-white p-8 text-center dark:border-dark-800/80 dark:bg-dark-950">
              <FolderKanban size={48} className="text-slate-300 dark:text-dark-700" />
              <h3 className="mt-4 text-lg font-bold text-slate-700 dark:text-dark-300">Select a Project</h3>
              <p className="mt-2 max-w-xs text-sm text-slate-400 dark:text-dark-500">
                Choose a project from the left panel to display members, tasks, Kanban board, and track time logs.
              </p>
            </div>
          ) : isProjectDetailLoading ? (
            <div className="flex h-[60vh] items-center justify-center rounded-2xl border border-slate-200/80 bg-white dark:border-dark-800/80 dark:bg-dark-950">
              <div className="text-center text-slate-400 dark:text-dark-500">
                <Loader2 className="mx-auto h-10 w-10 animate-spin text-brand-500" />
                <p className="mt-3 text-sm">Loading project details...</p>
              </div>
            </div>
          ) : !selectedProject ? (
            <div className="flex h-[60vh] items-center justify-center rounded-2xl border border-slate-200/80 bg-white dark:border-dark-800/80 dark:bg-dark-950">
              <div className="text-center text-rose-500">
                <AlertCircle className="mx-auto h-10 w-10" />
                <p className="mt-3 text-sm">Project details not found.</p>
              </div>
            </div>
          ) : (
            <>
              {/* Project Title Card */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-dark-800/80 dark:bg-dark-950 space-y-4">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex items-center gap-3">
                      <h2 className="text-xl font-bold text-slate-900 dark:text-dark-50">{selectedProject.name}</h2>
                      <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold ${getStatusColor(selectedProject.status)}`}>
                        {selectedProject.status.replace('_', ' ')}
                      </span>
                    </div>
                    {selectedProject.description && (
                      <p className="mt-2 text-sm text-slate-500 dark:text-dark-400 max-w-2xl">{selectedProject.description}</p>
                    )}
                  </div>
                  {isManager && (
                    <div className="flex items-center gap-2">
                      <select
                        value={selectedProject.status}
                        onChange={(e) => updateProjectStatusMutation.mutate({ id: selectedProject.id, status: e.target.value })}
                        className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 bg-white hover:bg-slate-50 focus:outline-none dark:border-dark-800 dark:bg-dark-900 dark:text-dark-300 dark:hover:bg-dark-800/50"
                      >
                        <option value="Planning">Planning</option>
                        <option value="Active">Active</option>
                        <option value="Completed">Completed</option>
                        <option value="On_Hold">On Hold</option>
                      </select>
                      {userRole === 'Super Admin' && (
                        <button
                          onClick={() => {
                            if (window.confirm('Are you sure you want to delete this project? All tasks and memberships will be lost.')) {
                              deleteProjectMutation.mutate(selectedProject.id);
                            }
                          }}
                          className="rounded-xl p-2 text-rose-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/20"
                          title="Delete Project"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Metadata badges */}
                <div className="grid grid-cols-2 gap-4 md:grid-cols-4 pt-2 border-t border-slate-100 dark:border-dark-900/60 text-xs">
                  <div className="flex items-center gap-2 text-slate-500 dark:text-dark-400">
                    <Building size={14} className="text-slate-400 dark:text-dark-500" />
                    <div>
                      <p className="text-[10px] text-slate-400 dark:text-dark-500 uppercase">Department</p>
                      <p className="font-semibold text-slate-700 dark:text-dark-300">
                        {selectedProject.department?.name || 'Unassigned'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-slate-500 dark:text-dark-400">
                    <User size={14} className="text-slate-400 dark:text-dark-500" />
                    <div>
                      <p className="text-[10px] text-slate-400 dark:text-dark-500 uppercase">Manager</p>
                      <p className="font-semibold text-slate-700 dark:text-dark-300">
                        {selectedProject.manager ? `${selectedProject.manager.firstName} ${selectedProject.manager.lastName}` : 'Unassigned'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-slate-500 dark:text-dark-400">
                    <Calendar size={14} className="text-slate-400 dark:text-dark-500" />
                    <div>
                      <p className="text-[10px] text-slate-400 dark:text-dark-500 uppercase">Timeline</p>
                      <p className="font-semibold text-slate-700 dark:text-dark-300">
                        {new Date(selectedProject.startDate).toLocaleDateString()}
                        {selectedProject.endDate && ` - ${new Date(selectedProject.endDate).toLocaleDateString()}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-slate-500 dark:text-dark-400">
                    <DollarSign size={14} className="text-slate-400 dark:text-dark-500" />
                    <div>
                      <p className="text-[10px] text-slate-400 dark:text-dark-500 uppercase">Budget</p>
                      <p className="font-semibold text-slate-700 dark:text-dark-300">
                        {selectedProject.budget ? `$${selectedProject.budget.toLocaleString()}` : 'Not Spec.'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Team Members Section */}
                <div className="pt-4 border-t border-slate-100 dark:border-dark-900/60">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-bold text-slate-400 dark:text-dark-500 uppercase flex items-center gap-1.5">
                      <Users size={12} />
                      <span>Project Team ({selectedProject.members?.length || 0})</span>
                    </h3>
                    {isManager && (
                      <button
                        onClick={() => setShowAddMemberModal(true)}
                        className="text-xs font-semibold text-brand-500 hover:text-brand-600 flex items-center gap-1"
                      >
                        <UserPlus size={12} />
                        <span>Add Member</span>
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selectedProject.members?.map((member: any) => (
                      <div
                        key={member.employeeId}
                        className="group relative flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-1.5 border border-slate-100 dark:bg-dark-900/30 dark:border-dark-800/40 text-xs font-medium text-slate-600 dark:text-dark-300"
                      >
                        <span>{member.employee.firstName} {member.employee.lastName}</span>
                        {member.role && (
                          <span className="text-[10px] text-slate-400 dark:text-dark-500">({member.role})</span>
                        )}
                        {isManager && (
                          <button
                            onClick={() => {
                              if (window.confirm(`Remove ${member.employee.firstName} from project?`)) {
                                removeMemberMutation.mutate(member.employeeId);
                              }
                            }}
                            className="text-slate-300 hover:text-rose-500 transition-colors ml-1"
                            title="Remove Member"
                          >
                            <X size={12} />
                          </button>
                        )}
                      </div>
                    ))}
                    {!selectedProject.members || selectedProject.members.length === 0 && (
                      <p className="text-xs text-slate-400 dark:text-dark-500">No members assigned to this project.</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Tabs */}
              <div className="flex border-b border-slate-200 dark:border-dark-850">
                <button
                  onClick={() => setActiveTab('board')}
                  className={`flex items-center gap-2 px-6 py-3 border-b-2 text-sm font-semibold transition-all ${
                    activeTab === 'board'
                      ? 'border-brand-500 text-brand-500'
                      : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-dark-400 dark:hover:text-dark-200'
                  }`}
                >
                  <ListTodo size={16} />
                  <span>Kanban Board</span>
                </button>
                <button
                  onClick={() => setActiveTab('logs')}
                  className={`flex items-center gap-2 px-6 py-3 border-b-2 text-sm font-semibold transition-all ${
                    activeTab === 'logs'
                      ? 'border-brand-500 text-brand-500'
                      : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-dark-400 dark:hover:text-dark-200'
                  }`}
                >
                  <FileSpreadsheet size={16} />
                  <span>Project Time Logs</span>
                </button>
              </div>

              {/* Tab Contents */}
              {activeTab === 'board' ? (
                <div className="space-y-4">
                  {/* Board Actions */}
                  {isManager && (
                    <div className="flex justify-end">
                      <button
                        onClick={() => setShowAddTaskModal(true)}
                        className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 shadow-sm focus:outline-none dark:border-dark-800 dark:bg-dark-900 dark:text-dark-300 dark:hover:bg-dark-800"
                      >
                        <Plus size={14} className="text-brand-500" />
                        <span>Add Task</span>
                      </button>
                    </div>
                  )}

                  {/* Kanban Columns */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {(['Todo', 'In_Progress', 'Review', 'Completed'] as const).map((columnStatus) => {
                      const columnTasks = selectedProject.tasks?.filter((t) => t.status === columnStatus) || [];
                      const columnName = {
                        Todo: 'To Do',
                        In_Progress: 'In Progress',
                        Review: 'In Review',
                        Completed: 'Completed'
                      }[columnStatus];
                      
                      return (
                        <div key={columnStatus} className="flex flex-col gap-3 rounded-2xl bg-slate-50/50 p-4 border border-slate-100 dark:bg-dark-950/20 dark:border-dark-850">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-xs uppercase text-slate-500 dark:text-dark-400">{columnName}</span>
                            <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-dark-800 dark:text-dark-300">
                              {columnTasks.length}
                            </span>
                          </div>

                          <div className="flex-1 flex flex-col gap-3 min-h-[40vh]">
                            {columnTasks.map((task) => {
                              const isTaskAssignee = task.assignedToId === employeeId;
                              const canModifyTask = isManager || isTaskAssignee;
                              
                              return (
                                <div
                                  key={task.id}
                                  className="group rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:shadow-md transition-shadow dark:border-dark-800 dark:bg-dark-950 space-y-3"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <h4 className="font-bold text-xs text-slate-800 dark:text-dark-200 leading-snug line-clamp-2">
                                      {task.title}
                                    </h4>
                                    {isManager && (
                                      <button
                                        onClick={() => {
                                          if (window.confirm('Delete this task?')) {
                                            deleteTaskMutation.mutate(task.id);
                                          }
                                        }}
                                        className="text-slate-300 hover:text-rose-500 transition-colors opacity-0 group-hover:opacity-100"
                                        title="Delete Task"
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    )}
                                  </div>

                                  {task.description && (
                                    <p className="text-[11px] text-slate-400 dark:text-dark-400 line-clamp-2 leading-relaxed">
                                      {task.description}
                                    </p>
                                  )}

                                  {/* Task Footer Info */}
                                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-dark-900/60 text-[10px]">
                                    <span className={`px-2 py-0.5 rounded-full font-semibold ${getPriorityColor(task.priority)}`}>
                                      {task.priority}
                                    </span>
                                    {task.dueDate && (
                                      <span className="text-slate-400 dark:text-dark-500 flex items-center gap-1">
                                        <Calendar size={10} />
                                        {new Date(task.dueDate).toLocaleDateString()}
                                      </span>
                                    )}
                                  </div>

                                  {/* Assignee & Actions */}
                                  <div className="flex items-center justify-between pt-1 text-[11px]">
                                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-dark-400 font-medium">
                                      <div className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-100 text-brand-700 text-[10px] font-bold dark:bg-brand-950 dark:text-brand-400 border border-brand-200 dark:border-brand-900">
                                        {task.assignedTo ? task.assignedTo.firstName[0].toUpperCase() : '?'}
                                      </div>
                                      <span className="line-clamp-1">
                                        {task.assignedTo ? `${task.assignedTo.firstName} ${task.assignedTo.lastName[0]}.` : 'Unassigned'}
                                      </span>
                                    </div>
                                    
                                    <button
                                      onClick={() => setShowAddProjectModal(false) /* placeholder to prevent lint */}
                                      className="hidden" // silent spacer
                                    />

                                    <div className="flex items-center gap-1">
                                      {/* Log time option */}
                                      {isTaskAssignee && (
                                        <button
                                          onClick={() => setShowLogTimeModal(task.id)}
                                          className="text-[10px] font-bold text-brand-500 hover:text-brand-650 flex items-center gap-0.5 bg-brand-50/50 hover:bg-brand-50 dark:bg-brand-950/15 px-2 py-0.5 rounded-lg border border-brand-100/50 dark:border-brand-900/40"
                                          title="Log work hours"
                                        >
                                          <Clock size={10} />
                                          <span>Log</span>
                                        </button>
                                      )}

                                      {/* Status Selector Dropdown */}
                                      {canModifyTask && (
                                        <select
                                          value={task.status}
                                          onChange={(e) => updateTaskStatusMutation.mutate({ id: task.id, status: e.target.value })}
                                          className="rounded-lg border border-slate-200 bg-white py-0.5 px-1.5 text-[10px] font-bold text-slate-500 hover:bg-slate-50 focus:outline-none dark:border-dark-800 dark:bg-dark-900 dark:text-dark-400"
                                        >
                                          <option value="Todo">To Do</option>
                                          <option value="In_Progress">In Progress</option>
                                          <option value="Review">In Review</option>
                                          <option value="Completed">Completed</option>
                                        </select>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                            
                            {columnTasks.length === 0 && (
                              <div className="flex-1 flex items-center justify-center border border-dashed border-slate-200 rounded-2xl py-8 text-slate-400/60 dark:border-dark-850 dark:text-dark-700 text-xs">
                                Empty Column
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                /* Time Logs Tab */
                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-dark-800/80 dark:bg-dark-950 space-y-4">
                  <h3 className="text-md font-bold text-slate-900 dark:text-dark-50 flex items-center gap-2">
                    <Clock size={16} className="text-brand-500" />
                    <span>Project Time Logs</span>
                  </h3>
                  
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-100 text-slate-400 dark:border-dark-900/60 dark:text-dark-500 uppercase font-semibold text-[10px] tracking-wider">
                          <th className="py-3 px-4">Task</th>
                          <th className="py-3 px-4">Employee</th>
                          <th className="py-3 px-4">Date</th>
                          <th className="py-3 px-4 text-center">Hours</th>
                          <th className="py-3 px-4">Notes</th>
                          {isManager && <th className="py-3 px-4 text-right">Actions</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-dark-900/60 text-slate-600 dark:text-dark-300">
                        {selectedProject.tasks?.flatMap((task) => 
                          (task.timeLogs || []).map((log: any) => (
                            <tr key={log.id} className="hover:bg-slate-50/50 dark:hover:bg-dark-900/10">
                              <td className="py-3 px-4 font-bold text-slate-700 dark:text-dark-200">{task.title}</td>
                              <td className="py-3 px-4">{log.employee.firstName} {log.employee.lastName}</td>
                              <td className="py-3 px-4">{new Date(log.date).toLocaleDateString()}</td>
                              <td className="py-3 px-4 text-center font-semibold text-slate-800 dark:text-dark-100">{log.hoursLogged} hrs</td>
                              <td className="py-3 px-4 italic text-slate-400 max-w-[200px] truncate" title={log.description}>{log.description || '-'}</td>
                              {isManager && (
                                <td className="py-3 px-4 text-right">
                                  <button
                                    onClick={() => {
                                      if (window.confirm('Delete this time log entry?')) {
                                        projectService.deleteTimeLog(log.id).then(() => {
                                          queryClient.invalidateQueries({ queryKey: ['project', selectedProjectId] });
                                          toast.success('Time log entry deleted.');
                                        });
                                      }
                                    }}
                                    className="text-slate-300 hover:text-rose-500 transition-colors"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </td>
                              )}
                            </tr>
                          ))
                        )}
                        {(!selectedProject.tasks || selectedProject.tasks.every(t => !t.timeLogs || t.timeLogs.length === 0)) && (
                          <tr>
                            <td colSpan={6} className="py-8 text-center text-slate-400 dark:text-dark-500">
                              No time logs recorded for this project's tasks.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* CREATE PROJECT MODAL */}
      {showAddProjectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl dark:bg-dark-950 border border-slate-100 dark:border-dark-850 space-y-4 animate-scale-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-dark-900/60">
              <h3 className="text-lg font-bold text-slate-900 dark:text-dark-50">Create New Project</h3>
              <button onClick={() => setShowAddProjectModal(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-dark-900">
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={projectForm.handleSubmit((v) => createProjectMutation.mutate(v))} className="space-y-4 text-xs font-semibold">
              <div className="space-y-1">
                <label className="text-slate-500 dark:text-dark-400">Project Name *</label>
                <input
                  type="text"
                  {...projectForm.register('name')}
                  className="w-full rounded-xl border border-slate-200/80 px-3.5 py-2.5 text-xs focus:border-brand-500 focus:outline-none dark:border-dark-800 dark:bg-dark-900 dark:text-dark-100"
                  placeholder="E.g., Website Redesign"
                />
                {projectForm.formState.errors.name && (
                  <p className="text-rose-500 text-[10px] mt-0.5">{projectForm.formState.errors.name.message}</p>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-slate-500 dark:text-dark-400">Description</label>
                <textarea
                  {...projectForm.register('description')}
                  className="w-full rounded-xl border border-slate-200/80 px-3.5 py-2 text-xs focus:border-brand-500 focus:outline-none dark:border-dark-800 dark:bg-dark-900 dark:text-dark-100 h-20"
                  placeholder="Outline the project deliverables..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-slate-500 dark:text-dark-400">Start Date *</label>
                  <input
                    type="date"
                    {...projectForm.register('startDate')}
                    className="w-full rounded-xl border border-slate-200/80 px-3.5 py-2.5 text-xs focus:border-brand-500 focus:outline-none dark:border-dark-800 dark:bg-dark-900 dark:text-dark-100"
                  />
                  {projectForm.formState.errors.startDate && (
                    <p className="text-rose-500 text-[10px] mt-0.5">{projectForm.formState.errors.startDate.message}</p>
                  )}
                </div>
                <div className="space-y-1">
                  <label className="text-slate-500 dark:text-dark-400">End Date</label>
                  <input
                    type="date"
                    {...projectForm.register('endDate')}
                    className="w-full rounded-xl border border-slate-200/80 px-3.5 py-2.5 text-xs focus:border-brand-500 focus:outline-none dark:border-dark-800 dark:bg-dark-900 dark:text-dark-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1 col-span-1">
                  <label className="text-slate-500 dark:text-dark-400">Budget ($)</label>
                  <input
                    type="number"
                    {...projectForm.register('budget')}
                    className="w-full rounded-xl border border-slate-200/80 px-3.5 py-2.5 text-xs focus:border-brand-500 focus:outline-none dark:border-dark-800 dark:bg-dark-900 dark:text-dark-100"
                    placeholder="5000"
                  />
                </div>
                <div className="space-y-1 col-span-1">
                  <label className="text-slate-500 dark:text-dark-400">Manager</label>
                  <select
                    {...projectForm.register('managerId')}
                    className="w-full rounded-xl border border-slate-200/80 px-3 py-2.5 text-xs focus:border-brand-500 focus:outline-none dark:border-dark-800 dark:bg-dark-900 dark:text-dark-100"
                  >
                    <option value="">Unassigned</option>
                    {employees?.map((emp: any) => (
                      <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1 col-span-1">
                  <label className="text-slate-500 dark:text-dark-400">Department</label>
                  <select
                    {...projectForm.register('departmentId')}
                    className="w-full rounded-xl border border-slate-200/80 px-3 py-2.5 text-xs focus:border-brand-500 focus:outline-none dark:border-dark-800 dark:bg-dark-900 dark:text-dark-100"
                  >
                    <option value="">Unassigned</option>
                    {departments?.map((dept: any) => (
                      <option key={dept.id} value={dept.id}>{dept.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-dark-900/60">
                <button
                  type="button"
                  onClick={() => setShowAddProjectModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-50 dark:border-dark-800 dark:text-dark-400 dark:hover:bg-dark-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createProjectMutation.isPending}
                  className="rounded-xl bg-brand-500 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-600 focus:outline-none flex items-center gap-1.5"
                >
                  {createProjectMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Save Project</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE TASK MODAL */}
      {showAddTaskModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-dark-950 border border-slate-100 dark:border-dark-850 space-y-4 animate-scale-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-dark-900/60">
              <h3 className="text-lg font-bold text-slate-900 dark:text-dark-50">Create Project Task</h3>
              <button onClick={() => setShowAddTaskModal(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-dark-900">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={taskForm.handleSubmit((v) => createTaskMutation.mutate(v))} className="space-y-4 text-xs font-semibold">
              <div className="space-y-1">
                <label className="text-slate-500 dark:text-dark-400">Task Title *</label>
                <input
                  type="text"
                  {...taskForm.register('title')}
                  className="w-full rounded-xl border border-slate-200/80 px-3.5 py-2.5 text-xs focus:border-brand-500 focus:outline-none dark:border-dark-800 dark:bg-dark-900 dark:text-dark-100"
                  placeholder="E.g., Implement login validation"
                />
                {taskForm.formState.errors.title && (
                  <p className="text-rose-500 text-[10px] mt-0.5">{taskForm.formState.errors.title.message}</p>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-slate-500 dark:text-dark-400">Description</label>
                <textarea
                  {...taskForm.register('description')}
                  className="w-full rounded-xl border border-slate-200/80 px-3.5 py-2 text-xs focus:border-brand-500 focus:outline-none dark:border-dark-800 dark:bg-dark-900 dark:text-dark-100 h-20"
                  placeholder="Outline the steps required..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-slate-500 dark:text-dark-400">Priority</label>
                  <select
                    {...taskForm.register('priority')}
                    className="w-full rounded-xl border border-slate-200/80 px-3 py-2.5 text-xs focus:border-brand-500 focus:outline-none dark:border-dark-800 dark:bg-dark-900 dark:text-dark-100"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-slate-500 dark:text-dark-400">Due Date</label>
                  <input
                    type="date"
                    {...taskForm.register('dueDate')}
                    className="w-full rounded-xl border border-slate-200/80 px-3.5 py-2.5 text-xs focus:border-brand-500 focus:outline-none dark:border-dark-800 dark:bg-dark-900 dark:text-dark-100"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-slate-500 dark:text-dark-400">Assign To</label>
                <select
                  {...taskForm.register('assignedToId')}
                  className="w-full rounded-xl border border-slate-200/80 px-3 py-2.5 text-xs focus:border-brand-500 focus:outline-none dark:border-dark-800 dark:bg-dark-900 dark:text-dark-100"
                >
                  <option value="">Unassigned</option>
                  {selectedProject?.members?.map((m: any) => (
                    <option key={m.employeeId} value={m.employeeId}>{m.employee.firstName} {m.employee.lastName}</option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-dark-900/60">
                <button
                  type="button"
                  onClick={() => setShowAddTaskModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-50 dark:border-dark-800 dark:text-dark-400 dark:hover:bg-dark-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createTaskMutation.isPending}
                  className="rounded-xl bg-brand-500 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-600 focus:outline-none flex items-center gap-1.5"
                >
                  {createTaskMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Save Task</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD MEMBER MODAL */}
      {showAddMemberModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-dark-950 border border-slate-100 dark:border-dark-850 space-y-4 animate-scale-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-dark-900/60">
              <h3 className="text-lg font-bold text-slate-900 dark:text-dark-50">Add Project Member</h3>
              <button onClick={() => setShowAddMemberModal(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-dark-900">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={memberForm.handleSubmit((v) => addMemberMutation.mutate(v))} className="space-y-4 text-xs font-semibold">
              <div className="space-y-1">
                <label className="text-slate-500 dark:text-dark-400">Employee *</label>
                <select
                  {...memberForm.register('employeeId')}
                  className="w-full rounded-xl border border-slate-200/80 px-3 py-2.5 text-xs focus:border-brand-500 focus:outline-none dark:border-dark-800 dark:bg-dark-900 dark:text-dark-100"
                >
                  <option value="">Select Employee...</option>
                  {employees?.filter((emp: any) => !selectedProject?.members?.some((m: any) => m.employeeId === emp.id)).map((emp: any) => (
                    <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName} ({emp.position})</option>
                  ))}
                </select>
                {memberForm.formState.errors.employeeId && (
                  <p className="text-rose-500 text-[10px] mt-0.5">{memberForm.formState.errors.employeeId.message}</p>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-slate-500 dark:text-dark-400">Project Role / Title</label>
                <input
                  type="text"
                  {...memberForm.register('role')}
                  className="w-full rounded-xl border border-slate-200/80 px-3.5 py-2.5 text-xs focus:border-brand-500 focus:outline-none dark:border-dark-800 dark:bg-dark-900 dark:text-dark-100"
                  placeholder="E.g., Backend Developer, QA Engineer"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-dark-900/60">
                <button
                  type="button"
                  onClick={() => setShowAddMemberModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-50 dark:border-dark-800 dark:text-dark-400 dark:hover:bg-dark-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addMemberMutation.isPending}
                  className="rounded-xl bg-brand-500 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-600 focus:outline-none flex items-center gap-1.5"
                >
                  {addMemberMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Add Member</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LOG TIME MODAL */}
      {showLogTimeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-dark-950 border border-slate-100 dark:border-dark-850 space-y-4 animate-scale-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-dark-900/60">
              <h3 className="text-lg font-bold text-slate-900 dark:text-dark-50">Log Hours Worked</h3>
              <button onClick={() => setShowLogTimeModal(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-dark-900">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={timeLogForm.handleSubmit((v) => createTimeLogMutation.mutate({ taskId: showLogTimeModal, values: v }))} className="space-y-4 text-xs font-semibold">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-slate-500 dark:text-dark-400">Hours Logged *</label>
                  <input
                    type="number"
                    step="0.5"
                    {...timeLogForm.register('hoursLogged')}
                    className="w-full rounded-xl border border-slate-200/80 px-3.5 py-2.5 text-xs focus:border-brand-500 focus:outline-none dark:border-dark-800 dark:bg-dark-900 dark:text-dark-100"
                    placeholder="E.g., 4.5"
                  />
                  {timeLogForm.formState.errors.hoursLogged && (
                    <p className="text-rose-500 text-[10px] mt-0.5">{timeLogForm.formState.errors.hoursLogged.message}</p>
                  )}
                </div>
                <div className="space-y-1">
                  <label className="text-slate-500 dark:text-dark-400">Date *</label>
                  <input
                    type="date"
                    {...timeLogForm.register('date')}
                    className="w-full rounded-xl border border-slate-200/80 px-3.5 py-2.5 text-xs focus:border-brand-500 focus:outline-none dark:border-dark-800 dark:bg-dark-900 dark:text-dark-100"
                  />
                  {timeLogForm.formState.errors.date && (
                    <p className="text-rose-500 text-[10px] mt-0.5">{timeLogForm.formState.errors.date.message}</p>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-slate-500 dark:text-dark-400">Work Description / Notes</label>
                <textarea
                  {...timeLogForm.register('description')}
                  className="w-full rounded-xl border border-slate-200/80 px-3.5 py-2 text-xs focus:border-brand-500 focus:outline-none dark:border-dark-800 dark:bg-dark-900 dark:text-dark-100 h-20"
                  placeholder="Detail the work done during these hours..."
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-dark-900/60">
                <button
                  type="button"
                  onClick={() => setShowLogTimeModal(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-50 dark:border-dark-800 dark:text-dark-400 dark:hover:bg-dark-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createTimeLogMutation.isPending}
                  className="rounded-xl bg-brand-500 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-600 focus:outline-none flex items-center gap-1.5"
                >
                  {createTimeLogMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Log Time</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Projects;
