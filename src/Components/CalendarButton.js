import React, { useState } from 'react';
import SidePanel from './SidePanel';
import { calendarFile } from '../Data/calendar';

export default function CalendarButton({ title, description = '', date = '', id = '' }) {
    const [open, setOpen] = useState(false);
    function download(event) {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        const content = calendarFile({ id, title, description, date: fields.get('date') });
        const url = URL.createObjectURL(new Blob([content], { type: 'text/calendar;charset=utf-8' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = 'ujlp-event.ics';
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        setOpen(false);
    }
    return <>
        <button className="browse-calendar" type="button" onClick={() => setOpen(true)}>Add to calendar</button>
        {open && <SidePanel title="Add to your calendar" onClose={() => setOpen(false)}><h3>{title}</h3><form className="browse-calendar-form" onSubmit={download}><label>Event date<input name="date" type="date" defaultValue={date} required /></label><p>{date ? 'Downloads an all-day calendar entry.' : 'Choose the event date from the announcement. The publication date is not used as the event date.'}</p><button type="submit">Download calendar entry</button></form></SidePanel>}
    </>;
}
