import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import { useAuth } from '../context/AuthContext';
import { useUserData } from '../context/UserDataContext';

const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const { user, loading, signOut } = useAuth();
  const { theme, bookmarks, mediaData, syncing } = useUserData();

  useEffect(() => {
    if (!loading && !user) {
      navigate('/login', { replace: true });
    }
  }, [loading, user, navigate]);

  const handleSignOut = async () => {
    await signOut();
    navigate('/Home', { replace: true });
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <span className="loading loading-spinner loading-lg" />
        </div>
        <Footer />
      </div>
    );
  }

  const avatarInitial = (user.email?.[0] || 'U').toUpperCase();
  const historyCount = Object.keys(mediaData).length;
  const createdDate = user.created_at
    ? new Date(user.created_at).toLocaleDateString()
    : '—';

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <div className="flex-1 container mx-auto max-w-2xl px-4 py-12">
        <div className="card bg-base-200 shadow-2xl">
          <div className="card-body gap-6">
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="avatar placeholder">
                <div className="bg-primary text-primary-content rounded-full w-20 text-3xl font-bold">
                  <span>{avatarInitial}</span>
                </div>
              </div>
              <div className="text-center sm:text-left">
                <h1 className="text-2xl font-bold break-all">{user.email}</h1>
                <p className="text-sm opacity-70">Member since {createdDate}</p>
                <div className="mt-2">
                  {syncing ? (
                    <span className="badge badge-info gap-2">
                      <span className="loading loading-spinner loading-xs" />
                      Syncing...
                    </span>
                  ) : (
                    <span className="badge badge-success">Cloud Sync Active</span>
                  )}
                </div>
              </div>
            </div>

            <div className="stats stats-vertical sm:stats-horizontal bg-base-300 shadow">
              <div className="stat">
                <div className="stat-title">Bookmarks</div>
                <div className="stat-value text-primary">{bookmarks.length}</div>
              </div>
              <div className="stat">
                <div className="stat-title">Continue Watching</div>
                <div className="stat-value text-secondary">{historyCount}</div>
              </div>
              <div className="stat">
                <div className="stat-title">Theme</div>
                <div className="stat-value text-xl capitalize">{theme}</div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 justify-between pt-2">
              <div className="flex gap-3">
                <Link to="/Home" className="btn btn-outline">
                  Back to Home
                </Link>
                <Link to="/Settings" className="btn btn-ghost">
                  Settings
                </Link>
              </div>
              <button onClick={handleSignOut} className="btn btn-error">
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default ProfilePage;
