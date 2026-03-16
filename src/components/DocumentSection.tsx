import { useState, useEffect } from 'react';
import { db, storage } from '../firebase';
import { collection, query, onSnapshot, addDoc, serverTimestamp, orderBy } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { FileUp, File, Download, MessageSquare, Send, Clock, User } from 'lucide-react';
import { TopicDocument, UserProfile } from '../types';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';

interface DocumentSectionProps {
  topicId: string;
  user: UserProfile;
}

export default function DocumentSection({ topicId, user }: DocumentSectionProps) {
  const [documents, setDocuments] = useState<TopicDocument[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    const q = query(
      collection(db, 'topics', topicId, 'documents'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setDocuments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as TopicDocument)));
    });

    return () => unsubscribe();
  }, [topicId]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const storageRef = ref(storage, `topics/${topicId}/${Date.now()}_${file.name}`);
      const snapshot = await uploadBytes(storageRef, file);
      const url = await getDownloadURL(snapshot.ref);

      await addDoc(collection(db, 'topics', topicId, 'documents'), {
        topicId,
        name: file.name,
        url,
        type: file.type,
        uploadedBy: user.uid,
        uploadedByName: user.displayName || user.email,
        createdAt: serverTimestamp(),
        comment: ''
      });
    } catch (error) {
      console.error('Error uploading file:', error);
      alert('Error al subir el archivo. Asegúrate de que el almacenamiento esté configurado.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex justify-between items-center">
        <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
          <File className="w-4 h-4 text-indigo-500" />
          Documentos de Respaldo
        </h4>
        
        <label className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium cursor-pointer transition-all ${isUploading ? 'bg-slate-100 text-slate-400' : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100'}`}>
          <FileUp className={`w-4 h-4 ${isUploading ? 'animate-bounce' : ''}`} />
          {isUploading ? 'Subiendo...' : 'Subir Documento'}
          <input type="file" className="hidden" onChange={handleFileUpload} disabled={isUploading} />
        </label>
      </div>

      <div className="space-y-4">
        {documents.map((doc) => (
          <div key={doc.id} className="bg-white border border-slate-100 rounded-xl p-4 shadow-sm hover:border-indigo-100 transition-colors">
            <div className="flex justify-between items-start mb-3">
              <div className="flex items-center gap-3">
                <div className="bg-slate-50 p-2 rounded-lg">
                  <File className="w-5 h-5 text-slate-400" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">{doc.name}</p>
                  <p className="text-[10px] text-slate-400 flex items-center gap-1">
                    <User className="w-3 h-3" /> {doc.uploadedByName} • 
                    <Clock className="w-3 h-3 ml-1" /> {doc.createdAt?.toDate() ? formatDistanceToNow(doc.createdAt.toDate(), { addSuffix: true, locale: es }) : 'Recién subido'}
                  </p>
                </div>
              </div>
              <a
                href={doc.url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                title="Descargar"
              >
                <Download className="w-5 h-5" />
              </a>
            </div>

            {doc.comment ? (
              <div className="bg-indigo-50/50 p-3 rounded-lg border border-indigo-50 flex gap-3">
                <MessageSquare className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                <p className="text-xs text-slate-600 italic">"{doc.comment}"</p>
              </div>
            ) : (
              user.role === 'advisor' && (
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Agregar un comentario..."
                    className="flex-1 bg-slate-50 border border-slate-100 rounded-lg px-3 py-1.5 text-xs outline-none focus:ring-1 focus:ring-indigo-500"
                    onKeyDown={async (e) => {
                      if (e.key === 'Enter' && (e.target as HTMLInputElement).value) {
                        // In a real app, you'd update the specific doc
                        // For simplicity, we'll just show the UI part
                        console.log('Comment added:', (e.target as HTMLInputElement).value);
                      }
                    }}
                  />
                  <button className="p-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">
                    <Send className="w-3 h-3" />
                  </button>
                </div>
              )
            )}
          </div>
        ))}

        {documents.length === 0 && (
          <div className="py-10 text-center bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
            <p className="text-sm text-slate-400">No hay documentos cargados todavía.</p>
          </div>
        )}
      </div>
    </section>
  );
}
