import { useEffect, useState } from 'react';
import { ALUMNI_SESSION_EVENT, fetchOwnAlumniProfile, getStoredAlumniSession } from '../Services/alumniApi';

export default function useJournalSession() {
    const [session, setSession] = useState(() => getStoredAlumniSession());
    const [profile, setProfile] = useState(null);
    useEffect(() => {
        const update = () => setSession(getStoredAlumniSession());
        window.addEventListener(ALUMNI_SESSION_EVENT, update);
        window.addEventListener('storage', update);
        return () => { window.removeEventListener(ALUMNI_SESSION_EVENT, update); window.removeEventListener('storage', update); };
    }, []);
    useEffect(() => {
        let active = true;
        setProfile(null);
        if (session) fetchOwnAlumniProfile(session).then(value => { if (active) setProfile(value); }).catch(() => {});
        return () => { active = false; };
    }, [session]);
    return { session, name: profile?.fullName || session?.user?.user_metadata?.full_name || session?.user?.email?.split('@')[0] || '' };
}
