import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, where, onSnapshot, updateDoc, doc, addDoc, serverTimestamp, orderBy } from 'firebase/firestore';
import { FileText, Clock, CheckCircle2, XCircle, Search, User, ChevronRight, MessageSquare } from 'lucide-react';
import { Topic, UserProfile } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import DocumentSection from './DocumentSection';

export default function AdvisorDashboard({ user }: { user: UserProfile }) {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  useEffect(() => {
    // Advisors see topics assigned to them
    const q = query(
      collection(db, 'topics'),
      where('advisorId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setTopics(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Topic)));
    });

    return () => unsubscribe();
  }, [user.uid]);

  const handleStatusChange = async (topicId: string, newStatus: 'approved' | 'rejected', studentId: string, themeName: string) => {
    try {
      await updateDoc(doc(db, 'topics', topicId), {
        status: newStatus,
        updatedAt: serverTimestamp()
      });

      // Notify student
      await addDoc(collection(db, 'notifications'), {
        userId: studentId,
        message: `Tu tema "${themeName}" ha sido ${newStatus === 'approved' ? 'aprobado' : 'rechazado'}.`,
        type: 'approval',
        read: false,
        createdAt: serverTimestamp()
      });

      if (selectedTopic?.id === topicId) {
        setSelectedTopic({ ...selectedTopic, status: newStatus });
      }
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  const filteredTopics = topics.filter(t => {
    const matchesSearch = t.themeName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          t.studentName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterStatus === 'all' || t.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Panel de Asesoría</h2>
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1">
            <p className="text-slate-500 text-sm">Revisa y valida las propuestas de tus estudiantes asignados.</p>
            {user.dui && <span className="text-xs font-mono text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">DUI: {user.dui}</span>}
            {user.titles && <span className="text-xs font-medium text-slate-400">Títulos: {user.titles}</span>}
          </div>
        </div>
        
        <div className="flex gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por tema o estudiante..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none w-64"
            />
          </div>
          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
            className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
          >
            <option value="all">Todos los estados</option>
            <option value="pending">Pendientes</option>
            <option value="approved">Aprobados</option>
            <option value="rejected">Rechazados</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Estudiante</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Tema</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Tipo</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Estado</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Fecha</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTopics.map((topic) => (
                <tr 
                  key={topic.id} 
                  className="hover:bg-slate-50/50 transition-colors cursor-pointer group"
                  onClick={() => setSelectedTopic(topic)}
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-xs">
                        {topic.studentName.charAt(0)}
                      </div>
                      <span className="text-sm font-medium text-slate-900">{topic.studentName}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-sm text-slate-900 font-medium line-clamp-1">{topic.themeName}</p>
                    <p className="text-xs text-slate-500">{topic.faculty}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-1 rounded uppercase">
                      {topic.graduationType}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
                      topic.status === 'approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                      topic.status === 'rejected' ? 'bg-red-50 text-red-700 border-red-100' :
                      'bg-amber-50 text-amber-700 border-amber-100'
                    }`}>
                      {topic.status === 'approved' ? <CheckCircle2 className="w-3 h-3" /> :
                       topic.status === 'rejected' ? <XCircle className="w-3 h-3" /> :
                       <Clock className="w-3 h-3" />}
                      <span className="capitalize">{topic.status}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-500">
                    {topic.createdAt?.toDate() ? format(topic.createdAt.toDate(), 'dd/MM/yy') : '-'}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="p-2 text-slate-400 group-hover:text-indigo-600 transition-colors">
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredTopics.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center gap-2">
                      <Search className="w-8 h-8 opacity-20" />
                      <p>No se encontraron temas asignados</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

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
              className="relative bg-white rounded-2xl shadow-2xl w-full max-w-5xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-6 border-b border-slate-100 flex justify-between items-start bg-slate-50/50">
                <div className="flex gap-4">
                  <div className="w-12 h-12 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-200">
                    <User className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-slate-900">{selectedTopic.studentName}</h3>
                    <p className="text-sm text-slate-500">{selectedTopic.themeName}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {selectedTopic.status === 'pending' && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleStatusChange(selectedTopic.id, 'rejected', selectedTopic.studentId, selectedTopic.themeName)}
                        className="flex items-center gap-2 px-4 py-2 bg-white border border-red-200 text-red-600 rounded-lg font-medium hover:bg-red-50 transition-colors"
                      >
                        <XCircle className="w-4 h-4" />
                        Rechazar
                      </button>
                      <button
                        onClick={() => handleStatusChange(selectedTopic.id, 'approved', selectedTopic.studentId, selectedTopic.themeName)}
                        className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-100"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Aprobar Tema
                      </button>
                    </div>
                  )}
                  <button
                    onClick={() => setSelectedTopic(null)}
                    className="p-2 hover:bg-slate-200 rounded-full transition-colors ml-4"
                  >
                    <XCircle className="w-6 h-6 text-slate-400" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-8">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                  <div className="lg:col-span-2 space-y-10">
                    <div className="grid grid-cols-2 gap-6">
                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Facultad</p>
                        <p className="text-sm font-semibold text-slate-900">{selectedTopic.faculty}</p>
                      </div>
                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Empresa</p>
                        <p className="text-sm font-semibold text-slate-900">{selectedTopic.company || 'N/A'}</p>
                      </div>
                    </div>

                    <section>
                      <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                        <FileText className="w-4 h-4 text-indigo-500" />
                        Descripción del Proyecto
                      </h4>
                      <div className="prose prose-slate max-w-none text-slate-600 leading-relaxed">
                        {selectedTopic.description}
                      </div>
                    </section>

                    <section>
                      <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-indigo-500" />
                        Objetivo General
                      </h4>
                      <div className="prose prose-slate max-w-none text-slate-600 leading-relaxed">
                        {selectedTopic.objective}
                      </div>
                    </section>

                    <DocumentSection topicId={selectedTopic.id} user={user} />
                  </div>

                  <div className="space-y-8">
                    <div className="bg-slate-900 rounded-2xl p-6 text-white">
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Estado del Proceso</h4>
                      <div className="space-y-6">
                        <div className="flex gap-4">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${selectedTopic.createdAt ? 'bg-emerald-500' : 'bg-slate-700'}`}>
                            <CheckCircle2 className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-sm font-bold">Propuesta Enviada</p>
                            <p className="text-xs text-slate-400">
                              {selectedTopic.createdAt?.toDate() ? format(selectedTopic.createdAt.toDate(), 'dd MMM, yyyy') : 'Pendiente'}
                            </p>
                          </div>
                        </div>
                        <div className="flex gap-4">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${selectedTopic.status !== 'pending' ? 'bg-emerald-500' : 'bg-slate-700 animate-pulse'}`}>
                            <Clock className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-sm font-bold">Validación de Tema</p>
                            <p className="text-xs text-slate-400">
                              {selectedTopic.status === 'pending' ? 'En revisión' : 'Completado'}
                            </p>
                          </div>
                        </div>
                        <div className="flex gap-4">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${selectedTopic.status === 'approved' ? 'bg-emerald-500' : 'bg-slate-700'}`}>
                            <FileText className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-sm font-bold">Desarrollo de Trabajo</p>
                            <p className="text-xs text-slate-400">
                              {selectedTopic.status === 'approved' ? 'En curso' : 'Esperando aprobación'}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Feedback Rápido</h4>
                      <div className="space-y-3">
                        <button className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 rounded-lg transition-colors border border-slate-100">
                          <MessageSquare className="w-3 h-3" />
                          Solicitar más información
                        </button>
                        <button className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 rounded-lg transition-colors border border-slate-100">
                          <MessageSquare className="w-3 h-3" />
                          Sugerir cambio de título
                        </button>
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
