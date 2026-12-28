import React from 'react';
import useTimelinePan from './useTimelinePan';
import moment from 'moment';
import YearsTimeLine from './years-timeline';
import MonthTimeLine from './months-timeline';
import WeeksTimeLine from './weeks-timeline';
import DaysTimeLine from './days-timeline';
import { useSelector } from 'react-redux';
import './index.scss';

const P02_C01_TIMELINE = ({ mobile }) => {
    const pan = useTimelinePan();
    const offset = useSelector(state => state.dashboard.dateOffset);
    const days = useSelector(state => state.dashboard.displayedDays);

    // Each row modifies its own Moment instances.
    const range = () => ({
        startDate: moment().add(offset, 'days'),
        endDate: moment().add(offset + days - 1, 'days')
    });

    if (mobile) {
        const { startDate, endDate } = range();
        return <div className="p02-timeline-pan mobile-calendar" {...pan}>
            <strong>{startDate.format('D MMM')} – {endDate.format('D MMM YYYY')}</strong>
            <div>{Array.from({ length: days }, (_, i) => {
                const day = startDate.clone().add(i, 'days');
                return <span key={i} className={day.isSame(moment(), 'day') ? 'today' : ''}>
                    {day.format('dd')[0]}<br />{day.date()}
                </span>;
            })}</div>
        </div>;
    }

    return (<div className="p02-timeline-pan" {...pan}>
        <DaysTimeLine {...range()} />
        <WeeksTimeLine {...range()} />
        <MonthTimeLine {...range()} />
        <YearsTimeLine {...range()} />
    </div>);
}

export default P02_C01_TIMELINE;