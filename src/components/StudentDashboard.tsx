import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, orderBy } from 'firebase/firestore';
import { Plus, FileText, Clock, CheckCircle2, XCircle, Building2, School, Target, Info } from 'lucide-react';
import { Topic, UserProfile } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import DocumentSection from './DocumentSection';

export default function StudentDashboard({ user }: { user: UserProfile }) {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);

  const [formData, setFormData] = useState({
    faculty: '',
    company: '',
    themeName: '',
    description: '',
    objective: '',
    graduationType: 'Investigación' as any
  });

  useEffect(() => {
    const q = query(
      collection(db, 'topics'),
      where('studentId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setTopics(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Topic)));
    });

    return () => unsubscribe();
  }, [user.uid]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'topics'), {
        ...formData,
        studentId: user.uid,
        studentName: user.displayName || user.email,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      
      // Notify admins
      await addDoc(collection(db, 'notifications'), {
        userId: 'admin', // In a real app, you'd notify all admins or a specific one
        message: `Nuevo tema enviado por ${user.displayName}: ${formData.themeName}`,
        type: 'submission',
        read: false,
        createdAt: serverTimestamp()
      });

      setIsFormOpen(false);
      setFormData({
        faculty: '',
        company: '',
        themeName: '',
        description: '',
        objective: '',
        graduationType: 'Investigación'
      });
    } catch (error) {
      console.error('Error submitting topic:', error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'text-emerald-600 bg-emerald-50 border-emerald-100';
      case 'rejected': return 'text-red-600 bg-red-50 border-red-100';
      default: return 'text-amber-600 bg-amber-50 border-amber-100';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved': return <CheckCircle2 className="w-4 h-4" />;
      case 'rejected': return <XCircle className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Mis Temas de Graduación</h2>
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1">
            <p className="text-slate-500 text-sm">Gestiona y realiza el seguimiento de tus propuestas.</p>
            {user.carnet && <span className="text-xs font-mono text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">Carnet: {user.carnet}</span>}
            {user.career && <span className="text-xs font-medium text-slate-400">Carrera: {user.career}</span>}
          </div>
        </div>
        <button
          onClick={() => setIsFormOpen(true)}
          className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200"
        >
          <Plus className="w-5 h-5" />
          Nueva Propuesta
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {topics.map((topic) => (
          <motion.div
            layoutId={topic.id}
            key={topic.id}
            onClick={() => setSelectedTopic(topic)}
            className="bg-white rounded-xl border border-slate-200 p-6 hover:shadow-md transition-shadow cursor-pointer relative overflow-hidden group"
          >
            <div className={`absolute top-0 right-0 px-3 py-1 rounded-bl-lg text-[10px] font-bold uppercase tracking-wider border-l border-b ${getStatusColor(topic.status)}`}>
              <div className="flex items-center gap-1">
                {getStatusIcon(topic.status)}
                {topic.status}
              </div>
            </div>

            <div className="mb-4">
              <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">{topic.graduationType}</span>
              <h3 className="text-lg font-bold text-slate-900 mt-1 line-clamp-2">{topic.themeName}</h3>
            </div>

            <div className="space-y-3 mb-6">
              <div className="flex items-center gap-2 text-sm text-slate-600">
                <School className="w-4 h-4 text-slate-400" />
                <span className="truncate">{topic.faculty}</span>
              </div>
              {topic.company && (
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <Building2 className="w-4 h-4 text-slate-400" />
                  <span className="truncate">{topic.company}</span>
                </div>
              )}
              <div className="flex items-center gap-2 text-sm text-slate-400">
                <Clock className="w-4 h-4" />
                <span>{topic.createdAt?.toDate() ? format(topic.createdAt.toDate(), 'dd MMM yyyy, HH:mm', { locale: es }) : 'Pendiente'}</span>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center">
                  <FileText className="w-3 h-3 text-slate-400" />
                </div>
                <span className="text-xs text-slate-500">Ver detalles</span>
              </div>
              {topic.advisorName && (
                <span className="text-xs font-medium text-indigo-600 bg-indigo-50 px-2 py-1 rounded">
                  Asesor: {topic.advisorName}
                </span>
              )}
            </div>
          </motion.div>
        ))}

        {topics.length === 0 && (
          <div className="col-span-full py-20 text-center bg-white rounded-2xl border-2 border-dashed border-slate-200">
            <div className="bg-slate-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <FileText className="w-8 h-8 text-slate-300" />
            </div>
            <h3 className="text-lg font-medium text-slate-900">No tienes propuestas</h3>
            <p className="text-slate-500 max-w-xs mx-auto mt-1">
              Comienza creando tu primera propuesta de trabajo de graduación.
            </p>
          </div>
        )}
      </div>

      {/* Form Modal */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsFormOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 bg-slate-50/50">
                <h3 className="text-xl font-bold text-slate-900">Nueva Propuesta de Graduación</h3>
                <p className="text-sm text-slate-500">Completa todos los campos para enviar tu tema a revisión.</p>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Tipo de Trabajo</label>
                    <select
                      required
                      value={formData.graduationType}
                      onChange={e => setFormData({ ...formData, graduationType: e.target.value as any })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    >
                      <option value="Investigación">Investigación</option>
                      <option value="Pasantía">Pasantía</option>
                      <option value="Proyecto">Proyecto</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Facultad</label>
                    <input
                      required
                      type="text"
                      value={formData.faculty}
                      onChange={e => setFormData({ ...formData, faculty: e.target.value })}
                      placeholder="Ej. Ingeniería"
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Nombre de la Empresa (Opcional)</label>
                  <input
                    type="text"
                    value={formData.company}
                    onChange={e => setFormData({ ...formData, company: e.target.value })}
                    placeholder="Nombre de la empresa o institución"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Nombre del Tema</label>
                  <input
                    required
                    type="text"
                    value={formData.themeName}
                    onChange={e => setFormData({ ...formData, themeName: e.target.value })}
                    placeholder="Título descriptivo de tu trabajo"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Descripción del Tema</label>
                  <textarea
                    required
                    rows={3}
                    value={formData.description}
                    onChange={e => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Explica brevemente de qué trata el trabajo..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Objetivo General</label>
                  <textarea
                    required
                    rows={2}
                    value={formData.objective}
                    onChange={e => setFormData({ ...formData, objective: e.target.value })}
                    placeholder="¿Qué buscas lograr con este trabajo?"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-none"
                  />
                </div>

                <div className="pt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="flex-1 px-4 py-2 border border-slate-200 text-slate-600 rounded-lg font-medium hover:bg-slate-50 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-100"
                  >
                    Enviar Propuesta
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Detail Modal */}
      <AnimatePresence>
        {selectedTopic && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedTopic(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
            />
            <motion.div
              layoutId={selectedTopic.id}
              className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-6 border-b border-slate-100 flex justify-between items-start bg-slate-50/50">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 text-[10px] font-bold rounded uppercase tracking-wider">
                      {selectedTopic.graduationType}
                    </span>
                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded uppercase tracking-wider border ${getStatusColor(selectedTopic.status)}`}>
                      {selectedTopic.status}
                    </span>
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900">{selectedTopic.themeName}</h3>
                </div>
                <button
                  onClick={() => setSelectedTopic(null)}
                  className="p-2 hover:bg-slate-200 rounded-full transition-colors"
                >
                  <XCircle className="w-6 h-6 text-slate-400" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  <div className="lg:col-span-2 space-y-8">
                    <section>
                      <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900 uppercase tracking-wider mb-3">
                        <Info className="w-4 h-4 text-indigo-500" />
                        Descripción
                      </h4>
                      <p className="text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-100">
                        {selectedTopic.description}
                      </p>
                    </section>

                    <section>
                      <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900 uppercase tracking-wider mb-3">
                        <Target className="w-4 h-4 text-indigo-500" />
                        Objetivo General
                      </h4>
                      <p className="text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-100">
                        {selectedTopic.objective}
                      </p>
                    </section>

                    <DocumentSection topicId={selectedTopic.id} user={user} />
                  </div>

                  <div className="space-y-6">
                    <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100">
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Detalles del Proyecto</h4>
                      <div className="space-y-4">
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase">Facultad</p>
                          <p className="text-sm font-medium text-slate-900">{selectedTopic.faculty}</p>
                        </div>
                        {selectedTopic.company && (
                          <div>
                            <p className="text-[10px] font-bold text-slate-400 uppercase">Empresa</p>
                            <p className="text-sm font-medium text-slate-900">{selectedTopic.company}</p>
                          </div>
                        )}
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase">Fecha de Ingreso</p>
                          <p className="text-sm font-medium text-slate-900">
                            {selectedTopic.createdAt?.toDate() ? format(selectedTopic.createdAt.toDate(), "PPPP 'a las' p", { locale: es }) : 'Pendiente'}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase">Asesor Asignado</p>
                          <p className="text-sm font-medium text-indigo-600">
                            {selectedTopic.advisorName || 'Sin asignar'}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-indigo-600 rounded-2xl p-6 text-white shadow-lg shadow-indigo-100">
                      <h4 className="text-xs font-bold text-indigo-200 uppercase tracking-widest mb-2">Progreso</h4>
                      <div className="flex items-end gap-2 mb-1">
                        <span className="text-3xl font-bold">
                          {selectedTopic.status === 'approved' ? '100%' : selectedTopic.status === 'rejected' ? '0%' : '25%'}
                        </span>
                        <span className="text-indigo-200 text-xs mb-1">completado</span>
                      </div>
                      <div className="w-full bg-indigo-500/50 h-2 rounded-full overflow-hidden">
                        <div 
                          className="bg-white h-full transition-all duration-1000" 
                          style={{ width: selectedTopic.status === 'approved' ? '100%' : selectedTopic.status === 'rejected' ? '0%' : '25%' }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
