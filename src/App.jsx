import React, { useCallback, useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import './App.css';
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

  // ระบบสลับ Dark Mode (จำค่าไว้ในเบราว์เซอร์)
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('theme') === 'dark';
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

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
        confirmButtonColor: '#6D1A2A',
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
      confirmButtonColor: '#6D1A2A',
      cancelButtonColor: '#6E5D60',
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
        confirmButtonColor: '#6D1A2A',
        timer: 1500,
      });
    } catch (err) {
      await Swal.fire({
        icon: 'error',
        title: 'ลบข้อมูลไม่สำเร็จ',
        text: err.message || 'เกิดข้อผิดพลาดระหว่างลบข้อมูล',
        confirmButtonColor: '#6D1A2A',
      });
    }
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#FAF6F0] dark:bg-[#180F11] flex items-center justify-center p-4 text-sm text-[#6E5D60] dark:text-[#C7B9B5]">
        กำลังตรวจสอบสิทธิ์การใช้งาน...
      </div>
    );
  }

  if (!session) {
    return <LoginForm 
    onSuccess={loadAllData}
    darkMode={darkMode}
    setDarkMode={setDarkMode}
    />;
       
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
    <div className="min-h-screen bg-[#FAF6F0] text-[#2D2224] dark:bg-[#180F11] dark:text-[#FAF6F0] md:flex transition-colors duration-200">
      {mobileMenuOpen && (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-20 bg-[#180F11]/60 md:hidden"
        />
      )}

      {/* แถบเมนูด้านซ้าย โทนเลือดหมูเข้ม */}
      <aside className={`${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} fixed inset-y-0 left-0 z-30 w-64 bg-[#3D0E17] dark:bg-[#241216] text-[#FAF6F0] transition-transform md:sticky md:top-0 md:h-screen md:translate-x-0 flex flex-col border-r border-[#52111D]`}>
        <div className="border-b border-[#FAF6F0]/15 px-6 py-7 text-2xl font-bold tracking-tight text-[#FAF6F0]">
          ⚒ Tool & Jig
        </div>
        <nav className="flex-1 space-y-1 p-3" aria-label="Main navigation">
          {pages.map((page) => (
            <button
              key={page.id}
              type="button"
              onClick={() => navigate(page.id)}
              aria-current={activePage === page.id ? 'page' : undefined}
              className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium transition ${
                activePage === page.id
                  ? 'bg-[#6D1A2A] text-[#FAF6F0] shadow-lg shadow-black/25 border border-[#FAF6F0]/20'
                  : 'text-[#E2D6C8] hover:bg-[#FAF6F0]/10 hover:text-white'
              }`}
            >
              <span aria-hidden="true" className="w-6 text-center text-xl">{page.icon}</span>
              {page.label}
            </button>
          ))}
        </nav>
        <div className="border-t border-[#FAF6F0]/15 px-5 py-4 text-xs text-[#E2D6C8]/80 break-all">
          {session.user?.email}
        </div>
      </aside>

      {/* ส่วนเนื้อหาหลักด้านขวา */}
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[#E2D6C8] dark:border-[#3D282C] bg-[#F2EBE1]/90 dark:bg-[#241619]/90 backdrop-blur-sm px-4 py-3 sm:px-7">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            className="rounded-lg border border-[#E2D6C8] dark:border-[#3D282C] bg-[#FAF6F0] dark:bg-[#180F11] px-3 py-2 md:hidden"
          >
            ☰
          </button>
          <div className="hidden text-sm font-semibold text-[#6E5D60] dark:text-[#C7B9B5] md:block">
            Tool & Jig Management
          </div>
          <div className="ml-auto flex items-center gap-2">
            {/* ปุ่มสลับโหมด สว่าง / มืด */}
            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              title={darkMode ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด'}
              className="rounded-lg border border-[#E2D6C8] dark:border-[#3D282C] bg-[#FAF6F0] dark:bg-[#180F11] px-3 py-2 text-xs font-medium text-[#6D1A2A] dark:text-[#E592A2] hover:bg-[#6D1A2A]/10 transition"
            >
              {darkMode ? '☀️ Light' : '🌙 Dark'}
            </button>

            <span className="rounded-lg bg-[#6D1A2A]/10 dark:bg-[#D97A8C]/15 border border-[#6D1A2A]/25 dark:border-[#D97A8C]/30 px-3 py-2 text-xs font-bold uppercase text-[#6D1A2A] dark:text-[#E592A2]">
              {profile?.role || 'user'}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-[#E2D6C8] dark:border-[#3D282C] bg-[#FAF6F0] dark:bg-[#180F11] px-3 py-2 text-xs font-medium text-[#2D2224] dark:text-[#FAF6F0] hover:bg-[#6D1A2A] hover:text-[#FAF6F0] hover:border-[#6D1A2A] transition"
            >
              Sign out
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-7 sm:py-9">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#2D2224] dark:text-[#FAF6F0] sm:text-3xl">
                Tool & Jig Management
              </h1>
              <p className="mt-1 text-[#6E5D60] dark:text-[#B8A8AB]">
                {pages.find((page) => page.id === activePage)?.label}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {activePage !== 'add' && (
                <button
                  type="button"
                  onClick={() => navigate('add')}
                  className="rounded-xl bg-[#6D1A2A] px-4 py-2.5 text-sm font-semibold text-[#FAF6F0] shadow-sm hover:bg-[#52111D] transition"
                >
                  + Add Tool / Jig
                </button>
              )}
              <button
                type="button"
                onClick={loadAllData}
                disabled={dataLoading}
                className="rounded-xl border border-[#E2D6C8] dark:border-[#3D282C] bg-[#F2EBE1] dark:bg-[#241619] px-4 py-2.5 text-sm font-medium text-[#2D2224] dark:text-[#FAF6F0] hover:border-[#6D1A2A] dark:hover:border-[#D97A8C] disabled:opacity-50 transition"
              >
                {dataLoading ? 'กำลังรีเฟรช...' : '↻ Refresh'}
              </button>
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
