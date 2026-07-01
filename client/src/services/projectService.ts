import api from './api';

export interface Project {
  id: string;
  name: string;
  description?: string;
  status: 'Planning' | 'Active' | 'Completed' | 'On_Hold';
  startDate: string;
  endDate?: string;
  budget?: number;
  managerId?: string;
  manager?: {
    id: string;
    firstName: string;
    lastName: string;
    employeeId: string;
  };
  departmentId?: string;
  department?: {
    id: string;
    name: string;
  };
  members?: ProjectMember[];
  tasks?: Task[];
  _count?: {
    members: number;
    tasks: number;
  };
  createdAt: string;
}

export interface ProjectMember {
  projectId: string;
  employeeId: string;
  role?: string;
  employee: {
    id: string;
    firstName: string;
    lastName: string;
    employeeId: string;
    position?: string;
    photo?: string;
  };
}

export interface Task {
  id: string;
  projectId: string;
  project?: {
    id: string;
    name: string;
  };
  title: string;
  description?: string;
  status: 'Todo' | 'In_Progress' | 'Review' | 'Completed';
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  dueDate?: string;
  assignedToId?: string;
  assignedTo?: {
    id: string;
    firstName: string;
    lastName: string;
    employeeId: string;
    photo?: string;
  };
  timeLogs?: TimeLog[];
  createdAt: string;
}

export interface TimeLog {
  id: string;
  taskId: string;
  employeeId: string;
  employee: {
    id: string;
    firstName: string;
    lastName: string;
    employeeId: string;
  };
  hoursLogged: number;
  date: string;
  description?: string;
  createdAt: string;
}

export const projectService = {
  getProjects: async (filters?: { departmentId?: string; managerId?: string }) => {
    const res = await api.get('/projects', { params: filters });
    return res.data.data.projects as Project[];
  },

  getProject: async (id: string) => {
    const res = await api.get(`/projects/${id}`);
    return res.data.data.project as Project;
  },

  createProject: async (data: any) => {
    const res = await api.post('/projects', data);
    return res.data.data.project as Project;
  },

  updateProject: async (id: string, data: any) => {
    const res = await api.put(`/projects/${id}`, data);
    return res.data.data.project as Project;
  },

  deleteProject: async (id: string) => {
    const res = await api.delete(`/projects/${id}`);
    return res.data;
  },

  addProjectMember: async (projectId: string, data: { employeeId: string; role?: string }) => {
    const res = await api.post(`/projects/${projectId}/members`, data);
    return res.data.data.member;
  },

  removeProjectMember: async (projectId: string, employeeId: string) => {
    const res = await api.delete(`/projects/${projectId}/members/${employeeId}`);
    return res.data;
  },

  getTasks: async (filters?: { projectId?: string; assignedToId?: string; status?: string }) => {
    const res = await api.get('/tasks', { params: filters });
    return res.data.data.tasks as Task[];
  },

  createTask: async (data: any) => {
    const res = await api.post('/tasks', data);
    return res.data.data.task as Task;
  },

  updateTask: async (id: string, data: any) => {
    const res = await api.put(`/tasks/${id}`, data);
    return res.data.data.task as Task;
  },

  deleteTask: async (id: string) => {
    const res = await api.delete(`/tasks/${id}`);
    return res.data;
  },

  createTimeLog: async (taskId: string, data: { hoursLogged: number; date: string; description?: string }) => {
    const res = await api.post(`/tasks/${taskId}/logs`, data);
    return res.data.data.timeLog as TimeLog;
  },

  getTimeLogs: async (taskId: string) => {
    const res = await api.get(`/tasks/${taskId}/logs`);
    return res.data.data.timeLogs as TimeLog[];
  },

  deleteTimeLog: async (logId: string) => {
    const res = await api.delete(`/tasks/logs/${logId}`);
    return res.data;
  },
};
