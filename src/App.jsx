import React, { useCallback, useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import { supabase } from './lib/supabase';
import { fetchMasterOptions } from './services/optionService';
import { deleteToolJigPhoto } from './services/storageService';
import { deleteToolJigRecord, fetchToolJigRecords } from './services/toolJigService';
import LoginForm from './components/LoginForm';
import DashboardSummary from './components/DashboardSummary';
import ToolJigForm from './components/ToolJigForm';
import ToolJigList from './components/ToolJigList';
import AdminOptionManager from './components/AdminOptionManager';

const EMPTY_OPTIONS = {
  lines: [],
  processes: [],
  lifeUnits: [],
};

export default function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [records, setRecords] = useState([]);
  const [masterOptions, setMasterOptions] = useState(EMPTY_OPTIONS);
  const [editingRecord, setEditingRecord] = useState(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [activePage, setActivePage] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const loadProfile = useCallback(async (userId) => {
    if (!userId) {
      setProfile(null);
      return;
    }
    const { data, error } = await supabase
      .from('profiles')
      .select('id, email, role')
      .eq('id', userId)
      .single();

    if (!error && data) {
      setProfile(data);
    } else {
      setProfile({ id: userId, role: 'user' });
    }
  }, []);

  const loadAllData = useCallback(async () => {
    setDataLoading(true);
    try {
      const [recordsData, optionsData] = await Promise.all([
        fetchToolJigRecords(),
        fetchMasterOptions(),
      ]);
      setRecords(recordsData);
      setMasterOptions(optionsData);
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'โหลดข้อมูลไม่สำเร็จ',
        text: err.message || 'ไม่สามารถดึงข้อมูลจากระบบได้',
        confirmButtonColor: '#0f172a',
      });
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(async ({ data: { session: currentSession } }) => {
      if (!mounted) return;
      setSession(currentSession);
      if (currentSession?.user?.id) {
        await loadProfile(currentSession.user.id);
        await loadAllData();
      }
      if (mounted) setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      if (nextSession?.user?.id) {
        await loadProfile(nextSession.user.id);
        await loadAllData();
      } else {
        setProfile(null);
        setRecords([]);
        setMasterOptions(EMPTY_OPTIONS);
        setEditingRecord(null);
        setActivePage('dashboard');
      }
      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadProfile, loadAllData]);

  async function handleLogout() {
    await supabase.auth.signOut();
  }

  async function handleDeleteRecord(record) {
    const confirmRes = await Swal.fire({
      title: 'ยืนยันการลบข้อมูล?',
      text: `ต้องการลบ ${record.tool_jig_name} (${record.tool_code}) ใช่หรือไม่`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'ลบข้อมูล',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#64748b',
    });

    if (!confirmRes.isConfirmed) return;

    try {
      if (record.photo_path) {
        await deleteToolJigPhoto(record.photo_path).catch(() => {});
      }
      await deleteToolJigRecord(record.id);
      if (editingRecord?.id === record.id) {
        setEditingRecord(null);
        setActivePage('tools');
      }
      await loadAllData();

      await Swal.fire({
        icon: 'success',
        title: 'ลบข้อมูลสำเร็จ',
        confirmButtonColor: '#0f172a',
        timer: 1500,
      });
    } catch (err) {
      await Swal.fire({
        icon: 'error',
        title: 'ลบข้อมูลไม่สำเร็จ',
        text: err.message || 'เกิดข้อผิดพลาดระหว่างลบข้อมูล',
        confirmButtonColor: '#0f172a',
      });
    }
  }
  console.log('AUTH DEBUG:', {
  authLoading,
  hasSession: !!session,
});

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 text-sm text-slate-600">
        กำลังตรวจสอบสิทธิ์การใช้งาน...
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <LoginForm onSuccess={loadAllData} />
        </div>
      </div>
    );
  }

  const isAdmin = profile?.role === 'admin';

  const pages = [
    { id: 'dashboard', label: 'Dashboard', icon: '▦' },
    { id: 'add', label: editingRecord ? 'Edit Tool / Jig' : 'Add Tool / Jig', icon: '+' },
    { id: 'tools', label: 'Tool List', icon: '☷' },
    ...(isAdmin ? [{ id: 'admin', label: 'Admin Settings', icon: '⚙' }] : []),
  ];
  function navigate(page) {
    if (page === 'add' && activePage !== 'add') setEditingRecord(null);
    setActivePage(page);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  const toolList = (
    <ToolJigList
      records={records}
      loading={dataLoading}
      onEdit={(record) => {
        setEditingRecord(record);
        setActivePage('add');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      onDelete={handleDeleteRecord}
    />
  );
  const toolForm = (
    <ToolJigForm
      userId={session.user?.id}
      masterOptions={masterOptions}
      editingRecord={editingRecord}
      onCancelEdit={() => { setEditingRecord(null); setActivePage('tools'); }}
      onSaved={async () => {
        setEditingRecord(null);
        await loadAllData();
        setActivePage('tools');
      }}
    />
  );

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 md:flex">
      {mobileMenuOpen && <button type="button" aria-label="Close menu" onClick={() => setMobileMenuOpen(false)} className="fixed inset-0 z-20 bg-slate-950/50 md:hidden" />}
      <aside className={`${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} fixed inset-y-0 left-0 z-30 w-64 bg-slate-900 text-white transition-transform md:sticky md:top-0 md:h-screen md:translate-x-0 flex flex-col`}>
        <div className="border-b border-white/10 px-6 py-7 text-2xl font-bold tracking-tight">⚒ Tool & Jig</div>
        <nav className="flex-1 space-y-1 p-3" aria-label="Main navigation">
          {pages.map((page) => (
            <button key={page.id} type="button" onClick={() => navigate(page.id)} aria-current={activePage === page.id ? 'page' : undefined}
              className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium transition ${activePage === page.id ? 'bg-blue-600 text-white shadow-lg shadow-blue-950/30' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`}>
              <span aria-hidden="true" className="w-6 text-center text-xl">{page.icon}</span>{page.label}
            </button>
          ))}
        </nav>
        <div className="border-t border-white/10 px-5 py-4 text-xs text-slate-400 break-all">{session.user?.email}</div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-7">
          <button type="button" onClick={() => setMobileMenuOpen(true)} aria-label="Open menu" className="rounded-lg border border-slate-200 px-3 py-2 md:hidden">☰</button>
          <div className="hidden text-sm font-semibold text-slate-600 md:block">Tool & Jig Management</div>
          <div className="ml-auto flex items-center gap-2">
            <span className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold uppercase text-blue-700">{profile?.role || 'user'}</span>
            <button type="button" onClick={handleLogout} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium hover:bg-slate-50">Sign out</button>
          </div>
        </header>
        <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-7 sm:py-9">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Tool & Jig Management</h1>
              <p className="mt-1 text-slate-500">{pages.find((page) => page.id === activePage)?.label}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {activePage !== 'add' && <button type="button" onClick={() => navigate('add')} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700">+ Add Tool / Jig</button>}
              <button type="button" onClick={loadAllData} disabled={dataLoading} className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">{dataLoading ? 'กำลังรีเฟรช...' : '↻ Refresh'}</button>
            </div>
          </div>
          {activePage === 'dashboard' && <><DashboardSummary records={records} />{toolList}</>}
          {activePage === 'add' && toolForm}
          {activePage === 'tools' && toolList}
          {activePage === 'admin' && isAdmin && <AdminOptionManager onUpdated={loadAllData} />}
        </main>
      </div>
    </div>
  );
}
