import { auth, db } from '../firebase';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp, deleteDoc } from 'firebase/firestore';
import { GraduationCap } from 'lucide-react';
import { motion } from 'motion/react';

export default function Auth() {
  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      // Check if user exists in Firestore by UID
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      
      if (!userDoc.exists()) {
        // Check if user was pre-registered by email
        const emailDocRef = doc(db, 'users', user.email?.toLowerCase() || '');
        const emailDoc = await getDoc(emailDocRef);

        if (emailDoc.exists()) {
          // Migrate pre-registered data to UID-based document
          const preData = emailDoc.data();
          await setDoc(doc(db, 'users', user.uid), {
            ...preData,
            uid: user.uid,
            displayName: user.displayName || preData.displayName,
            photoURL: user.photoURL || preData.photoURL,
            updatedAt: serverTimestamp(),
            isPreRegistered: false // Mark as fully registered
          });
          // Delete the temporary email-based document
          await deleteDoc(emailDocRef);
        } else {
          // Create new user profile from scratch
          const isDefaultAdmin = user.email === 'charliecastell.cc@gmail.com';
          await setDoc(doc(db, 'users', user.uid), {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName,
            photoURL: user.photoURL,
            role: isDefaultAdmin ? 'admin' : 'student',
            isActive: true,
            createdAt: serverTimestamp(),
          });
        }
      }
    } catch (error) {
      console.error('Error during login:', error);
    }
  };

  return (
    <div className="min-h-screen bg-indigo-600 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white p-8 rounded-2xl shadow-2xl max-w-md w-full text-center"
      >
        <div className="bg-indigo-100 w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6">
          <GraduationCap className="w-12 h-12 text-indigo-600" />
        </div>
        
        <h1 className="text-3xl font-bold text-slate-900 mb-2">GetGrad</h1>
        <p className="text-slate-500 mb-8">
          Sistema de Gestión de Trabajos de Graduación. Por favor, inicia sesión para continuar.
        </p>

        <button
          onClick={handleLogin}
          className="w-full flex items-center justify-center gap-3 bg-white border-2 border-slate-200 text-slate-700 font-semibold py-3 px-6 rounded-xl hover:bg-slate-50 hover:border-slate-300 transition-all active:scale-[0.98]"
        >
          <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5" />
          Continuar con Google
        </button>

        <div className="mt-8 pt-6 border-t border-slate-100">
          <div className="flex justify-center gap-4 text-xs text-slate-400">
            <span>Seguro</span>
            <span>•</span>
            <span>Profesional</span>
            <span>•</span>
            <span>Eficiente</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
