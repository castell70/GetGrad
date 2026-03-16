import { Topic, UserProfile } from '../types';
import { doc, updateDoc, addDoc, serverTimestamp, onSnapshot, query, collection, orderBy, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { Users, FileText, Shield, CheckCircle2, Clock, AlertCircle, BarChart3, UserPlus, Trash2, Edit, Power, PowerOff, X, Save } from 'lucide-react';
import { useState, useEffect } from 'react';
import BulkUploadModal from './BulkUploadModal';
import { motion, AnimatePresence } from 'motion/react';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<'topics' | 'users' | 'stats'>('topics');
  const [topics, setTopics] = useState<Topic[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [advisors, setAdvisors] = useState<UserProfile[]>([]);
  const [bulkUploadType, setBulkUploadType] = useState<'student' | 'advisor' | 'coordinator' | null>(null);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    const unsubscribeTopics = onSnapshot(query(collection(db, 'topics'), orderBy('createdAt', 'desc')), (snapshot) => {
      setTopics(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Topic)));
    });

    const unsubscribeUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
      const allUsers = snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() } as UserProfile));
      setUsers(allUsers);
      setAdvisors(allUsers.filter(u => u.role === 'advisor'));
    });

    return () => {
      unsubscribeTopics();
      unsubscribeUsers();
    };
  }, []);

  const handleAssignAdvisor = async (topicId: string, advisorId: string, studentId: string, themeName: string) => {
    const advisor = advisors.find(a => a.uid === advisorId);
    if (!advisor) return;

    try {
      await updateDoc(doc(db, 'topics', topicId), {
        advisorId: advisor.uid,
        advisorName: advisor.displayName || advisor.email,
        updatedAt: serverTimestamp()
      });

      // Notify student
      await addDoc(collection(db, 'notifications'), {
        userId: studentId,
        message: `Se ha asignado a ${advisor.displayName} como tu asesor para "${themeName}".`,
        type: 'assignment',
        read: false,
        createdAt: serverTimestamp()
      });

      // Notify advisor
      await addDoc(collection(db, 'notifications'), {
        userId: advisorId,
        message: `Se te ha asignado un nuevo trabajo de graduación: "${themeName}".`,
        type: 'assignment',
        read: false,
        createdAt: serverTimestamp()
      });
    } catch (error) {
      console.error('Error assigning advisor:', error);
    }
  };

  const handleRoleChange = async (userId: string, newRole: any) => {
    try {
      await updateDoc(doc(db, 'users', userId), { role: newRole });
    } catch (error) {
      console.error('Error updating role:', error);
    }
  };

  const handleToggleActive = async (userId: string, currentStatus: boolean | undefined) => {
    try {
      await updateDoc(doc(db, 'users', userId), { isActive: currentStatus === false });
    } catch (error) {
      console.error('Error toggling status:', error);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!window.confirm('¿Estás seguro de que deseas eliminar este usuario? Esta acción no se puede deshacer.')) return;
    try {
      await deleteDoc(doc(db, 'users', userId));
    } catch (error) {
      console.error('Error deleting user:', error);
    }
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    try {
      const { uid, ...data } = editingUser;
      await updateDoc(doc(db, 'users', uid), data);
      setEditingUser(null);
    } catch (error) {
      console.error('Error updating user:', error);
    }
  };

  const stats = {
    total: topics.length,
    approved: topics.filter(t => t.status === 'approved').length,
    pending: topics.filter(t => t.status === 'pending').length,
    rejected: topics.filter(t => t.status === 'rejected').length,
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Panel de Administración</h2>
          <p className="text-slate-500">Control total sobre el sistema de graduación.</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setBulkUploadType('student')}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition-all shadow-sm"
          >
            <Users className="w-4 h-4 text-indigo-600" />
            Carga Estudiantes
          </button>
          <button
            onClick={() => setBulkUploadType('advisor')}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition-all shadow-sm"
          >
            <UserPlus className="w-4 h-4 text-indigo-600" />
            Carga Asesores
          </button>
          <button
            onClick={() => setBulkUploadType('coordinator')}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition-all shadow-sm"
          >
            <Shield className="w-4 h-4 text-indigo-600" />
            Carga Coordinadores
          </button>
          <div className="flex bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
            <button
              onClick={() => setActiveTab('topics')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'topics' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
            >
              <FileText className="w-4 h-4" />
              Trabajos
            </button>
            <button
              onClick={() => setActiveTab('users')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'users' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
            >
              <Users className="w-4 h-4" />
              Usuarios
            </button>
            <button
              onClick={() => setActiveTab('stats')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'stats' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
            >
              <BarChart3 className="w-4 h-4" />
              Estadísticas
            </button>
          </div>
        </div>
      </div>

      <BulkUploadModal
        isOpen={bulkUploadType !== null}
        onClose={() => setBulkUploadType(null)}
        type={bulkUploadType || 'student'}
      />

      <AnimatePresence>
        {editingUser && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                <h3 className="font-bold text-slate-900">Editar Usuario</h3>
                <button onClick={() => setEditingUser(null)} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>
              <form onSubmit={handleUpdateUser} className="p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Nombres</label>
                    <input
                      type="text"
                      value={editingUser.firstName || ''}
                      onChange={(e) => setEditingUser({ ...editingUser, firstName: e.target.value })}
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Apellidos</label>
                    <input
                      type="text"
                      value={editingUser.lastName || ''}
                      onChange={(e) => setEditingUser({ ...editingUser, lastName: e.target.value })}
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Teléfono</label>
                    <input
                      type="text"
                      value={editingUser.phone || ''}
                      onChange={(e) => setEditingUser({ ...editingUser, phone: e.target.value })}
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Facultad</label>
                    <input
                      type="text"
                      value={editingUser.faculty || ''}
                      onChange={(e) => setEditingUser({ ...editingUser, faculty: e.target.value })}
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    />
                  </div>
                  {editingUser.role === 'student' ? (
                    <>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Carnet</label>
                        <input
                          type="text"
                          value={editingUser.carnet || ''}
                          onChange={(e) => setEditingUser({ ...editingUser, carnet: e.target.value })}
                          className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Carrera</label>
                        <input
                          type="text"
                          value={editingUser.career || ''}
                          onChange={(e) => setEditingUser({ ...editingUser, career: e.target.value })}
                          className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">DUI</label>
                        <input
                          type="text"
                          value={editingUser.dui || ''}
                          onChange={(e) => setEditingUser({ ...editingUser, dui: e.target.value })}
                          className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Títulos</label>
                        <input
                          type="text"
                          value={editingUser.titles || ''}
                          onChange={(e) => setEditingUser({ ...editingUser, titles: e.target.value })}
                          className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                        />
                      </div>
                    </>
                  )}
                </div>
                <div className="flex justify-end gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setEditingUser(null)}
                    className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-100 rounded-lg transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="flex items-center gap-2 bg-indigo-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200"
                  >
                    <Save className="w-4 h-4" />
                    Guardar Cambios
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {activeTab === 'stats' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard title="Total Trabajos" value={stats.total} icon={<FileText className="text-indigo-600" />} color="bg-indigo-50" />
          <StatCard title="Aprobados" value={stats.approved} icon={<CheckCircle2 className="text-emerald-600" />} color="bg-emerald-50" />
          <StatCard title="Pendientes" value={stats.pending} icon={<Clock className="text-amber-600" />} color="bg-amber-50" />
          <StatCard title="Rechazados" value={stats.rejected} icon={<AlertCircle className="text-red-600" />} color="bg-red-50" />
        </div>
      )}

      {activeTab === 'topics' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Estudiante</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Tema</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Asesor</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Estado</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {topics.map((topic) => (
                  <tr key={topic.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <p className="text-sm font-medium text-slate-900">{topic.studentName}</p>
                      <p className="text-xs text-slate-500">{topic.faculty}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm text-slate-900 font-medium line-clamp-1">{topic.themeName}</p>
                      <span className="text-[10px] font-bold text-indigo-600 uppercase">{topic.graduationType}</span>
                    </td>
                    <td className="px-6 py-4">
                      <select
                        value={topic.advisorId || ''}
                        onChange={(e) => handleAssignAdvisor(topic.id, e.target.value, topic.studentId, topic.themeName)}
                        className="text-xs bg-slate-50 border border-slate-200 rounded px-2 py-1 outline-none focus:ring-1 focus:ring-indigo-500"
                      >
                        <option value="">Sin asignar</option>
                        {advisors.map(a => (
                          <option key={a.uid} value={a.uid}>{a.displayName || a.email}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase border ${
                        topic.status === 'approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                        topic.status === 'rejected' ? 'bg-red-50 text-red-700 border-red-100' :
                        'bg-amber-50 text-amber-700 border-amber-100'
                      }`}>
                        {topic.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <button className="text-xs font-medium text-indigo-600 hover:underline">Detalles</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {users.map((u) => (
            <div key={u.uid} className={`bg-white p-6 rounded-2xl border border-slate-200 flex flex-col gap-4 shadow-sm transition-opacity ${u.isActive === false ? 'opacity-60' : ''}`}>
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center overflow-hidden border border-slate-200">
                  {u.photoURL ? <img src={u.photoURL} alt="" className="w-full h-full object-cover" /> : <Shield className="w-6 h-6 text-slate-300" />}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-bold text-slate-900 truncate">{u.displayName || 'Sin nombre'}</h4>
                  <p className="text-xs text-slate-500 truncate mb-1">{u.email}</p>
                  {(u.carnet || u.dui) && (
                    <p className="text-[10px] text-slate-400 font-mono mb-2">
                      {u.role === 'student' ? `Carnet: ${u.carnet}` : `DUI: ${u.dui}`}
                    </p>
                  )}
                  <div className="flex items-center gap-2">
                    <select
                      value={u.role}
                      onChange={(e) => handleRoleChange(u.uid, e.target.value)}
                      className="text-[10px] font-bold uppercase bg-indigo-50 text-indigo-700 border-none rounded px-2 py-1 outline-none"
                    >
                      <option value="student">Estudiante</option>
                      <option value="coordinator">Coordinador</option>
                      <option value="advisor">Asesor</option>
                      <option value="admin">Admin</option>
                    </select>
                    {u.isActive === false && (
                      <span className="text-[10px] font-bold uppercase text-red-600 bg-red-50 px-2 py-1 rounded">Inactivo</span>
                    )}
                  </div>
                </div>
              </div>
              
              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  onClick={() => setEditingUser(u)}
                  className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                  title="Editar datos"
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleToggleActive(u.uid, u.isActive)}
                  className={`p-2 rounded-lg transition-all ${u.isActive === false ? 'text-emerald-600 hover:bg-emerald-50' : 'text-amber-600 hover:bg-amber-50'}`}
                  title={u.isActive === false ? 'Activar' : 'Inactivar'}
                >
                  {u.isActive === false ? <Power className="w-4 h-4" /> : <PowerOff className="w-4 h-4" />}
                </button>
                <button
                  onClick={() => handleDeleteUser(u.uid)}
                  className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                  title="Eliminar usuario"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StatCard({ title, value, icon, color }: { title: string, value: number, icon: React.ReactNode, color: string }) {
  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
      <div className="flex justify-between items-start mb-4">
        <div className={`p-3 rounded-xl ${color}`}>
          {icon}
        </div>
      </div>
      <p className="text-sm font-medium text-slate-500">{title}</p>
      <p className="text-3xl font-bold text-slate-900 mt-1">{value}</p>
    </div>
  );
}
