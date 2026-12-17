
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
    LayoutDashboard, ClipboardList, PlusCircle,
    LogOut, Search, ShieldCheck, Clock,
    CheckCircle, XCircle, FileText, Activity
} from 'lucide-react';
import {
    PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
    BarChart, Bar, XAxis, YAxis, CartesianGrid
} from 'recharts';
import './style.css';

type Req = {
    id: number;
    title: string;
    description: string;
    category: string;
    status: string;
};

type Audit = {
    id: number;
    actor: number;
    action: string;
    timestamp: string;
};

function App() {
    const [token, T] = useState('');
    const [role, R] = useState('');
    const [user, U] = useState('');
    const [pass, P] = useState('');
    const [title, S] = useState('');
    const [desc, D] = useState('');
    const [rows, Q] = useState<Req[]>([]);
    const [error, E] = useState('');
    const [success, setSuccess] = useState('');
    const [page, setPage] = useState('Dashboard');
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('all');
    const [category, setCategory] = useState('all');
    const [audit, setAudit] = useState<Audit[]>([]);
    const [selected, setSelected] = useState<Req | null>(null);
    const [busy, setBusy] = useState(false);

    async function api(
        path: string,
        method = 'GET',
        body?: unknown,
        t = token
    ) {
        const r = await fetch('http://localhost:8000' + path, {
            method,
            headers: {
                'Content-Type': 'application/json',
                ...(t ? { Authorization: 'Bearer ' + t } : {})
            },
            body: body === undefined ? undefined : JSON.stringify(body)
        });
        if (!r.ok) throw Error(await r.text());
        return r.json();
    }

    async function run(fn: () => Promise<void>) {
        try {
            E('');
            setSuccess('');
            setBusy(true);
            await fn();
        } catch (e) {
            E(String(e));
        } finally {
            setBusy(false);
        }
    }

    async function login() {
        const r = await fetch('http://localhost:8000/token', {
            method: 'POST',
            body: new URLSearchParams({
                username: user,
                password: pass
            })
        });

        if (!r.ok) throw Error('Login failed');

        const t = (await r.json()).access_token;
        const profile = await api('/me', 'GET', undefined, t);
        const requests = await api('/requests', 'GET', undefined, t);

        T(t);
        R(profile.role);
        Q(requests);
        P('');
        setPage('Dashboard');
    }

    function logout() {
        T('');
        R('');
        Q([]);
        P('');
        E('');
        S('');
        D('');
        setSuccess('');
        setAudit([]);
        setSelected(null);
        setSearch('');
        setStatus('all');
        setCategory('all');
    }

    async function submitRequest() {
        if (!title.trim() || !desc.trim()) {
            throw Error('Please complete all fields.');
        }

        await api('/requests', 'POST', {
            title: title.trim(),
            description: desc.trim()
        });

        Q(await api('/requests'));
        S('');
        D('');
        setSuccess('Request submitted successfully.');
        setPage('All Requests');
    }

    async function decide(id: number, approve: boolean) {
        await api(`/requests/${id}/decision`, 'POST', { approve });
        Q(await api('/requests'));
        setSuccess(approve ? 'Request approved.' : 'Request rejected.');
    }

    async function viewAudit(request: Req) {
        const history = await api(`/requests/${request.id}/audit`);
        setAudit(history);
        setSelected(request);
        setPage('Audit History');
    }

    const pending = rows.filter(r => r.status === 'pending').length;
    const review = rows.filter(r => r.status === 'manager_approved').length;
    const approved = rows.filter(r => r.status === 'approved').length;
    const rejected = rows.filter(r => r.status === 'rejected').length;

    const pieData = [
        { name: 'Pending', value: pending, color: '#f59e0b' },
        { name: 'Manager approved', value: review, color: '#6366f1' },
        { name: 'Approved', value: approved, color: '#10b981' },
        { name: 'Rejected', value: rejected, color: '#ef4444' }
    ].filter(item => item.value > 0);

    const categories = Array.from(new Set(rows.map(r => r.category)));

    const barData = categories.map(c => ({
        name: c.toUpperCase(),
        requests: rows.filter(r => r.category === c).length
    }));

    const filtered = rows.filter(r =>
        `${r.title} ${r.description} ${r.category}`
            .toLowerCase().includes(search.toLowerCase()) &&
        (status === 'all' || r.status === status) &&
        (category === 'all' || r.category === category)
    );

    const format = (value: string) => value.replace(/_/g, ' ');

    function requestTable(data: Req[]) {
        return (
            <div className="table-wrap">
                <table>
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Request</th>
                            <th>Category</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.map(r => (
                            <tr key={r.id}>
                                <td>#{r.id}</td>
                                <td>
                                    <strong>{r.title}</strong>
                                    <small>{r.description}</small>
                                </td>
                                <td className="capitalize">{r.category}</td>
                                <td>
                                    <span className={`status ${r.status}`}>
                                        {format(r.status)}
                                    </span>
                                </td>
                                <td>
                                    <div className="actions">
                                        {((role === 'manager' && r.status === 'pending') ||
                                            (role === 'admin' && r.status === 'manager_approved')) && (
                                                <>
                                                    <button disabled={busy} className="approve"
                                                        onClick={() => run(() => decide(r.id, true))}>
                                                        Approve
                                                    </button>
                                                    <button disabled={busy} className="reject"
                                                        onClick={() => run(() => decide(r.id, false))}>
                                                        Reject
                                                    </button>
                                                </>
                                            )}
                                        <button disabled={busy} className="secondary"
                                            onClick={() => run(() => viewAudit(r))}>
                                            History
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {!data.length && (
                            <tr><td colSpan={5}>No requests found.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        );
    }

    if (!token) {
        return (
            <div className="login-page">
                <div className="login-card">
                    <div className="brand-icon"><ShieldCheck size={34} /></div>
                    <h1>FlowPilot</h1>
                    <p className="muted">Enterprise workflow management</p>
                    <h2>Welcome back</h2>
                    {error && <div className="error" role="alert">{error}</div>}
                    <form onSubmit={e => {
                        e.preventDefault();
                        run(login);
                    }}>
                        <label>Username</label>
                        <input value={user} required
                            autoComplete="username"
                            placeholder="Enter username"
                            onChange={e => U(e.target.value)} />
                        <label>Password</label>
                        <input type="password" value={pass} required
                            autoComplete="current-password"
                            placeholder="Enter password"
                            onChange={e => P(e.target.value)} />
                        <button disabled={busy} type="submit" className="full">
                            {busy ? 'Please wait...' : 'Sign in'}
                        </button>
                        <button disabled={busy} type="button" className="secondary full"
                            onClick={() => run(async () => {
                                if (!user.trim() || pass.length < 12) {
                                    throw Error('Username and 12-character password required.');
                                }
                                await api('/register', 'POST', {
                                    username: user, password: pass
                                });
                                await login();
                            })}>
                            Register employee
                        </button>
                    </form>
                    <p className="footer">FlowPilot · Workflow Automation Platform</p>
                </div>
            </div>
        );
    }

    const navigation = [
        { name: 'Dashboard', icon: LayoutDashboard },
        { name: 'All Requests', icon: ClipboardList },
        { name: 'New Request', icon: PlusCircle },
        { name: 'Audit History', icon: Activity }
    ];

    const stats = [
        { name: 'Total Requests', value: rows.length, icon: FileText, color: 'blue' },
        { name: 'Pending', value: pending, icon: Clock, color: 'orange' },
        { name: 'Manager Approved', value: review, icon: ShieldCheck, color: 'purple' },
        { name: 'Approved', value: approved, icon: CheckCircle, color: 'green' },
        { name: 'Rejected', value: rejected, icon: XCircle, color: 'red' }
    ];

    return (
        <div className="app">
            <aside className="sidebar">
                <div className="brand"><ShieldCheck size={28} /> FlowPilot</div>
                <p className="sidebar-caption">WORKSPACE</p>

                {navigation.map(item => (
                    <button key={item.name}
                        className={`nav ${page === item.name ? 'active' : ''}`}
                        onClick={() => setPage(item.name)}>
                        <item.icon size={19} /> {item.name}
                    </button>
                ))}

                <div className="sidebar-bottom">
                    <div className="profile">
                        <div className="avatar">{user.charAt(0).toUpperCase()}</div>
                        <div>
                            <strong>{user}</strong>
                            <small>{role}</small>
                        </div>
                    </div>
                    <button className="nav" onClick={logout}>
                        <LogOut size={19} /> Sign out
                    </button>
                </div>
            </aside>

            <main className="content">
                <header className="topbar">
                    <div>
                        <h1>{page}</h1>
                        <p className="muted">Enterprise request and approval workspace</p>
                    </div>
                    <span className="role-badge"><ShieldCheck size={16} /> {role}</span>
                </header>

                {error && <div className="error" role="alert">{error}</div>}
                {success && <div className="success" role="status">{success}</div>}

                {page === 'Dashboard' && (
                    <>
                        <div className="welcome">
                            <h2>Welcome, {user}!</h2>
                            <p>Monitor requests and manage your approval workflows.</p>
                        </div>

                        <div className="stats">
                            {stats.map(s => (
                                <div className="stat-card" key={s.name}>
                                    <div className={`stat-icon ${s.color}`}><s.icon size={22} /></div>
                                    <p>{s.name}</p>
                                    <h2>{s.value}</h2>
                                </div>
                            ))}
                        </div>

                        <div className="charts">
                            <section className="panel">
                                <h3>Request Status Distribution</h3>
                                {pieData.length ? (
                                    <ResponsiveContainer width="100%" height={240}>
                                        <PieChart>
                                            <Pie data={pieData} dataKey="value" nameKey="name"
                                                innerRadius={55} outerRadius={85} paddingAngle={3}>
                                                {pieData.map(item => (
                                                    <Cell key={item.name} fill={item.color} />
                                                ))}
                                            </Pie>
                                            <Tooltip />
                                        </PieChart>
                                    </ResponsiveContainer>
                                ) : <p className="muted">No request data yet.</p>}
                                <div className="legend">
                                    {pieData.map(item => (
                                        <span key={item.name}>
                                            <i style={{ background: item.color }} />
                                            {item.name}: {item.value}
                                        </span>
                                    ))}
                                </div>
                            </section>

                            <section className="panel">
                                <h3>Requests by Category</h3>
                                <ResponsiveContainer width="100%" height={260}>
                                    <BarChart data={barData}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                        <XAxis dataKey="name" />
                                        <YAxis allowDecimals={false} />
                                        <Tooltip />
                                        <Bar dataKey="requests" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </section>
                        </div>

                        <section className="panel">
                            <div className="section-heading">
                                <h3>Recent Requests</h3>
                                <button className="secondary" onClick={() => setPage('All Requests')}>
                                    View all
                                </button>
                            </div>
                            {requestTable(rows.slice(0, 5))}
                        </section>
                    </>
                )}

                {page === 'All Requests' && (
                    <section className="panel">
                        <div className="section-heading">
                            <h3>Manage Requests ({filtered.length})</h3>
                            <button onClick={() => setPage('New Request')}>+ New Request</button>
                        </div>
                        <div className="filters">
                            <div className="search">
                                <Search size={18} />
                                <input placeholder="Search requests..."
                                    value={search} onChange={e => setSearch(e.target.value)} />
                            </div>
                            <select value={status} onChange={e => setStatus(e.target.value)}>
                                <option value="all">All statuses</option>
                                <option value="pending">Pending</option>
                                <option value="manager_approved">Manager approved</option>
                                <option value="approved">Approved</option>
                                <option value="rejected">Rejected</option>
                            </select>
                            <select value={category} onChange={e => setCategory(e.target.value)}>
                                <option value="all">All categories</option>
                                {categories.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>
                        {requestTable(filtered)}
                    </section>
                )}

                {page === 'New Request' && (
                    <section className="panel request-form">
                        <h2>Create a New Request</h2>
                        <p className="muted">Submit a request for review and approval.</p>
                        <form onSubmit={e => {
                            e.preventDefault();
                            run(submitRequest);
                        }}>
                            <label>Request Title</label>
                            <input required value={title}
                                placeholder="Enter request title"
                                onChange={e => S(e.target.value)} />
                            <label>Description</label>
                            <textarea required rows={6} value={desc}
                                placeholder="Describe your request..."
                                onChange={e => D(e.target.value)} />
                            <button disabled={busy} type="submit">Submit Request</button>
                        </form>
                    </section>
                )}

                {page === 'Audit History' && (
                    <section className="panel">
                        <h2>Workflow Audit History</h2>
                        <p className="muted">Select a request to review its recorded activity.</p>
                        <select value={selected?.id ?? ''}
                            onChange={e => {
                                const request = rows.find(r => r.id === Number(e.target.value));
                                if (request) run(() => viewAudit(request));
                                else { setSelected(null); setAudit([]); }
                            }}>
                            <option value="">Select a request</option>
                            {rows.map(r => (
                                <option key={r.id} value={r.id}>#{r.id} — {r.title}</option>
                            ))}
                        </select>

                        {selected && (
                            <>
                                <h3>{selected.title}</h3>
                                <div className="timeline">
                                    {audit.map(a => (
                                        <div className="timeline-item" key={a.id}>
                                            <div className="timeline-dot" />
                                            <strong className="capitalize">{format(a.action)}</strong>
                                            <p>Actor ID: {a.actor}</p>
                                            <small>{new Date(a.timestamp).toLocaleString()}</small>
                                        </div>
                                    ))}
                                    {!audit.length && <p>No audit events found.</p>}
                                </div>
                            </>
                        )}
                    </section>
                )}
                <footer>FlowPilot · Enterprise Workflow Automation</footer>
            </main>
        </div>
    );
}

createRoot(document.getElementById('root')!).render(<App />);
