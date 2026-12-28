import DocumentDeadline from './DocumentDeadline';
import ContextMenu from '../ContextMenu';
import React, { Component, useCallback, useRef } from 'react';
import { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import axios from 'axios';
import './index.scss'; 
import moment from 'moment';
import * as apiActions from '../../../../../app/features/api/apiSlice';
import * as dashboardSliceActions from '../../../../../app/features/dashboardSlice';

const statusOptions = [
    { label: 'In Work', status: 50 },
    { label: 'Under Review', status: 75 },
    { label: 'complete task', status: 100 },
];

const P02_C02_C01_TASK_TAG = (props) => {
    const dispatch = useDispatch();

    // pick the data from the redux store
    let baseUrl = useSelector(state => state.api.baseUrl);
    let userPermissions = useSelector(state => state.api.userProfile.groups);

    const [token, set_token] = useState("Bearer " + localStorage.getItem('PP-token'));
    const { leftOffsetMilestone, index, task } = props;
    const [offsetTask, set_offsetTask] = useState(0);   // task offset in px from milestone
    const [initialOffsetTask, set_initialOffsetTask] = useState(0);   // task offset in px from milestone
    const [difference, set_difference] = useState(0);
    const [taskWidth, set_taskWidth] = useState(0);
    const [taskIsMoving, set_taskIsMoving] = useState(false);   
    const [task_label, set_task_label] = useState('task label...');
    const [taskDisplayed, set_taskDisplayed] = useState(true)
    const [initialClickDistance, set_initialClickDistance] = useState(10);
    const [milestone_item, set_milestone_item] = useState({
        tasks: []
    })
    const [menuPosition, setMenuPosition] = useState(null);

    const showState = () => {
        // console.log('props: ', props);
        // console.log('offsetTask: ', offsetTask / 8);
        // console.log('difference: ', difference);
        // console.log('leftOffsetMilestone: ', leftOffsetMilestone);
        // console.log('taskWidth: ', taskWidth);
    }

    React.useLayoutEffect(() => {
        let taskDeadline = moment(props.task.task_deadline);
        let milestoneDeadline = moment(props.milestone_item.date);
        let difference = taskDeadline.diff(milestoneDeadline, "days");
        let taskWidth = Math.ceil(props.task.task_estimated_hours / 8);

        set_offsetTask((difference - taskWidth) * 16);
        set_initialOffsetTask((difference - taskWidth) * 16);
        set_difference(difference);
        set_taskWidth(taskWidth);

        create_task_label(props.task);
    }, [task, props.milestone_item.date]);

    useEffect(() => {
        if (taskIsMoving) {
            const move = event => set_offsetTask(event.clientX - leftOffsetMilestone - (50 + 8*16) - initialClickDistance);
            window.addEventListener('mousemove', move);
            return () => window.removeEventListener('mousemove', move);
        }
        else {
            // update date in dashboard component
            let deltaDays = parseInt((offsetTask - initialOffsetTask) / 16);
            // console.log('deltaDays: ', deltaDays) // second day from dateOffset

            if (deltaDays !== 0) {
                updateTaskDeadline(deltaDays);

                console.log('task moved...');
                console.log('props.project: ', props.project);
                console.log('props.milestone_item: ', props.milestone_item);
                console.log('props.task: ', props.task);
            }
        }
    }, [taskIsMoving])

    const updateTaskDeadline = (deltaDays) => {
        let new_task_deadline = moment(task.task_deadline).add(deltaDays, 'days').format("YYYY-MM-DD");

        // 1 - update in redux ...
        // 2 - update in database ...


        // 2 - 
        axios({
            method: 'patch',
            url: baseUrl + '/company/tasks/' + props.task.task_id + '/',
            headers: {
                "Authorization": token
            },
            data: {
                task_deadline: new_task_deadline,
            }
        })
        .then((response => {
            // console.log('tasks deadline updated in database: ', response.data);

            // 1 - 
            dispatch(apiActions.fetch_projects());
        }))
        .catch((error) => {
            console.log("error: ", error);

            let message = error.message + "\n" + error.response.data;

            alert(message);

            // set_tasks([...backupTasks]);
        });
    }

    const taskClicked = (event) => {
        if (userPermissions.findIndex(elem => elem.name === "all_permissions" || elem.name === "edit_task" ) !== -1) {

            let distance = event.clientX - leftOffsetMilestone - (50 + 8*16);
    
            // console.log('event.clientX - leftOffsetMilestone: ', distance);
    
            set_taskIsMoving(!taskIsMoving);
        }
    }

    const taskLeft = leftOffsetMilestone + offsetTask;
    // Anchor the red line to the calendar, independent of the moving task container.
    const documentLeft = React.useMemo(() => {
        if (!task.document_deadline) return null;
        const days = moment(task.document_deadline).diff(props.milestone_item.date, 'days');
        return props.milestoneDateLeft + days * 16 + 5;
    }, [task.document_deadline, props.milestone_item.date, props.milestoneDateLeft]);

    const TaskTag = {
        marginLeft: `${taskLeft}px`,
        marginTop: `${10 * index - 10 * milestone_item.tasks.length}px`,
    }

    const TaskTagHidden = {
        display: "none",
    }

    const TaskBar = {
        width: `${taskWidth}rem`,
        borderWidth: `2px`,
        borderColor: 'black',
        borderStyle: `solid`,
    }

    let colour = "lightskyblue";

    if (task.task_status_percentage >= 75) colour = "yellow";
    if (task.task_status_percentage == 100) colour = "lightgreen";

    const BarProgress = {
        width: `${task.task_status_percentage}%`,
        backgroundColor: colour,
    }

    const TaskLabel = {
        color: 'black',
        height: '100%',
        lineHeight: '9px',
    }

    const [savingStatus, setSavingStatus] = useState(false);
    const canEdit = userPermissions.some(group => ['all_permissions', 'edit_task'].includes(group.name));
    const currentStatus = Number(task.task_status_percentage);

    async function changeStatus(status) {
        if (!canEdit || currentStatus === status || savingStatus) return;
        setSavingStatus(true);
        try {
            await axios.patch(baseUrl + '/company/tasks/' + task.task_id + '/',
                { status }, { headers: { Authorization: token } });
            dispatch(apiActions.taskStatusChanged({ taskId: task.task_id, status }));
        } catch (error) {
            alert(error.response?.data?.detail || error.message);
        } finally {
            setSavingStatus(false);
        }
    }

    const task_contextMenuClicked = (event) => {
        event.preventDefault();

        dispatch(dashboardSliceActions.set_activeProject({...props.project}));
        dispatch(dashboardSliceActions.set_activeMilestone({...props.milestone_item}));
        dispatch(dashboardSliceActions.set_activeTask({...task}));

        // display custom context menu
        setMenuPosition({ x: event.clientX, y: event.clientY });
    }



    const create_task_label = (task) => {
        let lab = '';

        if (task.document_number === null) {
            lab = lab + task.task_comment;
        }

        if (task.document_number !== null) {
            lab = lab + `${task.document_number} (${task.document_revision}) : ${task.document_name}`;
        }

        if (task.task_employee_initials !== null) {
            lab = lab + `  /${task.task_employee_initials}/`;
        }

        set_task_label(lab);
    } 

    // displaying component ...
    return ( <div 
                style={ taskDisplayed ? TaskTag : TaskTagHidden }
                className='p02-c05-c01-task-tag'
                // onClick={() => showState()}
                onContextMenu={task_contextMenuClicked}
                onClick={props.mobile ? event => {
                    if (event.currentTarget.contains(event.target) && !event.target.closest('.p02-c05-c01-document-deadline')) {
                        task_contextMenuClicked(event);
                    }
                } : undefined}
                title={
                    props.task.document_deadline !== null ?
                    `document deadline: \n${moment(props.task.document_deadline).format('DD-MMM-YYYY')}` :
                    `task deadline: \n${moment(task.task_deadline).format('DD-MMM-YYYY')}`
                }
                >
                {/* CONTEXT MENU */}
                {menuPosition && <ContextMenu position={menuPosition} setPosition={setMenuPosition}
                    className="p02-c05-c01-context-task-container">
                    <li className='p02-c05-c01-context-task-item'>
                        <span
                            className='p02-c05-c01-task-badge'
                            onClick={() => {
                                dispatch(dashboardSliceActions.set_showModal_manageTasks(true));
                            }
                            }
                        >edit task</span>
                    </li>
                    {task.document_number == null ?
                        <li></li> :
                        <li className='p02-c05-c01-context-task-item'>
                            <span
                            className='p02-c05-c01-task-badge'
                            onClick={
                                () => dispatch(dashboardSliceActions.set_showModal_manageDocuments(true))
                            }
                            >
                                edit document</span>
                        </li>
                    }
                    {canEdit && statusOptions.map(({ label, status }) => (
                        <li key={status} className="p02-c05-c01-context-task-item">
                            <button type="button" className="p02-c05-c01-task-badge"
                                disabled={currentStatus === status || savingStatus}
                                onClick={() => changeStatus(status)}>
                                {label}<span aria-hidden="true">{status}%</span>
                            </button>
                        </li>
                    ))}
                    <li className='p02-c05-c01-context-task-item'>
                        <span className='p02-c05-c01-task-badge'>delete task</span>
                    </li>
                </ContextMenu>}
                {/* TASK BAR */}
                <div 
                    className='p02-c05-c01-task-bar'
                    {...(!props.mobile && !taskIsMoving && props.taskDrag.source(props.task, props.milestone_item.id, props.project))}
                    style={TaskBar}
                    onClick={props.mobile ? undefined : taskClicked}
                >
                {/* BAR PROGRESS */}
                <div 
                    className='p02-c05-c01-bar-progress'
                    style={BarProgress}
                    onClick={props.mobile ? undefined : taskClicked}
                ></div>
                </div>
                {/* DOCUMENT DEADLINE -  */}
                <div
                    onClick={() => showState()}
                    className='p02-c05-c01-task-label'
                    {...(!props.mobile && !taskIsMoving && props.taskDrag.source(props.task, props.milestone_item.id, props.project))}
                    style={TaskLabel}
                    >
                        {task_label}
                    {/* {task.document_number === null ?
                        `${task.task_comment}` :
                        `${task.document_number} (${task.document_revision}) : ${task.document_name}`
                    }
                    {task.task_employee_initials === null ?
                        `- ${task.task_employee_initials}` :
                        ''
                    } */}
                    {/* {() => {
                        if (task.document_number === null && task.task_employee_initials === null) return `${task.task_comment}`
                        if (task.document_number === null && task.task_employee_initials !== null) return `${task.task_comment} - ${task.task_employee_initials}`
                        if (task.document_number !== null && task.task_employee_initials === null) return `${task.document_number} (${task.document_revision}) : ${task.document_name}`
                        if (task.document_number !== null && task.task_employee_initials !== null) return `${task.document_number} (${task.document_revision}) : ${task.document_name} - ${task.task_employee_initials}`
                    }} */}
                </div>
                {/* DOCUMENT DEADLINE - RED LINE */}
                {task.document_deadline && <DocumentDeadline
                    projectId={props.project.id} task={task} disabled={taskIsMoving}
                    left={documentLeft - taskLeft}
                />}
    </div> );
}
 
export default P02_C02_C01_TASK_TAG;