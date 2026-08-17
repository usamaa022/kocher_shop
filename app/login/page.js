"use client";
import { useState, useEffect } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { Mail, Lock, Eye, EyeOff, LogIn, Sparkles } from "lucide-react";

export default function LoginPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    if (!authLoading && user) {
      router.push("/");
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    const savedEmail = localStorage.getItem("rememberedEmail");
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberMe(true);
    }
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      
      if (rememberMe) {
        localStorage.setItem("rememberedEmail", email.trim());
      } else {
        localStorage.removeItem("rememberedEmail");
      }
      
      router.push("/");
    } catch (err) {
      console.error("Login failed:", err);
      if (err.code === "auth/invalid-credential" || err.code === "auth/wrong-password" || err.code === "auth/user-not-found") {
        setError("Invalid email or password. Please try again.");
      } else if (err.code === "auth/too-many-requests") {
        setError("Too many failed attempts. Please try again later.");
      } else if (err.code === "auth/user-disabled") {
        setError("This account has been disabled. Please contact support.");
      } else {
        setError(err.message || "Failed to sign in. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authLoading) {
    return (
      <div style={styles.loadingContainer}>
        <style dangerouslySetInnerHTML={{ __html: `@keyframes spin { 100% { transform: rotate(360deg); } }` }} />
        <div style={styles.spinner} />
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.bgDecoration1} />
      <div style={styles.bgDecoration2} />
      <div style={styles.bgDecoration3} />

      <div style={styles.card}>
        <div style={styles.brandSection}>
          <div style={styles.logoContainer}>
            <Sparkles size={28} color="#ffffff" />
          </div>
          <h1 style={styles.brandTitle}>Electric Shop</h1>
          <p style={styles.brandSubtitle}>Inventory Management System</p>
        </div>

        <div style={styles.welcomeSection}>
          <h2 style={styles.welcomeTitle}>Welcome Back</h2>
          <p style={styles.welcomeSubtitle}>Sign in to manage your inventory</p>
        </div>

        {error && (
          <div style={styles.errorContainer}>
            <div style={styles.errorIcon}>⚠️</div>
            <span style={styles.errorText}>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} style={styles.form}>
          <div style={styles.inputGroup}>
            <label style={styles.label}>
              <Mail size={16} style={styles.labelIcon} />
              Email Address
            </label>
            <div style={styles.inputWrapper}>
              <input
                type="email"
                required
                placeholder="admin@electric.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                style={{
                  ...styles.input,
                  borderColor: isFocused ? "#2563eb" : "#e2e8f0",
                  boxShadow: isFocused ? "0 0 0 3px rgba(37, 99, 235, 0.1)" : "none"
                }}
              />
            </div>
          </div>

          <div style={styles.inputGroup}>
            <label style={styles.label}>
              <Lock size={16} style={styles.labelIcon} />
              Password
            </label>
            <div style={styles.inputWrapper}>
              <input
                type={showPassword ? "text" : "password"}
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={styles.input}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={styles.eyeButton}
              >
                {showPassword ? <EyeOff size={18} color="#94a3b8" /> : <Eye size={18} color="#94a3b8" />}
              </button>
            </div>
          </div>

          <div style={styles.optionsRow}>
            <label style={styles.rememberLabel}>
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                style={styles.checkbox}
              />
              <span style={styles.rememberText}>Remember me</span>
            </label>
            <a href="#" style={styles.forgotLink} onClick={(e) => e.preventDefault()}>
              Forgot password?
            </a>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            style={{
              ...styles.submitButton,
              opacity: isSubmitting ? 0.7 : 1,
              cursor: isSubmitting ? "not-allowed" : "pointer"
            }}
          >
            {isSubmitting ? (
              <>
                <div style={styles.buttonSpinner} />
                Signing In...
              </>
            ) : (
              <>
                <LogIn size={18} />
                Sign In
              </>
            )}
          </button>
        </form>

        <div style={styles.footer}>
          <p style={styles.footerText}>
            Need an account?{" "}
            <a href="#" style={styles.footerLink} onClick={(e) => e.preventDefault()}>
              Contact Administrator
            </a>
          </p>
        </div>
      </div>

      <style jsx>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 0.6; }
          50% { opacity: 1; }
        }
        input:focus {
          border-color: #2563eb !important;
          background-color: white !important;
        }
        button[type="submit"]:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 8px 24px rgba(37, 99, 235, 0.4);
        }
      `}</style>
    </div>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f0f4f8",
    padding: "16px",
    position: "relative",
    overflow: "hidden",
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
  },
  bgDecoration1: {
    position: "absolute",
    top: "-20%",
    right: "-10%",
    width: "500px",
    height: "500px",
    background: "radial-gradient(circle, rgba(37, 99, 235, 0.08) 0%, transparent 70%)",
    borderRadius: "50%",
    pointerEvents: "none"
  },
  bgDecoration2: {
    position: "absolute",
    bottom: "-20%",
    left: "-10%",
    width: "400px",
    height: "400px",
    background: "radial-gradient(circle, rgba(99, 102, 241, 0.06) 0%, transparent 70%)",
    borderRadius: "50%",
    pointerEvents: "none"
  },
  bgDecoration3: {
    position: "absolute",
    top: "50%",
    left: "50%",
    transform: "translate(-50%, -50%)",
    width: "800px",
    height: "800px",
    background: "radial-gradient(circle, rgba(37, 99, 235, 0.03) 0%, transparent 70%)",
    borderRadius: "50%",
    pointerEvents: "none"
  },
  card: {
    backgroundColor: "white",
    borderRadius: "20px",
    boxShadow: "0 20px 60px -15px rgba(0, 0, 0, 0.15), 0 10px 25px -5px rgba(0, 0, 0, 0.05)",
    width: "100%",
    maxWidth: "420px",
    padding: "2.5rem",
    boxSizing: "border-box",
    position: "relative",
    zIndex: 1,
    border: "1px solid rgba(255, 255, 255, 0.1)"
  },
  brandSection: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    marginBottom: "2rem"
  },
  logoContainer: {
    width: "56px",
    height: "56px",
    borderRadius: "14px",
    background: "linear-gradient(135deg, #2563eb, #4f46e5)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: "12px",
    boxShadow: "0 8px 24px rgba(37, 99, 235, 0.25)"
  },
  brandTitle: {
    margin: 0,
    fontSize: "20px",
    fontWeight: "700",
    color: "#1e293b",
    letterSpacing: "-0.5px"
  },
  brandSubtitle: {
    margin: "4px 0 0 0",
    fontSize: "12px",
    color: "#94a3b8",
    fontWeight: "500",
    letterSpacing: "0.5px",
    textTransform: "uppercase"
  },
  welcomeSection: {
    textAlign: "center",
    marginBottom: "1.5rem"
  },
  welcomeTitle: {
    margin: 0,
    fontSize: "24px",
    fontWeight: "700",
    color: "#0f172a",
    letterSpacing: "-0.5px"
  },
  welcomeSubtitle: {
    margin: "6px 0 0 0",
    fontSize: "14px",
    color: "#64748b"
  },
  errorContainer: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    padding: "12px 14px",
    backgroundColor: "#fef2f2",
    border: "1px solid #fecaca",
    borderRadius: "10px",
    marginBottom: "1.25rem"
  },
  errorIcon: {
    fontSize: "16px"
  },
  errorText: {
    color: "#dc2626",
    fontSize: "13px",
    flex: 1
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "1.25rem"
  },
  inputGroup: {
    display: "flex",
    flexDirection: "column",
    gap: "6px"
  },
  label: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    fontSize: "13px",
    fontWeight: "600",
    color: "#334155"
  },
  labelIcon: {
    color: "#94a3b8"
  },
  inputWrapper: {
    position: "relative"
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "12px 14px",
    border: "2px solid #e2e8f0",
    borderRadius: "10px",
    outline: "none",
    fontSize: "14px",
    color: "#1e293b",
    backgroundColor: "#f8fafc"
  },
  eyeButton: {
    position: "absolute",
    right: "12px",
    top: "50%",
    transform: "translateY(-50%)",
    background: "none",
    border: "none",
    cursor: "pointer",
    padding: "4px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "6px"
  },
  optionsRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: "-4px"
  },
  rememberLabel: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    cursor: "pointer",
    fontSize: "13px",
    color: "#475569"
  },
  checkbox: {
    width: "16px",
    height: "16px",
    accentColor: "#2563eb",
    cursor: "pointer"
  },
  rememberText: {
    fontSize: "13px",
    color: "#475569"
  },
  forgotLink: {
    fontSize: "13px",
    color: "#2563eb",
    textDecoration: "none",
    fontWeight: "500"
  },
  submitButton: {
    width: "100%",
    padding: "12px 16px",
    background: "linear-gradient(135deg, #2563eb, #4f46e5)",
    color: "white",
    border: "none",
    borderRadius: "10px",
    fontWeight: "600",
    fontSize: "14px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    boxShadow: "0 4px 14px rgba(37, 99, 235, 0.35)",
    marginTop: "4px"
  },
  buttonSpinner: {
    width: "18px",
    height: "18px",
    border: "2px solid rgba(255, 255, 255, 0.3)",
    borderTop: "2px solid white",
    borderRadius: "50%",
    animation: "spin 0.8s linear infinite"
  },
  footer: {
    textAlign: "center",
    marginTop: "1.5rem",
    paddingTop: "1.25rem",
    borderTop: "1px solid #f1f5f9"
  },
  footerText: {
    margin: 0,
    fontSize: "13px",
    color: "#94a3b8"
  },
  footerLink: {
    color: "#2563eb",
    textDecoration: "none",
    fontWeight: "500"
  },
  loadingContainer: {
    minHeight: "100vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f8fafc"
  },
  spinner: {
    borderTop: "3px solid #2563eb",
    borderRadius: "9999px",
    width: "40px",
    height: "40px",
    animation: "spin 1s linear infinite"
  }
};