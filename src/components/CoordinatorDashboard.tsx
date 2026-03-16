import { Topic, UserProfile } from '../types';
import { doc, updateDoc, addDoc, serverTimestamp, onSnapshot, query, collection, orderBy, where } from 'firebase/firestore';
import { db } from '../firebase';
import { Users, FileText, CheckCircle2, Clock, AlertCircle, BarChart3 } from 'lucide-react';
import { useState, useEffect } from 'react';

interface CoordinatorDashboardProps {
  userProfile: UserProfile;
}

export default function CoordinatorDashboard({ userProfile }: CoordinatorDashboardProps) {
  const [activeTab, setActiveTab] = useState<'topics' | 'advisors' | 'stats'>('topics');
  const [topics, setTopics] = useState<Topic[]>([]);
  const [facultyAdvisors, setFacultyAdvisors] = useState<UserProfile[]>([]);

  useEffect(() => {
    if (!userProfile.faculty) return;

    const unsubscribeTopics = onSnapshot(
      query(
        collection(db, 'topics'), 
        where('faculty', '==', userProfile.faculty),
        orderBy('createdAt', 'desc')
      ), 
      (snapshot) => {
        setTopics(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Topic)));
      }
    );

    const unsubscribeAdvisors = onSnapshot(
      query(
        collection(db, 'users'), 
        where('role', '==', 'advisor'),
        where('faculty', '==', userProfile.faculty)
      ), 
      (snapshot) => {
        setFacultyAdvisors(snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() } as UserProfile)));
      }
    );

    return () => {
      unsubscribeTopics();
      unsubscribeAdvisors();
    };
  }, [userProfile.faculty]);

  const handleAssignAdvisor = async (topicId: string, advisorId: string, studentId: string, themeName: string) => {
    const advisor = facultyAdvisors.find(a => a.uid === advisorId);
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
          <h2 className="text-2xl font-bold text-slate-900">Panel de Coordinación - {userProfile.faculty}</h2>
          <p className="text-slate-500">Gestiona los trabajos y asesores de tu facultad.</p>
        </div>

        <div className="flex bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
          <button
            onClick={() => setActiveTab('topics')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'topics' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            <FileText className="w-4 h-4" />
            Trabajos
          </button>
          <button
            onClick={() => setActiveTab('advisors')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'advisors' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            <Users className="w-4 h-4" />
            Asesores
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
                        {facultyAdvisors.map(a => (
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

      {activeTab === 'advisors' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {facultyAdvisors.map((u) => (
            <div key={u.uid} className={`bg-white p-6 rounded-2xl border border-slate-200 flex flex-col gap-4 shadow-sm transition-opacity ${u.isActive === false ? 'opacity-60' : ''}`}>
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center overflow-hidden border border-slate-200">
                  {u.photoURL ? <img src={u.photoURL} alt="" className="w-full h-full object-cover" /> : <Users className="w-6 h-6 text-slate-300" />}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-bold text-slate-900 truncate">{u.displayName || 'Sin nombre'}</h4>
                  <p className="text-xs text-slate-500 truncate mb-1">{u.email}</p>
                  {u.dui && (
                    <p className="text-[10px] text-slate-400 font-mono mb-2">
                      DUI: {u.dui}
                    </p>
                  )}
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase bg-indigo-50 text-indigo-700 border-none rounded px-2 py-1">
                      Asesor
                    </span>
                    {u.isActive === false && (
                      <span className="text-[10px] font-bold uppercase text-red-600 bg-red-50 px-2 py-1 rounded">Inactivo</span>
                    )}
                  </div>
                </div>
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
