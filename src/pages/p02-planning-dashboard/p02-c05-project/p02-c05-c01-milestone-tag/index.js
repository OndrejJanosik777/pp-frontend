import ContextMenu from './ContextMenu';
import React from 'react';
import { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import axios from 'axios';
import './index.scss';
import moment from 'moment';
import P02_C02_C01_TASK_TAG from './p02-c05-c01-task-tag';
import * as dashboardActions from '../../../../app/features/dashboardSlice';
import * as apiActions from '../../../../app/features/api/apiSlice';
// '../../app/features/dashboardSlice';
 
const P02_C05_C01_MILESTONE_TAG = (props) => {
    const dispatch = useDispatch();

    // pick the data from the redux store
    let baseUrl = useSelector(state => state.api.baseUrl);
    const userPermissions = useSelector(state => state.api.userProfile.groups);

    const [token, set_token] = useState("Bearer " + localStorage.getItem('PP-token'));
    const dateOffset = useSelector(state => state.dashboard.dateOffset);
    // const [loaded, setLoaded] = useState([]);
    // distance from beginning of left center edge to milestone in px
    const milestone_item = props.milestone_item;
    const tasks = milestone_item.tasks;
    const daysFromToday = React.useMemo(() =>
        moment(milestone_item.date).startOf('day').diff(moment().startOf('day'), 'days'),
        [milestone_item.date]);
    const initialLeftOffset = (daysFromToday - dateOffset) * 16;
    const [dragOffset, setDragOffset] = useState(null);
    const leftOffset_milestone = initialLeftOffset + (dragOffset ?? 0);
    const milestoneTag_visibility = leftOffset_milestone >= -16;
    // relative offset vs. milestone item per task   
    // used to calculate delta-days    
    const [milestoneIsMoving, set_milestoneIsMoving] = useState(false);     
    const [menuPosition, setMenuPosition] = useState(null);
    const [tasksDisplayed, set_tasksDisplayed] = useState(true);

    const showState = () => {
        console.log('props: ', props);
        console.log('tasks: ', tasks);
        console.log('leftOffsetMilestone: ', leftOffset_milestone);
    }

    React.useLayoutEffect(() => {
        setDragOffset(null);
    }, [milestone_item.date]);

    useEffect(() => {
        if (!milestoneIsMoving) return;
        const move = event => {
            const timelineX = event.clientX - 10 - (50 + 8 * 16);
            setDragOffset(timelineX - initialLeftOffset);
        };
        window.addEventListener('mousemove', move);
        return () => window.removeEventListener('mousemove', move);
    }, [milestoneIsMoving, initialLeftOffset]);

    const mouseOverMilestoneClicked = () => {
        if (milestoneIsMoving) {
            const deltaDays = Math.trunc(dragOffset / 16);
            setDragOffset(deltaDays ? deltaDays * 16 : null);
            if (deltaDays) updateMilestoneItemDeadlineWithTasks(deltaDays);
        }
        set_milestoneIsMoving(!milestoneIsMoving);
    }

    const contextMenuClicked = (event) => {
        event.preventDefault();
        setMenuPosition({ x: event.clientX, y: event.clientY });
    }

    const updateMilestoneItemDeadlineWithTasks = (deltaDays) => {
        let new_milestone_deadline = moment(props.milestone_item.date).add(deltaDays, 'days').format("YYYY-MM-DD");

        // 1 - update in redux store ... TODO:
        // 2 - update in database


        // 2 - 
        axios({
            method: 'patch',
            url: baseUrl + '/company/milestone-items/' + props.milestone_item.id + "/",
            headers: {
                "Authorization": token
            },
            data: {
                // tasks: [...props.milestone_item.tasks],
                date: new_milestone_deadline
            }
        })
        .then((response => {
            if (!props.milestone_item.tasks.length) dispatch(apiActions.fetch_projects());
            props.milestone_item.tasks.map((task, index) => {
                updateTasks(deltaDays, task);

                // 1 -
            });
        }))
        .catch((error) => {
            setDragOffset(null);
            console.log("error: ", error);

            let message = error.message + "\n" + error.response.data;

            alert(message);
        })
    }

    const updateTasks = (deltaDays, task) => {
        let new_task_deadline = moment(task.task_deadline).add(deltaDays, 'days').format("YYYY-MM-DD");

        // 1 - update in redux ... TODO:
        // 2 - update in database ...


        // 2 - 
        axios({
            method: 'patch',
            url: baseUrl + '/company/tasks/' + task.task_id + '/',
            headers: {
                "Authorization": token
            },
            data: {
                task_deadline: new_task_deadline,
            }
        })
        .then((response => {
            // console.log('tasks deadline updated in database: ', response.data);

            dispatch(apiActions.fetch_projects());
        }))
        .catch((error) => {
            console.log("error: ", error);

            let message = error.message + "\n" + error.response.data;

            alert(message);

            // set_tasks([...backupTasks]);
        });
    }


    const TaskNumberCircle = {
        position: 'absolute',
        marginLeft: `${leftOffset_milestone - 20}px`,
        marginTop: `${1}px`,
        backgroundColor: props.milestone_item.color,
        borderWidth: `1px`,
        borderColor: `grey`,
        borderStyle: `solid`,
        width: `20px`,
        height: `20px`,
        borderRadius: `50%`,
        zIndex: `10`,
        display: `flex`,
        justifyContent: `center`,
        alignItems: `center`,
        color: 'grey',
    }

    const MilestoneTagStyle = {
        paddingLeft: `${leftOffset_milestone}px`,
        zIndex: `10`,
        position: 'absolute',
    }

    const MilestoneLowerMargin = {
        marginBottom: `${10 * milestone_item.tasks.length}px`,
    }

    return (<div 
                className='p02-c05-c01-milestone-tag' 
                style={{height: `${tasks.length * 10 + 23}px`}} 
                id='milestone-tag'
                {...props.taskDrag.target(props.milestone_item.id, props.project)}
                // onContextMenu={(e) => contextMenuClicked(e)}
            >
        {/* LINE */}
        <div className='p02-c05-c01-milestone-line'
             onContextMenu={(e) => contextMenuClicked(e)}
             onClick={(e) => {
                 console.log('line clicked...');
                 console.log(`client X: ${e.clientX.toString()}`);
                 console.log(`client Y: ${e.clientY.toString()}`);
                 console.log(`screen X: ${e.screenX.toString()}`);
             }}
        >{
            milestone_item.milestone_item_type !== undefined ?
            `${milestone_item.milestone_item_type.short_name} : ${moment(milestone_item.date).format('D-MMM-YY')}(KW${moment(milestone_item.date).format('WW')})` :
            ''
        }</div>
        {/* MILESTONE TAG */}
        {milestoneTag_visibility ?
            <div style={MilestoneTagStyle}>
                <button
                    type="button"
                    className={ userPermissions.findIndex(elem => elem.name === "all_permissions" || elem.name === "edit_milestone_item" ) !== -1 ?
                        "p02-c05-c01-dragable" :
                        "p02-c05-c01-not-dragable"
                    }
                    title={props.milestone_item.milestone_item_type.name + '\n' + moment(props.milestone_item.date).format('D-MMM-YYYY')}
                    onContextMenu={(e) => contextMenuClicked(e)}
                    onClick={ props.mobile ? contextMenuClicked : userPermissions.findIndex(elem => elem.name === "all_permissions" || elem.name === "edit_milestone_item" ) !== -1 ?
                    (e) => mouseOverMilestoneClicked(e) :
                    () => console.log('no permission to edit milestone') }
                >
                    {props.milestone_item.milestone_item_type.short_name}
                </button>
                <div style={MilestoneLowerMargin}></div>
            </div>
            :
            // <div style={{ height: '30px' }}></div>
            <div style={{ height: `${30 + 10 * milestone_item.tasks.length}px` }}></div>
        }
         {/*CONTEXT MENU */}
        {menuPosition && <ContextMenu position={menuPosition} setPosition={setMenuPosition}
            className="p02-c05-c01-context-container">
            { userPermissions.findIndex(elem => elem.name === "all_permissions" || elem.name === "edit_milestone_item" ) !== -1 ?
                <li className='p02-c05-c01-context-item'>
                    <span
                        className="p02-c05-c01-badge"
                        onClick={() => dispatch(dashboardActions.openMilestoneEditor({
                            project: props.project,
                            milestoneId: props.milestone_item.id
                        }))}
                    >
                        Edit Milestone
                    </span>
                </li> :
                <div></div>
            }
            { userPermissions.findIndex(elem => elem.name === "all_permissions" || elem.name === "delete_milestone_item" ) !== -1 ?
                <li className='p02-c05-c01-context-item'>
                    <span
                        className="p02-c05-c01-badge"
                        // onClick={() => props.deleteMilestoneItem(props.project, props.milestone_item)}
                    >
                        Delete Milestone
                    </span>
                </li> :
                <div></div>
            }
            <li className='p02-c05-c01-context-item'>
                <span
                    className="p02-c05-c01-badge"
                    onClick={() => {
                        props.set_activeProject(props.project)
                        props.set_activeMilestoneItem(props.milestone_item)
                        // props.set_manageMilestoneTasks_modalToogle(true)
                        dispatch(dashboardActions.set_activeProject({...props.project}))
                        dispatch(dashboardActions.set_activeMilestone({...props.milestone_item}))
                        dispatch(dashboardActions.set_activeTask({undefined}))
                        dispatch(dashboardActions.set_showModal_manageTasks(true))
                    }}
                    >
                        Manage Tasks
                </span>
            </li>
            <li className='p02-c05-c01-context-item'>
                <span
                    className="p02-c05-c01-badge"
                    onClick={() => set_tasksDisplayed(!tasksDisplayed)}
                >
                    {tasksDisplayed ? 'Hide Tasks' : "Show Tasks"}
                </span>
            </li>
        </ContextMenu>}
        {/* CIRCLE WITH NUMBER OF TASKS */}
        {milestoneTag_visibility ?
            <div 
                style={TaskNumberCircle}
                onClick={() => showState()}
            >
                {milestone_item.tasks.length}
            </div>
            :
            <div></div>
        }
        {/* CONTAINER WITH TASKS */}
        {milestone_item.tasks.map((task, index) => {
            if (tasksDisplayed) {
                return <div
                    key={task.task_id}
                    className='p02-c05-c01-test'
                >
                    <P02_C02_C01_TASK_TAG 
                        project = {props.project}
                        milestone_item = {props.milestone_item}
                        task = {task}
                        // 
                        index = {index}
                        leftOffsetMilestone={leftOffset_milestone}
                        milestoneDateLeft={initialLeftOffset}
                        // updateTaskDeadline = {updateTaskDeadline}
                        userPermissions = {userPermissions}
                        mobile={props.mobile}
                        taskDrag={props.taskDrag}
                    />
                </div>
                }
            })
        }
    </div>);
}

export default P02_C05_C01_MILESTONE_TAG;