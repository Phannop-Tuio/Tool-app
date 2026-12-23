import React, { useState } from 'react';
import Swal from 'sweetalert2';
import { supabase } from '../lib/supabase';

export default function LoginForm({ onSuccess, darkMode, setDarkMode }) {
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
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        title: 'เข้าสู่ระบบไม่สำเร็จ',
        text: error.message || 'กรุณาตรวจสอบอีเมลและรหัสผ่าน',
        confirmButtonColor: '#6D1A2A',
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-wrapper" style={{ position: 'relative' }}>
      {/* ปุ่มสลับโหมด สว่าง / มืด มุมขวาบนของหน้า Login */}
      {typeof setDarkMode === 'function' && (
        <button
          type="button"
          onClick={() => setDarkMode(!darkMode)}
          title={darkMode ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด'}
          style={{ position: 'absolute', top: '16px', right: '16px' }}
          className="rounded-lg border border-[#E2D6C8] dark:border-[#3D282C] bg-[#F2EBE1] dark:bg-[#241619] px-3 py-2 text-xs font-medium text-[#6D1A2A] dark:text-[#E592A2] hover:bg-[#6D1A2A]/10 transition cursor-pointer"
        >
          {darkMode ? '☀️ Light' : '🌙 Dark'}
        </button>
      )}

      <section className="login-card">
        <div className="login-header">
          <span className="login-badge">⚒ Tool & Jig System</span>
          <h1 className="login-title">Tool & Jig Management</h1>
          <p className="login-desc">เข้าสู่ระบบเพื่อจัดการอุปกรณ์และตรวจสอบสถานะ</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-field">
            <label htmlFor="login-email">Email</label>
            <input
              id="login-email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@company.com"
            />
          </div>

          <div className="form-field">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="รหัสผ่าน"
            />
          </div>

          <button type="submit" disabled={loading} className="btn-burgundy">
            {loading ? 'กำลังเข้าสู่ระบบ...' : 'Sign in'}
          </button>
        </form>
      </section>
    </div>
  );
}
