import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  CheckCircle2,
  FileText,
  FileUp,
  Megaphone,
  Send,
  Video,
  XCircle,
  Trash2,
  ExternalLink,
} from 'lucide-react';
import { contentService } from '../../services/contentService';
import pushNotificationService from '../../services/pushNotificationService';
import LoadingSkeleton from '../../components/feedback/LoadingSkeleton';
import StatusBadge from '../../components/feedback/StatusBadge';
import { formatLKR } from '../../utils/formatters';
import { LMS_GRADE_OPTIONS } from '../../utils/subjects';

export default function TeacherContentPage() {
  const [loading, setLoading] = useState(true);
  const [receipts, setReceipts] = useState([]);
  const [papers, setPapers] = useState([]);
  const [notes, setNotes] = useState([]);
  const [videos, setVideos] = useState([]);
  const [classes, setClasses] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [annForm, setAnnForm] = useState({
    target: 'all', // 'all' or classId
    title: '',
    content: '',
  });
  const [sendingAnn, setSendingAnn] = useState(false);

  const [paperForm, setPaperForm] = useState({
    title: '',
    grade: 'Grade 10',
    type: 'Past Paper',
    topic: '',
    year: '2026',
    classId: '',
  });
  const [paperFile, setPaperFile] = useState(null);

  const [noteForm, setNoteForm] = useState({
    title: '',
    grade: 'Grade 10',
    topic: '',
    classId: '',
  });
  const [noteFile, setNoteFile] = useState(null);

  const [videoForm, setVideoForm] = useState({
    title: '',
    videoUrl: '',
    grade: 'Grade 10',
    topic: 'Science Theory',
    duration: '25 mins',
    classId: '',
  });

  const load = async () => {
    try {
      const [rec, pap, not, vid, cls, ann] = await Promise.all([
        contentService.listAllReceipts(),
        contentService.listPapers(),
        contentService.listNotes(),
        contentService.listVideos(),
        contentService.getMyClasses(),
        contentService.getAnnouncements(),
      ]);
      setReceipts(rec || []);
      setPapers(pap || []);
      setNotes(not || []);
      setVideos(vid || []);
      setClasses(cls || []);
      setAnnouncements(ann || []);
    } finally {
      setLoading(false);
    }
  };

  const publishAnnouncement = async (e) => {
    e.preventDefault();
    setSendingAnn(true);
    try {
      if (annForm.target === 'all') {
        await pushNotificationService.broadcastNotification({
          title: annForm.title.trim(),
          message: annForm.content.trim(),
          type: 'announcement',
          grade: 'all',
          url: '/lms/notifications',
        });
        toast.success('Broadcast sent to all students & subscribed phones!');
      } else {
        const res = await contentService.createAnnouncement({
          classId: annForm.target,
          title: annForm.title.trim(),
          content: annForm.content.trim(),
        });
        toast.success(
          `Announcement posted (${res.notifiedStudents || 0} notified, ${res.pushSent || 0} phone push sent)`,
        );
      }
      setAnnForm({ ...annForm, title: '', content: '' });
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to publish announcement');
    } finally {
      setSendingAnn(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const uploadPaper = async (e) => {
    e.preventDefault();
    if (!paperFile) {
      toast.error('Attach a PDF file');
      return;
    }
    try {
      const fd = new FormData();
      fd.append('file', paperFile);
      Object.entries(paperForm).forEach(([k, v]) => {
        if (v) fd.append(k, v);
      });
      await contentService.uploadPaper(fd);
      toast.success('Paper uploaded');
      setPaperFile(null);
      setPaperForm({ ...paperForm, title: '', topic: '' });
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Upload failed');
    }
  };

  const uploadNote = async (e) => {
    e.preventDefault();
    if (!noteFile) {
      toast.error('Attach a study note PDF file');
      return;
    }
    try {
      const fd = new FormData();
      fd.append('file', noteFile);
      Object.entries(noteForm).forEach(([k, v]) => {
        if (v) fd.append(k, v);
      });
      await contentService.uploadNote(fd);
      toast.success('Study note published');
      setNoteFile(null);
      setNoteForm({ ...noteForm, title: '', topic: '' });
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Note upload failed');
    }
  };

  const handleDeleteNote = async (id) => {
    if (!window.confirm('Delete this study note?')) return;
    try {
      await contentService.deleteNote(id);
      toast.success('Note deleted');
      load();
    } catch {
      toast.error('Failed to delete note');
    }
  };

  const addVideo = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...videoForm };
      if (!payload.classId) delete payload.classId;
      await contentService.createVideo(payload);
      toast.success('Video lesson published');
      setVideoForm({
        title: '',
        videoUrl: '',
        grade: 'Grade 10',
        topic: 'Science Theory',
        duration: '25 mins',
        classId: '',
      });
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not save video');
    }
  };

  const handleDeleteVideo = async (id) => {
    if (!window.confirm('Delete this video lesson?')) return;
    try {
      await contentService.deleteVideo(id);
      toast.success('Video removed');
      load();
    } catch {
      toast.error('Failed to delete video');
    }
  };

  const reviewReceipt = async (id, approve) => {
    try {
      if (approve) {
        await contentService.approveReceipt(id, 'Approved via Teacher LMS');
        toast.success('Receipt approved & student unlocked');
      } else {
        await contentService.rejectReceipt(id, 'Slip unclear — re-upload');
        toast.success('Receipt rejected');
      }
      load();
    } catch {
      toast.error('Could not update receipt');
    }
  };

  if (loading) return <LoadingSkeleton rows={3} />;

  return (
    <div className="space-y-4 p-4">
      <div>
        <h2 className="text-lg font-extrabold text-slate-900">
          Announcements, Content &amp; Fees
        </h2>
        <p className="text-xs text-slate-500">
          Post mobile push announcements, upload papers/notes/videos &amp; verify slips
        </p>
      </div>

      {/* Post Announcement + Instant Mobile Push Alert */}
      <form
        onSubmit={publishAnnouncement}
        className="rounded-3xl border border-indigo-200 bg-gradient-to-br from-indigo-50/80 to-white p-4 shadow-xs space-y-2.5"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Megaphone className="h-4 w-4 text-indigo-600" />
            <span>Post Announcement (Mobile Push)</span>
          </div>
          <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
            Lock-Screen Alert
          </span>
        </div>

        <select
          value={annForm.target}
          onChange={(e) => setAnnForm({ ...annForm, target: e.target.value })}
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
        >
          <option value="all">All Classes &amp; Grades (Broadcast to All Students)</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.grade})
            </option>
          ))}
        </select>

        <input
          required
          placeholder="Announcement title (e.g. Tomorrow Science Class Time Change)"
          value={annForm.title}
          onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })}
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
        />

        <textarea
          required
          rows={2}
          placeholder="Message shown on student's phone lock screen & LMS..."
          value={annForm.content}
          onChange={(e) => setAnnForm({ ...annForm, content: e.target.value })}
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
        />

        <button
          type="submit"
          disabled={sendingAnn}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60"
        >
          <Send className="h-3.5 w-3.5" />
          <span>{sendingAnn ? 'Sending Alerts...' : 'Publish Announcement & Notify Phones'}</span>
        </button>

        {announcements.length > 0 && (
          <div className="pt-2 border-t border-indigo-100 space-y-1.5">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Recent Class Announcements ({announcements.length})
            </p>
            {announcements.slice(0, 3).map((a) => (
              <div key={a.id} className="rounded-xl bg-white p-2.5 text-xs border border-slate-100">
                <p className="font-bold text-slate-900">
                  {a.grade ? `[${a.grade}] ` : ''}
                  {a.title}
                </p>
                <p className="text-[11px] text-slate-600">{a.content}</p>
              </div>
            ))}
          </div>
        )}
      </form>

      {/* Receipt Approval Queue */}
      <div className="rounded-3xl border border-slate-100 bg-white p-4 shadow-xs space-y-2.5">
        <h3 className="text-sm font-bold text-slate-900">
          Student Fee Receipts ({receipts.length})
        </h3>
        {receipts.map((r) => (
          <div key={r.id} className="rounded-2xl bg-slate-50 p-3 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-bold text-slate-900">
                  {r.studentName} • {formatLKR(r.amount)}
                </p>
                <p className="text-[11px] text-slate-500">
                  {r.studentGrade ? `${r.studentGrade} • ` : ''}
                  {r.month} {r.year}
                </p>
              </div>
              <StatusBadge
                label={r.approvalStatus}
                tone={
                  r.approvalStatus === 'approved'
                    ? 'green'
                    : r.approvalStatus === 'rejected'
                      ? 'red'
                      : 'amber'
                }
              />
            </div>
            {r.approvalStatus === 'pending' && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => reviewReceipt(r.id, true)}
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-600 py-1.5 font-bold text-white"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => reviewReceipt(r.id, false)}
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-rose-600 py-1.5 font-bold text-white"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Reject
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Upload Watermarked PDF Paper */}
      <form
        onSubmit={uploadPaper}
        className="rounded-3xl border border-slate-100 bg-white p-4 shadow-xs space-y-2.5"
      >
        <h3 className="text-sm font-bold text-slate-900">Upload Past Paper PDF</h3>
        <input
          required
          placeholder="Paper title (e.g. 2026 O/L Science Model Paper)"
          value={paperForm.title}
          onChange={(e) => setPaperForm({ ...paperForm, title: e.target.value })}
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
        />
        <div className="grid grid-cols-3 gap-2">
          <select
            value={paperForm.grade}
            onChange={(e) => setPaperForm({ ...paperForm, grade: e.target.value })}
            className="rounded-xl border border-slate-200 px-2 py-2 text-xs font-semibold text-slate-700"
          >
            {LMS_GRADE_OPTIONS.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
          <input
            placeholder="Topic (e.g. Mechanics)"
            value={paperForm.topic}
            onChange={(e) => setPaperForm({ ...paperForm, topic: e.target.value })}
            className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs"
          />
          <input
            placeholder="Year (e.g. 2026)"
            value={paperForm.year}
            onChange={(e) => setPaperForm({ ...paperForm, year: e.target.value })}
            className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs"
          />
        </div>
        {classes.length > 0 && (
          <select
            value={paperForm.classId}
            onChange={(e) => {
              const cls = classes.find((c) => c.id === e.target.value);
              setPaperForm({
                ...paperForm,
                classId: e.target.value,
                grade: cls?.grade || paperForm.grade,
              });
            }}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <option value="">Auto-match Class by Grade / Subject</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        )}
        <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-3.5 py-2.5 text-xs">
          <span className="flex items-center gap-2 font-semibold text-slate-700">
            <FileUp className="h-4 w-4 text-blue-600" />
            {paperFile ? paperFile.name : 'Choose Paper PDF'}
          </span>
          <input
            type="file"
            accept=".pdf"
            className="hidden"
            onChange={(e) => setPaperFile(e.target.files?.[0] || null)}
          />
        </label>
        <button
          type="submit"
          className="w-full rounded-2xl bg-blue-600 py-2.5 text-xs font-bold text-white"
        >
          Upload Paper ({papers.length} total)
        </button>
      </form>

      {/* Upload Watermarked Study Note PDF */}
      <form
        onSubmit={uploadNote}
        className="rounded-3xl border border-slate-100 bg-white p-4 shadow-xs space-y-2.5"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <FileText className="h-4 w-4 text-emerald-600" />
            <span>Upload Study Note PDF</span>
          </div>
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
            {notes.length} Notes
          </span>
        </div>
        <input
          required
          placeholder="Note title (e.g. Organic Reactions Summary)"
          value={noteForm.title}
          onChange={(e) => setNoteForm({ ...noteForm, title: e.target.value })}
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
        />
        <div className="grid grid-cols-2 gap-2">
          <select
            value={noteForm.grade}
            onChange={(e) => setNoteForm({ ...noteForm, grade: e.target.value })}
            className="rounded-xl border border-slate-200 px-2 py-2 text-xs font-semibold text-slate-700"
          >
            {LMS_GRADE_OPTIONS.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
          <input
            placeholder="Topic (e.g. Chemical Bonding)"
            value={noteForm.topic}
            onChange={(e) => setNoteForm({ ...noteForm, topic: e.target.value })}
            className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs"
          />
        </div>
        <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-3.5 py-2.5 text-xs">
          <span className="flex items-center gap-2 font-semibold text-slate-700">
            <FileUp className="h-4 w-4 text-emerald-600" />
            {noteFile ? noteFile.name : 'Choose Note PDF'}
          </span>
          <input
            type="file"
            accept=".pdf"
            className="hidden"
            onChange={(e) => setNoteFile(e.target.files?.[0] || null)}
          />
        </label>
        <button
          type="submit"
          className="w-full rounded-2xl bg-emerald-600 py-2.5 text-xs font-bold text-white"
        >
          Publish Study Note
        </button>
      </form>

      {notes.length > 0 && (
        <div className="rounded-3xl border border-slate-100 bg-white p-4 shadow-xs space-y-2.5">
          <h3 className="text-sm font-bold text-slate-900">
            Published Study Notes ({notes.length})
          </h3>
          <div className="space-y-2">
            {notes.map((n) => (
              <div
                key={n.id}
                className="flex items-center justify-between rounded-2xl bg-slate-50 p-3 text-xs"
              >
                <div className="min-w-0 pr-2">
                  <p className="truncate font-bold text-slate-900">{n.title}</p>
                  <p className="text-[11px] text-slate-500">
                    {n.grade} {n.topic ? `• ${n.topic}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteNote(n.id)}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100"
                  title="Delete Note"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Video Lesson */}
      <form
        onSubmit={addVideo}
        className="rounded-3xl border border-slate-100 bg-white p-4 shadow-xs space-y-2.5"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Video className="h-4 w-4 text-indigo-600" />
            <span>Publish Video Lesson</span>
          </div>
          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
            {videos.length} Published
          </span>
        </div>

        <input
          required
          placeholder="Video title (e.g. Chemical Bonding Complete Revision)"
          value={videoForm.title}
          onChange={(e) => setVideoForm({ ...videoForm, title: e.target.value })}
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
        />

        <input
          required
          placeholder="YouTube URL or Embed link"
          value={videoForm.videoUrl}
          onChange={(e) => setVideoForm({ ...videoForm, videoUrl: e.target.value })}
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
        />

        <div className="grid grid-cols-3 gap-2">
          <select
            value={videoForm.grade}
            onChange={(e) => setVideoForm({ ...videoForm, grade: e.target.value })}
            className="rounded-xl border border-slate-200 px-2 py-2 text-xs font-semibold text-slate-700"
          >
            {LMS_GRADE_OPTIONS.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>

          <input
            placeholder="Topic"
            value={videoForm.topic}
            onChange={(e) => setVideoForm({ ...videoForm, topic: e.target.value })}
            className="rounded-xl border border-slate-200 px-2 py-2 text-xs"
          />

          <input
            placeholder="Duration (e.g. 25m)"
            value={videoForm.duration}
            onChange={(e) => setVideoForm({ ...videoForm, duration: e.target.value })}
            className="rounded-xl border border-slate-200 px-2 py-2 text-xs"
          />
        </div>

        <button
          type="submit"
          className="w-full rounded-2xl bg-indigo-600 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-indigo-700"
        >
          Publish Video Lesson
        </button>
      </form>

      {/* Published Videos List */}
      {videos.length > 0 && (
        <div className="rounded-3xl border border-slate-100 bg-white p-4 shadow-xs space-y-2.5">
          <h3 className="text-sm font-bold text-slate-900">
            Published Video Lessons ({videos.length})
          </h3>
          <div className="space-y-2">
            {videos.map((v) => (
              <div
                key={v.id}
                className="flex items-center justify-between rounded-2xl bg-slate-50 p-3 text-xs"
              >
                <div className="min-w-0 pr-2">
                  <p className="truncate font-bold text-slate-900">{v.title}</p>
                  <p className="text-[11px] text-slate-500">
                    {v.grade} {v.topic ? `• ${v.topic}` : ''} {v.duration ? `• ${v.duration}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <a
                    href={v.videoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 hover:bg-indigo-100"
                    title="Open Video URL"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => handleDeleteVideo(v.id)}
                    className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100"
                    title="Delete Video"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
