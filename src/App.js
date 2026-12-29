import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { BrowserRouter as Router, Route, Routes, Link, Navigate, useLocation } from 'react-router-dom';
import './Styling/App.css';
import './Styling/Browsing.css';
import SearchBar from './Components/SearchBar';
import { readBrowserState } from './Hooks/useBrowserState';
import { useNavigationType } from 'react-router-dom';
import './Styling/GlobalOverhaul.css';
import Home from './GeneralPages/Home';
import About from './GeneralPages/About';
import Journal from './GeneralPages/Journal';
import AlumniDirectory from './GeneralPages/AlumniDirectory';
import AlumniProfile from './GeneralPages/AlumniProfile';
import AlumniSignIn from './GeneralPages/AlumniSignIn';
import AlumniEmailConfirmed from './GeneralPages/AlumniEmailConfirmed';
import Announcements from './GeneralPages/Announcements';
import Contact from './GeneralPages/Contact';
import Footer from './Components/Footer';
import Toast from './Components/Toast';
import Derek from './Bios/Derek';
import Rob from './Bios/Rob';
import Evan from './Bios/Evan';
import Shelby from './Bios/Shelby';
import Richard from './Bios/Richard';
import Will from './Bios/Will';
import Rishi from './Bios/Rishi';
import Mia from './Bios/Mia';
import Charlie from './Bios/Charlie'
import Rhett from './Bios/Rhett';
import logo from "./HeaderLogo.jpeg";
import UnequalOpportunity from "./ArticlePages/UnequalOpportunity";
import JournalArticle from "./ArticlePages/JournalArticle";
import SchoolhouseSecrets from "./ArticlePages/SchoolhouseSecrets";
import JoinTheTeam from "./GeneralPages/JoinTheTeam";
import ComingSoon1 from "./Bios/ComingSoon1";
import ComingSoon2 from "./Bios/ComingSoon2";
import ComingSoon3 from "./Bios/ComingSoon3";
import ComingSoon4 from "./Bios/ComingSoon4";
import ComingSoon5 from "./Bios/ComingSoon5";
import ComingSoon6 from "./Bios/ComingSoon6";
import ComingSoon7 from "./Bios/ComingSoon7";
import ComingSoon8 from "./Bios/ComingSoon8";
import BackToTop from "./Components/BackToTop";
import PublicationIndex from './GeneralPages/PublicationIndex';
import IssueEdition from './GeneralPages/IssueEdition';
import MyReading from './GeneralPages/MyReading';
import ResearchArea from './GeneralPages/ResearchArea';
import BioFrame from './Components/BioFrame';
import StaffProfile from './Bios/StaffProfile';
import { newStaffMembers } from './Data/staffData';
import {
    ALUMNI_SESSION_EVENT,
    clearStoredAlumniSession,
    fetchOwnAlumniProfile,
    getAlumniSessionTimeRemaining,
    getStoredAlumniSession,
    isAlumniAdmin,
    signOutAlumni
} from './Services/alumniApi';
import { fetchPortalContent } from './Services/alumniPortalApi';
import { getCompactAlumniName } from './Data/alumniDisplay';
import { getAlumniPhoto } from './Data/alumniPhotoRegistry';

function ScrollToTop() {
    const { pathname } = useLocation();
    const navigation = useNavigationType();
    useLayoutEffect(() => {
        const key = `ujlp:scroll:${pathname}`;
        const top = navigation === 'POP' ? readBrowserState(key, 0, 'sessionStorage') : 0;
        window.scrollTo({ top: Number.isFinite(top) ? top : 0, behavior: 'instant' });
        let frame;
        const save = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                try { window.sessionStorage.setItem(key, JSON.stringify(window.scrollY)); } catch { /* Optional browsing history. */ }
            });
        };
        window.addEventListener('scroll', save, { passive: true });
        return () => { window.removeEventListener('scroll', save); cancelAnimationFrame(frame); };
    }, [pathname]);
    return null;
}

const NOTIFICATION_SEEN_KEY_PREFIX = 'ujlp_alumni_notifications_seen_at';
const NOTIFICATION_DISMISSED_KEY_PREFIX = 'ujlp_alumni_notifications_dismissed';
const NOTIFICATIONS_SEEN_EVENT = 'ujlp-alumni-notifications-seen-change';

const getNotificationSeenKey = (userId) => `${NOTIFICATION_SEEN_KEY_PREFIX}:${userId || 'guest'}`;
const getNotificationDismissedKey = (userId) => `${NOTIFICATION_DISMISSED_KEY_PREFIX}:${userId || 'guest'}`;

const readDismissedNotificationIds = (userId) => {
    try {
        const value = window.localStorage.getItem(getNotificationDismissedKey(userId));
        return new Set(Array.isArray(JSON.parse(value || '[]')) ? JSON.parse(value || '[]') : []);
    } catch {
        return new Set();
    }
};

const getMentionHandle = (profile, user) => String(profile?.fullName || user?.email || '')
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .join('')
    .toLowerCase();

const getMentionHandlesFromText = (value) => Array.from(
    new Set(
        String(value || '')
            .match(/@[a-zA-Z0-9._-]+/g)
            ?.map(handle => handle.slice(1).replace(/[^a-zA-Z0-9]/g, '').toLowerCase())
            .filter(Boolean) || []
    )
);

const normalizeNotificationTime = (value) => {
    if (!value) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return `${value}T00:00:00.000Z`;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : date.toISOString();
};

const normalizeNotificationText = (value) => String(value || '').toLowerCase();

const getAlumniNotificationItems = (content, ownProfile, session) => {
    const currentUserId = session?.user?.id || '';
    if (!currentUserId) return [];

    const ownHandle = getMentionHandle(ownProfile, session?.user);
    const isCurrentUserPost = (post) => {
        if (!post) return false;
        if (post.authorUserId && post.authorUserId === currentUserId) return true;

        const authorName = normalizeNotificationText(post.authorName);
        if (!authorName) return false;

        return [
            ownProfile?.fullName,
            session?.user?.email
        ].some(value => normalizeNotificationText(value) === authorName);
    };
    const feedPosts = content?.feedPosts || [];
    const feedPostsById = new Map(feedPosts.map(post => [post.id, post]));
    const feedComments = content?.feedComments || [];
    const feedCommentsById = new Map(feedComments.map(comment => [comment.id, comment]));
    const isCurrentUserComment = (comment) => {
        if (!comment) return false;
        if (comment.authorUserId && comment.authorUserId === currentUserId) return true;

        return [
            ownProfile?.fullName,
            session?.user?.email
        ].some(value => normalizeNotificationText(value) === normalizeNotificationText(comment.authorName));
    };
    const items = [];

    feedPosts.forEach(post => {
        const mentioned = ownHandle && getMentionHandlesFromText(`${post.body || ''} ${(post.tags || []).join(' ')}`).includes(ownHandle);
        if (!isCurrentUserPost(post) || mentioned) {
            items.push({ id: `post-${post.id}`, createdAt: normalizeNotificationTime(post.createdAt) });
        }
    });

    feedComments.forEach(comment => {
        const post = feedPostsById.get(comment.postId);
        const mentioned = ownHandle && getMentionHandlesFromText(comment.body).includes(ownHandle);
        const onOwnPost = isCurrentUserPost(post);
        const isOwnComment = (
            comment.authorUserId === currentUserId ||
            [
                ownProfile?.fullName,
                session?.user?.email
            ].some(value => normalizeNotificationText(value) === normalizeNotificationText(comment.authorName))
        );
        if (onOwnPost || (mentioned && !isOwnComment)) {
            items.push({ id: `comment-${comment.id}`, createdAt: normalizeNotificationTime(comment.createdAt) });
        }
    });

    (content?.feedLikes || []).forEach(like => {
        const post = feedPostsById.get(like.postId);
        if (isCurrentUserPost(post) && like.userId !== currentUserId) {
            items.push({ id: `like-${like.postId}-${like.userId}`, createdAt: normalizeNotificationTime(like.createdAt) });
        }
    });

    (content?.feedCommentLikes || []).forEach(like => {
        const comment = feedCommentsById.get(like.commentId);
        if (isCurrentUserComment(comment)) {
            items.push({ id: `comment-like-${like.commentId}-${like.userId}`, createdAt: normalizeNotificationTime(like.createdAt) });
        }
    });

    (content?.announcements || []).forEach(announcement => {
        items.push({ id: `announcement-${announcement.id}`, createdAt: normalizeNotificationTime(announcement.createdAt || announcement.publishDate) });
    });

    (content?.tasks || []).forEach(task => {
        items.push({ id: `task-${task.id}`, createdAt: normalizeNotificationTime(task.createdAt || task.dueDate) });
    });

    return items;
};

const getUnreadAlumniNotificationCount = (content, ownProfile, session) => {
    const items = getAlumniNotificationItems(content, ownProfile, session);
    const dismissedIds = readDismissedNotificationIds(session?.user?.id);
    const seenAt = window.localStorage.getItem(getNotificationSeenKey(session?.user?.id));
    const visibleItems = items.filter(item => !dismissedIds.has(item.id));
    if (!seenAt) return visibleItems.length;
    return visibleItems.filter(item => String(item.createdAt || '') > seenAt).length;
};

function Navigation() {
    const [isScrolled, setIsScrolled] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [alumniSession, setAlumniSession] = useState(() => getStoredAlumniSession());
    const [navProfile, setNavProfile] = useState(null);
    const [navNotificationCount, setNavNotificationCount] = useState(0);
    const [notificationRefreshKey, setNotificationRefreshKey] = useState(0);
    const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
    const location = useLocation();
    const menuRef = useRef(null);
    const accountRef = useRef(null);

    useEffect(() => {
        const handleScroll = () => setIsScrolled(window.scrollY > 50);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => {
        setIsMobileMenuOpen(false);
        setIsAccountMenuOpen(false);
    }, [location]);

    useEffect(() => {
        const handleDocumentClick = (event) => {
            if (accountRef.current && !accountRef.current.contains(event.target)) {
                setIsAccountMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleDocumentClick);
        return () => document.removeEventListener('mousedown', handleDocumentClick);
    }, []);

    useEffect(() => {
        const syncSession = () => setAlumniSession(getStoredAlumniSession());
        const requestNotificationRefresh = () => setNotificationRefreshKey(current => current + 1);
        window.addEventListener(ALUMNI_SESSION_EVENT, syncSession);
        window.addEventListener('storage', syncSession);
        window.addEventListener('focus', syncSession);
        window.addEventListener(NOTIFICATIONS_SEEN_EVENT, requestNotificationRefresh);
        return () => {
            window.removeEventListener(ALUMNI_SESSION_EVENT, syncSession);
            window.removeEventListener('storage', syncSession);
            window.removeEventListener('focus', syncSession);
            window.removeEventListener(NOTIFICATIONS_SEEN_EVENT, requestNotificationRefresh);
        };
    }, []);

    useEffect(() => {
        let isMounted = true;
        setNavNotificationCount(0);

        if (!alumniSession?.user?.id) {
            setNavProfile(null);
            return undefined;
        }

        fetchOwnAlumniProfile(alumniSession)
            .then(ownProfile => {
                if (!isMounted) return;

                setNavProfile(ownProfile);
                if (!ownProfile && !isAlumniAdmin(alumniSession)) return null;

                return fetchPortalContent(alumniSession)
                    .then(content => {
                        if (isMounted) {
                            setNavNotificationCount(getUnreadAlumniNotificationCount(content, ownProfile, alumniSession));
                        }
                    });
            })
            .catch(() => {
                if (isMounted) setNavProfile(null);
            });

        return () => {
            isMounted = false;
        };
    }, [alumniSession, notificationRefreshKey]);

    useEffect(() => {
        if (!alumniSession?.user?.email) return undefined;

        const timeRemaining = getAlumniSessionTimeRemaining(alumniSession);
        if (timeRemaining <= 0) {
            clearStoredAlumniSession();
            setAlumniSession(null);
            setNavProfile(null);
            setNavNotificationCount(0);
            return undefined;
        }

        const timeoutId = window.setTimeout(() => {
            clearStoredAlumniSession();
            setAlumniSession(null);
            setNavProfile(null);
            setNavNotificationCount(0);
        }, timeRemaining);

        return () => window.clearTimeout(timeoutId);
    }, [alumniSession]);

    useEffect(() => {
        if (isMobileMenuOpen) {
            document.body.style.overflow = 'hidden';
            if (menuRef.current) {
                menuRef.current.scrollTop = 0;
            }
        } else {
            document.body.style.overflow = 'unset';
        }

        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [isMobileMenuOpen]);

    const toggleMobileMenu = () => setIsMobileMenuOpen(!isMobileMenuOpen);
    const closeMobileMenu = () => setIsMobileMenuOpen(false);
    const handleGlobalSignOut = async () => {
        await signOutAlumni(alumniSession);
        setAlumniSession(null);
        setNavProfile(null);
    };
    const heroRoutes = ['/', '/about', '/journal', '/alumni', '/alumni/profile', '/alumni/signin', '/alumni/confirmed', '/announcements', '/contact', '/jointheteam'];
    const isHeroRoute = heroRoutes.includes(location.pathname);
    const isSignedIn = Boolean(alumniSession?.user?.email);
    const isAdmin = isAlumniAdmin(alumniSession);
    const canAccessAlumniNetwork = isSignedIn && (Boolean(navProfile) || isAdmin);
    const accountName = getCompactAlumniName(navProfile, alumniSession?.user);
    const accountPhotoKey = navProfile?.photoKey || '';
    const hasAccountPhoto = Boolean(accountPhotoKey && accountPhotoKey !== 'blank');
    const accountInitial = String(accountName || alumniSession?.user?.email || 'U').trim().charAt(0).toUpperCase() || 'U';

    return (
        <header className={`App-header ${isHeroRoute ? 'over-hero' : ''} ${isScrolled ? 'scrolled' : ''}`}>
            <div className="header-container">
                <Link to="/" className="App-title">
                    <img src={logo} alt="UJLP Logo"/>
                    <div className="title-text">
                        <span className="title-line-1">Undergraduate Journal</span>
                        <span className="title-line-2">of Law and Politics</span>
                    </div>
                </Link>

                <nav
                    ref={menuRef}
                    id="primary-navigation"
                    className={`App-nav-top ${isMobileMenuOpen ? 'active' : ''}`}
                >
                    <div className="mobile-nav-header">
                        <div><strong>UJLP</strong><span>Site index</span></div>
                        <button type="button" className="mobile-nav-close" onClick={closeMobileMenu} aria-label="Close navigation">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                <path d="M5 5l14 14M19 5L5 19" />
                            </svg>
                        </button>
                    </div>
                    <p className="mobile-nav-kicker">Explore the Journal</p>
                    <Link to="/" className={`App-link ${location.pathname === '/' ? 'active' : ''}`} onClick={closeMobileMenu}>Home</Link>
                    <Link to="/about" className={`App-link ${location.pathname === '/about' ? 'active' : ''}`} onClick={closeMobileMenu}>About</Link>
                    <Link to="/journal" className={`App-link ${location.pathname === '/journal' ? 'active' : ''}`} onClick={closeMobileMenu}>Journal</Link>
                    {canAccessAlumniNetwork && <Link to="/alumni" className={`App-link ${location.pathname === '/alumni' ? 'active' : ''}`} onClick={closeMobileMenu}>UJLP Network</Link>}
                    <Link to="/announcements" className={`App-link ${location.pathname === '/announcements' ? 'active' : ''}`} onClick={closeMobileMenu}>Announcements</Link>
                    <Link to="/jointheteam" className={`App-link ${location.pathname === '/jointheteam' ? 'active' : ''}`} onClick={closeMobileMenu}>Apply</Link>
                    <div className="header-search"><SearchBar /></div>
                    <div className="mobile-nav-footer"><span>University of Virginia</span><span>Est. 2024</span></div>
                </nav>

                {isSignedIn ? (
                    <div className="header-account" ref={accountRef}>
                        <button
                            type="button"
                            className="header-account-profile"
                            onClick={() => setIsAccountMenuOpen(current => !current)}
                            aria-expanded={isAccountMenuOpen}
                            aria-haspopup="menu"
                            aria-label={`Open account menu for ${accountName}`}
                        >
                            {hasAccountPhoto ? (
                                <img src={getAlumniPhoto(accountPhotoKey)} alt="" />
                            ) : (
                                <span className="header-account-initial" aria-hidden="true">{accountInitial}</span>
                            )}
                            {navNotificationCount > 0 && (
                                <b className="header-account-badge">{navNotificationCount > 99 ? '99+' : navNotificationCount}</b>
                            )}
                        </button>
                        {isAccountMenuOpen && (
                            <div className="header-account-menu" role="menu">
                                <div className="header-account-menu-summary" role="presentation">
                                    {hasAccountPhoto ? (
                                        <img src={getAlumniPhoto(accountPhotoKey)} alt="" />
                                    ) : (
                                        <span className="header-account-menu-initial" aria-hidden="true">{accountInitial}</span>
                                    )}
                                    <div>
                                        <strong>{accountName}</strong>
                                        {isAdmin && <span>Admin</span>}
                                    </div>
                                </div>
                                <Link to="/alumni/profile" role="menuitem">Manage profile</Link>
                                <Link to="/my-reading" role="menuitem" onClick={() => setIsAccountMenuOpen(false)}>My Bookshelf</Link>
                                {canAccessAlumniNetwork && <Link to="/alumni" role="menuitem">UJLP Network</Link>}
                                {isAdmin && <Link to="/announcements" role="menuitem">Manage announcements</Link>}
                                <button type="button" role="menuitem" onClick={handleGlobalSignOut}>Sign out</button>
                            </div>
                        )}
                    </div>
                ) : (
                    <Link to="/alumni/signin" className="header-account-signin" aria-label="Sign in to UJLP Network">
                        <svg className="header-account-signin-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                            <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 20a7.5 7.5 0 0 1 15 0" />
                        </svg>
                        <span>Sign in</span>
                    </Link>
                )}

                <button className={`mobile-menu-button ${isMobileMenuOpen ? 'hidden' : ''}`} onClick={toggleMobileMenu} aria-label="Open navigation" aria-expanded={isMobileMenuOpen} aria-controls="primary-navigation">
                    <svg className={`menu-icon ${isMobileMenuOpen ? 'active' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M3 6h18M3 12h18M3 18h18"/>
                    </svg>
                </button>
            </div>
        </header>
    );
}

const DevGallery = import.meta.env.DEV && import.meta.env.MODE === 'fixture'
    ? React.lazy(() => import('./Components/DevGallery'))
    : null;

function App() {
    useEffect(() => {
        document.documentElement.setAttribute('data-theme', 'dark');
        const previous = window.history.scrollRestoration;
        window.history.scrollRestoration = 'manual';
        return () => { window.history.scrollRestoration = previous; };
    }, []);

    return (
        <Router>
            <div className="App">
                <Navigation />
                <Toast />
                <main className="fade-in">
                    <ScrollToTop />
                    <Routes>
                        {DevGallery && <Route path={'/__dev'} element={<React.Suspense fallback="Loading gallery…"><DevGallery /></React.Suspense>} />}
                        <Route path="/" element={<Home />} />
                        <Route path="/about" element={<About />} />
                        <Route path="/journal" element={<Journal />} />
                        <Route path="/alumni" element={<AlumniDirectory />} />
                        <Route path="/alumni/profile" element={<AlumniProfile />} />
                        <Route path="/alumni/signin" element={<AlumniSignIn />} />
                        <Route path="/alumni/confirmed" element={<AlumniEmailConfirmed />} />
                        <Route path="/my-reading" element={<MyReading />} />
                        <Route path="/journal/index" element={<PublicationIndex />} />
                        <Route path="/journal/issue/:issueId" element={<IssueEdition />} />
                        <Route path="/research/:slug" element={<ResearchArea />} />
                        <Route path="/meetings" element={<Navigate to="/announcements" replace />} />
                        <Route path="/announcements" element={<Announcements />} />
                        <Route path="/contact" element={<Contact />} />
                        <Route path="/jointheteam" element={<JoinTheTeam />} />
                        <Route path="/author/derek" element={<BioFrame name="Derek Tsai"><Derek /></BioFrame>} />
                        <Route path="/author/rob" element={<BioFrame name="Rob Bundy"><Rob /></BioFrame>} />
                        <Route path="/author/evan" element={<BioFrame name="Evan Proudkii"><Evan /></BioFrame>} />
                        <Route path="/author/shelby" element={<BioFrame name="Shelby Eliasek"><Shelby /></BioFrame>} />
                        <Route path="/author/richard" element={<BioFrame name="Richard Xu"><Richard /></BioFrame>} />
                        <Route path="/author/will" element={<BioFrame name="Will Olszewski"><Will /></BioFrame>} />
                        <Route path="/author/rishi" element={<BioFrame name="Rishi Chandra"><Rishi /></BioFrame>} />
                        <Route path="/author/mia" element={<BioFrame name="Mia Petersen"><Mia /></BioFrame>} />
                        <Route path="/author/charlie" element={<BioFrame name="Charlie Houck"><Charlie /></BioFrame>} />
                        <Route path="/author/rhett" element={<BioFrame name="Rhett Deitz"><Rhett /></BioFrame>} />
                        {newStaffMembers.flatMap(member => (member.aliases || []).map(alias => (
                            <Route key={alias} path={`/author/${alias}`} element={<Navigate to={member.link} replace />} />
                        )))}
                        {newStaffMembers.map(member => (
                            <Route key={member.id} path={member.link} element={
                                <BioFrame name={member.name}><StaffProfile member={member} /></BioFrame>
                            } />
                        ))}
                        <Route path="/author/comingsoon1" element={<BioFrame name="Coming Soon 1"><ComingSoon1 /></BioFrame>} />
                        <Route path="/author/comingsoon2" element={<BioFrame name="Coming Soon 2"><ComingSoon2 /></BioFrame>} />
                        <Route path="/author/comingsoon3" element={<BioFrame name="Coming Soon 3"><ComingSoon3 /></BioFrame>} />
                        <Route path="/author/comingsoon4" element={<BioFrame name="Coming Soon 4"><ComingSoon4 /></BioFrame>} />
                        <Route path="/author/comingsoon5" element={<BioFrame name="Coming Soon 5"><ComingSoon5 /></BioFrame>} />
                        <Route path="/author/comingsoon6" element={<BioFrame name="Coming Soon 6"><ComingSoon6 /></BioFrame>} />
                        <Route path="/author/comingsoon7" element={<BioFrame name="Coming Soon 7"><ComingSoon7 /></BioFrame>} />
                        <Route path="/author/comingsoon8" element={<BioFrame name="Coming Soon 8"><ComingSoon8 /></BioFrame>} />
                        <Route path="/unequalopportunity" element={<UnequalOpportunity />} />
                        <Route path="/schoolhousesecrets" element={<SchoolhouseSecrets />} />
                        <Route path="/justice-on-the-waitlist" element={<JournalArticle />} />
                        <Route path="/who-gets-a-clean-slate-volume-2" element={<JournalArticle />} />
                        <Route path="/redefining-waters-of-the-united-states" element={<JournalArticle />} />
                        <Route path="/the-cost-of-automatic-justice" element={<JournalArticle />} />
                        <Route path="/the-legal-balancing-act-of-sharenting" element={<JournalArticle />} />
                        <Route path="/beyond-the-bruise" element={<JournalArticle />} />
                        <Route path="*" element={<Navigate to="/" />} />
                    </Routes>
                </main>
                <Footer />
                <BackToTop />
            </div>
        </Router>
    );
}

export default App;
