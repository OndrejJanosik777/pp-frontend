import { createSlice } from '@reduxjs/toolkit'
// global state related to api 

export const apiSlice = createSlice({
    name: 'api',
    initialState: {
        userProfile: {
            id: 0,
            password: "",
            last_login: "",
            is_superuser: false,
            username: "...",
            first_name: "",
            last_name: "",
            email: "",
            is_staff: "",
            is_active: "",
            date_joined: "",
            groups: [],
            user_permissions: [],
        },
        baseUrl: "",
        // dateOffset: 0,
        taskTypes: [],
        milestoneTypes: [],
        projects: [],
        employees: [],
        // spinnerFetchingProjects: true,
    },
    reducers: {
        fetch_userProfile: (state, action) => { },
        update_userProfile: (state, action) => {
            state.userProfile = { ...action.payload };
        },
        //
        fetch_taskTypes: (state, action) => { },
        update_TaskTypes: (state, action) => {
            state.taskTypes = [...action.payload];
        },
        //
        fetch_milestoneTypes: (state, action) => { },
        update_milestoneTypes: (state, action) => {
            state.milestoneTypes = [...action.payload];
        },
        // 
        fetch_projects: (state, action) => { },
        update_projects: (state, action) => {
            state.projects = [...action.payload];
        },
        //
        taskStatusChanged: (state, { payload: { taskId, status } }) => {
            for (const project of state.projects) {
                for (const milestone of project.milestone_items) {
                    const task = milestone.tasks.find(item => item.task_id === taskId);
                    if (task) {
                        task.task_status_percentage = status;
                        return;
                    }
                }
            }
        },
        documentSaved: (state, { payload: doc }) => {
            const project = state.projects.find(item => item.id === doc.project);
            if (!project) return;
            const summary = project.documents.find(item => item.id === doc.id);
            if (summary) summary.acceptance_status = doc.acceptance_status;
            for (const milestone of project.milestone_items) {
                const task = milestone.tasks.find(item => item.document_id === doc.id);
                if (!task) continue;
                task.document_deadline = doc.deadline;
                task.document_name = doc.name;
                task.document_number = doc.number;
                task.document_revision = doc.revision;
                task.document_acceptance_status = doc.acceptance_status;
                task.document_last_status_update = doc.last_status_update;
                if (doc.task) task.task_status_percentage = doc.task.status;
            }
        },
        documentDeadlineChanged: (state, { payload }) => {
            const project = state.projects.find(item => item.id === payload.projectId);
            for (const milestone of project?.milestone_items || []) {
                const task = milestone.tasks.find(item => item.document_id === payload.documentId);
                if (task) {
                    task.document_deadline = payload.deadline;
                    return;
                }
            }
        },
        update_project: (state, action) => {
            let index = state.projects.findIndex(elem => elem.id === action.payload.id);
            let updatedProjects = [...state.projects];
            updatedProjects[index] = {...action.payload};
            state.projects = [...updatedProjects];
        },
        //
        set_BaseUrl: (state, action) => {
            if (!process.env.NODE_ENV || process.env.NODE_ENV === 'development') {
              state.baseUrl = 'http://127.0.0.1:8000';
            } else {
                state.baseUrl = 'https://pp-backend-44378a9b5178.herokuapp.com';
                // comment
                let a = 1;
            }
        },
        //
        fetch_Employees: (state, action) => { },
        update_Employees: (state, action) => {
            state.employees = [...action.payload];
        },
    },
})

// Action creators are generated for each case reducer function
export const { 
  fetch_userProfile, 
  update_userProfile, 
  fetch_taskTypes,
  update_TaskTypes,
  fetch_milestoneTypes,
  update_milestoneTypes,
  fetch_projects,
  update_projects,
  update_project,
  taskStatusChanged,
  documentSaved,
  documentDeadlineChanged,
  set_BaseUrl,
  fetch_Employees,
  update_Employees,
} = apiSlice.actions

export default apiSlice.reducer