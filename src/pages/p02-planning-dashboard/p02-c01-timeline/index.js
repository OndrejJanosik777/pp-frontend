import React from 'react';
import useTimelinePan from './useTimelinePan';
import moment from 'moment';
import YearsTimeLine from './years-timeline';
import MonthTimeLine from './months-timeline';
import WeeksTimeLine from './weeks-timeline';
import DaysTimeLine from './days-timeline';
import { useSelector } from 'react-redux';
import './index.scss';

const P02_C01_TIMELINE = () => {
    const pan = useTimelinePan();
    const offset = useSelector(state => state.dashboard.dateOffset);
    const days = useSelector(state => state.dashboard.displayedDays);

    // Each row modifies its own Moment instances.
    const range = () => ({
        startDate: moment().add(offset, 'days'),
        endDate: moment().add(offset + days - 1, 'days')
    });

    return (<div className="p02-timeline-pan" {...pan}>
        <DaysTimeLine {...range()} />
        <WeeksTimeLine {...range()} />
        <MonthTimeLine {...range()} />
        <YearsTimeLine {...range()} />
    </div>);
}

export default P02_C01_TIMELINE;