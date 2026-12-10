import React, { useCallback, useEffect, useState } from 'react';
import { supabase } from './lib/supabase';
import { getUserProfile, signOut } from './services/authService';
import { fetchActiveOptions } from './services/optionService';
import { deleteToolJigPhoto } from './services/storageService';
import { deleteToolJigRecord, fetchToolJigRecords } from './services/toolJigService';
import LoginForm from './components/LoginForm';
import DashboardSummary from './components/DashboardSummary';
import AdminOptionManager from './components/AdminOptionManager';
import ToolJigForm from './components/ToolJigForm';
import ToolJigList from './components/ToolJigList';

const EMPTY_OPTIONS = {
  production_line: [],
  process_name: [],
  tool_jig_name: [],
  tool_code: [],
  qty: [],
  spare_qty: [],
  life: [],
};

export default function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [options, setOptions] = useState(EMPTY_OPTIONS);
  const [records, setRecords] = useState([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [appError, setAppError] = useState('');

  const loadWorkspaceData = useCallback(async () => {
    setDataLoading(true);
    setAppError('');
    try {
      const [fetchedOptions, fetchedRecords] = await Promise.all([
        fetchActiveOptions(),
        fetchToolJigRecords(),
      ]);
      setOptions(fetchedOptions);
      setRecords(fetchedRecords);
    } catch (err) {
      setAppError(err.message || 'ไม่สามารถโหลดข้อมูลระบบได้');
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    async function initAuth() {
      try {
        const { data } = await supabase.auth.getSession();
        if (!mounted) return;
        const currentSession = data.session ?? null;
        setSession(currentSession);

        if (currentSession?.user) {
          const userProfile = await getUserProfile(currentSession.user.id);
          if (mounted) setProfile(userProfile);
        }
      } catch (err) {
        if (mounted) setAppError(err.message || 'เกิดข้อผิดพลาดในการตรวจสอบสิทธิ์');
      } finally {
        if (mounted) setAuthLoading(false);
      }
    }

    initAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);

      if (nextSession?.user) {
        try {
          const userProfile = await getUserProfile(nextSession.user.id);
          if (mounted) setProfile(userProfile);
        } catch (err) {
          if (mounted) setAppError(err.message || 'โหลดข้อมูลโปรไฟล์ไม่สำเร็จ');
        }
      } else {
        setProfile(null);
        setRecords([]);
        setEditingRecord(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (session?.user) {
      loadWorkspaceData();
    }
  }, [session?.user, loadWorkspaceData]);

  async function handleDeleteRecord(record) {
    setAppError('');
    try {
      await deleteToolJigRecord(record.id);
      if (record.photo_path) {
        await deleteToolJigPhoto(record.photo_path).catch(() => {});
      }
      if (editingRecord?.id === record.id) {
        setEditingRecord(null);
      }
      await loadWorkspaceData();
    } catch (err) {
      setAppError(err.message || 'ลบข้อมูลไม่สำเร็จ');
    }
  }

  async function handleLogout() {
    setAppError('');
    try {
      await signOut();
    } catch (err) {
      setAppError(err.message || 'ออกจากระบบไม่สำเร็จ');
    }
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
        กำลังตรวจสอบสถานะการเข้าสู่ระบบ...
      </div>
    );
  }

  if (!session?.user) {
    return <LoginForm onLoginSuccess={() => {}} />;
  }

  const isAdmin = profile?.role === 'admin';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div>
            <h1 className="text-base sm:text-lg font-semibold">Tool &amp; Jig Tracker</h1>
            <p className="text-xs text-slate-500 truncate">
              {session.user.email} ·{' '}
              <span className="font-medium text-slate-700">
                {isAdmin ? 'Admin' : 'User'}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            ออกจากระบบ
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-5 space-y-6">
        {appError && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {appError}
          </div>
        )}

        <DashboardSummary records={records} loading={dataLoading} />

        {isAdmin && <AdminOptionManager onOptionAdded={loadWorkspaceData} />}

        <ToolJigForm
          userId={session.user.id}
          options={options}
          editingRecord={editingRecord}
          onCancelEdit={() => setEditingRecord(null)}
          onSaved={async () => {
            setEditingRecord(null);
            await loadWorkspaceData();
          }}
        />

        <ToolJigList
          records={records}
          loading={dataLoading}
          currentUserId={session.user.id}
          isAdmin={isAdmin}
          onEdit={(rec) => {
            setEditingRecord(rec);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onDelete={handleDeleteRecord}
        />
      </main>
    </div>
  );
}