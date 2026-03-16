import { useState, useEffect } from 'react';
import { auth, db } from './firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { UserProfile } from './types';
import Auth from './components/Auth';
import Layout from './components/Layout';
import AdminDashboard from './components/AdminDashboard';
import CoordinatorDashboard from './components/CoordinatorDashboard';
import AdvisorDashboard from './components/AdvisorDashboard';
import StudentDashboard from './components/StudentDashboard';
import { Loader2, AlertCircle } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        // Listen to user profile changes
        const userRef = doc(db, 'users', firebaseUser.uid);
        const unsubscribeProfile = onSnapshot(userRef, (docSnap) => {
          if (docSnap.exists()) {
            setUserProfile(docSnap.data() as UserProfile);
          }
          setLoading(false);
        });
        return () => unsubscribeProfile();
      } else {
        setUserProfile(null);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
        <Loader2 className="w-10 h-10 text-indigo-600 animate-spin mb-4" />
        <p className="text-slate-500 font-medium animate-pulse">Cargando GetGrad...</p>
      </div>
    );
  }

  if (!user || !userProfile) {
    return <Auth />;
  }

  if (userProfile.isActive === false && userProfile.role !== 'admin') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6 text-center">
        <div className="bg-white p-8 rounded-3xl shadow-xl border border-slate-200 max-w-md">
          <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <AlertCircle className="w-8 h-8 text-red-600" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Cuenta Inactiva</h2>
          <p className="text-slate-500 mb-8">
            Tu cuenta ha sido desactivada por el administrador. Por favor, contacta con soporte si crees que esto es un error.
          </p>
          <button
            onClick={() => auth.signOut()}
            className="w-full bg-slate-900 text-white py-3 rounded-xl font-bold hover:bg-slate-800 transition-all"
          >
            Cerrar Sesión
          </button>
        </div>
      </div>
    );
  }

  return (
    <Layout userProfile={userProfile}>
      {userProfile.role === 'admin' && <AdminDashboard />}
      {userProfile.role === 'coordinator' && <CoordinatorDashboard userProfile={userProfile} />}
      {userProfile.role === 'advisor' && <AdvisorDashboard user={userProfile} />}
      {userProfile.role === 'student' && <StudentDashboard user={userProfile} />}
    </Layout>
  );
}
