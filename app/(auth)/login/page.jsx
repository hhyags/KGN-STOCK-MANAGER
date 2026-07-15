'use client'

import { useState } from 'react'
import { loginAction } from '../../../server/actions/auth'
import { Droplet, Key, Mail, Sparkles, Loader2 } from 'lucide-react'

export default function LoginPage() {
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    const formData = new FormData(e.target)
    try {
      const res = await loginAction(null, formData)
      if (res && !res.success) {
        setError(res.error)
        setLoading(false)
      }
    } catch (err) {
      setError('An unexpected error occurred.')
      setLoading(false)
    }
  }

  return (
    <div className="kgn-login-container">
      {/* Visual background gradient effects */}
      <div className="kgn-login-bg-glow-1"></div>
      <div className="kgn-login-bg-glow-2"></div>

      <div className="kgn-login-card">
        <div className="kgn-login-header">
          <div className="kgn-login-logo">
            <Droplet size={32} className="kgn-logo-icon-svg" />
          </div>
          <h2>KGN Suppliers</h2>
          <p>AI-Powered ERP Business Platform</p>
        </div>

        {error && (
          <div className="kgn-auth-error">
            <p>{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="kgn-login-form">
          <div className="kgn-form-group">
            <label htmlFor="email">Email Address</label>
            <div className="kgn-input-wrapper">
              <Mail size={18} className="kgn-input-icon" />
              <input
                type="email"
                id="email"
                name="email"
                required
                placeholder="owner@kgn.com"
                defaultValue="owner@kgn.com"
              />
            </div>
          </div>

          <div className="kgn-form-group">
            <label htmlFor="password">Password</label>
            <div className="kgn-input-wrapper">
              <Key size={18} className="kgn-input-icon" />
              <input
                type="password"
                id="password"
                name="password"
                required
                placeholder="••••••••"
                defaultValue="password123"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="kgn-login-btn kgn-btn kgn-btn-primary"
          >
            {loading ? (
              <>
                <Loader2 size={16} className="kgn-animate-spin" /> Verifying Credentials...
              </>
            ) : (
              <>
                Sign In <Sparkles size={16} />
              </>
            )}
          </button>
        </form>

        <div className="kgn-login-footer">
          <p>Seeded Credentials for Local Verification:</p>
          <div className="kgn-creds-list">
            <span>Owner: <strong>owner@kgn.com</strong> / password123</span>
            <span>Sales: <strong>sales@kgn.com</strong> / password123</span>
            <span>Warehouse: <strong>warehouse@kgn.com</strong> / password123</span>
          </div>
        </div>
      </div>

      <style jsx global>{`
        .kgn-login-container {
          min-height: 100vh;
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #0f172a;
          position: relative;
          overflow: hidden;
          font-family: Inter, system-ui, sans-serif;
          padding: 24px;
        }

        .kgn-login-bg-glow-1 {
          position: absolute;
          width: 500px;
          height: 500px;
          background: radial-gradient(circle, rgba(37,99,235,0.15) 0%, rgba(37,99,235,0) 70%);
          top: -100px;
          left: -100px;
          filter: blur(80px);
          z-index: 0;
        }

        .kgn-login-bg-glow-2 {
          position: absolute;
          width: 600px;
          height: 600px;
          background: radial-gradient(circle, rgba(59,130,246,0.1) 0%, rgba(59,130,246,0) 70%);
          bottom: -150px;
          right: -150px;
          filter: blur(100px);
          z-index: 0;
        }

        .kgn-login-card {
          width: 100%;
          max-width: 460px;
          background: rgba(30, 41, 59, 0.45);
          backdrop-filter: blur(16px);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 24px;
          padding: 40px;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
          z-index: 10;
        }

        .kgn-login-header {
          text-align: center;
          margin-bottom: 32px;
        }

        .kgn-login-logo {
          width: 64px;
          height: 64px;
          background: linear-gradient(135deg, #2563eb 0%, #3b82f6 100%);
          border-radius: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 16px;
          box-shadow: 0 8px 16px rgba(37, 99, 235, 0.3);
        }

        .kgn-logo-icon-svg {
          color: white;
        }

        .kgn-login-header h2 {
          color: white;
          font-size: 24px;
          font-weight: 800;
          letter-spacing: -0.02em;
          margin-bottom: 6px;
        }

        .kgn-login-header p {
          color: #94a3b8;
          font-size: 14px;
          font-weight: 500;
        }

        .kgn-auth-error {
          background: rgba(239, 68, 68, 0.15);
          border: 1px solid rgba(239, 68, 68, 0.3);
          border-radius: 12px;
          padding: 12px 16px;
          margin-bottom: 24px;
          color: #f87171;
          font-size: 14px;
          font-weight: 550;
        }

        .kgn-login-form {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .kgn-form-group {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .kgn-form-group label {
          color: #cbd5e1;
          font-size: 13px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .kgn-input-wrapper {
          position: relative;
          display: flex;
          align-items: center;
        }

        .kgn-input-icon {
          position: absolute;
          left: 14px;
          color: #64748b;
        }

        .kgn-input-wrapper input {
          width: 100%;
          background: rgba(15, 23, 42, 0.6);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 12px;
          padding: 12px 16px 12px 42px;
          color: white;
          font-size: 15px;
          transition: all 0.2s ease;
        }

        .kgn-input-wrapper input:focus {
          outline: none;
          border-color: #2563eb;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
          background: rgba(15, 23, 42, 0.8);
        }

        .kgn-login-btn {
          width: 100%;
          padding: 14px;
          border-radius: 12px;
          font-size: 15px;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          margin-top: 10px;
          border: none;
          background: #2563eb;
          color: white;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .kgn-login-btn:hover {
          background: #1d4ed8;
          transform: translateY(-1px);
        }

        .kgn-login-btn:disabled {
          background: #1e293b;
          color: #64748b;
          cursor: not-allowed;
          transform: none;
        }

        .kgn-animate-spin {
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        .kgn-login-footer {
          margin-top: 32px;
          padding-top: 24px;
          border-top: 1px solid rgba(255, 255, 255, 0.08);
          font-size: 12px;
          color: #64748b;
          text-align: center;
        }

        .kgn-creds-list {
          display: flex;
          flex-direction: column;
          gap: 4px;
          margin-top: 8px;
          background: rgba(15, 23, 42, 0.4);
          padding: 10px;
          border-radius: 8px;
          border: 1px solid rgba(255, 255, 255, 0.04);
          text-align: left;
        }

        .kgn-creds-list span {
          display: block;
        }
      `}</style>
    </div>
  )
}
