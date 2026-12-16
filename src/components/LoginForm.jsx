import React, { useState } from 'react';
import Swal from 'sweetalert2';
import { supabase } from '../lib/supabase';

export default function LoginForm({ onSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!email.trim() || !password) return;
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;
      // App.jsx listens to onAuthStateChange and loads the dashboard.
      // Do not call onSuccess here: App.jsx already loads data on sign-in.
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        title: 'เข้าสู่ระบบไม่สำเร็จ',
        text: error.message || 'กรุณาตรวจสอบอีเมลและรหัสผ่าน',
        confirmButtonColor: '#2563eb',
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="w-full rounded-2xl border border-slate-200 bg-white p-6 shadow-lg sm:p-8">
      <div className="mb-7 text-center">
        <div className="mb-2 text-3xl" aria-hidden="true">⚒</div>
        <h1 className="text-2xl font-bold text-slate-900">Tool & Jig Management</h1>
        <p className="mt-2 text-sm text-slate-500">เข้าสู่ระบบเพื่อจัดการอุปกรณ์</p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="login-email" className="mb-1 block text-sm font-medium text-slate-700">Email</label>
          <input id="login-email" type="email" autoComplete="username" required
            value={email} onChange={(event) => setEmail(event.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="name@company.com" />
        </div>
        <div>
          <label htmlFor="login-password" className="mb-1 block text-sm font-medium text-slate-700">Password</label>
          <input id="login-password" type="password" autoComplete="current-password" required
            value={password} onChange={(event) => setPassword(event.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="รหัสผ่าน" />
        </div>
        <button type="submit" disabled={loading}
          className="w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60">
          {loading ? 'กำลังเข้าสู่ระบบ...' : 'Sign in'}
        </button>
      </form>
    </section>
  );
}
