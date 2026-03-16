import { useState } from 'react';
import { db } from '../firebase';
import { serverTimestamp, setDoc, doc } from 'firebase/firestore';
import { X, Upload, AlertCircle, CheckCircle2, Loader2, UserPlus, Users } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface BulkUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'student' | 'advisor' | 'coordinator';
}

export default function BulkUploadModal({ isOpen, onClose, type }: BulkUploadModalProps) {
  const [data, setData] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [results, setResults] = useState<{ success: number; errors: string[] } | null>(null);

  const handleUpload = async () => {
    if (!data.trim()) return;
    setIsProcessing(true);
    setResults(null);

    const lines = data.trim().split('\n');
    let successCount = 0;
    const errors: string[] = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      // Simple comma or tab separation
      const fields = line.split(/[,|]/).map(f => f.trim());

      try {
        if (type === 'student') {
          // Expected: correo, carnet, nombres, apellidos, teléfono, facultad, carrera
          if (fields.length < 7) {
            errors.push(`Línea ${i + 1}: Faltan campos (esperado 7, obtenido ${fields.length})`);
            continue;
          }
          const [email, carnet, firstName, lastName, phone, faculty, career] = fields;
          
          // Use email as doc ID for pre-registration
          const userRef = doc(db, 'users', email.toLowerCase());
          await setDoc(userRef, {
            email: email.toLowerCase(),
            carnet,
            firstName,
            lastName,
            displayName: `${firstName} ${lastName}`,
            phone,
            faculty,
            career,
            role: 'student',
            isActive: true,
            createdAt: serverTimestamp(),
            isPreRegistered: true
          });
        } else if (type === 'advisor') {
          // Expected: correo, DUI, nombres, apellidos, teléfono, facultad, títulos, carrera
          if (fields.length < 8) {
            errors.push(`Línea ${i + 1}: Faltan campos (esperado 8, obtenido ${fields.length})`);
            continue;
          }
          const [email, dui, firstName, lastName, phone, faculty, titles, career] = fields;
          
          const userRef = doc(db, 'users', email.toLowerCase());
          await setDoc(userRef, {
            email: email.toLowerCase(),
            dui,
            firstName,
            lastName,
            displayName: `${firstName} ${lastName}`,
            phone,
            faculty,
            titles,
            career,
            role: 'advisor',
            isActive: true,
            createdAt: serverTimestamp(),
            isPreRegistered: true
          });
        } else if (type === 'coordinator') {
          // Expected: correo, nombres, apellidos, teléfono, facultad
          if (fields.length < 5) {
            errors.push(`Línea ${i + 1}: Faltan campos (esperado 5, obtenido ${fields.length})`);
            continue;
          }
          const [email, firstName, lastName, phone, faculty] = fields;
          
          const userRef = doc(db, 'users', email.toLowerCase());
          await setDoc(userRef, {
            email: email.toLowerCase(),
            firstName,
            lastName,
            displayName: `${firstName} ${lastName}`,
            phone,
            faculty,
            role: 'coordinator',
            isActive: true,
            createdAt: serverTimestamp(),
            isPreRegistered: true
          });
        }
        successCount++;
      } catch (error: any) {
        errors.push(`Línea ${i + 1}: ${error.message}`);
      }
    }

    setResults({ success: successCount, errors });
    setIsProcessing(false);
    if (successCount > 0 && errors.length === 0) {
      setTimeout(() => {
        onClose();
        setResults(null);
        setData('');
      }, 2000);
    }
  };

  const placeholder = type === 'student' 
    ? "correo, carnet, nombres, apellidos, teléfono, facultad, carrera\nEj: juan@mail.com, 2023001, Juan, Perez, 7777-8888, Ingeniería, Sistemas"
    : type === 'advisor'
    ? "correo, DUI, nombres, apellidos, teléfono, facultad, títulos, carrera\nEj: ana@mail.com, 01234567-8, Ana, Lopez, 6666-5555, Ciencias, Doctora, Biología"
    : "correo, nombres, apellidos, teléfono, facultad\nEj: carlos@mail.com, Carlos, Gomez, 7777-1111, Ingeniería";

  const title = type === 'student' ? 'Estudiantes' : type === 'advisor' ? 'Asesores' : 'Coordinadores';

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden"
          >
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="bg-indigo-100 p-2 rounded-lg">
                  {type === 'student' ? <Users className="w-5 h-5 text-indigo-600" /> : <UserPlus className="w-5 h-5 text-indigo-600" />}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-900">
                    Carga Masiva de {title}
                  </h3>
                  <p className="text-xs text-slate-500">Pega los datos separados por comas o barras (|)</p>
                </div>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Datos (un registro por línea)</label>
                <textarea
                  value={data}
                  onChange={(e) => setData(e.target.value)}
                  placeholder={placeholder}
                  className="w-full h-64 bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm font-mono focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-none"
                />
              </div>

              {results && (
                <div className={`p-4 rounded-xl border ${results.errors.length > 0 ? 'bg-amber-50 border-amber-200' : 'bg-emerald-50 border-emerald-200'}`}>
                  <div className="flex items-center gap-2 mb-2">
                    {results.errors.length > 0 ? <AlertCircle className="w-4 h-4 text-amber-600" /> : <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                    <span className={`text-sm font-bold ${results.errors.length > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                      Procesado: {results.success} exitosos, {results.errors.length} errores
                    </span>
                  </div>
                  {results.errors.length > 0 && (
                    <ul className="text-xs text-amber-600 list-disc pl-5 space-y-1 max-h-32 overflow-y-auto">
                      {results.errors.map((err, idx) => <li key={idx}>{err}</li>)}
                    </ul>
                  )}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  onClick={onClose}
                  className="flex-1 px-4 py-2 border border-slate-200 text-slate-600 rounded-lg font-medium hover:bg-slate-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleUpload}
                  disabled={isProcessing || !data.trim()}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-100 disabled:opacity-50"
                >
                  {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  Iniciar Carga
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
